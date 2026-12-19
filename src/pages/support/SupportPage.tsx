import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CreditCard,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import { PublicPageLayout } from '@/components/public/PublicPageLayout';
import { PageHero } from '@/components/public/PageHero';
import { PageSEO } from '@/components/public/PageSEO';
import { ContactCard } from '@/components/public/ContactCard';
import {
  CallButton,
  CopyEmailButton,
  EmailButton,
  WhatsAppButton,
} from '@/components/public/ContactButtons';
import { BRAND } from '@/config/brand';
import { getSupportRequestUrl } from '@/utils/contactLinks';

const SUPPORT_MODULES = [
  'Getting Started',
  'Customer Management',
  'Product Management',
  'Order Management',
  'Purchase Management',
  'Delivery Challans',
  'GST Invoicing',
  'Payments',
  'Outstanding',
  'Buyer Portal',
  'Tally Export',
  'Subscription',
  'Login Issues',
  'Technical Issues',
];

export function SupportPage() {
  const [selectedModule, setSelectedModule] = useState(SUPPORT_MODULES[0]);

  return (
    <PublicPageLayout>
      <PageSEO
        title="Help & Support"
        description="Get assistance with SupplySarthi via WhatsApp, phone, email, or product documentation. Contextual support for ordering, delivery challans, GST invoicing, payments, buyer portal, Tally export, and subscriptions."
        path="/support"
      />

      <PageHero
        eyebrow="SupplySarthi Support Centre"
        title="How Can We Help You?"
        description="Connect with the SupplySarthi team through official support channels or browse our documentation for step-by-step guidance."
        breadcrumbs={[{ label: 'Support' }]}
      />

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
        {/* Direct Support Channels */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <ContactCard
            icon={MessageCircle}
            title="WhatsApp Support"
            value={BRAND.contact.phoneDisplay}
            description="Quick module guidance and account questions via official WhatsApp."
            action={
              <WhatsAppButton
                message={`Hello ${BRAND.productName} Support,\n\nI need help with my account.`}
                label="Chat on WhatsApp"
                className="w-full"
              />
            }
          />
          <ContactCard
            icon={EmailIcon}
            title="Email Support"
            value={BRAND.contact.email}
            description="Send detailed technical, billing, or account assistance enquiries."
            action={
              <div className="flex flex-col gap-2">
                <EmailButton subjectKey="technical" label="Email Support" className="w-full" />
                <CopyEmailButton className="w-full justify-center" />
              </div>
            }
          />
          <ContactCard
            icon={Phone}
            title="Phone Support"
            value={BRAND.contact.phoneDisplay}
            description="Reach us directly by phone from your mobile or desktop dialer."
            action={<CallButton label="Call Support" className="w-full" />}
          />
          <ContactCard
            icon={BookOpen}
            title="Product Documentation"
            description="Step-by-step guides for every module in the Help Centre."
            action={
              <Link
                to="/help-center"
                className="inline-flex w-full items-center justify-center rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
              >
                Open Help Centre
              </Link>
            }
          />
          <ContactCard
            icon={CreditCard}
            title="Subscription Assistance"
            description="Questions about plan limits, trials, renewals, or upgrades."
            action={
              <EmailButton
                subjectKey="subscription"
                label="Subscription Enquiry"
                variant="outlineGreen"
                className="w-full"
              />
            }
          />
          <ContactCard
            icon={ShieldCheck}
            title="Privacy & Data Requests"
            description="Submit privacy, data deletion, or account closure requests."
            action={
              <Link
                to="/data-deletion"
                className="inline-flex w-full items-center justify-center rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
              >
                Data Deletion Guide
              </Link>
            }
          />
        </section>

        {/* Contextual Module WhatsApp Helper */}
        <section className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-6 sm:p-8 space-y-5">
          <div className="max-w-2xl">
            <h2 className="text-xl font-bold text-[#052E16]">
              Request Help for a Specific Module
            </h2>
            <p className="mt-1.5 text-sm text-[#14532D]">
              Select the module you need help with to prepare a clear WhatsApp message. Do not
              include passwords, OTPs, or private customer transaction details.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {SUPPORT_MODULES.map((mod) => {
              const active = selectedModule === mod;
              return (
                <button
                  key={mod}
                  type="button"
                  onClick={() => setSelectedModule(mod)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-[#15803D] text-white border-[#15803D]'
                      : 'bg-white text-[#14532D] border-[#BBF7D0] hover:bg-[#DCFCE7]'
                  }`}
                >
                  {mod}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href={getSupportRequestUrl(selectedModule)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] transition-colors"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Ask About {selectedModule} on WhatsApp
            </a>
            <Link
              to="/faq"
              className="inline-flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-white px-4 py-2.5 text-sm font-semibold text-[#14532D] hover:bg-[#DCFCE7] transition-colors"
            >
              <UserCog className="h-4 w-4" aria-hidden="true" />
              Browse FAQs
            </Link>
          </div>
        </section>
      </div>
    </PublicPageLayout>
  );
}

const EmailIcon = Mail;

