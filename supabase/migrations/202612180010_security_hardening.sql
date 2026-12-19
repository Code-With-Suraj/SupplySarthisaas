-- SupplySarthi 2.0 — Migration 010: Security Hardening (Advisor Fixes)

ALTER FUNCTION public.set_updated_at() SET search_path = public;

-- Revoke anon/public EXECUTE on all SECURITY DEFINER RPCs; grant only to authenticated where needed
REVOKE EXECUTE ON FUNCTION public.next_document_number(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.next_document_number(UUID, TEXT, TEXT) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.get_effective_product_price(UUID, UUID, UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_effective_product_price(UUID, UUID, UUID, UUID) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.get_customer_credit_summary(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_customer_credit_summary(UUID, UUID) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.onboard_supplier_tenant(TEXT, TEXT, TEXT, BOOLEAN, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.onboard_supplier_tenant(TEXT, TEXT, TEXT, BOOLEAN, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.place_order(UUID, UUID, UUID, DATE, JSONB, TEXT, TEXT, TEXT, BOOLEAN, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.place_order(UUID, UUID, UUID, DATE, JSONB, TEXT, TEXT, TEXT, BOOLEAN, TEXT) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.approve_complaint_with_credit_note(UUID, UUID, JSONB, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_complaint_with_credit_note(UUID, UUID, JSONB, TEXT) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.record_delivery(UUID, UUID, JSONB, DATE, TEXT, TEXT, BOOLEAN, BOOLEAN, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_delivery(UUID, UUID, JSONB, DATE, TEXT, TEXT, BOOLEAN, BOOLEAN, TEXT) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.generate_invoice(UUID, UUID, UUID[], TEXT, DATE, UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.generate_invoice(UUID, UUID, UUID[], TEXT, DATE, UUID, TEXT) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.record_payment(UUID, UUID, NUMERIC, TEXT, DATE, TEXT, TEXT, TEXT, JSONB, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_payment(UUID, UUID, NUMERIC, TEXT, DATE, TEXT, TEXT, TEXT, JSONB, TEXT) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.reverse_payment(UUID, UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reverse_payment(UUID, UUID, TEXT) TO authenticated;

