-- SupplySarthi 2.0 — Migration 007: Transactional RPC Functions

-- 1. Concurrency-safe Document Numbering
CREATE OR REPLACE FUNCTION public.next_document_number(
  p_tenant_id UUID,
  p_doc_type TEXT,
  p_fy TEXT DEFAULT '2026-27'
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prefix TEXT;
  v_next INTEGER;
  v_settings RECORD;
BEGIN
  SELECT * INTO v_settings FROM public.business_settings WHERE tenant_id = p_tenant_id;

  v_prefix := CASE p_doc_type
    WHEN 'order' THEN COALESCE(v_settings.order_prefix, 'ORD')
    WHEN 'challan' THEN COALESCE(v_settings.challan_prefix, 'DC')
    WHEN 'invoice' THEN COALESCE(v_settings.invoice_prefix, 'INV')
    WHEN 'receipt' THEN COALESCE(v_settings.receipt_prefix, 'RCP')
    WHEN 'credit_note' THEN COALESCE(v_settings.credit_note_prefix, 'CN')
    WHEN 'debit_note' THEN COALESCE(v_settings.debit_note_prefix, 'DN')
    ELSE 'DOC'
  END;

  INSERT INTO public.document_sequences (tenant_id, doc_type, financial_year, prefix, last_number)
  VALUES (p_tenant_id, p_doc_type, p_fy, v_prefix, COALESCE(v_settings.starting_doc_number, 1) - 1)
  ON CONFLICT (tenant_id, doc_type, financial_year) DO NOTHING;

  UPDATE public.document_sequences
  SET last_number = last_number + 1
  WHERE tenant_id = p_tenant_id AND doc_type = p_doc_type AND financial_year = p_fy
  RETURNING last_number INTO v_next;

  RETURN v_prefix || '-' || p_fy || '-' || LPAD(v_next::TEXT, 6, '0');
END;
$$;

-- 2. Dynamic 3-Level Pricing Engine (Site > Customer > Default)
CREATE OR REPLACE FUNCTION public.get_effective_product_price(
  p_tenant_id UUID,
  p_product_id UUID,
  p_customer_id UUID DEFAULT NULL,
  p_site_id UUID DEFAULT NULL
)
RETURNS TABLE(rate NUMERIC(18,4), rate_source TEXT)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rate NUMERIC(18,4);
BEGIN
  -- Priority 1: Site-specific active price
  IF p_site_id IS NOT NULL THEN
    SELECT sp.rate INTO v_rate
    FROM public.site_prices sp
    WHERE sp.tenant_id = p_tenant_id
      AND sp.site_id = p_site_id
      AND sp.product_id = p_product_id
      AND sp.is_active = TRUE
      AND sp.effective_from <= CURRENT_DATE
      AND (sp.effective_to IS NULL OR sp.effective_to >= CURRENT_DATE)
    LIMIT 1;

    IF v_rate IS NOT NULL THEN
      RETURN QUERY SELECT v_rate, 'site'::TEXT;
      RETURN;
    END IF;
  END IF;

  -- Priority 2: Customer-specific active price
  IF p_customer_id IS NOT NULL THEN
    SELECT cp.rate INTO v_rate
    FROM public.customer_prices cp
    WHERE cp.tenant_id = p_tenant_id
      AND cp.customer_id = p_customer_id
      AND cp.product_id = p_product_id
      AND cp.is_active = TRUE
      AND cp.effective_from <= CURRENT_DATE
      AND (cp.effective_to IS NULL OR cp.effective_to >= CURRENT_DATE)
    LIMIT 1;

    IF v_rate IS NOT NULL THEN
      RETURN QUERY SELECT v_rate, 'customer'::TEXT;
      RETURN;
    END IF;
  END IF;

  -- Priority 3: Default product selling price
  SELECT p.default_selling_price INTO v_rate
  FROM public.products p
  WHERE p.tenant_id = p_tenant_id AND p.id = p_product_id;

  RETURN QUERY SELECT COALESCE(v_rate, 0::NUMERIC(18,4)), 'default'::TEXT;
END;
$$;

-- 3. Customer Credit Summary
CREATE OR REPLACE FUNCTION public.get_customer_credit_summary(
  p_tenant_id UUID,
  p_customer_id UUID
)
RETURNS TABLE(
  credit_limit NUMERIC(18,2),
  credit_limit_enabled BOOLEAN,
  outstanding_receivables NUMERIC(18,2),
  reserved_credit NUMERIC(18,2),
  available_credit NUMERIC(18,2)
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_limit NUMERIC(18,2);
  v_enabled BOOLEAN;
  v_outstanding NUMERIC(18,2);
  v_reserved NUMERIC(18,2);
BEGIN
  SELECT sc.credit_limit, sc.credit_limit_enabled
  INTO v_limit, v_enabled
  FROM public.supplier_customers sc
  WHERE sc.tenant_id = p_tenant_id AND sc.id = p_customer_id;

  SELECT COALESCE(SUM(le.debit - le.credit), 0)
  INTO v_outstanding
  FROM public.ledger_entries le
  WHERE le.tenant_id = p_tenant_id AND le.customer_id = p_customer_id;

  SELECT COALESCE(SUM(o.reserved_credit_amount), 0)
  INTO v_reserved
  FROM public.orders o
  WHERE o.tenant_id = p_tenant_id
    AND o.customer_id = p_customer_id
    AND o.status IN ('pending', 'accepted', 'processing', 'partially_delivered', 'delivered')
    AND o.billing_status <> 'billed';

  RETURN QUERY SELECT
    COALESCE(v_limit, 0),
    COALESCE(v_enabled, TRUE),
    v_outstanding,
    v_reserved,
    CASE
      WHEN NOT COALESCE(v_enabled, TRUE) THEN 999999999.99::NUMERIC(18,2)
      ELSE GREATEST(0, COALESCE(v_limit, 0) - v_outstanding - v_reserved)
    END;
END;
$$;

-- 4. Atomic Self-Service Supplier Onboarding
CREATE OR REPLACE FUNCTION public.onboard_supplier_tenant(
  p_business_name TEXT,
  p_business_type TEXT,
  p_owner_name TEXT,
  p_gst_registered BOOLEAN,
  p_gstin TEXT,
  p_pan TEXT,
  p_address TEXT,
  p_state TEXT,
  p_state_code TEXT,
  p_city TEXT,
  p_pin_code TEXT,
  p_email TEXT,
  p_mobile TEXT,
  p_invoice_prefix TEXT DEFAULT 'INV',
  p_order_prefix TEXT DEFAULT 'ORD',
  p_challan_prefix TEXT DEFAULT 'DC',
  p_receipt_prefix TEXT DEFAULT 'RCP',
  p_starting_number INTEGER DEFAULT 1
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_tenant_id UUID;
  v_trial_plan_id UUID;
  v_slug TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  v_slug := LOWER(REGEXP_REPLACE(p_business_name, '[^a-zA-Z0-9]+', '-', 'g')) || '-' || SUBSTRING(gen_random_uuid()::TEXT, 1, 6);

  INSERT INTO public.tenants (
    name, slug, business_type, owner_name, owner_user_id, gst_registered, gstin, pan,
    address, state, state_code, city, pin_code, email, mobile, created_by
  ) VALUES (
    p_business_name, v_slug, p_business_type, p_owner_name, v_user_id, p_gst_registered, p_gstin, p_pan,
    p_address, p_state, p_state_code, p_city, p_pin_code, p_email, p_mobile, v_user_id
  ) RETURNING id INTO v_tenant_id;

  INSERT INTO public.tenant_members (tenant_id, user_id, role_code, designation, created_by)
  VALUES (v_tenant_id, v_user_id, 'owner', 'Owner', v_user_id);

  INSERT INTO public.business_settings (
    tenant_id, invoice_prefix, order_prefix, challan_prefix, receipt_prefix, starting_doc_number
  ) VALUES (
    v_tenant_id, p_invoice_prefix, p_order_prefix, p_challan_prefix, p_receipt_prefix, p_starting_number
  );

  SELECT id INTO v_trial_plan_id FROM public.plans WHERE code = 'trial' LIMIT 1;
  IF v_trial_plan_id IS NOT NULL THEN
    INSERT INTO public.subscriptions (tenant_id, plan_id, billing_cycle, status, trial_starts_at, trial_ends_at)
    VALUES (v_tenant_id, v_trial_plan_id, 'trial', 'trial', NOW(), NOW() + INTERVAL '14 days');
  END IF;

  INSERT INTO public.audit_logs (tenant_id, actor_user_id, action, entity_type, entity_id, metadata)
  VALUES (v_tenant_id, v_user_id, 'tenant.onboarded', 'tenant', v_tenant_id, jsonb_build_object('business_name', p_business_name));

  RETURN v_tenant_id;
END;
$$;

-- 5. Atomic place_order() with Idempotency, Row Locking, Pricing, Discount, GST & Credit Check
CREATE OR REPLACE FUNCTION public.place_order(
  p_tenant_id UUID,
  p_customer_id UUID,
  p_site_id UUID,
  p_delivery_date DATE,
  p_items JSONB, -- [{ "product_id": uuid, "quantity": number }]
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

  -- Authorization check
  IF NOT (public.is_tenant_member(p_tenant_id) OR (public.is_buyer_for_customer(p_tenant_id, p_customer_id) AND public.has_site_access(p_site_id))) THEN
    RAISE EXCEPTION 'Unauthorized to place order for this customer/site';
  END IF;

  -- Subscription check
  IF NOT public.is_tenant_subscription_active(p_tenant_id) THEN
    RAISE EXCEPTION 'Supplier subscription is inactive or expired';
  END IF;

  -- Idempotency check
  IF p_idempotency_key IS NOT NULL THEN
    SELECT id INTO v_existing_order_id
    FROM public.orders
    WHERE tenant_id = p_tenant_id AND idempotency_key = p_idempotency_key;
    IF v_existing_order_id IS NOT NULL THEN
      RETURN v_existing_order_id;
    END IF;
  END IF;

  -- Lock customer row to serialize concurrent credit checks
  SELECT * INTO v_cust
  FROM public.supplier_customers
  WHERE tenant_id = p_tenant_id AND id = p_customer_id
  FOR UPDATE;

  IF v_cust IS NULL OR v_cust.status <> 'active' THEN
    RAISE EXCEPTION 'Customer account is not active';
  END IF;

  SELECT * INTO v_site
  FROM public.customer_sites
  WHERE tenant_id = p_tenant_id AND id = p_site_id AND customer_id = p_customer_id;

  IF v_site IS NULL OR v_site.status <> 'active' THEN
    RAISE EXCEPTION 'Delivery site is not active';
  END IF;

  -- Discount priority: site overrides customer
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
    p_tenant_id, v_order_number, p_delivery_date, p_customer_id, p_site_id, 'pending', p_source,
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

  -- Credit Limit Validation under customer row lock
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

-- 6. Atomic Complaint Approval & Credit Note Generation (prevents duplicate & excess claims)
CREATE OR REPLACE FUNCTION public.approve_complaint_with_credit_note(
  p_tenant_id UUID,
  p_issue_id UUID,
  p_approved_items JSONB, -- [{ "issue_item_id": uuid, "approved_qty": number }]
  p_remarks TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_issue RECORD;
  v_item JSONB;
  v_ii RECORD;
  v_cn_id UUID;
  v_cn_number TEXT;
  v_sub NUMERIC(18,2) := 0;
  v_tax NUMERIC(18,2) := 0;
  v_total NUMERIC(18,2) := 0;
  v_line_sub NUMERIC(18,2);
  v_line_tax NUMERIC(18,2);
BEGIN
  IF NOT public.has_tenant_permission(p_tenant_id, 'manage_complaints') THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT * INTO v_issue FROM public.issues WHERE tenant_id = p_tenant_id AND id = p_issue_id FOR UPDATE;
  IF v_issue IS NULL THEN
    RAISE EXCEPTION 'Complaint not found';
  END IF;
  IF v_issue.credit_note_id IS NOT NULL THEN
    RAISE EXCEPTION 'Credit note already generated for this complaint';
  END IF;

  v_cn_number := public.next_document_number(p_tenant_id, 'credit_note');
  INSERT INTO public.credit_notes (
    tenant_id, credit_note_number, customer_id, issue_id, reason, status, remarks, created_by
  ) VALUES (
    p_tenant_id, v_cn_number, v_issue.customer_id, p_issue_id, 'complaint_resolution', 'posted', p_remarks, v_user_id
  ) RETURNING id INTO v_cn_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_approved_items)
  LOOP
    SELECT * INTO v_ii FROM public.issue_items WHERE tenant_id = p_tenant_id AND id = (v_item->>'issue_item_id')::UUID;
    IF (v_item->>'approved_qty')::NUMERIC(18,4) > v_ii.claimed_qty THEN
      RAISE EXCEPTION 'Approved quantity cannot exceed claimed quantity';
    END IF;

    UPDATE public.issue_items SET approved_qty = (v_item->>'approved_qty')::NUMERIC(18,4) WHERE id = v_ii.id;

    v_line_sub := ROUND((v_item->>'approved_qty')::NUMERIC(18,4) * v_ii.unit_rate, 2);
    v_line_tax := ROUND(v_line_sub * (v_ii.gst_rate_pct / 100.0), 2);

    INSERT INTO public.credit_note_items (
      tenant_id, credit_note_id, product_id, description, quantity, rate, gst_rate_pct, tax_amount, line_total
    ) VALUES (
      p_tenant_id, v_cn_id, v_ii.product_id, 'Complaint resolution credit', (v_item->>'approved_qty')::NUMERIC(18,4), v_ii.unit_rate, v_ii.gst_rate_pct, v_line_tax, v_line_sub + v_line_tax
    );

    v_sub := v_sub + v_line_sub;
    v_tax := v_tax + v_line_tax;
    v_total := v_total + v_line_sub + v_line_tax;
  END LOOP;

  UPDATE public.credit_notes SET subtotal_amount = v_sub, tax_amount = v_tax, total_amount = v_total WHERE id = v_cn_id;
  UPDATE public.issues SET status = 'approved', approved_credit_amount = v_total, credit_note_id = v_cn_id, supplier_remarks = p_remarks, resolved_by = v_user_id, resolved_at = NOW() WHERE id = p_issue_id;

  INSERT INTO public.ledger_entries (
    tenant_id, customer_id, doc_type, doc_id, doc_number, particulars, debit, credit, created_by
  ) VALUES (
    p_tenant_id, v_issue.customer_id, 'credit_note', v_cn_id, v_cn_number, 'Credit Note against Complaint ' || v_issue.issue_number, 0, v_total, v_user_id
  );

  RETURN v_cn_id;
END;
$$;

