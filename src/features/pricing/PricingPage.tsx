import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Select } from '@/components/ui/primitives';
import { useAppStore } from '@/services/engine';
import { resolveEffectivePrice } from '@/services/businessRules';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { exportToExcel } from '@/services/documents';
import { toast } from 'sonner';

export function PricingPage() {
  const {
    session,
    products,
    customers,
    sites,
    customerPrices,
    sitePrices,
    upsertCustomerPrice,
    upsertSitePrice,
  } = useAppStore();

  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tProducts = useMemo(() => products.filter((p) => p.tenant_id === tenantId && !p.is_archived), [products, tenantId]);
  const tCustomers = useMemo(() => customers.filter((c) => c.tenant_id === tenantId), [customers, tenantId]);

  const [customerId, setCustomerId] = useState(tCustomers[0]?.id ?? '');
  const custSites = useMemo(() => sites.filter((s) => s.tenant_id === tenantId && s.customer_id === customerId), [sites, tenantId, customerId]);
  const [siteId, setSiteId] = useState('');

  const [bulkPct, setBulkPct] = useState('5');

  const applyBulkIncrease = (sign: 1 | -1) => {
    const pct = Number(bulkPct) || 0;
    if (!customerId || pct <= 0) return;
    tProducts.forEach((p) => {
      const { rate } = resolveEffectivePrice({
        product: p,
        customerId,
        siteId: siteId || undefined,
        customerPrices,
        sitePrices,
      });
      const next = Math.round(rate * (1 + (sign * pct) / 100) * 100) / 100;
      if (siteId) upsertSitePrice(tenantId, customerId, siteId, p.id, next);
      else upsertCustomerPrice(tenantId, customerId, p.id, next);
    });
    toast.success(`Applied ${sign > 0 ? '+' : '-'}${pct}% bulk rate update`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Dynamic 3-Level Pricing Engine</h1>
          <p className="text-xs text-[#64748B]">Priority: Site Rate &gt; Customer Rate &gt; Default Product Rate</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            exportToExcel({
              filename: 'Price-List',
              sheetName: 'Prices',
              headers: ['Product', 'Unit', 'Default Rate', 'Effective Rate', 'Source'],
              rows: tProducts.map((p) => {
                const eff = resolveEffectivePrice({ product: p, customerId, siteId: siteId || undefined, customerPrices, sitePrices });
                return [p.name, p.unit_code, p.default_selling_price, eff.rate, eff.source];
              }),
            })
          }
        >
          <Download className="w-3.5 h-3.5" /> Export Price List
        </Button>
      </div>

      <Card className="p-4">
        <div className="grid sm:grid-cols-4 gap-3 items-end">
          <div>
            <Label>Customer</Label>
            <Select
              value={customerId}
              onChange={(e) => {
                setCustomerId(e.target.value);
                setSiteId('');
              }}
            >
              {tCustomers.map((c) => <option key={c.id} value={c.id}>{c.business_name}</option>)}
            </Select>
          </div>
          <div>
            <Label>Delivery Site (Optional)</Label>
            <Select value={siteId} onChange={(e) => setSiteId(e.target.value)}>
              <option value="">All Sites (Customer Level)</option>
              {custSites.map((s) => <option key={s.id} value={s.id}>{s.site_name}</option>)}
            </Select>
          </div>
          <div>
            <Label>Bulk % Adjustment</Label>
            <Input type="number" value={bulkPct} onChange={(e) => setBulkPct(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => applyBulkIncrease(1)}>+{bulkPct}%</Button>
            <Button size="sm" variant="outline" onClick={() => applyBulkIncrease(-1)}>-{bulkPct}%</Button>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Product</th>
                <th className="px-4 py-3 font-semibold">Unit</th>
                <th className="px-4 py-3 font-semibold text-right">Default Rate</th>
                <th className="px-4 py-3 font-semibold text-right">Customer Rate</th>
                <th className="px-4 py-3 font-semibold text-right">Site Rate</th>
                <th className="px-4 py-3 font-semibold text-right">Effective Rate</th>
                <th className="px-4 py-3 font-semibold">Last Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {tProducts.map((p) => {
                const cp = customerPrices.find((x) => x.tenant_id === tenantId && x.customer_id === customerId && x.product_id === p.id);
                const sp = siteId ? sitePrices.find((x) => x.tenant_id === tenantId && x.site_id === siteId && x.product_id === p.id) : undefined;
                const eff = resolveEffectivePrice({ product: p, customerId, siteId: siteId || undefined, customerPrices, sitePrices });

                return (
                  <tr key={p.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-2.5 font-medium text-[#0F172A]">{p.name}</td>
                    <td className="px-4 py-2.5">{p.unit_code}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-[#64748B]">{formatINR(p.default_selling_price)}</td>
                    <td className="px-4 py-2.5 text-right">
                      <input
                        type="number"
                        step="0.01"
                        aria-label={`Customer rate for ${p.name}`}
                        defaultValue={cp?.rate ?? ''}
                        placeholder="—"
                        onBlur={(e) => {
                          const v = Number(e.target.value);
                          if (e.target.value && v >= 0) {
                            upsertCustomerPrice(tenantId, customerId, p.id, v);
                            toast.success(`Updated customer rate for ${p.name}`);
                          }
                        }}
                        className="w-24 h-7 px-2 text-right border border-[#E2E8F0] rounded text-xs tabular-nums"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {siteId ? (
                        <input
                          type="number"
                          step="0.01"
                          aria-label={`Site rate for ${p.name}`}
                          defaultValue={sp?.rate ?? ''}
                          placeholder="—"
                          onBlur={(e) => {
                            const v = Number(e.target.value);
                            if (e.target.value && v >= 0) {
                              upsertSitePrice(tenantId, customerId, siteId, p.id, v);
                              toast.success(`Updated site rate for ${p.name}`);
                            }
                          }}
                          className="w-24 h-7 px-2 text-right border border-[#E2E8F0] rounded text-xs tabular-nums"
                        />
                      ) : (
                        <span className="text-[#94A3B8]">Select site</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold tabular-nums text-[#15803D]">
                      {formatINR(eff.rate)}
                      <Badge variant={eff.source === 'site' ? 'success' : eff.source === 'customer' ? 'info' : 'neutral'} className="ml-1.5 text-[10px]">
                        {eff.source}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 text-[#64748B]">{formatDateIN(sp?.updated_at ?? cp?.updated_at ?? p.updated_at)}</td>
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
