import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowRight, ChevronDown, Menu, X } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { cn } from '@/utils/cn';

const PRIMARY_LINKS = [
  { to: '/features', label: 'Product' },
  { to: '/solutions', label: 'Solutions' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/pricing', label: 'Pricing' },
];

const RESOURCE_LINKS = [
  { to: '/tools', label: 'Free Tools & Templates' },
  { to: '/compare', label: 'Comparisons' },
  { to: '/resources', label: 'Guides & Playbooks' },
  { to: '/help-center', label: 'Help Centre' },
  { to: '/faq', label: 'FAQs' },
  { to: '/support', label: 'Support' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact Us' },
];

export function PublicHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="inline-flex items-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D]"
          aria-label={`${BRAND.productName} home`}
        >
          <img
            src={BRAND.logoPath}
            alt={BRAND.productName}
            className="h-9 sm:h-10 w-auto object-contain"
          />
        </Link>

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6">
          {PRIMARY_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'text-sm font-medium transition-colors rounded-md px-1 py-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D]',
                  isActive ? 'text-[#15803D] font-semibold' : 'text-[#475569] hover:text-[#0F172A]'
                )
              }
            >
              {item.label}
            </NavLink>
          ))}

          <div
            className="relative"
            onMouseEnter={() => setResourcesOpen(true)}
            onMouseLeave={() => setResourcesOpen(false)}
          >
            <button
              type="button"
              aria-expanded={resourcesOpen}
              onClick={() => setResourcesOpen((prev) => !prev)}
              className="inline-flex items-center gap-1 text-sm font-medium text-[#475569] hover:text-[#0F172A] rounded-md px-1 py-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D]"
            >
              <span>Resources</span>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            {resourcesOpen && (
              <div className="absolute left-0 top-full pt-2 w-52">
                <div className="rounded-xl border border-[#E2E8F0] bg-white p-1.5 shadow-lg">
                  {RESOURCE_LINKS.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setResourcesOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'block rounded-lg px-3 py-2 text-sm transition-colors',
                          isActive
                            ? 'bg-[#F0FDF4] font-semibold text-[#15803D]'
                            : 'text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                        )
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </div>
              </div>
            )}
          </div>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link
            to="/login"
            className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#0F172A] hover:border-[#CBD5E1] hover:bg-[#F8FAFC] transition-colors"
          >
            Sign In
          </Link>
          <Link
            to="/book-demo"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14532D] transition-colors"
          >
            Book Free Demo
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="public-mobile-menu"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="lg:hidden rounded-lg p-2 text-[#0F172A] hover:bg-[#F8FAFC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D]"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div
          id="public-mobile-menu"
          className="lg:hidden border-t border-[#E2E8F0] bg-white px-4 py-4 space-y-1 shadow-lg max-h-[80vh] overflow-y-auto"
        >
          {PRIMARY_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#0F172A] hover:bg-[#F0FDF4] hover:text-[#15803D]"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2 mt-2 border-t border-[#F1F5F9]">
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              Resources &amp; Company
            </p>
            {RESOURCE_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm text-[#334155] hover:bg-[#F0FDF4] hover:text-[#15803D]"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="pt-3 mt-2 border-t border-[#E2E8F0] flex flex-col gap-2">
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="w-full rounded-lg border border-[#E2E8F0] py-2.5 text-center text-sm font-medium text-[#0F172A]"
            >
              Sign In
            </Link>
            <Link
              to="/book-demo"
              onClick={() => setMobileOpen(false)}
              className="w-full rounded-lg bg-[#15803D] py-2.5 text-center text-sm font-semibold text-white"
            >
              Book Free Demo
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

