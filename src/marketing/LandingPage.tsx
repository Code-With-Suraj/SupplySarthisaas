import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  IndianRupee,
  Menu,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button, Card } from '@/components/ui/primitives';
import { INITIAL_PLANS } from '@/services/seedData';
import { formatINR } from '@/utils/formatters';

export function LandingPage() {
  const [yearly, setYearly] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/">
            <BrandLogo size={32} />
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#475569]">
            <a href="#features" className="hover:text-[#15803D]">Features</a>
            <a href="#how-it-works" className="hover:text-[#15803D]">How It Works</a>
            <a href="#industries" className="hover:text-[#15803D]">Industries</a>
            <a href="#pricing" className="hover:text-[#15803D]">Pricing</a>
            <Link to="/resources" className="hover:text-[#15803D]">Resources</Link>
            <a href="#faq" className="hover:text-[#15803D]">FAQ</a>
          </nav>
          <div className="hidden md:flex items-center gap-3">
            <Link to="/login">
              <Button variant="outline">Sign In</Button>
            </Link>
            <Link to="/onboarding">
              <Button>Start 14-Day Free Trial</Button>
            </Link>
          </div>
          <button onClick={() => setMobileMenu(!mobileMenu)} className="md:hidden p-2">
            {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
        {mobileMenu && (
          <div className="md:hidden bg-white border-t border-[#E2E8F0] px-4 py-4 space-y-3">
            <a href="#features" onClick={() => setMobileMenu(false)} className="block text-sm font-medium">Features</a>
            <a href="#pricing" onClick={() => setMobileMenu(false)} className="block text-sm font-medium">Pricing</a>
            <div className="flex gap-2 pt-2">
              <Link to="/login" className="flex-1"><Button variant="outline" className="w-full">Sign In</Button></Link>
              <Link to="/onboarding" className="flex-1"><Button className="w-full">Start Free Trial</Button></Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 pt-14 pb-16 lg:pt-20 lg:pb-24">
        <div className="max-w-3xl mx-auto text-center">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-[#15803D] mb-5">
            Built for Indian B2B Wholesalers & Distributors
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#0F172A] leading-tight">
            Manage Orders, Deliveries and Payments in One Powerful Platform.
          </h1>
          <p className="mt-5 text-base sm:text-lg text-[#64748B] leading-relaxed">
            Simplify your B2B distribution business with customer ordering, dynamic pricing, delivery tracking,
            automated billing and outstanding management.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/onboarding">
              <Button size="lg" className="px-6">
                Start 14-Day Free Trial
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <a href="#features">
              <Button variant="outline" size="lg">Explore Features</Button>
            </a>
          </div>
          <p className="mt-3 text-xs text-[#64748B]">Smart Orders. Better Distribution. Faster Collections.</p>
        </div>

        {/* Live App Preview Card */}
        <div className="mt-12 bg-white border border-[#E2E8F0] rounded-2xl shadow-lg p-4 sm:p-6 max-w-5xl mx-auto">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
            {[
              { label: "Today's Orders", val: '48', sub: '₹1,42,800 value' },
              { label: 'Demand Consolidated', val: '1,240 KG', sub: '14 active sites' },
              { label: 'Monthly Invoiced', val: '₹12,50,000', sub: 'GST compliant' },
              { label: 'Collections Today', val: '₹1,85,000', sub: 'UPI & NEFT' },
            ].map((k) => (
              <div key={k.label} className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-[11px] font-medium text-[#64748B]">{k.label}</p>
                <p className="text-lg font-bold text-[#0F172A] mt-1 tabular-nums">{k.val}</p>
                <p className="text-[11px] text-[#15803D] mt-0.5">{k.sub}</p>
              </div>
            ))}
          </div>
          <div className="grid md:grid-cols-3 gap-4 text-left">
            <div className="p-4 rounded-xl border border-[#E2E8F0]">
              <p className="text-xs font-semibold text-[#15803D]">3-LEVEL PRICING</p>
              <p className="text-sm font-semibold mt-1">Site-Specific & Customer Rates</p>
              <p className="text-xs text-[#64748B] mt-1">Noida Sector 62 gets ₹25/KG while Gurugram Cyber City gets ₹27/KG automatically.</p>
            </div>
            <div className="p-4 rounded-xl border border-[#E2E8F0]">
              <p className="text-xs font-semibold text-[#15803D]">MONTHLY CONSOLIDATED BILLING</p>
              <p className="text-sm font-semibold mt-1">31 Challans → 1 GST Invoice</p>
              <p className="text-xs text-[#64748B] mt-1">Combine unbilled deliveries per site or customer without duplicate billing.</p>
            </div>
            <div className="p-4 rounded-xl border border-[#E2E8F0]">
              <p className="text-xs font-semibold text-[#15803D]">RECEIVABLES & TALLY XML</p>
              <p className="text-sm font-semibold mt-1">Live Ledger & Ageing Buckets</p>
              <p className="text-xs text-[#64748B] mt-1">Track credit limits, payment FIFO allocations, and export Tally vouchers.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-white border-y border-[#E2E8F0] py-16">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold">Everything Indian Distributors Need</h2>
            <p className="text-sm text-[#64748B] mt-2">Replace WhatsApp order chaos and manual Excel reconciliation with one unified B2B platform.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { icon: ClipboardList, title: 'Mobile-First B2B Ordering', desc: 'Customers connect to multiple suppliers, switch sites, and place 50-item daily orders in seconds.' },
              { icon: IndianRupee, title: 'Dynamic 3-Level Pricing', desc: 'Site Price > Customer Price > Default Price with effective dates and Excel-like bulk editing.' },
              { icon: BarChart3, title: 'Demand & Procurement Planning', desc: 'Consolidate all customer orders into a single procurement sheet before morning dispatch.' },
              { icon: Truck, title: 'Partial Deliveries & Challans', desc: 'Record actual delivered quantities, adjust daily market rates, and print A4 Delivery Challans.' },
              { icon: FileSpreadsheet, title: 'GST Invoicing & Tally XML', desc: 'Daily or monthly consolidated CGST/SGST/IGST invoices, A4 PDFs, and Tally XML voucher export.' },
              { icon: CreditCard, title: 'Credit Limits & Ageing Ledger', desc: 'Real-time credit reservation, FIFO payment settlement, complaint credit notes, and ageing alerts.' },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <Card key={f.title} className="p-5">
                  <div className="w-10 h-10 rounded-lg bg-emerald-50 text-[#15803D] flex items-center justify-center mb-3">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold">{f.title}</h3>
                  <p className="text-xs text-[#64748B] mt-1.5 leading-relaxed">{f.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 py-16">
        <h2 className="text-2xl font-bold text-center mb-10">How SupplySarthi Works</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            ['1. Onboard in 2 Mins', 'Register your business, GSTIN, prefixes, and activate your 14-day free trial.'],
            ['2. Invite Customers', 'Add customers, delivery sites, credit limits, and share secure QR/WhatsApp invites.'],
            ['3. Consolidate & Deliver', 'Receive portal orders, plan procurement, record partial deliveries, and issue challans.'],
            ['4. Bill & Collect Faster', 'Generate daily/monthly GST invoices, track ledger ageing, and export to Tally.'],
          ].map(([title, desc]) => (
            <div key={title} className="bg-white border border-[#E2E8F0] rounded-xl p-5">
              <p className="text-sm font-bold text-[#15803D]">{title}</p>
              <p className="text-xs text-[#64748B] mt-2 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Industries */}
      <section id="industries" className="bg-white border-y border-[#E2E8F0] py-14">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h2 className="text-2xl font-bold mb-6">Built for Every B2B Distribution Vertical</h2>
          <div className="flex flex-wrap justify-center gap-2.5">
            {[
              'Vegetable & Fruit Suppliers',
              'Grocery Wholesalers',
              'Dairy Distributors',
              'HORECA Suppliers',
              'FMCG Distributors',
              'Corporate Catering',
              'Cloud Kitchens',
              'Packaging Suppliers',
            ].map((ind) => (
              <span key={ind} className="px-3.5 py-1.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-medium text-[#0F172A]">
                {ind}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="max-w-7xl mx-auto px-4 py-16">
        <div className="text-center mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold">Simple, Transparent SaaS Pricing</h2>
          <p className="text-sm text-[#64748B] mt-2">Start with a 14-day free trial. Upgrade anytime.</p>
          <div className="inline-flex items-center gap-2 mt-4 bg-white border border-[#E2E8F0] p-1 rounded-lg">
            <button
              onClick={() => setYearly(false)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${!yearly ? 'bg-[#15803D] text-white' : 'text-[#64748B]'}`}
            >
              Monthly
            </button>
            <button
              onClick={() => setYearly(true)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${yearly ? 'bg-[#15803D] text-white' : 'text-[#64748B]'}`}
            >
              Yearly (2 Months Free)
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {INITIAL_PLANS.filter((p) => p.code !== 'trial').map((plan) => (
            <Card key={plan.id} className={`p-6 flex flex-col ${plan.code === 'growth' ? 'border-2 border-[#15803D] shadow-md' : ''}`}>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold">{plan.name}</h3>
                {plan.code === 'growth' && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-[#15803D]">Popular</span>
                )}
              </div>
              <p className="text-xs text-[#64748B] mt-1">{plan.description}</p>
              <div className="my-5">
                <span className="text-3xl font-bold tabular-nums">
                  {formatINR(yearly ? plan.yearly_price : plan.monthly_price)}
                </span>
                <span className="text-xs text-[#64748B]">/{yearly ? 'year' : 'month'}</span>
              </div>
              <ul className="space-y-2 text-xs text-[#334155] flex-1 mb-6">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#15803D]" /> Up to {plan.max_customers} Customers</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#15803D]" /> {plan.max_monthly_orders.toLocaleString('en-IN')} Monthly Orders</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#15803D]" /> {plan.max_staff_seats} Staff Seats</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#15803D]" /> GST Invoicing, Ledger & Tally XML</li>
              </ul>
              <Link to="/onboarding">
                <Button variant={plan.code === 'growth' ? 'primary' : 'outline'} className="w-full">
                  Start 14-Day Free Trial
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-white border-t border-[#E2E8F0] py-14">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-2xl font-bold text-center mb-8">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {[
              ['Can one customer buy from multiple suppliers?', 'Yes. A buyer logs in once and can switch between connected suppliers seamlessly without losing their supplier-specific cart or pricing.'],
              ['How does site-specific pricing work?', 'SupplySarthi evaluates Site Price first, then Customer Price, and finally Default Product Price — always enforced on the backend.'],
              ['Can we generate one monthly invoice for 31 daily deliveries?', 'Yes. Select the customer, site, and month to consolidate all unbilled deliveries into a single GST Tax Invoice while preserving rate differences.'],
              ['What happens if our subscription expires?', 'Your accounting and historical data is never deleted. You can renew anytime to restore full ordering and billing operations.'],
            ].map(([q, a]) => (
              <div key={q} className="p-4 rounded-xl border border-[#E2E8F0]">
                <p className="text-sm font-semibold">{q}</p>
                <p className="text-xs text-[#64748B] mt-1.5">{a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#052E16] text-emerald-100 py-10">
        <div className="max-w-7xl mx-auto px-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <BrandLogo size={28} dark />
            <p className="text-xs text-emerald-200/70 mt-2">
              <ShieldCheck className="w-3.5 h-3.5 inline mr-1" />
              © {new Date().getFullYear()} Suraj Automation. All rights reserved.
            </p>
          </div>
          <div className="flex flex-wrap gap-5 text-xs">
            <Link to="/resources" className="hover:text-white">Resources</Link>
            <Link to="/legal/privacy" className="hover:text-white">Privacy Policy</Link>
            <Link to="/legal/terms" className="hover:text-white">Terms & Conditions</Link>
            <Link to="/legal/refund" className="hover:text-white">Refund Policy</Link>
            <Link to="/login" className="hover:text-white">Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
