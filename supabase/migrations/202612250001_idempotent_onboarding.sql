-- =====================================================================
-- Migration: Idempotent Supplier Onboarding & Duplicate Tenant Guard
-- Fixes race condition where concurrent hydrateSupabaseSession() calls
-- (e.g. App mount + AuthCallbackPage + StrictMode) created 2 identical
-- tenants for the same user on first login after email confirmation.
-- =====================================================================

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
  v_existing_tenant_id UUID;
  v_tenant_id UUID;
  v_trial_plan_id UUID;
  v_slug TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- Serialize concurrent onboarding attempts for the same user inside this transaction.
  PERFORM pg_advisory_xact_lock(hashtext('onboard_supplier_tenant:' || v_user_id::TEXT));

  -- Idempotency check: if this user already owns or belongs to an active tenant, return it.
  SELECT t.id INTO v_existing_tenant_id
  FROM public.tenants t
  WHERE t.owner_user_id = v_user_id
  ORDER BY t.created_at ASC
  LIMIT 1;

  IF v_existing_tenant_id IS NOT NULL THEN
    RETURN v_existing_tenant_id;
  END IF;

  SELECT tm.tenant_id INTO v_existing_tenant_id
  FROM public.tenant_members tm
  WHERE tm.user_id = v_user_id
    AND tm.is_active = TRUE
    AND tm.role_code = 'owner'
  ORDER BY tm.created_at ASC
  LIMIT 1;

  IF v_existing_tenant_id IS NOT NULL THEN
    RETURN v_existing_tenant_id;
  END IF;

  v_slug := LOWER(REGEXP_REPLACE(COALESCE(NULLIF(TRIM(p_business_name), ''), 'supplier'), '[^a-zA-Z0-9]+', '-', 'g'))
            || '-' || SUBSTRING(gen_random_uuid()::TEXT, 1, 6);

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

-- Ensure execute permissions remain strictly authenticated-only.
REVOKE EXECUTE ON FUNCTION public.onboard_supplier_tenant(TEXT, TEXT, TEXT, BOOLEAN, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.onboard_supplier_tenant(TEXT, TEXT, TEXT, BOOLEAN, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER) TO authenticated;
