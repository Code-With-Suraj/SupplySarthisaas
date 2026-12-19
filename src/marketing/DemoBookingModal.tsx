import { useState, type FormEvent } from 'react';
import { CheckCircle2, Lock, MessageCircle, X } from 'lucide-react';
import { WHATSAPP_NUMBER } from './landingData';

interface DemoBookingModalProps {
  open: boolean;
  onClose: () => void;
  defaultPlan?: string;
}

export function DemoBookingModal({ open, onClose, defaultPlan }: DemoBookingModalProps) {
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [company, setCompany] = useState('');
  const [industry, setIndustry] = useState('Vegetable & Fruit Supplier');
  const [date, setDate] = useState(() => {
    const d = new Date(Date.now() + 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [slot, setSlot] = useState('11:00 AM - 12:00 PM IST');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !whatsapp.trim() || !company.trim()) {
      setError('Please fill in your name, WhatsApp number, and business name.');
      return;
    }
    setError('');
    setSubmitted(true);
  }

  function handleResetAndClose() {
    setSubmitted(false);
    setError('');
    onClose();
  }

  const message = encodeURIComponent(
    `Hi SupplySarthi Team! I would like to book a Free 10-Min Live Demo.\n` +
      `Name: ${name}\n` +
      `Company: ${company}\n` +
      `Industry: ${industry}\n` +
      `WhatsApp: ${whatsapp}\n` +
      `Preferred Slot: ${date} (${slot})` +
      (defaultPlan ? `\nInterested Plan: ${defaultPlan}` : '')
  );

  return (
    <div
      id="demo-booking-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-modal-title"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <button
          id="close-modal-btn"
          type="button"
          onClick={handleResetAndClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Close demo booking modal"
        >
          <X className="h-5 w-5" />
        </button>

        {submitted ? (
          <div id="booking-success-view" className="space-y-5 text-center py-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-slate-900">
                Demo Request Ready!
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Click below to send your demo slot directly on WhatsApp. Our team will share your Google Meet link in Hindi or English.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-xs space-y-1.5 text-slate-700">
              <p><strong>Business:</strong> {company}</p>
              <p><strong>Industry:</strong> {industry}</p>
              <p><strong>Date:</strong> {date}</p>
              <p><strong>Time:</strong> {slot}</p>
              <p><strong>WhatsApp Contact:</strong> {whatsapp}</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <a
                id="whatsapp-direct-send-btn"
                href={`https://wa.me/${WHATSAPP_NUMBER}?text=${message}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                Send on WhatsApp
              </a>
              <button
                id="success-done-btn"
                type="button"
                onClick={handleResetAndClose}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Back to Website
              </button>
            </div>
          </div>
        ) : (
          <div id="booking-form-view">
            <h3 id="demo-modal-title" className="font-display text-xl font-bold text-slate-950">
              Book Your Free Live Demo
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              See how SupplySarthi 2.0 automates your orders, 3-level pricing, GST billing, and Tally XML in a live 10-minute screenshare.
            </p>

            {error && (
              <p
                id="form-error-msg"
                className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
              >
                {error}
              </p>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="input-demo-name" className="block text-xs font-semibold text-slate-700 mb-1">
                    Your Name *
                  </label>
                  <input
                    id="input-demo-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Rajesh Gupta"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <label htmlFor="input-demo-whatsapp" className="block text-xs font-semibold text-slate-700 mb-1">
                    WhatsApp Number *
                  </label>
                  <input
                    id="input-demo-whatsapp"
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="+91 98111 11111"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="input-demo-company" className="block text-xs font-semibold text-slate-700 mb-1">
                  Business / Company Name *
                </label>
                <input
                  id="input-demo-company"
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Fresh Basket Wholesale"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label htmlFor="select-demo-industry" className="block text-xs font-semibold text-slate-700 mb-1">
                  Industry Category *
                </label>
                <select
                  id="select-demo-industry"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option>Vegetable & Fruit Supplier</option>
                  <option>HORECA / Cloud Kitchen Supplier</option>
                  <option>Grocery & FMCG Wholesaler</option>
                  <option>Dairy Distributor</option>
                  <option>Corporate Catering Supplier</option>
                  <option>Packaging & Consumables</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="input-demo-date" className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Demo Date *
                  </label>
                  <input
                    id="input-demo-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <label htmlFor="select-demo-slot" className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Time Slot *
                  </label>
                  <select
                    id="select-demo-slot"
                    value={slot}
                    onChange={(e) => setSlot(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option>10:00 AM - 11:00 AM IST</option>
                    <option>11:00 AM - 12:00 PM IST</option>
                    <option>02:00 PM - 03:00 PM IST</option>
                    <option>04:00 PM - 05:00 PM IST</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 gap-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Lock className="h-3.5 w-3.5 text-emerald-600" />
                  Private & Confidential
                </span>
                <div className="flex gap-2">
                  <button
                    id="cancel-modal-btn"
                    type="button"
                    onClick={handleResetAndClose}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    id="submit-modal-btn"
                    type="submit"
                    className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
                  >
                    Confirm Free Demo
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

