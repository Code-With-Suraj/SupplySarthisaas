import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileJson,
  Lock,
  Unlock,
} from 'lucide-react';
import { Badge, Button, Card, Input, Label, Select } from '@/components/ui/primitives';
import { PlanUpgradeGate } from '@/components/ui/PlanUpgradeGate';
import { useAppStore } from '@/services/engine';
import { useAdvancedStore } from '@/services/advancedStore';
import { buildGSTR1Report, getBusinessDate } from '@/services/advancedRules';
import { downloadJSONFile, exportGSTR1Excel } from '@/services/advancedDocuments';
import { formatDateIN, formatINR, getFinancialYearCode } from '@/utils/formatters';
import { getPlanFeatures } from '@/utils/planFeatures';
import { toast } from 'sonner';

export function GSTR1ExportPage() {
  const { session, tenants, plans, subscriptions, customers, invoices, creditNotes, debitNotes } = useAppStore();
  const { gstr1PeriodLocks, toggleGSTR1PeriodLock, saveGSTR1Snapshot } = useAdvancedStore();

  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tenant = tenants.find((t) => t.id === tenantId)!;
  const sub = subscriptions.find((s) => s.tenant_id === tenantId);
  const plan = plans.find((p) => p.code === sub?.plan_code);
  const features = getPlanFeatures(sub?.plan_code, plan);

  const [taxPeriod, setTaxPeriod] = useState(getBusinessDate().slice(0, 7));
  const [b2clThreshold, setB2clThreshold] = useState(250000);
  const [hsnDigits, setHsnDigits] = useState<4 | 6>(4);
  const [sectionTab, setSectionTab] = useState<'validation' | 'b2b' | 'b2cs' | 'hsn12a' | 'hsn12b' | 'docs13'>('validation');

  const isLocked = gstr1PeriodLocks.some(
    (l) => l.tenant_id === tenantId && l.tax_period === taxPeriod && l.is_locked
  );

  const report = useMemo(
    () =>
      buildGSTR1Report({
        tenant,
        customers: customers.filter((c) => c.tenant_id === tenantId),
        invoices: invoices.filter((i) => i.tenant_id === tenantId),
        creditNotes: creditNotes.filter((c) => c.tenant_id === tenantId),
        debitNotes: debitNotes.filter((d) => d.tenant_id === tenantId),
        taxPeriod,
        b2clThreshold,
        requiredHsnDigits: hsnDigits,
      }),
    [tenant, customers, invoices, creditNotes, debitNotes, tenantId, taxPeriod, b2clThreshold, hsnDigits]
  );

  if (!features.gstr1Export) {
    return (
      <PlanUpgradeGate
        featureName="GSTR-1 Export & Validation"
        description="Generate accounting-grade GSTR-1 reports with bifurcated Table 12A/12B HSN summaries, Table 13 Documents Issued, Validation Center, GST JSON, and CA Review Excel."
        requiredPlans="Growth & Business"
        currentPlanCode={sub?.plan_code}
      />
    );
  }

  const blockingErrors = report.validationErrors.filter((e) => e.severity === 'error');

  const handleExportJSON = () => {
    if (blockingErrors.length > 0) {
      toast.error(`Cannot export filing JSON while ${blockingErrors.length} blocking error(s) remain. Fix them in Validation Center.`);
      setSectionTab('validation');
      return;
    }
    downloadJSONFile(report.gstJson, `GSTR1_${tenant.gstin || 'UNREG'}_${report.fp}.json`);
    saveGSTR1Snapshot({
      tenant_id: tenantId,
      tax_period: taxPeriod,
      financial_year: getFinancialYearCode(),
      status: 'exported',
      total_taxable_value: report.totals.taxableTurnover,
      total_tax: report.totals.totalTax,
      total_invoices: report.docsIssued.total,
      error_count: blockingErrors.length,
    });
    toast.success('GSTR-1 JSON exported. Note: Exporting JSON does NOT mark the return as filed.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-[#0F172A]">GSTR-1 Report &amp; Export</h1>
            <Badge variant={isLocked ? 'success' : 'info'}>{isLocked ? 'Period Locked' : 'Draft / Open'}</Badge>
          </div>
          <p className="text-xs text-[#64748B]">Table 4 (B2B) • Table 5 (B2CL) • Table 7 (B2CS) • Table 12A/12B (HSN B2B/B2C) • Table 13 (Documents Issued)</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => toggleGSTR1PeriodLock(tenantId, taxPeriod, session?.user.full_name ?? 'Owner', !isLocked)}
          >
            {isLocked ? <><Unlock className="w-3.5 h-3.5" /> Unlock Period</> : <><Lock className="w-3.5 h-3.5" /> Lock Period</>}
          </Button>
          <Button size="sm" variant="outline" onClick={() => void exportGSTR1Excel(report, customers)}>
            <Download className="w-3.5 h-3.5" /> CA Review Excel
          </Button>
          <Button size="sm" onClick={handleExportJSON}>
            <FileJson className="w-3.5 h-3.5" /> Export GST JSON
          </Button>
        </div>
      </div>

      {/* Period & Rule Config */}
      <Card className="p-4 grid sm:grid-cols-4 gap-3 items-end">
        <div>
          <Label>Tax Period (Month)</Label>
          <Input type="month" value={taxPeriod} onChange={(e) => setTaxPeriod(e.target.value)} className="h-9 text-xs" />
        </div>
        <div>
          <Label>B2CL Threshold (₹)</Label>
          <Input type="number" value={b2clThreshold} onChange={(e) => setB2clThreshold(Number(e.target.value) || 250000)} className="h-9 text-xs" />
        </div>
        <div>
          <Label>HSN Digits (AATO Rule)</Label>
          <Select value={String(hsnDigits)} onChange={(e) => setHsnDigits(Number(e.target.value) as 4 | 6)}>
            <option value="4">4 digits (AATO ≤ ₹5 Cr)</option>
            <option value="6">6 digits (AATO &gt; ₹5 Cr)</option>
          </Select>
        </div>
        <div className="flex items-center gap-2 pb-1">
          {blockingErrors.length > 0 ? (
            <Badge variant="danger"><AlertTriangle className="w-3 h-3 mr-1" /> {blockingErrors.length} Blocking Error(s)</Badge>
          ) : (
            <Badge variant="success"><CheckCircle2 className="w-3 h-3 mr-1" /> Ready for Export</Badge>
          )}
        </div>
      </Card>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        <Card className="p-3.5"><p className="text-[11px] text-[#64748B]">Outward Supplies</p><p className="text-lg font-bold tabular-nums">{formatINR(report.totals.totalOutwardSupplies)}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-[#64748B]">Taxable Turnover</p><p className="text-lg font-bold tabular-nums">{formatINR(report.totals.taxableTurnover)}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-[#64748B]">B2B Sales</p><p className="text-lg font-bold text-[#15803D] tabular-nums">{formatINR(report.totals.b2bSales)}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-[#64748B]">B2C (L + S)</p><p className="text-lg font-bold tabular-nums">{formatINR(report.totals.b2clSales + report.totals.b2csSales)}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-[#64748B]">Total Tax (C+S+I)</p><p className="text-lg font-bold text-[#2563EB] tabular-nums">{formatINR(report.totals.totalTax)}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-[#64748B]">Missing HSN</p><p className={`text-lg font-bold tabular-nums ${report.totals.missingHsnCount > 0 ? 'text-[#D97706]' : 'text-[#15803D]'}`}>{report.totals.missingHsnCount}</p></Card>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'validation', label: `Validation Center (${report.validationErrors.length})` },
          { id: 'b2b', label: `B2B (${report.b2b.length})` },
          { id: 'b2cs', label: `B2CL/B2CS (${report.b2cl.length + report.b2cs.length})` },
          { id: 'hsn12a', label: `HSN B2B 12A (${report.hsnB2B.length})` },
          { id: 'hsn12b', label: `HSN B2C 12B (${report.hsnB2C.length})` },
          { id: 'docs13', label: 'Documents Issued (13)' },
        ].map((t) => (
          <Button key={t.id} size="sm" variant={sectionTab === t.id ? 'primary' : 'outline'} onClick={() => setSectionTab(t.id as typeof sectionTab)}>
            {t.label}
          </Button>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          {sectionTab === 'validation' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr><th className="px-4 py-2.5">Severity</th><th className="px-4 py-2.5">Invoice</th><th className="px-4 py-2.5">Field</th><th className="px-4 py-2.5">Value</th><th className="px-4 py-2.5">Issue &amp; Fix</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {report.validationErrors.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-[#15803D] font-medium">All GST checks passed for {taxPeriod}!</td></tr>
                ) : (
                  report.validationErrors.map((e, i) => (
                    <tr key={i}>
                      <td className="px-4 py-2.5"><Badge variant={e.severity === 'error' ? 'danger' : 'warning'}>{e.severity}</Badge></td>
                      <td className="px-4 py-2.5 font-mono">{e.invoice_number}</td>
                      <td className="px-4 py-2.5 font-medium">{e.field}</td>
                      <td className="px-4 py-2.5 font-mono text-[#64748B]">{e.current_value}</td>
                      <td className="px-4 py-2.5">{e.description}<span className="block text-[10px] text-[#64748B]">{e.suggestion}</span></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {sectionTab === 'b2b' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr><th className="px-4 py-2.5">Invoice #</th><th className="px-4 py-2.5">Date</th><th className="px-4 py-2.5">Customer</th><th className="px-4 py-2.5">POS</th><th className="px-4 py-2.5 text-right">Taxable</th><th className="px-4 py-2.5 text-right">Total</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {report.b2b.length === 0 ? <tr><td colSpan={6} className="px-4 py-8 text-center text-[#64748B]">No B2B invoices in {taxPeriod}.</td></tr> : report.b2b.map((i) => (
                  <tr key={i.id}><td className="px-4 py-2.5 font-mono">{i.invoice_number}</td><td className="px-4 py-2.5">{formatDateIN(i.invoice_date)}</td><td className="px-4 py-2.5">{customers.find((c) => c.id === i.customer_id)?.business_name}</td><td className="px-4 py-2.5">{i.place_of_supply_code}</td><td className="px-4 py-2.5 text-right tabular-nums">{formatINR(i.taxable_amount)}</td><td className="px-4 py-2.5 text-right font-semibold tabular-nums">{formatINR(i.grand_total)}</td></tr>
                ))}
              </tbody>
            </table>
          )}

          {sectionTab === 'b2cs' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr><th className="px-4 py-2.5">Type</th><th className="px-4 py-2.5">Invoice #</th><th className="px-4 py-2.5">POS</th><th className="px-4 py-2.5 text-right">Taxable</th><th className="px-4 py-2.5 text-right">Total</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {[...report.b2cl.map((i) => ({ ...i, _grp: 'B2CL' })), ...report.b2cs.map((i) => ({ ...i, _grp: 'B2CS' }))].map((i) => (
                  <tr key={i.id}><td className="px-4 py-2.5"><Badge>{i._grp}</Badge></td><td className="px-4 py-2.5 font-mono">{i.invoice_number}</td><td className="px-4 py-2.5">{i.place_of_supply_code}</td><td className="px-4 py-2.5 text-right tabular-nums">{formatINR(i.taxable_amount)}</td><td className="px-4 py-2.5 text-right font-semibold tabular-nums">{formatINR(i.grand_total)}</td></tr>
                ))}
              </tbody>
            </table>
          )}

          {(sectionTab === 'hsn12a' || sectionTab === 'hsn12b') && (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr><th className="px-4 py-2.5">HSN/SAC</th><th className="px-4 py-2.5">Desc</th><th className="px-4 py-2.5">UQC</th><th className="px-4 py-2.5 text-right">Qty</th><th className="px-4 py-2.5 text-right">Taxable</th><th className="px-4 py-2.5 text-right">Rate</th><th className="px-4 py-2.5 text-right">Total Value</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {(sectionTab === 'hsn12a' ? report.hsnB2B : report.hsnB2C).map((h) => (
                  <tr key={`${h.hsn_sc}-${h.uqc}-${h.rt}`}>
                    <td className="px-4 py-2.5 font-mono font-medium">{h.hsn_sc}</td>
                    <td className="px-4 py-2.5">{h.desc}</td>
                    <td className="px-4 py-2.5">{h.uqc}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{h.qty}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatINR(h.txval)}</td>
                    <td className="px-4 py-2.5 text-right">{h.rt}%</td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{formatINR(h.val)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {sectionTab === 'docs13' && (
            <div className="p-5 grid sm:grid-cols-4 gap-4 text-xs">
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]"><p className="text-[#64748B]">From Serial</p><p className="font-mono font-bold mt-1">{report.docsIssued.from}</p></div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]"><p className="text-[#64748B]">To Serial</p><p className="font-mono font-bold mt-1">{report.docsIssued.to}</p></div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]"><p className="text-[#64748B]">Total Issued</p><p className="font-bold mt-1 text-lg">{report.docsIssued.total}</p></div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]"><p className="text-[#64748B]">Cancelled / Reversed</p><p className="font-bold mt-1 text-lg text-[#DC2626]">{report.docsIssued.cancelled}</p></div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

