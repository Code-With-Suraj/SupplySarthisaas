import { useState } from 'react';
import { Camera, CheckCircle2, FileDown } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { PlanUpgradeGate } from '@/components/ui/PlanUpgradeGate';
import { useAppStore } from '@/services/engine';
import { useAdvancedStore } from '@/services/advancedStore';
import { Delivery } from '@/types/database';
import { formatDateIN } from '@/utils/formatters';
import { getPlanFeatures } from '@/utils/planFeatures';
import { generatePODPdf } from '@/services/advancedDocuments';
import { DeliveryProofModal } from './DeliveryProofModal';

export function DeliveryProofsPage() {
  const { session, tenants, plans, subscriptions, deliveries, customers } = useAppStore();
  const { deliveryProofs } = useAdvancedStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tenant = tenants.find((t) => t.id === tenantId)!;
  const sub = subscriptions.find((s) => s.tenant_id === tenantId);
  const plan = plans.find((p) => p.code === sub?.plan_code);
  const features = getPlanFeatures(sub?.plan_code, plan);

  const [activeDelivery, setActiveDelivery] = useState<Delivery | null>(null);

  if (!features.digitalPod) {
    return (
      <PlanUpgradeGate
        featureName="Digital Proof of Delivery (POD)"
        description="Capture delivery photos, signed challans, receiver signatures, and accepted/rejected quantities from any mobile device."
        requiredPlans="All Active Plans"
        currentPlanCode={sub?.plan_code}
      />
    );
  }

  const tDeliveries = deliveries.filter((d) => d.tenant_id === tenantId);
  const verifiedCount = tDeliveries.filter((d) => deliveryProofs.some((p) => p.delivery_id === d.id)).length;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0F172A]">Digital Proof of Delivery (POD)</h1>
        <p className="text-xs text-[#64748B]">Capture signatures, delivery photos, and accepted/rejected quantities for every challan</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Card className="p-4">
          <p className="text-xs text-[#64748B]">Total Deliveries</p>
          <p className="text-2xl font-bold text-[#0F172A] tabular-nums">{tDeliveries.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#64748B]">Verified PODs</p>
          <p className="text-2xl font-bold text-[#15803D] tabular-nums">{verifiedCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#64748B]">Pending PODs</p>
          <p className="text-2xl font-bold text-[#D97706] tabular-nums">{Math.max(0, tDeliveries.length - verifiedCount)}</p>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Challan / Order</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">POD Status</th>
                <th className="px-4 py-3 font-semibold">Receiver</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {tDeliveries.map((d) => {
                const cust = customers.find((c) => c.id === d.customer_id);
                const proof = deliveryProofs.find((p) => p.delivery_id === d.id);
                return (
                  <tr key={d.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-mono font-medium">{d.challan_number ?? d.order_number}</td>
                    <td className="px-4 py-3">{cust?.business_name ?? 'Customer'}</td>
                    <td className="px-4 py-3">{formatDateIN(d.delivery_date)}</td>
                    <td className="px-4 py-3">
                      {proof ? (
                        <Badge variant="success"><CheckCircle2 className="w-3 h-3 mr-1" /> Verified</Badge>
                      ) : (
                        <Badge variant="warning">Pending POD</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">{proof?.receiver_name ?? d.receiver_name ?? '—'}</td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      <Button size="sm" variant="outline" onClick={() => setActiveDelivery(d)}>
                        <Camera className="w-3.5 h-3.5" /> {proof ? 'View / Edit' : 'Capture POD'}
                      </Button>
                      {proof && cust && (
                        <Button size="sm" variant="outline" onClick={() => generatePODPdf({ tenant, customer: cust, delivery: d, proof })}>
                          <FileDown className="w-3.5 h-3.5" /> PDF
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <DeliveryProofModal
        open={Boolean(activeDelivery)}
        onClose={() => setActiveDelivery(null)}
        delivery={activeDelivery}
      />
    </div>
  );
}

