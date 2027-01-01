import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CalendarClock,
  CheckCircle2,
  Download,
  FileDown,
  Landmark,
  Plus,
  Search,
  Wallet,
  XCircle,
} from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select, StatCard } from '@/components/ui/primitives';
import { PlanUpgradeGate } from '@/components/ui/PlanUpgradeGate';
import { DEFAULT_PAGE_SIZE, Pagination, paginateSlice } from '@/components/ui/Pagination';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { ChequeStatus, Payment } from '@/types/database';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { getPlanFeatures } from '@/utils/planFeatures';
import { downloadPaymentReceiptPDF, exportToExcel } from '@/services/documents';
import { toast } from 'sonner';

type ChequeFilterTab = 'all' | 'in_hand' | 'pdc_upcoming' | 'deposited' | 'cleared' | 'bounced';

function getEffectiveChequeStatus(p: Payment): ChequeStatus {
  if (p.cheque_status) return p.cheque_status;
  if (p.status === 'reversed') return 'bounced';
  return 'cleared';
}

function getChequeDate(p: Payment): string {
  return p.cheque_date || p.payment_date;
}

function isPdcUpcoming(p: Payment, today: string): boolean {
  const st = getEffectiveChequeStatus(p);
  return st === 'in_hand' && getChequeDate(p) > today;
}

function isDueForDeposit(p: Payment, today: string): boolean {
  const st = getEffectiveChequeStatus(p);
  return st === 'in_hand' && getChequeDate(p) <= today;
}

export function ChequeTrackingPage() {
  const {
    session,
    tenants,
    plans,
    subscriptions,
    customers,
    payments,
    recordPayment,
    updateChequeStatus,
  } = useAppStore();

  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tenant = tenants.find((t) => t.id === tenantId)!;
  const activeSub = subscriptions.find((s) => s.tenant_id === tenantId);
  const activePlan = plans.find((p) => p.code === activeSub?.plan_code);
  const features = getPlanFeatures(activeSub?.plan_code, activePlan, activeSub);

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const tCustomers = useMemo(() => customers.filter((c) => c.tenant_id === tenantId), [customers, tenantId]);

  const [tab, setTab] = useState<ChequeFilterTab>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);

  // Record Cheque modal
  const [recordOpen, setRecordOpen] = useState(false);
  const [custId, setCustId] = useState(tCustomers[0]?.id ?? '');
  const [amount, setAmount] = useState('');
  const [chequeNumber, setChequeNumber] = useState('');
  const [bankName, setBankName] = useState('');
  const [branch, setBranch] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [drawerName, setDrawerName] = useState('');
  const [chequeDate, setChequeDate] = useState(today);
  const [initialStatus, setInitialStatus] = useState<ChequeStatus>('in_hand');
  const [depositBank, setDepositBank] = useState('');
  const [remarks, setRemarks] = useState('');

  // Action Modals
  const [depositTarget, setDepositTarget] = useState<Payment | null>(null);
  const [actionDate, setActionDate] = useState(today);
  const [actionDepositBank, setActionDepositBank] = useState('');

  const [clearTarget, setClearTarget] = useState<Payment | null>(null);
  const [clearDate, setClearDate] = useState(today);

  const [bounceTarget, setBounceTarget] = useState<Payment | null>(null);
  const [bounceDate, setBounceDate] = useState(today);
  const [bounceReason, setBounceReason] = useState('Insufficient Funds');
  const [bounceCharges, setBounceCharges] = useState('0');

  const allCheques = useMemo(
    () => payments.filter((p) => p.tenant_id === tenantId && p.payment_mode === 'cheque'),
    [payments, tenantId]
  );

  const summary = useMemo(() => {
    let inHandDue = 0;
    let inHandDueCount = 0;
    let pdcUpcoming = 0;
    let pdcUpcomingCount = 0;
    let underClearing = 0;
    let underClearingCount = 0;
    let cleared = 0;
    let clearedCount = 0;
    let bounced = 0;
    let bouncedCount = 0;

    for (const p of allCheques) {
      const st = getEffectiveChequeStatus(p);
      if (isDueForDeposit(p, today)) {
        inHandDue += p.amount;
        inHandDueCount += 1;
      } else if (isPdcUpcoming(p, today)) {
        pdcUpcoming += p.amount;
        pdcUpcomingCount += 1;
      } else if (st === 'deposited') {
        underClearing += p.amount;
        underClearingCount += 1;
      } else if (st === 'cleared') {
        cleared += p.amount;
        clearedCount += 1;
      } else if (st === 'bounced') {
        bounced += p.amount;
        bouncedCount += 1;
      }
    }

    return {
      inHandDue,
      inHandDueCount,
      pdcUpcoming,
      pdcUpcomingCount,
      underClearing,
      underClearingCount,
      cleared,
      clearedCount,
      bounced,
      bouncedCount,
    };
  }, [allCheques, today]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allCheques
      .filter((p) => {
        const st = getEffectiveChequeStatus(p);
        if (tab === 'in_hand') return st === 'in_hand';
        if (tab === 'pdc_upcoming') return isPdcUpcoming(p, today);
        if (tab === 'deposited') return st === 'deposited';
        if (tab === 'cleared') return st === 'cleared';
        if (tab === 'bounced') return st === 'bounced';
        return true;
      })
      .filter((p) => {
        if (!q) return true;
        const cust = customers.find((c) => c.id === p.customer_id);
        return `${p.cheque_number ?? ''} ${p.reference_number ?? ''} ${p.bank_name ?? ''} ${p.receipt_number} ${p.drawer_name ?? ''} ${cust?.business_name ?? ''}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => getChequeDate(b).localeCompare(getChequeDate(a)));
  }, [allCheques, tab, search, customers, today]);

  const pagedCheques = useMemo(() => paginateSlice(filtered, page, pageSize), [filtered, page, pageSize]);

  if (!features.chequeTracking) {
    return (
      <PlanUpgradeGate
        featureName="Cheque & PDC Tracking Register"
        description="Track customer cheques and post-dated cheques (PDCs) through receipt, deposit, clearing, and dishonour/bounce with automatic Customer Ledger reversals and bounce charge debits."
        requiredPlans="Growth & Business"
        currentPlanCode={activeSub?.plan_code}
        subscription={activeSub}
      />
    );
  }

  const badgeForCheque = (p: Payment) => {
    const st = getEffectiveChequeStatus(p);
    if (st === 'cleared') return <Badge variant="success">Cleared</Badge>;
    if (st === 'deposited') return <Badge variant="info">Deposited</Badge>;
    if (st === 'bounced') return <Badge variant="danger">Bounced</Badge>;
    if (st === 'cancelled') return <Badge variant="neutral">Cancelled</Badge>;
    if (isPdcUpcoming(p, today)) return <Badge variant="warning">PDC</Badge>;
    return <Badge variant="warning">Due to Deposit</Badge>;
  };

  const handleRecordCheque = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chequeNumber.trim()) {
      toast.error('Please enter the 6-digit cheque number.');
      return;
    }
    const res = recordPayment({
      tenantId,
      customerId: custId,
      amount: Number(amount),
      paymentMode: 'cheque',
      paymentDate: today,
      referenceNumber: chequeNumber.trim(),
      bankName: bankName.trim() || undefined,
      remarks: remarks.trim() || undefined,
      chequeNumber: chequeNumber.trim(),
      chequeDate,
      chequeBranch: branch.trim() || undefined,
      chequeIfsc: ifsc.trim().toUpperCase() || undefined,
      drawerName: drawerName.trim() || undefined,
      chequeStatus: initialStatus,
      depositBank: initialStatus === 'deposited' ? depositBank.trim() || undefined : undefined,
      depositDate: initialStatus === 'deposited' ? today : undefined,
      idempotencyKey: `chq_${Date.now()}`,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Cheque #${chequeNumber.trim()} recorded (${res.payment?.receipt_number})`);
    setAmount('');
    setChequeNumber('');
    setBankName('');
    setBranch('');
    setIfsc('');
    setDrawerName('');
    setRemarks('');
    setDepositBank('');
    setChequeDate(today);
    setInitialStatus('in_hand');
    setRecordOpen(false);
  };

  const handleConfirmDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositTarget) return;
    const res = updateChequeStatus({
      tenantId,
      paymentId: depositTarget.id,
      status: 'deposited',
      actionDate,
      depositBank: actionDepositBank.trim() || undefined,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Cheque #${depositTarget.cheque_number || depositTarget.reference_number} marked as Deposited`);
    setDepositTarget(null);
  };

  const handleConfirmClear = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clearTarget) return;
    const res = updateChequeStatus({
      tenantId,
      paymentId: clearTarget.id,
      status: 'cleared',
      actionDate: clearDate,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Cheque #${clearTarget.cheque_number || clearTarget.reference_number} marked as Cleared`);
    setClearTarget(null);
  };

  const handleConfirmBounce = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bounceTarget) return;
    const res = updateChequeStatus({
      tenantId,
      paymentId: bounceTarget.id,
      status: 'bounced',
      actionDate: bounceDate,
      bounceReason: bounceReason.trim() || 'Dishonoured by bank',
      bounceCharges: Number(bounceCharges) || 0,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.info(`Cheque bounced — automatic reversal posted to Customer Ledger`);
    setBounceTarget(null);
    setBounceCharges('0');
  };

  const handleExport = () => {
    exportToExcel({
      filename: `Cheque-Register-${today}`,
      sheetName: 'Cheques',
      headers: [
        'Receipt #',
        'Cheque #',
        'Cheque Date',
        'Customer',
        'Bank',
        'Branch',
        'IFSC',
        'Drawer',
        'Amount (INR)',
        'Status',
        'Deposit Bank',
        'Deposit Date',
        'Clearance Date',
        'Bounce Reason',
      ],
      rows: filtered.map((p) => {
        const cust = customers.find((c) => c.id === p.customer_id);
        return [
          p.receipt_number,
          p.cheque_number || p.reference_number || '',
          getChequeDate(p),
          cust?.business_name ?? '',
          p.bank_name ?? '',
          p.cheque_branch ?? '',
          p.cheque_ifsc ?? '',
          p.drawer_name ?? '',
          p.amount,
          getEffectiveChequeStatus(p).toUpperCase(),
          p.deposit_bank ?? '',
          p.deposit_date ?? '',
          p.clearance_date ?? '',
          p.bounce_reason ?? '',
        ];
      }),
    });
    toast.success('Exported Cheque Register to Excel');
  };

  const tabs: { id: ChequeFilterTab; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: allCheques.length },
    { id: 'in_hand', label: 'In Hand', count: summary.inHandDueCount + summary.pdcUpcomingCount },
    { id: 'pdc_upcoming', label: 'PDC Upcoming', count: summary.pdcUpcomingCount },
    { id: 'deposited', label: 'Under Clearing', count: summary.underClearingCount },
    { id: 'cleared', label: 'Cleared', count: summary.clearedCount },
    { id: 'bounced', label: 'Bounced', count: summary.bouncedCount },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-[#0F172A]">Cheque &amp; PDC Tracking</h1>
            <Badge variant="default" className="text-[10px]">Growth</Badge>
          </div>
          <p className="text-xs text-[#64748B]">
            Accounting-standard cheque register • In Hand → Deposited → Cleared / Bounced (auto ledger reversal)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={handleExport} disabled={filtered.length === 0}>
            <Download className="w-3.5 h-3.5" /> Excel
          </Button>
          <Button size="sm" onClick={() => setRecordOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> Record Cheque
          </Button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Due for Deposit"
          value={formatINR(summary.inHandDue)}
          sub={`${summary.inHandDueCount} cheque${summary.inHandDueCount === 1 ? '' : 's'} ready`}
          tone="default"
          icon={<Wallet className="w-4 h-4" />}
          onClick={() => setTab('in_hand')}
        />
        <StatCard
          label="Post-Dated (PDC)"
          value={formatINR(summary.pdcUpcoming)}
          sub={`${summary.pdcUpcomingCount} upcoming`}
          tone="warning"
          icon={<CalendarClock className="w-4 h-4" />}
          onClick={() => setTab('pdc_upcoming')}
        />
        <StatCard
          label="Under Clearing"
          value={formatINR(summary.underClearing)}
          sub={`${summary.underClearingCount} deposited`}
          tone="info"
          icon={<Landmark className="w-4 h-4" />}
          onClick={() => setTab('deposited')}
        />
        <StatCard
          label="Bounced / Dishonoured"
          value={formatINR(summary.bounced)}
          sub={`${summary.bouncedCount} reversed`}
          tone="danger"
          icon={<AlertTriangle className="w-4 h-4" />}
          onClick={() => setTab('bounced')}
        />
      </div>

      {/* Search & Status Filter Chips */}
      <Card className="p-3 sm:p-4 space-y-3">
        <div className="relative w-full sm:max-w-sm">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search cheque #, bank, customer, receipt..."
            className="pl-9 rounded-xl sm:rounded-lg"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setPage(1);
                }}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors touch-press ${
                  active
                    ? 'bg-[#15803D] text-white shadow-sm'
                    : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`px-1.5 py-0 rounded-full text-[10px] ${
                    active ? 'bg-white/20 text-white' : 'bg-white text-[#64748B]'
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Mobile Cheque Cards */}
      <div className="md:hidden space-y-3">
        {pagedCheques.length === 0 ? (
          <Card className="p-8 text-center text-xs text-[#64748B]">
            No cheques found in this filter. Click <strong>Record Cheque</strong> to log a customer cheque or PDC.
          </Card>
        ) : (
          pagedCheques.map((p) => {
            const cust = customers.find((c) => c.id === p.customer_id)!;
            const st = getEffectiveChequeStatus(p);
            const chqNo = p.cheque_number || p.reference_number || '—';
            return (
              <MobileDataCard
                key={p.id}
                title={<span className="font-mono font-bold text-[#15803D]">#{chqNo}</span>}
                subtitle={
                  <span className="flex flex-col gap-0.5 mt-0.5">
                    <span className="text-[13px] font-semibold text-[#0F172A]">{cust?.business_name ?? 'Customer'}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#64748B]">
                      <Building2 className="w-3 h-3 shrink-0" />
                      {p.bank_name || 'Bank not specified'}
                      {p.cheque_branch ? ` • ${p.cheque_branch}` : ''}
                    </span>
                  </span>
                }
                badge={badgeForCheque(p)}
                amount={formatINR(p.amount)}
                amountLabel="Cheque Amt"
                fields={[
                  { label: 'Cheque Date', value: formatDateIN(getChequeDate(p)) },
                  { label: 'Receipt #', value: <span className="font-mono">{p.receipt_number}</span> },
                  ...(p.deposit_date ? [{ label: 'Deposited', value: formatDateIN(p.deposit_date) }] : []),
                  ...(p.clearance_date ? [{ label: 'Cleared', value: formatDateIN(p.clearance_date) }] : []),
                  ...(p.bounce_reason
                    ? [{ label: 'Bounce Reason', value: <span className="text-[#DC2626]">{p.bounce_reason}</span>, fullWidth: true }]
                    : []),
                ]}
                actions={
                  <div className="flex flex-wrap items-center gap-2 w-full">
                    {st === 'in_hand' && (
                      <Button
                        size="sm"
                        className="flex-1 h-9"
                        onClick={() => {
                          setActionDate(today);
                          setActionDepositBank('');
                          setDepositTarget(p);
                        }}
                      >
                        <Landmark className="w-3.5 h-3.5" /> Deposit
                      </Button>
                    )}
                    {st === 'deposited' && (
                      <Button
                        size="sm"
                        className="flex-1 h-9"
                        onClick={() => {
                          setClearDate(today);
                          setClearTarget(p);
                        }}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Cleared
                      </Button>
                    )}
                    {(st === 'in_hand' || st === 'deposited') && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-9 text-[#DC2626] border-red-200 hover:bg-red-50"
                        onClick={() => {
                          setBounceDate(today);
                          setBounceReason('Insufficient Funds');
                          setBounceCharges('0');
                          setBounceTarget(p);
                        }}
                      >
                        <XCircle className="w-3.5 h-3.5" /> Bounce
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-9"
                      onClick={() => downloadPaymentReceiptPDF({ payment: p, tenant, customer: cust })}
                    >
                      <FileDown className="w-3.5 h-3.5" /> Receipt
                    </Button>
                  </div>
                }
              />
            );
          })
        )}
        <Card className="overflow-hidden">
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={filtered.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </Card>
      </div>

      {/* Desktop Table View */}
      <Card className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Cheque #</th>
                <th className="px-4 py-3 font-semibold">Cheque Date</th>
                <th className="px-4 py-3 font-semibold">Customer &amp; Receipt</th>
                <th className="px-4 py-3 font-semibold">Bank / Branch</th>
                <th className="px-4 py-3 font-semibold text-right">Amount</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Key Date / Note</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {pagedCheques.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[#64748B]">
                    No cheques found in this filter. Click <strong>Record Cheque</strong> to log a customer cheque or PDC.
                  </td>
                </tr>
              ) : (
                pagedCheques.map((p) => {
                  const cust = customers.find((c) => c.id === p.customer_id)!;
                  const st = getEffectiveChequeStatus(p);
                  const chqNo = p.cheque_number || p.reference_number || '—';
                  return (
                    <tr key={p.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3 font-mono font-semibold text-[#15803D]">#{chqNo}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {formatDateIN(getChequeDate(p))}
                        {isPdcUpcoming(p, today) && (
                          <span className="block text-[10px] font-medium text-[#D97706]">Post-Dated</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-[#0F172A]">{cust?.business_name}</span>
                        <span className="block text-[11px] font-mono text-[#64748B]">{p.receipt_number}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-[#0F172A]">{p.bank_name || '—'}</span>
                        {(p.cheque_branch || p.cheque_ifsc) && (
                          <span className="block text-[11px] text-[#64748B]">
                            {[p.cheque_branch, p.cheque_ifsc].filter(Boolean).join(' • ')}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums">{formatINR(p.amount)}</td>
                      <td className="px-4 py-3">{badgeForCheque(p)}</td>
                      <td className="px-4 py-3 text-[11px] text-[#64748B]">
                        {st === 'bounced' && p.bounce_reason ? (
                          <span className="text-[#DC2626] font-medium">
                            {p.bounce_reason}
                            {p.bounce_date ? ` (${formatDateIN(p.bounce_date)})` : ''}
                          </span>
                        ) : st === 'cleared' && p.clearance_date ? (
                          <span>Cleared {formatDateIN(p.clearance_date)}</span>
                        ) : st === 'deposited' && p.deposit_date ? (
                          <span>
                            Dep. {formatDateIN(p.deposit_date)}
                            {p.deposit_bank ? ` • ${p.deposit_bank}` : ''}
                          </span>
                        ) : (
                          <span>In hand</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                        {st === 'in_hand' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setActionDate(today);
                              setActionDepositBank('');
                              setDepositTarget(p);
                            }}
                          >
                            Deposit
                          </Button>
                        )}
                        {st === 'deposited' && (
                          <Button
                            size="sm"
                            onClick={() => {
                              setClearDate(today);
                              setClearTarget(p);
                            }}
                          >
                            Clear
                          </Button>
                        )}
                        {(st === 'in_hand' || st === 'deposited') && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-[#DC2626] border-red-200 hover:bg-red-50"
                            onClick={() => {
                              setBounceDate(today);
                              setBounceReason('Insufficient Funds');
                              setBounceCharges('0');
                              setBounceTarget(p);
                            }}
                          >
                            Bounce
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          title="Receipt PDF"
                          onClick={() => downloadPaymentReceiptPDF({ payment: p, tenant, customer: cust })}
                        >
                          <FileDown className="w-3.5 h-3.5" />
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={page}
          pageSize={pageSize}
          totalItems={filtered.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </Card>

      {/* Record Cheque Modal */}
      <Modal open={recordOpen} onClose={() => setRecordOpen(false)} title="Record Customer Cheque / PDC" maxWidth="max-w-lg">
        <form onSubmit={handleRecordCheque} className="space-y-3">
          <div>
            <Label>Customer *</Label>
            <Select value={custId} onChange={(e) => setCustId(e.target.value)} required>
              {tCustomers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.business_name}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Cheque Number *</Label>
              <Input
                required
                value={chequeNumber}
                onChange={(e) => setChequeNumber(e.target.value)}
                placeholder="e.g. 004512"
              />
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Cheque Date (PDC if future) *</Label>
              <Input
                type="date"
                required
                value={chequeDate}
                onChange={(e) => setChequeDate(e.target.value)}
              />
            </div>
            <div>
              <Label>Initial Status</Label>
              <Select value={initialStatus} onChange={(e) => setInitialStatus(e.target.value as ChequeStatus)}>
                <option value="in_hand">In Hand (Not Deposited)</option>
                <option value="deposited">Deposited (Under Clearing)</option>
                <option value="cleared">Already Cleared</option>
              </Select>
            </div>
          </div>
          {chequeDate > today && (
            <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-[#92400E]">
              <strong>Post-Dated Cheque (PDC):</strong> Cheque date is in the future ({formatDateIN(chequeDate)}). It will appear under <strong>PDC Upcoming</strong> until maturity.
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Bank Name</Label>
              <Input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="HDFC Bank" />
            </div>
            <div>
              <Label>Branch</Label>
              <Input value={branch} onChange={(e) => setBranch(e.target.value)} placeholder="Noida Sec 18" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>IFSC Code</Label>
              <Input value={ifsc} onChange={(e) => setIfsc(e.target.value)} placeholder="HDFC0001234" />
            </div>
            <div>
              <Label>Drawer Name</Label>
              <Input value={drawerName} onChange={(e) => setDrawerName(e.target.value)} placeholder="Account holder" />
            </div>
          </div>
          {initialStatus === 'deposited' && (
            <div>
              <Label>Deposited Into Bank Account</Label>
              <Input value={depositBank} onChange={(e) => setDepositBank(e.target.value)} placeholder="e.g. ICICI Current A/c 4321" />
            </div>
          )}
          <div>
            <Label>Remarks</Label>
            <Input value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Optional note" />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setRecordOpen(false)}>Cancel</Button>
            <Button type="submit">Save Cheque</Button>
          </div>
        </form>
      </Modal>

      {/* Deposit Modal */}
      <Modal
        open={Boolean(depositTarget)}
        onClose={() => setDepositTarget(null)}
        title={`Deposit Cheque #${depositTarget?.cheque_number || depositTarget?.reference_number || ''}`}
      >
        <form onSubmit={handleConfirmDeposit} className="space-y-3">
          <div>
            <Label>Deposit Date *</Label>
            <Input type="date" required value={actionDate} onChange={(e) => setActionDate(e.target.value)} />
          </div>
          <div>
            <Label>Bank Account Deposited Into</Label>
            <Input
              value={actionDepositBank}
              onChange={(e) => setActionDepositBank(e.target.value)}
              placeholder="e.g. HDFC Current A/c"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setDepositTarget(null)}>Cancel</Button>
            <Button type="submit">Confirm Deposit</Button>
          </div>
        </form>
      </Modal>

      {/* Mark Cleared Modal */}
      <Modal
        open={Boolean(clearTarget)}
        onClose={() => setClearTarget(null)}
        title={`Mark Cheque Cleared #${clearTarget?.cheque_number || clearTarget?.reference_number || ''}`}
      >
        <form onSubmit={handleConfirmClear} className="space-y-3">
          <p className="text-xs text-[#475569]">
            Confirm bank realization date for <strong>{clearTarget ? formatINR(clearTarget.amount) : ''}</strong>.
          </p>
          <div>
            <Label>Clearance / Realization Date *</Label>
            <Input type="date" required value={clearDate} onChange={(e) => setClearDate(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setClearTarget(null)}>Cancel</Button>
            <Button type="submit">Mark Cleared</Button>
          </div>
        </form>
      </Modal>

      {/* Mark Bounced Modal */}
      <Modal
        open={Boolean(bounceTarget)}
        onClose={() => setBounceTarget(null)}
        title={`Mark Cheque Bounced #${bounceTarget?.cheque_number || bounceTarget?.reference_number || ''}`}
      >
        <form onSubmit={handleConfirmBounce} className="space-y-3">
          <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-[#991B1B]">
            Per accounting standards, marking this cheque as bounced will <strong>automatically reverse the receipt</strong> and restore the invoice outstanding balance on the Customer Ledger.
          </div>
          <div>
            <Label>Bounce / Return Date *</Label>
            <Input type="date" required value={bounceDate} onChange={(e) => setBounceDate(e.target.value)} />
          </div>
          <div>
            <Label>Reason for Dishonour *</Label>
            <Select value={bounceReason} onChange={(e) => setBounceReason(e.target.value)}>
              <option value="Insufficient Funds">Insufficient Funds</option>
              <option value="Signature Mismatch">Signature Mismatch</option>
              <option value="Payment Stopped by Drawer">Payment Stopped by Drawer</option>
              <option value="Account Closed">Account Closed</option>
              <option value="Stale Cheque">Stale Cheque</option>
              <option value="Alteration / Overwriting">Alteration / Overwriting</option>
              <option value="Technical Return">Technical Return</option>
            </Select>
          </div>
          <div>
            <Label>Bank Bounce Charges to Debit Customer (₹ optional)</Label>
            <Input
              type="number"
              step="0.01"
              min="0"
              value={bounceCharges}
              onChange={(e) => setBounceCharges(e.target.value)}
              placeholder="0.00"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setBounceTarget(null)}>Cancel</Button>
            <Button type="submit" variant="danger">Confirm Bounce &amp; Reverse</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
