import { useState } from 'react';
import { formatQty } from '@/utils/formatters';
import { PROCUREMENT_DEMO_ORDERS, PROCUREMENT_EXTRA_ITEMS } from '../data/demoData';

export function ProcurementDemo() {
  const [quantities, setQuantities] = useState<number[]>(
    PROCUREMENT_DEMO_ORDERS.map((o) => o.qtyKg)
  );

  const totalPotatoKg = quantities.reduce((sum, q) => sum + (Number.isFinite(q) && q >= 0 ? q : 0), 0);

  function updateQty(index: number, raw: string) {
    const num = Number(raw);
    if (raw === '' || Number.isNaN(num) || num < 0) {
      setQuantities((prev) => prev.map((v, i) => (i === index ? 0 : v)));
      return;
    }
    setQuantities((prev) => prev.map((v, i) => (i === index ? Math.min(9999, num) : v)));
  }

  return (
    <div
      id="procurement-demo-widget"
      className="rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
            Consolidated Demand Sheet
          </p>
          <p className="text-sm font-bold text-[#0F172A]">Morning Purchase Requirement — Potato</p>
        </div>
        <span className="text-[11px] font-medium text-[#64748B]">Edit qty to test</span>
      </div>

      <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3.5">
        {PROCUREMENT_DEMO_ORDERS.map((order, idx) => (
          <div
            key={order.customer}
            className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1F5F9] pb-2.5 last:border-b-0 last:pb-0"
          >
            <div>
              <p className="text-sm font-medium text-[#0F172A]">{order.customer}</p>
              <p className="text-xs text-[#64748B]">
                {order.item} &middot; {order.site}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <label htmlFor={`proc-qty-${idx}`} className="sr-only">
                {order.customer} Potato quantity in kg
              </label>
              <input
                id={`proc-qty-${idx}`}
                type="number"
                min={0}
                max={9999}
                value={quantities[idx]}
                onChange={(e) => updateQty(idx, e.target.value)}
                className="w-20 rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-right font-mono text-sm font-semibold text-[#0F172A] tabular-nums focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
              />
              <span className="text-xs font-medium text-[#64748B]">kg</span>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between rounded-xl bg-[#052E16] px-4 py-3 text-white">
        <span className="text-sm font-medium text-[#DCFCE7]">Total Potato Requirement</span>
        <span id="procurement-total-qty" className="font-mono text-xl font-bold tabular-nums">
          {formatQty(totalPotatoKg)} kg
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 pt-1">
        {PROCUREMENT_EXTRA_ITEMS.map((item) => (
          <div
            key={item.item}
            className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs"
          >
            <p className="font-semibold text-[#0F172A] truncate">{item.item}</p>
            <p className="text-[11px] text-[#64748B]">
              {item.orders} orders &middot; <strong className="text-[#15803D]">{item.totalQty} {item.unit}</strong>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

