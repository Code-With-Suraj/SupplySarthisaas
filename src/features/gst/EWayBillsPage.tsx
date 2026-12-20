import React, { useMemo, useState } from 'react';
import { ExternalLink, FileJson, Plus, ShieldAlert, Truck } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { PlanUpgradeGate } from '@/components/ui/PlanUpgradeGate';
import { useAppStore } from '@/services/engine';
import { useAdvancedStore } from '@/services/advancedStore';
import {
  buildEWayBillBulkJSON,
  getEWayBillThreshold,
  validateEWayBill,
} from '@/services/advancedRules';
import { downloadJSONFile } from '@/services/advancedDocuments';
import { EWayBill } from '@/types/database';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { getPlanFeatures } from '@/utils/planFeatures';
import { toast } from 'sonner';

export function EWayBillsPage() {
  const { session, tenants, plans, subscriptions, invoices, customers } = useAppStore();
  const { ewayBills, upsertEWayBill, updateEWayBillStatus } = useAdvancedStore();

  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tenant = tenants.find((t) => t.id === tenantId)!;
  const sub = subscriptions.find((s) => s.tenant_id === tenantId);
  const plan = plans.find((p) => p.code === sub?.plan_code);
  const features = getPlanFeatures(sub?.plan_code, plan);

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedInvId, setSelectedInvId] = useState('');
  const [fromPin, setFromPin] = useState(tenant?.pin_code || '110001');
  const [toPin, setToPin] = useState('');
  const [transportMode, setTransportMode] = useState<'1' | '2' | '3' | '4'>('1');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [transporterId, setTransporterId] = useState('');
  const [transporterName, setTransporterName] = useState('');
  const [distanceKm, setDistanceKm] = useState('25');
  const [extModalBill, setExtModalBill] = useState<EWayBill | null>(null);
  const [extNumber, setExtNumber] = useState('');

  const tInvoices = useMemo(
    () => invoices.filter((i) => i.tenant_id === tenantId && i.status !== 'reversed' && i.status !== 'draft'),
    [invoices, tenantId]
  );
  const tBills = useMemo(() => ewayBills.filter((b) => b.tenant_id === tenantId), [ewayBills, tenantId]);

  const eligibleInvoices = useMemo(() => {
    return tInvoices.filter((inv) => {
      const thresh = getEWayBillThreshold(tenant.state_code, inv.is_inter_state);
      return inv.grand_total > thresh;
    });
  }, [tInvoices, tenant.state_code]);

  if (!features.ewayBill) {
    return (
      <PlanUpgradeGate
        featureName="E-Way Bill Generation"
        description="Validate Part A/B rules, export NIC-compatible bulk JSON files for portal upload, and track E-Way Bill validity and expiry across your invoices."
        requiredPlans="Growth & Business"
        currentPlanCode={sub?.plan_code}
      />
    );
  }

  const openFromInvoice = (invId?: string) => {
    const chosen = tInvoices.find((i) => i.id === invId) ?? eligibleInvoices[0] ?? tInvoices[0];
    if (!chosen) {
      toast.error('Create a posted invoice first.');
      return;
    }
    const cust = customers.find((c) => c.id === chosen.customer_id);
    setSelectedInvId(chosen.id);
    setFromPin(tenant.pin_code || '110001');
    setToPin(cust?.pin_code || '');
    setVehicleNumber('');
    setTransporterId('');
    setTransporterName('');
    setCreateOpen(true);
  };

  const handleSaveDraft = (e: React.FormEvent) => {
    e.preventDefault();
    const inv = tInvoices.find((i) => i.id === selectedInvId);
    if (!inv) return;
    const cust = customers.find((c) => c.id === inv.customer_id);

    const draft: EWayBill = {
      id: `ewb-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: tenantId,
      source_type: 'invoice',
      source_id: inv.id,
      doc_number: inv.invoice_number,
      doc_date: inv.invoice_date,
      customer_id: inv.customer_id,
      supply_type: 'O',
      sub_supply_type: '1',
      doc_type: 'INV',
      supplier_gstin: tenant.gstin || undefined,
      recipient_gstin: cust?.gstin || 'URP',
      from_pincode: fromPin.trim(),
      to_pincode: toPin.trim(),
      transport_mode: transportMode,
      transporter_id: transporterId.trim() || undefined,
      transporter_name: transporterName.trim() || undefined,
      vehicle_number: vehicleNumber.trim().replace(/\s+/g, '').toUpperCase() || undefined,
      vehicle_type: 'R',
      distance_km: Number(distanceKm) || 0,
      total_value: inv.grand_total,
      status: 'ready',
      verification_source: 'portal_assisted',
      created_at: new Date().toISOString(),
    };

    const errors = validateEWayBill(draft);
    if (errors.length > 0) {
      toast.error(errors[0]);
      upsertEWayBill({ ...draft, status: 'validation_failed' });
      return;
    }

    upsertEWayBill(draft);
    toast.success('E-Way Bill validated and ready for NIC portal JSON export.');
    setCreateOpen(false);
  };

  const handleBulkExport = () => {
    const ready = tBills.filter((b) => b.status === 'ready');
    if (!ready.length) {
      toast.error('No validated E-Way Bills ready for export.');
      return;
    }
    const payload = buildEWayBillBulkJSON(ready, tenant, customers, invoices);
    downloadJSONFile(payload, `EWayBill-Bulk-${new Date().toISOString().slice(0, 10)}.json`);
    toast.success(`Exported ${ready.length} E-Way Bill(s) in NIC bulk JSON format.`);
  };

  const handleRecordExternal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!extModalBill || !extNumber.trim()) return;
    updateEWayBillStatus(extModalBill.id, 'externally_recorded', {
      ewb_number: extNumber.trim(),
      ewb_date: new Date().toISOString(),
      verification_source: 'external_entry',
    });
    toast.success('Official E-Way Bill number recorded (external entry).');
    setExtModalBill(null);
    setExtNumber('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">E-Way Bill Management</h1>
          <p className="text-xs text-[#64748B]">Rule 138 validation • Inter-state threshold ₹50,000 • Portal-assisted NIC bulk JSON export</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="warning"><ShieldAlert className="w-3 h-3 mr-1" /> Mode B: Portal-Assisted (API Integration Required)</Badge>
          <a href="https://ewaybillgst.gov.in/" target="_blank" rel="noreferrer">
            <Button size="sm" variant="outline"><ExternalLink className="w-3.5 h-3.5" /> Official Portal</Button>
          </a>
          <Button size="sm" variant="outline" onClick={handleBulkExport}><FileJson className="w-3.5 h-3.5" /> Export Bulk JSON</Button>
          <Button size="sm" onClick={() => openFromInvoice()}><Plus className="w-3.5 h-3.5" /> Generate E-Way Bill</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-3.5"><p className="text-[11px] text-[#64748B]">Eligible Invoices</p><p className="text-xl font-bold tabular-nums">{eligibleInvoices.length}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-[#64748B]">Ready for Upload</p><p className="text-xl font-bold text-[#2563EB] tabular-nums">{tBills.filter((b) => b.status === 'ready').length}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-[#64748B]">Externally Recorded</p><p className="text-xl font-bold text-[#15803D] tabular-nums">{tBills.filter((b) => b.status === 'externally_recorded').length}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-[#64748B]">Validation Failed</p><p className="text-xl font-bold text-[#DC2626] tabular-nums">{tBills.filter((b) => b.status === 'validation_failed').length}</p></Card>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3">Document #</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">EWB Number</th>
                <th className="px-4 py-3">Vehicle / Mode</th>
                <th className="px-4 py-3 text-right">Value</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {tBills.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-[#64748B]">No E-Way Bills created yet. Click <strong>Generate E-Way Bill</strong> to prepare one from any invoice.</td></tr>
              ) : (
                tBills.map((b) => (
                  <tr key={b.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-mono font-medium">{b.doc_number} <span className="text-[#94A3B8]">({formatDateIN(b.doc_date)})</span></td>
                    <td className="px-4 py-3">{customers.find((c) => c.id === b.customer_id)?.business_name ?? 'Customer'}</td>
                    <td className="px-4 py-3 font-mono">{b.ewb_number ?? '—'}</td>
                    <td className="px-4 py-3"><Truck className="w-3 h-3 inline mr-1" />{b.vehicle_number ?? b.transporter_name ?? '—'}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-semibold">{formatINR(b.total_value)}</td>
                    <td className="px-4 py-3">
                      <Badge variant={b.status === 'externally_recorded' || b.status === 'generated' ? 'success' : b.status === 'validation_failed' ? 'danger' : 'info'}>
                        {b.status.replace(/_/g, ' ')}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-[#64748B] capitalize">{b.verification_source.replace(/_/g, ' ')}</td>
                    <td className="px-4 py-3 text-right">
                      {b.status === 'ready' && (
                        <Button size="sm" variant="outline" onClick={() => { setExtModalBill(b); setExtNumber(''); }}>
                          Record EWB #
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Prepare E-Way Bill (Part A & B)" maxWidth="max-w-lg">
        <form onSubmit={handleSaveDraft} className="space-y-3">
          <div>
            <Label>Source Invoice *</Label>
            <Select value={selectedInvId} onChange={(e) => setSelectedInvId(e.target.value)}>
              {tInvoices.map((i) => (
                <option key={i.id} value={i.id}>{i.invoice_number} — {formatINR(i.grand_total)}</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>From PIN *</Label><Input value={fromPin} onChange={(e) => setFromPin(e.target.value)} maxLength={6} required /></div>
            <div><Label>To PIN *</Label><Input value={toPin} onChange={(e) => setToPin(e.target.value)} maxLength={6} required /></div>
            <div>
              <Label>Transport Mode</Label>
              <Select value={transportMode} onChange={(e) => setTransportMode(e.target.value as '1' | '2' | '3' | '4')}>
                <option value="1">1 — Road</option>
                <option value="2">2 — Rail</option>
                <option value="3">3 — Air</option>
                <option value="4">4 — Ship</option>
              </Select>
            </div>
            <div><Label>Approx. Distance (km) *</Label><Input type="number" min="0" max="4000" value={distanceKm} onChange={(e) => setDistanceKm(e.target.value)} required /></div>
            <div><Label>Vehicle Number</Label><Input value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())} placeholder="DL01AB1234" /></div>
            <div><Label>Transporter ID (GSTIN)</Label><Input value={transporterId} onChange={(e) => setTransporterId(e.target.value.toUpperCase())} placeholder="Optional" /></div>
          </div>
          <div><Label>Transporter Name</Label><Input value={transporterName} onChange={(e) => setTransporterName(e.target.value)} placeholder="Optional" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Validate &amp; Save Ready</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(extModalBill)} onClose={() => setExtModalBill(null)} title="Record Official E-Way Bill Number" maxWidth="max-w-sm">
        <form onSubmit={handleRecordExternal} className="space-y-3">
          <p className="text-xs text-[#64748B]">
            After uploading the bulk JSON on <strong>ewaybillgst.gov.in</strong>, enter the official 12-digit E-Way Bill number here. It will be stored as <em>external_entry</em>.
          </p>
          <div>
            <Label>Official E-Way Bill Number *</Label>
            <Input value={extNumber} onChange={(e) => setExtNumber(e.target.value)} placeholder="12-digit EWB No." required />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setExtModalBill(null)}>Cancel</Button>
            <Button type="submit">Save Number</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

