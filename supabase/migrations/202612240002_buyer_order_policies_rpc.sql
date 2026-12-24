-- SupplySarthi 2.0 — Migration: Safe Buyer Order Policy Read RPC
-- Allows authenticated buyers to read ONLY their connected suppliers' buyer-facing order
-- policy fields (edit/delete time windows, cutoff time, tax-inclusive flag) without opening
-- the full business_settings table (which contains internal numbering & Tally configs).

CREATE OR REPLACE FUNCTION public.get_buyer_order_policies(
  p_tenant_ids UUID[]
)
RETURNS TABLE (
  tenant_id UUID,
  buyer_same_day_edit_window_minutes INTEGER,
  buyer_future_edit_window_minutes INTEGER,
  order_cutoff_time TIME,
  tax_inclusive_pricing BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id UUID := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_tenant_ids IS NULL OR array_length(p_tenant_ids, 1) IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT DISTINCT
    bs.tenant_id,
    COALESCE(bs.buyer_same_day_edit_window_minutes, 30)::INTEGER,
    COALESCE(bs.buyer_future_edit_window_minutes, 120)::INTEGER,
    COALESCE(bs.order_cutoff_time, '20:00:00'::TIME),
    COALESCE(bs.tax_inclusive_pricing, FALSE)
  FROM public.business_settings bs
  JOIN public.supplier_customers sc ON sc.tenant_id = bs.tenant_id
  JOIN public.buyer_members bm ON bm.buyer_org_id = sc.buyer_org_id
  WHERE bs.tenant_id = ANY(p_tenant_ids)
    AND bm.user_id = v_user_id
    AND bm.is_active = TRUE;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_buyer_order_policies(UUID[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_buyer_order_policies(UUID[]) TO authenticated;

NOTIFY pgrst, 'reload schema';
