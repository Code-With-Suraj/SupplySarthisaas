-- SupplySarthi 2.0 — Migration: Privacy-Safe Buyer Supplier Availability RPC
-- Allows connected buyers to know ONLY whether a supplier's ordering portal is
-- currently available (true/false), without exposing subscription status, plan,
-- billing dates, or payment details.

CREATE OR REPLACE FUNCTION public.get_buyer_supplier_availability(p_tenant_ids UUID[])
RETURNS TABLE (tenant_id UUID, is_available BOOLEAN)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT
    t.id AS tenant_id,
    (
      t.status = 'active'
      AND public.is_tenant_subscription_active(t.id)
    ) AS is_available
  FROM public.tenants t
  WHERE t.id = ANY(COALESCE(p_tenant_ids, ARRAY[]::UUID[]))
    AND EXISTS (
      SELECT 1
      FROM public.supplier_customers sc
      JOIN public.buyer_members bm ON bm.buyer_org_id = sc.buyer_org_id
      WHERE sc.tenant_id = t.id
        AND bm.user_id = auth.uid()
        AND bm.is_active = TRUE
    );
$$;

REVOKE ALL ON FUNCTION public.get_buyer_supplier_availability(UUID[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_buyer_supplier_availability(UUID[]) TO authenticated;
