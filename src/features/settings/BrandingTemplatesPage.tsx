import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Eye,
  ImagePlus,
  Lock,
  Palette,
  Save,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal } from '@/components/ui/primitives';
import { PlanUpgradeGate } from '@/components/ui/PlanUpgradeGate';
import {
  DocumentTemplatePreview,
  type PreviewBrandingProps,
} from '@/features/settings/DocumentTemplatePreview';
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
  const [brandingPreviewDoc, setBrandingPreviewDoc] = useState<DocType>('invoice');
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

  const [previewModal, setPreviewModal] = useState<{
    styleKey: StyleKey;
    styleName: string;
    docType: DocType;
    template?: DocumentTemplateRow;
  } | null>(null);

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

  const previewBranding: PreviewBrandingProps = {
    businessName: tenant?.name ?? 'Your Business Name',
    gstin: tenant?.gstin,
    city: tenant?.city ?? 'Noida',
    state: tenant?.state ?? 'Uttar Pradesh',
    phone: tenant?.mobile,
    logoUrl: planFeatures.customBranding ? branding.logo_url : undefined,
    signatureUrl: planFeatures.customBranding ? branding.signature_url : undefined,
    tagline: planFeatures.customBranding ? branding.tagline : undefined,
    footerNote: planFeatures.customBranding ? branding.footer_note : undefined,
    accentOverride: planFeatures.customBranding ? branding.accent_color : undefined,
  };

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

            {/* Right: Real Live Branded Document Preview (All 5 Docs) */}
            <div className="lg:col-span-5 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Live Branded PDF Preview
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setPreviewModal({
                      styleKey: 'basic',
                      styleName: `Your Branded ${DOC_TABS.find((d) => d.key === brandingPreviewDoc)?.label ?? 'Document'}`,
                      docType: brandingPreviewDoc,
                    })
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#047857] hover:underline"
                >
                  <Eye className="w-3.5 h-3.5" /> Full Preview
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {DOC_TABS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setBrandingPreviewDoc(t.key)}
                    className={`px-2 py-1 rounded-md text-[10px] font-semibold transition-colors ${
                      brandingPreviewDoc === t.key
                        ? 'bg-[#047857] text-white'
                        : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <DocumentTemplatePreview
                docType={brandingPreviewDoc}
                styleKey="emerald"
                branding={previewBranding}
                compact
              />
              <p className="text-[10px] text-[#64748B]">
                Preview updates live with your uploaded logo, signature, color, tagline &amp; footer across all 5 documents.
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* SECTION 2: 5-Tab Individual Template Gallery (Basic Free, Paid ₹99 Each) */}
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
                    {/* Real Miniature Document Preview */}
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewModal({
                          styleKey: tpl.style_key,
                          styleName: tpl.name,
                          docType: tpl.doc_type,
                          template: tpl,
                        })
                      }
                      className="block w-full text-left group relative rounded-lg overflow-hidden cursor-pointer"
                    >
                      <DocumentTemplatePreview
                        docType={tpl.doc_type}
                        styleKey={tpl.style_key}
                        branding={{ ...previewBranding, accentOverride: undefined }}
                        compact
                      />
                      <span className="absolute inset-0 bg-black/0 group-hover:bg-black/35 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#0F172A] shadow">
                          <Eye className="w-3 h-3" /> Preview
                        </span>
                      </span>
                    </button>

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

      {/* Full-Size Live Document Preview Modal */}
      <Modal
        open={Boolean(previewModal)}
        onClose={() => setPreviewModal(null)}
        title={`Live Preview — ${previewModal?.styleName ?? ''}`}
        maxWidth="max-w-3xl"
      >
        {previewModal && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {DOC_TABS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setPreviewModal((prev) => (prev ? { ...prev, docType: t.key } : null))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      previewModal.docType === t.key
                        ? 'bg-[#047857] text-white'
                        : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              {previewModal.template && !isOwned(previewModal.template) && (
                <Badge variant="info">Sample Data Preview</Badge>
              )}
            </div>

            <div className="bg-[#F1F5F9] p-3 sm:p-5 rounded-xl border border-[#E2E8F0] overflow-x-auto">
              <DocumentTemplatePreview
                docType={previewModal.docType}
                styleKey={previewModal.template ? previewModal.styleKey : 'emerald'}
                branding={{
                  ...previewBranding,
                  accentOverride: previewModal.template ? undefined : branding.accent_color,
                }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <Button variant="outline" onClick={() => setPreviewModal(null)}>
                Close Preview
              </Button>
              {previewModal.template && !isOwned(previewModal.template) && (
                <Button
                  className="bg-[#047857] hover:bg-[#065F46]"
                  onClick={() => {
                    const tpl = previewModal.template!;
                    setPreviewModal(null);
                    setCheckoutInfo({
                      title: `Buy ${tpl.name}`,
                      amount: tpl.price_inr,
                      description: `One-time payment to unlock the ${tpl.name} template for ${tpl.doc_type.toUpperCase()} PDFs forever.`,
                      purchaseType: 'single',
                      templateId: tpl.id,
                    });
                  }}
                >
                  Buy · ₹{previewModal.template.price_inr}
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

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
