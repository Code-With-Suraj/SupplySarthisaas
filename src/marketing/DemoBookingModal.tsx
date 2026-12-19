import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, MessageCircle, X } from 'lucide-react';
import { CONTACT_INFO } from './data/marketingContent';
import {
  buildDemoWhatsAppUrl,
  getTodayIST,
  isValidIndianMobile,
} from './utils/demoCalculations';
import { trackMarketingEvent } from './utils/marketingAnalytics';

interface DemoBookingModalProps {
  open: boolean;
  onClose: () => void;
  defaultPlan?: string;
}

const TIME_SLOTS = [
  '10:00 AM - 11:00 AM IST',
  '11:00 AM - 12:00 PM IST',
  '02:00 PM - 03:00 PM IST',
  '04:00 PM - 05:00 PM IST',
];

export function DemoBookingModal({ open, onClose, defaultPlan }: DemoBookingModalProps) {
  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [mobile, setMobile] = useState('');
  const [industry, setIndustry] = useState('Vegetable & Fruit Suppliers');
  const [preferredDate, setPreferredDate] = useState(() => getTodayIST());
  const [preferredTime, setPreferredTime] = useState(TIME_SLOTS[1]);
  const [interestedPlan, setInterestedPlan] = useState(defaultPlan ?? '');
  const [error, setError] = useState('');
  const [prepared, setPrepared] = useState(false);

  const firstFieldRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (defaultPlan !== undefined) {
      setInterestedPlan(defaultPlan);
    }
  }, [defaultPlan]);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    trackMarketingEvent('demo_form_started');

    const timer = window.setTimeout(() => {
      firstFieldRef.current?.focus();
    }, 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  function handleClose() {
    setPrepared(false);
    setError('');
    onClose();
  }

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
    const todayIST = getTodayIST();
    if (!preferredDate || preferredDate < todayIST) {
      setError('Please select today or a future date (IST).');
      return;
    }
    if (!TIME_SLOTS.includes(preferredTime)) {
      setError('Please select a valid preferred time slot.');
      return;
    }

    setError('');
    setPrepared(true);
    trackMarketingEvent('demo_form_validated', { industry });
  }

  const whatsappUrl = buildDemoWhatsAppUrl({
    whatsappNumber: CONTACT_INFO.whatsappNumber,
    name,
    businessName,
    industry,
    mobile,
    preferredDate,
    preferredTime,
    interestedPlan: interestedPlan || undefined,
  });

  return (
    <div
      id="demo-booking-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[16px] border border-[#E2E8F0] bg-white p-6 shadow-2xl">
        <button
          id="close-modal-btn"
          type="button"
          onClick={handleClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D]"
          aria-label="Close demo request dialog"
        >
          <X className="h-5 w-5" />
        </button>

        {prepared ? (
          <div id="booking-success-view" className="space-y-5 py-2 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D]">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-[#0F172A]">
                Your demo request is ready
              </h3>
              <p className="mt-2 text-sm text-[#475569] leading-relaxed">
                Send the message on WhatsApp to request your preferred slot. Our team will confirm
                availability.
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-left text-xs space-y-1.5 text-[#334155]">
              <p><strong>Name:</strong> {name}</p>
              <p><strong>Business Name:</strong> {businessName}</p>
              <p><strong>Industry:</strong> {industry}</p>
              <p><strong>Preferred Slot:</strong> {preferredDate} &middot; {preferredTime}</p>
              {interestedPlan && <p><strong>Interested Plan:</strong> {interestedPlan}</p>}
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <a
                id="whatsapp-direct-send-btn"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackMarketingEvent('whatsapp_request_click', { location: 'demo_modal' })}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] transition-colors"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Send Demo Request on WhatsApp
              </a>
              <button
                id="success-done-btn"
                type="button"
                onClick={handleClose}
                className="rounded-lg border border-[#CBD5E1] px-4 py-2.5 text-sm font-semibold text-[#334155] hover:bg-[#F8FAFC]"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <div id="booking-form-view">
            <h3 id="demo-modal-title" className="font-display text-xl font-bold text-[#0F172A]">
              See SupplySarthi in Action
            </h3>
            <p className="mt-1 text-sm text-[#475569]">
              Tell us about your business and request a personalised product walkthrough.
            </p>

            {error && (
              <p
                id="form-error-msg"
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#DC2626]"
              >
                {error}
              </p>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="input-demo-name" className="block text-xs font-semibold text-[#334155] mb-1">
                    Full Name *
                  </label>
                  <input
                    ref={firstFieldRef}
                    id="input-demo-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Rajesh Gupta"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                  />
                </div>
                <div>
                  <label htmlFor="input-demo-whatsapp" className="block text-xs font-semibold text-[#334155] mb-1">
                    WhatsApp Number *
                  </label>
                  <input
                    id="input-demo-whatsapp"
                    type="tel"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="9811111111"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="input-demo-company" className="block text-xs font-semibold text-[#334155] mb-1">
                  Business Name *
                </label>
                <input
                  id="input-demo-company"
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Fresh Supply Traders"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="select-demo-industry" className="block text-xs font-semibold text-[#334155] mb-1">
                    Business Industry
                  </label>
                  <select
                    id="select-demo-industry"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                  >
                    <option>Vegetable &amp; Fruit Suppliers</option>
                    <option>Grocery &amp; FMCG</option>
                    <option>Dairy Suppliers</option>
                    <option>Hotels &amp; Restaurants</option>
                    <option>Corporate Catering Suppliers</option>
                    <option>Other B2B Distribution</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="input-demo-plan" className="block text-xs font-semibold text-[#334155] mb-1">
                    Interested Plan
                  </label>
                  <input
                    id="input-demo-plan"
                    type="text"
                    value={interestedPlan}
                    onChange={(e) => setInterestedPlan(e.target.value)}
                    placeholder="Optional (e.g. Growth)"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="input-demo-date" className="block text-xs font-semibold text-[#334155] mb-1">
                    Preferred Date (IST) *
                  </label>
                  <input
                    id="input-demo-date"
                    type="date"
                    min={getTodayIST()}
                    required
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                  />
                </div>
                <div>
                  <label htmlFor="select-demo-slot" className="block text-xs font-semibold text-[#334155] mb-1">
                    Preferred Time (IST) *
                  </label>
                  <select
                    id="select-demo-slot"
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

              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#F1F5F9]">
                <button
                  id="cancel-modal-btn"
                  type="button"
                  onClick={handleClose}
                  className="rounded-lg border border-[#CBD5E1] px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F8FAFC]"
                >
                  Cancel
                </button>
                <button
                  id="submit-modal-btn"
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-5 py-2 text-sm font-semibold text-white hover:bg-[#14532D] transition-colors"
                >
                  Continue to WhatsApp
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
