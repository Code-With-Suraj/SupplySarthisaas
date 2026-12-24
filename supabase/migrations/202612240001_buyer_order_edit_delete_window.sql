-- SupplySarthi 2.0 — Migration: Buyer Order Edit & Delete Time Window
-- Adds configurable per-supplier time windows on business_settings:
--   * Same-day delivery orders: default 30 minutes
--   * Next-day or later delivery orders: default 120 minutes (2 hours)
-- Provides authoritative PostgreSQL RPCs for buyers to edit or delete eligible pending orders.

-- 1. Supplier-configurable edit/delete window columns on business_settings
ALTER TABLE public.business_settings
  ADD COLUMN IF NOT EXISTS buyer_same_day_edit_window_minutes INTEGER NOT NULL DEFAULT 30
    CHECK (buyer_same_day_edit_window_minutes >= 0 AND buyer_same_day_edit_window_minutes <= 1440),
  ADD COLUMN IF NOT EXISTS buyer_future_edit_window_minutes INTEGER NOT NULL DEFAULT 120
    CHECK (buyer_future_edit_window_minutes >= 0 AND buyer_future_edit_window_minutes <= 10080);

COMMENT ON COLUMN public.business_settings.buyer_same_day_edit_window_minutes IS
  'Minutes after order creation during which a buyer may edit or delete a same-day delivery order. 0 disables buyer edit/delete. Default: 30.';
COMMENT ON COLUMN public.business_settings.buyer_future_edit_window_minutes IS
  'Minutes after order creation during which a buyer may edit or delete a next-day or future delivery order. 0 disables buyer edit/delete. Default: 120 (2 hours).';

-- 2. Buyer RPC: Edit an eligible pending order within the supplier-configured time window
CREATE OR REPLACE FUNCTION public.buyer_update_order(
  p_tenant_id UUID,
  p_order_id UUID,
  p_delivery_date DATE,
  p_items JSONB,
  p_remarks TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_order RECORD;
  v_cust RECORD;
  v_site RECORD;
  v_owner_user_id UUID;
  v_same_day_mins INTEGER := 30;
  v_future_mins INTEGER := 120;
  v_order_ist_date DATE;
  v_is_same_day BOOLEAN;
  v_window_mins INTEGER;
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
  v_credit RECORD;
  v_effective_available NUMERIC(18,2);
  v_delivery_count INTEGER := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one product';
  END IF;

  -- Lock the order row first to prevent concurrent edits/accepts/deletes
  SELECT * INTO v_order
  FROM public.orders
  WHERE tenant_id = p_tenant_id AND id = p_order_id
  FOR UPDATE;

  IF v_order IS NULL THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF NOT (public.is_buyer_for_customer(p_tenant_id, v_order.customer_id) AND public.has_site_access(v_order.site_id)) THEN
    RAISE EXCEPTION 'Unauthorized to edit this order';
  END IF;

  IF v_order.status NOT IN ('pending', 'draft') THEN
    RAISE EXCEPTION 'Only pending orders can be edited (current status: %)', v_order.status;
  END IF;

  SELECT COUNT(*) INTO v_delivery_count
  FROM public.deliveries
  WHERE tenant_id = p_tenant_id AND order_id = p_order_id;

  IF v_delivery_count > 0 THEN
    RAISE EXCEPTION 'Cannot edit order after delivery has been recorded';
  END IF;

  -- Fetch supplier-configured time windows (default: 30 min same-day, 120 min next-day+)
  SELECT
    COALESCE(bs.buyer_same_day_edit_window_minutes, 30),
    COALESCE(bs.buyer_future_edit_window_minutes, 120)
  INTO v_same_day_mins, v_future_mins
  FROM public.business_settings bs
  WHERE bs.tenant_id = p_tenant_id;

  IF NOT FOUND THEN
    v_same_day_mins := 30;
    v_future_mins := 120;
  END IF;

  -- Compare original delivery_date against order creation date in IST (Asia/Kolkata)
  -- Using the original delivery_date prevents extending the window by pushing the date forward.
  v_order_ist_date := (v_order.created_at AT TIME ZONE 'Asia/Kolkata')::DATE;
  v_is_same_day := v_order.delivery_date <= v_order_ist_date;
  v_window_mins := CASE WHEN v_is_same_day THEN v_same_day_mins ELSE v_future_mins END;

  IF v_window_mins <= 0 THEN
    RAISE EXCEPTION 'Order editing is disabled by this supplier';
  END IF;

  IF NOW() > (v_order.created_at + make_interval(mins => v_window_mins)) THEN
    RAISE EXCEPTION 'Order edit window expired. % delivery orders can only be edited within % minutes of placement.',
      CASE WHEN v_is_same_day THEN 'Same-day' ELSE 'Next-day or later' END,
      v_window_mins;
  END IF;

  IF p_delivery_date IS NULL OR p_delivery_date < (NOW() AT TIME ZONE 'Asia/Kolkata')::DATE THEN
    RAISE EXCEPTION 'Delivery date cannot be in the past';
  END IF;

  -- Lock customer row for serialized credit check
  SELECT * INTO v_cust
  FROM public.supplier_customers
  WHERE tenant_id = p_tenant_id AND id = v_order.customer_id
  FOR UPDATE;

  IF v_cust IS NULL OR v_cust.status <> 'active' THEN
    RAISE EXCEPTION 'Customer account is not active';
  END IF;

  SELECT * INTO v_site
  FROM public.customer_sites
  WHERE tenant_id = p_tenant_id AND id = v_order.site_id AND customer_id = v_order.customer_id;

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

  -- Replace order items with freshly calculated authoritative prices & GST
  DELETE FROM public.order_items
  WHERE tenant_id = p_tenant_id AND order_id = p_order_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'quantity')::NUMERIC(18,4);
    IF v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Item quantity must be greater than zero';
    END IF;

    SELECT * INTO v_prod
    FROM public.products
    WHERE tenant_id = p_tenant_id
      AND id = (v_item->>'product_id')::UUID
      AND is_archived = FALSE
      AND is_available = TRUE;

    IF v_prod IS NULL THEN
      RAISE EXCEPTION 'Product % is unavailable', v_item->>'product_id';
    END IF;

    IF v_qty < v_prod.min_order_qty THEN
      RAISE EXCEPTION 'Quantity for % is below minimum order quantity (%)', v_prod.name, v_prod.min_order_qty;
    END IF;

    SELECT * INTO v_price
    FROM public.get_effective_product_price(p_tenant_id, v_prod.id, v_order.customer_id, v_order.site_id);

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
      p_tenant_id, p_order_id, v_prod.id, v_prod.name, v_prod.unit_code, v_prod.hsn_sac_code,
      v_prod.gst_rate_pct, v_qty, v_price.rate, v_price.rate_source, v_line_sub, v_line_disc,
      v_line_taxable, v_line_tax, v_line_total
    );

    v_subtotal := v_subtotal + v_line_sub;
    v_disc_total := v_disc_total + v_line_disc;
    v_taxable_total := v_taxable_total + v_line_taxable;
    v_tax_total := v_tax_total + v_line_tax;
    v_grand_total := v_grand_total + v_line_total;
  END LOOP;

  -- Check credit limit, crediting back this order's previous reservation
  SELECT * INTO v_credit FROM public.get_customer_credit_summary(p_tenant_id, v_order.customer_id);
  v_effective_available := v_credit.available_credit + COALESCE(v_order.reserved_credit_amount, 0);
  IF v_credit.credit_limit_enabled AND v_grand_total > v_effective_available THEN
    RAISE EXCEPTION 'Credit limit exceeded. Available credit: %, Updated order total: %', v_effective_available, v_grand_total;
  END IF;

  UPDATE public.orders
  SET delivery_date = p_delivery_date,
      remarks = p_remarks,
      discount_pct = v_disc_pct,
      discount_source = v_disc_source,
      subtotal_amount = v_subtotal,
      discount_amount = v_disc_total,
      taxable_amount = v_taxable_total,
      tax_amount = v_tax_total,
      total_amount = v_grand_total,
      reserved_credit_amount = v_grand_total,
      updated_at = NOW(),
      updated_by = v_user_id
  WHERE tenant_id = p_tenant_id AND id = p_order_id;

  INSERT INTO public.audit_logs (
    tenant_id, actor_user_id, action, entity_type, entity_id, metadata
  ) VALUES (
    p_tenant_id,
    v_user_id,
    'order.buyer_edited',
    'order',
    p_order_id,
    jsonb_build_object(
      'order_number', v_order.order_number,
      'previous_total', v_order.total_amount,
      'new_total', v_grand_total,
      'previous_delivery_date', v_order.delivery_date,
      'new_delivery_date', p_delivery_date,
      'window_minutes', v_window_mins,
      'is_same_day', v_is_same_day
    )
  );

  SELECT owner_user_id INTO v_owner_user_id FROM public.tenants WHERE id = p_tenant_id;
  IF v_owner_user_id IS NOT NULL THEN
    INSERT INTO public.notifications (
      tenant_id, user_id, event_type, title, body, link
    ) VALUES (
      p_tenant_id,
      v_owner_user_id,
      'order_edited',
      'Order ' || v_order.order_number || ' Updated by Buyer',
      v_cust.business_name || ' edited their pending order. New total: ₹' || TO_CHAR(v_grand_total, 'FM999999990.00'),
      '/app/orders'
    );
  END IF;

  RETURN jsonb_build_object(
    'ok', TRUE,
    'order_id', p_order_id,
    'order_number', v_order.order_number,
    'total_amount', v_grand_total
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.buyer_update_order(UUID, UUID, DATE, JSONB, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.buyer_update_order(UUID, UUID, DATE, JSONB, TEXT) TO authenticated;

-- 3. Buyer RPC: Delete an eligible pending order within the supplier-configured time window
CREATE OR REPLACE FUNCTION public.buyer_delete_order(
  p_tenant_id UUID,
  p_order_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_order RECORD;
  v_cust_name TEXT;
  v_owner_user_id UUID;
  v_same_day_mins INTEGER := 30;
  v_future_mins INTEGER := 120;
  v_order_ist_date DATE;
  v_is_same_day BOOLEAN;
  v_window_mins INTEGER;
  v_delivery_count INTEGER := 0;
  v_invoice_count INTEGER := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE tenant_id = p_tenant_id AND id = p_order_id
  FOR UPDATE;

  IF v_order IS NULL THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF NOT (public.is_buyer_for_customer(p_tenant_id, v_order.customer_id) AND public.has_site_access(v_order.site_id)) THEN
    RAISE EXCEPTION 'Unauthorized to delete this order';
  END IF;

  IF v_order.status NOT IN ('pending', 'draft') THEN
    RAISE EXCEPTION 'Only pending orders can be deleted (current status: %)', v_order.status;
  END IF;

  SELECT COUNT(*) INTO v_delivery_count
  FROM public.deliveries
  WHERE tenant_id = p_tenant_id AND order_id = p_order_id;

  IF v_delivery_count > 0 THEN
    RAISE EXCEPTION 'Cannot delete order after delivery has been recorded';
  END IF;

  SELECT COUNT(*) INTO v_invoice_count
  FROM public.invoice_items ii
  JOIN public.deliveries d ON d.id = ii.delivery_id
  WHERE ii.tenant_id = p_tenant_id AND d.tenant_id = p_tenant_id AND d.order_id = p_order_id;

  IF v_invoice_count > 0 THEN
    RAISE EXCEPTION 'Cannot delete order linked to an invoice';
  END IF;

  SELECT
    COALESCE(bs.buyer_same_day_edit_window_minutes, 30),
    COALESCE(bs.buyer_future_edit_window_minutes, 120)
  INTO v_same_day_mins, v_future_mins
  FROM public.business_settings bs
  WHERE bs.tenant_id = p_tenant_id;

  IF NOT FOUND THEN
    v_same_day_mins := 30;
    v_future_mins := 120;
  END IF;

  v_order_ist_date := (v_order.created_at AT TIME ZONE 'Asia/Kolkata')::DATE;
  v_is_same_day := v_order.delivery_date <= v_order_ist_date;
  v_window_mins := CASE WHEN v_is_same_day THEN v_same_day_mins ELSE v_future_mins END;

  IF v_window_mins <= 0 THEN
    RAISE EXCEPTION 'Order deletion is disabled by this supplier';
  END IF;

  IF NOW() > (v_order.created_at + make_interval(mins => v_window_mins)) THEN
    RAISE EXCEPTION 'Order delete window expired. % delivery orders can only be deleted within % minutes of placement.',
      CASE WHEN v_is_same_day THEN 'Same-day' ELSE 'Next-day or later' END,
      v_window_mins;
  END IF;

  SELECT business_name INTO v_cust_name
  FROM public.supplier_customers
  WHERE tenant_id = p_tenant_id AND id = v_order.customer_id;

  INSERT INTO public.audit_logs (
    tenant_id, actor_user_id, action, entity_type, entity_id, metadata
  ) VALUES (
    p_tenant_id,
    v_user_id,
    'order.buyer_deleted',
    'order',
    p_order_id,
    jsonb_build_object(
      'order_number', v_order.order_number,
      'total_amount', v_order.total_amount,
      'delivery_date', v_order.delivery_date,
      'window_minutes', v_window_mins,
      'is_same_day', v_is_same_day
    )
  );

  SELECT owner_user_id INTO v_owner_user_id FROM public.tenants WHERE id = p_tenant_id;
  IF v_owner_user_id IS NOT NULL THEN
    INSERT INTO public.notifications (
      tenant_id, user_id, event_type, title, body, link
    ) VALUES (
      p_tenant_id,
      v_owner_user_id,
      'order_deleted',
      'Order ' || v_order.order_number || ' Deleted by Buyer',
      COALESCE(v_cust_name, 'Buyer') || ' deleted their pending order (₹' || TO_CHAR(v_order.total_amount, 'FM999999990.00') || ').',
      '/app/orders'
    );
  END IF;

  DELETE FROM public.order_status_history
  WHERE tenant_id = p_tenant_id AND order_id = p_order_id;

  DELETE FROM public.order_items
  WHERE tenant_id = p_tenant_id AND order_id = p_order_id;

  DELETE FROM public.orders
  WHERE tenant_id = p_tenant_id AND id = p_order_id;

  RETURN jsonb_build_object(
    'ok', TRUE,
    'order_number', v_order.order_number
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.buyer_delete_order(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.buyer_delete_order(UUID, UUID) TO authenticated;
