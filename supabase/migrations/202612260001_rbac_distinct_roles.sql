-- SupplySarthi 2.0 — Migration: Distinct RBAC Permissions & Role Matrix
-- Ensures all 7 supplier roles have distinct, database-backed permissions,
-- links tenant_members.role_id automatically, and protects Owner/Subscription rights.

-- 1. Ensure all 23 permission keys exist in public.permissions
INSERT INTO public.permissions (key, module, description) VALUES
  ('view_dashboard', 'Dashboard', 'View supplier dashboard and KPIs'),
  ('create_orders', 'Orders', 'Create orders on behalf of customers'),
  ('approve_orders', 'Orders', 'Accept or reject customer orders'),
  ('cancel_orders', 'Orders', 'Cancel orders'),
  ('manage_deliveries', 'Deliveries', 'Record deliveries and generate challans'),
  ('view_assigned_deliveries', 'Deliveries', 'View assigned deliveries only'),
  ('manage_purchases', 'Procurement', 'Manage purchase orders, GRN, and vendors'),
  ('manage_inventory', 'Inventory', 'Manage stock levels and inventory adjustments'),
  ('manage_products', 'Products', 'Create, edit, and archive products'),
  ('manage_customers', 'Customers', 'Create and edit customers and sites'),
  ('manage_pricing', 'Pricing', 'Manage customer and site pricing'),
  ('generate_invoices', 'Billing', 'Generate daily and monthly invoices'),
  ('record_payments', 'Payments', 'Record and reverse customer payments'),
  ('view_ledger', 'Accounting', 'View customer ledger and outstanding'),
  ('manage_credit_notes', 'Accounting', 'Create and post credit notes'),
  ('manage_debit_notes', 'Accounting', 'Create and post debit notes'),
  ('manage_complaints', 'Complaints', 'Review and resolve customer complaints'),
  ('view_reports', 'Reports', 'View business reports and analytics'),
  ('export_data', 'Reports', 'Export Excel, PDF, and Tally XML'),
  ('manage_staff', 'Administration', 'Invite and manage staff roles'),
  ('view_audit_logs', 'Administration', 'View immutable activity and security logs'),
  ('manage_settings', 'Administration', 'Configure business and Tally settings'),
  ('manage_subscription', 'Administration', 'Manage SaaS subscription and billing')
ON CONFLICT (key) DO UPDATE SET
  module = EXCLUDED.module,
  description = EXCLUDED.description;

-- 2. Partial unique index for global system roles (tenant_id IS NULL)
CREATE UNIQUE INDEX IF NOT EXISTS idx_roles_system_code
  ON public.roles (code)
  WHERE tenant_id IS NULL;

-- 3. Seed the 7 distinct system supplier roles
INSERT INTO public.roles (tenant_id, code, name, scope, is_system)
SELECT NULL, v.code, v.name, 'supplier', TRUE
FROM (VALUES
  ('owner',          'Owner'),
  ('admin',          'Admin'),
  ('sales_manager',  'Sales Manager'),
  ('accountant',     'Accountant'),
  ('order_operator', 'Order Operator'),
  ('delivery_staff', 'Delivery Staff'),
  ('read_only',      'Read Only')
) AS v(code, name)
WHERE NOT EXISTS (
  SELECT 1 FROM public.roles r
  WHERE r.tenant_id IS NULL AND r.code = v.code
);

-- Keep names updated for system roles
UPDATE public.roles r
SET name = v.name, is_system = TRUE
FROM (VALUES
  ('owner',          'Owner'),
  ('admin',          'Admin'),
  ('sales_manager',  'Sales Manager'),
  ('accountant',     'Accountant'),
  ('order_operator', 'Order Operator'),
  ('delivery_staff', 'Delivery Staff'),
  ('read_only',      'Read Only')
) AS v(code, name)
WHERE r.tenant_id IS NULL AND r.code = v.code;

-- 4. Reset and seed exact role_permissions for all 7 system roles
DELETE FROM public.role_permissions rp
USING public.roles r
WHERE rp.role_id = r.id
  AND r.tenant_id IS NULL
  AND r.is_system = TRUE
  AND r.scope = 'supplier';

WITH matrix(role_code, perm_key) AS (
  VALUES
    -- OWNER: All 23 permissions including manage_subscription
    ('owner', 'view_dashboard'),
    ('owner', 'create_orders'),
    ('owner', 'approve_orders'),
    ('owner', 'cancel_orders'),
    ('owner', 'manage_deliveries'),
    ('owner', 'view_assigned_deliveries'),
    ('owner', 'manage_purchases'),
    ('owner', 'manage_inventory'),
    ('owner', 'manage_products'),
    ('owner', 'manage_customers'),
    ('owner', 'manage_pricing'),
    ('owner', 'generate_invoices'),
    ('owner', 'record_payments'),
    ('owner', 'view_ledger'),
    ('owner', 'manage_credit_notes'),
    ('owner', 'manage_debit_notes'),
    ('owner', 'manage_complaints'),
    ('owner', 'view_reports'),
    ('owner', 'export_data'),
    ('owner', 'manage_staff'),
    ('owner', 'view_audit_logs'),
    ('owner', 'manage_settings'),
    ('owner', 'manage_subscription'),

    -- ADMIN: Full operational & staff control (22 permissions; NO manage_subscription)
    ('admin', 'view_dashboard'),
    ('admin', 'create_orders'),
    ('admin', 'approve_orders'),
    ('admin', 'cancel_orders'),
    ('admin', 'manage_deliveries'),
    ('admin', 'view_assigned_deliveries'),
    ('admin', 'manage_purchases'),
    ('admin', 'manage_inventory'),
    ('admin', 'manage_products'),
    ('admin', 'manage_customers'),
    ('admin', 'manage_pricing'),
    ('admin', 'generate_invoices'),
    ('admin', 'record_payments'),
    ('admin', 'view_ledger'),
    ('admin', 'manage_credit_notes'),
    ('admin', 'manage_debit_notes'),
    ('admin', 'manage_complaints'),
    ('admin', 'view_reports'),
    ('admin', 'export_data'),
    ('admin', 'manage_staff'),
    ('admin', 'view_audit_logs'),
    ('admin', 'manage_settings'),

    -- SALES MANAGER: Customers, pricing, products, orders lifecycle, deliveries, complaints, reports (10)
    ('sales_manager', 'view_dashboard'),
    ('sales_manager', 'create_orders'),
    ('sales_manager', 'approve_orders'),
    ('sales_manager', 'cancel_orders'),
    ('sales_manager', 'manage_deliveries'),
    ('sales_manager', 'manage_customers'),
    ('sales_manager', 'manage_pricing'),
    ('sales_manager', 'manage_products'),
    ('sales_manager', 'manage_complaints'),
    ('sales_manager', 'view_reports'),

    -- ACCOUNTANT: GST billing, payments, ledger, credit/debit notes, purchases, reports, export (9)
    ('accountant', 'view_dashboard'),
    ('accountant', 'generate_invoices'),
    ('accountant', 'record_payments'),
    ('accountant', 'view_ledger'),
    ('accountant', 'manage_credit_notes'),
    ('accountant', 'manage_debit_notes'),
    ('accountant', 'manage_purchases'),
    ('accountant', 'view_reports'),
    ('accountant', 'export_data'),

    -- ORDER OPERATOR: Daily order desk, approvals, deliveries & inventory (5)
    ('order_operator', 'view_dashboard'),
    ('order_operator', 'create_orders'),
    ('order_operator', 'approve_orders'),
    ('order_operator', 'manage_deliveries'),
    ('order_operator', 'manage_inventory'),

    -- DELIVERY STAFF: Assigned deliveries & POD updates only (2)
    ('delivery_staff', 'view_assigned_deliveries'),
    ('delivery_staff', 'manage_deliveries'),

    -- READ ONLY: View-only dashboard, ledger & reports (3)
    ('read_only', 'view_dashboard'),
    ('read_only', 'view_ledger'),
    ('read_only', 'view_reports')
)
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM matrix m
JOIN public.roles r ON r.tenant_id IS NULL AND r.code = m.role_code
JOIN public.permissions p ON p.key = m.perm_key
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- 5. Backfill tenant_members.role_id for existing rows
UPDATE public.tenant_members tm
SET role_id = r.id
FROM public.roles r
WHERE r.tenant_id IS NULL
  AND r.code = tm.role_code
  AND (tm.role_id IS NULL OR tm.role_id <> r.id);

-- 6. Trigger to keep tenant_members.role_id synced whenever role_code changes
CREATE OR REPLACE FUNCTION public.sync_tenant_member_role_id()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role_id UUID;
BEGIN
  IF NEW.role_code IS NOT NULL THEN
    SELECT id INTO v_role_id
    FROM public.roles
    WHERE tenant_id IS NULL AND code = NEW.role_code
    LIMIT 1;
    IF v_role_id IS NOT NULL THEN
      NEW.role_id := v_role_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_tenant_member_role_id ON public.tenant_members;
CREATE TRIGGER trg_sync_tenant_member_role_id
  BEFORE INSERT OR UPDATE OF role_code ON public.tenant_members
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_tenant_member_role_id();

-- 7. Update has_tenant_permission() so owner != admin and DB role_permissions is authoritative
CREATE OR REPLACE FUNCTION public.has_tenant_permission(p_tenant_id UUID, p_perm TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_role TEXT;
  v_role_id UUID;
BEGIN
  SELECT role_code, role_id INTO v_role, v_role_id
  FROM public.tenant_members
  WHERE tenant_id = p_tenant_id AND user_id = auth.uid() AND is_active = TRUE
  LIMIT 1;

  IF v_role IS NULL THEN
    RETURN FALSE;
  END IF;

  -- Owner has full rights including subscription & ownership
  IF v_role = 'owner' THEN
    RETURN TRUE;
  END IF;

  -- Admin has all operational & administrative rights EXCEPT subscription billing
  IF v_role = 'admin' THEN
    RETURN p_perm <> 'manage_subscription';
  END IF;

  -- Check authoritative role_permissions mapping (member's role_id or global system role)
  IF EXISTS (
    SELECT 1
    FROM public.role_permissions rp
    JOIN public.permissions p ON p.id = rp.permission_id
    JOIN public.roles r ON r.id = rp.role_id
    WHERE p.key = p_perm
      AND (
        (v_role_id IS NOT NULL AND rp.role_id = v_role_id)
        OR (r.tenant_id IS NULL AND r.code = v_role)
      )
  ) THEN
    RETURN TRUE;
  END IF;

  RETURN FALSE;
END;
$$;

-- 8. Tighten audit_logs SELECT policy to use view_audit_logs
DROP POLICY IF EXISTS audit_logs_select ON public.audit_logs;
CREATE POLICY audit_logs_select ON public.audit_logs FOR SELECT
  USING (
    public.is_platform_admin()
    OR (tenant_id IS NOT NULL AND public.has_tenant_permission(tenant_id, 'view_audit_logs'))
  );

-- 9. Protect Owner row from demotion/escalation via tenant_members policies
DROP POLICY IF EXISTS tenant_members_update ON public.tenant_members;
CREATE POLICY tenant_members_update ON public.tenant_members FOR UPDATE
  TO authenticated
  USING (
    public.has_tenant_permission(tenant_id, 'manage_staff')
    AND role_code <> 'owner'
  )
  WITH CHECK (
    public.has_tenant_permission(tenant_id, 'manage_staff')
    AND role_code <> 'owner'
  );

DROP POLICY IF EXISTS tenant_members_delete ON public.tenant_members;
CREATE POLICY tenant_members_delete ON public.tenant_members FOR DELETE
  TO authenticated
  USING (
    public.has_tenant_permission(tenant_id, 'manage_staff')
    AND role_code <> 'owner'
  );

-- 10. Secure RPC to update staff role with validation, role_id sync, and audit logging
CREATE OR REPLACE FUNCTION public.update_staff_role(
  p_tenant_id UUID,
  p_member_id UUID,
  p_role_code TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_actor_id UUID := auth.uid();
  v_actor_role TEXT;
  v_target public.tenant_members%ROWTYPE;
  v_new_role_id UUID;
BEGIN
  IF v_actor_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Authentication required.');
  END IF;

  IF NOT public.has_tenant_permission(p_tenant_id, 'manage_staff') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Access denied: insufficient permissions to manage staff.');
  END IF;

  SELECT role_code INTO v_actor_role
  FROM public.tenant_members
  WHERE tenant_id = p_tenant_id AND user_id = v_actor_id AND is_active = TRUE
  LIMIT 1;

  IF p_role_code NOT IN ('admin', 'sales_manager', 'accountant', 'order_operator', 'delivery_staff', 'read_only') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Invalid or protected role code.');
  END IF;

  SELECT * INTO v_target
  FROM public.tenant_members
  WHERE id = p_member_id AND tenant_id = p_tenant_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Staff member not found.');
  END IF;

  IF v_target.role_code = 'owner' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Owner role cannot be changed.');
  END IF;

  IF v_target.role_code = 'admin' AND v_actor_role <> 'owner' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Only the Business Owner can modify an Admin role.');
  END IF;

  SELECT id INTO v_new_role_id
  FROM public.roles
  WHERE tenant_id IS NULL AND code = p_role_code
  LIMIT 1;

  UPDATE public.tenant_members
  SET role_code = p_role_code,
      role_id = v_new_role_id,
      updated_at = NOW()
  WHERE id = p_member_id AND tenant_id = p_tenant_id;

  INSERT INTO public.audit_logs (
    tenant_id, actor_user_id, entity_type, entity_id, action, metadata
  ) VALUES (
    p_tenant_id,
    v_actor_id,
    'tenant_member',
    p_member_id,
    'role_updated',
    jsonb_build_object('old_role', v_target.role_code, 'new_role', p_role_code)
  );

  RETURN jsonb_build_object('ok', true, 'role_code', p_role_code, 'role_id', v_new_role_id);
END;
$$;

REVOKE ALL ON FUNCTION public.update_staff_role(UUID, UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_staff_role(UUID, UUID, TEXT) TO authenticated;
