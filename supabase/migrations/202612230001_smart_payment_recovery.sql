-- SupplySarthi 2.0 — Migration: Smart Payment Recovery System
-- Adds plan feature flags, tenant feature overrides, recovery settings,
-- customer recovery profiles, follow-ups, payment commitments, allocations,
-- invoice disputes, reminder templates, automation rules, reminder queue/history,
-- audit logs, indexes, RLS policies, and core server-side RPCs.

-- 1. Seed default configurable plan_features
--    Trial & Starter: smart_payment_recovery, automated_payment_reminders, recovery_report_exports = FALSE
--    Growth & Business: all = TRUE
INSERT INTO public.plan_features (plan_id, feature_key, feature_label, is_enabled)
SELECT
  p.id,
  f.feature_key,
  f.feature_label,
  CASE
    WHEN p.code IN ('growth', 'business') THEN TRUE
    ELSE FALSE
  END AS is_enabled
FROM public.plans p
CROSS JOIN (
  VALUES
    ('smart_payment_recovery', 'Smart Payment Recovery'),
    ('automated_payment_reminders', 'Automated Payment Reminders'),
    ('recovery_report_exports', 'Recovery Report Exports')
) AS f(feature_key, feature_label)
ON CONFLICT (plan_id, feature_key) DO NOTHING;

-- 2. Individual Supplier Feature Overrides (Super Admin)
CREATE TABLE IF NOT EXISTS public.tenant_feature_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  feature_key TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('inherit', 'force_enable', 'force_disable')) DEFAULT 'inherit',
  is_temporary BOOLEAN NOT NULL DEFAULT FALSE,
  starts_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  reason TEXT NOT NULL DEFAULT '',
  internal_remarks TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, feature_key)
);

CREATE INDEX IF NOT EXISTS idx_tenant_feature_overrides_tenant
  ON public.tenant_feature_overrides (tenant_id, feature_key);

-- 3. Feature Change Audit History
CREATE TABLE IF NOT EXISTS public.feature_change_audits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope TEXT NOT NULL CHECK (scope IN ('plan', 'tenant_override')),
  target_id TEXT NOT NULL,
  feature_key TEXT NOT NULL,
  previous_value TEXT NOT NULL,
  new_value TEXT NOT NULL,
  reason TEXT,
  actor_user_id UUID REFERENCES auth.users(id),
  actor_name TEXT NOT NULL DEFAULT 'Platform Admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Platform Global Feature Controls
CREATE TABLE IF NOT EXISTS public.platform_feature_controls (
  feature_key TEXT PRIMARY KEY,
  globally_disabled BOOLEAN NOT NULL DEFAULT FALSE,
  disabled_reason TEXT,
  updated_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Tenant Recovery Settings
CREATE TABLE IF NOT EXISTS public.recovery_settings (
  tenant_id UUID PRIMARY KEY REFERENCES public.tenants(id) ON DELETE CASCADE,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  automation_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  provider_mode TEXT NOT NULL CHECK (provider_mode IN ('mock', 'whatsapp_cloud', 'email_smtp')) DEFAULT 'mock',
  quiet_hours_start TEXT NOT NULL DEFAULT '20:00',
  quiet_hours_end TEXT NOT NULL DEFAULT '09:00',
  working_days INTEGER[] NOT NULL DEFAULT ARRAY[1,2,3,4,5,6],
  daily_message_limit INTEGER NOT NULL DEFAULT 200 CHECK (daily_message_limit >= 1),
  priority_config JSONB NOT NULL DEFAULT '{
    "weights": {"overdueDays": 30, "outstandingAmount": 25, "brokenPromises": 20, "creditUtilization": 15, "followUpInactivity": 10},
    "thresholds": {"critical": 80, "high": 60, "medium": 40},
    "maxOverdueDaysCap": 90,
    "highAmountCap": 200000,
    "inactivityDaysCap": 15
  }'::jsonb,
  ageing_buckets JSONB NOT NULL DEFAULT '[
    {"key": "not_due", "label": "Not Yet Due", "minDays": null, "maxDays": -1},
    {"key": "due_today", "label": "Due Today", "minDays": 0, "maxDays": 0},
    {"key": "d_1_7", "label": "1–7 Days", "minDays": 1, "maxDays": 7},
    {"key": "d_8_15", "label": "8–15 Days", "minDays": 8, "maxDays": 15},
    {"key": "d_16_30", "label": "16–30 Days", "minDays": 16, "maxDays": 30},
    {"key": "d_31_60", "label": "31–60 Days", "minDays": 31, "maxDays": 60},
    {"key": "d_61_90", "label": "61–90 Days", "minDays": 61, "maxDays": 90},
    {"key": "d_90_plus", "label": "Above 90 Days", "minDays": 91, "maxDays": null}
  ]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Customer Recovery & Credit Communication Settings
CREATE TABLE IF NOT EXISTS public.customer_recovery_profiles (
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.supplier_customers(id) ON DELETE CASCADE,
  collection_contact_person TEXT,
  collection_mobile TEXT,
  collection_email TEXT,
  preferred_language TEXT NOT NULL CHECK (preferred_language IN ('en', 'hi', 'hinglish')) DEFAULT 'hinglish',
  preferred_channel TEXT NOT NULL CHECK (preferred_channel IN ('whatsapp_manual', 'whatsapp_api', 'email', 'internal')) DEFAULT 'whatsapp_manual',
  assigned_executive_id UUID REFERENCES auth.users(id),
  reminder_consent BOOLEAN NOT NULL DEFAULT TRUE,
  reminder_paused BOOLEAN NOT NULL DEFAULT FALSE,
  reminder_pause_until DATE,
  reminder_pause_reason TEXT,
  custom_reminder_rules TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tenant_id, customer_id)
);

-- 7. Recovery Follow-ups
CREATE TABLE IF NOT EXISTS public.recovery_followups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.supplier_customers(id) ON DELETE CASCADE,
  followup_date DATE NOT NULL,
  followup_time TEXT NOT NULL DEFAULT '10:00',
  contact_method TEXT NOT NULL CHECK (contact_method IN ('phone', 'whatsapp', 'email', 'personal_visit', 'other')),
  contact_person TEXT NOT NULL DEFAULT '',
  customer_response TEXT NOT NULL,
  outstanding_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  remarks TEXT NOT NULL DEFAULT '',
  expected_payment_amount NUMERIC(18,2),
  expected_payment_date DATE,
  next_followup_date DATE,
  assigned_staff_id UUID REFERENCES auth.users(id),
  assigned_staff_name TEXT,
  linked_invoice_ids UUID[] NOT NULL DEFAULT '{}',
  attachment_name TEXT,
  attachment_path TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'rescheduled', 'escalated', 'cancelled')) DEFAULT 'pending',
  history JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recovery_followups_tenant_date
  ON public.recovery_followups (tenant_id, followup_date DESC);
CREATE INDEX IF NOT EXISTS idx_recovery_followups_tenant_customer
  ON public.recovery_followups (tenant_id, customer_id, created_at DESC);

-- 8. Payment Commitments (Promise-to-Pay)
CREATE TABLE IF NOT EXISTS public.payment_commitments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.supplier_customers(id) ON DELETE CASCADE,
  commitment_date DATE NOT NULL DEFAULT (NOW() AT TIME ZONE 'Asia/Kolkata')::DATE,
  promised_date DATE NOT NULL,
  promised_amount NUMERIC(18,2) NOT NULL CHECK (promised_amount > 0),
  received_amount NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (received_amount >= 0),
  remaining_amount NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (remaining_amount >= 0),
  linked_invoice_ids UUID[] NOT NULL DEFAULT '{}',
  assigned_executive_id UUID REFERENCES auth.users(id),
  assigned_executive_name TEXT,
  remarks TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('upcoming', 'due_today', 'partially_fulfilled', 'fulfilled', 'broken', 'rescheduled', 'cancelled')) DEFAULT 'upcoming',
  original_promised_date DATE,
  reschedule_count INTEGER NOT NULL DEFAULT 0,
  reschedule_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_commitments_tenant_date
  ON public.payment_commitments (tenant_id, promised_date, status);
CREATE INDEX IF NOT EXISTS idx_payment_commitments_tenant_customer
  ON public.payment_commitments (tenant_id, customer_id);

-- 9. Commitment Allocations (prevents double-counting receipts)
CREATE TABLE IF NOT EXISTS public.commitment_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  commitment_id UUID NOT NULL REFERENCES public.payment_commitments(id) ON DELETE CASCADE,
  payment_id UUID NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
  receipt_number TEXT NOT NULL,
  allocated_amount NUMERIC(18,2) NOT NULL CHECK (allocated_amount > 0),
  allocated_date DATE NOT NULL,
  is_reversed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, commitment_id, payment_id)
);

-- 10. Invoice Disputes
CREATE TABLE IF NOT EXISTS public.invoice_disputes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.supplier_customers(id) ON DELETE CASCADE,
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  disputed_amount NUMERIC(18,2) NOT NULL CHECK (disputed_amount >= 0),
  status TEXT NOT NULL CHECK (status IN ('open', 'under_review', 'resolved')) DEFAULT 'open',
  opened_by UUID REFERENCES auth.users(id),
  opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ,
  resolution_notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_invoice_disputes_tenant_invoice
  ON public.invoice_disputes (tenant_id, invoice_id, status);

-- 11. Reminder Templates
CREATE TABLE IF NOT EXISTS public.reminder_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  template_key TEXT NOT NULL,
  name TEXT NOT NULL,
  language TEXT NOT NULL CHECK (language IN ('en', 'hi', 'hinglish')),
  body TEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, template_key, language)
);

-- 12. Automated Reminder Rules
CREATE TABLE IF NOT EXISTS public.reminder_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  trigger_type TEXT NOT NULL,
  label TEXT NOT NULL,
  days_offset INTEGER NOT NULL DEFAULT 0,
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp_manual', 'whatsapp_api', 'email', 'internal')) DEFAULT 'whatsapp_api',
  template_key TEXT NOT NULL,
  language TEXT NOT NULL CHECK (language IN ('en', 'hi', 'hinglish')) DEFAULT 'hinglish',
  send_time TEXT NOT NULL DEFAULT '10:00',
  min_overdue_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  max_reminders INTEGER NOT NULL DEFAULT 3,
  selected_customer_ids UUID[] NOT NULL DEFAULT '{}',
  excluded_customer_ids UUID[] NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, trigger_type)
);

-- 13. Reminder Queue & Delivery History (with idempotency key)
CREATE TABLE IF NOT EXISTS public.reminder_delivery_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.supplier_customers(id) ON DELETE CASCADE,
  reminder_date DATE NOT NULL DEFAULT (NOW() AT TIME ZONE 'Asia/Kolkata')::DATE,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp_manual', 'whatsapp_api', 'email', 'internal')),
  template_key TEXT,
  language TEXT NOT NULL CHECK (language IN ('en', 'hi', 'hinglish')) DEFAULT 'hinglish',
  message_preview TEXT NOT NULL,
  outstanding_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  linked_invoice_ids UUID[] NOT NULL DEFAULT '{}',
  linked_invoice_numbers TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL CHECK (status IN (
    'prepared', 'whatsapp_opened', 'manually_confirmed_sent', 'queued',
    'processing', 'sent', 'delivered', 'read', 'failed', 'cancelled'
  )) DEFAULT 'prepared',
  sent_by TEXT NOT NULL DEFAULT 'System',
  idempotency_key TEXT NOT NULL,
  provider_name TEXT NOT NULL DEFAULT 'mock',
  provider_reference TEXT,
  failure_reason TEXT,
  retry_count INTEGER NOT NULL DEFAULT 0,
  next_retry_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_reminder_logs_tenant_status
  ON public.reminder_delivery_logs (tenant_id, status, reminder_date DESC);

-- 14. Enable Row Level Security on all new tables
ALTER TABLE public.tenant_feature_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_change_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_feature_controls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recovery_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_recovery_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recovery_followups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_commitments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commitment_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminder_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminder_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminder_delivery_logs ENABLE ROW LEVEL SECURITY;

-- Platform admin full access to overrides, controls, and feature audit logs
CREATE POLICY "platform_admin_manage_tenant_feature_overrides"
  ON public.tenant_feature_overrides FOR ALL
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

CREATE POLICY "tenant_read_own_feature_overrides"
  ON public.tenant_feature_overrides FOR SELECT
  USING (public.is_tenant_member(tenant_id));

CREATE POLICY "platform_admin_manage_feature_audits"
  ON public.feature_change_audits FOR ALL
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

CREATE POLICY "platform_admin_manage_global_controls"
  ON public.platform_feature_controls FOR ALL
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

-- Strict tenant isolation for all recovery operational tables
-- Buyer / Customer portal users are NEVER members of tenant_members, so they can never read
-- internal collection remarks, follow-ups, risk scores, or disputes.
CREATE POLICY "tenant_recovery_settings_rw"
  ON public.recovery_settings FOR ALL
  USING (public.is_tenant_member(tenant_id) OR public.is_platform_admin())
  WITH CHECK (public.is_tenant_member(tenant_id) OR public.is_platform_admin());

CREATE POLICY "tenant_customer_recovery_profiles_rw"
  ON public.customer_recovery_profiles FOR ALL
  USING (public.is_tenant_member(tenant_id) OR public.is_platform_admin())
  WITH CHECK (public.is_tenant_member(tenant_id) OR public.is_platform_admin());

CREATE POLICY "tenant_recovery_followups_rw"
  ON public.recovery_followups FOR ALL
  USING (public.is_tenant_member(tenant_id) OR public.is_platform_admin())
  WITH CHECK (public.is_tenant_member(tenant_id) OR public.is_platform_admin());

CREATE POLICY "tenant_payment_commitments_rw"
  ON public.payment_commitments FOR ALL
  USING (public.is_tenant_member(tenant_id) OR public.is_platform_admin())
  WITH CHECK (public.is_tenant_member(tenant_id) OR public.is_platform_admin());

CREATE POLICY "tenant_commitment_allocations_rw"
  ON public.commitment_allocations FOR ALL
  USING (public.is_tenant_member(tenant_id) OR public.is_platform_admin())
  WITH CHECK (public.is_tenant_member(tenant_id) OR public.is_platform_admin());

CREATE POLICY "tenant_invoice_disputes_rw"
  ON public.invoice_disputes FOR ALL
  USING (public.is_tenant_member(tenant_id) OR public.is_platform_admin())
  WITH CHECK (public.is_tenant_member(tenant_id) OR public.is_platform_admin());

CREATE POLICY "tenant_reminder_templates_rw"
  ON public.reminder_templates FOR ALL
  USING (public.is_tenant_member(tenant_id) OR public.is_platform_admin())
  WITH CHECK (public.is_tenant_member(tenant_id) OR public.is_platform_admin());

CREATE POLICY "tenant_reminder_schedules_rw"
  ON public.reminder_schedules FOR ALL
  USING (public.is_tenant_member(tenant_id) OR public.is_platform_admin())
  WITH CHECK (public.is_tenant_member(tenant_id) OR public.is_platform_admin());

CREATE POLICY "tenant_reminder_delivery_logs_rw"
  ON public.reminder_delivery_logs FOR ALL
  USING (public.is_tenant_member(tenant_id) OR public.is_platform_admin())
  WITH CHECK (public.is_tenant_member(tenant_id) OR public.is_platform_admin());

-- 15. Server-side feature access evaluator RPC (respects subscription, global switch, parent dependency, override + expiry, plan flag)
CREATE OR REPLACE FUNCTION public.check_tenant_feature_access(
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
  v_tenant_status TEXT;
  v_sub_status TEXT;
  v_plan_code TEXT;
  v_globally_disabled BOOLEAN;
  v_override RECORD;
  v_plan_enabled BOOLEAN;
BEGIN
  IF NOT (public.is_tenant_member(p_tenant_id) OR public.is_platform_admin()) THEN
    RETURN FALSE;
  END IF;

  SELECT status INTO v_tenant_status FROM public.tenants WHERE id = p_tenant_id;
  IF v_tenant_status IS NULL OR v_tenant_status <> 'active' THEN
    RETURN FALSE;
  END IF;

  SELECT COALESCE(globally_disabled, FALSE)
    INTO v_globally_disabled
    FROM public.platform_feature_controls
   WHERE feature_key = p_feature_key;
  IF COALESCE(v_globally_disabled, FALSE) THEN
    RETURN FALSE;
  END IF;

  -- Parent feature dependency
  IF p_feature_key IN ('automated_payment_reminders', 'recovery_report_exports') THEN
    IF NOT public.check_tenant_feature_access(p_tenant_id, 'smart_payment_recovery') THEN
      RETURN FALSE;
    END IF;
  END IF;

  SELECT s.status, p.code
    INTO v_sub_status, v_plan_code
    FROM public.subscriptions s
    JOIN public.plans p ON p.id = s.plan_id
   WHERE s.tenant_id = p_tenant_id
   ORDER BY s.created_at DESC
   LIMIT 1;

  IF v_sub_status IN ('expired', 'suspended', 'cancelled') THEN
    RETURN FALSE;
  END IF;

  -- Individual supplier override (auto-expires when expires_at < NOW())
  SELECT mode, starts_at, expires_at
    INTO v_override
    FROM public.tenant_feature_overrides
   WHERE tenant_id = p_tenant_id
     AND feature_key = p_feature_key;

  IF FOUND
     AND v_override.mode IN ('force_enable', 'force_disable')
     AND (v_override.starts_at IS NULL OR v_override.starts_at <= NOW())
     AND (v_override.expires_at IS NULL OR v_override.expires_at >= NOW()) THEN
    RETURN v_override.mode = 'force_enable';
  END IF;

  SELECT pf.is_enabled
    INTO v_plan_enabled
    FROM public.plan_features pf
    JOIN public.plans p ON p.id = pf.plan_id
   WHERE p.code = v_plan_code
     AND pf.feature_key = p_feature_key;

  RETURN COALESCE(v_plan_enabled, v_plan_code IN ('growth', 'business'));
END;
$$;

REVOKE ALL ON FUNCTION public.check_tenant_feature_access(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_tenant_feature_access(UUID, TEXT) TO authenticated, service_role;
