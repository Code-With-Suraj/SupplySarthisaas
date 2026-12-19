-- SupplySarthi 2.0 — Migration 019: Configurable Plan Features, Dashboard SQL Aggregation & Query Indexes

-- 1. Seed default configurable feature flags per plan in public.plan_features
--    Starter & Trial: procurement_stock, inventory_control, site_wise_pricing,
--                     tally_export, advanced_analytics, audit_logs = FALSE
--    Growth & Business: all = TRUE
--    Super Admin can toggle any flag per plan from /platform/plans.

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
    ('procurement_stock', 'Procurement & Stock (Purchases, Vendors & Inventory)'),
    ('inventory_control', 'Inventory & Stock Control'),
    ('site_wise_pricing', 'Site-wise Dynamic Pricing'),
    ('tally_export', 'Tally XML Export'),
    ('advanced_analytics', 'Advanced Analytics'),
    ('audit_logs', 'Audit Logs')
) AS f(feature_key, feature_label)
ON CONFLICT (plan_id, feature_key) DO NOTHING;

-- 2. Composite Database Indexes for Common Multi-Tenant Queries
--    (Tenant ID, Customer ID, Date, Invoice ID, Order ID, Status)

-- Orders & Order Items
CREATE INDEX IF NOT EXISTS idx_orders_tenant_order_date
  ON public.orders (tenant_id, order_date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_tenant_status_created
  ON public.orders (tenant_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_tenant_order
  ON public.order_items (tenant_id, order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_tenant_product
  ON public.order_items (tenant_id, product_id);

-- Deliveries, Delivery Items & Challans
CREATE INDEX IF NOT EXISTS idx_deliveries_tenant_date
  ON public.deliveries (tenant_id, delivery_date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_deliveries_tenant_order
  ON public.deliveries (tenant_id, order_id);
CREATE INDEX IF NOT EXISTS idx_delivery_items_tenant_delivery
  ON public.delivery_items (tenant_id, delivery_id);
CREATE INDEX IF NOT EXISTS idx_delivery_challans_tenant_date
  ON public.delivery_challans (tenant_id, challan_date DESC);

-- Invoices, Invoice Items & Allocations
CREATE INDEX IF NOT EXISTS idx_invoices_tenant_date
  ON public.invoices (tenant_id, invoice_date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_invoices_tenant_customer_date
  ON public.invoices (tenant_id, customer_id, invoice_date DESC);
CREATE INDEX IF NOT EXISTS idx_invoice_items_tenant_invoice
  ON public.invoice_items (tenant_id, invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoice_delivery_alloc_invoice
  ON public.invoice_delivery_allocations (tenant_id, invoice_id);

-- Payments & Allocations
CREATE INDEX IF NOT EXISTS idx_payments_tenant_date
  ON public.payments (tenant_id, payment_date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_tenant_customer_date
  ON public.payments (tenant_id, customer_id, payment_date DESC);
CREATE INDEX IF NOT EXISTS idx_payment_allocations_tenant_invoice
  ON public.payment_allocations (tenant_id, invoice_id);
CREATE INDEX IF NOT EXISTS idx_payment_allocations_tenant_payment
  ON public.payment_allocations (tenant_id, payment_id);

-- Ledger Entries (common tenant + date / doc lookup)
CREATE INDEX IF NOT EXISTS idx_ledger_tenant_date
  ON public.ledger_entries (tenant_id, entry_date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ledger_tenant_doc
  ON public.ledger_entries (tenant_id, doc_type, doc_id);

-- Credit Notes & Debit Notes
CREATE INDEX IF NOT EXISTS idx_credit_notes_tenant_customer_date
  ON public.credit_notes (tenant_id, customer_id, note_date DESC);
CREATE INDEX IF NOT EXISTS idx_credit_notes_tenant_invoice
  ON public.credit_notes (tenant_id, invoice_id);
CREATE INDEX IF NOT EXISTS idx_debit_notes_tenant_customer_date
  ON public.debit_notes (tenant_id, customer_id, note_date DESC);
CREATE INDEX IF NOT EXISTS idx_debit_notes_tenant_invoice
  ON public.debit_notes (tenant_id, invoice_id);

-- Complaints / Issues
CREATE INDEX IF NOT EXISTS idx_issues_tenant_customer_status
  ON public.issues (tenant_id, customer_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_issues_tenant_order
  ON public.issues (tenant_id, order_id);

-- Pricing Masters
CREATE INDEX IF NOT EXISTS idx_customer_prices_lookup
  ON public.customer_prices (tenant_id, customer_id, product_id);
CREATE INDEX IF NOT EXISTS idx_site_prices_lookup
  ON public.site_prices (tenant_id, site_id, product_id);

-- Tenant Audit Logs (action filtering + chronological pagination)
CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_action_created
  ON public.audit_logs (tenant_id, action, created_at DESC);

-- 3. SQL Aggregation RPC for Supplier Dashboard (avoids fetching full transactions to frontend)
CREATE OR REPLACE FUNCTION public.get_dashboard_summary(
  p_tenant_id UUID,
  p_days INTEGER DEFAULT 30
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_today DATE := (NOW() AT TIME ZONE 'Asia/Kolkata')::DATE;
  v_days INTEGER := GREATEST(1, LEAST(COALESCE(p_days, 30), 365));
  v_since DATE := v_today - (v_days - 1);
  v_month_start DATE := DATE_TRUNC('month', v_today)::DATE;
  v_result JSONB;
BEGIN
  IF NOT (public.is_tenant_member(p_tenant_id) OR public.is_platform_admin()) THEN
    RAISE EXCEPTION 'Unauthorized access to tenant dashboard';
  END IF;

  WITH order_stats AS (
    SELECT
      COUNT(*) FILTER (WHERE order_date = v_today)::INTEGER AS todays_orders,
      COUNT(*) FILTER (WHERE status = 'pending')::INTEGER AS pending_orders,
      COUNT(*) FILTER (WHERE status = 'accepted')::INTEGER AS accepted_orders,
      COUNT(*) FILTER (WHERE status IN ('accepted', 'processing', 'partially_delivered'))::INTEGER AS pending_deliveries,
      COUNT(*) FILTER (WHERE status = 'delivered')::INTEGER AS delivered_orders,
      COUNT(*) FILTER (WHERE status = 'partially_delivered')::INTEGER AS partial_orders
    FROM public.orders
    WHERE tenant_id = p_tenant_id
  ),
  delivery_stats AS (
    SELECT
      COALESCE(SUM(di.delivered_qty * di.billing_rate), 0)::NUMERIC(18,2) AS todays_delivered_value
    FROM public.deliveries d
    JOIN public.delivery_items di
      ON di.tenant_id = d.tenant_id AND di.delivery_id = d.id
    WHERE d.tenant_id = p_tenant_id
      AND d.delivery_date = v_today
  ),
  invoice_stats AS (
    SELECT
      COALESCE(SUM(grand_total) FILTER (WHERE invoice_date = v_today), 0)::NUMERIC(18,2) AS todays_invoiced,
      COALESCE(SUM(grand_total) FILTER (WHERE invoice_date >= v_month_start), 0)::NUMERIC(18,2) AS monthly_invoiced,
      COALESCE(SUM(outstanding_amount), 0)::NUMERIC(18,2) AS total_outstanding,
      COALESCE(SUM(outstanding_amount) FILTER (WHERE due_date < v_today AND outstanding_amount > 0), 0)::NUMERIC(18,2) AS overdue_amount,
      COALESCE(SUM(outstanding_amount) FILTER (WHERE due_date > v_today AND outstanding_amount > 0), 0)::NUMERIC(18,2) AS not_due,
      COALESCE(SUM(outstanding_amount) FILTER (WHERE due_date = v_today AND outstanding_amount > 0), 0)::NUMERIC(18,2) AS due_today,
      COALESCE(SUM(outstanding_amount) FILTER (WHERE (v_today - due_date) BETWEEN 1 AND 30 AND outstanding_amount > 0), 0)::NUMERIC(18,2) AS days_1_30,
      COALESCE(SUM(outstanding_amount) FILTER (WHERE (v_today - due_date) BETWEEN 31 AND 60 AND outstanding_amount > 0), 0)::NUMERIC(18,2) AS days_31_60,
      COALESCE(SUM(outstanding_amount) FILTER (WHERE (v_today - due_date) BETWEEN 61 AND 90 AND outstanding_amount > 0), 0)::NUMERIC(18,2) AS days_61_90,
      COALESCE(SUM(outstanding_amount) FILTER (WHERE (v_today - due_date) > 90 AND outstanding_amount > 0), 0)::NUMERIC(18,2) AS above_90
    FROM public.invoices
    WHERE tenant_id = p_tenant_id
      AND status <> 'reversed'
  ),
  payment_stats AS (
    SELECT
      COALESCE(SUM(amount) FILTER (WHERE payment_date = v_today), 0)::NUMERIC(18,2) AS todays_collections
    FROM public.payments
    WHERE tenant_id = p_tenant_id
      AND status = 'posted'
  ),
  customer_stats AS (
    SELECT
      COUNT(*) FILTER (WHERE status = 'active')::INTEGER AS active_customers,
      COUNT(*)::INTEGER AS total_customers
    FROM public.supplier_customers
    WHERE tenant_id = p_tenant_id
  ),
  issue_stats AS (
    SELECT
      COUNT(*) FILTER (WHERE status IN ('open', 'under_review', 'information_required'))::INTEGER AS open_complaints
    FROM public.issues
    WHERE tenant_id = p_tenant_id
  ),
  trend_sales AS (
    SELECT invoice_date AS dt, COALESCE(SUM(grand_total), 0)::NUMERIC(18,2) AS sales
    FROM public.invoices
    WHERE tenant_id = p_tenant_id
      AND status <> 'reversed'
      AND invoice_date >= v_since
    GROUP BY invoice_date
  ),
  trend_collections AS (
    SELECT payment_date AS dt, COALESCE(SUM(amount), 0)::NUMERIC(18,2) AS collections
    FROM public.payments
    WHERE tenant_id = p_tenant_id
      AND status = 'posted'
      AND payment_date >= v_since
    GROUP BY payment_date
  ),
  trend_combined AS (
    SELECT
      COALESCE(s.dt, c.dt) AS date,
      COALESCE(s.sales, 0) AS sales,
      COALESCE(c.collections, 0) AS collections
    FROM trend_sales s
    FULL OUTER JOIN trend_collections c ON c.dt = s.dt
    ORDER BY date ASC
  ),
  top_products AS (
    SELECT
      LEFT(oi.product_name_snapshot, 18) AS name,
      ROUND(COALESCE(SUM(oi.line_total), 0))::NUMERIC(18,2) AS value
    FROM public.order_items oi
    JOIN public.orders o ON o.tenant_id = oi.tenant_id AND o.id = oi.order_id
    WHERE oi.tenant_id = p_tenant_id
      AND o.status NOT IN ('rejected', 'cancelled')
    GROUP BY LEFT(oi.product_name_snapshot, 18)
    ORDER BY value DESC
    LIMIT 5
  ),
  recent_orders AS (
    SELECT
      o.id,
      o.order_number,
      o.order_date,
      o.total_amount,
      o.status,
      sc.business_name AS customer_name,
      (SELECT COUNT(*)::INTEGER FROM public.order_items oi WHERE oi.tenant_id = o.tenant_id AND oi.order_id = o.id) AS item_count
    FROM public.orders o
    LEFT JOIN public.supplier_customers sc ON sc.tenant_id = o.tenant_id AND sc.id = o.customer_id
    WHERE o.tenant_id = p_tenant_id
    ORDER BY o.created_at DESC
    LIMIT 6
  )
  SELECT jsonb_build_object(
    'todaysOrders', os.todays_orders,
    'pendingOrders', os.pending_orders,
    'acceptedOrders', os.accepted_orders,
    'pendingDeliveries', os.pending_deliveries,
    'todaysDeliveredValue', ds.todays_delivered_value,
    'todaysInvoiced', inv.todays_invoiced,
    'monthlyInvoiced', inv.monthly_invoiced,
    'totalOutstanding', inv.total_outstanding,
    'overdueAmount', inv.overdue_amount,
    'ageing', jsonb_build_object(
      'notDue', inv.not_due,
      'dueToday', inv.due_today,
      'days1to30', inv.days_1_30,
      'days31to60', inv.days_31_60,
      'days61to90', inv.days_61_90,
      'above90', inv.above_90
    ),
    'todaysCollections', ps.todays_collections,
    'activeCustomers', cs.active_customers,
    'totalCustomers', cs.total_customers,
    'openComplaints', iss.open_complaints,
    'orderDist', jsonb_build_array(
      jsonb_build_object('name', 'Pending', 'value', os.pending_orders, 'color', '#D97706'),
      jsonb_build_object('name', 'Accepted', 'value', os.accepted_orders, 'color', '#2563EB'),
      jsonb_build_object('name', 'Delivered', 'value', os.delivered_orders, 'color', '#16A34A'),
      jsonb_build_object('name', 'Partial', 'value', os.partial_orders, 'color', '#0EA5E9')
    ),
    'salesTrend', COALESCE((SELECT jsonb_agg(jsonb_build_object('date', tc.date, 'sales', tc.sales, 'collections', tc.collections)) FROM trend_combined tc), '[]'::jsonb),
    'topProducts', COALESCE((SELECT jsonb_agg(jsonb_build_object('name', tp.name, 'value', tp.value)) FROM top_products tp), '[]'::jsonb),
    'recentOrders', COALESCE((SELECT jsonb_agg(jsonb_build_object(
      'id', ro.id,
      'order_number', ro.order_number,
      'order_date', ro.order_date,
      'total_amount', ro.total_amount,
      'status', ro.status,
      'customer_name', ro.customer_name,
      'item_count', ro.item_count
    )) FROM recent_orders ro), '[]'::jsonb)
  )
  INTO v_result
  FROM order_stats os, delivery_stats ds, invoice_stats inv, payment_stats ps, customer_stats cs, issue_stats iss;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_dashboard_summary(UUID, INTEGER) TO authenticated;

