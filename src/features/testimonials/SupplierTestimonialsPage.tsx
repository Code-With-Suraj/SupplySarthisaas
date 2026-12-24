import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Quote, ShieldCheck, Star, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Select } from '@/components/ui/primitives';
import { useAppStore } from '@/services/engine';
import {
  Testimonial,
  deleteSupplierTestimonial,
  fetchTenantTestimonials,
  submitSupplierTestimonial,
} from '@/services/testimonials';
import { formatDateIN } from '@/utils/formatters';
import { toast } from 'sonner';

const INDUSTRIES = [
  'Dairy & Fresh Produce',
  'FMCG & Grocery Wholesale',
  'Fruits & Vegetables',
  'Food Service & HoReCa Supply',
  'Pharma & Medical Distribution',
  'Hardware & Building Materials',
  'Textiles & Apparel',
  'Beverages & Cold Drinks',
  'Other Distribution / Wholesale',
];

export function SupplierTestimonialsPage() {
  const { session, tenants } = useAppStore();
  const tenantId = session?.activeTenantId ?? '';
  const tenant = tenants.find((t) => t.id === tenantId);

  const [authorName, setAuthorName] = useState(session?.user.full_name ?? tenant?.owner_name ?? '');
  const [authorRole, setAuthorRole] = useState('Owner');
  const [businessName, setBusinessName] = useState(tenant?.name ?? '');
  const [city, setCity] = useState(tenant?.city ?? '');
  const [industry, setIndustry] = useState(tenant?.business_type || INDUSTRIES[0]);
  const [rating, setRating] = useState(5);
  const [headline, setHeadline] = useState('');
  const [quote, setQuote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [myReviews, setMyReviews] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tenantId) {
      setLoading(false);
      return;
    }
    let active = true;
    void fetchTenantTestimonials(tenantId).then((rows) => {
      if (!active) return;
      setMyReviews(rows);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [tenantId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantId) return;
    if (quote.trim().length < 15) {
      toast.error('Please write at least 15 characters about your experience.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await submitSupplierTestimonial({
        tenantId,
        authorUserId: session?.user.id,
        authorName,
        authorRole,
        businessName,
        city,
        industry,
        rating,
        headline,
        quote,
      });
      if (!res.ok || !res.testimonial) {
        toast.error(res.error ?? 'Failed to submit testimonial.');
        return;
      }
      setMyReviews((prev) => [res.testimonial!, ...prev]);
      setHeadline('');
      setQuote('');
      toast.success('Thank you! Your testimonial is now live on the SupplySarthi landing page.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this testimonial from the SupplySarthi landing page?')) return;
    const res = await deleteSupplierTestimonial(id, tenantId);
    if (!res.ok) {
      toast.error(res.error ?? 'Could not remove testimonial.');
      return;
    }
    setMyReviews((prev) => prev.filter((r) => r.id !== id));
    toast.success('Testimonial removed.');
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-xl font-bold text-[#0F172A]">Share Your SupplySarthi Testimonial</h1>
        <p className="text-xs text-[#64748B] mt-0.5">
          Your verified story helps other Indian wholesalers &amp; distributors trust SupplySarthi and gets featured on our landing page.
        </p>
      </div>

      <div className="grid lg:grid-cols-5 gap-5 items-start">
        {/* Left Info Card */}
        <Card className="lg:col-span-2 p-5 bg-gradient-to-br from-[#14532D] to-[#15803D] text-white border-0 space-y-4 rounded-2xl">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-[10px] font-semibold uppercase tracking-wide">
            <Award className="w-3.5 h-3.5" /> Verified Supplier Spotlight
          </div>
          <h2 className="text-lg font-bold leading-snug">Get Featured on the SupplySarthi Landing Page</h2>
          <p className="text-xs text-emerald-100 leading-relaxed">
            Share how SupplySarthi helped you manage B2B orders, GST billing, challans, and receivables.
          </p>
          <ul className="space-y-2 text-xs text-emerald-50">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <span>Your business name &amp; city are showcased with a Verified Supplier badge</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <span>Instant publishing with full control to remove anytime</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <span>Zero fake reviews — 100% genuine supplier accounts</span>
            </li>
          </ul>
        </Card>

        {/* Right Submission Form */}
        <Card className="lg:col-span-3 p-5 sm:p-6 rounded-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Star rating */}
            <div>
              <Label>Your Rating</Label>
              <div className="flex items-center gap-1.5 mt-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                    className="p-1 rounded-md hover:bg-amber-50 transition-colors"
                  >
                    <Star
                      className={`w-6 h-6 transition-colors ${
                        star <= rating ? 'fill-amber-400 text-amber-400' : 'text-[#CBD5E1]'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 text-xs font-semibold text-[#0F172A]">{rating} / 5</span>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label>Your Name *</Label>
                <Input value={authorName} onChange={(e) => setAuthorName(e.target.value)} required placeholder="e.g. Rajesh Singh" />
              </div>
              <div>
                <Label>Role / Designation *</Label>
                <Input value={authorRole} onChange={(e) => setAuthorRole(e.target.value)} required placeholder="e.g. Owner, Director" />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label>Business Name *</Label>
                <Input value={businessName} onChange={(e) => setBusinessName(e.target.value)} required />
              </div>
              <div>
                <Label>City</Label>
                <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Noida" />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label>Industry</Label>
                <Select value={industry} onChange={(e) => setIndustry(e.target.value)}>
                  {INDUSTRIES.map((ind) => (
                    <option key={ind} value={ind}>{ind}</option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Impact Highlight (Optional)</Label>
                <Input
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  maxLength={80}
                  placeholder="e.g. Saved 12 hrs/week on billing"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label>Your Testimonial *</Label>
                <span className="text-[10px] text-[#64748B]">{quote.length} / 600</span>
              </div>
              <textarea
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
                rows={4}
                maxLength={600}
                minLength={15}
                required
                placeholder="Share how SupplySarthi has improved your ordering, GST invoicing, challans, or payment recovery..."
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]">
              <span className="text-[11px] text-[#64748B] inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#15803D]" />
                Shown publicly on SupplySarthi landing page
              </span>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Testimonial'}
              </Button>
            </div>
          </form>
        </Card>
      </div>

      {/* Previously submitted testimonials */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-[#0F172A]">Your Submitted Testimonials ({myReviews.length})</h2>
        {loading ? (
          <Card className="p-6 text-center text-xs text-[#64748B]">Loading your testimonials...</Card>
        ) : myReviews.length === 0 ? (
          <Card className="p-6 text-center text-xs text-[#64748B]">
            You haven&apos;t submitted a testimonial yet. Share your experience above!
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {myReviews.map((item) => (
              <Card key={item.id} className="p-4 space-y-3 rounded-2xl">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${s <= item.rating ? 'fill-amber-400 text-amber-400' : 'text-[#CBD5E1]'}`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant={item.status === 'published' ? 'success' : item.status === 'hidden' ? 'danger' : 'warning'}>
                      {item.status}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      aria-label="Delete testimonial"
                      className="p-1 rounded text-[#DC2626] hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                {item.headline && (
                  <p className="text-xs font-semibold text-[#15803D] bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-0.5 w-fit">
                    {item.headline}
                  </p>
                )}
                <p className="text-xs text-[#334155] leading-relaxed flex gap-2">
                  <Quote className="w-4 h-4 text-[#CBD5E1] shrink-0" />
                  <span>{item.quote}</span>
                </p>
                <div className="text-[11px] text-[#64748B] pt-2 border-t border-[#F1F5F9]">
                  <strong className="text-[#0F172A]">{item.author_name}</strong> ({item.author_role}) • {item.business_name}
                  {item.city ? `, ${item.city}` : ''} • {formatDateIN(item.created_at.slice(0, 10))}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
