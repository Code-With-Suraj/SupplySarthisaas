-- SupplySarthi 2.0 — Migration 020: Eight Advanced Business Features
-- Features:
--   ALL ACTIVE PLANS: digital_pod, delivery_rate_override, manual_invoice
--   GROWTH & BUSINESS: smart_procurement, procurement_pdf,
--                      automatic_payment_recovery, customer_profitability,
--                      eway_bill, gstr1_export
--
-- Non-destructive migration. Uses IF NOT EXISTS throughout.
-- Rollback guide is provided at the end of this file as SQL comments.

-- ============================================================================
-- 1. PLAN FEATURE ENTITLEMENTS (Super Admin configurable -> syncs live)
-- ============================================================================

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
    ('smart_procurement', 'Smart Procurement Planning', FALSE),
    ('procurement_pdf', 'Professional Procurement PDF', FALSE),
    ('digital_pod', 'Digital Proof of Delivery (POD)', TRUE),
    ('automatic_payment_recovery', 'Automatic Payment Recovery', FALSE),
    ('customer_profitability', 'Customer-wise Actual Profitability', FALSE),
    ('delivery_rate_override', 'Delivery Time Rate Change', TRUE),
    ('manual_invoice', 'Manual Invoice Generation', TRUE),
    ('eway_bill', 'E-Way Bill Generation', FALSE),
    ('gstr1_export', 'GSTR-1 Export & Validation', FALSE)
) AS f(feature_key, feature_label, all_plans)
ON CONFLICT (plan_id, feature_key) DO NOTHING;

-- Backend authoritative entitlement check RPC / helper
CREATE OR REPLACE FUNCTION public.tenant_has_feature(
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
  v_plan_code TEXT;
  v_sub_status TEXT;
  v_is_enabled BOOLEAN;
BEGIN
  IF public.is_platform_admin() THEN
    RETURN TRUE;
  END IF;

  SELECT s.plan_code, s.status
  INTO v_plan_code, v_sub_status
  FROM public.subscriptions s
  WHERE s.tenant_id = p_tenant_id
  ORDER BY s.created_at DESC
  LIMIT 1;

  IF v_plan_code IS NULL OR v_sub_status IN ('expired', 'suspended', 'cancelled') THEN
    RETURN FALSE;
  END IF;

  SELECT pf.is_enabled
  INTO v_is_enabled
  FROM public.plan_features pf
  JOIN public.plans p ON p.id = pf.plan_id
  WHERE p.code = v_plan_code
    AND pf.feature_key = p_feature_key
  LIMIT 1;

  IF v_is_enabled IS NOT NULL THEN
    RETURN v_is_enabled;
  END IF;

  -- Fallback defaults when feature row is absent
  IF p_feature_key IN ('digital_pod', 'delivery_rate_override', 'manual_invoice') THEN
    RETURN TRUE;
  END IF;

  RETURN v_plan_code IN ('growth', 'business');
END;
$$;

GRANT EXECUTE ON FUNCTION public.tenant_has_feature(UUID, TEXT) TO authenticated;

-- ============================================================================
-- 2. FEATURE 1: SMART PROCUREMENT PLANNING
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.procurement_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  default_safety_stock_pct NUMERIC(7,4) NOT NULL DEFAULT 0 CHECK (default_safety_stock_pct >= 0),
  default_wastage_pct NUMERIC(7,4) NOT NULL DEFAULT 0 CHECK (default_wastage_pct >= 0),
  include_pending_orders_default BOOLEAN NOT NULL DEFAULT FALSE,
  default_timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  updated_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id)
);

CREATE TABLE IF NOT EXISTS public.procurement_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  plan_number TEXT NOT NULL,
  delivery_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'approved', 'converted', 'cancelled')),
  include_pending_orders BOOLEAN NOT NULL DEFAULT FALSE,
  total_orders INTEGER NOT NULL DEFAULT 0,
  total_customers INTEGER NOT NULL DEFAULT 0,
  total_products INTEGER NOT NULL DEFAULT 0,
  items_to_purchase INTEGER NOT NULL DEFAULT 0,
  estimated_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  remarks TEXT,
  prepared_by UUID REFERENCES auth.users(id),
  approved_by UUID REFERENCES auth.users(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, plan_number)
);

CREATE TABLE IF NOT EXISTS public.procurement_plan_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES public.procurement_plans(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id),
  unit_code TEXT NOT NULL,
  confirmed_demand NUMERIC(18,4) NOT NULL DEFAULT 0,
  already_delivered NUMERIC(18,4) NOT NULL DEFAULT 0,
  remaining_demand NUMERIC(18,4) NOT NULL DEFAULT 0,
  usable_stock NUMERIC(18,4) NOT NULL DEFAULT 0,
  incoming_qty NUMERIC(18,4) NOT NULL DEFAULT 0,
  safety_stock NUMERIC(18,4) NOT NULL DEFAULT 0,
  wastage_allowance NUMERIC(18,4) NOT NULL DEFAULT 0,
  net_required_qty NUMERIC(18,4) NOT NULL DEFAULT 0,
  suggested_qty NUMERIC(18,4) NOT NULL DEFAULT 0,
  final_qty NUMERIC(18,4) NOT NULL DEFAULT 0,
  pack_size NUMERIC(18,4) NOT NULL DEFAULT 1,
  estimated_rate NUMERIC(18,4) NOT NULL DEFAULT 0,
  estimated_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  vendor_id UUID,
  is_excluded BOOLEAN NOT NULL DEFAULT FALSE,
  exclude_reason TEXT,
  remarks TEXT,
  is_manual_item BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_procurement_plans_tenant_date
  ON public.procurement_plans (tenant_id, delivery_date DESC);
CREATE INDEX IF NOT EXISTS idx_procurement_plan_items_plan
  ON public.procurement_plan_items (tenant_id, plan_id);

-- ============================================================================
-- 3. FEATURE 2 & 5: DIGITAL PROOF OF DELIVERY & RATE OVERRIDE HISTORY
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.delivery_proofs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  delivery_id UUID NOT NULL REFERENCES public.deliveries(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.supplier_customers(id),
  receiver_name TEXT NOT NULL,
  receiver_designation TEXT,
  receiver_mobile TEXT,
  delivery_person TEXT,
  vehicle_number TEXT,
  latitude NUMERIC(10,7),
  longitude NUMERIC(10,7),
  signature_storage_path TEXT,
  otp_verified BOOLEAN NOT NULL DEFAULT FALSE,
  verification_status TEXT NOT NULL DEFAULT 'verified' CHECK (verification_status IN ('pending', 'verified', 'disputed', 'rejected')),
  remarks TEXT,
  acknowledged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, delivery_id)
);

CREATE TABLE IF NOT EXISTS public.delivery_evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  proof_id UUID NOT NULL REFERENCES public.delivery_proofs(id) ON DELETE CASCADE,
  evidence_type TEXT NOT NULL CHECK (evidence_type IN ('delivery_photo', 'material_photo', 'signed_challan', 'signature', 'other')),
  storage_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size_bytes INTEGER NOT NULL CHECK (file_size_bytes > 0 AND file_size_bytes <= 10485760),
  uploaded_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.delivery_rate_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  delivery_id UUID NOT NULL REFERENCES public.deliveries(id) ON DELETE CASCADE,
  delivery_item_id UUID NOT NULL REFERENCES public.delivery_items(id) ON DELETE CASCADE,
  original_rate NUMERIC(18,4) NOT NULL,
  previous_rate NUMERIC(18,4) NOT NULL,
  revised_rate NUMERIC(18,4) NOT NULL CHECK (revised_rate >= 0),
  reason TEXT NOT NULL,
  approval_status TEXT NOT NULL DEFAULT 'approved' CHECK (approval_status IN ('pending_approval', 'approved', 'rejected')),
  changed_by UUID REFERENCES auth.users(id),
  changed_by_name TEXT,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_delivery_proofs_tenant_delivery
  ON public.delivery_proofs (tenant_id, delivery_id);
CREATE INDEX IF NOT EXISTS idx_delivery_rate_history_item
  ON public.delivery_rate_history (tenant_id, delivery_item_id, changed_at DESC);

-- Private storage bucket for delivery evidence (photos, signed challans, signatures)
INSERT INTO storage.buckets (id, name, public)
VALUES ('delivery-evidence', 'delivery-evidence', FALSE)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 4. FEATURE 3: AUTOMATIC PAYMENT RECOVERY
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.reminder_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  days_offset INTEGER NOT NULL, -- negative = before due, 0 = on due date, positive = overdue
  channel TEXT NOT NULL DEFAULT 'whatsapp' CHECK (channel IN ('whatsapp', 'email', 'in_app')),
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'hi')),
  template_text TEXT NOT NULL,
  min_outstanding_amount NUMERIC(18,2) NOT NULL DEFAULT 1 CHECK (min_outstanding_amount >= 0),
  max_reminders INTEGER NOT NULL DEFAULT 3 CHECK (max_reminders >= 1),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  auto_hold_orders BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.payment_promises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.supplier_customers(id),
  invoice_id UUID REFERENCES public.invoices(id),
  promised_amount NUMERIC(18,2) NOT NULL CHECK (promised_amount > 0),
  fulfilled_amount NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (fulfilled_amount >= 0),
  promised_date DATE NOT NULL,
  contact_person TEXT,
  remarks TEXT,
  next_followup_date DATE,
  assigned_staff_name TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'partially_fulfilled', 'fulfilled', 'broken', 'rescheduled', 'cancelled')),
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.reminder_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.supplier_customers(id),
  invoice_id UUID REFERENCES public.invoices(id),
  rule_id UUID REFERENCES public.reminder_rules(id) ON DELETE SET NULL,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'email', 'in_app', 'manual_whatsapp')),
  outstanding_snapshot NUMERIC(18,2) NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('queued', 'sent', 'delivered', 'failed', 'skipped', 'manual_link_opened')),
  skip_reason TEXT,
  message_preview TEXT,
  idempotency_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_payment_promises_tenant_date
  ON public.payment_promises (tenant_id, promised_date, status);
CREATE INDEX IF NOT EXISTS idx_reminder_logs_tenant_created
  ON public.reminder_logs (tenant_id, created_at DESC);

-- ============================================================================
-- 5. FEATURE 4: CUSTOMER-WISE ACTUAL PROFITABILITY & EXPENSES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.customer_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  expense_date DATE NOT NULL,
  category TEXT NOT NULL CHECK (category IN (
    'vehicle_rent', 'fuel', 'driver_expense', 'loading_unloading',
    'packing', 'transportation', 'delivery_charge', 'labour',
    'damage', 'wastage', 'other_direct'
  )),
  description TEXT NOT NULL,
  amount NUMERIC(18,2) NOT NULL CHECK (amount > 0),
  allocation_method TEXT NOT NULL DEFAULT 'direct_customer' CHECK (allocation_method IN (
    'direct_customer', 'direct_site', 'equal', 'sales_value', 'delivery_count', 'manual'
  )),
  customer_id UUID REFERENCES public.supplier_customers(id),
  site_id UUID REFERENCES public.customer_sites(id),
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.expense_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  expense_id UUID NOT NULL REFERENCES public.customer_expenses(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.supplier_customers(id),
  site_id UUID REFERENCES public.customer_sites(id),
  allocated_amount NUMERIC(18,2) NOT NULL CHECK (allocated_amount >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customer_expenses_tenant_date
  ON public.customer_expenses (tenant_id, expense_date DESC);

-- ============================================================================
-- 6. FEATURE 6: MANUAL INVOICE EXTENSIONS
-- ============================================================================

ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS is_manual BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS supply_category TEXT NOT NULL DEFAULT 'taxable',
  ADD COLUMN IF NOT EXISTS reverse_charge BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS po_reference TEXT,
  ADD COLUMN IF NOT EXISTS eway_bill_number TEXT,
  ADD COLUMN IF NOT EXISTS cancelled_reason TEXT;

-- ============================================================================
-- 7. FEATURE 7: E-WAY BILL MANAGEMENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.eway_bills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL CHECK (source_type IN ('invoice', 'challan')),
  source_id UUID NOT NULL,
  doc_number TEXT NOT NULL,
  doc_date DATE NOT NULL,
  customer_id UUID REFERENCES public.supplier_customers(id),
  ewb_number TEXT,
  ewb_date TIMESTAMPTZ,
  valid_until TIMESTAMPTZ,
  supply_type TEXT NOT NULL DEFAULT 'O' CHECK (supply_type IN ('O', 'I')),
  sub_supply_type TEXT NOT NULL DEFAULT '1',
  doc_type TEXT NOT NULL DEFAULT 'INV' CHECK (doc_type IN ('INV', 'CHL', 'BIL', 'OTH')),
  supplier_gstin TEXT,
  recipient_gstin TEXT,
  from_pincode TEXT NOT NULL,
  to_pincode TEXT NOT NULL,
  transport_mode TEXT NOT NULL DEFAULT '1' CHECK (transport_mode IN ('1', '2', '3', '4')),
  transporter_id TEXT,
  transporter_name TEXT,
  trans_doc_no TEXT,
  trans_doc_date DATE,
  vehicle_number TEXT,
  vehicle_type TEXT NOT NULL DEFAULT 'R' CHECK (vehicle_type IN ('R', 'O')),
  distance_km INTEGER NOT NULL DEFAULT 1 CHECK (distance_km >= 0 AND distance_km <= 4000),
  total_value NUMERIC(18,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN (
    'draft', 'validation_failed', 'ready', 'processing', 'generated',
    'externally_recorded', 'cancelled', 'expired', 'failed', 'reconciliation_required'
  )),
  verification_source TEXT NOT NULL DEFAULT 'portal_assisted' CHECK (verification_source IN ('api_verified', 'portal_assisted', 'external_entry')),
  cancel_reason TEXT,
  payload_snapshot JSONB,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_eway_bills_tenant_doc
  ON public.eway_bills (tenant_id, doc_date DESC, status);

-- ============================================================================
-- 8. FEATURE 8: GSTR-1 SNAPSHOTS & PERIOD LOCKS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.gst_report_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  return_type TEXT NOT NULL DEFAULT 'GSTR1',
  tax_period TEXT NOT NULL, -- YYYY-MM
  financial_year TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN (
    'draft', 'validation_pending', 'ready_for_export', 'exported', 'uploaded', 'externally_filed', 'verified_filed'
  )),
  filing_reference TEXT,
  total_taxable_value NUMERIC(18,2) NOT NULL DEFAULT 0,
  total_tax NUMERIC(18,2) NOT NULL DEFAULT 0,
  total_invoices INTEGER NOT NULL DEFAULT 0,
  error_count INTEGER NOT NULL DEFAULT 0,
  summary_json JSONB,
  exported_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.gst_period_locks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  tax_period TEXT NOT NULL,
  return_type TEXT NOT NULL DEFAULT 'GSTR1',
  is_locked BOOLEAN NOT NULL DEFAULT TRUE,
  locked_by UUID REFERENCES auth.users(id),
  locked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT,
  UNIQUE (tenant_id, tax_period, return_type)
);

-- ============================================================================
-- 9. ROW LEVEL SECURITY (Multi-Tenant Isolation)
-- ============================================================================

DO $$
DECLARE
  v_table TEXT;
  v_tables TEXT[] := ARRAY[
    'procurement_settings', 'procurement_plans', 'procurement_plan_items',
    'delivery_proofs', 'delivery_evidence', 'delivery_rate_history',
    'reminder_rules', 'payment_promises', 'reminder_logs',
    'customer_expenses', 'expense_allocations',
    'eway_bills', 'gst_report_snapshots', 'gst_period_locks'
  ];
BEGIN
  FOREACH v_table IN ARRAY v_tables LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', v_table);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'pol_' || v_table || '_tenant_access', v_table);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL USING (public.is_tenant_member(tenant_id) OR public.is_platform_admin()) WITH CHECK (public.is_tenant_member(tenant_id) OR public.is_platform_admin());',
      'pol_' || v_table || '_tenant_access',
      v_table
    );
  END LOOP;
END;
$$;

-- ============================================================================
-- ROLLBACK INSTRUCTIONS (manual only — never run automatically)
-- ============================================================================
-- DROP TABLE IF EXISTS public.gst_period_locks, public.gst_report_snapshots,
--   public.eway_bills, public.expense_allocations, public.customer_expenses,
--   public.reminder_logs, public.payment_promises, public.reminder_rules,
--   public.delivery_rate_history, public.delivery_evidence, public.delivery_proofs,
--   public.procurement_plan_items, public.procurement_plans, public.procurement_settings;
-- DROP FUNCTION IF EXISTS public.tenant_has_feature(UUID, TEXT);
-- DELETE FROM public.plan_features WHERE feature_key IN (
--   'smart_procurement', 'procurement_pdf', 'digital_pod',
--   'automatic_payment_recovery', 'customer_profitability',
--   'delivery_rate_override', 'manual_invoice', 'eway_bill', 'gstr1_export'
-- );

