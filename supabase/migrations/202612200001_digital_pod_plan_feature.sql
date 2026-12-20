-- SupplySarthi 2.0 — Migration: Digital Proof of Delivery (POD) plan feature
-- Enabled by default for ALL plans (trial, starter, growth, business).
-- Super Admin can toggle it per plan from /platform/plans.

INSERT INTO public.plan_features (plan_id, feature_key, feature_label, is_enabled)
SELECT
  p.id,
  'digital_pod',
  'Digital Proof of Delivery (POD)',
  TRUE
FROM public.plans p
ON CONFLICT (plan_id, feature_key) DO NOTHING;

