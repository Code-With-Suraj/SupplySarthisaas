import { FileCode2, FileSpreadsheet, Layers, Receipt, ShieldCheck, ShoppingBag } from 'lucide-react';
import { useMarketingLang } from '../context/LanguageContext';

const ITEMS = [
  { label: 'GST Billing', labelHi: 'GST बिलिंग', icon: Receipt },
  { label: 'Digital Challans', labelHi: 'डिजिटल चालान', icon: FileSpreadsheet },
  { label: 'Customer Portal', labelHi: 'कस्टमर पोर्टल', icon: ShoppingBag },
  { label: 'Multi-Site Pricing', labelHi: 'मल्टी-साइट प्राइसिंग', note: 'Growth+', icon: Layers },
  { label: 'Digital Delivery Proof', labelHi: 'डिजिटल डिलीवरी प्रूफ', icon: ShieldCheck },
  { label: 'Tally XML Export', labelHi: 'Tally XML एक्सपोर्ट', note: 'Growth+', icon: FileCode2 },
];

export function CredibilityStrip() {
  const { lang } = useMarketingLang();

  return (
    <section
      aria-label="Core platform capabilities"
      className="border-b border-[#E2E8F0] bg-[#F8FAFC] py-5"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.label}
                className="flex items-center justify-center gap-2 rounded-xl border border-[#E2E8F0]/80 bg-white px-3 py-2.5 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              >
                <Icon className="h-4 w-4 text-[#059669] shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold text-[#334155] leading-tight">
                  {lang === 'hi' ? item.labelHi : item.label}
                  {item.note && (
                    <span className="ml-1 text-[10px] font-medium text-[#64748B]">
                      ({item.note})
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
