-- SupplySarthi 2.0 — Migration 006: Authorization Helpers & Row Level Security Policies

-- 1. Security Definer Helper Functions (Non-recursive, safe search_path)
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.platform_roles
    WHERE user_id = auth.uid() AND is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.platform_roles
    WHERE user_id = auth.uid() AND role = 'super_admin' AND is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_tenant_member(p_tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.tenant_members
    WHERE tenant_id = p_tenant_id AND user_id = auth.uid() AND is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.get_tenant_role(p_tenant_id UUID)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT role_code FROM public.tenant_members
  WHERE tenant_id = p_tenant_id AND user_id = auth.uid() AND is_active = TRUE
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.has_tenant_permission(p_tenant_id UUID, p_perm TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_role TEXT;
BEGIN
  SELECT role_code INTO v_role
  FROM public.tenant_members
  WHERE tenant_id = p_tenant_id AND user_id = auth.uid() AND is_active = TRUE
  LIMIT 1;

  IF v_role IS NULL THEN
    RETURN FALSE;
  END IF;

  IF v_role IN ('owner', 'admin') THEN
    RETURN TRUE;
  END IF;

  -- Role-based permission matrix fallback + custom role_permissions check
  IF EXISTS (
    SELECT 1
    FROM public.tenant_members tm
    JOIN public.role_permissions rp ON rp.role_id = tm.role_id
    JOIN public.permissions p ON p.id = rp.permission_id
    WHERE tm.tenant_id = p_tenant_id AND tm.user_id = auth.uid() AND p.key = p_perm
  ) THEN
    RETURN TRUE;
  END IF;

  RETURN CASE v_role
    WHEN 'sales_manager' THEN p_perm IN ('view_dashboard','manage_customers','manage_pricing','create_orders','approve_orders','cancel_orders','manage_deliveries','manage_complaints','view_reports')
    WHEN 'accountant' THEN p_perm IN ('view_dashboard','generate_invoices','record_payments','view_ledger','manage_credit_notes','manage_debit_notes','view_reports','export_data')
    WHEN 'order_operator' THEN p_perm IN ('view_dashboard','create_orders','approve_orders','manage_deliveries')
    WHEN 'delivery_staff' THEN p_perm IN ('view_assigned_deliveries','manage_deliveries')
    WHEN 'read_only' THEN p_perm IN ('view_dashboard','view_reports')
    ELSE FALSE
  END;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_buyer_for_customer(p_tenant_id UUID, p_customer_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.supplier_customers sc
    JOIN public.buyer_members bm ON bm.buyer_org_id = sc.buyer_org_id
    WHERE sc.tenant_id = p_tenant_id
      AND sc.id = p_customer_id
      AND bm.user_id = auth.uid()
      AND bm.is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.has_site_access(p_site_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_tenant_id UUID;
  v_customer_id UUID;
  v_buyer_org_id UUID;
  v_role TEXT;
  v_member_id UUID;
BEGIN
  SELECT cs.tenant_id, cs.customer_id, sc.buyer_org_id
  INTO v_tenant_id, v_customer_id, v_buyer_org_id
  FROM public.customer_sites cs
  JOIN public.supplier_customers sc ON sc.tenant_id = cs.tenant_id AND sc.id = cs.customer_id
  WHERE cs.id = p_site_id;

  IF v_tenant_id IS NULL THEN
    RETURN FALSE;
  END IF;

  IF public.is_tenant_member(v_tenant_id) THEN
    RETURN TRUE;
  END IF;

  SELECT id, role_code INTO v_member_id, v_role
  FROM public.buyer_members
  WHERE buyer_org_id = v_buyer_org_id AND user_id = auth.uid() AND is_active = TRUE
  LIMIT 1;

  IF v_member_id IS NULL THEN
    RETURN FALSE;
  END IF;

  IF v_role IN ('customer_owner', 'purchase_manager', 'accounts_viewer', 'order_entry_user') THEN
    RETURN TRUE;
  END IF;

  -- site_manager requires explicit site permission
  RETURN EXISTS (
    SELECT 1 FROM public.buyer_site_permissions
    WHERE buyer_member_id = v_member_id AND site_id = p_site_id
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.is_tenant_subscription_active(p_tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.subscriptions s
    WHERE s.tenant_id = p_tenant_id
      AND (
        (s.status = 'trial' AND (s.trial_ends_at IS NULL OR s.trial_ends_at >= NOW()))
        OR (s.status = 'active' AND (s.current_period_end IS NULL OR s.current_period_end >= NOW()))
        OR (s.status = 'past_due' AND s.grace_period_ends_at >= NOW())
      )
  );
$$;

-- 2. Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_features ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buyer_organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buyer_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplier_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buyer_site_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tax_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discount_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_challans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivered_rate_adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounting_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_delivery_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_note_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.debit_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.debit_note_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_payment_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_counters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.export_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.idempotency_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.background_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

-- 3. Core RLS Policies

-- Profiles: users read/update own profile; platform admin reads all
CREATE POLICY profiles_select ON public.profiles FOR SELECT
  USING (id = auth.uid() OR public.is_platform_admin());
CREATE POLICY profiles_update ON public.profiles FOR UPDATE
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- Public catalog / reference tables
CREATE POLICY plans_select ON public.plans FOR SELECT USING (TRUE);
CREATE POLICY plans_admin_write ON public.plans FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY plan_features_select ON public.plan_features FOR SELECT USING (TRUE);
CREATE POLICY plan_features_admin_write ON public.plan_features FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY units_select ON public.units FOR SELECT USING (TRUE);
CREATE POLICY permissions_select ON public.permissions FOR SELECT USING (TRUE);

-- Platform roles: only super_admin can modify; users can read own
CREATE POLICY platform_roles_select ON public.platform_roles FOR SELECT
  USING (user_id = auth.uid() OR public.is_super_admin());
CREATE POLICY platform_roles_write ON public.platform_roles FOR ALL
  USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

CREATE POLICY platform_settings_select ON public.platform_settings FOR SELECT USING (public.is_platform_admin());
CREATE POLICY platform_settings_write ON public.platform_settings FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

-- Tenants: members, connected buyers, and platform admins can read; only owner/admin or super_admin can update
CREATE POLICY tenants_select ON public.tenants FOR SELECT
  USING (
    public.is_tenant_member(id)
    OR public.is_platform_admin()
    OR EXISTS (
      SELECT 1 FROM public.supplier_customers sc
      JOIN public.buyer_members bm ON bm.buyer_org_id = sc.buyer_org_id
      WHERE sc.tenant_id = tenants.id AND bm.user_id = auth.uid() AND bm.is_active = TRUE
    )
  );
CREATE POLICY tenants_update ON public.tenants FOR UPDATE
  USING (public.has_tenant_permission(id, 'manage_settings') OR public.is_super_admin())
  WITH CHECK (public.has_tenant_permission(id, 'manage_settings') OR public.is_super_admin());

-- Tenant Members: prevent self-escalation; only owner/admin can manage
CREATE POLICY tenant_members_select ON public.tenant_members FOR SELECT
  USING (public.is_tenant_member(tenant_id) OR public.is_platform_admin());
CREATE POLICY tenant_members_insert ON public.tenant_members FOR INSERT
  WITH CHECK (public.has_tenant_permission(tenant_id, 'manage_staff'));
CREATE POLICY tenant_members_update ON public.tenant_members FOR UPDATE
  USING (public.has_tenant_permission(tenant_id, 'manage_staff'))
  WITH CHECK (public.has_tenant_permission(tenant_id, 'manage_staff'));
CREATE POLICY tenant_members_delete ON public.tenant_members FOR DELETE
  USING (public.has_tenant_permission(tenant_id, 'manage_staff'));

-- Roles & Role Permissions
CREATE POLICY roles_select ON public.roles FOR SELECT
  USING (tenant_id IS NULL OR public.is_tenant_member(tenant_id));
CREATE POLICY roles_write ON public.roles FOR ALL
  USING (tenant_id IS NOT NULL AND public.has_tenant_permission(tenant_id, 'manage_staff'))
  WITH CHECK (tenant_id IS NOT NULL AND public.has_tenant_permission(tenant_id, 'manage_staff'));
CREATE POLICY role_permissions_select ON public.role_permissions FOR SELECT USING (TRUE);

-- Invitations
CREATE POLICY invitations_select ON public.invitations FOR SELECT
  USING (public.is_tenant_member(tenant_id) OR public.is_platform_admin());
CREATE POLICY invitations_write ON public.invitations FOR ALL
  USING (public.has_tenant_permission(tenant_id, 'manage_customers') OR public.has_tenant_permission(tenant_id, 'manage_staff'))
  WITH CHECK (public.has_tenant_permission(tenant_id, 'manage_customers') OR public.has_tenant_permission(tenant_id, 'manage_staff'));

-- Audit Logs: Read-only for tenant admins & platform admins (inserted via RPC/triggers)
CREATE POLICY audit_logs_select ON public.audit_logs FOR SELECT
  USING (public.is_platform_admin() OR (tenant_id IS NOT NULL AND public.has_tenant_permission(tenant_id, 'manage_settings')));

-- Notifications
CREATE POLICY notifications_select ON public.notifications FOR SELECT USING (user_id = auth.uid());
CREATE POLICY notifications_update ON public.notifications FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Buyer Organizations & Members
CREATE POLICY buyer_orgs_select ON public.buyer_organizations FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.buyer_members bm WHERE bm.buyer_org_id = id AND bm.user_id = auth.uid() AND bm.is_active = TRUE)
    OR public.is_platform_admin()
  );
CREATE POLICY buyer_members_select ON public.buyer_members FOR SELECT
  USING (user_id = auth.uid() OR public.is_platform_admin());

-- Supplier Customers & Sites
CREATE POLICY supplier_customers_select ON public.supplier_customers FOR SELECT
  USING (public.is_tenant_member(tenant_id) OR public.is_buyer_for_customer(tenant_id, id));
CREATE POLICY supplier_customers_write ON public.supplier_customers FOR ALL
  USING (public.has_tenant_permission(tenant_id, 'manage_customers'))
  WITH CHECK (public.has_tenant_permission(tenant_id, 'manage_customers'));

CREATE POLICY customer_sites_select ON public.customer_sites FOR SELECT
  USING (public.is_tenant_member(tenant_id) OR public.has_site_access(id));
CREATE POLICY customer_sites_write ON public.customer_sites FOR ALL
  USING (public.has_tenant_permission(tenant_id, 'manage_customers'))
  WITH CHECK (public.has_tenant_permission(tenant_id, 'manage_customers'));

CREATE POLICY buyer_site_permissions_select ON public.buyer_site_permissions FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.buyer_members bm WHERE bm.id = buyer_member_id AND bm.user_id = auth.uid())
    OR public.is_platform_admin()
  );

-- Business Settings & Masters
CREATE POLICY business_settings_select ON public.business_settings FOR SELECT
  USING (public.is_tenant_member(tenant_id) OR public.is_platform_admin());
CREATE POLICY business_settings_write ON public.business_settings FOR ALL
  USING (public.has_tenant_permission(tenant_id, 'manage_settings'))
  WITH CHECK (public.has_tenant_permission(tenant_id, 'manage_settings'));

CREATE POLICY categories_select ON public.categories FOR SELECT
  USING (
    public.is_tenant_member(tenant_id)
    OR EXISTS (SELECT 1 FROM public.supplier_customers sc JOIN public.buyer_members bm ON bm.buyer_org_id = sc.buyer_org_id WHERE sc.tenant_id = categories.tenant_id AND bm.user_id = auth.uid() AND bm.is_active = TRUE)
  );
CREATE POLICY categories_write ON public.categories FOR ALL
  USING (public.has_tenant_permission(tenant_id, 'manage_products'))
  WITH CHECK (public.has_tenant_permission(tenant_id, 'manage_products'));

CREATE POLICY brands_select ON public.brands FOR SELECT USING (public.is_tenant_member(tenant_id));
CREATE POLICY brands_write ON public.brands FOR ALL
  USING (public.has_tenant_permission(tenant_id, 'manage_products'))
  WITH CHECK (public.has_tenant_permission(tenant_id, 'manage_products'));

CREATE POLICY tax_rates_select ON public.tax_rates FOR SELECT
  USING (tenant_id IS NULL OR public.is_tenant_member(tenant_id));

CREATE POLICY products_select ON public.products FOR SELECT
  USING (
    public.is_tenant_member(tenant_id)
    OR EXISTS (SELECT 1 FROM public.supplier_customers sc JOIN public.buyer_members bm ON bm.buyer_org_id = sc.buyer_org_id WHERE sc.tenant_id = products.tenant_id AND bm.user_id = auth.uid() AND bm.is_active = TRUE)
  );
CREATE POLICY products_write ON public.products FOR ALL
  USING (public.has_tenant_permission(tenant_id, 'manage_products'))
  WITH CHECK (public.has_tenant_permission(tenant_id, 'manage_products'));

CREATE POLICY product_images_select ON public.product_images FOR SELECT USING (public.is_tenant_member(tenant_id));
CREATE POLICY product_images_write ON public.product_images FOR ALL
  USING (public.has_tenant_permission(tenant_id, 'manage_products'))
  WITH CHECK (public.has_tenant_permission(tenant_id, 'manage_products'));

-- Pricing & Discounts
CREATE POLICY customer_prices_select ON public.customer_prices FOR SELECT
  USING (public.is_tenant_member(tenant_id) OR public.is_buyer_for_customer(tenant_id, customer_id));
CREATE POLICY customer_prices_write ON public.customer_prices FOR ALL
  USING (public.has_tenant_permission(tenant_id, 'manage_pricing'))
  WITH CHECK (public.has_tenant_permission(tenant_id, 'manage_pricing'));

CREATE POLICY site_prices_select ON public.site_prices FOR SELECT
  USING (public.is_tenant_member(tenant_id) OR public.has_site_access(site_id));
CREATE POLICY site_prices_write ON public.site_prices FOR ALL
  USING (public.has_tenant_permission(tenant_id, 'manage_pricing'))
  WITH CHECK (public.has_tenant_permission(tenant_id, 'manage_pricing'));

CREATE POLICY price_history_select ON public.price_history FOR SELECT USING (public.is_tenant_member(tenant_id));
CREATE POLICY discount_rules_select ON public.discount_rules FOR SELECT USING (public.is_tenant_member(tenant_id));
CREATE POLICY discount_rules_write ON public.discount_rules FOR ALL
  USING (public.has_tenant_permission(tenant_id, 'manage_pricing'))
  WITH CHECK (public.has_tenant_permission(tenant_id, 'manage_pricing'));

CREATE POLICY document_sequences_select ON public.document_sequences FOR SELECT USING (public.is_tenant_member(tenant_id));
CREATE POLICY payment_methods_select ON public.payment_methods FOR SELECT USING (public.is_tenant_member(tenant_id));

-- Carts (strictly user's own carts)
CREATE POLICY carts_all ON public.carts FOR ALL
  USING (user_id = auth.uid() AND public.is_buyer_for_customer(tenant_id, customer_id))
  WITH CHECK (user_id = auth.uid() AND public.is_buyer_for_customer(tenant_id, customer_id));
CREATE POLICY cart_items_all ON public.cart_items FOR ALL
  USING (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid()));

-- Orders (Delivery staff sees assigned orders; buyers see their own customer/site orders)
CREATE POLICY orders_select ON public.orders FOR SELECT
  USING (
    (
      public.is_tenant_member(tenant_id)
      AND (
        public.get_tenant_role(tenant_id) <> 'delivery_staff'
        OR EXISTS (SELECT 1 FROM public.delivery_assignments da WHERE da.order_id = orders.id AND da.staff_user_id = auth.uid())
      )
    )
    OR (public.is_buyer_for_customer(tenant_id, customer_id) AND public.has_site_access(site_id))
  );

CREATE POLICY orders_update ON public.orders FOR UPDATE
  USING (public.has_tenant_permission(tenant_id, 'approve_orders') OR public.has_tenant_permission(tenant_id, 'cancel_orders'))
  WITH CHECK (public.has_tenant_permission(tenant_id, 'approve_orders') OR public.has_tenant_permission(tenant_id, 'cancel_orders'));

CREATE POLICY order_items_select ON public.order_items FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id));
CREATE POLICY order_status_history_select ON public.order_status_history FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id));

-- Deliveries & Challans
CREATE POLICY delivery_assignments_select ON public.delivery_assignments FOR SELECT
  USING (public.is_tenant_member(tenant_id));
CREATE POLICY delivery_assignments_write ON public.delivery_assignments FOR ALL
  USING (public.has_tenant_permission(tenant_id, 'manage_deliveries'))
  WITH CHECK (public.has_tenant_permission(tenant_id, 'manage_deliveries'));

CREATE POLICY deliveries_select ON public.deliveries FOR SELECT
  USING (public.is_tenant_member(tenant_id) OR (public.is_buyer_for_customer(tenant_id, customer_id) AND public.has_site_access(site_id)));
CREATE POLICY delivery_items_select ON public.delivery_items FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.deliveries d WHERE d.id = delivery_id));
CREATE POLICY delivery_challans_select ON public.delivery_challans FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.deliveries d WHERE d.id = delivery_id));
CREATE POLICY delivered_rate_adjustments_select ON public.delivered_rate_adjustments FOR SELECT
  USING (public.is_tenant_member(tenant_id));

-- Accounting: Invoices, Payments, Ledger, Notes (Restricted writes via RPCs)
CREATE POLICY financial_years_select ON public.financial_years FOR SELECT USING (public.is_tenant_member(tenant_id));
CREATE POLICY accounting_periods_select ON public.accounting_periods FOR SELECT USING (public.is_tenant_member(tenant_id));

CREATE POLICY invoices_select ON public.invoices FOR SELECT
  USING (public.is_tenant_member(tenant_id) OR public.is_buyer_for_customer(tenant_id, customer_id));
CREATE POLICY invoice_items_select ON public.invoice_items FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.invoices i WHERE i.id = invoice_id));
CREATE POLICY invoice_delivery_allocations_select ON public.invoice_delivery_allocations FOR SELECT
  USING (public.is_tenant_member(tenant_id));

CREATE POLICY payments_select ON public.payments FOR SELECT
  USING (public.is_tenant_member(tenant_id) OR public.is_buyer_for_customer(tenant_id, customer_id));
CREATE POLICY payment_allocations_select ON public.payment_allocations FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.payments p WHERE p.id = payment_id));

CREATE POLICY ledger_entries_select ON public.ledger_entries FOR SELECT
  USING (public.is_tenant_member(tenant_id) OR public.is_buyer_for_customer(tenant_id, customer_id));

CREATE POLICY credit_notes_select ON public.credit_notes FOR SELECT
  USING (public.is_tenant_member(tenant_id) OR public.is_buyer_for_customer(tenant_id, customer_id));
CREATE POLICY credit_note_items_select ON public.credit_note_items FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.credit_notes cn WHERE cn.id = credit_note_id));

CREATE POLICY debit_notes_select ON public.debit_notes FOR SELECT
  USING (public.is_tenant_member(tenant_id) OR public.is_buyer_for_customer(tenant_id, customer_id));
CREATE POLICY debit_note_items_select ON public.debit_note_items FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.debit_notes dn WHERE dn.id = debit_note_id));

-- Complaints (Issues)
CREATE POLICY issues_select ON public.issues FOR SELECT
  USING (public.is_tenant_member(tenant_id) OR public.is_buyer_for_customer(tenant_id, customer_id));
CREATE POLICY issues_insert ON public.issues FOR INSERT
  WITH CHECK (public.is_buyer_for_customer(tenant_id, customer_id) OR public.is_tenant_member(tenant_id));
CREATE POLICY issues_update ON public.issues FOR UPDATE
  USING (public.has_tenant_permission(tenant_id, 'manage_complaints'))
  WITH CHECK (public.has_tenant_permission(tenant_id, 'manage_complaints'));

CREATE POLICY issue_items_select ON public.issue_items FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.issues i WHERE i.id = issue_id));
CREATE POLICY issue_items_insert ON public.issue_items FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.issues i WHERE i.id = issue_id));
CREATE POLICY issue_attachments_select ON public.issue_attachments FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.issues i WHERE i.id = issue_id));
CREATE POLICY issue_attachments_insert ON public.issue_attachments FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.issues i WHERE i.id = issue_id));
CREATE POLICY issue_logs_select ON public.issue_logs FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.issues i WHERE i.id = issue_id));

-- Subscriptions (Read by tenant members & platform admins; writes only via RPC / Edge Functions / super_admin)
CREATE POLICY subscriptions_select ON public.subscriptions FOR SELECT
  USING (public.is_tenant_member(tenant_id) OR public.is_platform_admin());
CREATE POLICY subscriptions_admin_write ON public.subscriptions FOR ALL
  USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

CREATE POLICY subscription_payment_orders_select ON public.subscription_payment_orders FOR SELECT
  USING (public.is_tenant_member(tenant_id) OR public.is_platform_admin());
CREATE POLICY subscription_payments_select ON public.subscription_payments FOR SELECT
  USING (public.is_tenant_member(tenant_id) OR public.is_platform_admin());
CREATE POLICY payment_events_admin ON public.payment_events FOR ALL
  USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY usage_counters_select ON public.usage_counters FOR SELECT
  USING (public.is_tenant_member(tenant_id) OR public.is_platform_admin());
CREATE POLICY subscription_history_select ON public.subscription_history FOR SELECT
  USING (public.is_tenant_member(tenant_id) OR public.is_platform_admin());

-- System tables
CREATE POLICY import_jobs_all ON public.import_jobs FOR ALL
  USING (public.is_tenant_member(tenant_id)) WITH CHECK (public.is_tenant_member(tenant_id));
CREATE POLICY export_jobs_all ON public.export_jobs FOR ALL
  USING (public.is_tenant_member(tenant_id)) WITH CHECK (public.is_tenant_member(tenant_id));
CREATE POLICY integration_settings_all ON public.integration_settings FOR ALL
  USING (public.has_tenant_permission(tenant_id, 'manage_settings')) WITH CHECK (public.has_tenant_permission(tenant_id, 'manage_settings'));
CREATE POLICY notification_logs_select ON public.notification_logs FOR SELECT
  USING (public.is_platform_admin() OR (tenant_id IS NOT NULL AND public.is_tenant_member(tenant_id)));
CREATE POLICY idempotency_keys_select ON public.idempotency_keys FOR SELECT
  USING (tenant_id IS NOT NULL AND public.is_tenant_member(tenant_id));
CREATE POLICY background_jobs_admin ON public.background_jobs FOR ALL
  USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY platform_announcements_select ON public.platform_announcements FOR SELECT USING (is_active = TRUE OR public.is_platform_admin());
CREATE POLICY platform_announcements_write ON public.platform_announcements FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY support_tickets_select ON public.support_tickets FOR SELECT
  USING (public.is_platform_admin() OR (tenant_id IS NOT NULL AND public.is_tenant_member(tenant_id)));
CREATE POLICY support_tickets_insert ON public.support_tickets FOR INSERT
  WITH CHECK (tenant_id IS NOT NULL AND public.is_tenant_member(tenant_id));

