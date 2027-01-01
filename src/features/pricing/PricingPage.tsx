import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Layers, Lock, MapPin, Search } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Select } from '@/components/ui/primitives';
import { ProductThumbnail } from '@/components/ui/ProductThumbnail';
import { useAppStore } from '@/services/engine';
import { resolveEffectivePrice } from '@/services/businessRules';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { getPlanFeatures } from '@/utils/planFeatures';
import { exportToExcel } from '@/services/documents';
import { toast } from 'sonner';

type PricingMode = 'all_sites' | 'site_wise';

export function PricingPage() {
  const {
    session,
    plans,
    subscriptions,
    products,
    customers,
    sites,
    customerPrices,
    sitePrices,
    upsertCustomerPrice,
    upsertSitePrice,
  } = useAppStore();

  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const activeSub = subscriptions.find((s) => s.tenant_id === tenantId);
  const activePlan = plans.find((p) => p.code === activeSub?.plan_code);
  const planFeatures = getPlanFeatures(activeSub?.plan_code, activePlan, activeSub);
  const canUseSitePricing = planFeatures.siteWisePricing;
  const tProducts = useMemo(
    () => products.filter((p) => p.tenant_id === tenantId && !p.is_archived),
    [products, tenantId]
  );
  const tCustomers = useMemo(() => customers.filter((c) => c.tenant_id === tenantId), [customers, tenantId]);

  const [customerId, setCustomerId] = useState(tCustomers[0]?.id ?? '');
  const [mode, setMode] = useState<PricingMode>('all_sites');
  const [applyUniformToSites, setApplyUniformToSites] = useState(false);
  const [prodSearch, setProdSearch] = useState('');
  const [bulkPct, setBulkPct] = useState('5');

  useEffect(() => {
    if (!customerId && tCustomers.length > 0) {
      setCustomerId(tCustomers[0].id);
    }
  }, [customerId, tCustomers]);

  const custSites = useMemo(
    () => sites.filter((s) => s.tenant_id === tenantId && s.customer_id === customerId),
    [sites, tenantId, customerId]
  );

  const [focusSiteId, setFocusSiteId] = useState('all');

  useEffect(() => {
    if (!canUseSitePricing && mode === 'site_wise') {
      setMode('all_sites');
    }
  }, [canUseSitePricing, mode]);

  useEffect(() => {
    if (focusSiteId !== 'all' && !custSites.some((s) => s.id === focusSiteId)) {
      setFocusSiteId('all');
    }
  }, [custSites, focusSiteId]);

  const visibleProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    if (!q) return tProducts;
    return tProducts.filter((p) => `${p.name} ${p.product_code}`.toLowerCase().includes(q));
  }, [tProducts, prodSearch]);

  const visibleSites = useMemo(
    () => (focusSiteId === 'all' ? custSites : custSites.filter((s) => s.id === focusSiteId)),
    [custSites, focusSiteId]
  );

  const saveCustomerRate = (productId: string, productName: string, rate: number) => {
    upsertCustomerPrice(tenantId, customerId, productId, rate);
    if (canUseSitePricing && applyUniformToSites && custSites.length > 0) {
      custSites.forEach((s) => {
        upsertSitePrice(tenantId, customerId, s.id, productId, rate);
      });
      toast.success(`Fixed ${formatINR(rate)} for ${productName} across all ${custSites.length} site(s)`);
    } else {
      toast.success(`Updated customer rate for ${productName}`);
    }
  };

  const applyBulkIncrease = (sign: 1 | -1) => {
    const pct = Number(bulkPct) || 0;
    if (!customerId || pct <= 0) return;
    if (visibleProducts.length === 0) {
      toast.info('No products match the current filter.');
      return;
    }
    const direction = sign === 1 ? 'increase' : 'decrease';
    const scopeText =
      mode === 'all_sites'
        ? applyUniformToSites && canUseSitePricing && custSites.length > 0
          ? `${visibleProducts.length} product(s) across all ${custSites.length} site(s)`
          : `${visibleProducts.length} product(s) (customer rate)`
        : `${visibleProducts.length} product(s) across ${visibleSites.length} site(s)`;
    if (!window.confirm(`Confirm bulk ${direction} of ${pct}% for ${scopeText}?`)) {
      return;
    }

    visibleProducts.forEach((p) => {
      if (mode === 'all_sites') {
        const { rate } = resolveEffectivePrice({
          product: p,
          customerId,
          customerPrices,
          sitePrices,
        });
        const next = Math.round(rate * (1 + (sign * pct) / 100) * 100) / 100;
        upsertCustomerPrice(tenantId, customerId, p.id, next);
        if (canUseSitePricing && applyUniformToSites) {
          custSites.forEach((s) => upsertSitePrice(tenantId, customerId, s.id, p.id, next));
        }
      } else {
        visibleSites.forEach((s) => {
          const { rate } = resolveEffectivePrice({
            product: p,
            customerId,
            siteId: s.id,
            customerPrices,
            sitePrices,
          });
          const next = Math.round(rate * (1 + (sign * pct) / 100) * 100) / 100;
          upsertSitePrice(tenantId, customerId, s.id, p.id, next);
        });
      }
    });

    toast.success(
      `Applied ${sign > 0 ? '+' : '-'}${pct}% bulk rate update (${
        mode === 'all_sites' ? 'All Sites' : `${visibleSites.length} site(s)`
      })`
    );
  };

  const handleExport = () => {
    const selectedCustomer = tCustomers.find((c) => c.id === customerId);
    if (mode === 'site_wise' && custSites.length > 0) {
      void exportToExcel({
        filename: `Site-Prices-${selectedCustomer?.customer_code ?? 'Customer'}`,
        sheetName: 'Site Prices',
        headers: ['Product', 'Unit', 'Default Rate', 'Customer Rate', ...visibleSites.map((s) => s.site_name)],
        rows: visibleProducts.map((p) => {
          const cp = customerPrices.find(
            (x) => x.tenant_id === tenantId && x.customer_id === customerId && x.product_id === p.id
          );
          return [
            p.name,
            p.unit_code,
            p.default_selling_price,
            cp?.rate ?? '',
            ...visibleSites.map(
              (s) =>
                resolveEffectivePrice({
                  product: p,
                  customerId,
                  siteId: s.id,
                  customerPrices,
                  sitePrices,
                }).rate
            ),
          ];
        }),
      });
    } else {
      void exportToExcel({
        filename: `Price-List-${selectedCustomer?.customer_code ?? 'Customer'}`,
        sheetName: 'Prices',
        headers: ['Product', 'Unit', 'Default Rate', 'Effective Customer Rate', 'Source'],
        rows: visibleProducts.map((p) => {
          const eff = resolveEffectivePrice({ product: p, customerId, customerPrices, sitePrices });
          return [p.name, p.unit_code, p.default_selling_price, eff.rate, eff.source];
        }),
      });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">
            {canUseSitePricing ? 'Dynamic Pricing — All Sites vs Site-wise' : 'Dynamic Pricing — Customer-wise'}
          </h1>
          <p className="text-xs text-[#64748B]">
            {canUseSitePricing
              ? 'Priority: Site Rate > Customer Rate > Default Rate • Fix same rate for all sites or customize each site separately'
              : 'Priority: Customer Rate > Default Rate • Set custom negotiated prices per customer'}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExport}>
          <Download className="w-3.5 h-3.5" /> Export Price List
        </Button>
      </div>

      {!canUseSitePricing && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#D97706] shrink-0" />
            <span>
              <strong>Site-wise Pricing</strong> is not included in the{' '}
              <span className="capitalize font-semibold">{activeSub?.plan_code === 'trial' ? '14-Day Free Trial' : activeSub?.plan_code ?? 'Starter'}</span>{' '}
              plan. Customer-wise pricing is active below.
            </span>
          </div>
          <Link to="/app/subscription">
            <Button size="sm" variant="outline" className="border-amber-300 bg-white text-amber-900 hover:bg-amber-100">
              Upgrade to Growth
            </Button>
          </Link>
        </div>
      )}

      {/* Mode Switcher & Filters */}
      <Card className="p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg border border-[#E2E8F0] p-1 bg-[#F8FAFC]">
            <button
              type="button"
              onClick={() => setMode('all_sites')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                mode === 'all_sites' ? 'bg-[#15803D] text-white shadow-sm' : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" /> {canUseSitePricing ? 'Same Rate for All Sites' : 'Customer-wise Pricing'}
            </button>
            {canUseSitePricing ? (
              <button
                type="button"
                onClick={() => setMode('site_wise')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  mode === 'site_wise' ? 'bg-[#15803D] text-white shadow-sm' : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" /> Separate Rate per Site ({custSites.length})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => toast.info('Site-wise pricing is available on Growth & Business plans.')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-[#94A3B8] cursor-not-allowed"
              >
                <Lock className="w-3 h-3" /> Site-wise Pricing <Badge variant="warning" className="text-[9px] px-1.5 py-0">Growth+</Badge>
              </button>
            )}
          </div>

          {canUseSitePricing && mode === 'all_sites' && custSites.length > 0 && (
            <label className="inline-flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
              <input
                type="checkbox"
                checked={applyUniformToSites}
                onChange={(e) => setApplyUniformToSites(e.target.checked)}
                className="rounded border-[#CBD5E1] text-[#15803D]"
              />
              <span>
                Force same rate on all <strong>{custSites.length}</strong> site(s) (overrides old site rates)
              </span>
            </label>
          )}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div>
            <Label>Customer</Label>
            <Select
              value={customerId}
              onChange={(e) => {
                setCustomerId(e.target.value);
                setFocusSiteId('all');
              }}
            >
              {tCustomers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.business_name}
                </option>
              ))}
            </Select>
          </div>

          {mode === 'site_wise' ? (
            <div>
              <Label>Filter Site Column</Label>
              <Select value={focusSiteId} onChange={(e) => setFocusSiteId(e.target.value)}>
                <option value="all">All Sites Side-by-Side ({custSites.length})</option>
                {custSites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.site_name}
                  </option>
                ))}
              </Select>
            </div>
          ) : (
            <div>
              <Label>Search Product</Label>
              <div className="relative">
                <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                <Input
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  placeholder="Search products..."
                  className="pl-9"
                />
              </div>
            </div>
          )}

          <div>
            <Label>Bulk % Adjustment</Label>
            <Input type="number" value={bulkPct} onChange={(e) => setBulkPct(e.target.value)} />
          </div>

          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => applyBulkIncrease(1)}>
              +{bulkPct}%
            </Button>
            <Button size="sm" variant="outline" onClick={() => applyBulkIncrease(-1)}>
              -{bulkPct}%
            </Button>
          </div>
        </div>
      </Card>

      {/* Mode A: Same Rate for All Sites */}
      {mode === 'all_sites' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Unit</th>
                  <th className="px-4 py-3 font-semibold text-right">Default Rate</th>
                  <th className="px-4 py-3 font-semibold text-right">Customer Rate (All Sites)</th>
                  <th className="px-4 py-3 font-semibold">Site Sync Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Effective Rate</th>
                  <th className="px-4 py-3 font-semibold">Last Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {visibleProducts.map((p) => {
                  const cp = customerPrices.find(
                    (x) => x.tenant_id === tenantId && x.customer_id === customerId && x.product_id === p.id
                  );
                  const eff = resolveEffectivePrice({ product: p, customerId, customerPrices, sitePrices });
                  const overrideCount = custSites.filter((s) => {
                    const sp = sitePrices.find(
                      (x) => x.tenant_id === tenantId && x.site_id === s.id && x.product_id === p.id
                    );
                    return sp !== undefined && sp.rate !== (cp?.rate ?? p.default_selling_price);
                  }).length;

                  return (
                    <tr key={p.id} className="hover:bg-[#F7F9FB]">
                      <td className="px-4 py-2.5 font-medium text-[#101828]">
                        <div className="flex items-center gap-2.5">
                          <ProductThumbnail src={p.image_url} alt={p.name} size="sm" previewable />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[#101828]">{p.name}</p>
                            {p.sku && <p className="text-[10px] font-mono text-[#667085]">{p.sku}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5">{p.unit_code}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-[#64748B]">
                        {formatINR(p.default_selling_price)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <input
                          key={`${customerId}-${p.id}-${cp?.rate ?? ''}`}
                          type="number"
                          step="0.01"
                          min="0"
                          aria-label={`Customer rate for ${p.name}`}
                          defaultValue={cp?.rate ?? ''}
                          placeholder="—"
                          onBlur={(e) => {
                            const v = Number(e.target.value);
                            if (e.target.value !== '' && Number.isFinite(v) && v >= 0 && v !== cp?.rate) {
                              saveCustomerRate(p.id, p.name, v);
                            }
                          }}
                          className="w-24 h-7 px-2 text-right border border-[#E2E8F0] rounded text-xs tabular-nums"
                        />
                      </td>
                      <td className="px-4 py-2.5">
                        {custSites.length === 0 ? (
                          <span className="text-[#94A3B8]">No sites</span>
                        ) : overrideCount > 0 ? (
                          <Badge variant="warning" className="text-[10px]">
                            {overrideCount} site override{overrideCount === 1 ? '' : 's'}
                          </Badge>
                        ) : (
                          <Badge variant="success" className="text-[10px]">
                            All {custSites.length} site{custSites.length === 1 ? '' : 's'} same
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold tabular-nums text-[#15803D]">
                        {formatINR(eff.rate)}
                        <Badge
                          variant={eff.source === 'customer' ? 'info' : 'neutral'}
                          className="ml-1.5 text-[10px]"
                        >
                          {eff.source}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-[#64748B]">{formatDateIN(cp?.updated_at ?? p.updated_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Mode B: Separate Rate per Site Matrix */}
      {mode === 'site_wise' && (
        <Card className="overflow-hidden">
          {custSites.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#64748B]">
              This customer has no delivery sites yet. Add delivery sites in <strong>Customer Sites</strong> first to configure site-wise rates.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                  <tr>
                    <th className="px-4 py-3 font-semibold sticky left-0 bg-[#F8FAFC]">Product</th>
                    <th className="px-4 py-3 font-semibold">Unit</th>
                    <th className="px-4 py-3 font-semibold text-right">Default</th>
                    <th className="px-4 py-3 font-semibold text-right">Customer</th>
                    {visibleSites.map((s) => (
                      <th key={s.id} className="px-4 py-3 font-semibold text-right min-w-[130px]">
                        <span className="text-[#0F172A]">{s.site_name}</span>
                        <span className="block text-[10px] font-normal text-[#64748B]">{s.site_code}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {visibleProducts.map((p) => {
                    const cp = customerPrices.find(
                      (x) => x.tenant_id === tenantId && x.customer_id === customerId && x.product_id === p.id
                    );
                    const baseRate = cp?.rate ?? p.default_selling_price;
                    return (
                      <tr key={p.id} className="hover:bg-[#F7F9FB]">
                        <td className="px-4 py-2.5 font-medium text-[#101828] sticky left-0 bg-white z-10 border-r border-[#F2F4F7]">
                          <div className="flex items-center gap-2.5 min-w-[180px]">
                            <ProductThumbnail src={p.image_url} alt={p.name} size="sm" previewable />
                            <div className="min-w-0">
                              <p className="truncate font-medium text-[#101828]">{p.name}</p>
                              {p.sku && <p className="text-[10px] font-mono text-[#667085]">{p.sku}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-2.5">{p.unit_code}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-[#64748B]">
                          {formatINR(p.default_selling_price)}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-[#2563EB] font-medium">
                          {cp ? formatINR(cp.rate) : '—'}
                        </td>
                        {visibleSites.map((s) => {
                          const sp = sitePrices.find(
                            (x) => x.tenant_id === tenantId && x.site_id === s.id && x.product_id === p.id
                          );
                          return (
                            <td key={s.id} className="px-4 py-2.5 text-right">
                              <input
                                key={`${s.id}-${p.id}-${sp?.rate ?? ''}`}
                                type="number"
                                step="0.01"
                                min="0"
                                aria-label={`${s.site_name} rate for ${p.name}`}
                                defaultValue={sp?.rate ?? ''}
                                placeholder={String(baseRate)}
                                onBlur={(e) => {
                                  const v = Number(e.target.value);
                                  if (e.target.value !== '' && Number.isFinite(v) && v >= 0 && v !== sp?.rate) {
                                    upsertSitePrice(tenantId, customerId, s.id, p.id, v);
                                    toast.success(`Updated ${s.site_name} rate for ${p.name}`);
                                  }
                                }}
                                className="w-24 h-7 px-2 text-right border border-[#E2E8F0] rounded text-xs tabular-nums"
                              />
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
