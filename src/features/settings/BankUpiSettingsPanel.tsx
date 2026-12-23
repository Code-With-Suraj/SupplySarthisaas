import React, { useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Landmark,
  Pencil,
  Plus,
  QrCode,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { BankAccount, UpiAccount } from '@/types/database';
import { toast } from 'sonner';

interface BankUpiSettingsPanelProps {
  bankAccounts: BankAccount[];
  upiAccounts: UpiAccount[];
  onChangeBanks: (next: BankAccount[]) => void;
  onChangeUpis: (next: UpiAccount[]) => void;
  onPersistImmediately?: (nextBanks: BankAccount[], nextUpis: UpiAccount[]) => void;
}

export function BankUpiSettingsPanel({
  bankAccounts,
  upiAccounts,
  onChangeBanks,
  onChangeUpis,
  onPersistImmediately,
}: BankUpiSettingsPanelProps) {
  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [editingBankId, setEditingBankId] = useState<string | null>(null);
  const [bankForm, setBankForm] = useState({
    bank_name: '',
    account_name: '',
    account_number: '',
    ifsc_code: '',
    branch: '',
    account_type: 'current' as BankAccount['account_type'],
    is_default_invoice: false,
  });

  const [upiModalOpen, setUpiModalOpen] = useState(false);
  const [editingUpiId, setEditingUpiId] = useState<string | null>(null);
  const [upiForm, setUpiForm] = useState({
    label: '',
    upi_id: '',
    linked_bank_name: '',
    is_default_invoice: false,
  });

  const defaultBank = bankAccounts.find((b) => b.is_default_invoice && b.is_active) ?? bankAccounts[0];
  const defaultUpi = upiAccounts.find((u) => u.is_default_invoice && u.is_active) ?? upiAccounts[0];

  const openAddBank = () => {
    setEditingBankId(null);
    setBankForm({
      bank_name: '',
      account_name: '',
      account_number: '',
      ifsc_code: '',
      branch: '',
      account_type: 'current',
      is_default_invoice: bankAccounts.length === 0,
    });
    setBankModalOpen(true);
  };

  const openEditBank = (b: BankAccount) => {
    setEditingBankId(b.id);
    setBankForm({
      bank_name: b.bank_name,
      account_name: b.account_name,
      account_number: b.account_number,
      ifsc_code: b.ifsc_code,
      branch: b.branch ?? '',
      account_type: b.account_type,
      is_default_invoice: b.is_default_invoice,
    });
    setBankModalOpen(true);
  };

  const handleSaveBank = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankForm.bank_name.trim() || !bankForm.account_number.trim() || !bankForm.ifsc_code.trim()) {
      toast.error('Bank name, Account number, and IFSC code are required.');
      return;
    }

    const shouldBeDefault = bankForm.is_default_invoice || bankAccounts.length === 0;
    let next: BankAccount[];
    if (editingBankId) {
      next = bankAccounts.map((b) => {
        if (b.id === editingBankId) {
          return {
            ...b,
            bank_name: bankForm.bank_name.trim(),
            account_name: bankForm.account_name.trim(),
            account_number: bankForm.account_number.trim(),
            ifsc_code: bankForm.ifsc_code.trim().toUpperCase(),
            branch: bankForm.branch.trim() || undefined,
            account_type: bankForm.account_type,
            is_default_invoice: shouldBeDefault,
          };
        }
        return shouldBeDefault ? { ...b, is_default_invoice: false } : b;
      });
    } else {
      const created: BankAccount = {
        id: `bank-${crypto.randomUUID().slice(0, 8)}`,
        bank_name: bankForm.bank_name.trim(),
        account_name: bankForm.account_name.trim(),
        account_number: bankForm.account_number.trim(),
        ifsc_code: bankForm.ifsc_code.trim().toUpperCase(),
        branch: bankForm.branch.trim() || undefined,
        account_type: bankForm.account_type,
        is_default_invoice: shouldBeDefault,
        is_active: true,
      };
      next = [...(shouldBeDefault ? bankAccounts.map((b) => ({ ...b, is_default_invoice: false })) : bankAccounts), created];
    }

    onChangeBanks(next);
    onPersistImmediately?.(next, upiAccounts);
    setBankModalOpen(false);
    toast.success(editingBankId ? 'Bank account updated' : 'Bank account added');
  };

  const setDefaultBank = (id: string) => {
    const next = bankAccounts.map((b) => ({ ...b, is_default_invoice: b.id === id }));
    onChangeBanks(next);
    onPersistImmediately?.(next, upiAccounts);
    toast.success('Default invoice bank account updated');
  };

  const deleteBank = (id: string) => {
    if (!window.confirm('Remove this bank account?')) return;
    let next = bankAccounts.filter((b) => b.id !== id);
    if (next.length > 0 && !next.some((b) => b.is_default_invoice)) {
      next = next.map((b, idx) => (idx === 0 ? { ...b, is_default_invoice: true } : b));
    }
    onChangeBanks(next);
    onPersistImmediately?.(next, upiAccounts);
    toast.info('Bank account removed');
  };

  const openAddUpi = () => {
    setEditingUpiId(null);
    setUpiForm({
      label: '',
      upi_id: '',
      linked_bank_name: defaultBank?.bank_name ?? '',
      is_default_invoice: upiAccounts.length === 0,
    });
    setUpiModalOpen(true);
  };

  const openEditUpi = (u: UpiAccount) => {
    setEditingUpiId(u.id);
    setUpiForm({
      label: u.label,
      upi_id: u.upi_id,
      linked_bank_name: u.linked_bank_name ?? '',
      is_default_invoice: u.is_default_invoice,
    });
    setUpiModalOpen(true);
  };

  const handleSaveUpi = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUpi = upiForm.upi_id.trim();
    if (!cleanUpi || !cleanUpi.includes('@')) {
      toast.error('Please enter a valid UPI ID (e.g. business@hdfcbank).');
      return;
    }

    const shouldBeDefault = upiForm.is_default_invoice || upiAccounts.length === 0;
    let next: UpiAccount[];
    if (editingUpiId) {
      next = upiAccounts.map((u) => {
        if (u.id === editingUpiId) {
          return {
            ...u,
            label: upiForm.label.trim() || 'Primary UPI',
            upi_id: cleanUpi,
            linked_bank_name: upiForm.linked_bank_name.trim() || undefined,
            is_default_invoice: shouldBeDefault,
          };
        }
        return shouldBeDefault ? { ...u, is_default_invoice: false } : u;
      });
    } else {
      const created: UpiAccount = {
        id: `upi-${crypto.randomUUID().slice(0, 8)}`,
        label: upiForm.label.trim() || `UPI ${upiAccounts.length + 1}`,
        upi_id: cleanUpi,
        linked_bank_name: upiForm.linked_bank_name.trim() || undefined,
        is_default_invoice: shouldBeDefault,
        is_active: true,
      };
      next = [...(shouldBeDefault ? upiAccounts.map((u) => ({ ...u, is_default_invoice: false })) : upiAccounts), created];
    }

    onChangeUpis(next);
    onPersistImmediately?.(bankAccounts, next);
    setUpiModalOpen(false);
    toast.success(editingUpiId ? 'UPI ID updated' : 'UPI ID added');
  };

  const setDefaultUpi = (id: string) => {
    const next = upiAccounts.map((u) => ({ ...u, is_default_invoice: u.id === id }));
    onChangeUpis(next);
    onPersistImmediately?.(bankAccounts, next);
    toast.success('Default invoice UPI ID updated');
  };

  const deleteUpi = (id: string) => {
    if (!window.confirm('Remove this UPI ID?')) return;
    let next = upiAccounts.filter((u) => u.id !== id);
    if (next.length > 0 && !next.some((u) => u.is_default_invoice)) {
      next = next.map((u, idx) => (idx === 0 ? { ...u, is_default_invoice: true } : u));
    }
    onChangeUpis(next);
    onPersistImmediately?.(bankAccounts, next);
    toast.info('UPI ID removed');
  };

  return (
    <div className="space-y-5">
      {/* Live Invoice Payment Preview Card */}
      <Card className="p-4 sm:p-5 bg-gradient-to-br from-[#F0FDF4] via-white to-[#F8FAFC] border-emerald-200">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge variant="success" className="text-[10px]">
                Live Invoice Preview
              </Badge>
              <span className="text-[11px] font-medium text-[#64748B]">Shown on printed GST Invoices</span>
            </div>
            <p className="text-sm font-bold text-[#0F172A] pt-1">
              {defaultBank ? `${defaultBank.bank_name} (${defaultBank.account_type.toUpperCase()})` : 'No Bank Selected'}
            </p>
            {defaultBank ? (
              <p className="text-xs text-[#334155] font-mono">
                A/c: {defaultBank.account_number} &bull; IFSC: {defaultBank.ifsc_code}
                {defaultBank.branch ? ` • ${defaultBank.branch}` : ''}
              </p>
            ) : (
              <p className="text-xs text-[#64748B]">Add a bank account below to display it on invoices.</p>
            )}
          </div>
          <div className="flex items-center gap-2.5 rounded-xl bg-white border border-[#E2E8F0] px-3 py-2 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-[#15803D] flex items-center justify-center">
              <QrCode className="w-4 h-4" />
            </div>
            <div className="text-left">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">Invoice UPI ID</p>
              <p className="text-xs font-mono font-bold text-[#0F172A]">
                {defaultUpi ? defaultUpi.upi_id : 'Not configured'}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Bank Accounts Section */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
              <Landmark className="w-4 h-4 text-[#15803D]" /> Bank Accounts ({bankAccounts.length})
            </h3>
            <p className="text-[11px] text-[#64748B] mt-0.5">
              Add multiple bank accounts for BRS &amp; collections, and select which one prints on invoices.
            </p>
          </div>
          <Button type="button" size="sm" onClick={openAddBank}>
            <Plus className="w-3.5 h-3.5" /> Add Bank
          </Button>
        </div>

        {bankAccounts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] p-6 text-center text-xs text-[#64748B]">
            No bank accounts added yet. Click <strong>Add Bank</strong> to add your first account.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {bankAccounts.map((b) => (
              <div
                key={b.id}
                className={`rounded-2xl border p-4 space-y-2.5 transition-all ${
                  b.is_default_invoice
                    ? 'border-[#15803D] bg-emerald-50/30 shadow-sm'
                    : 'border-[#E2E8F0] bg-white hover:border-emerald-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0F172A] truncate">{b.bank_name}</p>
                    <p className="text-[11px] text-[#64748B] truncate">
                      {b.account_name || 'Current Account'} &bull; {b.account_type.toUpperCase()}
                    </p>
                  </div>
                  {b.is_default_invoice && (
                    <Badge variant="success" className="text-[10px] shrink-0">
                      <CheckCircle2 className="w-3 h-3 mr-1" /> Invoice
                    </Badge>
                  )}
                </div>
                <div className="text-xs font-mono text-[#334155] space-y-0.5 bg-[#F8FAFC] rounded-lg px-2.5 py-2 border border-[#F1F5F9]">
                  <p>A/c: {b.account_number}</p>
                  <p>
                    IFSC: {b.ifsc_code}
                    {b.branch ? ` • ${b.branch}` : ''}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  {!b.is_default_invoice ? (
                    <button
                      type="button"
                      onClick={() => setDefaultBank(b.id)}
                      className="text-xs font-semibold text-[#15803D] hover:underline"
                    >
                      Set for Invoice
                    </button>
                  ) : (
                    <span className="text-[11px] font-medium text-[#15803D]">Default on invoices</span>
                  )}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditBank(b)}
                      aria-label="Edit bank account"
                      className="p-1.5 rounded-lg text-[#475569] hover:bg-[#F1F5F9]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteBank(b.id)}
                      aria-label="Delete bank account"
                      className="p-1.5 rounded-lg text-[#DC2626] hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* UPI IDs Section */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#15803D]" /> UPI IDs ({upiAccounts.length})
            </h3>
            <p className="text-[11px] text-[#64748B] mt-0.5">
              Save multiple UPI handles and choose the primary UPI ID displayed on GST invoices.
            </p>
          </div>
          <Button type="button" size="sm" onClick={openAddUpi}>
            <Plus className="w-3.5 h-3.5" /> Add UPI
          </Button>
        </div>

        {upiAccounts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] p-6 text-center text-xs text-[#64748B]">
            No UPI IDs added yet. Click <strong>Add UPI</strong> to add one.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {upiAccounts.map((u) => (
              <div
                key={u.id}
                className={`rounded-2xl border p-4 space-y-2 transition-all ${
                  u.is_default_invoice
                    ? 'border-[#15803D] bg-emerald-50/30 shadow-sm'
                    : 'border-[#E2E8F0] bg-white hover:border-emerald-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0F172A] truncate">{u.label}</p>
                    <p className="text-xs font-mono text-[#15803D] truncate">{u.upi_id}</p>
                    {u.linked_bank_name && (
                      <p className="text-[10px] text-[#64748B] mt-0.5">Linked: {u.linked_bank_name}</p>
                    )}
                  </div>
                  {u.is_default_invoice && (
                    <Badge variant="success" className="text-[10px] shrink-0">
                      <CheckCircle2 className="w-3 h-3 mr-1" /> Invoice
                    </Badge>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#F1F5F9]">
                  {!u.is_default_invoice ? (
                    <button
                      type="button"
                      onClick={() => setDefaultUpi(u.id)}
                      className="text-xs font-semibold text-[#15803D] hover:underline"
                    >
                      Set for Invoice
                    </button>
                  ) : (
                    <span className="text-[11px] font-medium text-[#15803D]">Default on invoices</span>
                  )}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditUpi(u)}
                      aria-label="Edit UPI ID"
                      className="p-1.5 rounded-lg text-[#475569] hover:bg-[#F1F5F9]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteUpi(u.id)}
                      aria-label="Delete UPI ID"
                      className="p-1.5 rounded-lg text-[#DC2626] hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Add / Edit Bank Account Modal */}
      <Modal
        open={bankModalOpen}
        onClose={() => setBankModalOpen(false)}
        title={editingBankId ? 'Edit Bank Account' : 'Add Bank Account'}
      >
        <form onSubmit={handleSaveBank} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Bank Name *</Label>
              <Input
                required
                value={bankForm.bank_name}
                onChange={(e) => setBankForm({ ...bankForm, bank_name: e.target.value })}
                placeholder="HDFC Bank"
              />
            </div>
            <div>
              <Label>Account Type</Label>
              <Select
                value={bankForm.account_type}
                onChange={(e) =>
                  setBankForm({ ...bankForm, account_type: e.target.value as BankAccount['account_type'] })
                }
              >
                <option value="current">Current Account</option>
                <option value="savings">Savings Account</option>
                <option value="od_cc">OD / CC Account</option>
              </Select>
            </div>
          </div>
          <div>
            <Label>Account Holder Name</Label>
            <Input
              value={bankForm.account_name}
              onChange={(e) => setBankForm({ ...bankForm, account_name: e.target.value })}
              placeholder="e.g. Apex Infra Supplies Pvt Ltd"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Account Number *</Label>
              <Input
                required
                value={bankForm.account_number}
                onChange={(e) => setBankForm({ ...bankForm, account_number: e.target.value })}
                placeholder="50200012345678"
              />
            </div>
            <div>
              <Label>IFSC Code *</Label>
              <Input
                required
                value={bankForm.ifsc_code}
                onChange={(e) => setBankForm({ ...bankForm, ifsc_code: e.target.value.toUpperCase() })}
                placeholder="HDFC0001234"
              />
            </div>
          </div>
          <div>
            <Label>Branch</Label>
            <Input
              value={bankForm.branch}
              onChange={(e) => setBankForm({ ...bankForm, branch: e.target.value })}
              placeholder="Noida Sector 18"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-[#334155] pt-1">
            <input
              type="checkbox"
              checked={bankForm.is_default_invoice}
              onChange={(e) => setBankForm({ ...bankForm, is_default_invoice: e.target.checked })}
              className="rounded accent-[#15803D]"
            />
            Show this bank account on GST Invoices by default
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setBankModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingBankId ? 'Update Bank' : 'Add Bank'}</Button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit UPI Modal */}
      <Modal
        open={upiModalOpen}
        onClose={() => setUpiModalOpen(false)}
        title={editingUpiId ? 'Edit UPI ID' : 'Add UPI ID'}
      >
        <form onSubmit={handleSaveUpi} className="space-y-3">
          <div>
            <Label>Label / Purpose *</Label>
            <Input
              required
              value={upiForm.label}
              onChange={(e) => setUpiForm({ ...upiForm, label: e.target.value })}
              placeholder="e.g. Primary Sales UPI"
            />
          </div>
          <div>
            <Label>UPI ID (VPA) *</Label>
            <Input
              required
              value={upiForm.upi_id}
              onChange={(e) => setUpiForm({ ...upiForm, upi_id: e.target.value })}
              placeholder="business@hdfcbank"
            />
          </div>
          <div>
            <Label>Linked Bank Name (Optional)</Label>
            <Input
              value={upiForm.linked_bank_name}
              onChange={(e) => setUpiForm({ ...upiForm, linked_bank_name: e.target.value })}
              placeholder="e.g. HDFC Bank"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-[#334155] pt-1">
            <input
              type="checkbox"
              checked={upiForm.is_default_invoice}
              onChange={(e) => setUpiForm({ ...upiForm, is_default_invoice: e.target.checked })}
              className="rounded accent-[#15803D]"
            />
            Show this UPI ID on GST Invoices by default
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setUpiModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingUpiId ? 'Update UPI' : 'Add UPI'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
