-- SupplySarthi 2.0: Secure Single-Use Invitation Acceptance RPC (Customer & Staff)

CREATE OR REPLACE FUNCTION public.accept_invitation(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_inv public.invitations%ROWTYPE;
  v_buyer_org_id UUID;
  v_cust_name TEXT;
  v_cust_mobile TEXT;
  v_user_email TEXT;
  v_user_name TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to accept an invitation.';
  END IF;

  IF p_token IS NULL OR trim(p_token) = '' THEN
    RAISE EXCEPTION 'Invitation token is required.';
  END IF;

  SELECT *
    INTO v_inv
    FROM public.invitations
   WHERE token_hash = trim(p_token)
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid invitation token.';
  END IF;

  IF v_inv.status <> 'pending' THEN
    RAISE EXCEPTION 'Invitation has already been used or revoked.';
  END IF;

  IF v_inv.expires_at < NOW() THEN
    UPDATE public.invitations SET status = 'expired' WHERE id = v_inv.id;
    RAISE EXCEPTION 'Invitation has expired.';
  END IF;

  SELECT email, full_name INTO v_user_email, v_user_name
    FROM public.profiles
   WHERE id = v_user_id;

  IF v_inv.invitation_type = 'staff' THEN
    IF v_inv.target_role_code IS NULL THEN
      RAISE EXCEPTION 'Invalid staff invitation role.';
    END IF;

    INSERT INTO public.tenant_members (tenant_id, user_id, role_code, designation, is_active, created_by)
    VALUES (
      v_inv.tenant_id,
      v_user_id,
      v_inv.target_role_code,
      initcap(replace(v_inv.target_role_code, '_', ' ')),
      TRUE,
      v_inv.created_by
    )
    ON CONFLICT (tenant_id, user_id) DO UPDATE
      SET role_code = EXCLUDED.role_code,
          is_active = TRUE,
          updated_at = NOW();

    UPDATE public.invitations
       SET status = 'accepted',
           accepted_by = v_user_id,
           accepted_at = NOW()
     WHERE id = v_inv.id;

    RETURN jsonb_build_object(
      'ok', TRUE,
      'type', 'staff',
      'tenant_id', v_inv.tenant_id,
      'role_code', v_inv.target_role_code
    );

  ELSIF v_inv.invitation_type = 'customer' THEN
    IF v_inv.target_customer_id IS NULL THEN
      RAISE EXCEPTION 'Invalid customer invitation reference.';
    END IF;

    -- Find existing buyer organization for this user, or create one
    SELECT bm.buyer_org_id
      INTO v_buyer_org_id
      FROM public.buyer_members bm
     WHERE bm.user_id = v_user_id
       AND bm.is_active = TRUE
     LIMIT 1;

    IF v_buyer_org_id IS NULL THEN
      SELECT business_name, mobile INTO v_cust_name, v_cust_mobile
        FROM public.supplier_customers
       WHERE id = v_inv.target_customer_id
         AND tenant_id = v_inv.tenant_id;

      INSERT INTO public.buyer_organizations (name, email, mobile, created_by)
      VALUES (
        COALESCE(NULLIF(trim(v_cust_name), ''), COALESCE(v_user_name, 'Buyer Organization')),
        v_user_email,
        COALESCE(v_cust_mobile, v_inv.mobile),
        v_user_id
      )
      RETURNING id INTO v_buyer_org_id;

      INSERT INTO public.buyer_members (buyer_org_id, user_id, role_code, is_active)
      VALUES (v_buyer_org_id, v_user_id, 'customer_owner', TRUE)
      ON CONFLICT (buyer_org_id, user_id) DO UPDATE
        SET is_active = TRUE;
    END IF;

    UPDATE public.supplier_customers
       SET buyer_org_id = v_buyer_org_id,
           updated_at = NOW()
     WHERE id = v_inv.target_customer_id
       AND tenant_id = v_inv.tenant_id;

    UPDATE public.invitations
       SET status = 'accepted',
           accepted_by = v_user_id,
           accepted_at = NOW()
     WHERE id = v_inv.id;

    RETURN jsonb_build_object(
      'ok', TRUE,
      'type', 'customer',
      'tenant_id', v_inv.tenant_id,
      'customer_id', v_inv.target_customer_id,
      'buyer_org_id', v_buyer_org_id
    );
  END IF;

  RAISE EXCEPTION 'Unsupported invitation type.';
END;
$$;

REVOKE EXECUTE ON FUNCTION public.accept_invitation(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_invitation(TEXT) TO authenticated;

