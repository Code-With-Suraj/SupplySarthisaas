-- SupplySarthi 2.0 — Migration 017: Safe, atomic supplier delete RPCs
-- Strictly restricted to authenticated owner/admin of p_tenant_id.

CREATE OR REPLACE FUNCTION public.assert_tenant_owner_admin(p_tenant_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT role_code INTO v_role
  FROM public.tenant_members
  WHERE tenant_id = p_tenant_id
    AND user_id = auth.uid()
    AND is_active = TRUE
  LIMIT 1;

  IF v_role IS NULL OR v_role NOT IN ('owner', 'admin') THEN
    RAISE EXCEPTION 'Only business owner or admin can delete records';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_supplier_order(
  p_tenant_id UUID,
  p_order_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_billed_count INT;
  v_order_number TEXT;
BEGIN
  PERFORM public.assert_tenant_owner_admin(p_tenant_id);

  SELECT order_number INTO v_order_number
  FROM public.orders
  WHERE id = p_order_id AND tenant_id = p_tenant_id;

  IF v_order_number IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Order not found');
  END IF;

  SELECT COUNT(*) INTO v_billed_count
  FROM public.invoice_items ii
  JOIN public.deliveries d ON d.id = ii.delivery_id
  WHERE ii.tenant_id = p_tenant_id
    AND d.tenant_id = p_tenant_id
    AND d.order_id = p_order_id;

  IF v_billed_count > 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Order is linked to an invoice. Delete the invoice first.');
  END IF;

  DELETE FROM public.delivery_challans
  WHERE tenant_id = p_tenant_id
    AND delivery_id IN (SELECT id FROM public.deliveries WHERE tenant_id = p_tenant_id AND order_id = p_order_id);

  DELETE FROM public.delivery_items
  WHERE tenant_id = p_tenant_id
    AND delivery_id IN (SELECT id FROM public.deliveries WHERE tenant_id = p_tenant_id AND order_id = p_order_id);

  DELETE FROM public.deliveries
  WHERE tenant_id = p_tenant_id AND order_id = p_order_id;

  DELETE FROM public.order_items
  WHERE tenant_id = p_tenant_id AND order_id = p_order_id;

  DELETE FROM public.orders
  WHERE tenant_id = p_tenant_id AND id = p_order_id;

  RETURN jsonb_build_object('ok', true, 'order_number', v_order_number);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_supplier_challan(
  p_tenant_id UUID,
  p_delivery_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_billed_count INT;
  v_exists UUID;
BEGIN
  PERFORM public.assert_tenant_owner_admin(p_tenant_id);

  SELECT id INTO v_exists
  FROM public.deliveries
  WHERE id = p_delivery_id AND tenant_id = p_tenant_id;

  IF v_exists IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Challan / Delivery not found');
  END IF;

  SELECT COUNT(*) INTO v_billed_count
  FROM public.invoice_items
  WHERE tenant_id = p_tenant_id AND delivery_id = p_delivery_id;

  IF v_billed_count > 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Challan is already billed in an invoice. Delete the invoice first.');
  END IF;

  DELETE FROM public.delivery_challans
  WHERE tenant_id = p_tenant_id AND delivery_id = p_delivery_id;

  DELETE FROM public.delivery_items
  WHERE tenant_id = p_tenant_id AND delivery_id = p_delivery_id;

  DELETE FROM public.deliveries
  WHERE tenant_id = p_tenant_id AND id = p_delivery_id;

  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_supplier_invoice(
  p_tenant_id UUID,
  p_invoice_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_paid NUMERIC(18,2);
  v_inv_number TEXT;
  v_del_ids UUID[];
BEGIN
  PERFORM public.assert_tenant_owner_admin(p_tenant_id);

  SELECT invoice_number, COALESCE(paid_amount, 0)
  INTO v_inv_number, v_paid
  FROM public.invoices
  WHERE id = p_invoice_id AND tenant_id = p_tenant_id;

  IF v_inv_number IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Invoice not found');
  END IF;

  IF v_paid > 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Cannot delete a paid or partially paid invoice.');
  END IF;

  SELECT ARRAY_AGG(DISTINCT delivery_id)
  INTO v_del_ids
  FROM public.invoice_items
  WHERE tenant_id = p_tenant_id AND invoice_id = p_invoice_id AND delivery_id IS NOT NULL;

  DELETE FROM public.ledger_entries
  WHERE tenant_id = p_tenant_id AND doc_id = p_invoice_id AND doc_type = 'invoice';

  DELETE FROM public.invoice_items
  WHERE tenant_id = p_tenant_id AND invoice_id = p_invoice_id;

  DELETE FROM public.invoices
  WHERE tenant_id = p_tenant_id AND id = p_invoice_id;

  IF v_del_ids IS NOT NULL AND array_length(v_del_ids, 1) > 0 THEN
    UPDATE public.deliveries
    SET billing_status = 'unbilled'
    WHERE tenant_id = p_tenant_id AND id = ANY(v_del_ids);
  END IF;

  RETURN jsonb_build_object('ok', true, 'invoice_number', v_inv_number);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_supplier_note(
  p_tenant_id UUID,
  p_note_type TEXT,
  p_note_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_note_number TEXT;
BEGIN
  PERFORM public.assert_tenant_owner_admin(p_tenant_id);

  IF p_note_type = 'credit' THEN
    SELECT credit_note_number INTO v_note_number
    FROM public.credit_notes
    WHERE id = p_note_id AND tenant_id = p_tenant_id;

    IF v_note_number IS NULL THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Credit Note not found');
    END IF;

    DELETE FROM public.ledger_entries
    WHERE tenant_id = p_tenant_id AND doc_id = p_note_id AND doc_type = 'credit_note';

    DELETE FROM public.credit_notes
    WHERE tenant_id = p_tenant_id AND id = p_note_id;

    RETURN jsonb_build_object('ok', true, 'note_number', v_note_number);
  ELSIF p_note_type = 'debit' THEN
    SELECT debit_note_number INTO v_note_number
    FROM public.debit_notes
    WHERE id = p_note_id AND tenant_id = p_tenant_id;

    IF v_note_number IS NULL THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Debit Note not found');
    END IF;

    DELETE FROM public.ledger_entries
    WHERE tenant_id = p_tenant_id AND doc_id = p_note_id AND doc_type = 'debit_note';

    DELETE FROM public.debit_notes
    WHERE tenant_id = p_tenant_id AND id = p_note_id;

    RETURN jsonb_build_object('ok', true, 'note_number', v_note_number);
  ELSE
    RETURN jsonb_build_object('ok', false, 'error', 'Invalid note type');
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.delete_supplier_order(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_supplier_challan(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_supplier_invoice(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_supplier_note(UUID, TEXT, UUID) TO authenticated;

