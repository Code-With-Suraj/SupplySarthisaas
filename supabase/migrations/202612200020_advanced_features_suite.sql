-- SupplySarthi 2.0 — Migration 020: Configurable 8 Advanced Plan Features
-- Enables Super Admin toggle control in /platform/plans with instant sync
-- to Supplier Portal & Landing Page via public.plan_features + Supabase Realtime.

INSERT INTO public.plan_features (plan_id, feature_key, feature_label, is_enabled)
SELECT
  p.id,
  f.feature_key,
  f.feature_label,
  CASE
    WHEN f.all_plans THEN TRUE
    WHEN p.code IN ('growth', 'business') THEN TRUE
    ELSE FALSE
  END AS is_enabled
FROM public.plans p
CROSS JOIN (
  VALUES
    ('digital_pod', 'Digital Proof of Delivery (POD)', TRUE),
    ('delivery_rate_override', 'Delivery-Time Rate Change', TRUE),
    ('manual_invoice', 'Manual Invoice Generation', TRUE),
    ('smart_procurement', 'Smart Procurement Planning', FALSE),
    ('procurement_pdf', 'Professional Procurement PDF', FALSE),
    ('automatic_payment_recovery', 'Automatic Payment Recovery', FALSE),
    ('customer_profitability', 'Customer-wise Actual Profitability', FALSE),
    ('eway_bill', 'E-Way Bill Generation', FALSE),
    ('gstr1_export', 'GSTR-1 Export & Validation', FALSE)
) AS f(feature_key, feature_label, all_plans)
ON CONFLICT (plan_id, feature_key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.has_feature_access(
  p_tenant_id UUID,
  p_feature_key TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_plan_id UUID;
  v_plan_code TEXT;
  v_sub_status TEXT;
  v_is_enabled BOOLEAN;
BEGIN
  IF public.is_platform_admin() THEN
    RETURN TRUE;
  END IF;
  IF NOT public.is_tenant_member(p_tenant_id) THEN
    RETURN FALSE;
  END IF;

  SELECT s.plan_id, p.code, s.status
    INTO v_plan_id, v_plan_code, v_sub_status
  FROM public.subscriptions s
  JOIN public.plans p ON p.id = s.plan_id
  WHERE s.tenant_id = p_tenant_id
  ORDER BY s.created_at DESC
  LIMIT 1;

  IF v_plan_id IS NULL OR v_sub_status IN ('expired', 'suspended', 'cancelled') THEN
    RETURN FALSE;
  END IF;

  SELECT pf.is_enabled
    INTO v_is_enabled
  FROM public.plan_features pf
  WHERE pf.plan_id = v_plan_id
    AND pf.feature_key = p_feature_key
  LIMIT 1;

  IF v_is_enabled IS NOT NULL THEN
    RETURN v_is_enabled;
  END IF;

  IF p_feature_key IN ('digital_pod', 'delivery_rate_override', 'manual_invoice') THEN
    RETURN TRUE;
  END IF;
  RETURN v_plan_code IN ('growth', 'business');
END;
$$;

GRANT EXECUTE ON FUNCTION public.has_feature_access(UUID, TEXT) TO authenticated;

