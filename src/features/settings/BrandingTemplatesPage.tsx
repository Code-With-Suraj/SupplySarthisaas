import React, { useEffect, useState } from 'react';
import {
  Eye,
  ImagePlus,
  Palette,
  Save,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal } from '@/components/ui/primitives';
import { PlanUpgradeGate } from '@/components/ui/PlanUpgradeGate';
import {
  DocumentTemplatePreview,
  type PreviewBrandingProps,
  type PreviewDocType,
} from '@/features/settings/DocumentTemplatePreview';
import { useAppStore } from '@/services/engine';
import { supabase } from '@/lib/supabase';
import { getPlanFeatures } from '@/utils/planFeatures';
import { toast } from 'sonner';

interface DocumentBrandingConfig {
  logo_url?: string;
  signature_url?: string;
  accent_color?: string;
  tagline?: string;
  footer_note?: string;
}

const DOC_TABS: { key: PreviewDocType; label: string }[] = [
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
  const planFeatures = getPlanFeatures(activeSub?.plan_code, activePlan, activeSub);
  const canEdit = hasPermission('manage_settings');

  const [brandingPreviewDoc, setBrandingPreviewDoc] = useState<PreviewDocType>('invoice');
  const [fullPreviewOpen, setFullPreviewOpen] = useState(false);
  const [savingBranding, setSavingBranding] = useState(false);

  const [branding, setBranding] = useState<DocumentBrandingConfig>({
    accent_color: '#047857',
    tagline: '',
    footer_note: '',
  });

  useEffect(() => {
    if (!supabase || !tenantId) return;
    let mounted = true;
    void supabase
      .from('business_settings')
      .select('document_branding')
      .eq('tenant_id', tenantId)
      .maybeSingle()
      .then(({ data }) => {
        if (!mounted) return;
        if (data?.document_branding && typeof data.document_branding === 'object') {
          setBranding((prev) => ({
            ...prev,
            ...(data.document_branding as DocumentBrandingConfig),
          }));
        }
      });
    return () => {
      mounted = false;
    };
  }, [tenantId]);

  const flattenToWhiteJpeg = (file: File, maxDim: number): Promise<string> =>
    new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas unavailable');
          // Paint solid white background so transparent PNGs never turn black in jsPDF
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(url);
          resolve(canvas.toDataURL('image/jpeg', 0.92));
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      img.onerror = (err) => {
        URL.revokeObjectURL(url);
        reject(err);
      };
      img.src = url;
    });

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
      const dataUrl = await flattenToWhiteJpeg(file, field === 'logo_url' ? 400 : 600);
      setBranding((prev) => ({ ...prev, [field]: dataUrl }));
      toast.success(
        field === 'logo_url'
          ? 'Logo loaded cleanly — click Save Branding'
          : 'Signature loaded cleanly — click Save Branding'
      );
    } catch {
      toast.error('Could not process image. Please try a PNG or JPG file.');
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
      useAppStore.setState((prev) => ({
        businessSettings: prev.businessSettings.map((bs) =>
          bs.tenant_id === tenantId ? { ...bs, document_branding: branding } : bs
        ),
      }));
      toast.success('Document branding saved! All PDFs will now reflect your custom branding.');
    } finally {
      setSavingBranding(false);
    }
  };

  const accent = branding.accent_color || '#047857';

  const previewBranding: PreviewBrandingProps = {
    businessName: tenant?.name ?? 'Your Business Name',
    gstin: tenant?.gstin,
    pan: tenant?.pan,
    address: tenant?.address,
    city: tenant?.city,
    state: tenant?.state,
    stateCode: tenant?.state_code,
    pinCode: tenant?.pin_code,
    phone: tenant?.mobile,
    email: tenant?.email,
    logoUrl: branding.logo_url,
    signatureUrl: branding.signature_url,
    tagline: branding.tagline,
    footerNote: branding.footer_note,
    accentColor: accent,
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0F172A] flex items-center gap-2">
          <Palette className="w-5 h-5 text-[#047857]" />
          Custom Logo &amp; Document Branding
        </h1>
        <p className="text-xs text-[#64748B]">
          Customize your logo, authorized signature, brand accent color, tagline &amp; footer note across Challans, Invoices, Notes, PO &amp; Ledger PDFs (Growth &amp; Business plans)
        </p>
      </div>

      {!planFeatures.customBranding ? (
        <Card className="p-2">
          <PlanUpgradeGate
            featureName="Custom Supplier Logo & Document Branding"
            description="Upload your company logo, authorized signature, brand accent color, and custom tagline across Challans, Invoices, Credit/Debit Notes, Purchase Orders, and Ledger Statements."
            requiredPlans="Growth & Business"
            currentPlanCode={activeSub?.plan_code ?? 'trial'}
            subscription={activeSub}
          />
        </Card>
      ) : (
        <Card className="p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-[#0F172A]">Branding Configuration</h2>
                <Badge variant="success">Growth &amp; Business Unlocked</Badge>
              </div>
              <p className="text-xs text-[#64748B] mt-0.5">
                Changes reflect immediately in the live A4 document preview on the right
              </p>
            </div>
            <Button size="sm" onClick={() => void handleSaveBranding()} disabled={savingBranding || !canEdit}>
              <Save className="w-3.5 h-3.5" />
              {savingBranding ? 'Saving...' : 'Save Branding'}
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Controls */}
            <div className="lg:col-span-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-3.5 space-y-2">
                  <Label className="mb-0">Company Logo</Label>
                  <div className="flex items-center gap-3">
                    {branding.logo_url ? (
                      <img
                        src={branding.logo_url}
                        alt="Logo"
                        className="h-12 w-12 rounded-lg object-contain border border-[#E2E8F0] bg-white p-1"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded-lg bg-white border border-[#E2E8F0] flex items-center justify-center text-[#94A3B8]">
                        <ImagePlus className="w-5 h-5" />
                      </div>
                    )}
                    <div className="flex flex-col gap-1">
                      <label className="cursor-pointer inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:underline">
                        Upload Logo
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => void handleImageUpload(e, 'logo_url')}
                        />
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
                      <img
                        src={branding.signature_url}
                        alt="Signature"
                        className="h-12 w-20 rounded-lg object-contain border border-[#E2E8F0] bg-white p-1"
                      />
                    ) : (
                      <div className="h-12 w-20 rounded-lg bg-white border border-[#E2E8F0] flex items-center justify-center text-[10px] text-[#94A3B8]">
                        No Sign
                      </div>
                    )}
                    <div className="flex flex-col gap-1">
                      <label className="cursor-pointer inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:underline">
                        Upload Sign
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => void handleImageUpload(e, 'signature_url')}
                        />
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
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/10"
                        style={{ backgroundColor: sw.hex }}
                      />
                      {sw.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label>Header Tagline (Optional)</Label>
                <Input
                  value={branding.tagline ?? ''}
                  onChange={(e) => setBranding((p) => ({ ...p, tagline: e.target.value }))}
                  placeholder="e.g. Fresh Produce & Dairy Partner"
                />
              </div>

              <div>
                <Label>Custom Footer Note (Optional)</Label>
                <Input
                  value={branding.footer_note ?? ''}
                  onChange={(e) => setBranding((p) => ({ ...p, footer_note: e.target.value }))}
                  placeholder="e.g. Thank you for your business!"
                />
              </div>
            </div>

            {/* Right: Exact Live A4 PDF Preview matching system output */}
            <div className="lg:col-span-7 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Live Branded PDF Preview (Exact System Layout)
                </p>
                <button
                  type="button"
                  onClick={() => setFullPreviewOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:underline"
                >
                  <Eye className="w-3.5 h-3.5" /> Full A4 Preview
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DOC_TABS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setBrandingPreviewDoc(t.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      brandingPreviewDoc === t.key
                        ? 'bg-[#047857] text-white'
                        : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="rounded-xl bg-[#F1F5F9] p-3 border border-[#E2E8F0] overflow-x-auto">
                <DocumentTemplatePreview
                  docType={brandingPreviewDoc}
                  branding={previewBranding}
                />
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Full-Size A4 Preview Modal */}
      <Modal
        open={fullPreviewOpen}
        onClose={() => setFullPreviewOpen(false)}
        title={`Live Branded PDF Preview — ${DOC_TABS.find((t) => t.key === brandingPreviewDoc)?.label ?? ''}`}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {DOC_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setBrandingPreviewDoc(t.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  brandingPreviewDoc === t.key
                    ? 'bg-[#047857] text-white'
                    : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="rounded-xl bg-[#F1F5F9] p-3 sm:p-5 border border-[#E2E8F0] overflow-x-auto">
            <DocumentTemplatePreview
              docType={brandingPreviewDoc}
              branding={previewBranding}
            />
          </div>
          <div className="flex justify-end pt-2 border-t border-[#E2E8F0]">
            <Button variant="outline" onClick={() => setFullPreviewOpen(false)}>
              Close Preview
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
