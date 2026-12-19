import { Link, useParams } from 'react-router-dom';
import { BrandLogo } from '@/components/ui/BrandLogo';

export function LegalPage() {
  const { doc } = useParams<{ doc: string }>();
  const titles: Record<string, string> = {
    privacy: 'Privacy Policy (Draft — Review Before Production Publication)',
    terms: 'Terms and Conditions (Draft — Review Before Production Publication)',
    refund: 'Refund & Cancellation Policy (Draft — Review Before Production Publication)',
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10 px-4">
      <div className="max-w-3xl mx-auto bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8">
        <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0] mb-6">
          <BrandLogo size={28} />
          <Link to="/" className="text-xs font-medium text-[#15803D] hover:underline">← Back to Home</Link>
        </div>
        <h1 className="text-xl font-bold text-[#0F172A] mb-4">{titles[doc ?? 'privacy'] ?? titles.privacy}</h1>
        <div className="space-y-3 text-sm text-[#475569] leading-relaxed">
          <p className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
            Note: This is a standard SaaS legal policy draft for Suraj Automation / SupplySarthi. Business-specific legal entity registration, GSTIN, grievance officer contact, and jurisdiction details must be reviewed by legal counsel prior to public commercial launch.
          </p>
          <p>
            SupplySarthi (operated by Suraj Automation) processes business, order, delivery, and invoicing records strictly on behalf of authorized supplier tenants and their invited buyer organizations.
          </p>
          <p>
            Tenant accounting records are isolated using multi-tenant database security controls. Customer data is never sold or shared across competing suppliers.
          </p>
          <p>
            For subscription billing, authorized payment gateway integrations (such as Razorpay) are used in accordance with applicable Indian RBI and tax guidelines.
          </p>
        </div>
      </div>
    </div>
  );
}
