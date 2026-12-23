import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Landmark,
  Plus,
  Scale,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { PlanUpgradeGate } from '@/components/ui/PlanUpgradeGate';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { sbCreateBrsEntry, sbDeleteBrsEntry, sbFetchBrsEntries, sbUpdateBrsEntry } from '@/services/supabaseSync';
import { BRSEntry, BRSEntryType } from '@/types/database';
import { formatDateIN, formatINR, round2 } from '@/utils/formatters';
import { getPlanFeatures } from '@/utils/planFeatures';
import { exportToExcel } from '@/services/documents';
import { toast } from 'sonner';

type BrsFilter = 'all' | 'unreconciled' | 'cheques' | 'manual' | 'reconciled';

const ENTRY_TYPE_META: Record<BRSEntryType, { label: string; defaultDir: 'add' | 'less' }> = {
  unpresented_cheque: { label: 'Cheque Issued (Unpresented)', defaultDir: 'add' },
  direct_credit: { label: 'Direct Credit in Bank', defaultDir: 'add' },
  interest: { label: 'Bank Interest Credited', defaultDir: 'add' },
  uncredited_deposit: { label: 'Deposit Not Yet Cleared', defaultDir: 'less' },
  bank_charge: { label: 'Bank Charges / Fees', defaultDir: 'less' },
  direct_debit: { label: 'Direct Debit / ECS', defaultDir: 'less' },
  error_adjustment: { label: 'Error / Timing Adjustment', defaultDir: 'add' },
};

export function BrsReconciliationPage() {
  const {
    session,
    dataSource,
    plans,
    subscriptions,
    businessSettings,
    payments,
    customers,
  } = useAppStore();

  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const activeSub = subscriptions.find((s) => s.tenant_id === tenantId);
  const activePlan = plans.find((p) => p.code === activeSub?.plan_code);
  const features = getPlanFeatures(activeSub?.plan_code, activePlan);
  const settings = businessSettings.find((b) => b.tenant_id === tenantId);

  const bankOptions = useMemo(() => {
    if (settings?.bank_accounts && settings.bank_accounts.length > 0) {
      return settings.bank_accounts.map((b) => ({
        id: b.id,
        label: `${b.bank_name} — ••••${b.account_number.slice(-4)}`,
        bankName: b.bank_name,
      }));
    }
    if (settings?.bank_name) {
      return [
        {
          id: 'default',
          label: `${settings.bank_name}${settings.bank_account_no ? ` — ••••${settings.bank_account_no.slice(-4)}` : ''}`,
          bankName: settings.bank_name,
        },
      ];
    }
    return [{ id: 'default', label: 'Primary Bank Account', bankName: 'Primary Bank' }];
  }, [settings]);

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [selectedBankId, setSelectedBankId] = useState<string>(bankOptions[0]?.id ?? 'default');
  const [asOfDate, setAsOfDate] = useState(today);
  const [filter, setFilter] = useState<BrsFilter>('all');
  const [statementBalanceInput, setStatementBalanceInput] = useState('');
  const [bookBalanceOverride, setBookBalanceOverride] = useState('');

  const [entries, setEntries] = useState<BRSEntry[]>([]);
  const [loading, setLoading] = useState(false);

  // Add Entry Modal
  const [addOpen, setAddOpen] = useState(false);
  const [entryDate, setEntryDate] = useState(today);
  const [entryType, setEntryType] = useState<BRSEntryType>('bank_charge');
  const [direction, setDirection] = useState<'add' | 'less'>('less');
  const [refNo, setRefNo] = useState('');
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    if (!bankOptions.some((b) => b.id === selectedBankId)) {
      setSelectedBankId(bankOptions[0]?.id ?? 'default');
    }
  }, [bankOptions, selectedBankId]);

  useEffect(() => {
    if (dataSource !== 'supabase' || !features.brsReconciliation) return;
    let cancelled = false;
    setLoading(true);
    void sbFetchBrsEntries(tenantId).then((rows) => {
      if (!cancelled) {
        setEntries(rows);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [dataSource, tenantId, features.brsReconciliation]);

  // Auto-computed Cash Book balance from posted non-cash receipts up to asOfDate
  const autoBookBalance = useMemo(() => {
    return round2(
      payments
        .filter(
          (p) =>
            p.tenant_id === tenantId &&
            p.status === 'posted' &&
            p.payment_mode !== 'cash' &&
            p.payment_date <= asOfDate
        )
        .reduce((sum, p) => sum + p.amount, 0)
    );
  }, [payments, tenantId, asOfDate]);

  // Auto-pulled Deposited (under clearing) cheques from Cheque Tracking
  const uncreditedCheques = useMemo(() => {
    return payments.filter(
      (p) =>
        p.tenant_id === tenantId &&
        p.payment_mode === 'cheque' &&
        p.status === 'posted' &&
        p.cheque_status === 'deposited' &&
        (p.deposit_date || p.payment_date) <= asOfDate
    );
  }, [payments, tenantId, asOfDate]);

  const bankManualEntries = useMemo(
    () => entries.filter((e) => e.bank_account_id === selectedBankId && e.entry_date <= asOfDate),
    [entries, selectedBankId, asOfDate]
  );

  const brsSummary = useMemo(() => {
    const bookBalance = bookBalanceOverride.trim() !== '' ? round2(Number(bookBalanceOverride) || 0) : autoBookBalance;
    const unreconciledChequeTotal = round2(uncreditedCheques.reduce((s, c) => s + c.amount, 0));

    let addTotal = 0;
    let lessTotal = unreconciledChequeTotal;
    for (const e of bankManualEntries) {
      if (e.is_reconciled) continue;
      if (e.direction === 'add') addTotal = round2(addTotal + e.amount);
      else lessTotal = round2(lessTotal + e.amount);
    }

    const computedBankBalance = round2(bookBalance + addTotal - lessTotal);
    const hasStatementInput = statementBalanceInput.trim() !== '';
    const actualBankBalance = hasStatementInput ? round2(Number(statementBalanceInput) || 0) : computedBankBalance;
    const difference = round2(actualBankBalance - computedBankBalance);

    return {
      bookBalance,
      unreconciledChequeTotal,
      addTotal,
      lessTotal,
      computedBankBalance,
      actualBankBalance,
      hasStatementInput,
      difference,
      isReconciled: hasStatementInput && Math.abs(difference) < 0.01,
    };
  }, [autoBookBalance, bookBalanceOverride, uncreditedCheques, bankManualEntries, statementBalanceInput]);

  if (!features.brsReconciliation) {
    return (
      <PlanUpgradeGate
        featureName="Bank Reconciliation Statement (BRS)"
        description="Reconcile your Cash Book against multiple bank statements with auto-pulled uncleared cheques, direct credits, bank charges, and one-tap reconciliation tracking."
        requiredPlans="Growth & Business"
        currentPlanCode={activeSub?.plan_code}
      />
    );
  }

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmt = Number(amount);
    if (!desc.trim() || !Number.isFinite(numAmt) || numAmt <= 0) {
      toast.error('Please enter a valid description and positive amount.');
      return;
    }
    const bankLabel = bankOptions.find((b) => b.id === selectedBankId)?.bankName;
    const payload: Omit<BRSEntry, 'id' | 'created_at'> = {
      tenant_id: tenantId,
      bank_account_id: selectedBankId,
      bank_name: bankLabel,
      entry_date: entryDate,
      entry_type: entryType,
      direction,
      reference_number: refNo.trim() || undefined,
      description: desc.trim(),
      amount: round2(numAmt),
      is_reconciled: false,
      remarks: remarks.trim() || undefined,
    };

    if (dataSource === 'supabase') {
      const { row, error } = await sbCreateBrsEntry(payload);
      if (error || !row) {
        toast.error(error ?? 'Failed to save BRS entry.');
        return;
      }
      setEntries((prev) => [row, ...prev]);
    } else {
      const localRow: BRSEntry = {
        ...payload,
        id: `brs-${crypto.randomUUID().slice(0, 8)}`,
        created_at: today,
      };
      setEntries((prev) => [localRow, ...prev]);
    }

    toast.success('BRS entry added');
    setDesc('');
    setAmount('');
    setRefNo('');
    setRemarks('');
    setAddOpen(false);
  };

  const toggleReconciled = async (entry: BRSEntry) => {
    const nextRec = !entry.is_reconciled;
    const recDate = nextRec ? today : undefined;
    if (dataSource === 'supabase') {
      const { error } = await sbUpdateBrsEntry(tenantId, entry.id, {
        is_reconciled: nextRec,
        reconciled_date: recDate,
      });
      if (error) {
        toast.error(error);
        return;
      }
    }
    setEntries((prev) =>
      prev.map((e) => (e.id === entry.id ? { ...e, is_reconciled: nextRec, reconciled_date: recDate } : e))
    );
    toast.success(nextRec ? 'Marked as reconciled' : 'Moved back to unreconciled');
  };

  const handleDeleteEntry = async (id: string) => {
    if (!window.confirm('Delete this BRS adjustment entry?')) return;
    if (dataSource === 'supabase') {
      const { error } = await sbDeleteBrsEntry(tenantId, id);
      if (error) {
        toast.error(error);
        return;
      }
    }
    setEntries((prev) => prev.filter((e) => e.id !== id));
    toast.info('BRS entry deleted');
  };

  const handleExport = () => {
    exportToExcel({
      filename: `BRS-${selectedBankId}-${asOfDate}`,
      sheetName: 'BRS',
      headers: ['Date', 'Source', 'Type', 'Direction', 'Reference', 'Description', 'Amount (INR)', 'Status'],
      rows: [
        [asOfDate, 'SUMMARY', 'Cash Book Balance', '', '', 'Balance as per Books', brsSummary.bookBalance, ''],
        ...uncreditedCheques.map((c) => {
          const cust = customers.find((x) => x.id === c.customer_id);
          return [
            c.deposit_date || c.payment_date,
            'CHEQUE_REGISTER',
            'Deposit Not Yet Cleared',
            'LESS',
            c.cheque_number || c.reference_number || '',
            `${cust?.business_name ?? 'Customer'} (${c.receipt_number})`,
            c.amount,
            'UNRECONCILED',
          ];
        }),
        ...bankManualEntries.map((e) => [
          e.entry_date,
          'MANUAL_BRS',
          ENTRY_TYPE_META[e.entry_type].label,
          e.direction.toUpperCase(),
          e.reference_number ?? '',
          e.description,
          e.amount,
          e.is_reconciled ? 'RECONCILED' : 'UNRECONCILED',
        ]),
        [asOfDate, 'SUMMARY', 'Computed Bank Balance', '', '', 'Balance as per Bank Statement (Computed)', brsSummary.computedBankBalance, brsSummary.isReconciled ? 'RECONCILED' : 'PENDING'],
      ],
    });
    toast.success('BRS exported to Excel');
  };

  const visibleCheques = filter === 'all' || filter === 'unreconciled' || filter === 'cheques' ? uncreditedCheques : [];
  const visibleManual = bankManualEntries.filter((e) => {
    if (filter === 'cheques') return false;
    if (filter === 'unreconciled') return !e.is_reconciled;
    if (filter === 'reconciled') return e.is_reconciled;
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-[#0F172A]">Bank Reconciliation (BRS)</h1>
            <Badge variant="default" className="text-[10px]">Growth</Badge>
          </div>
          <p className="text-xs text-[#64748B]">
            Match Cash Book balance against bank statements • Auto-pulls uncleared cheques
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={handleExport}>
            <Download className="w-3.5 h-3.5" /> Export
          </Button>
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> Add Entry
          </Button>
        </div>
      </div>

      {/* Bank & As-of Date Controls */}
      <Card className="p-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <Label className="flex items-center gap-1">
            <Landmark className="w-3.5 h-3.5 text-[#15803D]" /> Bank Account
          </Label>
          <Select value={selectedBankId} onChange={(e) => setSelectedBankId(e.target.value)}>
            {bankOptions.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label>As-of Date</Label>
          <Input type="date" value={asOfDate} onChange={(e) => setAsOfDate(e.target.value)} />
        </div>
        <div>
          <Label>Cash Book Balance Override (₹)</Label>
          <Input
            type="number"
            step="0.01"
            value={bookBalanceOverride}
            onChange={(e) => setBookBalanceOverride(e.target.value)}
            placeholder={`Auto: ${autoBookBalance.toFixed(2)}`}
          />
        </div>
        <div>
          <Label>Actual Bank Statement Balance (₹)</Label>
          <Input
            type="number"
            step="0.01"
            value={statementBalanceInput}
            onChange={(e) => setStatementBalanceInput(e.target.value)}
            placeholder="Enter closing balance"
          />
        </div>
      </Card>

      {/* Hero Reconciliation Formula Summary Card */}
      <Card className="p-4 sm:p-5 bg-white border-[#E2E8F0] shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#15803D]" />
            <h2 className="text-sm font-bold text-[#0F172A]">
              BRS Statement Summary (as on {formatDateIN(asOfDate)})
            </h2>
          </div>
          {brsSummary.hasStatementInput ? (
            brsSummary.isReconciled ? (
              <Badge variant="success">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Reconciled (₹0.00 Diff)
              </Badge>
            ) : (
              <Badge variant="danger">
                <AlertCircle className="w-3.5 h-3.5 mr-1" /> Difference: {formatINR(brsSummary.difference)}
              </Badge>
            )
          ) : (
            <Badge variant="info">Enter Bank Statement Balance to Match</Badge>
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">Balance as per Books</p>
            <p className="text-base font-bold text-[#0F172A] mt-1 tabular-nums">{formatINR(brsSummary.bookBalance)}</p>
          </div>
          <div className="rounded-xl bg-emerald-50/60 border border-emerald-200 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#15803D]">+ Add (Unpresented / Cr)</p>
            <p className="text-base font-bold text-[#15803D] mt-1 tabular-nums">+{formatINR(brsSummary.addTotal)}</p>
          </div>
          <div className="rounded-xl bg-amber-50/60 border border-amber-200 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#B45309]">− Less (Deposits / Charges)</p>
            <p className="text-base font-bold text-[#B45309] mt-1 tabular-nums">−{formatINR(brsSummary.lessTotal)}</p>
          </div>
          <div className="rounded-xl bg-[#0F172A] text-white p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-300">Computed Bank Balance</p>
            <p className="text-base font-bold mt-1 tabular-nums">{formatINR(brsSummary.computedBankBalance)}</p>
          </div>
        </div>
      </Card>

      {/* Filter Chips */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {[
          { id: 'all', label: 'All Items' },
          { id: 'unreconciled', label: 'Unreconciled' },
          { id: 'cheques', label: `Deposited Cheques (${uncreditedCheques.length})` },
          { id: 'manual', label: `Direct Entries (${bankManualEntries.length})` },
          { id: 'reconciled', label: 'Reconciled' },
        ].map((chip) => {
          const active = filter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilter(chip.id as BrsFilter)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors touch-press ${
                active ? 'bg-[#15803D] text-white shadow-sm' : 'bg-white border border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC]'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Mobile Card List */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <Card className="p-6 text-center text-xs text-[#64748B]">Loading BRS entries...</Card>
        ) : visibleCheques.length === 0 && visibleManual.length === 0 ? (
          <Card className="p-8 text-center text-xs text-[#64748B]">No reconciliation items match this filter.</Card>
        ) : (
          <>
            {visibleCheques.map((c) => {
              const cust = customers.find((x) => x.id === c.customer_id);
              return (
                <MobileDataCard
                  key={`chq-${c.id}`}
                  title={`Cheque #${c.cheque_number || c.reference_number || '—'}`}
                  subtitle={`${cust?.business_name ?? 'Customer'} • Deposit not cleared`}
                  badge={<Badge variant="warning">− Less</Badge>}
                  amount={`−${formatINR(c.amount)}`}
                  fields={[
                    { label: 'Deposited Date', value: formatDateIN(c.deposit_date || c.payment_date) },
                    { label: 'Source', value: 'Cheque Register' },
                  ]}
                />
              );
            })}
            {visibleManual.map((e) => (
              <MobileDataCard
                key={e.id}
                title={e.description}
                subtitle={`${ENTRY_TYPE_META[e.entry_type].label}${e.reference_number ? ` • ${e.reference_number}` : ''}`}
                badge={
                  <Badge variant={e.is_reconciled ? 'success' : e.direction === 'add' ? 'info' : 'warning'}>
                    {e.is_reconciled ? 'Reconciled' : e.direction === 'add' ? '+ Add' : '− Less'}
                  </Badge>
                }
                amount={`${e.direction === 'add' ? '+' : '−'}${formatINR(e.amount)}`}
                fields={[
                  { label: 'Date', value: formatDateIN(e.entry_date) },
                  {
                    label: 'Status',
                    value: e.is_reconciled && e.reconciled_date ? `Matched ${formatDateIN(e.reconciled_date)}` : 'Pending',
                  },
                ]}
                actions={
                  <div className="flex items-center gap-2 w-full">
                    <Button
                      size="sm"
                      variant={e.is_reconciled ? 'outline' : 'primary'}
                      className="flex-1 h-9"
                      onClick={() => void toggleReconciled(e)}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {e.is_reconciled ? 'Unmark' : 'Mark Reconciled'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-9 text-[#DC2626] border-red-200 hover:bg-red-50"
                      onClick={() => void handleDeleteEntry(e.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                }
              />
            ))}
          </>
        )}
      </div>

      {/* Desktop Table */}
      <Card className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Source / Type</th>
                <th className="px-4 py-3 font-semibold">Reference</th>
                <th className="px-4 py-3 font-semibold">Description</th>
                <th className="px-4 py-3 font-semibold">Effect</th>
                <th className="px-4 py-3 font-semibold text-right">Amount</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {visibleCheques.length === 0 && visibleManual.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[#64748B]">
                    No reconciliation items found. Use <strong>Add Entry</strong> to add bank charges, interest, or unpresented cheques.
                  </td>
                </tr>
              ) : (
                <>
                  {visibleCheques.map((c) => {
                    const cust = customers.find((x) => x.id === c.customer_id);
                    return (
                      <tr key={`chq-${c.id}`} className="hover:bg-[#F8FAFC]">
                        <td className="px-4 py-3 whitespace-nowrap">{formatDateIN(c.deposit_date || c.payment_date)}</td>
                        <td className="px-4 py-3">
                          <span className="font-medium text-[#0F172A]">Deposit Not Cleared</span>
                          <span className="block text-[10px] text-[#64748B]">Auto • Cheque Register</span>
                        </td>
                        <td className="px-4 py-3 font-mono">#{c.cheque_number || c.reference_number}</td>
                        <td className="px-4 py-3">{cust?.business_name ?? 'Customer'} ({c.receipt_number})</td>
                        <td className="px-4 py-3"><Badge variant="warning">− Less</Badge></td>
                        <td className="px-4 py-3 text-right font-bold tabular-nums text-[#B45309]">−{formatINR(c.amount)}</td>
                        <td className="px-4 py-3"><Badge variant="warning">Under Clearing</Badge></td>
                        <td className="px-4 py-3 text-right text-[11px] text-[#64748B]">Clear in Cheques</td>
                      </tr>
                    );
                  })}
                  {visibleManual.map((e) => (
                    <tr key={e.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3 whitespace-nowrap">{formatDateIN(e.entry_date)}</td>
                      <td className="px-4 py-3 font-medium text-[#0F172A]">{ENTRY_TYPE_META[e.entry_type].label}</td>
                      <td className="px-4 py-3 font-mono">{e.reference_number || '—'}</td>
                      <td className="px-4 py-3">{e.description}</td>
                      <td className="px-4 py-3">
                        <Badge variant={e.direction === 'add' ? 'info' : 'warning'}>
                          {e.direction === 'add' ? '+ Add' : '− Less'}
                        </Badge>
                      </td>
                      <td className={`px-4 py-3 text-right font-bold tabular-nums ${e.direction === 'add' ? 'text-[#15803D]' : 'text-[#B45309]'}`}>
                        {e.direction === 'add' ? '+' : '−'}{formatINR(e.amount)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={e.is_reconciled ? 'success' : 'neutral'}>
                          {e.is_reconciled ? 'Reconciled' : 'Pending'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                        <Button size="sm" variant="outline" onClick={() => void toggleReconciled(e)}>
                          {e.is_reconciled ? 'Unmark' : 'Reconcile'}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-[#DC2626]"
                          onClick={() => void handleDeleteEntry(e.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add BRS Entry Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add BRS Adjustment Entry">
        <form onSubmit={handleAddEntry} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Entry Type</Label>
              <Select
                value={entryType}
                onChange={(e) => {
                  const nextType = e.target.value as BRSEntryType;
                  setEntryType(nextType);
                  setDirection(ENTRY_TYPE_META[nextType].defaultDir);
                }}
              >
                {(Object.keys(ENTRY_TYPE_META) as BRSEntryType[]).map((k) => (
                  <option key={k} value={k}>
                    {ENTRY_TYPE_META[k].label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>BRS Effect</Label>
              <Select value={direction} onChange={(e) => setDirection(e.target.value as 'add' | 'less')}>
                <option value="add">+ Add to Book Balance</option>
                <option value="less">− Less from Book Balance</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Entry Date *</Label>
              <Input type="date" required value={entryDate} onChange={(e) => setEntryDate(e.target.value)} />
            </div>
            <div>
              <Label>Amount (₹) *</Label>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
              />
            </div>
          </div>
          <div>
            <Label>Reference / Cheque / UTR #</Label>
            <Input value={refNo} onChange={(e) => setRefNo(e.target.value)} placeholder="Optional reference" />
          </div>
          <div>
            <Label>Description *</Label>
            <Input
              required
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="e.g. Monthly SMS / Bank service charges"
            />
          </div>
          <div>
            <Label>Remarks</Label>
            <Input value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Optional note" />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit">Save BRS Entry</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
