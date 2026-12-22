import { Link } from 'react-router-dom';
import { Database, FileDown, KeyRound, Lock, ShieldCheck, Trash2 } from 'lucide-react';

const TRUST_CARDS = [
  {
    icon: ShieldCheck,
    title: 'Your Business Data Stays Yours',
    desc: 'Your customers, rates, orders, challans, invoices, and ledgers belong to your business and are separated per supplier account.',
  },
  {
    icon: Database,
    title: 'Separate Workspace Per Supplier',
    desc: 'Database row-level security (RLS) isolates every supplier tenant’s records so one supplier cannot view another supplier’s customers or bills.',
  },
  {
    icon: KeyRound,
    title: 'Role-Based Staff Access',
    desc: 'Assign roles such as Owner, Admin, Sales Manager, Accountant, Order Operator, or Delivery Staff so people see only what their job needs.',
  },
  {
    icon: Lock,
    title: 'Customer-Controlled Order Permissions',
    desc: 'Portal-linked customers decide per supplier whether the supplier is allowed to place orders on their behalf. Suppliers cannot override this toggle.',
  },
  {
    icon: FileDown,
    title: 'Practical Data Exports',
    desc: 'Download PDFs for invoices, challans, and statements, Excel exports from key ledgers/reports, and Tally XML vouchers on eligible plans.',
  },
  {
    icon: Trash2,
    title: 'Expiry, Retention & Deletion Clarity',
    desc: 'Access rules on expiry, privacy handling, and account/data deletion requests are documented publicly in our policy pages.',
  },
];

export function DataTrustSection() {
  return (
    <section
      id="data-security"
      className="bg-[#F8FAFC] py-16 sm:py-20 border-b border-[#E2E8F0]"
    >
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#047857]">
            Trust &amp; Transparency
          </p>
          <h2 className="mt-2 font-display text-[clamp(1.75rem,3vw,2.35rem)] font-bold tracking-[-0.025em] leading-[1.15] text-[#0F172A]">
            Your Business Data Deserves Your Trust.
          </h2>
          <p className="mt-3 text-base text-[#475569] leading-relaxed">
            Plain-language overview of how access, tenant separation, exports, and account policies
            work on SupplySarthi.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {TRUST_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.title}
                className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 space-y-2.5"
              >
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#ECFDF5] border border-[#BBF7D0] text-[#047857]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">{card.title}</h3>
                <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">{card.desc}</p>
              </article>
            );
          })}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-[#047857]">
          <Link to="/privacy-policy" className="hover:underline">Privacy Policy</Link>
          <Link to="/terms-and-conditions" className="hover:underline">Terms &amp; Conditions</Link>
          <Link to="/refund-policy" className="hover:underline">Refund &amp; Cancellation Policy</Link>
          <Link to="/service-delivery" className="hover:underline">Service Delivery Policy</Link>
          <Link to="/data-deletion" className="hover:underline">Data Deletion</Link>
          <Link to="/security" className="hover:underline">Security Overview</Link>
          <Link to="/support" className="hover:underline">Contact Support</Link>
        </div>
      </div>
    </section>
  );
}

