-- SupplySarthi 2.0 — Migration 002: Customer Organizations, Sites & Business Masters

-- Buyer Organizations (Global buyer identity that can connect to multiple suppliers)
CREATE TABLE public.buyer_organizations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  gstin TEXT,
  email TEXT,
  mobile TEXT,
  address TEXT,
  state TEXT,
  city TEXT,
  pin_code TEXT,
  owner_user_id UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES public.profiles(id)
);

CREATE TABLE public.buyer_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  buyer_org_id UUID NOT NULL REFERENCES public.buyer_organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_code TEXT NOT NULL CHECK (role_code IN ('customer_owner', 'purchase_manager', 'site_manager', 'accounts_viewer', 'order_entry_user')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (buyer_org_id, user_id)
);

-- Supplier-Customer Relationship (Tenant-owned customer record)
CREATE TABLE public.supplier_customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  buyer_org_id UUID REFERENCES public.buyer_organizations(id) ON DELETE SET NULL,
  customer_code TEXT NOT NULL,
  business_name TEXT NOT NULL,
  contact_person TEXT,
  mobile TEXT,
  email TEXT,
  gstin TEXT,
  billing_address TEXT,
  state TEXT NOT NULL DEFAULT 'Delhi',
  state_code TEXT NOT NULL DEFAULT '07',
  city TEXT,
  pin_code TEXT,
  opening_balance NUMERIC(18,2) NOT NULL DEFAULT 0,
  opening_balance_type TEXT NOT NULL DEFAULT 'debit' CHECK (opening_balance_type IN ('debit', 'credit')),
  credit_limit_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  credit_limit NUMERIC(18,2) NOT NULL DEFAULT 0,
  credit_period_days INTEGER NOT NULL DEFAULT 15,
  default_discount_pct NUMERIC(7,4) NOT NULL DEFAULT 0 CHECK (default_discount_pct >= 0 AND default_discount_pct <= 100),
  payment_terms TEXT DEFAULT 'Net 15 Days',
  billing_frequency TEXT NOT NULL DEFAULT 'monthly' CHECK (billing_frequency IN ('daily', 'monthly', 'manual')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'blocked')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES public.profiles(id),
  updated_by UUID REFERENCES public.profiles(id),
  UNIQUE (tenant_id, customer_code),
  UNIQUE (tenant_id, id)
);

CREATE INDEX idx_supplier_customers_tenant ON public.supplier_customers(tenant_id, status);
CREATE INDEX idx_supplier_customers_buyer ON public.supplier_customers(buyer_org_id) WHERE buyer_org_id IS NOT NULL;

-- Customer Delivery Sites
CREATE TABLE public.customer_sites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL,
  site_code TEXT NOT NULL,
  site_name TEXT NOT NULL,
  address TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'Delhi',
  state_code TEXT NOT NULL DEFAULT '07',
  city TEXT,
  pin_code TEXT,
  contact_person TEXT,
  mobile TEXT,
  delivery_instructions TEXT,
  gstin TEXT,
  site_discount_pct NUMERIC(7,4) CHECK (site_discount_pct IS NULL OR (site_discount_pct >= 0 AND site_discount_pct <= 100)),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (tenant_id, customer_id) REFERENCES public.supplier_customers(tenant_id, id) ON DELETE CASCADE,
  UNIQUE (tenant_id, customer_id, site_code),
  UNIQUE (tenant_id, id)
);

-- Buyer Site Permissions (Site Managers only access assigned sites)
CREATE TABLE public.buyer_site_permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  buyer_member_id UUID NOT NULL REFERENCES public.buyer_members(id) ON DELETE CASCADE,
  site_id UUID NOT NULL REFERENCES public.customer_sites(id) ON DELETE CASCADE,
  can_order BOOLEAN NOT NULL DEFAULT TRUE,
  can_view_invoices BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (buyer_member_id, site_id)
);

-- Business Settings (1:1 per tenant)
CREATE TABLE public.business_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL UNIQUE REFERENCES public.tenants(id) ON DELETE CASCADE,
  financial_year_start_month INTEGER NOT NULL DEFAULT 4,
  tax_inclusive_pricing BOOLEAN NOT NULL DEFAULT FALSE,
  invoice_prefix TEXT NOT NULL DEFAULT 'INV',
  order_prefix TEXT NOT NULL DEFAULT 'ORD',
  challan_prefix TEXT NOT NULL DEFAULT 'DC',
  receipt_prefix TEXT NOT NULL DEFAULT 'RCP',
  credit_note_prefix TEXT NOT NULL DEFAULT 'CN',
  debit_note_prefix TEXT NOT NULL DEFAULT 'DN',
  starting_doc_number INTEGER NOT NULL DEFAULT 1,
  default_payment_terms TEXT NOT NULL DEFAULT 'Net 15 Days',
  default_credit_period_days INTEGER NOT NULL DEFAULT 15,
  bank_name TEXT,
  bank_account_no TEXT,
  bank_ifsc TEXT,
  bank_branch TEXT,
  upi_id TEXT,
  invoice_footer TEXT,
  terms_and_conditions TEXT,
  order_cutoff_time TIME DEFAULT '20:00:00',
  working_days JSONB NOT NULL DEFAULT '["mon","tue","wed","thu","fri","sat"]'::jsonb,
  delivery_holidays JSONB NOT NULL DEFAULT '[]'::jsonb,
  tally_config JSONB NOT NULL DEFAULT '{"salesLedger":"Sales Account","cgstLedger":"Output CGST","sgstLedger":"Output SGST","igstLedger":"Output IGST","bankLedger":"Bank Account","cashLedger":"Cash"}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Categories, Brands, Units
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, name),
  UNIQUE (tenant_id, id)
);

CREATE TABLE public.brands (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, name),
  UNIQUE (tenant_id, id)
);

CREATE TABLE public.units (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT NOT NULL UNIQUE CHECK (code IN ('KG', 'GM', 'PCS', 'BOX', 'PACKET', 'LTR', 'BAG', 'DOZEN', 'CRATE', 'BOTTLE')),
  name TEXT NOT NULL,
  allow_fractional BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE public.tax_rates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  rate_pct NUMERIC(7,4) NOT NULL CHECK (rate_pct >= 0 AND rate_pct <= 100),
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- Products
CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  product_code TEXT NOT NULL,
  sku TEXT,
  name TEXT NOT NULL,
  category_id UUID,
  brand_id UUID,
  description TEXT,
  unit_code TEXT NOT NULL REFERENCES public.units(code),
  hsn_sac_code TEXT,
  gst_rate_pct NUMERIC(7,4) NOT NULL DEFAULT 0 CHECK (gst_rate_pct >= 0 AND gst_rate_pct <= 100),
  default_selling_price NUMERIC(18,4) NOT NULL DEFAULT 0 CHECK (default_selling_price >= 0),
  min_order_qty NUMERIC(18,4) NOT NULL DEFAULT 1 CHECK (min_order_qty > 0),
  qty_increment NUMERIC(18,4) NOT NULL DEFAULT 1 CHECK (qty_increment > 0),
  max_order_qty NUMERIC(18,4),
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  primary_image_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES public.profiles(id),
  updated_by UUID REFERENCES public.profiles(id),
  FOREIGN KEY (tenant_id, category_id) REFERENCES public.categories(tenant_id, id) ON DELETE SET NULL,
  FOREIGN KEY (tenant_id, brand_id) REFERENCES public.brands(tenant_id, id) ON DELETE SET NULL,
  UNIQUE (tenant_id, product_code),
  UNIQUE (tenant_id, id)
);

CREATE INDEX idx_products_tenant_active ON public.products(tenant_id, is_archived, is_available);

CREATE TABLE public.product_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  product_id UUID NOT NULL,
  storage_path TEXT NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (tenant_id, product_id) REFERENCES public.products(tenant_id, id) ON DELETE CASCADE
);

-- Customer-Specific Prices (Priority 2)
CREATE TABLE public.customer_prices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL,
  product_id UUID NOT NULL,
  rate NUMERIC(18,4) NOT NULL CHECK (rate >= 0),
  effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
  effective_to DATE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID REFERENCES public.profiles(id),
  FOREIGN KEY (tenant_id, customer_id) REFERENCES public.supplier_customers(tenant_id, id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id, product_id) REFERENCES public.products(tenant_id, id) ON DELETE CASCADE,
  UNIQUE (tenant_id, customer_id, product_id)
);

-- Site-Specific Prices (Priority 1)
CREATE TABLE public.site_prices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL,
  site_id UUID NOT NULL,
  product_id UUID NOT NULL,
  rate NUMERIC(18,4) NOT NULL CHECK (rate >= 0),
  effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
  effective_to DATE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID REFERENCES public.profiles(id),
  FOREIGN KEY (tenant_id, site_id) REFERENCES public.customer_sites(tenant_id, id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id, product_id) REFERENCES public.products(tenant_id, id) ON DELETE CASCADE,
  UNIQUE (tenant_id, site_id, product_id)
);

-- Price History Snapshot
CREATE TABLE public.price_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  product_id UUID NOT NULL,
  customer_id UUID,
  site_id UUID,
  level TEXT NOT NULL CHECK (level IN ('default', 'customer', 'site', 'delivered')),
  old_rate NUMERIC(18,4),
  new_rate NUMERIC(18,4) NOT NULL,
  reason TEXT,
  changed_by UUID REFERENCES public.profiles(id),
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Discount Rules
CREATE TABLE public.discount_rules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  scope TEXT NOT NULL CHECK (scope IN ('customer', 'site', 'category')),
  customer_id UUID,
  site_id UUID,
  category_id UUID,
  discount_pct NUMERIC(7,4) NOT NULL CHECK (discount_pct >= 0 AND discount_pct <= 100),
  allow_stacking BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Document Sequences (Concurrency-safe numbering per tenant + FY)
CREATE TABLE public.document_sequences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  doc_type TEXT NOT NULL CHECK (doc_type IN ('order', 'challan', 'invoice', 'receipt', 'credit_note', 'debit_note')),
  financial_year TEXT NOT NULL,
  prefix TEXT NOT NULL,
  last_number INTEGER NOT NULL DEFAULT 0,
  UNIQUE (tenant_id, doc_type, financial_year)
);

-- Payment Methods
CREATE TABLE public.payment_methods (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (tenant_id, code)
);

