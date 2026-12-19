import { FileDown } from 'lucide-react';
import { Button, Card } from '@/components/ui/primitives';
import { useAppStore } from '@/services/engine';
import { formatDateIN } from '@/utils/formatters';
import { downloadChallanPDF } from '@/services/documents';

export function ChallansPage() {
  const { session, deliveries, customers, sites, tenants } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tenant = tenants.find((t) => t.id === tenantId)!;
  const challans = deliveries.filter((d) => d.tenant_id === tenantId && d.challan_number);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0F172A]">Delivery Challans</h1>
        <p className="text-xs text-[#64748B]">Download A4 Delivery Challans with or without rates</p>
      </div>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Challan #</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Order #</th>
                <th className="px-4 py-3 font-semibold">Customer & Site</th>
                <th className="px-4 py-3 font-semibold text-right">Download</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {challans.slice(0, 40).map((d) => {
                const cust = customers.find((c) => c.id === d.customer_id)!;
                const site = sites.find((s) => s.id === d.site_id);
                return (
                  <tr key={d.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-mono font-medium">{d.challan_number}</td>
                    <td className="px-4 py-3">{formatDateIN(d.delivery_date)}</td>
                    <td className="px-4 py-3 font-mono">{d.order_number}</td>
                    <td className="px-4 py-3">{cust?.business_name} ({site?.site_name})</td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <Button size="sm" variant="outline" onClick={() => downloadChallanPDF({ delivery: d, tenant, customer: cust, site, showRates: false })}>
                        <FileDown className="w-3.5 h-3.5" /> Without Rates
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => downloadChallanPDF({ delivery: d, tenant, customer: cust, site, showRates: true })}>
                        <FileDown className="w-3.5 h-3.5" /> With Rates
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
