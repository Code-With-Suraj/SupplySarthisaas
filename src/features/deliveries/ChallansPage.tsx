import { useState } from 'react';
import { FileDown, Trash2 } from 'lucide-react';
import { Button, Card } from '@/components/ui/primitives';
import { DEFAULT_PAGE_SIZE, Pagination, paginateSlice } from '@/components/ui/Pagination';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { formatDateIN, formatQty } from '@/utils/formatters';
import { downloadChallanPDF } from '@/services/documents';
import { toast } from 'sonner';

export function ChallansPage() {
  const { session, deliveries, orders, customers, sites, tenants, businessSettings, deleteChallan } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tenant = tenants.find((t) => t.id === tenantId);
  const settings = businessSettings.find((b) => b.tenant_id === tenantId);

  const handleDeleteChallan = async (deliveryId: string, challanNo: string) => {
    if (!window.confirm(`Delete delivery challan ${challanNo}?`)) return;
    const res = await deleteChallan(tenantId, deliveryId);
    if (res.ok) {
      toast.success(`Deleted challan ${challanNo}`);
    } else {
      toast.error(res.error ?? 'Could not delete challan.');
    }
  };
  const challans = deliveries.filter((d) => d.tenant_id === tenantId && d.challan_number);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);
  const pagedChallans = paginateSlice(challans, page, pageSize);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0F172A]">Delivery Challans</h1>
        <p className="text-xs text-[#64748B]">
          Compact A4 Delivery Challans with Order Qty &amp; Delivered Qty (with or without rates)
        </p>
      </div>
      {/* Mobile Challan Cards */}
      <div className="md:hidden space-y-3">
        {challans.length === 0 ? (
          <Card className="p-6 text-center text-xs text-[#64748B]">No delivery challans generated yet.</Card>
        ) : (
          pagedChallans.map((d) => {
            const cust = customers.find((c) => c.id === d.customer_id);
            const site = sites.find((s) => s.id === d.site_id);
            const order = orders.find((o) => o.id === d.order_id);
            const orderQty = order
              ? order.items.reduce((s, it) => s + it.ordered_qty, 0)
              : d.items.reduce((s, it) => s + it.delivered_qty, 0);
            const deliveredQty = d.items.reduce((s, it) => s + it.delivered_qty, 0);
            const isShort = deliveredQty < orderQty;
            return (
              <MobileDataCard
                key={d.id}
                title={d.challan_number}
                subtitle={`${cust?.business_name ?? '—'}${site?.site_name ? ` • ${site.site_name}` : ''}`}
                fields={[
                  { label: 'Date', value: formatDateIN(d.delivery_date) },
                  { label: 'Order #', value: d.order_number },
                  { label: 'Order Qty', value: formatQty(orderQty) },
                  {
                    label: 'Delivered Qty',
                    value: (
                      <span className={isShort ? 'text-[#D97706] font-semibold' : 'text-[#15803D] font-semibold'}>
                        {formatQty(deliveredQty)}
                      </span>
                    ),
                  },
                ]}
                actions={
                  <div className="grid grid-cols-3 gap-2 w-full">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-9 text-xs"
                      disabled={!tenant || !cust}
                      onClick={() => {
                        if (!tenant || !cust) return;
                        downloadChallanPDF({ delivery: d, tenant, customer: cust, site, order, settings, showRates: false });
                      }}
                    >
                      <FileDown className="w-3.5 h-3.5" /> No Rates
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-9 text-xs"
                      disabled={!tenant || !cust}
                      onClick={() => {
                        if (!tenant || !cust) return;
                        downloadChallanPDF({ delivery: d, tenant, customer: cust, site, order, settings, showRates: true });
                      }}
                    >
                      <FileDown className="w-3.5 h-3.5" /> Rates
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-9 text-xs text-[#DC2626] border-red-200 hover:bg-red-50"
                      onClick={() => void handleDeleteChallan(d.id, d.challan_number ?? d.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </Button>
                  </div>
                }
              />
            );
          })
        )}
      </div>

      {/* Desktop Table */}
      <Card className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Challan #</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Order #</th>
                <th className="px-4 py-3 font-semibold">Customer &amp; Site</th>
                <th className="px-4 py-3 font-semibold text-right">Order Qty</th>
                <th className="px-4 py-3 font-semibold text-right">Delivered Qty</th>
                <th className="px-4 py-3 font-semibold text-right">Download</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {challans.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#64748B]">
                    No delivery challans generated yet.
                  </td>
                </tr>
              ) : (
                pagedChallans.map((d) => {
                  const cust = customers.find((c) => c.id === d.customer_id);
                  const site = sites.find((s) => s.id === d.site_id);
                  const order = orders.find((o) => o.id === d.order_id);
                  const orderQty = order
                    ? order.items.reduce((s, it) => s + it.ordered_qty, 0)
                    : d.items.reduce((s, it) => s + it.delivered_qty, 0);
                  const deliveredQty = d.items.reduce((s, it) => s + it.delivered_qty, 0);
                  const isShort = deliveredQty < orderQty;
                  return (
                    <tr key={d.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3 font-mono font-semibold text-[#0F172A]">{d.challan_number}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{formatDateIN(d.delivery_date)}</td>
                      <td className="px-4 py-3 font-mono">{d.order_number}</td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-[#0F172A]">{cust?.business_name ?? '—'}</span>
                        {site?.site_name && (
                          <span className="block text-[11px] text-[#64748B]">{site.site_name}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium">{formatQty(orderQty)}</td>
                      <td
                        className={`px-4 py-3 text-right tabular-nums font-semibold ${
                          isShort ? 'text-[#D97706]' : 'text-[#15803D]'
                        }`}
                      >
                        {formatQty(deliveredQty)}
                      </td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!tenant || !cust}
                          onClick={() => {
                            if (!tenant || !cust) return;
                            downloadChallanPDF({ delivery: d, tenant, customer: cust, site, order, settings, showRates: false });
                          }}
                        >
                          <FileDown className="w-3.5 h-3.5" /> Without Rates
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!tenant || !cust}
                          onClick={() => {
                            if (!tenant || !cust) return;
                            downloadChallanPDF({ delivery: d, tenant, customer: cust, site, order, settings, showRates: true });
                          }}
                        >
                          <FileDown className="w-3.5 h-3.5" /> With Rates
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          aria-label={`Delete challan ${d.challan_number ?? d.id}`}
                          className="text-[#DC2626] border-red-200 hover:bg-red-50"
                          onClick={() => void handleDeleteChallan(d.id, d.challan_number ?? d.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={page}
          pageSize={pageSize}
          totalItems={challans.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </Card>
    </div>
  );
}
