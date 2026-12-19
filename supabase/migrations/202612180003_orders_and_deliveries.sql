-- SupplySarthi 2.0 — Migration 003: Carts, Orders, Deliveries & Challans

-- Supplier-scoped Carts (One cart per user + supplier tenant + customer + site)
CREATE TABLE public.carts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL,
  site_id UUID,
  delivery_date DATE,
  delivery_instructions TEXT,
  remarks TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (tenant_id, customer_id) REFERENCES public.supplier_customers(tenant_id, id) ON DELETE CASCADE,
  UNIQUE (tenant_id, user_id, customer_id)
);

CREATE TABLE public.cart_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  cart_id UUID NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  product_id UUID NOT NULL,
  quantity NUMERIC(18,4) NOT NULL CHECK (quantity > 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (tenant_id, product_id) REFERENCES public.products(tenant_id, id) ON DELETE CASCADE,
  UNIQUE (cart_id, product_id)
);

-- Orders
CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  order_number TEXT NOT NULL,
  order_date DATE NOT NULL DEFAULT CURRENT_DATE,
  delivery_date DATE NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '1 day')::DATE,
  customer_id UUID NOT NULL,
  site_id UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('draft', 'pending', 'accepted', 'rejected', 'processing', 'partially_delivered', 'delivered', 'cancelled', 'closed')),
  billing_status TEXT NOT NULL DEFAULT 'unbilled' CHECK (billing_status IN ('unbilled', 'partially_billed', 'billed')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'partially_paid', 'paid')),
  source TEXT NOT NULL DEFAULT 'customer_portal' CHECK (source IN ('customer_portal', 'supplier_admin', 'sales_employee', 'purchase_manager')),
  subtotal_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  discount_pct NUMERIC(7,4) NOT NULL DEFAULT 0,
  discount_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  discount_source TEXT,
  taxable_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  reserved_credit_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  credit_override BOOLEAN NOT NULL DEFAULT FALSE,
  credit_override_reason TEXT,
  rejection_reason TEXT,
  remarks TEXT,
  idempotency_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES public.profiles(id),
  updated_by UUID REFERENCES public.profiles(id),
  FOREIGN KEY (tenant_id, customer_id) REFERENCES public.supplier_customers(tenant_id, id),
  FOREIGN KEY (tenant_id, site_id) REFERENCES public.customer_sites(tenant_id, id),
  UNIQUE (tenant_id, order_number),
  UNIQUE (tenant_id, id),
  UNIQUE (tenant_id, idempotency_key)
);

CREATE INDEX idx_orders_tenant_date_status ON public.orders(tenant_id, delivery_date, status);
CREATE INDEX idx_orders_tenant_customer ON public.orders(tenant_id, customer_id, order_date DESC);

CREATE TABLE public.order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  order_id UUID NOT NULL,
  product_id UUID NOT NULL,
  product_name_snapshot TEXT NOT NULL,
  unit_code TEXT NOT NULL,
  hsn_sac_code TEXT,
  gst_rate_pct NUMERIC(7,4) NOT NULL DEFAULT 0,
  ordered_qty NUMERIC(18,4) NOT NULL CHECK (ordered_qty > 0),
  delivered_qty NUMERIC(18,4) NOT NULL DEFAULT 0 CHECK (delivered_qty >= 0),
  unit_rate NUMERIC(18,4) NOT NULL CHECK (unit_rate >= 0),
  rate_source TEXT NOT NULL DEFAULT 'default' CHECK (rate_source IN ('site', 'customer', 'default')),
  line_subtotal NUMERIC(18,2) NOT NULL DEFAULT 0,
  line_discount NUMERIC(18,2) NOT NULL DEFAULT 0,
  line_taxable NUMERIC(18,2) NOT NULL DEFAULT 0,
  line_tax NUMERIC(18,2) NOT NULL DEFAULT 0,
  line_total NUMERIC(18,2) NOT NULL DEFAULT 0,
  FOREIGN KEY (tenant_id, order_id) REFERENCES public.orders(tenant_id, id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id, product_id) REFERENCES public.products(tenant_id, id),
  UNIQUE (tenant_id, id)
);

CREATE TABLE public.order_status_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  order_id UUID NOT NULL,
  from_status TEXT,
  to_status TEXT NOT NULL,
  remarks TEXT,
  changed_by UUID REFERENCES public.profiles(id),
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (tenant_id, order_id) REFERENCES public.orders(tenant_id, id) ON DELETE CASCADE
);

-- Delivery Assignments
CREATE TABLE public.delivery_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  order_id UUID NOT NULL,
  staff_user_id UUID NOT NULL REFERENCES public.profiles(id),
  assigned_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned', 'in_transit', 'completed', 'cancelled')),
  notes TEXT,
  assigned_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (tenant_id, order_id) REFERENCES public.orders(tenant_id, id) ON DELETE CASCADE
);

-- Deliveries
CREATE TABLE public.deliveries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  order_id UUID NOT NULL,
  customer_id UUID NOT NULL,
  site_id UUID NOT NULL,
  delivery_date DATE NOT NULL DEFAULT CURRENT_DATE,
  delivered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  delivered_by UUID REFERENCES public.profiles(id),
  receiver_name TEXT,
  proof_path TEXT,
  remarks TEXT,
  billing_status TEXT NOT NULL DEFAULT 'unbilled' CHECK (billing_status IN ('unbilled', 'partially_billed', 'billed')),
  idempotency_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES public.profiles(id),
  FOREIGN KEY (tenant_id, order_id) REFERENCES public.orders(tenant_id, id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id, customer_id) REFERENCES public.supplier_customers(tenant_id, id),
  FOREIGN KEY (tenant_id, site_id) REFERENCES public.customer_sites(tenant_id, id),
  UNIQUE (tenant_id, id),
  UNIQUE (tenant_id, idempotency_key)
);

CREATE INDEX idx_deliveries_tenant_billing ON public.deliveries(tenant_id, customer_id, billing_status, delivery_date);

CREATE TABLE public.delivery_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  delivery_id UUID NOT NULL,
  order_item_id UUID NOT NULL,
  product_id UUID NOT NULL,
  delivered_qty NUMERIC(18,4) NOT NULL CHECK (delivered_qty > 0),
  billed_qty NUMERIC(18,4) NOT NULL DEFAULT 0 CHECK (billed_qty >= 0),
  original_rate NUMERIC(18,4) NOT NULL,
  billing_rate NUMERIC(18,4) NOT NULL,
  gst_rate_pct NUMERIC(7,4) NOT NULL DEFAULT 0,
  FOREIGN KEY (tenant_id, delivery_id) REFERENCES public.deliveries(tenant_id, id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id, order_item_id) REFERENCES public.order_items(tenant_id, id),
  FOREIGN KEY (tenant_id, product_id) REFERENCES public.products(tenant_id, id),
  UNIQUE (tenant_id, id)
);

-- Delivery Challans
CREATE TABLE public.delivery_challans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  delivery_id UUID NOT NULL,
  challan_number TEXT NOT NULL,
  challan_date DATE NOT NULL DEFAULT CURRENT_DATE,
  show_rates BOOLEAN NOT NULL DEFAULT FALSE,
  receiver_name TEXT,
  remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES public.profiles(id),
  FOREIGN KEY (tenant_id, delivery_id) REFERENCES public.deliveries(tenant_id, id) ON DELETE CASCADE,
  UNIQUE (tenant_id, challan_number)
);

-- Delivered Rate Adjustments (Audit trail before invoicing)
CREATE TABLE public.delivered_rate_adjustments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  delivery_item_id UUID NOT NULL,
  old_rate NUMERIC(18,4) NOT NULL,
  new_rate NUMERIC(18,4) NOT NULL CHECK (new_rate >= 0),
  reason TEXT NOT NULL,
  adjusted_by UUID REFERENCES public.profiles(id),
  adjusted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (tenant_id, delivery_item_id) REFERENCES public.delivery_items(tenant_id, id) ON DELETE CASCADE
);

