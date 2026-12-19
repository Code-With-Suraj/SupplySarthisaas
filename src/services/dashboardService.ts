import { supabase } from '@/lib/supabase';

export interface DashboardSummary {
  todaysOrders: number;
  pendingOrders: number;
  acceptedOrders: number;
  pendingDeliveries: number;
  todaysDeliveredValue: number;
  todaysInvoiced: number;
  monthlyInvoiced: number;
  totalOutstanding: number;
  overdueAmount: number;
  ageing: {
    notDue: number;
    dueToday: number;
    days1to30: number;
    days31to60: number;
    days61to90: number;
    above90: number;
  };
  todaysCollections: number;
  activeCustomers: number;
  totalCustomers: number;
  openComplaints: number;
  orderDist: Array<{ name: string; value: number; color: string }>;
  salesTrend: Array<{ date: string; sales: number; collections: number }>;
  topProducts: Array<{ name: string; value: number }>;
  recentOrders: Array<{
    id: string;
    order_number: string;
    order_date: string;
    total_amount: number;
    status: string;
    customer_name: string | null;
    item_count: number;
  }>;
}

/**
 * Fetches pre-aggregated dashboard KPIs and chart series from PostgreSQL
 * via `public.get_dashboard_summary`, avoiding fetching full transaction
 * history to the browser.
 */
export async function fetchDashboardSummaryRPC(
  tenantId: string,
  days: number
): Promise<DashboardSummary | null> {
  if (!supabase || !tenantId) return null;
  const { data, error } = await supabase.rpc('get_dashboard_summary', {
    p_tenant_id: tenantId,
    p_days: days,
  });
  if (error || !data) {
    return null;
  }
  return data as DashboardSummary;
}

