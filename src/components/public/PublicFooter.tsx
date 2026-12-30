import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Instagram, Mail, MessageCircle, Phone } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { getCopyrightText } from '@/utils/brandUtils';
import { getBusinessEnquiryUrl, getCallUrl, getSubjectEmailUrl } from '@/utils/contactLinks';
import { cn } from '@/utils/cn';

interface FooterGroup {
  title: string;
  links: Array<{ label: string; to: string }>;
}

const FOOTER_GROUPS: FooterGroup[] = [
  {
    title: 'Product',
    links: [
      { label: 'All Features', to: '/features' },
      { label: 'B2B Order Management', to: '/features/b2b-order-management' },
      { label: 'Delivery Challan Software', to: '/features/delivery-challan-software' },
      { label: 'Monthly Consolidated Billing', to: '/features/monthly-consolidated-billing' },
      { label: 'Customer Ordering Portal', to: '/features/customer-ordering-portal' },
      { label: 'Customer Document Portal', to: '/features/customer-document-portal' },
      { label: 'Customer-Wise Pricing', to: '/features/customer-wise-pricing' },
      { label: 'Site-Wise Pricing', to: '/features/site-wise-pricing' },
      { label: 'Order Consolidation', to: '/features/order-consolidation' },
      { label: 'Outstanding Tracking', to: '/features/outstanding-payment-tracking' },
      { label: 'Tally XML Export', to: '/features/tally-xml-export' },
      { label: 'Pricing', to: '/pricing' },
      { label: 'Book a Demo', to: '/book-demo' },
    ],
  },
  {
    title: 'Solutions',
    links: [
      { label: 'All Industries', to: '/solutions' },
      { label: 'Vegetable & Fruit Suppliers', to: '/solutions/vegetable-suppliers' },
      { label: 'Grocery Wholesalers', to: '/solutions/grocery-wholesalers' },
      { label: 'Dairy Suppliers', to: '/solutions/dairy-suppliers' },
      { label: 'FMCG Distributors', to: '/solutions/fmcg-distributors' },
      { label: 'Hotel & Restaurant Suppliers', to: '/solutions/hotel-restaurant-suppliers' },
      { label: 'Corporate Catering Suppliers', to: '/solutions/corporate-catering-suppliers' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'Free Tools & Templates', to: '/tools' },
      { label: 'Delivery Challan Generator', to: '/tools/delivery-challan-generator' },
      { label: 'Compare SupplySarthi', to: '/compare' },
      { label: 'Resources & Guides', to: '/resources' },
      { label: 'About Us', to: '/about' },
      { label: 'Contact Us', to: '/contact' },
      { label: 'Help Centre', to: '/help-center' },
      { label: 'Support', to: '/support' },
      { label: 'FAQs', to: '/faq' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy Policy', to: '/privacy-policy' },
      { label: 'Terms and Conditions', to: '/terms-and-conditions' },
      { label: 'Refund and Cancellation Policy', to: '/refund-policy' },
      { label: 'Service Delivery Policy', to: '/service-delivery' },
      { label: 'Cookie Policy', to: '/cookie-policy' },
      { label: 'Security', to: '/security' },
      { label: 'Acceptable Use', to: '/acceptable-use' },
      { label: 'Disclaimer', to: '/disclaimer' },
      { label: 'Data Deletion', to: '/data-deletion' },
      { label: 'Account Deletion', to: '/account-deletion' },
      { label: 'Grievance', to: '/grievance' },
    ],
  },
];

export function PublicFooter() {
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const waUrl = getBusinessEnquiryUrl();
  const emailUrl = getSubjectEmailUrl('general');
  const phoneUrl = getCallUrl();

  return (
    <footer id="footer" className="border-t border-emerald-950 bg-[#052E16] text-emerald-100/85">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-6 gap-8 pb-10 border-b border-emerald-900/70">
          {/* Column 1: Brand */}
          <div className="lg:col-span-2 space-y-3.5">
            <Link
              to="/"
              className="inline-flex items-center rounded-lg bg-white px-3 py-1.5 shadow-sm"
              aria-label={`${BRAND.productName} home`}
            >
              <img
                src={BRAND.logoPath}
                alt={BRAND.productName}
                className="h-7 w-auto object-contain"
              />
            </Link>
            <p className="text-xs leading-relaxed text-emerald-100/75 max-w-sm">
              B2B supply, distribution, customer ordering, procurement, delivery, GST billing and
              receivables management software for Indian suppliers and distributors.
            </p>
            <p className="text-xs font-semibold text-white">{BRAND.brandAttribution}</p>

            {/* Official Contact Area */}
            <div className="pt-2 space-y-2 text-xs">
              <p className="font-semibold text-white">{BRAND.contact.phoneDisplay}</p>
              <p className="break-all text-emerald-100/90">{BRAND.contact.email}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href={phoneUrl}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-700 bg-emerald-950/60 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-900 transition-colors"
                >
                  <Phone className="h-3.5 w-3.5 text-[#86EFAC]" aria-hidden="true" />
                  <span>Call</span>
                </a>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#14532D] transition-colors"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
                <a
                  href={emailUrl}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-700 bg-emerald-950/60 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-900 transition-colors"
                >
                  <Mail className="h-3.5 w-3.5 text-[#86EFAC]" aria-hidden="true" />
                  <span>Email</span>
                </a>
                <a
                  href={BRAND.links.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Follow ${BRAND.productName} on Instagram (${BRAND.social.instagramHandle})`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-700 bg-emerald-950/60 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-900 transition-colors"
                >
                  <Instagram className="h-3.5 w-3.5 text-[#86EFAC]" aria-hidden="true" />
                  <span>Instagram</span>
                </a>
              </div>
            </div>
          </div>

          {/* Columns 2-5: Navigation Groups (collapsible on mobile, open grid on desktop) */}
          <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-6">
            {FOOTER_GROUPS.map((group) => {
              const isOpen = openGroup === group.title;
              return (
                <div
                  key={group.title}
                  className="border-b border-emerald-900/60 sm:border-b-0 pb-2 sm:pb-0"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenGroup(isOpen ? null : group.title)}
                    className="flex w-full items-center justify-between py-2 sm:py-0 sm:mb-3 text-left text-xs font-semibold uppercase tracking-wider text-white sm:pointer-events-none"
                  >
                    <span>{group.title}</span>
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 text-emerald-300 transition-transform sm:hidden',
                        isOpen && 'rotate-180'
                      )}
                      aria-hidden="true"
                    />
                  </button>
                  <ul
                    className={cn(
                      'space-y-2 text-xs pb-2 sm:pb-0',
                      isOpen ? 'block' : 'hidden sm:block'
                    )}
                  >
                    {group.links.map((link) => (
                      <li key={link.to}>
                        <Link
                          to={link.to}
                          className="text-emerald-100/75 hover:text-white transition-colors"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-emerald-200/70">
          <p>{getCopyrightText()}</p>
          <p>{BRAND.productName} {BRAND.productVersion} &middot; Made for {BRAND.market}</p>
        </div>
      </div>
    </footer>
  );
}

