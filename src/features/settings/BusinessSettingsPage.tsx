import React, { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { Button, Card, Input, Label } from '@/components/ui/primitives';
import { useAppStore } from '@/services/engine';
import { toast } from 'sonner';

export function BusinessSettingsPage() {
  const { session, tenants, businessSettings, updateBusinessSettings, hasPermission } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tenant = tenants.find((t) => t.id === tenantId)!;
  const settings = businessSettings.find((b) => b.tenant_id === tenantId)!;

  const [form, setForm] = useState({
    invoice_prefix: settings.invoice_prefix,
    order_prefix: settings.order_prefix,
    challan_prefix: settings.challan_prefix,
    receipt_prefix: settings.receipt_prefix,
    order_cutoff_time: settings.order_cutoff_time,
    bank_name: settings.bank_name,
    bank_account_no: settings.bank_account_no,
    bank_ifsc: settings.bank_ifsc,
    upi_id: settings.upi_id,
    invoice_footer: settings.invoice_footer,
  });

  if (!hasPermission('manage_settings')) {
    return (
      <Card className="p-8 text-center">
        <ShieldAlert className="w-8 h-8 text-[#DC2626] mx-auto mb-2" />
        <h2 className="text-base font-bold">Access Denied</h2>
        <p className="text-xs text-[#64748B] mt-1">You do not have permission to modify business settings.</p>
      </Card>
    );
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateBusinessSettings(tenantId, form);
    toast.success('Business settings saved');
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-[#0F172A]">Business Settings</h1>
        <p className="text-xs text-[#64748B]">{tenant.name} • GSTIN: {tenant.gstin || 'Unregistered'}</p>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        <Card className="p-5 space-y-4">
          <h3 className="text-sm font-semibold">Document Prefixes & Order Cut-Off</h3>
          <div className="grid sm:grid-cols-3 gap-3">
            <div><Label>Invoice Prefix</Label><Input value={form.invoice_prefix} onChange={(e) => setForm({ ...form, invoice_prefix: e.target.value })} /></div>
            <div><Label>Order Prefix</Label><Input value={form.order_prefix} onChange={(e) => setForm({ ...form, order_prefix: e.target.value })} /></div>
            <div><Label>Challan Prefix</Label><Input value={form.challan_prefix} onChange={(e) => setForm({ ...form, challan_prefix: e.target.value })} /></div>
            <div><Label>Receipt Prefix</Label><Input value={form.receipt_prefix} onChange={(e) => setForm({ ...form, receipt_prefix: e.target.value })} /></div>
            <div><Label>Daily Order Cut-off Time</Label><Input type="time" value={form.order_cutoff_time} onChange={(e) => setForm({ ...form, order_cutoff_time: e.target.value })} /></div>
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <h3 className="text-sm font-semibold">Bank & UPI Details (Printed on Invoices)</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <div><Label>Bank Name</Label><Input value={form.bank_name} onChange={(e) => setForm({ ...form, bank_name: e.target.value })} /></div>
            <div><Label>Account Number</Label><Input value={form.bank_account_no} onChange={(e) => setForm({ ...form, bank_account_no: e.target.value })} /></div>
            <div><Label>IFSC Code</Label><Input value={form.bank_ifsc} onChange={(e) => setForm({ ...form, bank_ifsc: e.target.value })} /></div>
            <div><Label>UPI ID</Label><Input value={form.upi_id} onChange={(e) => setForm({ ...form, upi_id: e.target.value })} /></div>
            <div className="sm:col-span-2"><Label>Invoice Footer</Label><Input value={form.invoice_footer} onChange={(e) => setForm({ ...form, invoice_footer: e.target.value })} /></div>
          </div>
          <Button type="submit">Save Settings</Button>
        </Card>
      </form>
    </div>
  );
}

