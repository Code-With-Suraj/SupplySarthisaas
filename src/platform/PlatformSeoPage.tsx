import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Globe,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { BRAND } from '@/config/brand';
import {
  buildCoreEntityGraph,
  buildPublicPlanSummaries,
  generateLlmsTxt,
} from '@/config/publicSeoConfig';
import {
  getVerifiedSameAsList,
  useSeoStore,
} from '@/config/seoStore';
import { SEO_ARTICLES } from '@/marketing/ResourcesPage';
import { COMPARE_PAGES } from '@/pages/compare/compareData';
import { FEATURE_PAGES } from '@/pages/seo/featurePagesData';
import { INDUSTRY_PAGES } from '@/pages/seo/industryPagesData';
import { useAppStore } from '@/services/engine';

type TabKey = 'pages' | 'sync' | 'schema' | 'verification' | 'audit';

interface EditableRouteItem {
  path: string;
  label: string;
  group: string;
}

const ELIGIBLE_ROUTES: EditableRouteItem[] = [
  { path: '/', label: 'Homepage (English)', group: 'Core' },
  { path: '/hi', label: 'Homepage (Hindi)', group: 'Core' },
  { path: '/features', label: 'Features Hub', group: 'Core' },
  { path: '/how-it-works', label: 'How It Works', group: 'Core' },
  { path: '/solutions', label: 'Industry Solutions Hub', group: 'Core' },
  { path: '/pricing', label: 'Pricing Plans', group: 'Core' },
  { path: '/book-demo', label: 'Book a Demo', group: 'Core' },
  { path: '/about', label: 'About Us', group: 'Core' },
  { path: '/contact', label: 'Contact Us', group: 'Core' },
  { path: '/faq', label: 'FAQ', group: 'Core' },
  { path: '/tools', label: 'Free Tools & Templates Hub', group: 'Tools' },
  { path: '/tools/delivery-challan-generator', label: 'Delivery Challan Generator', group: 'Tools' },
  { path: '/tools/monthly-supply-billing-calculator', label: 'Monthly Billing Calculator', group: 'Tools' },
  { path: '/tools/customer-outstanding-calculator', label: 'Outstanding Calculator', group: 'Tools' },
  { path: '/tools/missed-billing-loss-calculator', label: 'Missed Billing Loss Calculator', group: 'Tools' },
  { path: '/compare', label: 'Comparisons Hub', group: 'Compare' },
  ...COMPARE_PAGES.map((c) => ({ path: c.path, label: `vs ${c.alternativeName}`, group: 'Compare' })),
  ...FEATURE_PAGES.map((f) => ({ path: f.path, label: f.h1.slice(0, 48), group: 'Features' })),
  ...INDUSTRY_PAGES.map((i) => ({ path: i.path, label: i.h1.slice(0, 48), group: 'Industries' })),
  { path: '/resources', label: 'Resources Hub', group: 'Resources' },
  ...SEO_ARTICLES.map((a) => ({ path: `/resources/${a.slug}`, label: a.title.slice(0, 48), group: 'Resources' })),
];

export function PlatformSeoPage() {
  const [tab, setTab] = useState<TabKey>('pages');
  const [selectedPath, setSelectedPath] = useState('/');
  const session = useAppStore((s) => s.session);
  const plans = useAppStore((s) => s.plans);
  const dataSource = useAppStore((s) => s.dataSource);
  const fetchPublicPlans = useAppStore((s) => s.fetchPublicPlans);

  const actor = session?.user.full_name ?? 'Super Admin';
  const {
    overrides,
    socialProfiles,
    verification,
    authorName,
    authorBio,
    lastLlmsRefreshAt,
    auditLogs,
    upsertPageOverride,
    removePageOverride,
    updateSocialProfiles,
    updateVerification,
    updateAuthor,
    recordLlmsRefresh,
  } = useSeoStore();

  const currentOverride = overrides[selectedPath];
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDesc, setDraftDesc] = useState('');
  const [draftNoindex, setDraftNoindex] = useState(false);

  const [draftSocial, setDraftSocial] = useState(socialProfiles);
  const [draftVerification, setDraftVerification] = useState(verification);
  const [draftAuthorName, setDraftAuthorName] = useState(authorName);
  const [draftAuthorBio, setDraftAuthorBio] = useState(authorBio);

  const publicPlans = useMemo(() => buildPublicPlanSummaries(plans), [plans]);
  const llmsPreview = useMemo(() => generateLlmsTxt(plans), [plans]);
  const schemaPreview = useMemo(
    () =>
      JSON.stringify(
        {
          '@context': 'https://schema.org',
          '@graph': buildCoreEntityGraph({
            plans,
            sameAs: getVerifiedSameAsList(socialProfiles),
            includeSoftware: true,
          }),
        },
        null,
        2
      ),
    [plans, socialProfiles]
  );

  function selectRoute(path: string) {
    setSelectedPath(path);
    const ov = overrides[path];
    setDraftTitle(ov?.title ?? '');
    setDraftDesc(ov?.description ?? '');
    setDraftNoindex(Boolean(ov?.noindex));
  }

  function handleSavePageSeo() {
    upsertPageOverride(
      selectedPath,
      {
        title: draftTitle,
        description: draftDesc,
        noindex: draftNoindex,
      },
      actor
    );
    toast.success(`Saved SEO override for ${selectedPath}`);
  }

  function handleCopy(text: string, label: string) {
    void navigator.clipboard?.writeText(text);
    toast.success(`${label} copied to clipboard`);
  }

  function handleDownloadLlms() {
    const blob = new Blob([llmsPreview], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'llms.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    recordLlmsRefresh(actor);
    toast.success('Downloaded synchronized llms.txt');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
            SEO &amp; GEO Management Center
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Manage public metadata, live pricing sync, llms.txt, structured data, and verification tags.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-3 py-1.5 text-xs font-semibold text-[#047857]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Protected routes locked to noindex
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-2">
        {[
          { key: 'pages' as const, label: 'Page SEO Manager' },
          { key: 'sync' as const, label: 'Pricing Sync & llms.txt' },
          { key: 'schema' as const, label: 'Schema & Author' },
          { key: 'verification' as const, label: 'Search Console & GA4' },
          { key: 'audit' as const, label: `Audit Log (${auditLogs.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === t.key
                ? 'bg-[#15803D] text-white'
                : 'bg-white border border-[#E2E8F0] text-[#334155] hover:bg-[#F8FAFC]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Page SEO Manager */}
      {tab === 'pages' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold text-[#0F172A]">
              Eligible Public Routes ({ELIGIBLE_ROUTES.length})
            </div>
            <div className="max-h-[460px] overflow-y-auto divide-y divide-[#F1F5F9]">
              {ELIGIBLE_ROUTES.map((r) => {
                const hasOverride = Boolean(overrides[r.path]);
                return (
                  <button
                    key={r.path}
                    type="button"
                    onClick={() => selectRoute(r.path)}
                    className={`w-full text-left px-4 py-2.5 text-xs transition-colors flex items-center justify-between gap-2 ${
                      selectedPath === r.path ? 'bg-[#ECFDF5] text-[#047857]' : 'hover:bg-[#F8FAFC] text-[#334155]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{r.label}</p>
                      <p className="text-[11px] text-[#64748B] truncate">{r.path}</p>
                    </div>
                    {hasOverride && (
                      <span className="shrink-0 rounded bg-[#047857]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#047857]">
                        Custom
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#64748B]">Editing Route</p>
                  <p className="font-mono text-sm font-bold text-[#0F172A]">{selectedPath}</p>
                </div>
                <a
                  href={selectedPath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:underline"
                >
                  Open <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              <label className="block text-xs font-semibold text-[#334155]">
                Meta Title Override ({draftTitle.length}/120)
                <input
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="Leave blank to use default page title"
                  className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A]"
                />
              </label>

              <label className="block text-xs font-semibold text-[#334155]">
                Meta Description Override ({draftDesc.length}/220)
                <textarea
                  rows={3}
                  value={draftDesc}
                  onChange={(e) => setDraftDesc(e.target.value)}
                  placeholder="Leave blank to use default page description"
                  className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A]"
                />
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155]">
                <input
                  type="checkbox"
                  checked={draftNoindex}
                  onChange={(e) => setDraftNoindex(e.target.checked)}
                  className="rounded border-[#CBD5E1] text-[#047857]"
                />
                Set <code className="bg-[#F1F5F9] px-1 rounded">noindex, nofollow</code> on this page
              </label>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleSavePageSeo}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Override
                </button>
                {currentOverride && (
                  <button
                    type="button"
                    onClick={() => {
                      removePageOverride(selectedPath, actor);
                      setDraftTitle('');
                      setDraftDesc('');
                      setDraftNoindex(false);
                      toast.success('Reset override to default');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] px-4 py-2 text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Default
                  </button>
                )}
              </div>
            </div>

            {/* SERP Preview */}
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Google Search Result Preview
              </p>
              <div className="rounded-lg bg-white border border-[#E2E8F0] p-4 space-y-1">
                <p className="text-xs text-[#475569] flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-[#047857]" />
                  {BRAND.siteUrl}{selectedPath === '/' ? '/' : selectedPath}
                </p>
                <p className="text-base font-semibold text-[#1D4ED8] leading-snug">
                  {draftTitle || `Default Page Title | ${BRAND.productName}`}
                </p>
                <p className="text-xs text-[#475569] leading-relaxed">
                  {draftDesc || 'Default page meta description will render here when no override is configured.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Pricing Sync & llms.txt */}
      {tab === 'sync' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#0F172A]">Live Public Pricing Synchronization</h2>
                <p className="text-xs text-[#64748B]">
                  Data source: <strong>{dataSource === 'supabase' ? 'Supabase Live' : 'Local Seed Fallback'}</strong> &middot; Last llms.txt refresh: {new Date(lastLlmsRefreshAt).toLocaleString('en-IN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  void fetchPublicPlans();
                  recordLlmsRefresh(actor);
                  toast.success('Refreshed public plan configuration');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh Sync
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {publicPlans.map((p) => (
                <div key={p.code} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#0F172A]">{p.name}</span>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#047857]" />
                  </div>
                  <p className="font-semibold text-[#047857]">
                    ₹{p.monthlyPriceInr.toLocaleString('en-IN')}/mo &middot; ₹{p.yearlyPriceInr.toLocaleString('en-IN')}/yr
                  </p>
                  <p className="text-[#475569]">
                    {p.maxCustomers} cust &middot; {p.maxMonthlyOrders.toLocaleString('en-IN')} ord &middot; {p.maxStaffSeats} seats
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#0F172A]">Synchronized llms.txt Preview</h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(llmsPreview, 'llms.txt')}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC]"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </button>
                <button
                  type="button"
                  onClick={handleDownloadLlms}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#047857] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#065F46]"
                >
                  <Download className="h-3.5 w-3.5" /> Download llms.txt
                </button>
              </div>
            </div>
            <pre className="max-h-80 overflow-auto rounded-lg bg-[#0F172A] p-4 text-[11px] leading-relaxed text-[#E2E8F0] whitespace-pre-wrap">
              {llmsPreview}
            </pre>
          </div>
        </div>
      )}

      {/* Tab 3: Schema & Author */}
      {tab === 'schema' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#0F172A]">Author &amp; Verified Social Profiles (sameAs)</h2>
            <label className="block text-xs font-semibold text-[#334155]">
              Default Article Author
              <input value={draftAuthorName} onChange={(e) => setDraftAuthorName(e.target.value)} className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm" />
            </label>
            <label className="block text-xs font-semibold text-[#334155]">
              Author Bio
              <textarea rows={3} value={draftAuthorBio} onChange={(e) => setDraftAuthorBio(e.target.value)} className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm" />
            </label>
            <button
              type="button"
              onClick={() => {
                updateAuthor(draftAuthorName, draftAuthorBio, actor);
                toast.success('Updated author profile');
              }}
              className="rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white"
            >
              Save Author Profile
            </button>

            <div className="border-t border-[#E2E8F0] pt-4 space-y-2.5">
              <p className="text-xs font-bold text-[#0F172A]">Official Social URLs (only https:// verified profiles)</p>
              {(['linkedin', 'youtube', 'instagram', 'x', 'facebook'] as const).map((k) => (
                <input
                  key={k}
                  placeholder={`https://${k === 'x' ? 'x.com' : `${k}.com`}/...`}
                  value={draftSocial[k] ?? ''}
                  onChange={(e) => setDraftSocial((p) => ({ ...p, [k]: e.target.value }))}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-xs"
                />
              ))}
              <button
                type="button"
                onClick={() => {
                  updateSocialProfiles(draftSocial, actor);
                  toast.success('Updated verified social profiles');
                }}
                className="rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white"
              >
                Save Social Profiles
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0F172A]">Live JSON-LD @graph Preview</h2>
              <button
                type="button"
                onClick={() => handleCopy(schemaPreview, 'JSON-LD Schema')}
                className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-xs font-semibold text-[#334155]"
              >
                <Copy className="h-3.5 w-3.5" /> Copy
              </button>
            </div>
            <pre className="max-h-[460px] overflow-auto rounded-lg bg-[#0F172A] p-4 text-[11px] leading-relaxed text-[#E2E8F0]">
              {schemaPreview}
            </pre>
          </div>
        </div>
      )}

      {/* Tab 4: Verification & Analytics */}
      {tab === 'verification' && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4 max-w-2xl">
          <h2 className="text-sm font-bold text-[#0F172A]">Search Console, Bing, GA4 &amp; IndexNow</h2>
          <p className="text-xs text-[#64748B]">
            Store only public verification codes or measurement IDs here. Never paste API secrets or private credentials.
          </p>
          <label className="block text-xs font-semibold text-[#334155]">
            Google Search Console Meta Content Token
            <input
              value={draftVerification.gscVerificationMeta ?? ''}
              onChange={(e) => setDraftVerification((p) => ({ ...p, gscVerificationMeta: e.target.value }))}
              placeholder="e.g. abc123..."
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
            />
          </label>
          <label className="block text-xs font-semibold text-[#334155]">
            Bing Webmaster Meta Token (msvalidate.01)
            <input
              value={draftVerification.bingVerificationMeta ?? ''}
              onChange={(e) => setDraftVerification((p) => ({ ...p, bingVerificationMeta: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
            />
          </label>
          <label className="block text-xs font-semibold text-[#334155]">
            GA4 Measurement ID
            <input
              value={draftVerification.ga4MeasurementId ?? ''}
              onChange={(e) => setDraftVerification((p) => ({ ...p, ga4MeasurementId: e.target.value }))}
              placeholder="G-XXXXXXXXXX"
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
            />
          </label>
          <label className="block text-xs font-semibold text-[#334155]">
            IndexNow Public Key
            <input
              value={draftVerification.indexNowKey ?? ''}
              onChange={(e) => setDraftVerification((p) => ({ ...p, indexNowKey: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              updateVerification(draftVerification, actor);
              toast.success('Updated public verification configuration');
            }}
            className="rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white"
          >
            Save Verification Settings
          </button>
        </div>
      )}

      {/* Tab 5: Audit Log */}
      {tab === 'audit' && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
              <tr>
                <th className="px-4 py-2.5 font-semibold text-[#334155]">Time</th>
                <th className="px-4 py-2.5 font-semibold text-[#334155]">Actor</th>
                <th className="px-4 py-2.5 font-semibold text-[#334155]">Action</th>
                <th className="px-4 py-2.5 font-semibold text-[#334155]">Target</th>
                <th className="px-4 py-2.5 font-semibold text-[#334155]">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-2.5 whitespace-nowrap text-[#64748B]">
                    {new Date(log.timestamp).toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-2.5 font-medium text-[#0F172A]">{log.actor}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-[#047857]">{log.action}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-[#334155]">{log.target}</td>
                  <td className="px-4 py-2.5 text-[#475569]">{log.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
