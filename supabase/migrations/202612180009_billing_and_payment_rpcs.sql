-- SupplySarthi 2.0 — Migration 009: Delivery, GST Invoicing, Payment & Webhook RPCs

-- 1. Record Delivery (Partial or Full, with Over-Delivery Guard & Optional Challan)
CREATE OR REPLACE FUNCTION public.record_delivery(
  p_tenant_id UUID,
  p_order_id UUID,
  p_items JSONB, -- [{ "order_item_id": uuid, "delivered_qty": number }]
  p_delivery_date DATE DEFAULT CURRENT_DATE,
  p_receiver_name TEXT DEFAULT NULL,
  p_remarks TEXT DEFAULT NULL,
  p_generate_challan BOOLEAN DEFAULT TRUE,
  p_challan_show_rates BOOLEAN DEFAULT FALSE,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_existing UUID;
  v_order RECORD;
  v_delivery_id UUID;
  v_item JSONB;
  v_oi RECORD;
  v_qty NUMERIC(18,4);
  v_challan_num TEXT;
  v_any_remaining BOOLEAN := FALSE;
BEGIN
  IF NOT public.has_tenant_permission(p_tenant_id, 'manage_deliveries') THEN
    RAISE EXCEPTION 'Unauthorized to record delivery';
  END IF;

  IF p_idempotency_key IS NOT NULL THEN
    SELECT id INTO v_existing FROM public.deliveries WHERE tenant_id = p_tenant_id AND idempotency_key = p_idempotency_key;
    IF v_existing IS NOT NULL THEN
      RETURN v_existing;
    END IF;
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE tenant_id = p_tenant_id AND id = p_order_id FOR UPDATE;
  IF v_order IS NULL OR v_order.status IN ('cancelled', 'rejected', 'draft') THEN
    RAISE EXCEPTION 'Order is not eligible for delivery';
  END IF;

  INSERT INTO public.deliveries (
    tenant_id, order_id, customer_id, site_id, delivery_date, delivered_by, receiver_name, remarks, idempotency_key, created_by
  ) VALUES (
    p_tenant_id, p_order_id, v_order.customer_id, v_order.site_id, p_delivery_date, v_user_id, p_receiver_name, p_remarks, p_idempotency_key, v_user_id
  ) RETURNING id INTO v_delivery_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'delivered_qty')::NUMERIC(18,4);
    IF v_qty <= 0 THEN CONTINUE; END IF;

    SELECT * INTO v_oi FROM public.order_items WHERE tenant_id = p_tenant_id AND order_id = p_order_id AND id = (v_item->>'order_item_id')::UUID FOR UPDATE;
    IF v_oi IS NULL THEN
      RAISE EXCEPTION 'Order item not found';
    END IF;

    IF (v_oi.delivered_qty + v_qty) > v_oi.ordered_qty THEN
      RAISE EXCEPTION 'Delivered quantity exceeds ordered quantity for %', v_oi.product_name_snapshot;
    END IF;

    INSERT INTO public.delivery_items (
      tenant_id, delivery_id, order_item_id, product_id, delivered_qty, original_rate, billing_rate, gst_rate_pct
    ) VALUES (
      p_tenant_id, v_delivery_id, v_oi.id, v_oi.product_id, v_qty, v_oi.unit_rate, v_oi.unit_rate, v_oi.gst_rate_pct
    );

    UPDATE public.order_items SET delivered_qty = delivered_qty + v_qty WHERE id = v_oi.id;
  END LOOP;

  SELECT EXISTS (
    SELECT 1 FROM public.order_items WHERE order_id = p_order_id AND delivered_qty < ordered_qty
  ) INTO v_any_remaining;

  UPDATE public.orders
  SET status = CASE WHEN v_any_remaining THEN 'partially_delivered' ELSE 'delivered' END
  WHERE id = p_order_id;

  IF p_generate_challan THEN
    v_challan_num := public.next_document_number(p_tenant_id, 'challan');
    INSERT INTO public.delivery_challans (
      tenant_id, delivery_id, challan_number, challan_date, show_rates, receiver_name, remarks, created_by
    ) VALUES (
      p_tenant_id, v_delivery_id, v_challan_num, p_delivery_date, p_challan_show_rates, p_receiver_name, p_remarks, v_user_id
    );
  END IF;

  RETURN v_delivery_id;
END;
$$;

-- 2. Generate GST Invoice (Daily / Monthly Consolidated / Selected Deliveries)
-- Prevents duplicate billing of delivery_items via UNIQUE(tenant_id, delivery_item_id)
CREATE OR REPLACE FUNCTION public.generate_invoice(
  p_tenant_id UUID,
  p_customer_id UUID,
  p_delivery_ids UUID[],
  p_billing_mode TEXT DEFAULT 'daily',
  p_invoice_date DATE DEFAULT CURRENT_DATE,
  p_site_id UUID DEFAULT NULL,
  p_remarks TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_tenant RECORD;
  v_cust RECORD;
  v_settings RECORD;
  v_invoice_id UUID;
  v_inv_num TEXT;
  v_is_inter BOOLEAN;
  v_due_date DATE;
  v_di RECORD;
  v_gross NUMERIC(18,2);
  v_disc NUMERIC(18,2);
  v_taxable NUMERIC(18,2);
  v_tax NUMERIC(18,2);
  v_cgst NUMERIC(18,2);
  v_sgst NUMERIC(18,2);
  v_igst NUMERIC(18,2);
  v_sub_total NUMERIC(18,2) := 0;
  v_disc_total NUMERIC(18,2) := 0;
  v_taxable_total NUMERIC(18,2) := 0;
  v_cgst_total NUMERIC(18,2) := 0;
  v_sgst_total NUMERIC(18,2) := 0;
  v_igst_total NUMERIC(18,2) := 0;
  v_grand NUMERIC(18,2) := 0;
  v_disc_pct NUMERIC(7,4) := 0;
BEGIN
  IF NOT public.has_tenant_permission(p_tenant_id, 'generate_invoices') THEN
    RAISE EXCEPTION 'Unauthorized to generate invoice';
  END IF;

  SELECT * INTO v_tenant FROM public.tenants WHERE id = p_tenant_id;
  SELECT * INTO v_cust FROM public.supplier_customers WHERE tenant_id = p_tenant_id AND id = p_customer_id FOR UPDATE;
  SELECT * INTO v_settings FROM public.business_settings WHERE tenant_id = p_tenant_id;

  v_is_inter := COALESCE(v_tenant.state_code, '07') <> COALESCE(v_cust.state_code, '07');
  v_due_date := p_invoice_date + COALESCE(v_cust.credit_period_days, 15);
  v_disc_pct := COALESCE(v_cust.default_discount_pct, 0);
  v_inv_num := public.next_document_number(p_tenant_id, 'invoice', '2627');

  INSERT INTO public.invoices (
    tenant_id, invoice_number, invoice_type, billing_mode, invoice_date, due_date,
    customer_id, site_id, place_of_supply_state, place_of_supply_code, is_inter_state,
    status, customer_snapshot, supplier_snapshot, remarks, posted_at, created_by
  ) VALUES (
    p_tenant_id, v_inv_num,
    CASE WHEN v_tenant.gst_registered THEN 'tax_invoice' ELSE 'bill_of_supply' END,
    p_billing_mode, p_invoice_date, v_due_date,
    p_customer_id, p_site_id, v_cust.state, v_cust.state_code, v_is_inter,
    'posted', to_jsonb(v_cust), to_jsonb(v_tenant), p_remarks, NOW(), v_user_id
  ) RETURNING id INTO v_invoice_id;

  FOR v_di IN
    SELECT di.*, p.name AS product_name, p.hsn_sac_code, p.unit_code, d.delivery_date, dc.challan_number
    FROM public.delivery_items di
    JOIN public.deliveries d ON d.id = di.delivery_id
    JOIN public.products p ON p.id = di.product_id
    LEFT JOIN public.delivery_challans dc ON dc.delivery_id = d.id
    WHERE di.tenant_id = p_tenant_id
      AND d.customer_id = p_customer_id
      AND di.delivery_id = ANY(p_delivery_ids)
      AND di.billed_qty < di.delivered_qty
    FOR UPDATE OF di
  LOOP
    -- Guard: insert into invoice_delivery_allocations (unique constraint prevents double billing)
    INSERT INTO public.invoice_delivery_allocations (
      tenant_id, invoice_id, delivery_id, delivery_item_id, billed_qty
    ) VALUES (
      p_tenant_id, v_invoice_id, v_di.delivery_id, v_di.id, (v_di.delivered_qty - v_di.billed_qty)
    );

    v_gross := ROUND((v_di.delivered_qty - v_di.billed_qty) * v_di.billing_rate, 2);
    v_disc := ROUND(v_gross * (v_disc_pct / 100.0), 2);
    v_taxable := v_gross - v_disc;
    v_tax := CASE WHEN v_tenant.gst_registered THEN ROUND(v_taxable * (v_di.gst_rate_pct / 100.0), 2) ELSE 0 END;

    IF v_is_inter THEN
      v_cgst := 0; v_sgst := 0; v_igst := v_tax;
    ELSE
      v_cgst := ROUND(v_tax / 2.0, 2);
      v_sgst := v_tax - v_cgst;
      v_igst := 0;
    END IF;

    INSERT INTO public.invoice_items (
      tenant_id, invoice_id, product_id, product_name, hsn_sac_code, unit_code,
      quantity, rate, gross_amount, discount_amount, taxable_amount, gst_rate_pct,
      cgst_amount, sgst_amount, igst_amount, line_total, challan_ref, delivery_date
    ) VALUES (
      p_tenant_id, v_invoice_id, v_di.product_id, v_di.product_name, v_di.hsn_sac_code, v_di.unit_code,
      (v_di.delivered_qty - v_di.billed_qty), v_di.billing_rate, v_gross, v_disc, v_taxable, v_di.gst_rate_pct,
      v_cgst, v_sgst, v_igst, v_taxable + v_tax, v_di.challan_number, v_di.delivery_date
    );

    UPDATE public.delivery_items SET billed_qty = delivered_qty WHERE id = v_di.id;
    UPDATE public.deliveries SET billing_status = 'billed' WHERE id = v_di.delivery_id;

    v_sub_total := v_sub_total + v_gross;
    v_disc_total := v_disc_total + v_disc;
    v_taxable_total := v_taxable_total + v_taxable;
    v_cgst_total := v_cgst_total + v_cgst;
    v_sgst_total := v_sgst_total + v_sgst;
    v_igst_total := v_igst_total + v_igst;
    v_grand := v_grand + v_taxable + v_tax;
  END LOOP;

  IF v_grand = 0 THEN
    RAISE EXCEPTION 'No unbilled delivery items found for the selected deliveries';
  END IF;

  UPDATE public.invoices
  SET subtotal_amount = v_sub_total,
      discount_amount = v_disc_total,
      taxable_amount = v_taxable_total,
      cgst_amount = v_cgst_total,
      sgst_amount = v_sgst_total,
      igst_amount = v_igst_total,
      grand_total = v_grand,
      outstanding_amount = v_grand
  WHERE id = v_invoice_id;

  -- Release reserved credit on orders linked to these deliveries without double counting
  UPDATE public.orders o
  SET billing_status = 'billed',
      reserved_credit_amount = 0
  WHERE o.id IN (SELECT DISTINCT order_id FROM public.deliveries WHERE id = ANY(p_delivery_ids));

  -- Post to immutable customer ledger
  INSERT INTO public.ledger_entries (
    tenant_id, customer_id, entry_date, doc_type, doc_id, doc_number, particulars, debit, credit, created_by
  ) VALUES (
    p_tenant_id, p_customer_id, p_invoice_date, 'invoice', v_invoice_id, v_inv_num, 'Sales Invoice ' || v_inv_num, v_grand, 0, v_user_id
  );

  RETURN v_invoice_id;
END;
$$;

-- 3. Record Payment with Auto-FIFO or Manual Invoice Allocation + Ledger Posting
CREATE OR REPLACE FUNCTION public.record_payment(
  p_tenant_id UUID,
  p_customer_id UUID,
  p_amount NUMERIC(18,2),
  p_payment_mode TEXT,
  p_payment_date DATE DEFAULT CURRENT_DATE,
  p_reference_number TEXT DEFAULT NULL,
  p_bank_name TEXT DEFAULT NULL,
  p_remarks TEXT DEFAULT NULL,
  p_allocations JSONB DEFAULT NULL, -- Optional [{ "invoice_id": uuid, "amount": number }]
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_existing UUID;
  v_payment_id UUID;
  v_receipt_num TEXT;
  v_remaining NUMERIC(18,2) := p_amount;
  v_inv RECORD;
  v_alloc_amt NUMERIC(18,2);
  v_alloc JSONB;
BEGIN
  IF NOT public.has_tenant_permission(p_tenant_id, 'record_payments') THEN
    RAISE EXCEPTION 'Unauthorized to record payment';
  END IF;

  IF p_idempotency_key IS NOT NULL THEN
    SELECT id INTO v_existing FROM public.payments WHERE tenant_id = p_tenant_id AND idempotency_key = p_idempotency_key;
    IF v_existing IS NOT NULL THEN
      RETURN v_existing;
    END IF;
  END IF;

  v_receipt_num := public.next_document_number(p_tenant_id, 'receipt');

  INSERT INTO public.payments (
    tenant_id, receipt_number, customer_id, payment_date, payment_mode, amount,
    reference_number, bank_name, remarks, idempotency_key, created_by
  ) VALUES (
    p_tenant_id, v_receipt_num, p_customer_id, p_payment_date, p_payment_mode, p_amount,
    p_reference_number, p_bank_name, p_remarks, p_idempotency_key, v_user_id
  ) RETURNING id INTO v_payment_id;

  IF p_allocations IS NOT NULL AND jsonb_array_length(p_allocations) > 0 THEN
    FOR v_alloc IN SELECT * FROM jsonb_array_elements(p_allocations)
    LOOP
      v_alloc_amt := LEAST(v_remaining, (v_alloc->>'amount')::NUMERIC(18,2));
      IF v_alloc_amt <= 0 THEN CONTINUE; END IF;

      SELECT * INTO v_inv FROM public.invoices WHERE tenant_id = p_tenant_id AND id = (v_alloc->>'invoice_id')::UUID FOR UPDATE;
      v_alloc_amt := LEAST(v_alloc_amt, v_inv.outstanding_amount);

      IF v_alloc_amt > 0 THEN
        INSERT INTO public.payment_allocations (tenant_id, payment_id, invoice_id, allocated_amount)
        VALUES (p_tenant_id, v_payment_id, v_inv.id, v_alloc_amt);

        UPDATE public.invoices
        SET paid_amount = paid_amount + v_alloc_amt,
            outstanding_amount = outstanding_amount - v_alloc_amt,
            status = CASE WHEN (outstanding_amount - v_alloc_amt) <= 0 THEN 'paid' ELSE 'partially_paid' END
        WHERE id = v_inv.id;

        v_remaining := v_remaining - v_alloc_amt;
      END IF;
    END LOOP;
  ELSE
    -- Automatic oldest-first (FIFO) allocation
    FOR v_inv IN
      SELECT * FROM public.invoices
      WHERE tenant_id = p_tenant_id AND customer_id = p_customer_id AND outstanding_amount > 0 AND status IN ('posted', 'partially_paid', 'overdue')
      ORDER BY invoice_date ASC, created_at ASC
      FOR UPDATE
    LOOP
      EXIT WHEN v_remaining <= 0;
      v_alloc_amt := LEAST(v_remaining, v_inv.outstanding_amount);
      IF v_alloc_amt > 0 THEN
        INSERT INTO public.payment_allocations (tenant_id, payment_id, invoice_id, allocated_amount)
        VALUES (p_tenant_id, v_payment_id, v_inv.id, v_alloc_amt);

        UPDATE public.invoices
        SET paid_amount = paid_amount + v_alloc_amt,
            outstanding_amount = outstanding_amount - v_alloc_amt,
            status = CASE WHEN (outstanding_amount - v_alloc_amt) <= 0 THEN 'paid' ELSE 'partially_paid' END
        WHERE id = v_inv.id;

        v_remaining := v_remaining - v_alloc_amt;
      END IF;
    END LOOP;
  END IF;

  UPDATE public.payments
  SET allocated_amount = p_amount - v_remaining,
      unallocated_amount = v_remaining
  WHERE id = v_payment_id;

  INSERT INTO public.ledger_entries (
    tenant_id, customer_id, entry_date, doc_type, doc_id, doc_number, particulars, debit, credit, created_by
  ) VALUES (
    p_tenant_id, p_customer_id, p_payment_date, 'payment', v_payment_id, v_receipt_num,
    'Payment Received (' || UPPER(p_payment_mode) || ')', 0, p_amount, v_user_id
  );

  RETURN v_payment_id;
END;
$$;

-- 4. Reverse Payment (Atomic Reversal + Ledger Restoration)
CREATE OR REPLACE FUNCTION public.reverse_payment(
  p_tenant_id UUID,
  p_payment_id UUID,
  p_reason TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_pay RECORD;
  v_alloc RECORD;
BEGIN
  IF NOT public.has_tenant_permission(p_tenant_id, 'record_payments') THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT * INTO v_pay FROM public.payments WHERE tenant_id = p_tenant_id AND id = p_payment_id FOR UPDATE;
  IF v_pay IS NULL OR v_pay.status = 'reversed' THEN
    RAISE EXCEPTION 'Payment not found or already reversed';
  END IF;

  FOR v_alloc IN
    SELECT * FROM public.payment_allocations WHERE payment_id = p_payment_id AND is_reversed = FALSE
  LOOP
    UPDATE public.invoices
    SET paid_amount = paid_amount - v_alloc.allocated_amount,
        outstanding_amount = outstanding_amount + v_alloc.allocated_amount,
        status = CASE WHEN (paid_amount - v_alloc.allocated_amount) <= 0 THEN 'posted' ELSE 'partially_paid' END
    WHERE id = v_alloc.invoice_id;

    UPDATE public.payment_allocations SET is_reversed = TRUE WHERE id = v_alloc.id;
  END LOOP;

  UPDATE public.payments
  SET status = 'reversed', reversed_at = NOW(), reversed_by = v_user_id, reversal_reason = p_reason
  WHERE id = p_payment_id;

  INSERT INTO public.ledger_entries (
    tenant_id, customer_id, doc_type, doc_id, doc_number, particulars, debit, credit, created_by
  ) VALUES (
    p_tenant_id, v_pay.customer_id, 'reversal', p_payment_id, v_pay.receipt_number || '-REV',
    'Payment Reversal: ' || p_reason, v_pay.amount, 0, v_user_id
  );
END;
$$;

