import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { formatINR } from '@/utils/formatters';
import { PRICING_DEMO_CUSTOMERS, PRICING_DEMO_PRODUCT } from '../data/demoData';
import { resolveDemoRate } from '../utils/demoCalculations';

export function PricingDemo() {
  const [selectedId, setSelectedId] = useState(PRICING_DEMO_CUSTOMERS[0].id);
  const selected =
    PRICING_DEMO_CUSTOMERS.find((c) => c.id === selectedId) ?? PRICING_DEMO_CUSTOMERS[0];

  const resolved = resolveDemoRate({
    defaultRate: selected.defaultRate,
    customerRate: selected.customerRate,
    siteRate: selected.siteRate,
    includeSiteRate: selected.planSupportsSiteRate,
  });

  const sourceLabels: Record<'site' | 'customer' | 'default', string> = {
    site: 'Priority 1: Site-Specific Rate Applied',
    customer: 'Priority 2: Customer-Specific Rate Applied',
    default: 'Priority 3: Default Product Rate Applied',
  };

  return (
    <div
      id="pricing-demo-widget"
      className="rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
            Interactive Rate Check
          </p>
          <p className="text-sm font-bold text-[#0F172A]">
            {PRICING_DEMO_PRODUCT.name} (per {PRICING_DEMO_PRODUCT.unit})
          </p>
        </div>
        <span className="rounded-full border border-[#E2E8F0] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#64748B]">
          HSN {PRICING_DEMO_PRODUCT.hsn}
        </span>
      </div>

      <div>
        <label htmlFor="pricing-demo-select" className="block text-xs font-medium text-[#475569] mb-1.5">
          Select Customer &amp; Delivery Site
        </label>
        <select
          id="pricing-demo-select"
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm font-medium text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
        >
          {PRICING_DEMO_CUSTOMERS.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} — {c.site}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-4 text-sm">
        {[
          {
            label: 'Default Product Rate',
            value: selected.defaultRate,
            active: resolved.source === 'default',
          },
          {
            label: 'Customer Rate',
            value: selected.customerRate,
            active: resolved.source === 'customer',
          },
          {
            label: 'Site Rate (Growth & Business)',
            value: selected.siteRate,
            active: resolved.source === 'site',
          },
        ].map((row) => (
          <div
            key={row.label}
            className={`flex items-center justify-between rounded-lg px-3 py-2 ${
              row.active
                ? 'bg-[#F0FDF4] border border-[#DCFCE7] text-[#14532D] font-semibold'
                : 'text-[#64748B]'
            }`}
          >
            <span className="flex items-center gap-2 text-xs sm:text-sm">
              {row.active && <CheckCircle2 className="h-4 w-4 text-[#15803D]" aria-hidden="true" />}
              {row.label}
            </span>
            <span className="font-mono text-sm tabular-nums">
              {row.value !== null ? `${formatINR(row.value)}/${PRICING_DEMO_PRODUCT.unit}` : 'Not set'}
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-white">
        <div>
          <p className="text-[11px] font-medium text-[#DCFCE7]">{sourceLabels[resolved.source]}</p>
          <p className="text-xs text-white/90">Resolved using backend pricing hierarchy</p>
        </div>
        <p className="font-mono text-xl font-bold tabular-nums">
          {formatINR(resolved.rate)}/{PRICING_DEMO_PRODUCT.unit}
        </p>
      </div>
    </div>
  );
}

