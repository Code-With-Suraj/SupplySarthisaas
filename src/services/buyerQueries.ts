import { supabase } from '@/lib/supabase';

export interface BuyerDateRangeFilter {
  tenantId: string;
  customerId: string;
  fromDate: string; // YYYY-MM-DD
  toDate: string;   // YYYY-MM-DD
  page?: number;
  pageSize?: number; // clamped to 25–50
}

function clampPageWindow(page = 1, pageSize = 25) {
  const safeSize = Math.min(50, Math.max(25, pageSize));
  const safePage = Math.max(1, page);
  const from = (safePage - 1) * safeSize;
  const to = from + safeSize - 1;
  return { from, to, safeSize };
}

/**
 * Fetches ONLY the selected customer's orders within the selected date range.
 */
export async function fetchBuyerOrdersScoped(filter: BuyerDateRangeFilter) {
  if (!supabase || !filter.tenantId || !filter.customerId) return null;
  const { from, to } = clampPageWindow(filter.page, filter.pageSize);
  const { data, count, error } = await supabase
    .from('orders')
    .select('*, order_items(*)', { count: 'exact' })
    .eq('tenant_id', filter.tenantId)
    .eq('customer_id', filter.customerId)
    .gte('order_date', filter.fromDate)
    .lte('order_date', filter.toDate)
    .order('order_date', { ascending: false })
    .range(from, to);

  if (error) return null;
  return { rows: data ?? [], totalCount: count ?? 0 };
}

/**
 * Fetches ONLY the selected customer's invoices within the selected date range.
 */
export async function fetchBuyerInvoicesScoped(filter: BuyerDateRangeFilter) {
  if (!supabase || !filter.tenantId || !filter.customerId) return null;
  const { from, to } = clampPageWindow(filter.page, filter.pageSize);
  const { data, count, error } = await supabase
    .from('invoices')
    .select('*, invoice_items(*)', { count: 'exact' })
    .eq('tenant_id', filter.tenantId)
    .eq('customer_id', filter.customerId)
    .gte('invoice_date', filter.fromDate)
    .lte('invoice_date', filter.toDate)
    .order('invoice_date', { ascending: false })
    .range(from, to);

  if (error) return null;
  return { rows: data ?? [], totalCount: count ?? 0 };
}

/**
 * Fetches ONLY the selected customer's ledger entries within the selected date range.
 */
export async function fetchBuyerLedgerScoped(filter: BuyerDateRangeFilter) {
  if (!supabase || !filter.tenantId || !filter.customerId) return null;
  const { from, to } = clampPageWindow(filter.page, filter.pageSize);
  const { data, count, error } = await supabase
    .from('ledger_entries')
    .select('*', { count: 'exact' })
    .eq('tenant_id', filter.tenantId)
    .eq('customer_id', filter.customerId)
    .gte('entry_date', filter.fromDate)
    .lte('entry_date', filter.toDate)
    .order('entry_date', { ascending: true })
    .order('created_at', { ascending: true })
    .range(from, to);

  if (error) return null;
  return { rows: data ?? [], totalCount: count ?? 0 };
}

/**
 * Fetches ONLY the selected customer's payments within the selected date range.
 */
export async function fetchBuyerPaymentsScoped(filter: BuyerDateRangeFilter) {
  if (!supabase || !filter.tenantId || !filter.customerId) return null;
  const { from, to } = clampPageWindow(filter.page, filter.pageSize);
  const { data, count, error } = await supabase
    .from('payments')
    .select('*', { count: 'exact' })
    .eq('tenant_id', filter.tenantId)
    .eq('customer_id', filter.customerId)
    .gte('payment_date', filter.fromDate)
    .lte('payment_date', filter.toDate)
    .order('payment_date', { ascending: false })
    .range(from, to);

  if (error) return null;
  return { rows: data ?? [], totalCount: count ?? 0 };
}

