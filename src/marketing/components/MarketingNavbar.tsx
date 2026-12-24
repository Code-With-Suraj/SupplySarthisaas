import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Building2,
  Calculator,
  ChevronDown,
  ClipboardList,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Globe,
  HelpCircle,
  IndianRupee,
  Layers,
  Menu,
  Milk,
  Package,
  Phone,
  PlayCircle,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
  Utensils,
  Wallet,
  Wheat,
  X,
} from 'lucide-react';
import { useMarketingLang } from '../context/LanguageContext';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

interface MarketingNavbarProps {
  onOpenDemo: (planName?: string) => void;
}

type MegaMenuKey = 'product' | 'solutions' | 'resources' | null;

const PRODUCT_LINKS = [
  { label: 'Order Management', labelHi: 'ऑर्डर मैनेजमेंट', desc: 'Portal & staff orders', to: '/features/b2b-order-management', icon: ClipboardList },
  { label: 'Customer Portal', labelHi: 'कस्टमर पोर्टल', desc: 'Self-service ordering', to: '/features/customer-ordering-portal', icon: ShoppingBag },
  { label: 'Customer-wise Pricing', labelHi: 'ग्राहक-वार रेट', desc: 'Negotiated rate cards', to: '/features/customer-wise-pricing', icon: IndianRupee },
  { label: 'Site-wise Pricing', labelHi: 'साइट-वार प्राइसिंग', desc: 'Growth+ multi-location', to: '/features/site-wise-pricing', icon: Layers, badge: 'Growth+' },
  { label: 'Demand Planning', labelHi: 'डिमांड प्लानिंग', desc: 'Morning consolidation', to: '/features/order-consolidation', icon: BarChart3 },
  { label: 'Procurement & Purchases', labelHi: 'खरीद और प्रोक्योरमेंट', desc: 'PO, GRN & vendors', to: '/features/inventory-management', icon: Package, badge: 'Growth+' },
  { label: 'Delivery Challans', labelHi: 'डिलीवरी चालान', desc: 'Numbered digital DC', to: '/features/delivery-challan-software', icon: Truck },
  { label: 'Digital Proof of Delivery', labelHi: 'डिजिटल POD', desc: 'Sign-off & verification', to: '/features/delivery-challan-software', icon: ShieldCheck },
  { label: 'GST Billing', labelHi: 'GST बिलिंग', desc: 'Tax Invoice & BoS', to: '/features/gst-billing-software', icon: Receipt },
  { label: 'Monthly Consolidated Billing', labelHi: 'मासिक एकमुश्त बिलिंग', desc: '31 challans → 1 bill', to: '/features/monthly-consolidated-billing', icon: FileSpreadsheet },
  { label: 'Customer Ledger & Ageing', labelHi: 'कस्टमर लेजर', desc: 'FIFO & overdue tracking', to: '/features/outstanding-payment-tracking', icon: Wallet },
  { label: 'Tally XML Export', labelHi: 'Tally XML एक्सपोर्ट', desc: 'TallyPrime compatible', to: '/features/tally-xml-export', icon: FileCode2, badge: 'Growth+' },
];

const SOLUTIONS_LINKS = [
  { label: 'Dairy Suppliers', labelHi: 'डेयरी सप्लायर्स', desc: 'Daily milk & paneer runs', to: '/solutions/dairy-suppliers', icon: Milk },
  { label: 'Vegetable Suppliers', labelHi: 'सब्जी सप्लायर्स', desc: 'Mandi demand & daily rates', to: '/solutions/vegetable-suppliers', icon: Wheat },
  { label: 'Fruit Suppliers', labelHi: 'फल सप्लायर्स', desc: 'Crate orders & monthly bills', to: '/solutions/vegetable-suppliers', icon: Wheat },
  { label: 'Grocery Suppliers', labelHi: 'किराना / ग्रोसरी', desc: 'SKU catalogue & credit', to: '/solutions/grocery-wholesalers', icon: Store },
  { label: 'Corporate Catering', labelHi: 'कॉर्पोरेट कैटरिंग', desc: 'Multi-site pricing & bills', to: '/solutions/corporate-catering-suppliers', icon: Building2 },
  { label: 'Hotels & Restaurants', labelHi: 'होटल व रेस्टोरेंट', desc: 'HORECA recurring supply', to: '/solutions/hotel-restaurant-suppliers', icon: Utensils },
  { label: 'FMCG Distributors', labelHi: 'FMCG डिस्ट्रीब्यूटर्स', desc: 'Credit limits & ageing', to: '/solutions/fmcg-distributors', icon: Truck },
  { label: 'All Industries', labelHi: 'सभी इंडस्ट्रीज', desc: 'Bakery, water & more', to: '/solutions', icon: FileText },
];

const RESOURCES_LINKS = [
  { label: 'Interactive Product Demo', labelHi: 'इंटरैक्टिव डेमो', desc: 'Try workflows live', action: 'sandbox' as const, icon: PlayCircle },
  { label: 'ROI Calculator', labelHi: 'ROI कैलकुलेटर', desc: 'Estimate billing savings', action: 'roi' as const, icon: Calculator },
  { label: 'Help Center', labelHi: 'हेल्प सेंटर', desc: 'Setup guides & docs', to: '/help-center', icon: BookOpen },
  { label: 'Blogs & Guides', labelHi: 'ब्लॉग व गाइड्स', desc: 'B2B supply playbooks', to: '/resources', icon: FileText },
  { label: 'Frequently Asked Questions', labelHi: 'अक्सर पूछे जाने वाले सवाल', desc: 'Plans, GST & trial info', to: '/faq', icon: HelpCircle },
  { label: 'Contact Us', labelHi: 'संपर्क करें', desc: 'Phone, WhatsApp & email', to: '/contact', icon: Phone },
];

export function MarketingNavbar({ onOpenDemo }: MarketingNavbarProps) {
  const { lang, toggleLang, t } = useMarketingLang();
  const [scrolled, setScrolled] = useState(false);
  const [openMenu, setOpenMenu] = useState<MegaMenuKey>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<MegaMenuKey>(null);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  function scrollToId(id: string) {
    setOpenMenu(null);
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.location.href = `/#${id}`;
    }
  }

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-40 transition-all duration-200 ${scrolled
          ? 'border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md shadow-[0_1px_12px_rgba(15,23,42,0.06)]'
          : 'border-b border-[#E2E8F0]/70 bg-white/90 backdrop-blur-sm'
        }`}
    >
      <div className="mx-auto flex h-[74px] max-w-[1280px] items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* LEFT: Logo */}
        <Link
          to="/"
          id="nav-logo"
          onClick={() => setOpenMenu(null)}
          className="inline-flex items-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
          aria-label="SupplySarthi home"
        >
          <img
            src="/supplysarthi-logo.png"
            alt="SupplySarthi"
            className="h-9 sm:h-10 w-auto object-contain"
          />
        </Link>

        {/* CENTER: Desktop Mega Menus */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
          <button
            type="button"
            aria-expanded={openMenu === 'product'}
            onClick={() => setOpenMenu(openMenu === 'product' ? null : 'product')}
            className={`inline-flex items-center gap-1 rounded-lg px-3.5 py-2 text-[14px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] ${openMenu === 'product' ? 'bg-[#ECFDF5] text-[#047857]' : 'text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
              }`}
          >
            {t('Product', 'प्रोडक्ट')}
            <ChevronDown className={`h-4 w-4 transition-transform duration-150 ${openMenu === 'product' ? 'rotate-180' : ''}`} />
          </button>

          <button
            type="button"
            aria-expanded={openMenu === 'solutions'}
            onClick={() => setOpenMenu(openMenu === 'solutions' ? null : 'solutions')}
            className={`inline-flex items-center gap-1 rounded-lg px-3.5 py-2 text-[14px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] ${openMenu === 'solutions' ? 'bg-[#ECFDF5] text-[#047857]' : 'text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
              }`}
          >
            {t('Solutions', 'समाधान')}
            <ChevronDown className={`h-4 w-4 transition-transform duration-150 ${openMenu === 'solutions' ? 'rotate-180' : ''}`} />
          </button>

          <button
            type="button"
            aria-expanded={openMenu === 'resources'}
            onClick={() => setOpenMenu(openMenu === 'resources' ? null : 'resources')}
            className={`inline-flex items-center gap-1 rounded-lg px-3.5 py-2 text-[14px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] ${openMenu === 'resources' ? 'bg-[#ECFDF5] text-[#047857]' : 'text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
              }`}
          >
            {t('Resources', 'रिसोर्सेज')}
            <ChevronDown className={`h-4 w-4 transition-transform duration-150 ${openMenu === 'resources' ? 'rotate-180' : ''}`} />
          </button>

          <button
            type="button"
            id="nav-link-how-it-works"
            onClick={() => scrollToId('how-it-works')}
            className="rounded-lg px-3.5 py-2 text-[14px] font-medium text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
          >
            {t('How It Works', 'कैसे काम करता है')}
          </button>

          <button
            type="button"
            id="nav-link-pricing"
            onClick={() => scrollToId('pricing')}
            className="rounded-lg px-3.5 py-2 text-[14px] font-medium text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
          >
            {t('Pricing', 'प्राइसिंग')}
          </button>

          <button
            type="button"
            id="nav-link-testimonials"
            onClick={() => scrollToId('testimonials')}
            className="rounded-lg px-3.5 py-2 text-[14px] font-medium text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
          >
            {t('Reviews', 'रिव्यूज़')}
          </button>
        </nav>

        {/* RIGHT: Language + Login + Start Free Trial */}
        <div className="hidden md:flex items-center gap-2">
          <button
            type="button"
            id="lang-toggle-btn"
            onClick={toggleLang}
            aria-label={lang === 'en' ? 'Switch language to Hindi' : 'Switch language to English'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-[#334155] hover:border-[#059669]/40 hover:text-[#047857] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === 'en' ? 'हिन्दी' : 'EN'}</span>
          </button>

          <Link
            to="/login"
            onClick={() => trackMarketingEvent('login_click', { location: 'navbar' })}
            className="rounded-lg px-3 py-2 text-[14px] font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
          >
            {t('Login', 'लॉगिन')}
          </Link>

          <Link
            to="/onboarding"
            id="nav-trial-cta"
            onClick={() => {
              trackMarketingEvent('hero_trial_click', { location: 'navbar' });
              trackMarketingEvent('trial_signup_click', { location: 'navbar' });
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] bg-[#047857] px-4 py-2 text-[14px] font-semibold text-white shadow-sm hover:bg-[#065F46] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
          >
            {t('Start Free Trial', 'फ्री ट्रायल शुरू करें')}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={toggleLang}
            aria-label={lang === 'en' ? 'Switch language to Hindi' : 'Switch language to English'}
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-xs font-semibold text-[#334155]"
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === 'en' ? 'हिन्दी' : 'EN'}</span>
          </button>
          <button
            type="button"
            id="mobile-menu-toggle"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#0F172A] hover:bg-[#F8FAFC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* DESKTOP MEGA MENUS */}
      {openMenu === 'product' && (
        <div className="hidden lg:block border-t border-[#E2E8F0] bg-white shadow-xl">
          <div className="mx-auto max-w-[1280px] px-8 py-6">
            <div className="grid grid-cols-12 gap-6">
              <div className="col-span-9 grid grid-cols-3 gap-2">
                {PRODUCT_LINKS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.label}
                      to={item.to}
                      onClick={() => {
                        setOpenMenu(null);
                        trackMarketingEvent('feature_explore_click', { feature: item.label, location: 'mega_menu' });
                      }}
                      className="group flex items-start gap-3 rounded-xl p-3 hover:bg-[#ECFDF5]/60 transition-colors"
                    >
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#047857] group-hover:border-[#BBF7D0] group-hover:bg-white">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-semibold text-[#0F172A] group-hover:text-[#047857]">
                            {lang === 'hi' ? item.labelHi : item.label}
                          </p>
                          {item.badge && (
                            <span className="rounded bg-[#ECFDF5] border border-[#BBF7D0] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#047857]">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#64748B]">{item.desc}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
              <div className="col-span-3 rounded-2xl border border-[#BBF7D0] bg-[#ECFDF5] p-5 flex flex-col justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#047857]">
                    {t('Complete Platform', 'संपूर्ण प्लेटफॉर्म')}
                  </p>
                  <h4 className="mt-1.5 font-display text-base font-bold text-[#052E25]">
                    {t('Daily Supply. Monthly Billing. Complete Control.', 'रोज़ की सप्लाई। मासिक बिलिंग। पूरा कंट्रोल।')}
                  </h4>
                  <p className="mt-2 text-xs text-[#475569] leading-relaxed">
                    {t('Explore every connected module before creating your free trial workspace.', 'ट्रायल शुरू करने से पहले सभी मॉड्यूल विस्तार से देखें।')}
                  </p>
                </div>
                <div className="mt-4 space-y-2">
                  <Link
                    to="/features"
                    onClick={() => setOpenMenu(null)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#047857] px-3 py-2 text-xs font-semibold text-white hover:bg-[#065F46]"
                  >
                    {t('View All Features', 'सभी फीचर्स देखें')}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenDemo();
                    }}
                    className="w-full py-1 text-xs font-semibold text-[#047857] hover:underline"
                  >
                    {t('Book Personal Demo', 'पर्सनल डेमो बुक करें')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {openMenu === 'solutions' && (
        <div className="hidden lg:block border-t border-[#E2E8F0] bg-white shadow-xl">
          <div className="mx-auto max-w-[1280px] px-8 py-6">
            <div className="grid grid-cols-4 gap-3">
              {SOLUTIONS_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => {
                      setOpenMenu(null);
                      trackMarketingEvent('industry_page_view', { industry: item.label, location: 'mega_menu' });
                    }}
                    className="group flex items-start gap-3 rounded-xl border border-transparent p-3 hover:border-[#BBF7D0] hover:bg-[#ECFDF5]/60 transition-colors"
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#047857] group-hover:bg-white">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#0F172A] group-hover:text-[#047857]">
                        {lang === 'hi' ? item.labelHi : item.label}
                      </p>
                      <p className="text-xs text-[#64748B]">{item.desc}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {openMenu === 'resources' && (
        <div className="hidden lg:block border-t border-[#E2E8F0] bg-white shadow-xl">
          <div className="mx-auto max-w-[1280px] px-8 py-6">
            <div className="grid grid-cols-3 gap-3 max-w-4xl mx-auto">
              {RESOURCES_LINKS.map((item) => {
                const Icon = item.icon;
                if (item.action === 'sandbox') {
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => scrollToId('sandbox')}
                      className="group flex items-start gap-3 rounded-xl p-3 text-left hover:bg-[#ECFDF5]/60 transition-colors"
                    >
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#047857]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#0F172A] group-hover:text-[#047857]">
                          {lang === 'hi' ? item.labelHi : item.label}
                        </p>
                        <p className="text-xs text-[#64748B]">{item.desc}</p>
                      </div>
                    </button>
                  );
                }
                if (item.action === 'roi') {
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => scrollToId('roi-calculator')}
                      className="group flex items-start gap-3 rounded-xl p-3 text-left hover:bg-[#ECFDF5]/60 transition-colors"
                    >
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#047857]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#0F172A] group-hover:text-[#047857]">
                          {lang === 'hi' ? item.labelHi : item.label}
                        </p>
                        <p className="text-xs text-[#64748B]">{item.desc}</p>
                      </div>
                    </button>
                  );
                }
                return (
                  <Link
                    key={item.label}
                    to={item.to!}
                    onClick={() => {
                      setOpenMenu(null);
                      trackMarketingEvent('resource_click', { label: item.label, location: 'mega_menu' });
                    }}
                    className="group flex items-start gap-3 rounded-xl p-3 hover:bg-[#ECFDF5]/60 transition-colors"
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#047857]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#0F172A] group-hover:text-[#047857]">
                        {lang === 'hi' ? item.labelHi : item.label}
                      </p>
                      <p className="text-xs text-[#64748B]">{item.desc}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MOBILE DRAWER */}
      {mobileOpen && (
        <div
          id="mobile-menu"
          className="md:hidden border-t border-[#E2E8F0] bg-white px-4 py-4 space-y-1 shadow-xl max-h-[80vh] overflow-y-auto"
        >
          {/* Product Accordion */}
          <div>
            <button
              type="button"
              onClick={() => setMobileSection(mobileSection === 'product' ? null : 'product')}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold text-[#0F172A]"
            >
              <span>{t('Product', 'प्रोडक्ट')}</span>
              <ChevronDown className={`h-4 w-4 transition-transform ${mobileSection === 'product' ? 'rotate-180' : ''}`} />
            </button>
            {mobileSection === 'product' && (
              <div className="grid grid-cols-1 gap-1 pl-3 pb-2">
                {PRODUCT_LINKS.slice(0, 8).map((item) => (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2 text-xs font-medium text-[#475569] hover:bg-[#ECFDF5] hover:text-[#047857]"
                  >
                    {lang === 'hi' ? item.labelHi : item.label}
                  </Link>
                ))}
                <Link
                  to="/features"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-xs font-bold text-[#047857]"
                >
                  {t('View All Features →', 'सभी फीचर्स देखें →')}
                </Link>
              </div>
            )}
          </div>

          {/* Solutions Accordion */}
          <div>
            <button
              type="button"
              onClick={() => setMobileSection(mobileSection === 'solutions' ? null : 'solutions')}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold text-[#0F172A]"
            >
              <span>{t('Solutions', 'समाधान')}</span>
              <ChevronDown className={`h-4 w-4 transition-transform ${mobileSection === 'solutions' ? 'rotate-180' : ''}`} />
            </button>
            {mobileSection === 'solutions' && (
              <div className="grid grid-cols-1 gap-1 pl-3 pb-2">
                {SOLUTIONS_LINKS.map((item) => (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2 text-xs font-medium text-[#475569] hover:bg-[#ECFDF5] hover:text-[#047857]"
                  >
                    {lang === 'hi' ? item.labelHi : item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => scrollToId('how-it-works')}
            className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-[#0F172A]"
          >
            {t('How It Works', 'कैसे काम करता है')}
          </button>

          <button
            type="button"
            onClick={() => scrollToId('pricing')}
            className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-[#0F172A]"
          >
            {t('Pricing', 'प्राइसिंग')}
          </button>

          <button
            type="button"
            onClick={() => scrollToId('testimonials')}
            className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-[#0F172A]"
          >
            {t('Reviews', 'रिव्यूज़')}
          </button>

          <Link
            to="/resources"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-[#0F172A]"
          >
            {t('Resources', 'रिसोर्सेज')}
          </Link>

          <Link
            to="/faq"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-[#0F172A]"
          >
            {t('FAQ', 'FAQ')}
          </Link>

          <div className="pt-3 mt-2 border-t border-[#E2E8F0] flex flex-col gap-2">
            <Link
              to="/login"
              onClick={() => {
                setMobileOpen(false);
                trackMarketingEvent('login_click', { location: 'mobile_menu' });
              }}
              className="w-full rounded-[10px] border border-[#E2E8F0] py-2.5 text-center text-sm font-semibold text-[#0F172A]"
            >
              {t('Login', 'लॉगिन')}
            </Link>
            <button
              type="button"
              id="mobile-nav-demo-btn"
              onClick={() => {
                setMobileOpen(false);
                trackMarketingEvent('navigation_demo_click', { location: 'mobile_menu' });
                onOpenDemo();
              }}
              className="w-full rounded-[10px] border border-[#047857] bg-[#ECFDF5] py-2.5 text-center text-sm font-semibold text-[#047857]"
            >
              {t('Book Free Demo', 'फ्री डेमो बुक करें')}
            </button>
            <Link
              to="/onboarding"
              onClick={() => {
                setMobileOpen(false);
                trackMarketingEvent('trial_signup_click', { location: 'mobile_menu' });
              }}
              className="w-full rounded-[10px] bg-[#047857] py-2.5 text-center text-sm font-semibold text-white"
            >
              {t('Start Free Trial', 'फ्री ट्रायल शुरू करें')}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
