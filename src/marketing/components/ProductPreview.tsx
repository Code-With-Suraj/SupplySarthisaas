import { useState } from 'react';
import { ArrowRight, FileCheck2, Milk, Truck } from 'lucide-react';
import { useMarketingLang } from '../context/LanguageContext';

export function ProductPreview() {
  const { t } = useMarketingLang();
  const [days, setDays] = useState(30);
  const litres = days * 50;
  const amount = (litres * 60).toLocaleString('en-IN');

  return (
    <div className="rounded-[24px] bg-[#063d34] p-4 text-white shadow-[0_24px_52px_-23px_#064e3b88] sm:p-7">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <Truck size={19} className="text-emerald-300" />
          {t('Daily deliveries', 'रोज़ की डिलीवरी')}
        </span>
        <span className="text-xs text-emerald-100">{t('Sample data', 'उदाहरण')}</span>
      </div>
      <div className="my-5 flex items-center gap-3">
        <span className="rounded-xl bg-white/10 p-2.5 text-emerald-200"><Milk /></span>
        <div>
          <p className="font-display text-lg font-bold sm:text-xl">Sunrise Café</p>
          <p className="text-sm text-emerald-100">{t('50 L of milk per day at ₹60/L', 'रोज़ 50 लीटर दूध, ₹60 प्रति लीटर')}</p>
        </div>
      </div>
      <div role="group" aria-label={t('Delivery days', 'डिलीवरी के दिन')} className="grid grid-cols-3 gap-1 rounded-xl bg-black/20 p-1">
        {[7, 15, 30].map(n => (
          <button key={n} type="button" aria-pressed={days === n} onClick={() => setDays(n)}
            className="min-h-11 rounded-lg text-sm font-semibold hover:bg-white/10 aria-pressed:bg-emerald-200 aria-pressed:text-emerald-950">
            {n} {t('days', 'दिन')}
          </button>
        ))}
      </div>
      <div aria-live="polite" aria-atomic="true" className="mt-4 rounded-2xl bg-white p-4 text-slate-900 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold sm:text-base">
          {days} {t('challans', 'चालान')} <ArrowRight size={17} className="text-slate-400" />
          <span className="flex items-center gap-1.5 text-emerald-700"><FileCheck2 size={18} />{t('1 invoice', '1 बिल')}</span>
        </div>
        <div className="my-4 flex flex-wrap justify-between gap-1 border-y border-dashed border-slate-300 py-4 text-sm text-slate-600">
          <span>{t('Milk', 'दूध')} · {litres.toLocaleString('en-IN')} L × ₹60</span>
          <strong className="text-slate-900">₹{amount}</strong>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium">{t('Invoice total', 'कुल बिल')}</span>
          <strong className="font-display text-2xl tracking-tight sm:text-3xl">₹{amount}</strong>
        </div>
      </div>
    </div>
  );
}
