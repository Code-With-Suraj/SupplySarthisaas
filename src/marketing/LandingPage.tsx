import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  BarChart3,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Cloud,
  FileSpreadsheet,
  Gift,
  IndianRupee,
  Lock,
  Mail,
  Menu,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import { INITIAL_PLANS } from '@/services/seedData';
import { formatINR } from '@/utils/formatters';
import { DemoBookingModal } from './DemoBookingModal';
import { InteractiveSandbox } from './InteractiveSandbox';
import {
  CORE_FEATURES,
  ERP_COMPARISON_ROWS,
  INDUSTRY_CHIPS,
  INDUSTRY_TABS,
  LANDING_FAQS,
  SUPPORT_EMAIL,
  SUPPORT_PHONE_DISPLAY,
  USP_CARDS,
  WHATSAPP_NUMBER,
  type FeatureItem,
} from './landingData';

const FEATURE_ICON_MAP: Record<FeatureItem['id'], typeof Cloud> = {
  cloud: Cloud,
  pricing: IndianRupee,
  ordering: Building2,
  procurement: Truck,
  billing: FileSpreadsheet,
  ledger: Wallet,
};

const FEATURE_ACCENT_STYLES: Record<FeatureItem['accent'], { bg: string; text: string; border: string }> = {
  indigo: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-100' },
  emerald: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-100' },
  blue: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-100' },
  amber: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-100' },
  purple: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-100' },
  rose: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-100' },
};

export function LandingPage() {
  const [yearly, setYearly] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [activeIndustryId, setActiveIndustryId] = useState(INDUSTRY_TABS[0].id);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [demoPlan, setDemoPlan] = useState<string | undefined>(undefined);

  // Smart Plan Recommender state
  const [calcCustomers, setCalcCustomers] = useState(40);
  const [calcOrders, setCalcOrders] = useState(450);

  const paidPlans = useMemo(
    () => INITIAL_PLANS.filter((p) => p.code !== 'trial'),
    []
  );

  const recommendedPlan = useMemo(() => {
    const match = paidPlans.find(
      (p) => calcCustomers <= p.max_customers && calcOrders <= p.max_monthly_orders
    );
    return match ?? paidPlans[paidPlans.length - 1];
  }, [calcCustomers, calcOrders, paidPlans]);

  const estimatedHoursSaved = Math.min(85, Math.max(8, Math.round(calcOrders * 0.06 + calcCustomers * 0.15)));

  const activeIndustry = INDUSTRY_TABS.find((t) => t.id === activeIndustryId) ?? INDUSTRY_TABS[0];

  function openDemo(planName?: string) {
    setDemoPlan(planName);
    setDemoModalOpen(true);
  }

  function scrollToSection(id: string) {
    setMobileMenu(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    'Hi! I want to learn more about SupplySarthi 2.0 B2B Distribution & GST Billing Software.'
  )}`;

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans">
      {/* Sticky Glassmorphic Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" id="nav-logo" className="flex items-center space-x-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-100">
              <div className="h-4 w-4 rotate-45 rounded-sm border-2 border-white" />
            </div>
            <div>
              <span className="font-display text-xl font-extrabold tracking-tight text-slate-950">
                Supply<span className="text-indigo-600">Sarthi</span>
              </span>
              <span className="block text-[9px] font-semibold uppercase tracking-widest text-slate-400">
                Smart Supply Engine
              </span>
            </div>
          </Link>

          <nav aria-label="Primary navigation" className="hidden lg:flex items-center space-x-7">
            <button type="button" onClick={() => scrollToSection('features')} className="text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors">
              Features
            </button>
            <button type="button" onClick={() => scrollToSection('sandbox')} className="text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors">
              Interactive Demo
            </button>
            <button type="button" onClick={() => scrollToSection('pricing')} className="text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors">
              Pricing
            </button>
            <button type="button" onClick={() => scrollToSection('comparison')} className="text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors">
              ERP vs Us
            </button>
            <Link to="/resources" className="text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors">
              Resources
            </Link>
            <button type="button" onClick={() => scrollToSection('faqs')} className="text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors">
              FAQs
            </button>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <Link
              to="/login"
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition-colors"
            >
              Sign In
            </Link>
            <a
              id="nav-whatsapp-cta"
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp
            </a>
            <Link
              to="/onboarding"
              id="nav-demo-cta"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-200 hover:bg-indigo-700 transition-colors"
            >
              Start Free Trial
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <button
            type="button"
            id="mobile-menu-toggle"
            onClick={() => setMobileMenu(!mobileMenu)}
            className="md:hidden rounded-lg p-2 text-slate-700 hover:bg-slate-100"
            aria-label={mobileMenu ? 'Close main menu' : 'Open main menu'}
          >
            {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenu && (
          <div id="mobile-menu" className="md:hidden border-t border-slate-100 bg-white px-4 py-4 space-y-3 shadow-lg">
            <button type="button" onClick={() => scrollToSection('features')} className="block w-full text-left text-sm font-semibold text-slate-700 py-1">Features</button>
            <button type="button" onClick={() => scrollToSection('sandbox')} className="block w-full text-left text-sm font-semibold text-slate-700 py-1">Interactive Demo</button>
            <button type="button" onClick={() => scrollToSection('pricing')} className="block w-full text-left text-sm font-semibold text-slate-700 py-1">Pricing</button>
            <button type="button" onClick={() => scrollToSection('comparison')} className="block w-full text-left text-sm font-semibold text-slate-700 py-1">ERP vs Us</button>
            <Link to="/resources" onClick={() => setMobileMenu(false)} className="block text-sm font-semibold text-slate-700 py-1">Resources</Link>
            <button type="button" onClick={() => scrollToSection('faqs')} className="block w-full text-left text-sm font-semibold text-slate-700 py-1">FAQs</button>
            <div className="flex gap-2 pt-2">
              <Link to="/login" className="flex-1 rounded-xl border border-slate-200 py-2.5 text-center text-xs font-semibold text-slate-700">Sign In</Link>
              <Link to="/onboarding" className="flex-1 rounded-xl bg-indigo-600 py-2.5 text-center text-xs font-semibold text-white">Start Free Trial</Link>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* Hero Section (Same 12-column asymmetric split + grid background + glowing blobs) */}
        <section
          id="hero"
          className="relative overflow-hidden bg-gradient-to-b from-slate-50/50 via-white to-slate-50/20 py-14 md:py-22 lg:py-24"
        >
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,#f1f5f9_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-70" />
          <div className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-indigo-100/40 blur-3xl" />
          <div className="pointer-events-none absolute top-1/2 right-0 -z-10 h-[300px] w-[300px] rounded-full bg-emerald-100/20 blur-3xl" />

          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
              {/* Left 7 columns */}
              <div id="hero-content-block" className="lg:col-span-7 space-y-6 text-left">
                <div id="hero-badges-grid" className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-800">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-600 animate-pulse" />
                    14-Day Free Trial • Plans from ₹499/mo
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    Multi-Tenant B2B SaaS • GST &amp; Tally Ready
                  </span>
                </div>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight text-slate-950 leading-[1.1]">
                  Stop Managing Orders on WhatsApp &amp; Excel. Run B2B Supply on{' '}
                  <span className="text-indigo-600">SupplySarthi</span>
                </h1>

                <p className="max-w-2xl text-base sm:text-lg text-slate-600 leading-relaxed">
                  India&apos;s multi-tenant B2B distribution platform for wholesalers, vegetable &amp; HORECA suppliers.
                  Automate <strong>3-level site pricing</strong>, multi-supplier customer ordering, morning demand planning,
                  partial delivery challans, <strong>31→1 monthly consolidated GST invoices</strong>, and FIFO ageing ledgers.
                </p>

                <div id="hero-cta-group" className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    to="/onboarding"
                    id="hero-book-demo-btn"
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all"
                  >
                    Start 14-Day Free Trial
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => openDemo()}
                    id="hero-whatsapp-btn"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-800 shadow-sm hover:border-indigo-300 hover:text-indigo-700 transition-all"
                  >
                    Book Free Live Demo
                  </button>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors"
                  >
                    <MessageCircle className="h-4 w-4" />
                    WhatsApp
                  </a>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
                  <button
                    type="button"
                    id="hero-try-sandbox-shortcut"
                    onClick={() => scrollToSection('sandbox')}
                    className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-800"
                  >
                    Or, Try Live Interactive Demo
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <span className="hidden sm:inline text-slate-300">•</span>
                  <span>No Credit Card Required • Live Setup Support • Built by Suraj Automation</span>
                </div>

                <div className="pt-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                    Specially Built For:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {INDUSTRY_CHIPS.map((chip) => (
                      <span
                        key={chip}
                        className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right 5 columns — Floating Dashboard Preview Card */}
              <div id="hero-visual-preview" className="lg:col-span-5">
                <div className="rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-200/70 overflow-hidden">
                  <div className="flex items-center justify-between border-b border-slate-100 bg-slate-900 px-4 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    </div>
                    <span className="font-mono text-[10px] text-slate-300">app.supplysarthi.in/dashboard</span>
                    <span className="text-[10px] font-semibold text-emerald-400">Live</span>
                  </div>

                  <div className="p-4 space-y-4">
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                        <p className="text-[10px] font-medium text-slate-500">Daily Sales</p>
                        <p className="mt-0.5 font-mono text-sm font-bold text-slate-950 tabular-nums">₹1,42,800</p>
                        <p className="mt-0.5 text-[10px] font-semibold text-emerald-600">+12.4% today</p>
                      </div>
                      <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                        <p className="text-[10px] font-medium text-slate-500">Pending</p>
                        <p className="mt-0.5 font-mono text-sm font-bold text-slate-950 tabular-nums">18 Orders</p>
                        <p className="mt-0.5 text-[10px] font-medium text-amber-600">1,240 KG load</p>
                      </div>
                      <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                        <p className="text-[10px] font-medium text-slate-500">Receivables</p>
                        <p className="mt-0.5 font-mono text-sm font-bold text-slate-950 tabular-nums">₹4,23,500</p>
                        <p className="mt-0.5 text-[10px] font-medium text-indigo-600">FIFO active</p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-3 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-slate-900">Live Order Pipeline</p>
                        <button
                          type="button"
                          onClick={() => scrollToSection('sandbox')}
                          className="text-[11px] font-semibold text-indigo-600 hover:underline"
                        >
                          Open Sandbox →
                        </button>
                      </div>
                      {[
                        {
                          name: 'ABC Corporate Catering',
                          meta: 'ORD-1205 • Noida Sector 62',
                          badge: 'Pending',
                          cls: 'bg-amber-50 text-amber-700',
                        },
                        {
                          name: 'ABC Corporate Catering',
                          meta: 'ORD-1204 • Gurugram Cyber City',
                          badge: 'Dispatched',
                          cls: 'bg-blue-50 text-blue-700',
                        },
                        {
                          name: 'Grand Spice Hotels',
                          meta: 'ORD-1203 • Connaught Place',
                          badge: 'Delivered',
                          cls: 'bg-emerald-50 text-emerald-700',
                        },
                      ].map((row) => (
                        <div
                          key={row.meta}
                          className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2"
                        >
                          <div>
                            <p className="text-xs font-semibold text-slate-900">{row.name}</p>
                            <p className="text-[10px] font-mono text-slate-500">{row.meta}</p>
                          </div>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${row.cls}`}>
                            {row.badge}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-xl border border-indigo-100 bg-indigo-50 px-3.5 py-2.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-indigo-900">
                        31 Daily Challans ready for <strong>1 Monthly GST Bill</strong>
                      </span>
                      <BarChart3 className="h-4 w-4 text-indigo-600 shrink-0" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Features Grid */}
        <section id="features" className="py-16 md:py-24 bg-white border-t border-slate-100">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-12">
              <span className="inline-flex rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
                Platform Capabilities
              </span>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950">
                Everything Your B2B Supply Business Needs
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-slate-600">
                Replace scattered WhatsApp orders and error-prone spreadsheets with one unified, GST-compliant cloud platform.
              </p>
            </div>

            <div id="core-features-layout-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {CORE_FEATURES.map((feat) => {
                const Icon = FEATURE_ICON_MAP[feat.id];
                const style = FEATURE_ACCENT_STYLES[feat.accent];
                return (
                  <article
                    key={feat.id}
                    id={`feature-card-${feat.id}`}
                    className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${style.bg} ${style.border} ${style.text}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${style.bg} ${style.text}`}>
                        {feat.badge}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-950">{feat.title}</h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{feat.description}</p>
                    <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-3.5">
                      {feat.highlights.map((h) => (
                        <li key={h} className="flex items-center gap-2 text-xs font-medium text-slate-700">
                          <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                          {h}
                        </li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Why Us / USP Section + Included Ledger/Tally Banner + Security Banner */}
        <section id="why-us" className="py-16 md:py-20 bg-slate-50 border-t border-slate-200">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="text-center max-w-2xl mx-auto">
              <span className="inline-flex rounded-full border border-indigo-200 bg-white px-3.5 py-1 text-xs font-semibold text-indigo-700">
                Our Unique Selling Points
              </span>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950">
                Kyun SupplySarthi Hai Sabse Alag?
              </h2>
            </div>

            <div id="usp-cards-grid" className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {USP_CARDS.map((card) => (
                <div key={card.tag} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                    {card.tag}
                  </span>
                  <h3 className="mt-3 font-display text-lg font-bold text-slate-950">{card.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{card.description}</p>
                </div>
              ))}
            </div>

            {/* Special Included Bonus Banner (matching reference banner style) */}
            <div
              id="tally-included-bonus-banner"
              className="rounded-2xl border border-indigo-800 bg-gradient-to-r from-indigo-950 via-indigo-900 to-slate-900 p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
            >
              <div className="space-y-2 max-w-2xl">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 px-3 py-1 text-xs font-semibold text-emerald-300">
                  <Gift className="h-3.5 w-3.5" />
                  Included in Every Plan — ₹0 Extra Cost
                </span>
                <h3 className="font-display text-2xl font-extrabold">
                  Built-In FIFO Ledger, Ageing Reports &amp; Tally XML Sync
                </h3>
                <p className="text-sm text-indigo-100/90 leading-relaxed">
                  No separate accounting plugin fees. Every SupplySarthi 2.0 subscription includes real-time running ledgers,
                  0–30 / 31–60 / 60+ ageing buckets, credit note workflows, and one-click Tally Prime / ERP 9 XML voucher exports.
                </p>
              </div>
              <button
                type="button"
                onClick={() => scrollToSection('sandbox')}
                className="shrink-0 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-950 shadow-sm hover:bg-indigo-50 transition-colors"
              >
                Try Tally XML Demo →
              </button>
            </div>

            {/* Security Trust Banner */}
            <div
              id="usp-trust-banner"
              className="rounded-2xl border border-slate-200 bg-white px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
            >
              <div className="flex items-start sm:items-center gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-950">Business Security &amp; Multi-Tenant Isolation</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Every tenant&apos;s data is isolated with PostgreSQL Row-Level Security (RLS). Pricing, GST math, credit limits, and ledger entries are enforced strictly on the backend.
                  </p>
                </div>
              </div>
              <Link to="/legal/privacy" className="shrink-0 text-xs font-semibold text-indigo-600 hover:underline">
                View Privacy &amp; Data Policy →
              </Link>
            </div>
          </div>
        </section>

        {/* 8-Tab Live Interactive Product Simulator */}
        <InteractiveSandbox />

        {/* Industries Showcase */}
        <section id="industries" className="py-16 md:py-24 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="inline-flex rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
                Tailored Automation
              </span>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950">
                Built for Growing Indian B2B Distributors
              </h2>
            </div>

            <div id="industries-tabs-grid" className="flex flex-wrap justify-center gap-2 mb-8">
              {INDUSTRY_TABS.map((tab) => {
                const active = tab.id === activeIndustryId;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveIndustryId(tab.id)}
                    className={`rounded-xl border px-4 py-2 text-xs sm:text-sm font-semibold transition-all ${
                      active
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-md shadow-indigo-100'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
                    }`}
                  >
                    <span className="mr-1.5">{tab.emoji}</span>
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div
              id="industry-showcase-panel"
              className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-950">
                  {activeIndustry.emoji} {activeIndustry.headline}
                </h3>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                  {activeIndustry.exampleMetric}
                </span>
              </div>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="rounded-xl border border-red-100 bg-white p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-red-600 mb-3">
                    Typical Pain Points
                  </p>
                  <ul className="space-y-2.5 text-sm text-slate-700">
                    {activeIndustry.painPoints.map((p) => (
                      <li key={p} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 rounded-full bg-red-500 shrink-0" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-white p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-3">
                    The SupplySarthi 2.0 Solution
                  </p>
                  <ul className="space-y-2.5 text-sm text-slate-700">
                    {activeIndustry.solutions.map((s) => (
                      <li key={s} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600 shrink-0" />
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Traditional ERP vs SupplySarthi Comparison */}
        <section id="comparison" className="py-16 md:py-24 bg-slate-50 border-y border-slate-200">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="text-center max-w-3xl mx-auto">
              <span className="inline-flex rounded-full border border-indigo-200 bg-white px-3.5 py-1 text-xs font-semibold text-indigo-700">
                Smarter Choice
              </span>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950">
                Why Choose SupplySarthi Instead of Traditional ERP?
              </h2>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-900 text-white">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Capability</th>
                    <th className="px-5 py-3.5 font-semibold text-slate-300">Traditional ERP / Manual Excel</th>
                    <th className="px-5 py-3.5 font-semibold text-emerald-300">SupplySarthi 2.0 Cloud Platform</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ERP_COMPARISON_ROWS.map((row) => (
                    <tr key={row.label} className="hover:bg-slate-50/80">
                      <td className="px-5 py-3.5 font-semibold text-slate-900">{row.label}</td>
                      <td className="px-5 py-3.5 text-slate-500">{row.traditional}</td>
                      <td className="px-5 py-3.5 font-semibold text-indigo-700">
                        <span className="inline-flex items-center gap-1.5">
                          <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                          {row.supplysarthi}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Pricing Section (Real Project Plans from INITIAL_PLANS) */}
        <section id="pricing" className="py-16 md:py-24 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-10">
              <span className="inline-flex rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
                Simple Pricing
              </span>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950">
                Simple Pricing. Zero Surprises.
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-slate-600">
                Start with a full-access <strong>14-day free trial</strong>. No setup fees. Cancel or upgrade anytime with zero data loss.
              </p>

              <div className="mt-6 inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => setYearly(false)}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                    !yearly ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Monthly Billing
                </button>
                <button
                  type="button"
                  onClick={() => setYearly(true)}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                    yearly ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Yearly Billing (2 Months Free)
                </button>
              </div>
            </div>

            {/* 3 Project Pricing Cards */}
            <div id="pricing-plans-cards" className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
              {paidPlans.map((plan) => {
                const isPopular = plan.code === 'growth';
                const annualSavings = plan.monthly_price * 12 - plan.yearly_price;
                return (
                  <div
                    key={plan.id}
                    id={`pricing-card-${plan.code}`}
                    className={`relative flex flex-col rounded-2xl p-7 transition-all ${
                      isPopular
                        ? 'border-2 border-indigo-600 bg-white shadow-xl shadow-indigo-100/70 md:-translate-y-2'
                        : 'border border-slate-200 bg-white shadow-sm hover:border-indigo-200'
                    }`}
                  >
                    {isPopular && (
                      <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-indigo-600 px-3.5 py-1 text-[11px] font-bold text-white shadow-sm">
                        Most Popular
                      </span>
                    )}

                    <div>
                      <h3 className="font-display text-xl font-extrabold text-slate-950">{plan.name}</h3>
                      <p className="mt-1 text-xs text-slate-500">{plan.description}</p>
                    </div>

                    <div className="my-6">
                      <div className="flex items-baseline gap-1">
                        <span className="font-display text-4xl font-extrabold text-slate-950 tabular-nums">
                          {formatINR(yearly ? plan.yearly_price : plan.monthly_price)}
                        </span>
                        <span className="text-xs font-medium text-slate-500">
                          /{yearly ? 'year' : 'month'}
                        </span>
                      </div>
                      {yearly ? (
                        <p className="mt-1.5 inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          Save {formatINR(annualSavings)} every year (~{formatINR(Math.round(plan.yearly_price / 12))}/mo)
                        </p>
                      ) : (
                        <p className="mt-1.5 text-[11px] font-medium text-slate-500">
                          Or {formatINR(plan.yearly_price)}/yr billed annually
                        </p>
                      )}
                    </div>

                    <ul className="flex-1 space-y-2.5 text-xs text-slate-700 mb-7 border-t border-slate-100 pt-5">
                      <li className="flex items-center gap-2 font-semibold text-slate-900">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        Up to {plan.max_customers} Customers
                      </li>
                      <li className="flex items-center gap-2 font-semibold text-slate-900">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        {plan.max_monthly_orders.toLocaleString('en-IN')} Monthly Orders
                      </li>
                      <li className="flex items-center gap-2 font-semibold text-slate-900">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        {plan.max_staff_seats} Staff {plan.max_staff_seats === 1 ? 'Seat' : 'Seats'}
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0" />
                        3-Level Site &amp; Customer Pricing
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0" />
                        Multi-Supplier Buyer Ordering Portal
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0" />
                        Monthly Consolidated GST Invoices
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0" />
                        FIFO Ledger Ageing &amp; Tally XML
                      </li>
                    </ul>

                    <Link
                      to="/onboarding"
                      className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
                        isPopular
                          ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md shadow-indigo-200'
                          : 'border border-slate-200 bg-slate-50 text-slate-900 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-700'
                      }`}
                    >
                      Start 14-Day Free Trial
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                );
              })}
            </div>

            {/* Enterprise Custom Banner */}
            <div className="mt-8 max-w-6xl mx-auto rounded-2xl border border-slate-200 bg-slate-950 px-6 py-5 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-bold">Need More Than 500 Customers or Custom Setup?</h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Talk to Suraj Automation for high-volume enterprise distribution, custom onboarding, or data migration.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openDemo('Custom Enterprise')}
                className="shrink-0 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-indigo-50 transition-colors"
              >
                Request Custom Quote
              </button>
            </div>

            {/* Smart Plan Recommender / ROI Calculator */}
            <div
              id="roi-pricing-calculator"
              className="mt-12 max-w-5xl mx-auto rounded-2xl border border-indigo-100 bg-indigo-50/50 p-6 sm:p-8"
            >
              <div className="text-center max-w-2xl mx-auto mb-8">
                <h3 className="font-display text-2xl font-extrabold text-slate-950">Smart Plan Recommender</h3>
                <p className="mt-1 text-sm text-slate-600">
                  Drag the sliders below to match your monthly business volume and estimate admin hours saved.
                </p>
              </div>
              <div className="grid md:grid-cols-12 gap-8 items-center">
                <div className="md:col-span-7 space-y-6">
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-800 mb-2">
                      <span>Active Customer Accounts:</span>
                      <span className="font-mono text-indigo-700">{calcCustomers} Customers</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={500}
                      step={5}
                      value={calcCustomers}
                      onChange={(e) => setCalcCustomers(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                      aria-label="Active Customer Accounts"
                    />
                    <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                      <span>5</span>
                      <span>25 (Starter)</span>
                      <span>100 (Growth)</span>
                      <span>500 (Business)</span>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-800 mb-2">
                      <span>Orders Processed per Month:</span>
                      <span className="font-mono text-indigo-700">{calcOrders.toLocaleString('en-IN')} Orders</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={5000}
                      step={50}
                      value={calcOrders}
                      onChange={(e) => setCalcOrders(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                      aria-label="Orders Processed per Month"
                    />
                    <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                      <span>50</span>
                      <span>300 (Starter)</span>
                      <span>1,500 (Growth)</span>
                      <span>5,000 (Business)</span>
                    </div>
                  </div>
                </div>
                <div className="md:col-span-5 rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm space-y-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">Calculated Recommendation</p>
                  <div className="flex items-baseline justify-between">
                    <span className="font-display text-2xl font-extrabold text-slate-950">{recommendedPlan.name}</span>
                    <span className="font-mono text-lg font-bold text-indigo-700">
                      {formatINR(yearly ? recommendedPlan.yearly_price : recommendedPlan.monthly_price)}
                      <span className="text-xs font-normal text-slate-500">/{yearly ? 'yr' : 'mo'}</span>
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg bg-slate-50 p-3">
                      <span className="text-slate-500 block">Staff Seats</span>
                      <strong className="font-mono text-slate-900">{recommendedPlan.max_staff_seats}</strong>
                    </div>
                    <div className="rounded-lg bg-emerald-50 p-3">
                      <span className="text-emerald-700 block">Est. Admin Saved</span>
                      <strong className="font-mono text-emerald-800">~{estimatedHoursSaved} hrs/mo</strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    id="recommender-cta-btn"
                    onClick={() => openDemo(recommendedPlan.name)}
                    className="w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
                  >
                    Setup {recommendedPlan.name} Plan
                  </button>
                </div>
              </div>
            </div>

            {/* Trust / Guarantee Strip */}
            <div className="mt-10 max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                {
                  title: '14-Day Free Trial',
                  desc: 'Explore ordering, 3-level pricing, GST billing, and Tally XML before paying anything.',
                },
                {
                  title: 'Zero Hidden Setup Fees',
                  desc: 'Transparent monthly or yearly pricing with 2 months free on annual billing.',
                },
                {
                  title: 'Your Data Is Never Deleted',
                  desc: 'Invoices, challans, and customer ledgers stay safely preserved even if a plan expires.',
                },
              ].map((g) => (
                <div key={g.title} className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                  <p className="text-sm font-bold text-slate-900">{g.title}</p>
                  <p className="mt-1 text-xs text-slate-600">{g.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive FAQ Accordion (Synced 1:1 with JSON-LD FAQPage) */}
        <section id="faqs" className="py-16 md:py-24 bg-slate-50 border-t border-slate-200">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10">
              <span className="inline-flex rounded-full border border-indigo-200 bg-white px-3.5 py-1 text-xs font-semibold text-indigo-700">
                Help &amp; Support
              </span>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950">
                Frequently Asked Questions
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Clear answers about multi-supplier portals, 3-level pricing, monthly GST consolidation, and Tally XML export.
              </p>
            </div>

            <div id="faq-accordion-list" className="space-y-3">
              {LANDING_FAQS.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={faq.question}
                    className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-slate-900 hover:text-indigo-700"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180 text-indigo-600' : ''}`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-slate-100 px-5 py-4 text-sm text-slate-600 leading-relaxed">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div
              id="faq-wa-support-prompt"
              className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
            >
              <div>
                <p className="text-sm font-bold text-emerald-950">Still have questions about Tally XML or pricing?</p>
                <p className="text-xs text-emerald-800/80 mt-0.5">
                  Chat directly with our team on WhatsApp in Hindi or English.
                </p>
              </div>
              <a
                id="faq-whatsapp-support-link"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                Talk to Support
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Rich Dark Footer with CTA Banner */}
      <footer id="footer" className="bg-slate-950 text-slate-300">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 pb-10">
          <div
            id="footer-cta-banner"
            className="mb-14 rounded-2xl border border-indigo-500/30 bg-gradient-to-r from-indigo-600 to-indigo-800 p-8 sm:p-10 text-center text-white shadow-2xl"
          >
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
              Ready to Digitize Your B2B Supply Business?
            </h2>
            <p className="mt-2 text-sm text-indigo-100 max-w-xl mx-auto">
              Launch your supplier portal, invite customers, automate 3-level site pricing, and generate monthly GST bills in minutes.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/onboarding"
                id="footer-demo-trigger"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-indigo-900 hover:bg-indigo-50 transition-colors"
              >
                Start 14-Day Free Trial
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                id="footer-whatsapp-trigger"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                Chat on WhatsApp
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-slate-800">
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center space-x-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
                  <div className="h-3.5 w-3.5 rotate-45 rounded-sm border-2 border-white" />
                </div>
                <span className="font-display text-lg font-extrabold text-white">
                  Supply<span className="text-indigo-400">Sarthi</span>
                </span>
              </div>
              <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
                Multi-Tenant B2B Supply Chain, Distribution, Customer Ordering, Monthly GST Billing, and Receivables SaaS Platform for India — built by Suraj Automation.
              </p>
              <p className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                PostgreSQL RLS Secured Multi-Tenant Cloud
              </p>
            </div>

            <div className="md:col-span-3 space-y-2.5 text-xs">
              <p className="font-bold uppercase tracking-wider text-white">Platform</p>
              <ul className="space-y-2">
                <li><button type="button" onClick={() => scrollToSection('features')} className="hover:text-white">Core Features</button></li>
                <li><button type="button" onClick={() => scrollToSection('sandbox')} className="hover:text-white">Interactive Demo Sandbox</button></li>
                <li><button type="button" onClick={() => scrollToSection('industries')} className="hover:text-white">Industries We Support</button></li>
                <li><button type="button" onClick={() => scrollToSection('pricing')} className="hover:text-white">Pricing Plans</button></li>
                <li><Link to="/resources" className="hover:text-white">Guides &amp; Resources</Link></li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-2.5 text-xs">
              <p className="font-bold uppercase tracking-wider text-white">Get In Touch</p>
              <ul className="space-y-2 text-slate-400">
                <li className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-indigo-400" />
                  <span>{SUPPORT_PHONE_DISPLAY} (Mon – Sat, 9 AM – 6 PM IST)</span>
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-indigo-400" />
                  <a href={`mailto:${SUPPORT_EMAIL}`} className="hover:text-white">{SUPPORT_EMAIL}</a>
                </li>
              </ul>
              <div className="pt-2 flex flex-wrap gap-4 text-xs">
                <Link to="/login" className="hover:text-white">Sign In</Link>
                <Link to="/legal/privacy" className="hover:text-white">Privacy Policy</Link>
                <Link to="/legal/terms" className="hover:text-white">Terms &amp; Conditions</Link>
                <Link to="/legal/refund" className="hover:text-white">Refund Policy</Link>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <p>© {new Date().getFullYear()} Suraj Automation — SupplySarthi 2.0. All rights reserved.</p>
            <p>Smart Orders. Better Distribution. Faster Collections.</p>
          </div>
        </div>
      </footer>

      <DemoBookingModal
        open={demoModalOpen}
        onClose={() => setDemoModalOpen(false)}
        defaultPlan={demoPlan}
      />
    </div>
  );
}
