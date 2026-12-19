import { MapPin } from 'lucide-react';
import { Badge, Card } from '@/components/ui/primitives';
import { useAppStore } from '@/services/engine';

export function SitesPage() {
  const { session, sites, customers } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tSites = sites.filter((s) => s.tenant_id === tenantId);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0F172A]">Customer Delivery Sites</h1>
        <p className="text-xs text-[#64748B]">All delivery locations configured across your B2B customers</p>
      </div>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Site Code</th>
                <th className="px-4 py-3 font-semibold">Site Name</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Address</th>
                <th className="px-4 py-3 font-semibold">Contact</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {tSites.map((s) => {
                const cust = customers.find((c) => c.id === s.customer_id);
                return (
                  <tr key={s.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-mono">{s.site_code}</td>
                    <td className="px-4 py-3 font-semibold text-[#0F172A] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#15803D]" /> {s.site_name}
                    </td>
                    <td className="px-4 py-3">{cust?.business_name}</td>
                    <td className="px-4 py-3 text-[#64748B]">{s.address}, {s.city}</td>
                    <td className="px-4 py-3">{s.contact_person} ({s.mobile})</td>
                    <td className="px-4 py-3"><Badge variant="success">{s.status}</Badge></td>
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
