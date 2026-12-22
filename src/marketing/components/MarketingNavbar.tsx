import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';
import { useActiveSection } from '../hooks/useActiveSection';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

interface MarketingNavbarProps {
  onOpenDemo: (planName?: string) => void;
}

const NAV_ITEMS = [
  { id: 'features', label: 'Features' },
  { id: 'industries', label: 'Industries' },
  { id: 'how-it-works', label: 'How It Works' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'faqs', label: 'FAQ' },
];

export function MarketingNavbar({ onOpenDemo }: MarketingNavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const activeId = useActiveSection(['features', 'industries', 'how-it-works', 'pricing', 'faqs']);

  function handleScroll(id: string) {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          id="nav-logo"
          className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] rounded-lg"
          aria-label="SupplySarthi home"
        >
          <img
            src="/supplysarthi-logo.png"
            alt="SupplySarthi"
            className="h-9 sm:h-10 w-auto object-contain"
          />
        </Link>

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6">
          {NAV_ITEMS.map((item) => {
            const active = activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                id={`nav-link-${item.id}`}
                onClick={() => handleScroll(item.id)}
                className={`text-sm font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] rounded-md px-1 py-0.5 ${
                  active ? 'text-[#047857] font-semibold' : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          <Link
            to="/login"
            onClick={() => trackMarketingEvent('login_click', { location: 'navbar' })}
            className="rounded-lg px-3 py-2 text-sm font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]"
          >
            Login
          </Link>
          <button
            type="button"
            id="nav-demo-cta"
            onClick={() => {
              trackMarketingEvent('navigation_demo_click');
              onOpenDemo();
            }}
            className="rounded-lg border border-[#047857] bg-white px-3.5 py-2 text-sm font-semibold text-[#047857] hover:bg-[#ECFDF5] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]"
          >
            Book Free Demo
          </button>
          <Link
            to="/onboarding"
            id="nav-trial-cta"
            onClick={() => trackMarketingEvent('hero_trial_click', { location: 'navbar' })}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white hover:bg-[#065F46] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2"
          >
            Start Free Trial
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <button
          type="button"
          id="mobile-menu-toggle"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-menu"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="md:hidden rounded-lg p-2 text-[#0F172A] hover:bg-[#F8FAFC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D]"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div
          id="mobile-menu"
          className="md:hidden border-t border-[#E2E8F0] bg-white px-4 py-4 space-y-2 shadow-lg"
        >
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleScroll(item.id)}
              className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#0F172A] hover:bg-[#F0FDF4] hover:text-[#15803D]"
            >
              {item.label}
            </button>
          ))}
          <Link
            to="/resources"
            onClick={() => {
              setMobileOpen(false);
              trackMarketingEvent('resource_click', { location: 'mobile_menu' });
            }}
            className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#0F172A] hover:bg-[#F0FDF4] hover:text-[#15803D]"
          >
            Resources
          </Link>
          <div className="pt-3 border-t border-[#E2E8F0] flex flex-col gap-2">
            <Link
              to="/login"
              onClick={() => {
                setMobileOpen(false);
                trackMarketingEvent('login_click', { location: 'mobile_menu' });
              }}
              className="w-full rounded-lg border border-[#E2E8F0] py-2.5 text-center text-sm font-medium text-[#0F172A]"
            >
              Sign In
            </Link>
            <button
              type="button"
              id="mobile-nav-demo-btn"
              onClick={() => {
                setMobileOpen(false);
                trackMarketingEvent('navigation_demo_click', { location: 'mobile_menu' });
                onOpenDemo();
              }}
              className="w-full rounded-lg bg-[#15803D] py-2.5 text-center text-sm font-semibold text-white"
            >
              Book Free Demo
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

