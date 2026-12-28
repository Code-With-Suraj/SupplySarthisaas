-- SupplySarthi 2.0 — Migration: Default Supplier Order-on-Behalf Permission to ON
-- Previously allow_supplier_order_entry defaulted to FALSE. Now it defaults to TRUE
-- so suppliers can place orders on behalf of portal-linked customers by default,
-- while customers retain full control to turn it OFF anytime from their Buyer Portal.

-- 1. Change column default to TRUE
ALTER TABLE public.supplier_customers
  ALTER COLUMN allow_supplier_order_entry SET DEFAULT TRUE;

-- 2. Enable permission for existing customers who never explicitly changed the setting
DO $$
BEGIN
  PERFORM set_config('app.allow_supplier_order_permission_update', 'true', true);

  UPDATE public.supplier_customers
  SET allow_supplier_order_entry = TRUE
  WHERE supplier_order_permission_updated_at IS NULL
    AND allow_supplier_order_entry = FALSE;

  PERFORM set_config('app.allow_supplier_order_permission_update', 'false', true);
END;
$$;

-- 3. Update place_order() so only an explicit FALSE blocks supplier-on-behalf ordering
CREATE OR REPLACE FUNCTION public.place_order(
  p_tenant_id UUID,
  p_customer_id UUID,
  p_site_id UUID,
  p_delivery_date DATE,
  p_items JSONB,
  p_remarks TEXT DEFAULT NULL,
  p_source TEXT DEFAULT 'customer_portal',
  p_idempotency_key TEXT DEFAULT NULL,
  p_credit_override BOOLEAN DEFAULT FALSE,
  p_credit_override_reason TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_is_buyer BOOLEAN;
  v_is_supplier BOOLEAN;
  v_effective_source TEXT;
  v_existing_order_id UUID;
  v_order_id UUID;
  v_order_number TEXT;
  v_item JSONB;
  v_prod RECORD;
  v_price RECORD;
  v_qty NUMERIC(18,4);
  v_line_sub NUMERIC(18,2);
  v_line_disc NUMERIC(18,2);
  v_line_taxable NUMERIC(18,2);
  v_line_tax NUMERIC(18,2);
  v_line_total NUMERIC(18,2);
  v_subtotal NUMERIC(18,2) := 0;
  v_disc_pct NUMERIC(7,4) := 0;
  v_disc_source TEXT := 'none';
  v_disc_total NUMERIC(18,2) := 0;
  v_taxable_total NUMERIC(18,2) := 0;
  v_tax_total NUMERIC(18,2) := 0;
  v_grand_total NUMERIC(18,2) := 0;
  v_cust RECORD;
  v_site RECORD;
  v_credit RECORD;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  v_is_supplier := public.is_tenant_member(p_tenant_id);
  v_is_buyer := public.is_buyer_for_customer(p_tenant_id, p_customer_id) AND public.has_site_access(p_site_id);

  IF NOT (v_is_supplier OR v_is_buyer) THEN
    RAISE EXCEPTION 'Unauthorized to place order for this customer/site';
  END IF;

  IF NOT public.is_tenant_subscription_active(p_tenant_id) THEN
    RAISE EXCEPTION 'Supplier subscription is inactive or expired';
  END IF;

  IF p_idempotency_key IS NOT NULL THEN
    SELECT id INTO v_existing_order_id
    FROM public.orders
    WHERE tenant_id = p_tenant_id AND idempotency_key = p_idempotency_key;
    IF v_existing_order_id IS NOT NULL THEN
      RETURN v_existing_order_id;
    END IF;
  END IF;

  -- Lock customer row to serialize concurrent credit & permission checks
  SELECT * INTO v_cust
  FROM public.supplier_customers
  WHERE tenant_id = p_tenant_id AND id = p_customer_id
  FOR UPDATE;

  IF v_cust IS NULL OR v_cust.status <> 'active' THEN
    RAISE EXCEPTION 'Customer account is not active';
  END IF;

  -- Enforce source integrity & buyer consent for supplier-on-behalf orders (default ON)
  IF v_is_supplier AND NOT v_is_buyer THEN
    IF v_cust.buyer_org_id IS NOT NULL AND NOT COALESCE(v_cust.allow_supplier_order_entry, TRUE) THEN
      RAISE EXCEPTION 'Customer has disabled permission for this supplier to place orders on their behalf. The customer can enable it from their Buyer Portal.';
    END IF;
    v_effective_source := CASE
      WHEN p_source IN ('supplier_admin', 'sales_employee') THEN p_source
      ELSE 'supplier_admin'
    END;
  ELSE
    v_effective_source := CASE
      WHEN p_source IN ('customer_portal', 'purchase_manager') THEN p_source
      ELSE 'customer_portal'
    END;
  END IF;

  SELECT * INTO v_site
  FROM public.customer_sites
  WHERE tenant_id = p_tenant_id AND id = p_site_id AND customer_id = p_customer_id;

  IF v_site IS NULL OR v_site.status <> 'active' THEN
    RAISE EXCEPTION 'Delivery site is not active';
  END IF;

  IF v_site.site_discount_pct IS NOT NULL THEN
    v_disc_pct := v_site.site_discount_pct;
    v_disc_source := 'site';
  ELSIF v_cust.default_discount_pct > 0 THEN
    v_disc_pct := v_cust.default_discount_pct;
    v_disc_source := 'customer';
  END IF;

  v_order_number := public.next_document_number(p_tenant_id, 'order');

  INSERT INTO public.orders (
    tenant_id, order_number, delivery_date, customer_id, site_id, status, source,
    discount_pct, discount_source, remarks, idempotency_key, credit_override, credit_override_reason, created_by
  ) VALUES (
    p_tenant_id, v_order_number, p_delivery_date, p_customer_id, p_site_id, 'pending', v_effective_source,
    v_disc_pct, v_disc_source, p_remarks, p_idempotency_key, p_credit_override, p_credit_override_reason, v_user_id
  ) RETURNING id INTO v_order_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'quantity')::NUMERIC(18,4);
    SELECT * INTO v_prod
    FROM public.products
    WHERE tenant_id = p_tenant_id AND id = (v_item->>'product_id')::UUID AND is_archived = FALSE AND is_available = TRUE;

    IF v_prod IS NULL THEN
      RAISE EXCEPTION 'Product % is unavailable', v_item->>'product_id';
    END IF;

    IF v_qty < v_prod.min_order_qty THEN
      RAISE EXCEPTION 'Quantity for % is below minimum order quantity (%)', v_prod.name, v_prod.min_order_qty;
    END IF;

    SELECT * INTO v_price FROM public.get_effective_product_price(p_tenant_id, v_prod.id, p_customer_id, p_site_id);

    v_line_sub := ROUND(v_qty * v_price.rate, 2);
    v_line_disc := ROUND(v_line_sub * (v_disc_pct / 100.0), 2);
    v_line_taxable := v_line_sub - v_line_disc;
    v_line_tax := ROUND(v_line_taxable * (v_prod.gst_rate_pct / 100.0), 2);
    v_line_total := v_line_taxable + v_line_tax;

    INSERT INTO public.order_items (
      tenant_id, order_id, product_id, product_name_snapshot, unit_code, hsn_sac_code,
      gst_rate_pct, ordered_qty, unit_rate, rate_source, line_subtotal, line_discount,
      line_taxable, line_tax, line_total
    ) VALUES (
      p_tenant_id, v_order_id, v_prod.id, v_prod.name, v_prod.unit_code, v_prod.hsn_sac_code,
      v_prod.gst_rate_pct, v_qty, v_price.rate, v_price.rate_source, v_line_sub, v_line_disc,
      v_line_taxable, v_line_tax, v_line_total
    );

    v_subtotal := v_subtotal + v_line_sub;
    v_disc_total := v_disc_total + v_line_disc;
    v_taxable_total := v_taxable_total + v_line_taxable;
    v_tax_total := v_tax_total + v_line_tax;
    v_grand_total := v_grand_total + v_line_total;
  END LOOP;

  SELECT * INTO v_credit FROM public.get_customer_credit_summary(p_tenant_id, p_customer_id);
  IF v_credit.credit_limit_enabled AND v_grand_total > v_credit.available_credit AND NOT p_credit_override THEN
    RAISE EXCEPTION 'Credit limit exceeded. Available credit: %, Order total: %', v_credit.available_credit, v_grand_total;
  END IF;

  UPDATE public.orders
  SET subtotal_amount = v_subtotal,
      discount_amount = v_disc_total,
      taxable_amount = v_taxable_total,
      tax_amount = v_tax_total,
      total_amount = v_grand_total,
      reserved_credit_amount = v_grand_total
  WHERE id = v_order_id;

  INSERT INTO public.order_status_history (tenant_id, order_id, from_status, to_status, changed_by)
  VALUES (p_tenant_id, v_order_id, NULL, 'pending', v_user_id);

  RETURN v_order_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.place_order(UUID, UUID, UUID, DATE, JSONB, TEXT, TEXT, TEXT, BOOLEAN, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.place_order(UUID, UUID, UUID, DATE, JSONB, TEXT, TEXT, TEXT, BOOLEAN, TEXT) TO authenticated;
