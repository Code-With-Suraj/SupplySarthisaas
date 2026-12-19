import { Link } from 'react-router-dom';
import { Mail, MessageCircle } from 'lucide-react';
import { CONTACT_INFO } from '../data/marketingContent';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

interface MarketingFooterProps {
  onOpenDemo: (planName?: string) => void;
}

export function MarketingFooter({ onOpenDemo }: MarketingFooterProps) {
  function scrollTo(id: string) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  const waUrl = `https://wa.me/${CONTACT_INFO.whatsappNumber}?text=${encodeURIComponent(
    'Hello SupplySarthi Team, I would like to understand how SupplySarthi can help my supply business.'
  )}`;

  return (
    <footer id="footer" className="border-t border-emerald-950 bg-[#042310] text-emerald-100/80">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-8 pb-10 border-b border-emerald-900/70">
          {/* Column 1: Brand */}
          <div className="col-span-2 sm:col-span-3 lg:col-span-1 space-y-3">
            <Link
              to="/"
              className="inline-flex items-center rounded-lg bg-white px-3 py-1.5 shadow-sm"
              aria-label="SupplySarthi home"
            >
              <img
                src="/supplysarthi-logo.png"
                alt="SupplySarthi"
                className="h-7 w-auto object-contain"
              />
            </Link>
            <p className="text-xs leading-relaxed text-emerald-100/70">
              B2B supply, customer ordering, delivery, GST billing and receivables platform built
              for Indian suppliers and distributors.
            </p>
          </div>

          {/* Column 2: Product */}
          <div className="space-y-2.5 text-xs">
            <p className="font-semibold uppercase tracking-wider text-white">Product</p>
            <ul className="space-y-2">
              <li><button type="button" onClick={() => scrollTo('features')} className="hover:text-white">Features</button></li>
              <li><button type="button" onClick={() => scrollTo('features')} className="hover:text-white">Customer Ordering</button></li>
              <li><button type="button" onClick={() => scrollTo('features')} className="hover:text-white">Delivery Management</button></li>
              <li><button type="button" onClick={() => scrollTo('monthly-billing-showcase')} className="hover:text-white">GST Billing</button></li>
              <li><button type="button" onClick={() => scrollTo('features')} className="hover:text-white">Outstanding Tracking</button></li>
              <li><button type="button" onClick={() => scrollTo('sandbox')} className="hover:text-white">Interactive Demo</button></li>
              <li><button type="button" onClick={() => scrollTo('pricing')} className="hover:text-white">Pricing</button></li>
            </ul>
          </div>

          {/* Column 3: Solutions */}
          <div className="space-y-2.5 text-xs">
            <p className="font-semibold uppercase tracking-wider text-white">Solutions</p>
            <ul className="space-y-2">
              <li><button type="button" onClick={() => scrollTo('industries')} className="hover:text-white">Vegetable Suppliers</button></li>
              <li><button type="button" onClick={() => scrollTo('industries')} className="hover:text-white">Grocery Suppliers</button></li>
              <li><button type="button" onClick={() => scrollTo('industries')} className="hover:text-white">Dairy Suppliers</button></li>
              <li><button type="button" onClick={() => scrollTo('industries')} className="hover:text-white">Hotel Suppliers</button></li>
              <li><button type="button" onClick={() => scrollTo('industries')} className="hover:text-white">Corporate Catering</button></li>
            </ul>
          </div>

          {/* Column 4: Resources */}
          <div className="space-y-2.5 text-xs">
            <p className="font-semibold uppercase tracking-wider text-white">Resources</p>
            <ul className="space-y-2">
              <li>
                <Link to="/resources" onClick={() => trackMarketingEvent('resource_click', { location: 'footer' })} className="hover:text-white">
                  Guides &amp; Playbooks
                </Link>
              </li>
              <li><button type="button" onClick={() => scrollTo('faqs')} className="hover:text-white">FAQs</button></li>
              <li>
                <Link to="/login" onClick={() => trackMarketingEvent('login_click', { location: 'footer' })} className="hover:text-white">
                  Sign In
                </Link>
              </li>
              <li>
                <button type="button" onClick={() => onOpenDemo()} className="hover:text-white">
                  Request Demo
                </button>
              </li>
              <li>
                <a href={waUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                  Contact Support
                </a>
              </li>
            </ul>
          </div>

          {/* Column 5: Legal & Contact */}
          <div className="col-span-2 sm:col-span-1 space-y-2.5 text-xs">
            <p className="font-semibold uppercase tracking-wider text-white">Legal &amp; Contact</p>
            <ul className="space-y-2">
              <li><Link to="/legal/privacy" className="hover:text-white">Privacy Policy</Link></li>
              <li><Link to="/legal/terms" className="hover:text-white">Terms &amp; Conditions</Link></li>
              <li><Link to="/legal/refund" className="hover:text-white">Refund Policy</Link></li>
              <li className="pt-1">
                <a
                  href={`mailto:${CONTACT_INFO.email}`}
                  className="inline-flex items-center gap-1.5 text-emerald-100/90 hover:text-white break-all"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0 text-[#86EFAC]" aria-hidden="true" />
                  {CONTACT_INFO.email}
                </a>
              </li>
              <li>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-emerald-100/90 hover:text-white"
                >
                  <MessageCircle className="h-3.5 w-3.5 shrink-0 text-[#86EFAC]" aria-hidden="true" />
                  {CONTACT_INFO.phoneDisplay}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-200/60">
          <p>&copy; {new Date().getFullYear()} {CONTACT_INFO.vendor} &middot; {CONTACT_INFO.product} {CONTACT_INFO.version}</p>
          <p>{CONTACT_INFO.hours}</p>
        </div>
      </div>
    </footer>
  );
}

