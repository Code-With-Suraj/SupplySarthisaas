import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ImagePlus,
  Lock,
  Palette,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal } from '@/components/ui/primitives';
import { PlanUpgradeGate } from '@/components/ui/PlanUpgradeGate';
import { useAppStore } from '@/services/engine';
import { supabase } from '@/lib/supabase';
import { startRazorpayTemplateCheckout } from '@/services/razorpay';
import { getPlanFeatures } from '@/utils/planFeatures';
import { formatINR } from '@/utils/formatters';
import { compressImageToWebP } from '@/utils/image';
import { toast } from 'sonner';

type DocType = 'challan' | 'invoice' | 'note' | 'po' | 'ledger';
type StyleKey = 'basic' | 'emerald' | 'navy' | 'tally' | 'minimal';

interface DocumentTemplateRow {
  id: string;
  doc_type: DocType;
  style_key: StyleKey;
  name: string;
  description: string;
  preview_accent: string;
  is_free: boolean;
  price_inr: number;
  sort_order: number;
}

interface TemplatePurchaseRow {
  id: string;
  purchase_type: 'single' | 'style_set';
  template_id: string | null;
  style_key: StyleKey | null;
  payment_status: 'pending' | 'paid' | 'failed';
}

interface DocumentBrandingConfig {
  logo_url?: string;
  signature_url?: string;
  accent_color?: string;
  tagline?: string;
  footer_note?: string;
  show_logo?: boolean;
  show_tagline?: boolean;
  show_upi_qr?: boolean;
}

const DOC_TABS: { key: DocType; label: string }[] = [
  { key: 'challan', label: 'Challans' },
  { key: 'invoice', label: 'Invoices' },
  { key: 'note', label: 'Notes' },
  { key: 'po', label: 'Purchase Orders' },
  { key: 'ledger', label: 'Ledger' },
];

const THEME_SETS: { key: Exclude<StyleKey, 'basic'>; name: string; accent: string; desc: string }[] = [
  {
    key: 'emerald',
    name: 'Modern Emerald Split',
    accent: '#047857',
    desc: 'Crisp emerald accent header with split summary boxes across all 5 documents.',
  },
  {
    key: 'navy',
    name: 'Executive Navy Corporate',
    accent: '#1E3A8A',
    desc: 'Boardroom-ready deep navy styling for formal enterprise procurement & billing.',
  },
  {
    key: 'tally',
    name: 'Compact Tally GST Grid',
    accent: '#334155',
    desc: 'Dense Tally-inspired bordered grid fitting maximum line items on every page.',
  },
  {
    key: 'minimal',
    name: 'Minimalist Premium',
    accent: '#0F172A',
    desc: 'Airy contemporary layout with subtle lines and clean typography.',
  },
];

const ACCENT_SWATCHES = [
  { label: 'Emerald', hex: '#047857' },
  { label: 'Royal Navy', hex: '#1E3A8A' },
  { label: 'Charcoal', hex: '#0F172A' },
  { label: 'Burgundy', hex: '#881337' },
  { label: 'Amber', hex: '#B45309' },
];

export function BrandingTemplatesPage() {
  const { session, tenants, plans, subscriptions, hasPermission } = useAppStore();
  const tenantId = session?.activeTenantId ?? '';
  const tenant = tenants.find((t) => t.id === tenantId);
  const activeSub = subscriptions.find((s) => s.tenant_id === tenantId);
  const activePlan = plans.find((p) => p.code === activeSub?.plan_code);
  const planFeatures = getPlanFeatures(activeSub?.plan_code, activePlan);
  const canEdit = hasPermission('manage_settings');

  const [activeDocTab, setActiveDocTab] = useState<DocType>('invoice');
  const [templates, setTemplates] = useState<DocumentTemplateRow[]>([]);
  const [purchases, setPurchases] = useState<TemplatePurchaseRow[]>([]);
  const [activePrefs, setActivePrefs] = useState<Record<DocType, string>>({
    challan: 'challan_basic',
    invoice: 'invoice_basic',
    note: 'note_basic',
    po: 'po_basic',
    ledger: 'ledger_basic',
  });
  const [loading, setLoading] = useState(true);
  const [savingBranding, setSavingBranding] = useState(false);

  const [branding, setBranding] = useState<DocumentBrandingConfig>({
    accent_color: '#047857',
    tagline: '',
    footer_note: '',
    show_logo: true,
    show_tagline: true,
    show_upi_qr: true,
  });

  const [checkoutInfo, setCheckoutInfo] = useState<{
    title: string;
    amount: number;
    description: string;
    purchaseType: 'single' | 'style_set';
    templateId?: string;
    styleKey?: Exclude<StyleKey, 'basic'>;
  } | null>(null);
  const [paying, setPaying] = useState(false);

  const reloadPurchases = async () => {
    if (!supabase || !tenantId) return;
    const { data } = await supabase
      .from('tenant_template_purchases')
      .select('id, purchase_type, template_id, style_key, payment_status')
      .eq('tenant_id', tenantId)
      .eq('payment_status', 'paid');
    if (data) setPurchases(data as TemplatePurchaseRow[]);
  };

  const handlePayWithRazorpay = async () => {
    if (!checkoutInfo || !tenantId) return;
    setPaying(true);
    try {
      const res = await startRazorpayTemplateCheckout({
        tenantId,
        purchaseType: checkoutInfo.purchaseType,
        templateId: checkoutInfo.templateId,
        styleKey: checkoutInfo.styleKey,
        prefill: {
          name: session?.user.full_name,
          email: session?.user.email,
          contact: session?.user.mobile,
        },
      });
      if (res.ok) {
        await reloadPurchases();
        toast.success('Payment verified! Template unlocked permanently.');
        setCheckoutInfo(null);
      } else if (res.status === 'dismissed') {
        toast.info('Payment cancelled.');
      } else {
        toast.error(res.error ?? 'Razorpay payment failed.');
      }
    } finally {
      setPaying(false);
    }
  };

  useEffect(() => {
    if (!supabase || !tenantId) {
      setLoading(false);
      return;
    }
    let mounted = true;
    setLoading(true);
    void Promise.all([
      supabase.from('document_templates').select('*').eq('is_active', true).order('sort_order'),
      supabase.from('tenant_template_purchases').select('id, purchase_type, template_id, style_key, payment_status').eq('tenant_id', tenantId).eq('payment_status', 'paid'),
      supabase.from('tenant_document_preferences').select('doc_type, active_template_id').eq('tenant_id', tenantId),
      supabase.from('business_settings').select('document_branding').eq('tenant_id', tenantId).maybeSingle(),
    ]).then(([tRes, pRes, prefRes, bsRes]) => {
      if (!mounted) return;
      if (tRes.data) {
        setTemplates(
          tRes.data.map((row) => ({
            ...row,
            price_inr: Number(row.price_inr ?? 99),
          })) as DocumentTemplateRow[]
        );
      }
      if (pRes.data) {
        setPurchases(pRes.data as TemplatePurchaseRow[]);
      }
      if (prefRes.data) {
        setActivePrefs((prev) => {
          const next = { ...prev };
          for (const row of prefRes.data ?? []) {
            next[row.doc_type as DocType] = row.active_template_id;
          }
          return next;
        });
      }
      if (bsRes.data?.document_branding && typeof bsRes.data.document_branding === 'object') {
        setBranding((prev) => ({
          ...prev,
          ...(bsRes.data?.document_branding as DocumentBrandingConfig),
        }));
      }
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, [tenantId]);

  const isOwned = (tpl: DocumentTemplateRow): boolean => {
    if (tpl.is_free) return true;
    return purchases.some(
      (p) =>
        p.payment_status === 'paid' &&
        ((p.purchase_type === 'single' && p.template_id === tpl.id) ||
          (p.purchase_type === 'style_set' && p.style_key === tpl.style_key))
    );
  };

  const isSetOwned = (styleKey: Exclude<StyleKey, 'basic'>): boolean => {
    return purchases.some(
      (p) => p.payment_status === 'paid' && p.purchase_type === 'style_set' && p.style_key === styleKey
    );
  };

  const currentTabTemplates = useMemo(
    () => templates.filter((t) => t.doc_type === activeDocTab),
    [templates, activeDocTab]
  );

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'logo_url' | 'signature_url'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Please upload an image under 2 MB.');
      return;
    }
    try {
      const compressed = await compressImageToWebP(file, { maxDimension: 480 });
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setBranding((prev) => ({ ...prev, [field]: reader.result as string }));
          toast.success(field === 'logo_url' ? 'Logo loaded — click Save Branding' : 'Signature loaded — click Save Branding');
        }
      };
      reader.readAsDataURL(compressed);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setBranding((prev) => ({ ...prev, [field]: reader.result as string }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveBranding = async () => {
    if (!supabase || !tenantId) return;
    setSavingBranding(true);
    try {
      const { error } = await supabase
        .from('business_settings')
        .update({
          document_branding: branding,
          updated_at: new Date().toISOString(),
        })
        .eq('tenant_id', tenantId);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success('Document branding saved! All PDFs will now use your custom logo & colors.');
    } finally {
      setSavingBranding(false);
    }
  };

  const handleActivateTemplate = async (tpl: DocumentTemplateRow) => {
    if (!supabase || !tenantId || !canEdit) return;
    const { error } = await supabase
      .from('tenant_document_preferences')
      .upsert(
        {
          tenant_id: tenantId,
          doc_type: tpl.doc_type,
          active_template_id: tpl.id,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'tenant_id,doc_type' }
      );
    if (error) {
      toast.error(error.message);
      return;
    }
    setActivePrefs((prev) => ({ ...prev, [tpl.doc_type]: tpl.id }));
    toast.success(`${tpl.name} activated for ${tpl.doc_type.toUpperCase()} PDFs!`);
  };

  const accent = branding.accent_color || '#047857';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A] flex items-center gap-2">
            <Palette className="w-5 h-5 text-[#047857]" />
            Branding &amp; Document Templates
          </h1>
          <p className="text-xs text-[#64748B]">
            Add your logo &amp; brand colors (Growth &amp; Business) and choose professional templates for Challans, Invoices, Notes, PO &amp; Ledger
          </p>
        </div>
      </div>

      {/* SECTION 1: Custom Logo & Branding (Growth & Business Only) */}
      {!planFeatures.customBranding ? (
        <Card className="p-2">
          <PlanUpgradeGate
            featureName="Custom Supplier Logo & Document Branding"
            description="Upload your company logo, authorized signature, brand accent color, and custom tagline across Challans, Invoices, Credit/Debit Notes, Purchase Orders, and Ledger Statements."
            requiredPlans="Growth & Business"
            currentPlanCode={activeSub?.plan_code ?? 'trial'}
          />
        </Card>
      ) : (
        <Card className="p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-[#0F172A]">Custom Logo &amp; Document Branding</h2>
                <Badge variant="success">Growth &amp; Business Unlocked</Badge>
              </div>
              <p className="text-xs text-[#64748B] mt-0.5">
                Applied automatically to Challans, Invoices, Notes, POs &amp; Ledger PDFs
              </p>
            </div>
            <Button size="sm" onClick={handleSaveBranding} disabled={savingBranding || !canEdit}>
              <Save className="w-3.5 h-3.5" />
              {savingBranding ? 'Saving...' : 'Save Branding'}
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left controls */}
            <div className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-3.5 space-y-2">
                  <Label className="mb-0">Company Logo</Label>
                  <div className="flex items-center gap-3">
                    {branding.logo_url ? (
                      <img src={branding.logo_url} alt="Logo" className="h-12 w-12 rounded-lg object-contain border border-[#E2E8F0] bg-white p-1" />
                    ) : (
                      <div className="h-12 w-12 rounded-lg bg-white border border-[#E2E8F0] flex items-center justify-center text-[#94A3B8]">
                        <ImagePlus className="w-5 h-5" />
                      </div>
                    )}
                    <div className="flex flex-col gap-1">
                      <label className="cursor-pointer inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:underline">
                        Upload Logo
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => void handleImageUpload(e, 'logo_url')} />
                      </label>
                      {branding.logo_url && (
                        <button
                          type="button"
                          onClick={() => setBranding((p) => ({ ...p, logo_url: undefined }))}
                          className="inline-flex items-center gap-1 text-[11px] text-[#DC2626] hover:underline"
                        >
                          <Trash2 className="w-3 h-3" /> Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-3.5 space-y-2">
                  <Label className="mb-0">Authorized Signature</Label>
                  <div className="flex items-center gap-3">
                    {branding.signature_url ? (
                      <img src={branding.signature_url} alt="Signature" className="h-12 w-20 rounded-lg object-contain border border-[#E2E8F0] bg-white p-1" />
                    ) : (
                      <div className="h-12 w-20 rounded-lg bg-white border border-[#E2E8F0] flex items-center justify-center text-[10px] text-[#94A3B8]">
                        No Sign
                      </div>
                    )}
                    <div className="flex flex-col gap-1">
                      <label className="cursor-pointer inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:underline">
                        Upload Sign
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => void handleImageUpload(e, 'signature_url')} />
                      </label>
                      {branding.signature_url && (
                        <button
                          type="button"
                          onClick={() => setBranding((p) => ({ ...p, signature_url: undefined }))}
                          className="inline-flex items-center gap-1 text-[11px] text-[#DC2626] hover:underline"
                        >
                          <Trash2 className="w-3 h-3" /> Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <Label>Brand Accent Color</Label>
                <div className="flex flex-wrap items-center gap-2">
                  {ACCENT_SWATCHES.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      onClick={() => setBranding((p) => ({ ...p, accent_color: sw.hex }))}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                        accent === sw.hex
                          ? 'border-[#0F172A] bg-[#F8FAFC] shadow-sm'
                          : 'border-[#E2E8F0] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <span className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ backgroundColor: sw.hex }} />
                      {sw.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Header Tagline (Optional)</Label>
                  <Input
                    value={branding.tagline ?? ''}
                    onChange={(e) => setBranding((p) => ({ ...p, tagline: e.target.value }))}
                    placeholder="Fresh Produce & Dairy Partner"
                  />
                </div>
                <div>
                  <Label>Custom Footer Note (Optional)</Label>
                  <Input
                    value={branding.footer_note ?? ''}
                    onChange={(e) => setBranding((p) => ({ ...p, footer_note: e.target.value }))}
                    placeholder="Thank you for your business!"
                  />
                </div>
              </div>
            </div>

            {/* Right: Live Mini PDF Header Preview */}
            <div className="lg:col-span-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-2">
                Live PDF Header Preview
              </p>
              <div className="rounded-xl border border-[#CBD5E1] bg-white shadow-sm overflow-hidden">
                <div className="px-4 py-2 text-white text-[11px] font-bold tracking-wider flex items-center justify-between" style={{ backgroundColor: accent }}>
                  <span>TAX INVOICE / PO</span>
                  <span className="opacity-80 text-[10px]">ORIGINAL</span>
                </div>
                <div className="p-4 flex items-center gap-3 border-b border-[#E2E8F0]">
                  {branding.logo_url ? (
                    <img src={branding.logo_url} alt="Preview" className="h-10 w-10 rounded object-contain border border-[#E2E8F0] p-0.5 shrink-0" />
                  ) : (
                    <div
                      className="h-10 w-10 rounded flex items-center justify-center text-white font-bold text-sm shrink-0"
                      style={{ backgroundColor: accent }}
                    >
                      {(tenant?.name ?? 'S').slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-bold text-xs text-[#0F172A] truncate">{tenant?.name ?? 'Your Business Name'}</p>
                    {branding.tagline && (
                      <p className="text-[10px] font-medium truncate" style={{ color: accent }}>
                        {branding.tagline}
                      </p>
                    )}
                    <p className="text-[10px] text-[#64748B] truncate">
                      GSTIN: {tenant?.gstin || 'Unregistered'} • {tenant?.city}, {tenant?.state}
                    </p>
                  </div>
                </div>
                <div className="px-4 py-2.5 bg-[#F8FAFC] flex items-center justify-between text-[10px] text-[#64748B]">
                  <span className="truncate">{branding.footer_note || 'Computer-Generated Document'}</span>
                  {branding.signature_url && (
                    <img src={branding.signature_url} alt="Sign" className="h-5 object-contain ml-2" />
                  )}
                </div>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* SECTION 2: Complete 5-Document Theme Sets (₹499 One-Time Each) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#047857]" />
              Complete 5-Document Theme Sets (₹499 One-Time Each)
            </h2>
            <p className="text-xs text-[#64748B]">
              Choose <strong>1 complete style set</strong> to unlock all 5 documents (Challan + Invoice + Note + PO + Ledger) permanently
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {THEME_SETS.map((set) => {
            const owned = isSetOwned(set.key);
            return (
              <Card key={set.key} className="p-4 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="h-2 w-full rounded-full" style={{ backgroundColor: set.accent }} />
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-[#0F172A]">{set.name}</p>
                    {owned ? (
                      <Badge variant="success">Owned</Badge>
                    ) : (
                      <span className="text-xs font-bold text-[#0F172A] tabular-nums shrink-0">₹499</span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#64748B] leading-relaxed">{set.desc}</p>
                  <p className="text-[10px] font-medium text-[#475569]">
                    Includes: Challan · Invoice · Note · PO · Ledger
                  </p>
                </div>
                {owned ? (
                  <Button size="sm" variant="outline" disabled className="w-full">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#047857]" /> Set Unlocked
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={() =>
                      setCheckoutInfo({
                        title: `Buy ${set.name} Set`,
                        amount: 499,
                        description: `One-time payment to unlock all 5 document templates (Challan, Invoice, Note, PO & Ledger) in the ${set.name} style forever.`,
                        purchaseType: 'style_set',
                        styleKey: set.key,
                      })
                    }
                    className="w-full"
                    style={{ backgroundColor: set.accent }}
                  >
                    Buy Set · ₹499
                  </Button>
                )}
              </Card>
            );
          })}
        </div>
      </div>

      {/* SECTION 3: 5-Tab Individual Template Gallery (Basic Free, Paid ₹99 Each) */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
          <div>
            <h2 className="text-sm font-bold text-[#0F172A]">Document Templates (5 Styles per Type)</h2>
            <p className="text-xs text-[#64748B]">
              <strong>Basic Classic</strong> is Free forever. Pick any individual Pro template for <strong>₹99 one-time</strong>.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DOC_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveDocTab(t.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  activeDocTab === t.key
                    ? 'bg-[#047857] text-white'
                    : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-[#64748B]">Loading templates from Supabase...</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {currentTabTemplates.map((tpl) => {
              const owned = isOwned(tpl);
              const isActive = activePrefs[tpl.doc_type] === tpl.id;
              return (
                <div
                  key={tpl.id}
                  className={`rounded-xl border p-3 flex flex-col justify-between gap-3 transition-all ${
                    isActive
                      ? 'border-[#047857] bg-[#ECFDF5]/40 ring-1 ring-[#047857]/30'
                      : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                  }`}
                >
                  <div className="space-y-2.5">
                    {/* Miniature Template Graphic */}
                    <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden shadow-xs">
                      <div className="h-4 px-2 flex items-center justify-between text-[7px] font-bold text-white" style={{ backgroundColor: tpl.preview_accent }}>
                        <span>{tpl.doc_type.toUpperCase()}</span>
                        <span>{tpl.style_key.toUpperCase()}</span>
                      </div>
                      <div className="p-2 space-y-1.5">
                        <div className="h-1.5 w-2/3 rounded bg-[#CBD5E1]" />
                        <div className="h-1 w-1/2 rounded bg-[#E2E8F0]" />
                        <div className="pt-1 space-y-1">
                          <div className="h-1.5 w-full rounded bg-[#F1F5F9]" />
                          <div className="h-1.5 w-full rounded bg-[#F1F5F9]" />
                          <div className="h-1.5 w-3/4 rounded bg-[#E2E8F0]" />
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs font-bold text-[#0F172A] leading-tight">{tpl.name}</p>
                      </div>
                      <p className="text-[10px] text-[#64748B] mt-1 leading-snug">{tpl.description}</p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      {tpl.is_free ? (
                        <Badge variant="success">FREE</Badge>
                      ) : owned ? (
                        <Badge variant="info">Unlocked</Badge>
                      ) : (
                        <span className="font-bold text-[#0F172A] tabular-nums">{formatINR(tpl.price_inr)} <span className="text-[10px] font-normal text-[#64748B]">once</span></span>
                      )}
                      {isActive && (
                        <span className="text-[10px] font-bold text-[#047857] inline-flex items-center gap-0.5">
                          <Check className="w-3 h-3" /> Active
                        </span>
                      )}
                    </div>

                    {isActive ? (
                      <Button size="sm" variant="outline" disabled className="w-full h-8 text-[11px]">
                        Active ✓
                      </Button>
                    ) : owned ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!canEdit}
                        onClick={() => void handleActivateTemplate(tpl)}
                        className="w-full h-8 text-[11px] border-[#047857]/40 text-[#047857] hover:bg-emerald-50"
                      >
                        Use Template
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() =>
                          setCheckoutInfo({
                            title: `Buy ${tpl.name}`,
                            amount: tpl.price_inr,
                            description: `One-time payment to unlock the ${tpl.name} template for ${tpl.doc_type.toUpperCase()} PDFs forever.`,
                            purchaseType: 'single',
                            templateId: tpl.id,
                          })
                        }
                        className="w-full h-8 text-[11px]"
                      >
                        <Lock className="w-3 h-3" /> Buy · ₹{tpl.price_inr}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Honest One-Time Checkout Modal */}
      <Modal open={Boolean(checkoutInfo)} onClose={() => setCheckoutInfo(null)} title={checkoutInfo?.title ?? 'Template Checkout'}>
        {checkoutInfo && (
          <div className="space-y-4 text-xs">
            <p className="text-[#475569] leading-relaxed">{checkoutInfo.description}</p>
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 flex items-center justify-between">
              <span className="font-medium text-[#64748B]">One-Time Amount</span>
              <span className="text-lg font-bold text-[#0F172A] tabular-nums">{formatINR(checkoutInfo.amount)}</span>
            </div>
            <div className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] p-3 text-[#065F46] flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0 text-[#047857] mt-0.5" />
              <p>
                Secured by <strong>Razorpay</strong>. Verified server-side via HMAC signature — unlocks permanently right after payment.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <Button variant="outline" disabled={paying} onClick={() => setCheckoutInfo(null)}>
                Cancel
              </Button>
              <Button
                disabled={paying || !canEdit}
                onClick={() => void handlePayWithRazorpay()}
                className="bg-[#047857] hover:bg-[#065F46]"
              >
                {paying ? 'Opening Razorpay...' : `Pay ${formatINR(checkoutInfo.amount)} with Razorpay`}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
