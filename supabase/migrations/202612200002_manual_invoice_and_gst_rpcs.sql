-- SupplySarthi 2.0 — Migration: Authoritative Manual Invoice RPC & GST Auto-Detection
-- Adds:
--   1. public.resolve_gst_state_code(state_code, gstin)
--   2. Upgrades public.generate_invoice(...) with Place of Supply precedence &
--      auto-detection of Tax Invoice vs Bill of Supply and CGST+SGST vs IGST.
--   3. Adds public.create_manual_invoice(...) with identical accounting-standard
--      GST detection, permission verification, and immutable ledger posting.

CREATE OR REPLACE FUNCTION public.resolve_gst_state_code(
  p_state_code TEXT,
  p_gstin TEXT
)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_digits TEXT;
  v_gstin TEXT;
BEGIN
  v_digits := regexp_replace(COALESCE(TRIM(p_state_code), ''), '\D', '', 'g');
  IF length(v_digits) BETWEEN 1 AND 2 THEN
    RETURN lpad(v_digits, 2, '0');
  END IF;

  v_gstin := upper(COALESCE(TRIM(p_gstin), ''));
  IF v_gstin ~ '^\d{2}' THEN
    RETURN substr(v_gstin, 1, 2);
  END IF;

  RETURN '';
END;
$$;

-- Upgrade generate_invoice with Place of Supply precedence + Bill of Supply / Tax Invoice auto-detection
CREATE OR REPLACE FUNCTION public.generate_invoice(
  p_tenant_id UUID,
  p_customer_id UUID,
  p_delivery_ids UUID[],
  p_billing_mode TEXT DEFAULT 'daily',
  p_invoice_date DATE DEFAULT CURRENT_DATE,
  p_site_id UUID DEFAULT NULL,
  p_remarks TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_tenant RECORD;
  v_cust RECORD;
  v_site RECORD;
  v_settings RECORD;
  v_invoice_id UUID;
  v_inv_num TEXT;
  v_supplier_code TEXT;
  v_site_code TEXT;
  v_cust_code TEXT;
  v_pos_code TEXT;
  v_pos_state TEXT;
  v_is_inter BOOLEAN;
  v_tax_inclusive BOOLEAN := FALSE;
  v_due_date DATE;
  v_di RECORD;
  v_gross NUMERIC(18,2);
  v_disc NUMERIC(18,2);
  v_after_disc NUMERIC(18,2);
  v_taxable NUMERIC(18,2);
  v_tax NUMERIC(18,2);
  v_cgst NUMERIC(18,2);
  v_sgst NUMERIC(18,2);
  v_igst NUMERIC(18,2);
  v_sub_total NUMERIC(18,2) := 0;
  v_disc_total NUMERIC(18,2) := 0;
  v_taxable_total NUMERIC(18,2) := 0;
  v_cgst_total NUMERIC(18,2) := 0;
  v_sgst_total NUMERIC(18,2) := 0;
  v_igst_total NUMERIC(18,2) := 0;
  v_grand NUMERIC(18,2) := 0;
  v_disc_pct NUMERIC(7,4) := 0;
  v_has_gst_line BOOLEAN := FALSE;
  v_invoice_type TEXT;
  v_line_count INTEGER := 0;
BEGIN
  IF NOT public.has_tenant_permission(p_tenant_id, 'generate_invoices') THEN
    RAISE EXCEPTION 'Unauthorized to generate invoice';
  END IF;

  SELECT * INTO v_tenant FROM public.tenants WHERE id = p_tenant_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tenant not found';
  END IF;

  SELECT * INTO v_cust
  FROM public.supplier_customers
  WHERE tenant_id = p_tenant_id AND id = p_customer_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Customer not found';
  END IF;

  IF p_site_id IS NOT NULL THEN
    SELECT * INTO v_site
    FROM public.customer_sites
    WHERE tenant_id = p_tenant_id AND customer_id = p_customer_id AND id = p_site_id;
  END IF;

  SELECT * INTO v_settings FROM public.business_settings WHERE tenant_id = p_tenant_id;
  v_tax_inclusive := COALESCE(v_settings.tax_inclusive_pricing, FALSE);

  v_supplier_code := public.resolve_gst_state_code(v_tenant.state_code, v_tenant.gstin);
  v_site_code := CASE WHEN p_site_id IS NOT NULL AND v_site.id IS NOT NULL
                      THEN public.resolve_gst_state_code(v_site.state_code, v_site.gstin)
                      ELSE '' END;
  v_cust_code := public.resolve_gst_state_code(v_cust.state_code, v_cust.gstin);

  v_pos_code := COALESCE(NULLIF(v_site_code, ''), NULLIF(v_cust_code, ''), NULLIF(v_supplier_code, ''), '07');
  v_pos_state := COALESCE(
    CASE WHEN v_site_code <> '' THEN NULLIF(v_site.state, '') END,
    NULLIF(v_cust.state, ''),
    NULLIF(v_tenant.state, ''),
    ''
  );
  v_is_inter := (v_supplier_code <> '' AND v_pos_code <> '' AND v_supplier_code <> v_pos_code);

  v_due_date := p_invoice_date + COALESCE(v_cust.credit_period_days, 15);
  v_disc_pct := COALESCE(v_cust.default_discount_pct, 0);
  v_inv_num := public.next_document_number(p_tenant_id, 'invoice', '2627');

  INSERT INTO public.invoices (
    tenant_id, invoice_number, invoice_type, billing_mode, invoice_date, due_date,
    customer_id, site_id, place_of_supply_state, place_of_supply_code, is_inter_state,
    status, customer_snapshot, supplier_snapshot, remarks, posted_at, created_by
  ) VALUES (
    p_tenant_id, v_inv_num,
    'bill_of_supply',
    p_billing_mode, p_invoice_date, v_due_date,
    p_customer_id, p_site_id, v_pos_state, v_pos_code, v_is_inter,
    'posted', to_jsonb(v_cust), to_jsonb(v_tenant), p_remarks, NOW(), v_user_id
  ) RETURNING id INTO v_invoice_id;

  FOR v_di IN
    SELECT di.*, p.name AS product_name, p.hsn_sac_code, p.unit_code, d.delivery_date, dc.challan_number
    FROM public.delivery_items di
    JOIN public.deliveries d ON d.id = di.delivery_id
    JOIN public.products p ON p.id = di.product_id
    LEFT JOIN public.delivery_challans dc ON dc.delivery_id = d.id
    WHERE di.tenant_id = p_tenant_id
      AND d.customer_id = p_customer_id
      AND di.delivery_id = ANY(p_delivery_ids)
      AND di.billed_qty < di.delivered_qty
    FOR UPDATE OF di
  LOOP
    v_line_count := v_line_count + 1;

    -- Guard: insert into invoice_delivery_allocations (unique constraint prevents double billing)
    INSERT INTO public.invoice_delivery_allocations (
      tenant_id, invoice_id, delivery_id, delivery_item_id, billed_qty
    ) VALUES (
      p_tenant_id, v_invoice_id, v_di.delivery_id, v_di.id, (v_di.delivered_qty - v_di.billed_qty)
    );

    v_gross := ROUND((v_di.delivered_qty - v_di.billed_qty) * v_di.billing_rate, 2);
    v_disc := ROUND(v_gross * (v_disc_pct / 100.0), 2);
    v_after_disc := v_gross - v_disc;

    IF v_tenant.gst_registered AND COALESCE(v_di.gst_rate_pct, 0) > 0 THEN
      v_has_gst_line := TRUE;
      IF v_tax_inclusive THEN
        v_taxable := ROUND(v_after_disc / (1.0 + (v_di.gst_rate_pct / 100.0)), 2);
        v_tax := v_after_disc - v_taxable;
      ELSE
        v_taxable := v_after_disc;
        v_tax := ROUND(v_taxable * (v_di.gst_rate_pct / 100.0), 2);
      END IF;
    ELSE
      v_taxable := v_after_disc;
      v_tax := 0;
    END IF;

    IF v_is_inter THEN
      v_cgst := 0; v_sgst := 0; v_igst := v_tax;
    ELSE
      v_cgst := ROUND(v_tax / 2.0, 2);
      v_sgst := v_tax - v_cgst;
      v_igst := 0;
    END IF;

    INSERT INTO public.invoice_items (
      tenant_id, invoice_id, product_id, product_name, hsn_sac_code, unit_code,
      quantity, rate, gross_amount, discount_amount, taxable_amount, gst_rate_pct,
      cgst_amount, sgst_amount, igst_amount, line_total, challan_ref, delivery_date
    ) VALUES (
      p_tenant_id, v_invoice_id, v_di.product_id, v_di.product_name, v_di.hsn_sac_code, v_di.unit_code,
      (v_di.delivered_qty - v_di.billed_qty), v_di.billing_rate, v_gross, v_disc, v_taxable, COALESCE(v_di.gst_rate_pct, 0),
      v_cgst, v_sgst, v_igst, v_taxable + v_tax, v_di.challan_number, v_di.delivery_date
    );

    UPDATE public.delivery_items SET billed_qty = delivered_qty WHERE id = v_di.id;
    UPDATE public.deliveries SET billing_status = 'billed' WHERE id = v_di.delivery_id;

    v_sub_total := v_sub_total + v_gross;
    v_disc_total := v_disc_total + v_disc;
    v_taxable_total := v_taxable_total + v_taxable;
    v_cgst_total := v_cgst_total + v_cgst;
    v_sgst_total := v_sgst_total + v_sgst;
    v_igst_total := v_igst_total + v_igst;
    v_grand := v_grand + v_taxable + v_tax;
  END LOOP;

  IF v_line_count = 0 THEN
    RAISE EXCEPTION 'No unbilled delivery items found for the selected deliveries';
  END IF;

  v_invoice_type := CASE
    WHEN v_tenant.gst_registered AND (v_has_gst_line OR (v_cgst_total + v_sgst_total + v_igst_total) > 0)
      THEN 'tax_invoice'
    ELSE 'bill_of_supply'
  END;

  UPDATE public.invoices
  SET invoice_type = v_invoice_type,
      subtotal_amount = v_sub_total,
      discount_amount = v_disc_total,
      taxable_amount = v_taxable_total,
      cgst_amount = v_cgst_total,
      sgst_amount = v_sgst_total,
      igst_amount = v_igst_total,
      grand_total = v_grand,
      outstanding_amount = v_grand
  WHERE id = v_invoice_id;

  -- Release reserved credit on orders linked to these deliveries without double counting
  UPDATE public.orders o
  SET billing_status = 'billed',
      reserved_credit_amount = 0
  WHERE o.id IN (SELECT DISTINCT order_id FROM public.deliveries WHERE id = ANY(p_delivery_ids));

  -- Post to immutable customer ledger
  INSERT INTO public.ledger_entries (
    tenant_id, customer_id, entry_date, doc_type, doc_id, doc_number, particulars, debit, credit, created_by
  ) VALUES (
    p_tenant_id, p_customer_id, p_invoice_date, 'invoice', v_invoice_id, v_inv_num,
    CASE WHEN v_invoice_type = 'bill_of_supply' THEN 'Bill of Supply ' ELSE 'Sales Invoice ' END || v_inv_num,
    v_grand, 0, v_user_id
  );

  RETURN v_invoice_id;
END;
$$;

-- New RPC: Create Manual Invoice (auto-detects Bill of Supply vs Tax Invoice and CGST+SGST vs IGST)
CREATE OR REPLACE FUNCTION public.create_manual_invoice(
  p_tenant_id UUID,
  p_customer_id UUID,
  p_items JSONB,
  p_invoice_date DATE DEFAULT CURRENT_DATE,
  p_site_id UUID DEFAULT NULL,
  p_discount_pct NUMERIC(7,4) DEFAULT NULL,
  p_remarks TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_tenant RECORD;
  v_cust RECORD;
  v_site RECORD;
  v_settings RECORD;
  v_invoice_id UUID;
  v_inv_num TEXT;
  v_supplier_code TEXT;
  v_site_code TEXT;
  v_cust_code TEXT;
  v_pos_code TEXT;
  v_pos_state TEXT;
  v_is_inter BOOLEAN;
  v_tax_inclusive BOOLEAN := FALSE;
  v_due_date DATE;
  v_disc_pct NUMERIC(7,4) := 0;
  v_item JSONB;
  v_prod_id UUID;
  v_prod_name TEXT;
  v_hsn TEXT;
  v_unit_code TEXT;
  v_qty NUMERIC(18,4);
  v_rate NUMERIC(18,4);
  v_gst_rate NUMERIC(7,4);
  v_gross NUMERIC(18,2);
  v_disc NUMERIC(18,2);
  v_after_disc NUMERIC(18,2);
  v_taxable NUMERIC(18,2);
  v_tax NUMERIC(18,2);
  v_cgst NUMERIC(18,2);
  v_sgst NUMERIC(18,2);
  v_igst NUMERIC(18,2);
  v_sub_total NUMERIC(18,2) := 0;
  v_disc_total NUMERIC(18,2) := 0;
  v_taxable_total NUMERIC(18,2) := 0;
  v_cgst_total NUMERIC(18,2) := 0;
  v_sgst_total NUMERIC(18,2) := 0;
  v_igst_total NUMERIC(18,2) := 0;
  v_grand NUMERIC(18,2) := 0;
  v_has_gst_line BOOLEAN := FALSE;
  v_invoice_type TEXT;
  v_line_count INTEGER := 0;
BEGIN
  IF NOT public.has_tenant_permission(p_tenant_id, 'generate_invoices') THEN
    RAISE EXCEPTION 'Unauthorized to create manual invoice';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'At least one invoice item is required';
  END IF;

  SELECT * INTO v_tenant FROM public.tenants WHERE id = p_tenant_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tenant not found';
  END IF;

  SELECT * INTO v_cust
  FROM public.supplier_customers
  WHERE tenant_id = p_tenant_id AND id = p_customer_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Customer not found';
  END IF;

  IF p_site_id IS NOT NULL THEN
    SELECT * INTO v_site
    FROM public.customer_sites
    WHERE tenant_id = p_tenant_id AND customer_id = p_customer_id AND id = p_site_id;
  END IF;

  SELECT * INTO v_settings FROM public.business_settings WHERE tenant_id = p_tenant_id;
  v_tax_inclusive := COALESCE(v_settings.tax_inclusive_pricing, FALSE);

  v_supplier_code := public.resolve_gst_state_code(v_tenant.state_code, v_tenant.gstin);
  v_site_code := CASE WHEN p_site_id IS NOT NULL AND v_site.id IS NOT NULL
                      THEN public.resolve_gst_state_code(v_site.state_code, v_site.gstin)
                      ELSE '' END;
  v_cust_code := public.resolve_gst_state_code(v_cust.state_code, v_cust.gstin);

  v_pos_code := COALESCE(NULLIF(v_site_code, ''), NULLIF(v_cust_code, ''), NULLIF(v_supplier_code, ''), '07');
  v_pos_state := COALESCE(
    CASE WHEN v_site_code <> '' THEN NULLIF(v_site.state, '') END,
    NULLIF(v_cust.state, ''),
    NULLIF(v_tenant.state, ''),
    ''
  );
  v_is_inter := (v_supplier_code <> '' AND v_pos_code <> '' AND v_supplier_code <> v_pos_code);

  IF p_discount_pct IS NOT NULL THEN
    v_disc_pct := GREATEST(0, LEAST(100, p_discount_pct));
  ELSIF p_site_id IS NOT NULL AND v_site.id IS NOT NULL AND v_site.site_discount_pct IS NOT NULL THEN
    v_disc_pct := GREATEST(0, LEAST(100, v_site.site_discount_pct));
  ELSE
    v_disc_pct := GREATEST(0, LEAST(100, COALESCE(v_cust.default_discount_pct, 0)));
  END IF;

  v_due_date := p_invoice_date + COALESCE(v_cust.credit_period_days, 15);
  v_inv_num := public.next_document_number(p_tenant_id, 'invoice', '2627');

  INSERT INTO public.invoices (
    tenant_id, invoice_number, invoice_type, billing_mode, invoice_date, due_date,
    customer_id, site_id, place_of_supply_state, place_of_supply_code, is_inter_state,
    status, customer_snapshot, supplier_snapshot, remarks, posted_at, created_by
  ) VALUES (
    p_tenant_id, v_inv_num,
    'bill_of_supply',
    'selected_deliveries', p_invoice_date, v_due_date,
    p_customer_id, p_site_id, v_pos_state, v_pos_code, v_is_inter,
    'posted', to_jsonb(v_cust), to_jsonb(v_tenant), p_remarks, NOW(), v_user_id
  ) RETURNING id INTO v_invoice_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_prod_name := TRIM(COALESCE(v_item->>'product_name', ''));
    v_qty := GREATEST(0, COALESCE((v_item->>'quantity')::NUMERIC(18,4), 0));
    v_rate := GREATEST(0, COALESCE((v_item->>'rate')::NUMERIC(18,4), 0));
    v_gst_rate := GREATEST(0, LEAST(100, COALESCE((v_item->>'gst_rate_pct')::NUMERIC(7,4), 0)));
    v_unit_code := COALESCE(NULLIF(TRIM(v_item->>'unit_code'), ''), 'PCS');
    v_hsn := NULLIF(TRIM(COALESCE(v_item->>'hsn_sac_code', '')), '');
    v_prod_id := NULLIF(TRIM(COALESCE(v_item->>'product_id', '')), '')::UUID;

    IF v_prod_name = '' OR v_qty <= 0 THEN
      CONTINUE;
    END IF;

    v_line_count := v_line_count + 1;

    v_gross := ROUND(v_qty * v_rate, 2);
    v_disc := ROUND(v_gross * (v_disc_pct / 100.0), 2);
    v_after_disc := v_gross - v_disc;

    IF v_tenant.gst_registered AND v_gst_rate > 0 THEN
      v_has_gst_line := TRUE;
      IF v_tax_inclusive THEN
        v_taxable := ROUND(v_after_disc / (1.0 + (v_gst_rate / 100.0)), 2);
        v_tax := v_after_disc - v_taxable;
      ELSE
        v_taxable := v_after_disc;
        v_tax := ROUND(v_taxable * (v_gst_rate / 100.0), 2);
      END IF;
    ELSE
      v_taxable := v_after_disc;
      v_tax := 0;
    END IF;

    IF v_is_inter THEN
      v_cgst := 0; v_sgst := 0; v_igst := v_tax;
    ELSE
      v_cgst := ROUND(v_tax / 2.0, 2);
      v_sgst := v_tax - v_cgst;
      v_igst := 0;
    END IF;

    INSERT INTO public.invoice_items (
      tenant_id, invoice_id, product_id, product_name, hsn_sac_code, unit_code,
      quantity, rate, gross_amount, discount_amount, taxable_amount, gst_rate_pct,
      cgst_amount, sgst_amount, igst_amount, line_total
    ) VALUES (
      p_tenant_id, v_invoice_id, v_prod_id, v_prod_name, v_hsn, v_unit_code,
      v_qty, v_rate, v_gross, v_disc, v_taxable, v_gst_rate,
      v_cgst, v_sgst, v_igst, v_taxable + v_tax
    );

    v_sub_total := v_sub_total + v_gross;
    v_disc_total := v_disc_total + v_disc;
    v_taxable_total := v_taxable_total + v_taxable;
    v_cgst_total := v_cgst_total + v_cgst;
    v_sgst_total := v_sgst_total + v_sgst;
    v_igst_total := v_igst_total + v_igst;
    v_grand := v_grand + v_taxable + v_tax;
  END LOOP;

  IF v_line_count = 0 THEN
    RAISE EXCEPTION 'Add at least one valid product line with quantity greater than 0';
  END IF;

  v_invoice_type := CASE
    WHEN v_tenant.gst_registered AND (v_has_gst_line OR (v_cgst_total + v_sgst_total + v_igst_total) > 0)
      THEN 'tax_invoice'
    ELSE 'bill_of_supply'
  END;

  UPDATE public.invoices
  SET invoice_type = v_invoice_type,
      subtotal_amount = v_sub_total,
      discount_amount = v_disc_total,
      taxable_amount = v_taxable_total,
      cgst_amount = v_cgst_total,
      sgst_amount = v_sgst_total,
      igst_amount = v_igst_total,
      grand_total = v_grand,
      outstanding_amount = v_grand
  WHERE id = v_invoice_id;

  -- Post to immutable customer ledger
  INSERT INTO public.ledger_entries (
    tenant_id, customer_id, entry_date, doc_type, doc_id, doc_number, particulars, debit, credit, created_by
  ) VALUES (
    p_tenant_id, p_customer_id, p_invoice_date, 'invoice', v_invoice_id, v_inv_num,
    CASE WHEN v_invoice_type = 'bill_of_supply' THEN 'Bill of Supply ' ELSE 'Sales Invoice ' END || v_inv_num || ' (Manual)',
    v_grand, 0, v_user_id
  );

  RETURN v_invoice_id;
END;
$$;

-- Hardened EXECUTE privileges
REVOKE EXECUTE ON FUNCTION public.generate_invoice(UUID, UUID, UUID[], TEXT, DATE, UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.generate_invoice(UUID, UUID, UUID[], TEXT, DATE, UUID, TEXT) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.create_manual_invoice(UUID, UUID, JSONB, DATE, UUID, NUMERIC, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_manual_invoice(UUID, UUID, JSONB, DATE, UUID, NUMERIC, TEXT) TO authenticated;

