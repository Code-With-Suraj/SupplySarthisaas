import { useState, type FormEvent } from 'react';
import { CheckCircle2, MessageCircle } from 'lucide-react';
import { PublicPageLayout } from '@/components/public/PublicPageLayout';
import { PageHero } from '@/components/public/PageHero';
import { PageSEO } from '@/components/public/PageSEO';
import { getDemoRequestUrl } from '@/utils/contactLinks';
import { getTodayIST, isValidIndianMobile } from '@/marketing/utils/demoCalculations';

const TIME_SLOTS = [
  '10:00 AM - 11:00 AM IST',
  '11:00 AM - 12:00 PM IST',
  '02:00 PM - 03:00 PM IST',
  '04:00 PM - 05:00 PM IST',
];

const DEMO_HIGHLIGHTS = [
  'Customer ordering portal',
  'Customer-wise and site-wise pricing',
  'Procurement demand planning',
  'Delivery challans and rate updates',
  'Monthly consolidated GST billing',
  'Outstanding tracking and ledgers',
  '25 built-in business reports & Tally XML export',
];

export function BookDemoPage() {
  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [mobile, setMobile] = useState('');
  const [industry, setIndustry] = useState('Vegetable & Fruit Suppliers');
  const [preferredDate, setPreferredDate] = useState(() => getTodayIST());
  const [preferredTime, setPreferredTime] = useState(TIME_SLOTS[1]);
  const [interestedPlan, setInterestedPlan] = useState('Growth');
  const [requirements, setRequirements] = useState('');
  const [error, setError] = useState('');
  const [prepared, setPrepared] = useState(false);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!businessName.trim()) {
      setError('Please enter your business name.');
      return;
    }
    if (!isValidIndianMobile(mobile)) {
      setError('Please enter a valid 10-digit Indian WhatsApp mobile number.');
      return;
    }
    if (!preferredDate || preferredDate < getTodayIST()) {
      setError('Please select today or a future date (IST).');
      return;
    }
    if (!TIME_SLOTS.includes(preferredTime)) {
      setError('Please select a valid preferred time slot.');
      return;
    }
    setError('');
    setPrepared(true);
  }

  const whatsappUrl = getDemoRequestUrl({
    name,
    businessName,
    industry,
    mobile,
    preferredDate,
    preferredTime,
    interestedPlan,
    requirements,
  });

  return (
    <PublicPageLayout>
      <PageSEO
        title="Book a Free Demo"
        description="Request a personalised SupplySarthi product demonstration covering customer ordering, site-wise pricing, procurement, delivery challans, monthly GST billing, and outstanding tracking."
        path="/book-demo"
      />

      <PageHero
        eyebrow="Product Demonstration"
        title="See SupplySarthi in Action"
        description="Explore how SupplySarthi manages customer orders, site-wise pricing, procurement planning, delivery challans, monthly GST invoices, and receivables in one connected workspace."
        breadcrumbs={[{ label: 'Book a Demo' }]}
      />

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: What you'll explore */}
          <div className="lg:col-span-5 space-y-5">
            <h2 className="text-xl font-bold text-[#0F172A]">What You Will Explore</h2>
            <ul className="space-y-3">
              {DEMO_HIGHLIGHTS.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-[#334155]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D] mt-0.5" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs text-[#475569] leading-relaxed">
              Submitting this form prepares a WhatsApp message to our official number. Your demo
              slot is only confirmed after the SupplySarthi team replies with availability.
            </div>
          </div>

          {/* Right: Form / Prepared View */}
          <div className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-sm">
            {prepared ? (
              <div className="space-y-5 text-center py-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D]">
                  <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[#0F172A]">Your Demo Request Is Ready</h2>
                  <p className="mt-2 text-sm text-[#475569]">
                    Click below to open WhatsApp and send your request. Our team will confirm an
                    available demo slot.
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-left text-xs space-y-1.5 text-[#334155]">
                  <p><strong>Name:</strong> {name}</p>
                  <p><strong>Business Name:</strong> {businessName}</p>
                  <p><strong>WhatsApp Number:</strong> {mobile}</p>
                  <p><strong>Industry:</strong> {industry}</p>
                  <p><strong>Preferred Slot:</strong> {preferredDate} &middot; {preferredTime}</p>
                  <p><strong>Interested Plan:</strong> {interestedPlan}</p>
                  {requirements.trim() && <p><strong>Requirements:</strong> {requirements}</p>}
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] transition-colors"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    Continue to WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => setPrepared(false)}
                    className="rounded-lg border border-[#CBD5E1] px-5 py-2.5 text-sm font-semibold text-[#334155] hover:bg-[#F8FAFC]"
                  >
                    Edit Details
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <h2 className="text-lg font-bold text-[#0F172A]">Request a Product Demo</h2>
                {error && (
                  <p
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#DC2626]"
                  >
                    {error}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="bd-name" className="block text-xs font-semibold text-[#334155] mb-1">
                      Full Name *
                    </label>
                    <input
                      id="bd-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Rajesh Gupta"
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="bd-mobile" className="block text-xs font-semibold text-[#334155] mb-1">
                      WhatsApp Number *
                    </label>
                    <input
                      id="bd-mobile"
                      type="tel"
                      required
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="10-digit Indian mobile"
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="bd-business" className="block text-xs font-semibold text-[#334155] mb-1">
                    Business Name *
                  </label>
                  <input
                    id="bd-business"
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Fresh Supply Traders"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="bd-industry" className="block text-xs font-semibold text-[#334155] mb-1">
                      Industry
                    </label>
                    <select
                      id="bd-industry"
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                    >
                      <option>Vegetable &amp; Fruit Suppliers</option>
                      <option>Grocery &amp; FMCG</option>
                      <option>Dairy Suppliers</option>
                      <option>Hotels &amp; Restaurants</option>
                      <option>Corporate Catering Suppliers</option>
                      <option>Institutional Suppliers</option>
                      <option>Other B2B Distribution</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="bd-plan" className="block text-xs font-semibold text-[#334155] mb-1">
                      Interested Plan
                    </label>
                    <select
                      id="bd-plan"
                      value={interestedPlan}
                      onChange={(e) => setInterestedPlan(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                    >
                      <option>14-Day Free Trial</option>
                      <option>Starter</option>
                      <option>Growth</option>
                      <option>Business</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="bd-date" className="block text-xs font-semibold text-[#334155] mb-1">
                      Preferred Date (IST) *
                    </label>
                    <input
                      id="bd-date"
                      type="date"
                      min={getTodayIST()}
                      required
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="bd-time" className="block text-xs font-semibold text-[#334155] mb-1">
                      Preferred Time (IST) *
                    </label>
                    <select
                      id="bd-time"
                      value={preferredTime}
                      onChange={(e) => setPreferredTime(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="bd-req" className="block text-xs font-semibold text-[#334155] mb-1">
                    Business Requirements (Optional)
                  </label>
                  <textarea
                    id="bd-req"
                    rows={3}
                    value={requirements}
                    onChange={(e) => setRequirements(e.target.value)}
                    placeholder="Approximate customer count, monthly orders, or questions..."
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#15803D] px-5 py-3 text-sm font-semibold text-white hover:bg-[#14532D] transition-colors"
                >
                  Prepare Demo Request for WhatsApp
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </PublicPageLayout>
  );
}

