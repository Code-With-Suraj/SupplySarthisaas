import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  Code2,
  Copy,
  FileSpreadsheet,
  LayoutDashboard,
  Plus,
  Printer,
  RotateCcw,
  ShoppingBag,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { formatINR } from '@/utils/formatters';

type SandboxTab =
  | 'dashboard'
  | 'orders'
  | 'billing'
  | 'customers'
  | 'ledger'
  | 'portal'
  | 'complaints'
  | 'tally';

interface DemoOrder {
  id: string;
  customer: string;
  site: string;
  date: string;
  item: string;
  qty: number;
  rate: number;
  status: 'Pending' | 'Dispatched' | 'Delivered';
}

interface DemoInvoice {
  no: string;
  period: string;
  customer: string;
  site: string;
  challans: number;
  taxable: number;
  taxType: 'CGST/SGST' | 'IGST';
  taxAmount: number;
  status: 'Paid' | 'Pending';
}

interface DemoLedgerRow {
  id: string;
  date: string;
  desc: string;
  ref: string;
  debit: number;
  credit: number;
}

interface DemoComplaint {
  id: string;
  site: string;
  type: string;
  remarks: string;
  creditAmount: number;
  status: 'Open' | 'Credit Note Issued';
}

const INITIAL_DEMO_ORDERS: DemoOrder[] = [
  {
    id: 'ORD-1205',
    customer: 'ABC Corporate Catering',
    site: 'Noida Sector 62',
    date: '19-12-2026',
    item: 'Fresh Tomato Hybrid (KG)',
    qty: 120,
    rate: 25,
    status: 'Pending',
  },
  {
    id: 'ORD-1204',
    customer: 'ABC Corporate Catering',
    site: 'Gurugram Cyber City',
    date: '19-12-2026',
    item: 'Fresh Tomato Hybrid (KG)',
    qty: 80,
    rate: 27,
    status: 'Dispatched',
  },
  {
    id: 'ORD-1203',
    customer: 'Grand Spice Hotels',
    site: 'Connaught Place Kitchen',
    date: '18-12-2026',
    item: 'Red Onion Nashik (KG)',
    qty: 200,
    rate: 34,
    status: 'Delivered',
  },
];

const DEMO_INVOICES: DemoInvoice[] = [
  {
    no: 'INV-2627-089',
    period: 'Nov 2026 Consolidated (28 Challans)',
    customer: 'ABC Corporate Catering',
    site: 'Noida Sector 62',
    challans: 28,
    taxable: 64000,
    taxType: 'CGST/SGST',
    taxAmount: 3200,
    status: 'Pending',
  },
  {
    no: 'INV-2627-090',
    period: 'Nov 2026 Consolidated (22 Challans)',
    customer: 'Grand Spice Hotels',
    site: 'Gurugram DLF Phase 3',
    challans: 22,
    taxable: 82500,
    taxType: 'IGST',
    taxAmount: 4125,
    status: 'Paid',
  },
];

const INITIAL_LEDGER: DemoLedgerRow[] = [
  { id: 'LED-001', date: '01-12-2026', desc: 'Opening Balance', ref: 'OPN-FY26', debit: 18500, credit: 0 },
  { id: 'LED-002', date: '05-12-2026', desc: 'Monthly GST Invoice (28 Challans)', ref: 'INV-2627-089', debit: 67200, credit: 0 },
  { id: 'LED-003', date: '10-12-2026', desc: 'NEFT Receipt (FIFO Settled)', ref: 'UTR-9482716', debit: 0, credit: 40000 },
  { id: 'LED-004', date: '14-12-2026', desc: 'Credit Note — Short Supply Claim', ref: 'CN-2627-012', debit: 0, credit: 3350 },
];

const INITIAL_COMPLAINTS: DemoComplaint[] = [
  {
    id: 'CMP-552',
    site: 'Noida Sector 62',
    type: 'Short Supply / Missing Items',
    remarks: '5 KG Tomato short on morning delivery challan CH-418.',
    creditAmount: 125,
    status: 'Open',
  },
  {
    id: 'CMP-551',
    site: 'Gurugram Cyber City',
    type: 'Damaged Goods in Transit',
    remarks: 'Crushed capsicum crate adjusted via Credit Note.',
    creditAmount: 850,
    status: 'Credit Note Issued',
  },
];

const BUYER_SUPPLIERS = [
  { id: 'fresh-basket', name: 'Fresh Basket Wholesale', category: 'Vegetables & Fruits', due: 42350, pending: 2 },
  { id: 'sharma-grocery', name: 'Sharma Grocery Traders', category: 'Grocery & Staples', due: 18900, pending: 1 },
  { id: 'national-dairy', name: 'National Dairy Products', category: 'Dairy & Cold Chain', due: 11200, pending: 0 },
];

const TABS: { id: SandboxTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard Hub', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders Pipeline', icon: ShoppingBag },
  { id: 'billing', label: 'GST Invoicing', icon: FileSpreadsheet },
  { id: 'customers', label: 'Client & Sites', icon: Users },
  { id: 'ledger', label: 'Client Ledger', icon: Wallet },
  { id: 'portal', label: 'Buyer Self-Portal', icon: Building2 },
  { id: 'complaints', label: 'Issue Box', icon: AlertTriangle },
  { id: 'tally', label: 'Tally XML Sync', icon: Code2 },
];

const CATALOG_OPTIONS = [
  { label: 'Fresh Tomato Hybrid (KG) — Site Rate ₹25', name: 'Fresh Tomato Hybrid (KG)', rate: 25 },
  { label: 'Red Onion Nashik (KG) — Site Rate ₹34', name: 'Red Onion Nashik (KG)', rate: 34 },
  { label: 'Potato Agra (50kg Bag) — ₹1,150', name: 'Potato Agra (50kg Bag)', rate: 1150 },
  { label: 'Pure Cow Ghee (15L Tin) — ₹7,800', name: 'Pure Cow Ghee (15L Tin)', rate: 7800 },
];

export interface InteractiveSandboxProps {
  onOpenDemo?: (planName?: string) => void;
}

export function InteractiveSandbox({ onOpenDemo }: InteractiveSandboxProps = {}) {
  const [activeTab, setActiveTab] = useState<SandboxTab>('dashboard');
  const [orders, setOrders] = useState<DemoOrder[]>(INITIAL_DEMO_ORDERS);
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [orderCustomer, setOrderCustomer] = useState('ABC Corporate Catering');
  const [orderSite, setOrderSite] = useState('Noida Sector 62');
  const [orderItemIdx, setOrderItemIdx] = useState(0);
  const [orderQty, setOrderQty] = useState(50);

  const [previewInvoice, setPreviewInvoice] = useState<DemoInvoice | null>(null);

  const [ledger, setLedger] = useState<DemoLedgerRow[]>(INITIAL_LEDGER);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [payAmount, setPayAmount] = useState(15000);
  const [payRef, setPayRef] = useState('UPI-48291044');

  const [selectedSupplierId, setSelectedSupplierId] = useState(BUYER_SUPPLIERS[0].id);

  const [complaints, setComplaints] = useState<DemoComplaint[]>(INITIAL_COMPLAINTS);
  const [showComplaintForm, setShowComplaintForm] = useState(false);
  const [compSite, setCompSite] = useState('Noida Sector 62');
  const [compType, setCompType] = useState('Damaged Goods in Transit');
  const [compRemarks, setCompRemarks] = useState('');
  const [compAmount, setCompAmount] = useState(450);

  const [xmlGenerated, setXmlGenerated] = useState(false);
  const [xmlCopied, setXmlCopied] = useState(false);

  const selectedSupplier = BUYER_SUPPLIERS.find((s) => s.id === selectedSupplierId) ?? BUYER_SUPPLIERS[0];

  const totalOrderValue = orders.reduce((acc, o) => acc + o.qty * o.rate, 0);
  const runningBalance = ledger.reduce((acc, r) => acc + r.debit - r.credit, 0);

  const tallyXmlSample = `<ENVELOPE>
  <HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC><REPORTNAME>Vouchers</REPORTNAME></REQUESTDESC>
      <REQUESTDATA>
        <TALLYMESSAGE>
          <VOUCHER VCHTYPE="Sales" ACTION="Create">
            <DATE>20261219</DATE>
            <VOUCHERNUMBER>INV-2627-089</VOUCHERNUMBER>
            <PARTYLEDGERNAME>ABC Corporate Catering - Noida 62</PARTYLEDGERNAME>
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>Sales - GST 5%</LEDGERNAME>
              <AMOUNT>64000.00</AMOUNT>
            </ALLLEDGERENTRIES.LIST>
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>Output CGST 2.5%</LEDGERNAME>
              <AMOUNT>1600.00</AMOUNT>
            </ALLLEDGERENTRIES.LIST>
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>Output SGST 2.5%</LEDGERNAME>
              <AMOUNT>1600.00</AMOUNT>
            </ALLLEDGERENTRIES.LIST>
          </VOUCHER>
        </TALLYMESSAGE>
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;

  function handleAddOrder(e: FormEvent) {
    e.preventDefault();
    const item = CATALOG_OPTIONS[orderItemIdx];
    const nextNum = 1206 + orders.length;
    setOrders((prev) => [
      {
        id: `ORD-${nextNum}`,
        customer: orderCustomer,
        site: orderSite,
        date: '19-12-2026',
        item: item.name,
        qty: Math.max(1, orderQty),
        rate: item.rate,
        status: 'Pending',
      },
      ...prev,
    ]);
    setShowOrderForm(false);
  }

  function handleAddPayment(e: FormEvent) {
    e.preventDefault();
    if (payAmount <= 0) return;
    setLedger((prev) => [
      ...prev,
      {
        id: `LED-00${prev.length + 1}`,
        date: '19-12-2026',
        desc: 'Cash/Bank Receipt (FIFO Settled)',
        ref: payRef || 'UTR-DEMO',
        debit: 0,
        credit: payAmount,
      },
    ]);
    setShowPaymentForm(false);
  }

  function handleAddComplaint(e: FormEvent) {
    e.preventDefault();
    if (!compRemarks.trim()) return;
    setComplaints((prev) => [
      {
        id: `CMP-${553 + prev.length}`,
        site: compSite,
        type: compType,
        remarks: compRemarks.trim(),
        creditAmount: Math.max(0, compAmount),
        status: 'Credit Note Issued',
      },
      ...prev,
    ]);
    setCompRemarks('');
    setShowComplaintForm(false);
  }

  function handleResetDemo() {
    setOrders(INITIAL_DEMO_ORDERS);
    setLedger(INITIAL_LEDGER);
    setComplaints(INITIAL_COMPLAINTS);
    setPreviewInvoice(null);
    setSelectedSupplierId(BUYER_SUPPLIERS[0].id);
    setShowOrderForm(false);
    setShowPaymentForm(false);
    setShowComplaintForm(false);
    setXmlGenerated(false);
    setXmlCopied(false);
  }

  async function handleCopyXml() {
    try {
      await navigator.clipboard.writeText(tallyXmlSample);
      setXmlCopied(true);
      setTimeout(() => setXmlCopied(false), 2000);
    } catch {
      setXmlCopied(false);
    }
  }

  return (
    <section id="sandbox" className="py-16 sm:py-24 bg-[#F8FAFC] border-y border-[#E2E8F0]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
              Interactive Product Sandbox
            </p>
            <h2 className="mt-2 font-display text-[clamp(1.85rem,3.2vw,2.6rem)] font-bold tracking-[-0.025em] leading-[1.15] text-[#0F172A]">
              Experience SupplySarthi Before You Buy
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#475569]">
              Explore a sample supply business and see how orders, deliveries, billing and payments work together.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              id="sandbox-reset-btn"
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#334155] hover:border-[#15803D] hover:text-[#15803D] transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Demo
            </button>
            {onOpenDemo && (
              <button
                type="button"
                onClick={() => onOpenDemo()}
                className="rounded-lg bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#14532D] transition-colors"
              >
                Book Guided Demo
              </button>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-[14px] border border-[#E2E8F0] bg-white shadow-sm">
          {/* Simulated app window header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] bg-[#052E16] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-300/60" aria-hidden="true" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-300/60" aria-hidden="true" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-300/60" aria-hidden="true" />
              <span className="ml-2 font-mono text-xs text-emerald-100">SupplySarthi Demo Workspace</span>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
              Sample Demonstration Data
            </span>
          </div>

          {/* 8 interactive tabs */}
          <div
            role="tablist"
            aria-label="Interactive product simulator tabs"
            className="flex overflow-x-auto border-b border-[#E2E8F0] bg-[#F8FAFC] px-2 py-2 gap-1"
          >
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  id={`tab-btn-${t.id}`}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#15803D] text-white'
                      : 'text-[#475569] hover:bg-white hover:text-[#15803D]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Tab content viewport */}
          <div id="sandbox-content-viewport" className="p-5 sm:p-7 min-h-[380px]">
            {activeTab === 'dashboard' && (
              <div id="view-pane-dashboard" className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900">Operations Control Panel</h3>
                    <p className="text-xs text-slate-500">Live overview synced across orders, challans, GST bills, and ledger.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('tally')}
                    className="rounded-lg border border-[#DCFCE7] bg-[#F0FDF4] px-3 py-1.5 text-xs font-semibold text-[#15803D] hover:bg-[#DCFCE7]"
                  >
                    Generate Tally XML →
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-medium text-slate-500">Active Pipeline Value</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-slate-950 tabular-nums">
                      {formatINR(totalOrderValue)}
                    </p>
                    <p className="mt-1 text-[11px] font-medium text-emerald-600">{orders.length} active demo bookings</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-medium text-slate-500">Customer Outstanding (Ledger)</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-slate-950 tabular-nums">
                      {formatINR(runningBalance)}
                    </p>
                    <p className="mt-1 text-[11px] font-medium text-amber-600">FIFO ageing active</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-medium text-slate-500">Quality Claims & Credit Notes</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-slate-950 tabular-nums">
                      {complaints.length} Claims
                    </p>
                    <p className="mt-1 text-[11px] font-medium text-[#15803D]">Auto-linked to ledger</p>
                  </div>
                </div>

                {/* Simple SVG weekly bar visualization */}
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-xs font-bold text-slate-800">Weekly Operations Volume (Simulation)</p>
                    <span className="text-[11px] text-slate-500">₹ Lakhs / Day</span>
                  </div>
                  <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
                    {[
                      { d: 'Mon', h: 48 },
                      { d: 'Tue', h: 66 },
                      { d: 'Wed', h: 58 },
                      { d: 'Thu', h: 82 },
                      { d: 'Fri', h: 94 },
                      { d: 'Sat', h: 72 },
                      { d: 'Sun', h: 40 },
                    ].map((b) => (
                      <div key={b.d} className="flex flex-col items-center gap-1.5 h-full justify-end">
                        <div
                          className="w-full max-w-[44px] rounded-t-md bg-gradient-to-t from-[#15803D] to-[#22C55E] transition-all"
                          style={{ height: `${b.h}%` }}
                        />
                        <span className="text-[10px] font-medium text-slate-500">{b.d}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'orders' && (
              <div id="view-pane-orders" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900">Orders Dispatch Pipeline</h3>
                    <p className="text-xs text-slate-500">Try adding a demo booking with site-specific pricing below.</p>
                  </div>
                  <button
                    id="order-add-btn"
                    type="button"
                    onClick={() => setShowOrderForm(!showOrderForm)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Demo Order
                  </button>
                </div>

                {showOrderForm && (
                  <form
                    onSubmit={handleAddOrder}
                    className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-xl border border-[#DCFCE7] bg-[#F0FDF4] p-4"
                  >
                    <input
                      value={orderCustomer}
                      onChange={(e) => setOrderCustomer(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                      placeholder="Customer"
                    />
                    <input
                      value={orderSite}
                      onChange={(e) => setOrderSite(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                      placeholder="Delivery Site"
                    />
                    <select
                      value={orderItemIdx}
                      onChange={(e) => setOrderItemIdx(Number(e.target.value))}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                    >
                      {CATALOG_OPTIONS.map((c, i) => (
                        <option key={c.name} value={i}>{c.label}</option>
                      ))}
                    </select>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min={1}
                        value={orderQty}
                        onChange={(e) => setOrderQty(Number(e.target.value))}
                        className="w-20 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                      />
                      <button
                        type="submit"
                        className="flex-1 rounded-lg bg-[#15803D] px-3 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
                      >
                        Save
                      </button>
                    </div>
                  </form>
                )}

                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-3.5 py-2.5 font-semibold">Order ID</th>
                        <th className="px-3.5 py-2.5 font-semibold">Customer & Site</th>
                        <th className="px-3.5 py-2.5 font-semibold">Item</th>
                        <th className="px-3.5 py-2.5 font-semibold text-right">Qty × Rate</th>
                        <th className="px-3.5 py-2.5 font-semibold text-right">Amount</th>
                        <th className="px-3.5 py-2.5 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {orders.map((o) => (
                        <tr key={o.id} className="hover:bg-slate-50/70">
                          <td className="px-3.5 py-2.5 font-mono font-semibold text-[#15803D]">{o.id}</td>
                          <td className="px-3.5 py-2.5">
                            <div className="font-semibold text-slate-900">{o.customer}</div>
                            <div className="text-[11px] text-slate-500">{o.site} • {o.date}</div>
                          </td>
                          <td className="px-3.5 py-2.5 text-slate-700">{o.item}</td>
                          <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-600">
                            {o.qty} × ₹{o.rate}
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900">
                            {formatINR(o.qty * o.rate)}
                          </td>
                          <td className="px-3.5 py-2.5">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                o.status === 'Delivered'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : o.status === 'Dispatched'
                                  ? 'bg-blue-50 text-blue-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {o.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'billing' && (
              <div id="view-pane-billing" className="space-y-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900">Monthly Consolidated GST Billing Vault</h3>
                  <p className="text-xs text-slate-500">Combine dozens of daily delivery challans into a single compliant Tax Invoice with zero duplicate billing.</p>
                </div>
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-3.5 py-2.5 font-semibold">Invoice No</th>
                        <th className="px-3.5 py-2.5 font-semibold">Customer & Site</th>
                        <th className="px-3.5 py-2.5 font-semibold">Consolidated</th>
                        <th className="px-3.5 py-2.5 font-semibold text-right">Taxable</th>
                        <th className="px-3.5 py-2.5 font-semibold text-right">GST Total</th>
                        <th className="px-3.5 py-2.5 font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {DEMO_INVOICES.map((inv) => (
                        <tr key={inv.no}>
                          <td className="px-3.5 py-3 font-mono font-semibold text-[#15803D]">{inv.no}</td>
                          <td className="px-3.5 py-3">
                            <div className="font-semibold text-slate-900">{inv.customer}</div>
                            <div className="text-[11px] text-slate-500">{inv.site}</div>
                          </td>
                          <td className="px-3.5 py-3 text-slate-600">{inv.period}</td>
                          <td className="px-3.5 py-3 text-right font-mono tabular-nums">{formatINR(inv.taxable)}</td>
                          <td className="px-3.5 py-3 text-right font-mono font-bold tabular-nums text-slate-900">
                            {formatINR(inv.taxable + inv.taxAmount)}
                            <span className="block text-[10px] font-normal text-slate-500">{inv.taxType}</span>
                          </td>
                          <td className="px-3.5 py-3">
                            <button
                              type="button"
                              onClick={() => setPreviewInvoice(inv)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-[#15803D] hover:text-[#15803D]"
                            >
                              <Printer className="h-3.5 w-3.5" />
                              Print View
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {previewInvoice && (
                  <div className="rounded-xl border-2 border-[#DCFCE7] bg-[#F0FDF4] p-5">
                    <div className="flex items-start justify-between gap-4 border-b border-[#DCFCE7] pb-3">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#15803D]">Sample Tax Invoice Preview</p>
                        <p className="font-mono text-sm font-bold text-slate-950">{previewInvoice.no}</p>
                        <p className="text-xs text-slate-600">Bill To: {previewInvoice.customer} ({previewInvoice.site})</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPreviewInvoice(null)}
                        className="rounded-lg p-1 text-slate-500 hover:bg-white"
                        aria-label="Close invoice preview"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div><span className="text-slate-500 block">Challans Merged</span><strong>{previewInvoice.challans}</strong></div>
                      <div><span className="text-slate-500 block">Taxable Subtotal</span><strong className="font-mono">{formatINR(previewInvoice.taxable)}</strong></div>
                      <div><span className="text-slate-500 block">{previewInvoice.taxType}</span><strong className="font-mono">{formatINR(previewInvoice.taxAmount)}</strong></div>
                      <div><span className="text-slate-500 block">Grand Total</span><strong className="font-mono text-[#15803D]">{formatINR(previewInvoice.taxable + previewInvoice.taxAmount)}</strong></div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'customers' && (
              <div id="view-pane-customers" className="space-y-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900">Multi-Site Customers & 3-Level Pricing</h3>
                  <p className="text-xs text-slate-500">Priority enforced automatically in PostgreSQL: <strong>Site Price → Customer Price → Default Price</strong>.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    {
                      name: 'ABC Corporate Catering',
                      site: 'Noida Sector 62',
                      gstin: '09AABCA1234C1Z2',
                      item: 'Fresh Tomato Hybrid (KG)',
                      defaultRate: 30,
                      customerRate: 28,
                      siteRate: 25,
                      applied: 'Site Price Applied',
                    },
                    {
                      name: 'ABC Corporate Catering',
                      site: 'Gurugram Cyber City',
                      gstin: '06AABCA1234C1Z8',
                      item: 'Fresh Tomato Hybrid (KG)',
                      defaultRate: 30,
                      customerRate: 28,
                      siteRate: 27,
                      applied: 'Site Price Applied',
                    },
                    {
                      name: 'Grand Spice Hotels',
                      site: 'Connaught Place',
                      gstin: '07AABCG5678D1Z5',
                      item: 'Fresh Tomato Hybrid (KG)',
                      defaultRate: 30,
                      customerRate: 28,
                      siteRate: null,
                      applied: 'Customer Price Fallback',
                    },
                  ].map((c) => (
                    <div key={`${c.name}-${c.site}`} className="rounded-xl border border-slate-200 p-4 space-y-2.5">
                      <div>
                        <p className="font-semibold text-sm text-slate-950">{c.name}</p>
                        <p className="text-xs text-[#15803D] font-medium">{c.site}</p>
                        <p className="font-mono text-[10px] text-slate-500 mt-0.5">GSTIN: {c.gstin}</p>
                      </div>
                      <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5 text-[11px] space-y-1">
                        <p className="font-semibold text-slate-800">{c.item}</p>
                        <div className="flex justify-between"><span className="text-slate-500">Default Rate</span><span className="font-mono line-through text-slate-400">₹{c.defaultRate}/KG</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">Customer Rate</span><span className="font-mono text-slate-600">₹{c.customerRate}/KG</span></div>
                        <div className="flex justify-between font-bold text-emerald-700">
                          <span>Effective Rate</span>
                          <span className="font-mono">₹{c.siteRate ?? c.customerRate}/KG</span>
                        </div>
                      </div>
                      <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                        {c.applied}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'ledger' && (
              <div id="view-pane-ledger" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900">Real-Time Running Ledger & FIFO Settlement</h3>
                    <p className="text-xs text-slate-500">
                      Current Outstanding: <strong className="font-mono text-[#15803D]">{formatINR(runningBalance)}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPaymentForm(!showPaymentForm)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Record Payment
                  </button>
                </div>

                {showPaymentForm && (
                  <form
                    onSubmit={handleAddPayment}
                    className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4"
                  >
                    <input
                      type="number"
                      min={1}
                      value={payAmount}
                      onChange={(e) => setPayAmount(Number(e.target.value))}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                      placeholder="Amount (₹)"
                    />
                    <input
                      value={payRef}
                      onChange={(e) => setPayRef(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                      placeholder="UTR / GPay Ref"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Commit Receipt
                    </button>
                  </form>
                )}

                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-3.5 py-2.5 font-semibold">Date</th>
                        <th className="px-3.5 py-2.5 font-semibold">Description</th>
                        <th className="px-3.5 py-2.5 font-semibold">Ref</th>
                        <th className="px-3.5 py-2.5 font-semibold text-right">Debit (+)</th>
                        <th className="px-3.5 py-2.5 font-semibold text-right">Credit (-)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {ledger.map((r) => (
                        <tr key={r.id}>
                          <td className="px-3.5 py-2.5 text-slate-500">{r.date}</td>
                          <td className="px-3.5 py-2.5 font-medium text-slate-900">{r.desc}</td>
                          <td className="px-3.5 py-2.5 font-mono text-[#15803D]">{r.ref}</td>
                          <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-red-600">
                            {r.debit ? formatINR(r.debit) : '—'}
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-emerald-600">
                            {r.credit ? formatINR(r.credit) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'portal' && (
              <div id="view-pane-portal" className="space-y-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900">Multi-Supplier Buyer Self-Service Portal</h3>
                  <p className="text-xs text-slate-500">One buyer login switches seamlessly between connected suppliers without mixing carts, pricing, or ledgers.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {BUYER_SUPPLIERS.map((sup) => (
                    <button
                      key={sup.id}
                      type="button"
                      onClick={() => setSelectedSupplierId(sup.id)}
                      className={`rounded-xl border px-3.5 py-2 text-left text-xs transition-colors ${
                        selectedSupplierId === sup.id
                          ? 'border-[#15803D] bg-[#F0FDF4] text-[#14532D] font-semibold'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="block">{sup.name}</span>
                      <span className="text-[10px] text-slate-500">{sup.category}</span>
                    </button>
                  ))}
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs text-slate-500">Active Supplier Context</p>
                    <p className="mt-1 text-base font-bold text-slate-950">{selectedSupplier.name}</p>
                    <p className="text-xs text-slate-600 mt-0.5">Category: {selectedSupplier.category}</p>
                    <div className="mt-3 flex gap-4 text-xs">
                      <div><span className="text-slate-500 block">Outstanding Due</span><strong className="font-mono text-[#15803D]">{formatINR(selectedSupplier.due)}</strong></div>
                      <div><span className="text-slate-500 block">Open Orders</span><strong className="font-mono">{selectedSupplier.pending}</strong></div>
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-slate-900">Buyer Actions Available 24/7</p>
                      <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
                        <li>• Place daily orders using site-approved rates</li>
                        <li>• Download delivery challans & monthly GST PDFs</li>
                        <li>• View statement & raise short-supply claims</li>
                      </ul>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="self-start rounded-lg bg-[#15803D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#14532D]"
                    >
                      Open Booking Sheet →
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'complaints' && (
              <div id="view-pane-complaints" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900">Issue Box & Credit Note Engine</h3>
                    <p className="text-xs text-slate-500">Log short supply or transit damage claims and approve credit notes synced to the ledger.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowComplaintForm(!showComplaintForm)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    File Claim & Issue Credit Note
                  </button>
                </div>

                {showComplaintForm && (
                  <form onSubmit={handleAddComplaint} className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-xl border border-[#DCFCE7] bg-[#F0FDF4] p-4">
                    <input
                      value={compSite}
                      onChange={(e) => setCompSite(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                      placeholder="Site"
                    />
                    <select
                      value={compType}
                      onChange={(e) => setCompType(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                    >
                      <option>Damaged Goods in Transit</option>
                      <option>Short Supply / Missing Items</option>
                      <option>Incorrect Rate Billing</option>
                    </select>
                    <input
                      value={compRemarks}
                      onChange={(e) => setCompRemarks(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                      placeholder="Claim remarks..."
                    />
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={compAmount}
                        onChange={(e) => setCompAmount(Number(e.target.value))}
                        className="w-20 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                      />
                      <button type="submit" className="flex-1 rounded-lg bg-emerald-600 px-2.5 py-2 text-xs font-semibold text-white">
                        Approve
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-2.5">
                  {complaints.map((c) => (
                    <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 text-xs">
                      <div>
                        <span className="font-mono font-semibold text-[#15803D] mr-2">{c.id}</span>
                        <strong className="text-slate-900">{c.type}</strong>
                        <span className="text-slate-500 ml-2">({c.site})</span>
                        <p className="text-slate-600 mt-1">{c.remarks}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono font-bold text-slate-900">{formatINR(c.creditAmount)}</p>
                        <span
                          className={`mt-1 inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                            c.status === 'Credit Note Issued' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {c.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'tally' && (
              <div id="view-pane-tally" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900">Tally XML Export Hub</h3>
                    <p className="text-xs text-slate-500">Compile error-free Tally XML vouchers ready for <strong>Import of Data → Vouchers</strong>.</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setXmlGenerated(true)}
                      className="rounded-lg bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
                    >
                      Compile & Generate XML
                    </button>
                    {xmlGenerated && (
                      <button
                        type="button"
                        onClick={handleCopyXml}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {xmlCopied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                        {xmlCopied ? 'Copied!' : 'Copy XML'}
                      </button>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs font-mono text-emerald-300 overflow-x-auto">
                  {xmlGenerated ? (
                    <pre className="leading-relaxed">{tallyXmlSample}</pre>
                  ) : (
                    <p className="text-slate-400">
                      Click &ldquo;Compile &amp; Generate XML&rdquo; to preview a live Tally Prime / ERP 9 voucher export for invoice INV-2627-089.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

