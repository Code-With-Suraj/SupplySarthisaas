import { useMemo, useState } from 'react';
import { Download, FileCode } from 'lucide-react';
import { Button, Card, Input, Label } from '@/components/ui/primitives';
import { PlanUpgradeGate } from '@/components/ui/PlanUpgradeGate';
import { useAppStore } from '@/services/engine';
import { generateTallyVouchersXML } from '@/services/documents';
import { getPlanFeatures } from '@/utils/planFeatures';
import { toast } from 'sonner';

export function TallyExportPage() {
  const { session, tenants, plans, subscriptions, businessSettings, invoices, payments, creditNotes, debitNotes, customers, updateBusinessSettings } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tenant = tenants.find((t) => t.id === tenantId)!;
  const settings = businessSettings.find((b) => b.tenant_id === tenantId)!;
  const activeSub = subscriptions.find((s) => s.tenant_id === tenantId);
  const activePlan = plans.find((p) => p.code === activeSub?.plan_code);
  const planFeatures = getPlanFeatures(activeSub?.plan_code, activePlan, activeSub);

  const [config, setConfig] = useState(settings.tally_config);

  const xml = useMemo(
    () =>
      generateTallyVouchersXML({
        tenant,
        settings: { ...settings, tally_config: config },
        invoices: invoices.filter((i) => i.tenant_id === tenantId).slice(0, 20),
        payments: payments.filter((p) => p.tenant_id === tenantId).slice(0, 20),
        creditNotes: creditNotes.filter((c) => c.tenant_id === tenantId),
        debitNotes: debitNotes.filter((d) => d.tenant_id === tenantId),
        customers: customers.filter((c) => c.tenant_id === tenantId),
      }),
    [tenant, settings, config, invoices, payments, creditNotes, debitNotes, customers, tenantId]
  );

  const handleDownload = () => {
    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SupplySarthi-Tally-${tenant.slug}.xml`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Tally XML downloaded');
  };

  if (!planFeatures.tallyExport) {
    return (
      <PlanUpgradeGate
        featureName="Tally XML Export"
        description="Export balanced Sales, Receipt, Credit Note, and Debit Note vouchers directly into TallyPrime / Tally.ERP 9 on Growth & Business plans."
        currentPlanCode={activeSub?.plan_code}
        subscription={activeSub}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Tally XML Accounting Export</h1>
          <p className="text-xs text-[#64748B]">Export balanced Sales & Receipt vouchers for TallyPrime / Tally.ERP 9</p>
        </div>
        <Button size="sm" onClick={handleDownload}>
          <Download className="w-3.5 h-3.5" /> Download Tally XML
        </Button>
      </div>

      <Card className="p-5 space-y-4">
        <h3 className="text-sm font-semibold">Ledger Name Mapping</h3>
        <div className="grid sm:grid-cols-3 gap-3">
          <div><Label>Sales Ledger</Label><Input value={config.salesLedger} onChange={(e) => setConfig({ ...config, salesLedger: e.target.value })} /></div>
          <div><Label>Output CGST Ledger</Label><Input value={config.cgstLedger} onChange={(e) => setConfig({ ...config, cgstLedger: e.target.value })} /></div>
          <div><Label>Output SGST Ledger</Label><Input value={config.sgstLedger} onChange={(e) => setConfig({ ...config, sgstLedger: e.target.value })} /></div>
          <div><Label>Output IGST Ledger</Label><Input value={config.igstLedger} onChange={(e) => setConfig({ ...config, igstLedger: e.target.value })} /></div>
          <div><Label>Bank Ledger</Label><Input value={config.bankLedger} onChange={(e) => setConfig({ ...config, bankLedger: e.target.value })} /></div>
          <div><Label>Cash Ledger</Label><Input value={config.cashLedger} onChange={(e) => setConfig({ ...config, cashLedger: e.target.value })} /></div>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            updateBusinessSettings(tenantId, { tally_config: config });
            toast.success('Tally ledger mapping saved');
          }}
        >
          Save Mapping
        </Button>
      </Card>

      <Card className="p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] mb-2">
          <FileCode className="w-4 h-4 text-[#15803D]" /> XML Preview
        </div>
        <pre className="p-3 rounded-lg bg-slate-950 text-emerald-300 text-[11px] overflow-x-auto max-h-72">{xml}</pre>
      </Card>
    </div>
  );
}
