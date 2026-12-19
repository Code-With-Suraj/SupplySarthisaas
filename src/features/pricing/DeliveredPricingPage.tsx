import { useMemo, useState } from 'react';
import { Card, Input, Label, Select } from '@/components/ui/primitives';
import { useAppStore } from '@/services/engine';
import { formatDateIN, formatINR, formatQty } from '@/utils/formatters';
import { toast } from 'sonner';

export function DeliveredPricingPage() {
  const { session, deliveries, customers, updateDeliveredRate } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';

  const [customerId, setCustomerId] = useState('all');
  const [reason, setReason] = useState('Daily mandi market rate revision');

  const unbilledDeliveries = useMemo(
    () =>
      deliveries
        .filter((d) => d.tenant_id === tenantId && d.billing_status !== 'billed')
        .filter((d) => (customerId === 'all' ? true : d.customer_id === customerId)),
    [deliveries, tenantId, customerId]
  );

  const tCustomers = customers.filter((c) => c.tenant_id === tenantId);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0F172A]">Delivered Product Rate Management</h1>
        <p className="text-xs text-[#64748B]">Review and adjust billing rates of unbilled deliveries before generating invoices</p>
      </div>

      <Card className="p-4 grid sm:grid-cols-2 gap-3">
        <div>
          <Label>Filter by Customer</Label>
          <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
            <option value="all">All Customers</option>
            {tCustomers.map((c) => <option key={c.id} value={c.id}>{c.business_name}</option>)}
          </Select>
        </div>
        <div>
          <Label>Rate Adjustment Reason</Label>
          <Input value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Date / Challan</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Product</th>
                <th className="px-4 py-3 font-semibold text-right">Delivered Qty</th>
                <th className="px-4 py-3 font-semibold text-right">Original Rate</th>
                <th className="px-4 py-3 font-semibold text-right">Billing Rate (Editable)</th>
                <th className="px-4 py-3 font-semibold text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {unbilledDeliveries.slice(0, 30).flatMap((d) => {
                const cust = customers.find((c) => c.id === d.customer_id);
                return d.items.map((di) => (
                  <tr key={di.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-2.5">{formatDateIN(d.delivery_date)}<span className="block text-[10px] text-[#64748B]">{d.challan_number}</span></td>
                    <td className="px-4 py-2.5">{cust?.business_name}</td>
                    <td className="px-4 py-2.5 font-medium">{di.product_name}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatQty(di.delivered_qty)} {di.unit_code}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-[#64748B]">{formatINR(di.original_rate)}</td>
                    <td className="px-4 py-2.5 text-right">
                      <input
                        type="number"
                        step="0.01"
                        defaultValue={di.billing_rate}
                        onBlur={(e) => {
                          const v = Number(e.target.value);
                          if (v >= 0 && v !== di.billing_rate) {
                            const res = updateDeliveredRate(tenantId, d.id, di.id, v, reason);
                            if (res.ok) toast.success(`Updated billing rate for ${di.product_name}`);
                            else toast.error(res.error);
                          }
                        }}
                        className="w-24 h-7 px-2 text-right border border-[#E2E8F0] rounded text-xs tabular-nums"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{formatINR(di.delivered_qty * di.billing_rate)}</td>
                  </tr>
                ));
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
