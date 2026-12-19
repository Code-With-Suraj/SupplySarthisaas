import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Mail, MessageCircle, Phone } from 'lucide-react';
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
import { getSupportEmailUrl, getWhatsAppUrl } from '@/utils/contactLinks';
import { isValidIndianMobile } from '@/marketing/utils/demoCalculations';

const ENQUIRY_TYPES = [
  'Product Demo',
  'Pricing Enquiry',
  'Technical Support',
  'Account Assistance',
  'Subscription Renewal',
  'Billing and Payment',
  'Business Partnership',
  'Data Privacy Request',
  'Other',
];

export function ContactPage() {
  const [fullName, setFullName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [enquiryType, setEnquiryType] = useState(ENQUIRY_TYPES[0]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  function buildMessageBody() {
    return [
      `Hello ${BRAND.productName} Team,`,
      '',
      `Enquiry Type: ${enquiryType}`,
      `Full Name: ${fullName.trim()}`,
      `Business Name: ${businessName.trim() || 'Not provided'}`,
      `Mobile Number: ${mobile.trim()}`,
      `Email Address: ${email.trim() || 'Not provided'}`,
      '',
      'Message:',
      message.trim(),
    ].join('\n');
  }

  function validate(): boolean {
    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return false;
    }
    if (!isValidIndianMobile(mobile)) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return false;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return false;
    }
    if (!message.trim()) {
      setError('Please enter a short message describing how we can help.');
      return false;
    }
    setError('');
    return true;
  }

  function handleContinueWhatsApp(e: FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    window.open(getWhatsAppUrl(buildMessageBody()), '_blank', 'noopener,noreferrer');
  }

  function handleOpenEmail() {
    if (!validate()) return;
    window.location.href = getSupportEmailUrl({
      subject: `SupplySarthi ${enquiryType}`,
      body: buildMessageBody(),
    });
  }

  return (
    <PublicPageLayout>
      <PageSEO
        title="Contact Us"
        description="Contact SupplySarthi (Suraj Automation) via WhatsApp, phone, or email for product demonstrations, pricing enquiries, technical support, and account assistance."
        path="/contact"
      />

      <PageHero
        eyebrow={BRAND.brandAttribution}
        title="Let's Talk About Your Supply Business"
        description="Whether you need a product demonstration, help with your account, or information about subscription plans, the SupplySarthi team is available to assist you."
        breadcrumbs={[{ label: 'Contact Us' }]}
      />

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
        {/* 4 Contact Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <ContactCard
            icon={MessageCircle}
            title="WhatsApp"
            value={BRAND.contact.phoneDisplay}
            description="Start a WhatsApp chat for product questions, demos, or support."
            action={
              <WhatsAppButton
                message={`Hello ${BRAND.productName} Team, I would like to know more about your software.`}
                label="Chat on WhatsApp"
                variant="primary"
                className="w-full"
              />
            }
          />

          <ContactCard
            icon={Phone}
            title="Phone"
            value={BRAND.contact.phoneDisplay}
            description="Call our official contact number directly from your device."
            action={<CallButton label="Call Us" variant="secondary" className="w-full" />}
          />

          <ContactCard
            icon={Mail}
            title="Email"
            value={BRAND.contact.email}
            description="Send detailed enquiries, privacy requests, or support questions."
            action={
              <div className="flex flex-col gap-2">
                <EmailButton
                  subjectKey="general"
                  label="Send Email"
                  variant="secondary"
                  className="w-full"
                />
                <CopyEmailButton className="w-full justify-center" />
              </div>
            }
          />

          <ContactCard
            icon={Calendar}
            title="Product Demo"
            value="Free Walkthrough"
            description="Explore ordering, site-wise pricing, challans, GST billing, and ledgers."
            action={
              <Link
                to="/book-demo"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#052E16] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] transition-colors"
              >
                Book a Free Demo
              </Link>
            }
          />
        </section>

        {/* Honest Enquiry Handoff Form */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
              Send an Enquiry
            </p>
            <h2 className="text-2xl font-bold text-[#0F172A]">Prepare Your Message</h2>
            <p className="text-sm leading-relaxed text-[#475569]">
              Fill in the details to prepare a structured enquiry. Your message is not automatically
              stored or transmitted by this page — clicking below opens WhatsApp or your email
              application so you can review and send it directly.
            </p>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2 text-xs text-[#475569]">
              <p className="font-semibold text-[#0F172A]">Security Reminder</p>
              <p>
                Please do not include account passwords, OTPs, payment PINs, or confidential
                customer records in your enquiry message.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleContinueWhatsApp}
            noValidate
            className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-sm space-y-4"
          >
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
                <label htmlFor="contact-name" className="block text-xs font-semibold text-[#334155] mb-1">
                  Full Name *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                />
              </div>
              <div>
                <label htmlFor="contact-business" className="block text-xs font-semibold text-[#334155] mb-1">
                  Business Name
                </label>
                <input
                  id="contact-business"
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Your company or firm name"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-mobile" className="block text-xs font-semibold text-[#334155] mb-1">
                  Mobile Number *
                </label>
                <input
                  id="contact-mobile"
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="10-digit Indian mobile"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                />
              </div>
              <div>
                <label htmlFor="contact-email" className="block text-xs font-semibold text-[#334155] mb-1">
                  Email Address
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@business.com"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="contact-type" className="block text-xs font-semibold text-[#334155] mb-1">
                Enquiry Type
              </label>
              <select
                id="contact-type"
                value={enquiryType}
                onChange={(e) => setEnquiryType(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
              >
                {ENQUIRY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs font-semibold text-[#334155] mb-1">
                Message *
              </label>
              <textarea
                id="contact-message"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us how we can assist your business..."
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="submit"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] transition-colors"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Continue to WhatsApp
              </button>
              <button
                type="button"
                onClick={handleOpenEmail}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                Open Email Application
              </button>
            </div>
          </form>
        </section>
      </div>
    </PublicPageLayout>
  );
}

