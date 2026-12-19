-- SupplySarthi 2.0 — Migration 004: Accounting, Invoices, Payments, Ledger, Notes & Complaints

CREATE TABLE public.financial_years (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_closed BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (tenant_id, code)
);

CREATE TABLE public.accounting_periods (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  financial_year_id UUID NOT NULL REFERENCES public.financial_years(id) ON DELETE CASCADE,
  period_month INTEGER NOT NULL CHECK (period_month BETWEEN 1 AND 12),
  period_year INTEGER NOT NULL,
  is_locked BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (tenant_id, period_year, period_month)
);

-- Invoices (Immutable financial snapshots when posted)
CREATE TABLE public.invoices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  invoice_number TEXT NOT NULL,
  invoice_type TEXT NOT NULL DEFAULT 'tax_invoice' CHECK (invoice_type IN ('tax_invoice', 'bill_of_supply')),
  billing_mode TEXT NOT NULL DEFAULT 'daily' CHECK (billing_mode IN ('daily', 'monthly_consolidated', 'individual_delivery', 'selected_deliveries')),
  invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE NOT NULL,
  customer_id UUID NOT NULL,
  site_id UUID,
  place_of_supply_state TEXT NOT NULL,
  place_of_supply_code TEXT NOT NULL,
  is_inter_state BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'posted' CHECK (status IN ('draft', 'posted', 'partially_paid', 'paid', 'overdue', 'reversed')),
  subtotal_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  discount_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  taxable_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  cgst_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  sgst_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  igst_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  round_off NUMERIC(18,2) NOT NULL DEFAULT 0,
  grand_total NUMERIC(18,2) NOT NULL DEFAULT 0,
  paid_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  outstanding_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  customer_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  supplier_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  remarks TEXT,
  pdf_path TEXT,
  posted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES public.profiles(id),
  FOREIGN KEY (tenant_id, customer_id) REFERENCES public.supplier_customers(tenant_id, id),
  UNIQUE (tenant_id, invoice_number),
  UNIQUE (tenant_id, id)
);

CREATE INDEX idx_invoices_tenant_customer_status ON public.invoices(tenant_id, customer_id, status, due_date);

CREATE TABLE public.invoice_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  invoice_id UUID NOT NULL,
  product_id UUID,
  product_name TEXT NOT NULL,
  hsn_sac_code TEXT,
  unit_code TEXT NOT NULL,
  quantity NUMERIC(18,4) NOT NULL,
  rate NUMERIC(18,4) NOT NULL,
  gross_amount NUMERIC(18,2) NOT NULL,
  discount_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  taxable_amount NUMERIC(18,2) NOT NULL,
  gst_rate_pct NUMERIC(7,4) NOT NULL DEFAULT 0,
  cgst_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  sgst_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  igst_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  line_total NUMERIC(18,2) NOT NULL,
  challan_ref TEXT,
  delivery_date DATE,
  FOREIGN KEY (tenant_id, invoice_id) REFERENCES public.invoices(tenant_id, id) ON DELETE CASCADE
);

-- Prevents duplicate billing of same delivery item quantity
CREATE TABLE public.invoice_delivery_allocations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  invoice_id UUID NOT NULL,
  delivery_id UUID NOT NULL,
  delivery_item_id UUID NOT NULL,
  billed_qty NUMERIC(18,4) NOT NULL CHECK (billed_qty > 0),
  FOREIGN KEY (tenant_id, invoice_id) REFERENCES public.invoices(tenant_id, id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id, delivery_id) REFERENCES public.deliveries(tenant_id, id),
  FOREIGN KEY (tenant_id, delivery_item_id) REFERENCES public.delivery_items(tenant_id, id),
  UNIQUE (tenant_id, delivery_item_id)
);

-- Payments
CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  receipt_number TEXT NOT NULL,
  customer_id UUID NOT NULL,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_mode TEXT NOT NULL CHECK (payment_mode IN ('cash', 'upi', 'bank_transfer', 'neft', 'rtgs', 'imps', 'cheque', 'other')),
  amount NUMERIC(18,2) NOT NULL CHECK (amount > 0),
  allocated_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  unallocated_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  reference_number TEXT,
  bank_name TEXT,
  remarks TEXT,
  attachment_path TEXT,
  status TEXT NOT NULL DEFAULT 'posted' CHECK (status IN ('posted', 'reversed')),
  reversed_at TIMESTAMPTZ,
  reversed_by UUID REFERENCES public.profiles(id),
  reversal_reason TEXT,
  idempotency_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES public.profiles(id),
  FOREIGN KEY (tenant_id, customer_id) REFERENCES public.supplier_customers(tenant_id, id),
  UNIQUE (tenant_id, receipt_number),
  UNIQUE (tenant_id, id),
  UNIQUE (tenant_id, idempotency_key)
);

CREATE TABLE public.payment_allocations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  payment_id UUID NOT NULL,
  invoice_id UUID NOT NULL,
  allocated_amount NUMERIC(18,2) NOT NULL CHECK (allocated_amount > 0),
  is_reversed BOOLEAN NOT NULL DEFAULT FALSE,
  FOREIGN KEY (tenant_id, payment_id) REFERENCES public.payments(tenant_id, id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id, invoice_id) REFERENCES public.invoices(tenant_id, id)
);

-- Customer Receivables Ledger (Immutable append-only; reversals create new entries)
CREATE TABLE public.ledger_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL,
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  doc_type TEXT NOT NULL CHECK (doc_type IN ('opening_balance', 'invoice', 'payment', 'credit_note', 'debit_note', 'adjustment', 'reversal')),
  doc_id UUID,
  doc_number TEXT NOT NULL,
  particulars TEXT NOT NULL,
  debit NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (debit >= 0),
  credit NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (credit >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES public.profiles(id),
  FOREIGN KEY (tenant_id, customer_id) REFERENCES public.supplier_customers(tenant_id, id)
);

CREATE INDEX idx_ledger_tenant_customer_date ON public.ledger_entries(tenant_id, customer_id, entry_date, created_at);

-- Credit Notes
CREATE TABLE public.credit_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  credit_note_number TEXT NOT NULL,
  customer_id UUID NOT NULL,
  invoice_id UUID,
  issue_id UUID,
  note_date DATE NOT NULL DEFAULT CURRENT_DATE,
  reason TEXT NOT NULL CHECK (reason IN ('damaged_goods', 'missing_quantity', 'product_return', 'price_difference', 'discount_adjustment', 'complaint_resolution', 'other')),
  subtotal_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'posted' CHECK (status IN ('draft', 'posted', 'reversed')),
  remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES public.profiles(id),
  FOREIGN KEY (tenant_id, customer_id) REFERENCES public.supplier_customers(tenant_id, id),
  UNIQUE (tenant_id, credit_note_number),
  UNIQUE (tenant_id, id)
);

CREATE TABLE public.credit_note_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  credit_note_id UUID NOT NULL,
  product_id UUID,
  description TEXT NOT NULL,
  quantity NUMERIC(18,4) NOT NULL,
  rate NUMERIC(18,4) NOT NULL,
  gst_rate_pct NUMERIC(7,4) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  line_total NUMERIC(18,2) NOT NULL,
  FOREIGN KEY (tenant_id, credit_note_id) REFERENCES public.credit_notes(tenant_id, id) ON DELETE CASCADE
);

-- Debit Notes
CREATE TABLE public.debit_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  debit_note_number TEXT NOT NULL,
  customer_id UUID NOT NULL,
  invoice_id UUID,
  note_date DATE NOT NULL DEFAULT CURRENT_DATE,
  reason TEXT NOT NULL CHECK (reason IN ('additional_charges', 'rate_difference', 'short_billing', 'freight_adjustment', 'other')),
  subtotal_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'posted' CHECK (status IN ('draft', 'posted', 'reversed')),
  remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES public.profiles(id),
  FOREIGN KEY (tenant_id, customer_id) REFERENCES public.supplier_customers(tenant_id, id),
  UNIQUE (tenant_id, debit_note_number),
  UNIQUE (tenant_id, id)
);

CREATE TABLE public.debit_note_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  debit_note_id UUID NOT NULL,
  product_id UUID,
  description TEXT NOT NULL,
  quantity NUMERIC(18,4) NOT NULL,
  rate NUMERIC(18,4) NOT NULL,
  gst_rate_pct NUMERIC(7,4) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  line_total NUMERIC(18,2) NOT NULL,
  FOREIGN KEY (tenant_id, debit_note_id) REFERENCES public.debit_notes(tenant_id, id) ON DELETE CASCADE
);

-- Customer Complaints (Issues)
CREATE TABLE public.issues (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  issue_number TEXT NOT NULL,
  customer_id UUID NOT NULL,
  order_id UUID NOT NULL,
  delivery_id UUID,
  category TEXT NOT NULL CHECK (category IN ('damaged_product', 'missing_product', 'wrong_product', 'short_quantity', 'poor_quality', 'pricing_issue', 'other')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'under_review', 'information_required', 'approved', 'partially_approved', 'rejected', 'resolved', 'closed')),
  description TEXT NOT NULL,
  supplier_remarks TEXT,
  approved_credit_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  credit_note_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES public.profiles(id),
  resolved_by UUID REFERENCES public.profiles(id),
  resolved_at TIMESTAMPTZ,
  FOREIGN KEY (tenant_id, customer_id) REFERENCES public.supplier_customers(tenant_id, id),
  FOREIGN KEY (tenant_id, order_id) REFERENCES public.orders(tenant_id, id),
  UNIQUE (tenant_id, issue_number),
  UNIQUE (tenant_id, id)
);

CREATE TABLE public.issue_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  issue_id UUID NOT NULL,
  product_id UUID NOT NULL,
  delivery_item_id UUID,
  claimed_qty NUMERIC(18,4) NOT NULL CHECK (claimed_qty > 0),
  approved_qty NUMERIC(18,4) NOT NULL DEFAULT 0 CHECK (approved_qty >= 0),
  unit_rate NUMERIC(18,4) NOT NULL,
  gst_rate_pct NUMERIC(7,4) NOT NULL DEFAULT 0,
  FOREIGN KEY (tenant_id, issue_id) REFERENCES public.issues(tenant_id, id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id, product_id) REFERENCES public.products(tenant_id, id)
);

CREATE TABLE public.issue_attachments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  issue_id UUID NOT NULL,
  storage_path TEXT NOT NULL,
  file_name TEXT,
  uploaded_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (tenant_id, issue_id) REFERENCES public.issues(tenant_id, id) ON DELETE CASCADE
);

CREATE TABLE public.issue_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  issue_id UUID NOT NULL,
  action TEXT NOT NULL,
  notes TEXT,
  actor_user_id UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (tenant_id, issue_id) REFERENCES public.issues(tenant_id, id) ON DELETE CASCADE
);

