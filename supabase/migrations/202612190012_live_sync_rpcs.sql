-- SupplySarthi 2.0 — Migration 012: Live Sync Atomic RPCs for Delivered Rate, Credit/Debit Notes & Customer Opening Balance

-- 1. Update delivered rate (pre-invoicing only, audited in delivered_rate_adjustments)
CREATE OR REPLACE FUNCTION public.update_delivered_rate(
  p_tenant_id UUID,
  p_delivery_item_id UUID,
  p_new_rate NUMERIC(18,4),
  p_reason TEXT DEFAULT 'Market rate revision'
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_di RECORD;
  v_del RECORD;
BEGIN
  IF v_user_id IS NULL OR NOT public.has_tenant_permission(p_tenant_id, 'manage_pricing') THEN
    RAISE EXCEPTION 'Unauthorized to adjust delivered rate';
  END IF;

  SELECT * INTO v_di FROM public.delivery_items WHERE tenant_id = p_tenant_id AND id = p_delivery_item_id FOR UPDATE;
  IF v_di IS NULL THEN RAISE EXCEPTION 'Delivery item not found'; END IF;

  SELECT * INTO v_del FROM public.deliveries WHERE tenant_id = p_tenant_id AND id = v_di.delivery_id;
  IF v_del.billing_status = 'billed' OR v_di.billed_qty >= v_di.delivered_qty THEN
    RAISE EXCEPTION 'Cannot adjust rate on an already invoiced delivery';
  END IF;

  INSERT INTO public.delivered_rate_adjustments (tenant_id, delivery_item_id, old_rate, new_rate, reason, adjusted_by)
  VALUES (p_tenant_id, p_delivery_item_id, v_di.billing_rate, p_new_rate, p_reason, v_user_id);

  UPDATE public.delivery_items SET billing_rate = p_new_rate WHERE id = p_delivery_item_id;
END;
$$;

-- 2. Create standalone Credit Note + Ledger entry atomically
CREATE OR REPLACE FUNCTION public.create_credit_note(
  p_tenant_id UUID,
  p_customer_id UUID,
  p_amount NUMERIC(18,2),
  p_reason TEXT DEFAULT 'price_difference',
  p_remarks TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_cn_id UUID;
  v_cn_number TEXT;
  v_reason TEXT;
BEGIN
  IF v_user_id IS NULL OR NOT public.has_tenant_permission(p_tenant_id, 'manage_credit_notes') THEN
    RAISE EXCEPTION 'Unauthorized to create credit note';
  END IF;
  IF p_amount <= 0 THEN RAISE EXCEPTION 'Amount must be greater than zero'; END IF;

  v_reason := CASE WHEN p_reason IN ('damaged_goods','missing_quantity','product_return','price_difference','discount_adjustment','complaint_resolution','other') THEN p_reason ELSE 'other' END;
  v_cn_number := public.next_document_number(p_tenant_id, 'credit_note');

  INSERT INTO public.credit_notes (tenant_id, credit_note_number, customer_id, reason, subtotal_amount, tax_amount, total_amount, status, remarks, created_by)
  VALUES (p_tenant_id, v_cn_number, p_customer_id, v_reason, p_amount, 0, p_amount, 'posted', p_remarks, v_user_id)
  RETURNING id INTO v_cn_id;

  INSERT INTO public.ledger_entries (tenant_id, customer_id, doc_type, doc_id, doc_number, particulars, debit, credit, created_by)
  VALUES (p_tenant_id, p_customer_id, 'credit_note', v_cn_id, v_cn_number, 'Credit Note (' || v_reason || ')', 0, p_amount, v_user_id);

  RETURN v_cn_id;
END;
$$;

-- 3. Create standalone Debit Note + Ledger entry atomically
CREATE OR REPLACE FUNCTION public.create_debit_note(
  p_tenant_id UUID,
  p_customer_id UUID,
  p_amount NUMERIC(18,2),
  p_reason TEXT DEFAULT 'freight_adjustment',
  p_remarks TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_dn_id UUID;
  v_dn_number TEXT;
  v_reason TEXT;
BEGIN
  IF v_user_id IS NULL OR NOT public.has_tenant_permission(p_tenant_id, 'manage_debit_notes') THEN
    RAISE EXCEPTION 'Unauthorized to create debit note';
  END IF;
  IF p_amount <= 0 THEN RAISE EXCEPTION 'Amount must be greater than zero'; END IF;

  v_reason := CASE WHEN p_reason IN ('additional_charges','rate_difference','short_billing','freight_adjustment','other') THEN p_reason ELSE 'other' END;
  v_dn_number := public.next_document_number(p_tenant_id, 'debit_note');

  INSERT INTO public.debit_notes (tenant_id, debit_note_number, customer_id, reason, subtotal_amount, tax_amount, total_amount, status, remarks, created_by)
  VALUES (p_tenant_id, v_dn_number, p_customer_id, v_reason, p_amount, 0, p_amount, 'posted', p_remarks, v_user_id)
  RETURNING id INTO v_dn_id;

  INSERT INTO public.ledger_entries (tenant_id, customer_id, doc_type, doc_id, doc_number, particulars, debit, credit, created_by)
  VALUES (p_tenant_id, p_customer_id, 'debit_note', v_dn_id, v_dn_number, 'Debit Note (' || v_reason || ')', p_amount, 0, v_user_id);

  RETURN v_dn_id;
END;
$$;

-- 4. Create customer with subscription limit check & opening balance ledger entry
CREATE OR REPLACE FUNCTION public.create_supplier_customer_with_balance(
  p_tenant_id UUID,
  p_customer_code TEXT,
  p_business_name TEXT,
  p_contact_person TEXT,
  p_mobile TEXT,
  p_email TEXT,
  p_gstin TEXT,
  p_billing_address TEXT,
  p_state TEXT,
  p_state_code TEXT,
  p_city TEXT,
  p_pin_code TEXT,
  p_opening_balance NUMERIC(18,2) DEFAULT 0,
  p_opening_balance_type TEXT DEFAULT 'debit',
  p_credit_limit_enabled BOOLEAN DEFAULT TRUE,
  p_credit_limit NUMERIC(18,2) DEFAULT 0,
  p_credit_period_days INTEGER DEFAULT 15,
  p_default_discount_pct NUMERIC(7,4) DEFAULT 0,
  p_payment_terms TEXT DEFAULT 'Net 15 Days',
  p_billing_frequency TEXT DEFAULT 'monthly'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_customer_id UUID;
  v_max_customers INTEGER;
  v_current_count INTEGER;
BEGIN
  IF v_user_id IS NULL OR NOT public.has_tenant_permission(p_tenant_id, 'manage_customers') THEN
    RAISE EXCEPTION 'Unauthorized to create customer';
  END IF;

  SELECT p.max_customers INTO v_max_customers
  FROM public.subscriptions s JOIN public.plans p ON p.id = s.plan_id
  WHERE s.tenant_id = p_tenant_id LIMIT 1;

  SELECT COUNT(*) INTO v_current_count FROM public.supplier_customers WHERE tenant_id = p_tenant_id;
  IF v_max_customers IS NOT NULL AND v_current_count >= v_max_customers THEN
    RAISE EXCEPTION 'Customer limit (%) reached for your subscription plan. Please upgrade.', v_max_customers;
  END IF;

  INSERT INTO public.supplier_customers (
    tenant_id, customer_code, business_name, contact_person, mobile, email, gstin,
    billing_address, state, state_code, city, pin_code, opening_balance, opening_balance_type,
    credit_limit_enabled, credit_limit, credit_period_days, default_discount_pct,
    payment_terms, billing_frequency, status, created_by
  ) VALUES (
    p_tenant_id, p_customer_code, p_business_name, p_contact_person, p_mobile, NULLIF(p_email,''), NULLIF(p_gstin,''),
    p_billing_address, p_state, p_state_code, p_city, p_pin_code, p_opening_balance, p_opening_balance_type,
    p_credit_limit_enabled, p_credit_limit, p_credit_period_days, p_default_discount_pct,
    p_payment_terms, p_billing_frequency, 'active', v_user_id
  ) RETURNING id INTO v_customer_id;

  IF p_opening_balance > 0 THEN
    INSERT INTO public.ledger_entries (tenant_id, customer_id, doc_type, doc_number, particulars, debit, credit, created_by)
    VALUES (
      p_tenant_id, v_customer_id, 'opening_balance', 'OPEN-BAL', 'Opening Balance B/F',
      CASE WHEN p_opening_balance_type = 'debit' THEN p_opening_balance ELSE 0 END,
      CASE WHEN p_opening_balance_type = 'credit' THEN p_opening_balance ELSE 0 END,
      v_user_id
    );
  END IF;

  RETURN v_customer_id;
END;
$$;

-- Restrict execution to authenticated users only
REVOKE EXECUTE ON FUNCTION public.update_delivered_rate(UUID, UUID, NUMERIC, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_delivered_rate(UUID, UUID, NUMERIC, TEXT) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.create_credit_note(UUID, UUID, NUMERIC, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_credit_note(UUID, UUID, NUMERIC, TEXT, TEXT) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.create_debit_note(UUID, UUID, NUMERIC, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_debit_note(UUID, UUID, NUMERIC, TEXT, TEXT) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.create_supplier_customer_with_balance(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, NUMERIC, TEXT, BOOLEAN, NUMERIC, INTEGER, NUMERIC, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_supplier_customer_with_balance(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, NUMERIC, TEXT, BOOLEAN, NUMERIC, INTEGER, NUMERIC, TEXT, TEXT) TO authenticated;

