-- SupplySarthi 2.0 — Migration 003 (2026-12-24):
-- Multi-product order complaints & Standalone Accounting-Standard (CGST Sec 34) supplier complaints
-- with atomic GST Credit Note generation on supplier approval.

-- 1. Upgrade public.issues for order-linked multi-product & standalone AS/GST complaints
ALTER TABLE public.issues
  ALTER COLUMN order_id DROP NOT NULL;

ALTER TABLE public.issues
  ADD COLUMN IF NOT EXISTS issue_type TEXT NOT NULL DEFAULT 'order_linked',
  ADD COLUMN IF NOT EXISTS invoice_id UUID,
  ADD COLUMN IF NOT EXISTS reference_invoice_number TEXT,
  ADD COLUMN IF NOT EXISTS reference_invoice_date DATE,
  ADD COLUMN IF NOT EXISTS accounting_reason_code TEXT,
  ADD COLUMN IF NOT EXISTS is_inter_state BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS place_of_supply_code TEXT,
  ADD COLUMN IF NOT EXISTS claimed_subtotal NUMERIC(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS claimed_tax_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS claimed_total_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cgst_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS sgst_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS igst_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS evidence_urls JSONB NOT NULL DEFAULT '[]'::jsonb;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'issues_issue_type_check'
  ) THEN
    ALTER TABLE public.issues
      ADD CONSTRAINT issues_issue_type_check CHECK (issue_type IN ('order_linked', 'standalone'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'issues_accounting_reason_code_check'
  ) THEN
    ALTER TABLE public.issues
      ADD CONSTRAINT issues_accounting_reason_code_check CHECK (
        accounting_reason_code IS NULL OR accounting_reason_code IN (
          '01_sales_return',
          '02_post_sale_discount',
          '03_deficiency_in_services',
          '04_invoice_correction',
          '05_change_in_pos',
          '06_quality_defect',
          '07_short_quantity',
          'other'
        )
      );
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_issues_tenant_customer_type
  ON public.issues(tenant_id, customer_id, issue_type, status);

-- 2. Upgrade public.issue_items for standalone product/service lines
ALTER TABLE public.issue_items
  ALTER COLUMN product_id DROP NOT NULL;

ALTER TABLE public.issue_items
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS hsn_sac_code TEXT,
  ADD COLUMN IF NOT EXISTS unit_code TEXT,
  ADD COLUMN IF NOT EXISTS taxable_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tax_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS line_total NUMERIC(18,2) NOT NULL DEFAULT 0;

-- 3. Upgrade public.credit_notes and credit_note_items for GST Sec 34 / AS compliance
ALTER TABLE public.credit_notes
  ADD COLUMN IF NOT EXISTS original_invoice_number TEXT,
  ADD COLUMN IF NOT EXISTS original_invoice_date DATE,
  ADD COLUMN IF NOT EXISTS accounting_reason_code TEXT,
  ADD COLUMN IF NOT EXISTS is_inter_state BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS cgst_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS sgst_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS igst_amount NUMERIC(18,2) NOT NULL DEFAULT 0;

ALTER TABLE public.credit_note_items
  ADD COLUMN IF NOT EXISTS hsn_sac_code TEXT,
  ADD COLUMN IF NOT EXISTS unit_code TEXT,
  ADD COLUMN IF NOT EXISTS cgst_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS sgst_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS igst_amount NUMERIC(18,2) NOT NULL DEFAULT 0;

-- 4. Upgrade approve_complaint_with_credit_note RPC
CREATE OR REPLACE FUNCTION public.approve_complaint_with_credit_note(
  p_tenant_id uuid,
  p_issue_id uuid,
  p_approved_items jsonb,
  p_remarks text DEFAULT NULL::text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $function$
DECLARE
  v_user_id UUID := auth.uid();
  v_issue RECORD;
  v_item JSONB;
  v_ii RECORD;
  v_cn_id UUID;
  v_cn_number TEXT;
  v_cn_reason TEXT;
  v_item_desc TEXT;
  v_sub NUMERIC(18,2) := 0;
  v_tax NUMERIC(18,2) := 0;
  v_cgst NUMERIC(18,2) := 0;
  v_sgst NUMERIC(18,2) := 0;
  v_igst NUMERIC(18,2) := 0;
  v_total NUMERIC(18,2) := 0;
  v_line_sub NUMERIC(18,2);
  v_line_tax NUMERIC(18,2);
  v_line_cgst NUMERIC(18,2);
  v_line_sgst NUMERIC(18,2);
  v_line_igst NUMERIC(18,2);
  v_approved_qty NUMERIC(18,4);
  v_any_partial BOOLEAN := FALSE;
  v_total_approved_qty NUMERIC(18,4) := 0;
  v_particulars TEXT;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT public.has_tenant_permission(p_tenant_id, 'manage_complaints') THEN RAISE EXCEPTION 'Unauthorized'; END IF;

  SELECT * INTO v_issue
  FROM public.issues
  WHERE tenant_id = p_tenant_id AND id = p_issue_id
  FOR UPDATE;

  IF v_issue IS NULL THEN RAISE EXCEPTION 'Complaint not found'; END IF;
  IF v_issue.credit_note_id IS NOT NULL THEN RAISE EXCEPTION 'Credit note already generated for this complaint'; END IF;

  v_cn_reason := CASE v_issue.accounting_reason_code
    WHEN '01_sales_return' THEN 'product_return'
    WHEN '02_post_sale_discount' THEN 'discount_adjustment'
    WHEN '04_invoice_correction' THEN 'price_difference'
    WHEN '06_quality_defect' THEN 'damaged_goods'
    WHEN '07_short_quantity' THEN 'missing_quantity'
    ELSE 'complaint_resolution'
  END;

  v_cn_number := public.next_document_number(p_tenant_id, 'credit_note');

  INSERT INTO public.credit_notes (
    tenant_id, credit_note_number, customer_id, invoice_id, issue_id,
    reason, status, remarks, created_by,
    original_invoice_number, original_invoice_date, accounting_reason_code, is_inter_state
  )
  VALUES (
    p_tenant_id, v_cn_number, v_issue.customer_id, v_issue.invoice_id, p_issue_id,
    v_cn_reason, 'posted', COALESCE(p_remarks, v_issue.description), v_user_id,
    v_issue.reference_invoice_number, v_issue.reference_invoice_date,
    v_issue.accounting_reason_code, COALESCE(v_issue.is_inter_state, FALSE)
  )
  RETURNING id INTO v_cn_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_approved_items) LOOP
    SELECT ii.*, p.name AS catalog_product_name
    INTO v_ii
    FROM public.issue_items ii
    LEFT JOIN public.products p ON p.id = ii.product_id
    WHERE ii.tenant_id = p_tenant_id
      AND ii.issue_id = p_issue_id
      AND ii.id = (v_item->>'issue_item_id')::UUID;

    IF v_ii IS NULL THEN RAISE EXCEPTION 'Complaint line item not found'; END IF;

    v_approved_qty := COALESCE((v_item->>'approved_qty')::NUMERIC(18,4), 0);
    IF v_approved_qty < 0 THEN RAISE EXCEPTION 'Approved quantity cannot be negative'; END IF;
    IF v_approved_qty > v_ii.claimed_qty THEN RAISE EXCEPTION 'Approved quantity cannot exceed claimed quantity'; END IF;
    IF v_approved_qty < v_ii.claimed_qty THEN v_any_partial := TRUE; END IF;
    v_total_approved_qty := v_total_approved_qty + v_approved_qty;

    UPDATE public.issue_items
    SET approved_qty = v_approved_qty
    WHERE id = v_ii.id;

    IF v_approved_qty > 0 THEN
      v_line_sub := ROUND(v_approved_qty * v_ii.unit_rate, 2);
      v_line_tax := ROUND(v_line_sub * (v_ii.gst_rate_pct / 100.0), 2);
      IF COALESCE(v_issue.is_inter_state, FALSE) THEN
        v_line_cgst := 0;
        v_line_sgst := 0;
        v_line_igst := v_line_tax;
      ELSE
        v_line_cgst := ROUND(v_line_tax / 2.0, 2);
        v_line_sgst := v_line_tax - v_line_cgst;
        v_line_igst := 0;
      END IF;

      v_item_desc := COALESCE(NULLIF(v_ii.description, ''), v_ii.catalog_product_name, 'Complaint resolution credit');

      INSERT INTO public.credit_note_items (
        tenant_id, credit_note_id, product_id, description,
        hsn_sac_code, unit_code,
        quantity, rate, gst_rate_pct,
        tax_amount, cgst_amount, sgst_amount, igst_amount, line_total
      )
      VALUES (
        p_tenant_id, v_cn_id, v_ii.product_id, v_item_desc,
        v_ii.hsn_sac_code, v_ii.unit_code,
        v_approved_qty, v_ii.unit_rate, v_ii.gst_rate_pct,
        v_line_tax, v_line_cgst, v_line_sgst, v_line_igst, v_line_sub + v_line_tax
      );

      v_sub := v_sub + v_line_sub;
      v_tax := v_tax + v_line_tax;
      v_cgst := v_cgst + v_line_cgst;
      v_sgst := v_sgst + v_line_sgst;
      v_igst := v_igst + v_line_igst;
      v_total := v_total + v_line_sub + v_line_tax;
    END IF;
  END LOOP;

  IF v_total_approved_qty <= 0 THEN
    RAISE EXCEPTION 'At least one item must have an approved quantity greater than zero';
  END IF;

  UPDATE public.credit_notes
  SET subtotal_amount = v_sub,
      tax_amount = v_tax,
      cgst_amount = v_cgst,
      sgst_amount = v_sgst,
      igst_amount = v_igst,
      total_amount = v_total
  WHERE id = v_cn_id;

  UPDATE public.issues
  SET status = CASE WHEN v_any_partial THEN 'partially_approved' ELSE 'approved' END,
      approved_credit_amount = v_total,
      credit_note_id = v_cn_id,
      supplier_remarks = p_remarks,
      resolved_by = v_user_id,
      resolved_at = NOW(),
      updated_at = NOW()
  WHERE id = p_issue_id;

  v_particulars := 'Credit Note against Complaint ' || v_issue.issue_number;
  IF v_issue.reference_invoice_number IS NOT NULL AND v_issue.reference_invoice_number <> '' THEN
    v_particulars := v_particulars || ' (Ref Inv: ' || v_issue.reference_invoice_number || ')';
  END IF;

  INSERT INTO public.ledger_entries (
    tenant_id, customer_id, doc_type, doc_id, doc_number, particulars, debit, credit, created_by
  )
  VALUES (
    p_tenant_id, v_issue.customer_id, 'credit_note', v_cn_id, v_cn_number, v_particulars, 0, v_total, v_user_id
  );

  RETURN v_cn_id;
END;
$function$;
