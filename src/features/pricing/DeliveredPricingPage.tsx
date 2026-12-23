import { useEffect, useMemo, useState } from 'react';
import { Check, MapPin, Search } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Select } from '@/components/ui/primitives';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { formatDateIN, formatINR, formatQty } from '@/utils/formatters';
import { toast } from 'sonner';

export function DeliveredPricingPage() {
  const { session, deliveries, customers, sites, updateDeliveredRate } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';

  const tCustomers = useMemo(() => customers.filter((c) => c.tenant_id === tenantId), [customers, tenantId]);
  const [customerId, setCustomerId] = useState('all');
  const [siteId, setSiteId] = useState('all');
  const [search, setSearch] = useState('');
  const [reason, setReason] = useState('Daily mandi market rate revision');
  const [bulkRate, setBulkRate] = useState('');

  const availableSites = useMemo(() => {
    const scoped = sites.filter((s) => s.tenant_id === tenantId);
    if (customerId === 'all') return scoped;
    return scoped.filter((s) => s.customer_id === customerId);
  }, [sites, tenantId, customerId]);

  useEffect(() => {
    if (siteId !== 'all' && !availableSites.some((s) => s.id === siteId)) {
      setSiteId('all');
    }
  }, [availableSites, siteId]);

  const unbilledDeliveries = useMemo(
    () =>
      deliveries
        .filter((d) => d.tenant_id === tenantId && d.billing_status !== 'billed')
        .filter((d) => (customerId === 'all' ? true : d.customer_id === customerId))
        .filter((d) => (siteId === 'all' ? true : d.site_id === siteId)),
    [deliveries, tenantId, customerId, siteId]
  );

  const matchingRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return unbilledDeliveries.flatMap((d) => {
      const cust = customers.find((c) => c.id === d.customer_id);
      const site = sites.find((s) => s.id === d.site_id);
      return d.items
        .filter((di) => {
          if (!q) return true;
          return `${di.product_name} ${d.challan_number ?? ''} ${cust?.business_name ?? ''} ${site?.site_name ?? ''}`
            .toLowerCase()
            .includes(q);
        })
        .map((di) => ({ delivery: d, item: di, customer: cust, site }));
    });
  }, [unbilledDeliveries, customers, sites, search]);

  const totalAmount = matchingRows.reduce((s, r) => s + r.item.delivered_qty * r.item.billing_rate, 0);

  const handleBulkApply = () => {
    const v = Number(bulkRate);
    if (!bulkRate.trim() || !Number.isFinite(v) || v < 0) {
      toast.error('Please enter a valid rate.');
      return;
    }
    if (matchingRows.length === 0) {
      toast.info('No matching unbilled delivery items found.');
      return;
    }
    let updated = 0;
    for (const row of matchingRows) {
      if (row.item.billing_rate !== v) {
        const res = updateDeliveredRate(tenantId, row.delivery.id, row.item.id, v, reason);
        if (res.ok) updated += 1;
      }
    }
    toast.success(`Updated billing rate to ${formatINR(v)} for ${updated} item(s)`);
    setBulkRate('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Delivered Product Rate Management</h1>
          <p className="text-xs text-[#64748B]">
            Adjust billing rates customer-wise &amp; site-wise for unbilled deliveries before generating invoices
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <Badge variant="info">{matchingRows.length} items</Badge>
          <span className="font-bold text-[#15803D] tabular-nums">{formatINR(totalAmount)}</span>
        </div>
      </div>

      <Card className="p-4 space-y-3">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <Label>Filter by Customer</Label>
            <Select
              value={customerId}
              onChange={(e) => {
                setCustomerId(e.target.value);
                setSiteId('all');
              }}
            >
              <option value="all">All Customers</option>
              {tCustomers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.business_name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#15803D]" /> Filter by Delivery Site
            </Label>
            <Select value={siteId} onChange={(e) => setSiteId(e.target.value)}>
              <option value="all">All Sites</option>
              {availableSites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.site_name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Search Product / Challan</Label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Potato, DC-2026..."
                className="pl-9"
              />
            </div>
          </div>
          <div>
            <Label>Rate Adjustment Reason</Label>
            <Input value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
        </div>

        {/* Smart Bulk Rate Apply Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E2E8F0]">
          <p className="text-[11px] text-[#475569]">
            <strong>Bulk Update:</strong> Apply a single billing rate to all{' '}
            <strong>{matchingRows.length}</strong> filtered delivery item(s)
            {customerId !== 'all'
              ? ` for ${tCustomers.find((c) => c.id === customerId)?.business_name ?? ''}`
              : ''}
            {siteId !== 'all'
              ? ` (${availableSites.find((s) => s.id === siteId)?.site_name ?? ''})`
              : ''}
            .
          </p>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              step="0.01"
              min="0"
              value={bulkRate}
              onChange={(e) => setBulkRate(e.target.value)}
              placeholder="New rate ₹"
              className="w-32 h-8 text-xs tabular-nums"
            />
            <Button size="sm" onClick={handleBulkApply} disabled={matchingRows.length === 0 || !bulkRate.trim()}>
              <Check className="w-3.5 h-3.5" /> Apply to All ({matchingRows.length})
            </Button>
          </div>
        </div>
      </Card>

      {/* Mobile Modern Delivered Pricing Cards */}
      <div className="md:hidden space-y-3">
        {matchingRows.length === 0 ? (
          <Card className="p-8 text-center text-xs text-[#64748B]">
            No unbilled delivered items match the selected customer/site filter.
          </Card>
        ) : (
          matchingRows.slice(0, 60).map(({ delivery: d, item: di, customer: cust, site }) => (
            <MobileDataCard
              key={di.id}
              title={di.product_name}
              subtitle={`${cust?.business_name ?? '—'}${site?.site_name ? ` • ${site.site_name}` : ''}`}
              amount={formatINR(di.delivered_qty * di.billing_rate)}
              amountLabel="Amount"
              fields={[
                { label: 'Date / Challan', value: `${formatDateIN(d.delivery_date)} • ${d.challan_number ?? '—'}` },
                { label: 'Delivered Qty', value: `${formatQty(di.delivered_qty)} ${di.unit_code}` },
                { label: 'Original Rate', value: formatINR(di.original_rate) },
                {
                  label: 'Billing Rate (₹)',
                  value: (
                    <input
                      key={`mob-${di.id}-${di.billing_rate}`}
                      type="number"
                      step="0.01"
                      min="0"
                      defaultValue={di.billing_rate}
                      onBlur={(e) => {
                        const v = Number(e.target.value);
                        if (e.target.value !== '' && Number.isFinite(v) && v >= 0 && v !== di.billing_rate) {
                          const res = updateDeliveredRate(tenantId, d.id, di.id, v, reason);
                          if (res.ok) toast.success(`Updated billing rate for ${di.product_name}`);
                          else toast.error(res.error);
                        }
                      }}
                      className="w-full h-8 px-2 text-right border border-[#CBD5E1] rounded-lg text-xs font-semibold tabular-nums"
                    />
                  ),
                },
              ]}
            />
          ))
        )}
      </div>

      {/* Desktop Table */}
      <Card className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Date / Challan</th>
                <th className="px-4 py-3 font-semibold">Customer &amp; Site</th>
                <th className="px-4 py-3 font-semibold">Product</th>
                <th className="px-4 py-3 font-semibold text-right">Delivered Qty</th>
                <th className="px-4 py-3 font-semibold text-right">Original Rate</th>
                <th className="px-4 py-3 font-semibold text-right">Billing Rate (Editable)</th>
                <th className="px-4 py-3 font-semibold text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {matchingRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#64748B]">
                    No unbilled delivered items match the selected customer/site filter.
                  </td>
                </tr>
              ) : (
                matchingRows.slice(0, 60).map(({ delivery: d, item: di, customer: cust, site }) => (
                  <tr key={di.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {formatDateIN(d.delivery_date)}
                      <span className="block text-[10px] font-mono text-[#64748B]">{d.challan_number ?? '—'}</span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="font-medium text-[#0F172A]">{cust?.business_name ?? '—'}</span>
                      <span className="block text-[11px] text-[#64748B]">{site?.site_name ?? '—'}</span>
                    </td>
                    <td className="px-4 py-2.5 font-medium text-[#0F172A]">{di.product_name}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {formatQty(di.delivered_qty)} {di.unit_code}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-[#64748B]">
                      {formatINR(di.original_rate)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <input
                        key={`${di.id}-${di.billing_rate}`}
                        type="number"
                        step="0.01"
                        min="0"
                        defaultValue={di.billing_rate}
                        onBlur={(e) => {
                          const v = Number(e.target.value);
                          if (e.target.value !== '' && Number.isFinite(v) && v >= 0 && v !== di.billing_rate) {
                            const res = updateDeliveredRate(tenantId, d.id, di.id, v, reason);
                            if (res.ok) toast.success(`Updated billing rate for ${di.product_name}`);
                            else toast.error(res.error);
                          }
                        }}
                        className="w-24 h-7 px-2 text-right border border-[#E2E8F0] rounded text-xs tabular-nums"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                      {formatINR(di.delivered_qty * di.billing_rate)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
