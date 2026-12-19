-- SupplySarthi 2.0 — Migration 015: Supplier Purchase & Inventory Modules
-- Strict Multi-Tenant Isolation (tenant_id UUID NOT NULL + RLS)
-- Financial Precision: Money NUMERIC(18,2), Qty/Rate NUMERIC(18,4), Pct NUMERIC(7,4)

-- 1. Vendors / Suppliers Master
CREATE TABLE IF NOT EXISTS public.vendors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  vendor_code TEXT NOT NULL,
  business_name TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  mobile TEXT NOT NULL,
  email TEXT,
  gstin TEXT,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  state_code TEXT NOT NULL,
  pin_code TEXT NOT NULL,
  payment_terms TEXT NOT NULL DEFAULT 'Net 7 Days',
  credit_period_days INTEGER NOT NULL DEFAULT 7,
  bank_details TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, vendor_code)
);

-- 2. Purchase Orders
CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  po_number TEXT NOT NULL,
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE RESTRICT,
  po_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expected_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'ordered' CHECK (status IN ('draft', 'ordered', 'partially_received', 'received', 'cancelled')),
  is_inter_state BOOLEAN NOT NULL DEFAULT FALSE,
  subtotal_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  cgst_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  sgst_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  igst_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  grand_total NUMERIC(18,2) NOT NULL DEFAULT 0,
  remarks TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, po_number)
);

CREATE TABLE IF NOT EXISTS public.purchase_order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  po_id UUID NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  product_name TEXT NOT NULL,
  unit_code TEXT NOT NULL,
  hsn_sac_code TEXT,
  ordered_qty NUMERIC(18,4) NOT NULL CHECK (ordered_qty > 0),
  received_qty NUMERIC(18,4) NOT NULL DEFAULT 0 CHECK (received_qty >= 0),
  unit_rate NUMERIC(18,4) NOT NULL CHECK (unit_rate >= 0),
  gst_rate_pct NUMERIC(7,4) NOT NULL DEFAULT 0,
  taxable_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  cgst_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  sgst_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  igst_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  line_total NUMERIC(18,2) NOT NULL DEFAULT 0
);

-- 3. Goods Receipt Notes (GRN)
CREATE TABLE IF NOT EXISTS public.goods_receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  grn_number TEXT NOT NULL,
  po_id UUID NOT NULL REFERENCES public.purchase_orders(id) ON DELETE RESTRICT,
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE RESTRICT,
  vendor_bill_number TEXT,
  received_date DATE NOT NULL DEFAULT CURRENT_DATE,
  warehouse_location TEXT NOT NULL DEFAULT 'Main Store',
  remarks TEXT,
  total_value NUMERIC(18,2) NOT NULL DEFAULT 0,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, grn_number)
);

CREATE TABLE IF NOT EXISTS public.goods_receipt_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  grn_id UUID NOT NULL REFERENCES public.goods_receipts(id) ON DELETE CASCADE,
  po_item_id UUID NOT NULL REFERENCES public.purchase_order_items(id) ON DELETE RESTRICT,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  product_name TEXT NOT NULL,
  unit_code TEXT NOT NULL,
  received_qty NUMERIC(18,4) NOT NULL CHECK (received_qty > 0),
  unit_rate NUMERIC(18,4) NOT NULL CHECK (unit_rate >= 0),
  batch_number TEXT,
  expiry_date DATE
);

-- 4. Inventory Items (Per-Product Stock Balance & Config)
CREATE TABLE IF NOT EXISTS public.inventory_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  stock_qty NUMERIC(18,4) NOT NULL DEFAULT 0,
  reorder_level NUMERIC(18,4) NOT NULL DEFAULT 10,
  target_level NUMERIC(18,4) NOT NULL DEFAULT 100,
  avg_cost NUMERIC(18,4) NOT NULL DEFAULT 0,
  warehouse_location TEXT NOT NULL DEFAULT 'Main Store',
  last_restocked_at DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, product_id)
);

-- 5. Stock Movement Ledger (Immutable Audit Trail)
CREATE TABLE IF NOT EXISTS public.stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  product_name TEXT NOT NULL,
  unit_code TEXT NOT NULL,
  movement_type TEXT NOT NULL CHECK (
    movement_type IN ('opening_stock', 'purchase_inward', 'sales_outward', 'adjustment_in', 'adjustment_out', 'wastage', 'return_in')
  ),
  qty_in NUMERIC(18,4) NOT NULL DEFAULT 0 CHECK (qty_in >= 0),
  qty_out NUMERIC(18,4) NOT NULL DEFAULT 0 CHECK (qty_out >= 0),
  balance_after NUMERIC(18,4) NOT NULL,
  unit_cost NUMERIC(18,4) NOT NULL DEFAULT 0,
  reference_doc TEXT,
  remarks TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for fast tenant-scoped queries
CREATE INDEX IF NOT EXISTS idx_vendors_tenant ON public.vendors(tenant_id);
CREATE INDEX IF NOT EXISTS idx_po_tenant_vendor ON public.purchase_orders(tenant_id, vendor_id);
CREATE INDEX IF NOT EXISTS idx_po_items_po ON public.purchase_order_items(po_id);
CREATE INDEX IF NOT EXISTS idx_grn_tenant_po ON public.goods_receipts(tenant_id, po_id);
CREATE INDEX IF NOT EXISTS idx_grn_items_grn ON public.goods_receipt_items(grn_id);
CREATE INDEX IF NOT EXISTS idx_inv_tenant_product ON public.inventory_items(tenant_id, product_id);
CREATE INDEX IF NOT EXISTS idx_stock_mov_tenant_product ON public.stock_movements(tenant_id, product_id, created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goods_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goods_receipt_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;

-- Tenant-Member RLS Policies
CREATE POLICY vendors_tenant_rw ON public.vendors
  FOR ALL USING (public.is_tenant_member(tenant_id)) WITH CHECK (public.is_tenant_member(tenant_id));

CREATE POLICY po_tenant_rw ON public.purchase_orders
  FOR ALL USING (public.is_tenant_member(tenant_id)) WITH CHECK (public.is_tenant_member(tenant_id));

CREATE POLICY po_items_tenant_rw ON public.purchase_order_items
  FOR ALL USING (public.is_tenant_member(tenant_id)) WITH CHECK (public.is_tenant_member(tenant_id));

CREATE POLICY grn_tenant_rw ON public.goods_receipts
  FOR ALL USING (public.is_tenant_member(tenant_id)) WITH CHECK (public.is_tenant_member(tenant_id));

CREATE POLICY grn_items_tenant_rw ON public.goods_receipt_items
  FOR ALL USING (public.is_tenant_member(tenant_id)) WITH CHECK (public.is_tenant_member(tenant_id));

CREATE POLICY inv_items_tenant_rw ON public.inventory_items
  FOR ALL USING (public.is_tenant_member(tenant_id)) WITH CHECK (public.is_tenant_member(tenant_id));

CREATE POLICY stock_movements_tenant_rw ON public.stock_movements
  FOR ALL USING (public.is_tenant_member(tenant_id)) WITH CHECK (public.is_tenant_member(tenant_id));

-- 6. Vendor Payments
CREATE TABLE IF NOT EXISTS public.vendor_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  voucher_number TEXT NOT NULL,
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE RESTRICT,
  po_id UUID REFERENCES public.purchase_orders(id) ON DELETE SET NULL,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_mode TEXT NOT NULL CHECK (payment_mode IN ('cash', 'upi', 'bank_transfer', 'neft', 'rtgs', 'imps', 'cheque', 'other')),
  amount NUMERIC(18,2) NOT NULL CHECK (amount > 0),
  reference_number TEXT,
  bank_name TEXT,
  remarks TEXT,
  status TEXT NOT NULL DEFAULT 'posted' CHECK (status IN ('posted', 'reversed')),
  reversed_at DATE,
  reversal_reason TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, voucher_number)
);

-- 7. Vendor Credit Notes (reduces vendor payable — Dr)
CREATE TABLE IF NOT EXISTS public.vendor_credit_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  note_number TEXT NOT NULL,
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE RESTRICT,
  po_id UUID REFERENCES public.purchase_orders(id) ON DELETE SET NULL,
  note_date DATE NOT NULL DEFAULT CURRENT_DATE,
  reason TEXT NOT NULL,
  subtotal_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(18,2) NOT NULL CHECK (total_amount > 0),
  status TEXT NOT NULL DEFAULT 'posted' CHECK (status IN ('posted', 'reversed')),
  remarks TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, note_number)
);

-- 8. Vendor Debit Notes (increases vendor payable — Cr)
CREATE TABLE IF NOT EXISTS public.vendor_debit_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  note_number TEXT NOT NULL,
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE RESTRICT,
  po_id UUID REFERENCES public.purchase_orders(id) ON DELETE SET NULL,
  note_date DATE NOT NULL DEFAULT CURRENT_DATE,
  reason TEXT NOT NULL,
  subtotal_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(18,2) NOT NULL CHECK (total_amount > 0),
  status TEXT NOT NULL DEFAULT 'posted' CHECK (status IN ('posted', 'reversed')),
  remarks TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, note_number)
);

-- 9. Vendor Ledger Entries (Creditor Payable Statement)
CREATE TABLE IF NOT EXISTS public.vendor_ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE RESTRICT,
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  doc_type TEXT NOT NULL CHECK (doc_type IN ('purchase_bill', 'payment', 'credit_note', 'debit_note', 'reversal')),
  doc_id UUID,
  doc_number TEXT NOT NULL,
  particulars TEXT NOT NULL,
  debit NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (debit >= 0),
  credit NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (credit >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vendor_payments_tenant ON public.vendor_payments(tenant_id, vendor_id);
CREATE INDEX IF NOT EXISTS idx_vendor_cn_tenant ON public.vendor_credit_notes(tenant_id, vendor_id);
CREATE INDEX IF NOT EXISTS idx_vendor_dn_tenant ON public.vendor_debit_notes(tenant_id, vendor_id);
CREATE INDEX IF NOT EXISTS idx_vendor_ledger_tenant ON public.vendor_ledger_entries(tenant_id, vendor_id, entry_date);

ALTER TABLE public.vendor_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_credit_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_debit_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_ledger_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY vendor_payments_tenant_rw ON public.vendor_payments
  FOR ALL USING (public.is_tenant_member(tenant_id)) WITH CHECK (public.is_tenant_member(tenant_id));

CREATE POLICY vendor_cn_tenant_rw ON public.vendor_credit_notes
  FOR ALL USING (public.is_tenant_member(tenant_id)) WITH CHECK (public.is_tenant_member(tenant_id));

CREATE POLICY vendor_dn_tenant_rw ON public.vendor_debit_notes
  FOR ALL USING (public.is_tenant_member(tenant_id)) WITH CHECK (public.is_tenant_member(tenant_id));

CREATE POLICY vendor_ledger_tenant_rw ON public.vendor_ledger_entries
  FOR ALL USING (public.is_tenant_member(tenant_id)) WITH CHECK (public.is_tenant_member(tenant_id));

