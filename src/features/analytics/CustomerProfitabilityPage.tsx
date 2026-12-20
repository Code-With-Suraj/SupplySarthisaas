import React, { useMemo, useState } from 'react';
import { Download, FileDown, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { PlanUpgradeGate } from '@/components/ui/PlanUpgradeGate';
import { useAppStore } from '@/services/engine';
import { useAdvancedStore } from '@/services/advancedStore';
import { calculateCustomerProfitability, getBusinessDate } from '@/services/advancedRules';
import { exportProfitabilityExcel, generateProfitabilityPDF } from '@/services/advancedDocuments';
import { ExpenseAllocationMethod, ExpenseCategory } from '@/types/database';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { getPlanFeatures } from '@/utils/planFeatures';
import { toast } from 'sonner';

export function CustomerProfitabilityPage() {
  const {
    session,
    tenants,
    plans,
    subscriptions,
    customers,
    invoices,
    deliveries,
    inventoryItems,
    creditNotes,
    debitNotes,
  } = useAppStore();
  const { customerExpenses, addCustomerExpense, deleteCustomerExpense } = useAdvancedStore();

  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tenant = tenants.find((t) => t.id === tenantId)!;
  const sub = subscriptions.find((s) => s.tenant_id === tenantId);
  const plan = plans.find((p) => p.code === sub?.plan_code);
  const features = getPlanFeatures(sub?.plan_code, plan);

  const [expOpen, setExpOpen] = useState(false);
  const [expDate, setExpDate] = useState(getBusinessDate());
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('fuel');
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expMethod, setExpMethod] = useState<ExpenseAllocationMethod>('direct_customer');
  const [expCustId, setExpCustId] = useState('');

  const tCustomers = useMemo(() => customers.filter((c) => c.tenant_id === tenantId), [customers, tenantId]);
  const tExpenses = useMemo(() => customerExpenses.filter((e) => e.tenant_id === tenantId), [customerExpenses, tenantId]);

  const result = useMemo(
    () =>
      calculateCustomerProfitability({
        customers: tCustomers,
        invoices: invoices.filter((i) => i.tenant_id === tenantId),
        deliveries: deliveries.filter((d) => d.tenant_id === tenantId),
        inventoryItems: inventoryItems.filter((i) => i.tenant_id === tenantId),
        creditNotes: creditNotes.filter((c) => c.tenant_id === tenantId),
        debitNotes: debitNotes.filter((d) => d.tenant_id === tenantId),
        expenses: tExpenses,
      }),
    [tCustomers, invoices, deliveries, inventoryItems, creditNotes, debitNotes, tExpenses, tenantId]
  );

  if (!features.customerProfitability) {
    return (
      <PlanUpgradeGate
        featureName="Customer-wise Actual Profitability"
        description="Identify profitable and loss-making customers after deducting COGS, delivery expenses, packing, and wastage — never confuse turnover with profit."
        requiredPlans="Growth & Business"
        currentPlanCode={sub?.plan_code}
      />
    );
  }

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(expAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error('Enter a valid expense amount > 0.');
      return;
    }
    if ((expMethod === 'direct_customer' || expMethod === 'direct_site') && !expCustId) {
      toast.error('Select a customer for direct expense allocation.');
      return;
    }
    addCustomerExpense({
      tenant_id: tenantId,
      expense_date: expDate,
      category: expCategory,
      description: expDesc.trim() || expCategory.replace(/_/g, ' '),
      amount: amt,
      allocation_method: expMethod,
      customer_id: expMethod === 'direct_customer' || expMethod === 'direct_site' ? expCustId : undefined,
    });
    toast.success('Expense recorded & allocated.');
    setExpDesc('');
    setExpAmount('');
    setExpOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Customer-wise Actual Profitability</h1>
          <p className="text-xs text-[#64748B]">Net Sales (excl. GST) − COGS = Gross Profit − Direct/Allocated Expenses = Contribution Profit</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => { setExpCustId(tCustomers[0]?.id ?? ''); setExpOpen(true); }}>
            <Plus className="w-3.5 h-3.5" /> Add Expense
          </Button>
          <Button size="sm" variant="outline" onClick={() => void exportProfitabilityExcel(result.rows, 'Current')}>
            <Download className="w-3.5 h-3.5" /> Excel
          </Button>
          <Button size="sm" onClick={() => generateProfitabilityPDF({ tenant, rows: result.rows, periodLabel: 'Current Period' })}>
            <FileDown className="w-3.5 h-3.5" /> PDF
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card className="p-3.5"><p className="text-[11px] text-[#64748B]">Net Sales (Excl GST)</p><p className="text-lg font-bold tabular-nums">{formatINR(result.totals.netSales)}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-[#64748B]">Total COGS</p><p className="text-lg font-bold tabular-nums">{formatINR(result.totals.cogs)}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-[#64748B]">Gross Profit</p><p className="text-lg font-bold text-[#15803D] tabular-nums">{formatINR(result.totals.grossProfit)} ({result.totals.grossMarginPct.toFixed(1)}%)</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-[#64748B]">Direct Expenses</p><p className="text-lg font-bold text-[#D97706] tabular-nums">{formatINR(result.totals.directExpenses)}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-[#64748B]">Contribution Profit</p><p className={`text-lg font-bold tabular-nums ${result.totals.contributionProfit >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'}`}>{formatINR(result.totals.contributionProfit)} ({result.totals.contributionMarginPct.toFixed(1)}%)</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-[#64748B]">Profit / Loss / Missing</p><p className="text-lg font-bold tabular-nums"><span className="text-[#15803D]">{result.totals.profitableCustomers}</span> / <span className="text-[#DC2626]">{result.totals.lossMakingCustomers}</span> / <span className="text-[#D97706]">{result.totals.missingCostRecords}</span></p></Card>
      </div>

      {/* Profitability Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3 text-right">Net Sales</th>
                <th className="px-4 py-3 text-right">COGS</th>
                <th className="px-4 py-3 text-right">Gross Profit</th>
                <th className="px-4 py-3 text-right">GM %</th>
                <th className="px-4 py-3 text-right">Direct Exp.</th>
                <th className="px-4 py-3 text-right">Contribution</th>
                <th className="px-4 py-3 text-right">CM %</th>
                <th className="px-4 py-3 text-center">Cost Data</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {result.rows.map((r) => (
                <tr key={r.customer_id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3 font-medium text-[#0F172A]">{r.customer_name}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatINR(r.net_sales)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatINR(r.cogs)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatINR(r.gross_profit)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{r.gross_margin_pct.toFixed(1)}%</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatINR(r.direct_expenses)}</td>
                  <td className={`px-4 py-3 text-right font-bold tabular-nums ${r.contribution_profit >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'}`}>{formatINR(r.contribution_profit)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{r.contribution_margin_pct.toFixed(1)}%</td>
                  <td className="px-4 py-3 text-center">
                    {r.is_estimated ? <Badge variant="warning">Estimated ({r.cost_coverage_pct.toFixed(0)}%)</Badge> : <Badge variant="success">Complete</Badge>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Expenses List */}
      {tExpenses.length > 0 && (
        <Card className="p-4 space-y-2">
          <p className="text-sm font-semibold text-[#0F172A]">Recorded Direct &amp; Shared Expenses ({tExpenses.length})</p>
          <div className="divide-y divide-[#E2E8F0] text-xs">
            {tExpenses.map((e) => (
              <div key={e.id} className="py-2 flex items-center justify-between gap-2">
                <div>
                  <span className="font-medium capitalize">{e.category.replace(/_/g, ' ')}</span> — {e.description}{' '}
                  <span className="text-[#64748B]">({formatDateIN(e.expense_date)} • {e.allocation_method.replace(/_/g, ' ')})</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold tabular-nums">{formatINR(e.amount)}</span>
                  <button type="button" onClick={() => deleteCustomerExpense(e.id)} className="text-[#DC2626] p-1 hover:bg-red-50 rounded">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal open={expOpen} onClose={() => setExpOpen(false)} title="Add Direct / Shared Customer Expense" maxWidth="max-w-md">
        <form onSubmit={handleAddExpense} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Expense Date</Label><Input type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} /></div>
            <div><Label>Amount (₹) *</Label><Input type="number" min="1" step="0.01" value={expAmount} onChange={(e) => setExpAmount(e.target.value)} required /></div>
          </div>
          <div>
            <Label>Category</Label>
            <Select value={expCategory} onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}>
              {['vehicle_rent', 'fuel', 'driver_expense', 'loading_unloading', 'packing', 'transportation', 'delivery_charge', 'labour', 'damage', 'wastage', 'other_direct'].map((c) => (
                <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Allocation Method</Label>
            <Select value={expMethod} onChange={(e) => setExpMethod(e.target.value as ExpenseAllocationMethod)}>
              <option value="direct_customer">Direct Customer Allocation</option>
              <option value="equal">Equal Across All Customers</option>
              <option value="sales_value">Proportional to Sales Value</option>
              <option value="delivery_count">Proportional to Delivery Count</option>
            </Select>
          </div>
          {(expMethod === 'direct_customer' || expMethod === 'direct_site') && (
            <div>
              <Label>Customer *</Label>
              <Select value={expCustId} onChange={(e) => setExpCustId(e.target.value)}>
                {tCustomers.map((c) => <option key={c.id} value={c.id}>{c.business_name}</option>)}
              </Select>
            </div>
          )}
          <div><Label>Description</Label><Input value={expDesc} onChange={(e) => setExpDesc(e.target.value)} placeholder="e.g. Tempo diesel for Noida route" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setExpOpen(false)}>Cancel</Button>
            <Button type="submit">Save Expense</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

