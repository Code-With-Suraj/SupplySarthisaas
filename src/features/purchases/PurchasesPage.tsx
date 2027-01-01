import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Building2,
  ClipboardCheck,
  Edit3,
  Eye,
  FileDown,
  FileSpreadsheet,
  FileText,
  MessageCircle,
  PackageCheck,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  Wallet,
  XCircle,
} from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { ProductThumbnail } from '@/components/ui/ProductThumbnail';
import { SearchableSelect, type SearchableOption } from '@/components/ui/SearchableSelect';
import { PlanUpgradeGate } from '@/components/ui/PlanUpgradeGate';
import { useAppStore } from '@/services/engine';
import { formatDateIN, formatINR, formatQty, round2 } from '@/utils/formatters';
import { downloadPurchaseOrderPDF } from '@/services/documents';
import { sbMarkPOPrinted, sbMarkPOShared } from '@/services/supabaseSync';
import { INDIAN_STATES, getStateCodeByName } from '@/utils/indiaStates';
import { getPlanFeatures } from '@/utils/planFeatures';
import { PurchaseOrder, PurchaseOrderStatus, Vendor } from '@/types/database';
import {
  VendorLedgerPanel,
  VendorNotesPanel,
  VendorPaymentsPanel,
  computeVendorBalance,
} from '@/features/purchases/VendorAccountingPanels';
import { toast } from 'sonner';

interface POLineDraft {
  product_id: string;
  ordered_qty: string;
  unit_rate: string;
  gst_rate_pct: string;
}

interface VendorFormState {
  vendor_code: string;
  business_name: string;
  contact_person: string;
  mobile: string;
  email: string;
  gstin: string;
  address: string;
  city: string;
  state: string;
  state_code: string;
  pin_code: string;
  payment_terms: string;
  credit_period_days: string;
  bank_details: string;
  status: 'active' | 'inactive';
}

const EMPTY_VENDOR_FORM: VendorFormState = {
  vendor_code: '',
  business_name: '',
  contact_person: '',
  mobile: '',
  email: '',
  gstin: '',
  address: '',
  city: 'New Delhi',
  state: 'Delhi',
  state_code: '07',
  pin_code: '110033',
  payment_terms: 'Net 7 Days',
  credit_period_days: '7',
  bank_details: '',
  status: 'active',
};

function poStatusBadge(status: PurchaseOrderStatus): 'default' | 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (status) {
    case 'received':
      return 'success';
    case 'partially_received':
      return 'warning';
    case 'ordered':
      return 'info';
    case 'cancelled':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function PurchasesPage() {
  const {
    session,
    tenants,
    plans,
    subscriptions,
    products,
    vendors,
    purchaseOrders,
    goodsReceipts,
    inventoryItems,
    vendorPayments,
    vendorCreditNotes,
    vendorDebitNotes,
    vendorLedgerEntries,
    upsertVendor,
    toggleVendorStatus,
    createPurchaseOrder,
    updatePurchaseOrderStatus,
    recordGoodsReceipt,
  } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tenant = tenants.find((t) => t.id === tenantId);
  const activeSub = subscriptions.find((s) => s.tenant_id === tenantId);
  const activePlan = plans.find((p) => p.code === activeSub?.plan_code);
  const planFeatures = getPlanFeatures(activeSub?.plan_code, activePlan, activeSub);

  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState<'pos' | 'grns' | 'vendors' | 'payments' | 'ledger' | 'notes'>('pos');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PurchaseOrderStatus>('all');

  // Vendor modal state
  const [vendorModalOpen, setVendorModalOpen] = useState(false);
  const [editingVendorId, setEditingVendorId] = useState<string | null>(null);
  const [vendorForm, setVendorForm] = useState<VendorFormState>(EMPTY_VENDOR_FORM);

  // PO Create modal state
  const [poModalOpen, setPoModalOpen] = useState(false);
  const [poVendorId, setPoVendorId] = useState('');
  const [poDate, setPoDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [poExpectedDate, setPoExpectedDate] = useState(() => new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10));
  const [poRemarks, setPoRemarks] = useState('');
  const [poLines, setPoLines] = useState<POLineDraft[]>([]);

  // View PO modal
  const [viewPo, setViewPo] = useState<PurchaseOrder | null>(null);

  // GRN modal state
  const [grnPo, setGrnPo] = useState<PurchaseOrder | null>(null);
  const [grnDate, setGrnDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [grnBillNo, setGrnBillNo] = useState('');
  const [grnWarehouse, setGrnWarehouse] = useState('Main Store');
  const [grnRemarks, setGrnRemarks] = useState('');
  const [grnQtys, setGrnQtys] = useState<Record<string, { qty: string; batch: string; expiry: string }>>({});

  const tVendors = useMemo(() => vendors.filter((v) => v.tenant_id === tenantId), [vendors, tenantId]);
  const tProducts = useMemo(() => products.filter((p) => p.tenant_id === tenantId && !p.is_archived), [products, tenantId]);
  const tPOs = useMemo(() => purchaseOrders.filter((p) => p.tenant_id === tenantId), [purchaseOrders, tenantId]);
  const tGRNs = useMemo(() => goodsReceipts.filter((g) => g.tenant_id === tenantId), [goodsReceipts, tenantId]);
  const tVendorPayments = useMemo(() => vendorPayments.filter((p) => p.tenant_id === tenantId), [vendorPayments, tenantId]);
  const tVendorNotesCount = useMemo(
    () =>
      vendorCreditNotes.filter((n) => n.tenant_id === tenantId).length +
      vendorDebitNotes.filter((n) => n.tenant_id === tenantId).length,
    [vendorCreditNotes, vendorDebitNotes, tenantId]
  );
  const tVendorLedger = useMemo(
    () => vendorLedgerEntries.filter((l) => l.tenant_id === tenantId),
    [vendorLedgerEntries, tenantId]
  );
  const totalVendorPayable = useMemo(
    () => round2(tVendorLedger.reduce((s, e) => s + e.credit - e.debit, 0)),
    [tVendorLedger]
  );

  const openCreatePO = (prefillProductId?: string) => {
    const activeVendor = tVendors.find((v) => v.status === 'active') ?? tVendors[0];
    setPoVendorId(activeVendor?.id ?? '');
    setPoDate(new Date().toISOString().slice(0, 10));
    setPoExpectedDate(new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10));
    setPoRemarks('');
    const targetProd = (prefillProductId ? tProducts.find((p) => p.id === prefillProductId) : tProducts[0]) ?? tProducts[0];
    const inv = targetProd ? inventoryItems.find((i) => i.tenant_id === tenantId && i.product_id === targetProd.id) : undefined;
    const suggestedQty = inv ? Math.max(10, inv.target_level - inv.stock_qty) : 25;
    setPoLines(
      targetProd
        ? [
            {
              product_id: targetProd.id,
              ordered_qty: String(suggestedQty),
              unit_rate: String(inv?.avg_cost ?? round2(targetProd.default_selling_price * 0.75)),
              gst_rate_pct: String(targetProd.gst_rate_pct),
            },
          ]
        : []
    );
    setPoModalOpen(true);
  };

  // Support deep link from Inventory Low Stock -> "Create PO"
  useEffect(() => {
    const prodId = searchParams.get('product');
    if (prodId && tProducts.length > 0) {
      openCreatePO(prodId);
      setSearchParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, tProducts.length]);

  const filteredPOs = useMemo(
    () =>
      tPOs
        .filter((p) => (statusFilter === 'all' ? true : p.status === statusFilter))
        .filter((p) => {
          const vName = tVendors.find((v) => v.id === p.vendor_id)?.business_name ?? '';
          return `${p.po_number} ${vName} ${p.remarks ?? ''}`.toLowerCase().includes(search.toLowerCase());
        }),
    [tPOs, tVendors, search, statusFilter]
  );

  const filteredGRNs = useMemo(
    () =>
      tGRNs.filter((g) => {
        const vName = tVendors.find((v) => v.id === g.vendor_id)?.business_name ?? '';
        return `${g.grn_number} ${g.po_number} ${g.vendor_bill_number ?? ''} ${vName}`
          .toLowerCase()
          .includes(search.toLowerCase());
      }),
    [tGRNs, tVendors, search]
  );

  const filteredVendors = useMemo(
    () =>
      tVendors.filter((v) =>
        `${v.vendor_code} ${v.business_name} ${v.contact_person} ${v.mobile} ${v.city} ${v.gstin ?? ''}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ),
    [tVendors, search]
  );

  // KPI metrics
  const totalPurchaseValue = useMemo(
    () => round2(tPOs.filter((p) => p.status !== 'cancelled').reduce((s, p) => s + p.grand_total, 0)),
    [tPOs]
  );
  const openPOCount = useMemo(
    () => tPOs.filter((p) => p.status === 'ordered' || p.status === 'partially_received').length,
    [tPOs]
  );

  // Live PO preview calculation
  const selectedVendor = tVendors.find((v) => v.id === poVendorId);
  const isInterStatePreview = (tenant?.state_code ?? '07') !== (selectedVendor?.state_code ?? '07');
  const poTotals = useMemo(() => {
    let taxable = 0;
    let tax = 0;
    for (const line of poLines) {
      const q = Number(line.ordered_qty) || 0;
      const r = Number(line.unit_rate) || 0;
      const g = selectedVendor?.gstin ? Number(line.gst_rate_pct) || 0 : 0;
      const lineSub = round2(q * r);
      const lineTax = round2((lineSub * g) / 100);
      taxable = round2(taxable + lineSub);
      tax = round2(tax + lineTax);
    }
    return { taxable, tax, grand: round2(taxable + tax) };
  }, [poLines, selectedVendor]);

  const vendorOptions = useMemo<SearchableOption[]>(
    () =>
      tVendors
        .filter((v) => v.status === 'active')
        .map((v) => ({
          value: v.id,
          label: v.business_name,
          sublabel: `${v.city ? `${v.city}, ` : ''}${v.state}${v.gstin ? ` • ${v.gstin}` : ' • Unregistered'}`,
        })),
    [tVendors]
  );

  const productOptions = useMemo<SearchableOption[]>(
    () =>
      tProducts.map((p) => {
        const inv = inventoryItems.find((i) => i.tenant_id === tenantId && i.product_id === p.id);
        const onHand = inv?.stock_qty ?? 0;
        const avgCost = inv?.avg_cost ?? round2((p.default_selling_price ?? 0) * 0.75);
        return {
          value: p.id,
          label: `${p.name} (${p.unit_code})`,
          sublabel: `Stock: ${formatQty(onHand)} ${p.unit_code} • Avg Cost: ${formatINR(avgCost)} • GST ${p.gst_rate_pct}%`,
        };
      }),
    [tProducts, inventoryItems, tenantId]
  );

  const handleSelectPOProduct = (idx: number, productId: string) => {
    const p = tProducts.find((x) => x.id === productId);
    const inv = p ? inventoryItems.find((i) => i.tenant_id === tenantId && i.product_id === p.id) : undefined;
    const next = [...poLines];
    next[idx] = {
      ...next[idx],
      product_id: productId,
      unit_rate: String(inv?.avg_cost ?? round2((p?.default_selling_price ?? 0) * 0.75)),
      gst_rate_pct: String(p?.gst_rate_pct ?? 0),
    };
    setPoLines(next);
  };

  const handleDownloadPOPdf = (po: PurchaseOrder) => {
    const vendor = tVendors.find((v) => v.id === po.vendor_id);
    if (!tenant) return;
    const settings = useAppStore.getState().businessSettings.find((b) => b.tenant_id === tenantId);
    downloadPurchaseOrderPDF({ po, tenant, vendor, settings });
    if (useAppStore.getState().dataSource === 'supabase') {
      void sbMarkPOPrinted(tenantId, po.id, po.pdf_download_count ?? 0);
    }
    toast.success(`Downloaded ${po.po_number}.pdf`);
  };

  const handleSharePOWhatsApp = (po: PurchaseOrder) => {
    const vendor = tVendors.find((v) => v.id === po.vendor_id);
    const phone = vendor?.mobile ? `91${vendor.mobile.replace(/\D/g, '').slice(-10)}` : '';
    const msg = `Purchase Order ${po.po_number} from ${tenant?.name ?? 'SupplySarthi'}\nDate: ${formatDateIN(po.po_date)}\nExpected Delivery: ${formatDateIN(po.expected_date)}\nTotal Amount: ${formatINR(po.grand_total)}\nItems: ${po.items.length}\n\nPlease find the PO PDF attached and confirm delivery schedule.`;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    if (useAppStore.getState().dataSource === 'supabase') {
      void sbMarkPOShared(tenantId, po.id);
    }
  };

  const handleAddPOLine = () => {
    const first = tProducts[0];
    if (!first) return;
    const inv = inventoryItems.find((i) => i.tenant_id === tenantId && i.product_id === first.id);
    setPoLines([
      ...poLines,
      {
        product_id: first.id,
        ordered_qty: '10',
        unit_rate: String(inv?.avg_cost ?? round2(first.default_selling_price * 0.75)),
        gst_rate_pct: String(first.gst_rate_pct),
      },
    ]);
  };

  const handleSavePO = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createPurchaseOrder({
      tenantId,
      vendorId: poVendorId,
      poDate,
      expectedDate: poExpectedDate,
      remarks: poRemarks.trim() || undefined,
      status: 'ordered',
      items: poLines.map((l) => ({
        product_id: l.product_id,
        ordered_qty: Number(l.ordered_qty) || 0,
        unit_rate: Number(l.unit_rate) || 0,
        gst_rate_pct: Number(l.gst_rate_pct) || 0,
      })),
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Purchase Order ${res.po?.po_number} created`);
    setPoModalOpen(false);
  };

  const openGRNModal = (po: PurchaseOrder) => {
    setGrnPo(po);
    setGrnDate(new Date().toISOString().slice(0, 10));
    setGrnBillNo('');
    setGrnWarehouse('Main Store');
    setGrnRemarks('');
    const init: Record<string, { qty: string; batch: string; expiry: string }> = {};
    po.items.forEach((it) => {
      const remaining = round2(Math.max(0, it.ordered_qty - it.received_qty));
      init[it.id] = { qty: remaining > 0 ? String(remaining) : '0', batch: '', expiry: '' };
    });
    setGrnQtys(init);
  };

  const handleReceiveGRN = (e: React.FormEvent) => {
    e.preventDefault();
    if (!grnPo) return;
    const items = grnPo.items.map((it) => ({
      po_item_id: it.id,
      received_qty: Number(grnQtys[it.id]?.qty) || 0,
      batch_number: grnQtys[it.id]?.batch,
      expiry_date: grnQtys[it.id]?.expiry,
    }));
    const res = recordGoodsReceipt({
      tenantId,
      poId: grnPo.id,
      receivedDate: grnDate,
      vendorBillNumber: grnBillNo,
      warehouseLocation: grnWarehouse,
      remarks: grnRemarks,
      items,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(
      planFeatures.inventoryControl
        ? `GRN ${res.grn?.grn_number} posted — Vendor Ledger & Inventory updated!`
        : `GRN ${res.grn?.grn_number} posted & Vendor Ledger updated!`
    );
    setGrnPo(null);
  };

  const openAddVendor = () => {
    setEditingVendorId(null);
    setVendorForm({
      ...EMPTY_VENDOR_FORM,
      state: tenant?.state ?? 'Delhi',
      state_code: tenant?.state_code ?? '07',
      city: tenant?.city ?? 'New Delhi',
    });
    setVendorModalOpen(true);
  };

  const openEditVendor = (v: Vendor) => {
    setEditingVendorId(v.id);
    setVendorForm({
      vendor_code: v.vendor_code,
      business_name: v.business_name,
      contact_person: v.contact_person,
      mobile: v.mobile,
      email: v.email ?? '',
      gstin: v.gstin ?? '',
      address: v.address,
      city: v.city,
      state: v.state,
      state_code: v.state_code,
      pin_code: v.pin_code,
      payment_terms: v.payment_terms,
      credit_period_days: String(v.credit_period_days),
      bank_details: v.bank_details ?? '',
      status: v.status,
    });
    setVendorModalOpen(true);
  };

  const handleSaveVendor = (e: React.FormEvent) => {
    e.preventDefault();
    const res = upsertVendor(tenantId, {
      ...(editingVendorId ? { id: editingVendorId } : {}),
      vendor_code: vendorForm.vendor_code.trim(),
      business_name: vendorForm.business_name.trim(),
      contact_person: vendorForm.contact_person.trim(),
      mobile: vendorForm.mobile.trim(),
      email: vendorForm.email.trim() || undefined,
      gstin: vendorForm.gstin.trim().toUpperCase() || undefined,
      address: vendorForm.address.trim(),
      city: vendorForm.city.trim(),
      state: vendorForm.state,
      state_code: vendorForm.state_code,
      pin_code: vendorForm.pin_code.trim(),
      payment_terms: vendorForm.payment_terms.trim() || `Net ${vendorForm.credit_period_days} Days`,
      credit_period_days: Number(vendorForm.credit_period_days) || 0,
      bank_details: vendorForm.bank_details.trim() || undefined,
      status: vendorForm.status,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(editingVendorId ? 'Vendor updated' : 'Vendor added');
    setVendorModalOpen(false);
    setEditingVendorId(null);
  };

  if (!planFeatures.procurementStock) {
    return (
      <PlanUpgradeGate
        featureName="Procurement & Stock"
        description="Manage Vendors, Purchase Orders, Goods Receipt Notes (GRN), Vendor Payments, and Vendor Ledgers on Growth & Business plans."
        currentPlanCode={activeSub?.plan_code}
        subscription={activeSub}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Purchase Management</h1>
          <p className="text-xs text-[#64748B]">
            Vendors, GST Purchase Orders, GRNs, Vendor Payments, Ledger &amp; Credit/Debit Notes
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={openAddVendor}>
            <Building2 className="w-3.5 h-3.5" /> Add Vendor
          </Button>
          <Button size="sm" onClick={() => openCreatePO()} disabled={tVendors.length === 0}>
            <Plus className="w-3.5 h-3.5" /> New Purchase Order
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-[11px] font-medium text-[#64748B]">Active Vendors</p>
          <p className="text-xl font-bold text-[#0F172A] mt-1 tabular-nums">
            {tVendors.filter((v) => v.status === 'active').length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium text-[#64748B]">Open Purchase Orders</p>
          <p className="text-xl font-bold text-[#2563EB] mt-1 tabular-nums">{openPOCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium text-[#64748B]">Total Purchases</p>
          <p className="text-xl font-bold text-[#15803D] mt-1 tabular-nums">{formatINR(totalPurchaseValue)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium text-[#64748B]">Total Vendor Payable</p>
          <p className={`text-xl font-bold mt-1 tabular-nums ${totalVendorPayable > 0 ? 'text-[#DC2626]' : 'text-[#15803D]'}`}>
            {formatINR(Math.abs(totalVendorPayable))}
            <span className="text-[10px] font-semibold ml-1">{totalVendorPayable >= 0 ? 'Cr' : 'Dr'}</span>
          </p>
        </Card>
      </div>

      {/* Tabs + Filter */}
      <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-[#F1F5F9] p-1 rounded-lg">
          {[
            { id: 'pos', label: `POs (${tPOs.length})`, icon: ShoppingBag },
            { id: 'grns', label: `GRNs (${tGRNs.length})`, icon: PackageCheck },
            { id: 'vendors', label: `Vendors (${tVendors.length})`, icon: Building2 },
            { id: 'payments', label: `Payments (${tVendorPayments.length})`, icon: Wallet },
            { id: 'ledger', label: 'Vendor Ledger', icon: FileText },
            { id: 'notes', label: `CN / DN (${tVendorNotesCount})`, icon: FileSpreadsheet },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as 'pos' | 'grns' | 'vendors' | 'payments' | 'ledger' | 'notes')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  tab === t.id ? 'bg-white text-[#15803D] shadow-sm' : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            );
          })}
        </div>

        {tab !== 'ledger' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-60">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search PO, vendor, voucher..." className="pl-9" />
            </div>
            {tab === 'pos' && (
              <div className="w-44">
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | PurchaseOrderStatus)}>
                  <option value="all">All Status</option>
                  <option value="ordered">Ordered</option>
                  <option value="partially_received">Partially Received</option>
                  <option value="received">Received</option>
                  <option value="cancelled">Cancelled</option>
                </Select>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Tab 1: Purchase Orders */}
      {tab === 'pos' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-3 font-semibold">PO Number</th>
                  <th className="px-4 py-3 font-semibold">Vendor</th>
                  <th className="px-4 py-3 font-semibold">PO Date</th>
                  <th className="px-4 py-3 font-semibold">Expected</th>
                  <th className="px-4 py-3 font-semibold">Items</th>
                  <th className="px-4 py-3 font-semibold text-right">Amount</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredPOs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center">
                      {tVendors.length === 0 ? (
                        <div className="space-y-2.5 max-w-sm mx-auto">
                          <p className="text-sm font-semibold text-[#101828]">Add your first vendor</p>
                          <p className="text-xs text-[#667085]">
                            Add a vendor to start creating purchase orders and tracking payables.
                          </p>
                          <Button
                            size="sm"
                            onClick={openAddVendor}
                            className="bg-[#167A45] hover:bg-[#116338] text-white"
                          >
                            <Building2 className="w-3.5 h-3.5" /> Add Vendor
                          </Button>
                        </div>
                      ) : (
                        <div className="space-y-2.5 max-w-sm mx-auto">
                          <p className="text-sm font-semibold text-[#101828]">Create your first purchase order</p>
                          <p className="text-xs text-[#667085]">
                            Start procuring from your connected vendors and track goods receipt.
                          </p>
                          <Button
                            size="sm"
                            onClick={() => openCreatePO()}
                            className="bg-[#167A45] hover:bg-[#116338] text-white"
                          >
                            <Plus className="w-3.5 h-3.5" /> New Purchase Order
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredPOs.map((po) => {
                    const vendor = tVendors.find((v) => v.id === po.vendor_id);
                    const totalOrdered = po.items.reduce((s, i) => s + i.ordered_qty, 0);
                    const totalRecd = po.items.reduce((s, i) => s + i.received_qty, 0);
                    const canReceive = po.status === 'ordered' || po.status === 'partially_received';
                    return (
                      <tr key={po.id} className="hover:bg-[#F8FAFC]">
                        <td className="px-4 py-3 font-mono font-semibold text-[#0F172A]">{po.po_number}</td>
                        <td className="px-4 py-3">
                          <span className="font-medium text-[#0F172A]">{vendor?.business_name ?? 'Vendor'}</span>
                          <span className="block text-[11px] text-[#64748B]">
                            {po.is_inter_state ? 'Inter-State (IGST)' : 'Intra-State (CGST/SGST)'}
                          </span>
                        </td>
                        <td className="px-4 py-3">{formatDateIN(po.po_date)}</td>
                        <td className="px-4 py-3 text-[#64748B]">{formatDateIN(po.expected_date)}</td>
                        <td className="px-4 py-3 tabular-nums">
                          {po.items.length} SKU • {formatQty(totalRecd)}/{formatQty(totalOrdered)} recd
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatINR(po.grand_total)}</td>
                        <td className="px-4 py-3">
                          <Badge variant={poStatusBadge(po.status)}>{po.status.replace('_', ' ')}</Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {canReceive && (
                              <Button size="sm" onClick={() => openGRNModal(po)}>
                                <ClipboardCheck className="w-3.5 h-3.5" /> Receive GRN
                              </Button>
                            )}
                            <Button size="sm" variant="outline" onClick={() => handleDownloadPOPdf(po)} title="Download / Print PO PDF">
                              <FileDown className="w-3.5 h-3.5" /> PDF
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => setViewPo(po)} title="View PO">
                              <Eye className="w-3.5 h-3.5" />
                            </Button>
                            {po.status === 'ordered' && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  const res = updatePurchaseOrderStatus(tenantId, po.id, 'cancelled');
                                  if (res.ok) toast.success(`Cancelled ${po.po_number}`);
                                }}
                                title="Cancel PO"
                              >
                                <XCircle className="w-3.5 h-3.5 text-[#DC2626]" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Tab 2: GRN History */}
      {tab === 'grns' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-3 font-semibold">GRN #</th>
                  <th className="px-4 py-3 font-semibold">PO #</th>
                  <th className="px-4 py-3 font-semibold">Vendor</th>
                  <th className="px-4 py-3 font-semibold">Vendor Bill #</th>
                  <th className="px-4 py-3 font-semibold">Received Date</th>
                  <th className="px-4 py-3 font-semibold">Warehouse</th>
                  <th className="px-4 py-3 font-semibold">Items Received</th>
                  <th className="px-4 py-3 font-semibold text-right">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredGRNs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-[#64748B]">
                      No goods receipts recorded yet.
                    </td>
                  </tr>
                ) : (
                  filteredGRNs.map((g) => {
                    const v = tVendors.find((x) => x.id === g.vendor_id);
                    return (
                      <tr key={g.id} className="hover:bg-[#F8FAFC]">
                        <td className="px-4 py-3 font-mono font-semibold text-[#15803D]">{g.grn_number}</td>
                        <td className="px-4 py-3 font-mono">{g.po_number}</td>
                        <td className="px-4 py-3 font-medium">{v?.business_name ?? 'Vendor'}</td>
                        <td className="px-4 py-3 font-mono text-[#475569]">{g.vendor_bill_number || '—'}</td>
                        <td className="px-4 py-3">{formatDateIN(g.received_date)}</td>
                        <td className="px-4 py-3">{g.warehouse_location}</td>
                        <td className="px-4 py-3 text-[#475569]">
                          {g.items.map((it) => `${it.product_name} (${formatQty(it.received_qty)} ${it.unit_code})`).join(', ')}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatINR(g.total_value)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Tab 3: Vendors */}
      {tab === 'vendors' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Code</th>
                  <th className="px-4 py-3 font-semibold">Vendor Name</th>
                  <th className="px-4 py-3 font-semibold">Location & GST</th>
                  <th className="px-4 py-3 font-semibold">Terms</th>
                  <th className="px-4 py-3 font-semibold text-right">POs</th>
                  <th className="px-4 py-3 font-semibold text-right">Total Spend</th>
                  <th className="px-4 py-3 font-semibold text-right">Payable Bal</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredVendors.map((v) => {
                  const vPOs = tPOs.filter((p) => p.vendor_id === v.id && p.status !== 'cancelled');
                  const spend = round2(vPOs.reduce((s, p) => s + p.grand_total, 0));
                  const bal = computeVendorBalance(tVendorLedger, v.id);
                  return (
                    <tr key={v.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3 font-mono text-[11px]">{v.vendor_code}</td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-[#0F172A]">{v.business_name}</span>
                        <span className="block text-[11px] text-[#64748B]">
                          {v.contact_person} • {v.mobile}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span>
                          {v.city}, {v.state} ({v.state_code})
                        </span>
                        <span className="block font-mono text-[11px] text-[#64748B]">{v.gstin || 'Unregistered'}</span>
                      </td>
                      <td className="px-4 py-3">{v.payment_terms}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{vPOs.length}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatINR(spend)}</td>
                      <td className={`px-4 py-3 text-right font-semibold tabular-nums ${bal > 0 ? 'text-[#DC2626]' : 'text-[#15803D]'}`}>
                        {formatINR(Math.abs(bal))} <span className="text-[10px]">{bal >= 0 ? 'Cr' : 'Dr'}</span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={v.status === 'active' ? 'success' : 'neutral'}>{v.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button size="sm" variant="outline" onClick={() => openEditVendor(v)}>
                            <Edit3 className="w-3.5 h-3.5" /> Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              toggleVendorStatus(tenantId, v.id, v.status === 'active' ? 'inactive' : 'active');
                              toast.success(`Vendor marked ${v.status === 'active' ? 'inactive' : 'active'}`);
                            }}
                          >
                            {v.status === 'active' ? 'Disable' : 'Enable'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Tab 4: Vendor Payments */}
      {tab === 'payments' && <VendorPaymentsPanel tenantId={tenantId} search={search} />}

      {/* Tab 5: Vendor Ledger */}
      {tab === 'ledger' && <VendorLedgerPanel tenantId={tenantId} />}

      {/* Tab 6: Vendor Credit & Debit Notes */}
      {tab === 'notes' && <VendorNotesPanel tenantId={tenantId} search={search} />}

      {/* Create PO Modal — Stitch Design with Searchable Vendor & Product Dropdowns */}
      <Modal
        open={poModalOpen}
        onClose={() => setPoModalOpen(false)}
        title="Create Purchase Order (PO)"
        maxWidth="max-w-4xl"
      >
        <form onSubmit={handleSavePO} className="space-y-5">
          {/* Header Meta Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 -mt-1">
            <p className="text-xs text-[#64748B]">
              Issue a GST-ready purchase order to your vendor
            </p>
            <Badge variant={isInterStatePreview ? 'info' : 'success'}>
              {isInterStatePreview ? 'IGST Applies (Inter-State)' : 'CGST + SGST Applies (Intra-State)'}
            </Badge>
          </div>

          {/* Vendor & Schedule Card */}
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
              <div className="sm:col-span-6">
                <Label>Vendor *</Label>
                <SearchableSelect
                  value={poVendorId}
                  onChange={(val) => setPoVendorId(val)}
                  options={vendorOptions}
                  placeholder="Select vendor..."
                  searchPlaceholder="Search vendor name, city, state or GSTIN..."
                  emptyText="No active vendors match"
                  ariaLabel="Select vendor"
                  icon={Building2}
                />
                {selectedVendor && (
                  <p className="mt-1.5 text-[11px] text-[#475569] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span>
                      {selectedVendor.city ? `${selectedVendor.city}, ` : ''}
                      {selectedVendor.state} ({selectedVendor.state_code})
                    </span>
                    <span aria-hidden="true" className="text-[#CBD5E1]">&bull;</span>
                    <span className={selectedVendor.gstin ? 'font-mono text-[#047857] font-medium' : 'text-[#64748B]'}>
                      {selectedVendor.gstin || 'Unregistered (No GST)'}
                    </span>
                  </p>
                )}
              </div>
              <div className="sm:col-span-3">
                <Label>PO Date *</Label>
                <Input type="date" required value={poDate} onChange={(e) => setPoDate(e.target.value)} className="bg-white h-9" />
              </div>
              <div className="sm:col-span-3">
                <Label>Expected Delivery *</Label>
                <Input type="date" required value={poExpectedDate} onChange={(e) => setPoExpectedDate(e.target.value)} className="bg-white h-9" />
              </div>
            </div>
          </div>

          {/* Order Items Section (overflow-visible so searchable dropdowns never clip) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <Label className="mb-0 text-[#0F172A] font-semibold">Order Items ({poLines.length})</Label>
                <p className="text-[11px] text-[#64748B]">Search products by name, unit, or stock level</p>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={handleAddPOLine}>
                <Plus className="w-3.5 h-3.5" /> Add Line
              </Button>
            </div>

            {/* Mobile Line Item Cards */}
            <div className="sm:hidden space-y-2.5">
              {poLines.map((line, idx) => {
                const selectedProd = tProducts.find((x) => x.id === line.product_id);
                const lineSub = round2((Number(line.ordered_qty) || 0) * (Number(line.unit_rate) || 0));
                const lineTax = selectedVendor?.gstin ? round2((lineSub * (Number(line.gst_rate_pct) || 0)) / 100) : 0;
                return (
                  <div key={idx} className="rounded-xl border border-[#E2E8F0] bg-white p-3 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <ProductThumbnail
                        src={selectedProd?.image_url}
                        alt={selectedProd?.name ?? 'Product'}
                        size="sm"
                        previewable
                      />
                      <SearchableSelect
                        value={line.product_id}
                        onChange={(val) => handleSelectPOProduct(idx, val)}
                        options={productOptions}
                        placeholder="Select product..."
                        searchPlaceholder="Search product name or unit..."
                        emptyText="No products match"
                        ariaLabel="Select product"
                        className="flex-1 min-w-0"
                      />
                      <button
                        type="button"
                        onClick={() => setPoLines(poLines.filter((_, i) => i !== idx))}
                        className="p-1.5 text-[#94A3B8] hover:text-[#DC2626]"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <span className="block text-[10px] font-medium text-[#64748B] mb-1">Qty</span>
                        <Input
                          type="number"
                          min={0.01}
                          step="any"
                          className="text-right h-8"
                          value={line.ordered_qty}
                          onChange={(e) => {
                            const next = [...poLines];
                            next[idx] = { ...next[idx], ordered_qty: e.target.value };
                            setPoLines(next);
                          }}
                        />
                      </div>
                      <div>
                        <span className="block text-[10px] font-medium text-[#64748B] mb-1">Rate (₹)</span>
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          className="text-right h-8"
                          value={line.unit_rate}
                          onChange={(e) => {
                            const next = [...poLines];
                            next[idx] = { ...next[idx], unit_rate: e.target.value };
                            setPoLines(next);
                          }}
                        />
                      </div>
                      <div>
                        <span className="block text-[10px] font-medium text-[#64748B] mb-1">GST %</span>
                        <Input
                          type="number"
                          min={0}
                          max={28}
                          className="text-right h-8"
                          value={line.gst_rate_pct}
                          onChange={(e) => {
                            const next = [...poLines];
                            next[idx] = { ...next[idx], gst_rate_pct: e.target.value };
                            setPoLines(next);
                          }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-1.5 border-t border-[#F1F5F9] text-xs">
                      <span className="text-[#64748B]">Line Total</span>
                      <span className="font-bold tabular-nums text-[#0F172A]">{formatINR(round2(lineSub + lineTax))}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table (overflow-visible so dropdown floats above border cleanly) */}
            <div className="hidden sm:block border border-[#E2E8F0] rounded-xl bg-white overflow-visible">
              <table className="w-full text-xs">
                <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E8F0]">
                  <tr>
                    <th className="px-3 py-2.5 text-left font-semibold rounded-tl-xl">Product</th>
                    <th className="px-3 py-2.5 text-right font-semibold w-24">Qty</th>
                    <th className="px-3 py-2.5 text-right font-semibold w-28">Buy Rate (₹)</th>
                    <th className="px-3 py-2.5 text-right font-semibold w-20">GST %</th>
                    <th className="px-3 py-2.5 text-right font-semibold w-28">Line Total</th>
                    <th className="px-2 py-2.5 w-10 rounded-tr-xl" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {poLines.map((line, idx) => {
                    const selectedProd = tProducts.find((x) => x.id === line.product_id);
                    const lineSub = round2((Number(line.ordered_qty) || 0) * (Number(line.unit_rate) || 0));
                    const lineTax = selectedVendor?.gstin ? round2((lineSub * (Number(line.gst_rate_pct) || 0)) / 100) : 0;
                    return (
                      <tr key={idx} className="hover:bg-[#F8FAFC]/60">
                        <td className="p-2.5">
                          <div className="flex items-center gap-2">
                            <ProductThumbnail
                              src={selectedProd?.image_url}
                              alt={selectedProd?.name ?? 'Product'}
                              size="sm"
                              previewable
                            />
                            <SearchableSelect
                              value={line.product_id}
                              onChange={(val) => handleSelectPOProduct(idx, val)}
                              options={productOptions}
                              placeholder="Select product..."
                              searchPlaceholder="Search product name, unit or stock..."
                              emptyText="No products match"
                              ariaLabel="Select product"
                              className="flex-1 min-w-[200px]"
                            />
                          </div>
                        </td>
                        <td className="p-2.5">
                          <Input
                            type="number"
                            min={0.01}
                            step="any"
                            className="text-right tabular-nums h-9"
                            value={line.ordered_qty}
                            onChange={(e) => {
                              const next = [...poLines];
                              next[idx] = { ...next[idx], ordered_qty: e.target.value };
                              setPoLines(next);
                            }}
                          />
                        </td>
                        <td className="p-2.5">
                          <Input
                            type="number"
                            min={0}
                            step="0.01"
                            className="text-right tabular-nums h-9"
                            value={line.unit_rate}
                            onChange={(e) => {
                              const next = [...poLines];
                              next[idx] = { ...next[idx], unit_rate: e.target.value };
                              setPoLines(next);
                            }}
                          />
                        </td>
                        <td className="p-2.5">
                          <Input
                            type="number"
                            min={0}
                            max={28}
                            className="text-right tabular-nums h-9"
                            value={line.gst_rate_pct}
                            onChange={(e) => {
                              const next = [...poLines];
                              next[idx] = { ...next[idx], gst_rate_pct: e.target.value };
                              setPoLines(next);
                            }}
                          />
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-[#0F172A]">
                          {formatINR(round2(lineSub + lineTax))}
                        </td>
                        <td className="p-2 text-center">
                          <button
                            type="button"
                            onClick={() => setPoLines(poLines.filter((_, i) => i !== idx))}
                            className="p-1.5 rounded-md text-[#94A3B8] hover:text-[#DC2626] hover:bg-red-50 transition-colors"
                            aria-label="Remove line item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bottom 2-Column Footer: Remarks + Summary Card */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
            <div className="sm:col-span-7 flex flex-col">
              <Label>Remarks / Dispatch Instructions</Label>
              <textarea
                rows={3}
                value={poRemarks}
                onChange={(e) => setPoRemarks(e.target.value)}
                placeholder="Grade A fresh lot, deliver before 7 AM at Gate 2..."
                className="flex-1 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2.5 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/10 resize-none"
              />
            </div>
            <div className="sm:col-span-5 p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs space-y-2 flex flex-col justify-center">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Taxable Subtotal</span>
                <span className="tabular-nums font-semibold text-[#0F172A]">{formatINR(poTotals.taxable)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">{isInterStatePreview ? 'IGST' : 'CGST + SGST'}</span>
                <span className="tabular-nums font-semibold text-[#0F172A]">{formatINR(poTotals.tax)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E2E8F0] text-sm font-bold text-[#0F172A]">
                <span>Grand Total</span>
                <span className="tabular-nums text-[#047857]">{formatINR(poTotals.grand)}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setPoModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-[#047857] hover:bg-[#065F46]">
              Issue Purchase Order
            </Button>
          </div>
        </form>
      </Modal>

      {/* View PO Modal */}
      <Modal open={Boolean(viewPo)} onClose={() => setViewPo(null)} title={viewPo?.po_number ?? 'Purchase Order'} maxWidth="max-w-2xl">
        {viewPo && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <div>
                <p className="text-[#64748B]">Vendor</p>
                <p className="font-semibold">{tVendors.find((v) => v.id === viewPo.vendor_id)?.business_name}</p>
              </div>
              <div>
                <p className="text-[#64748B]">PO Date / Expected</p>
                <p className="font-semibold">
                  {formatDateIN(viewPo.po_date)} → {formatDateIN(viewPo.expected_date)}
                </p>
              </div>
              <div>
                <p className="text-[#64748B]">Status</p>
                <Badge variant={poStatusBadge(viewPo.status)} className="mt-0.5">
                  {viewPo.status.replace('_', ' ')}
                </Badge>
              </div>
            </div>
            <table className="w-full border border-[#E2E8F0] rounded-lg overflow-hidden">
              <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-3 py-2 text-left">Item</th>
                  <th className="px-3 py-2 text-right">Ordered</th>
                  <th className="px-3 py-2 text-right">Received</th>
                  <th className="px-3 py-2 text-right">Rate</th>
                  <th className="px-3 py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {viewPo.items.map((it) => (
                  <tr key={it.id}>
                    <td className="px-3 py-2 font-medium">{it.product_name}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {formatQty(it.ordered_qty)} {it.unit_code}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums font-medium text-[#15803D]">
                      {formatQty(it.received_qty)} {it.unit_code}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatINR(it.unit_rate)}</td>
                    <td className="px-3 py-2 text-right tabular-nums font-semibold">{formatINR(it.line_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex flex-wrap justify-between items-center gap-2 pt-2 border-t border-[#E2E8F0]">
              <div className="space-y-0.5">
                <p className="text-[#64748B]">{viewPo.remarks || 'No remarks'}</p>
                <div className="flex flex-wrap gap-2">
                  {(viewPo.pdf_download_count ?? 0) > 0 && (
                    <span className="text-[10px] font-medium text-[#047857]">
                      Printed {viewPo.pdf_download_count}x
                    </span>
                  )}
                  {viewPo.shared_with_vendor_at && (
                    <span className="text-[10px] font-medium text-blue-700">
                      Shared with Vendor
                    </span>
                  )}
                </div>
              </div>
              <p className="text-sm font-bold text-[#0F172A]">Total: {formatINR(viewPo.grand_total)}</p>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
              <Button size="sm" variant="outline" onClick={() => handleDownloadPOPdf(viewPo)}>
                <FileDown className="w-3.5 h-3.5" /> Download / Print PDF
              </Button>
              <Button size="sm" onClick={() => handleSharePOWhatsApp(viewPo)} className="bg-[#047857] hover:bg-[#065F46]">
                <MessageCircle className="w-3.5 h-3.5" /> Share on WhatsApp
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Receive GRN Modal */}
      <Modal open={Boolean(grnPo)} onClose={() => setGrnPo(null)} title={`Receive Goods (GRN) — ${grnPo?.po_number ?? ''}`} maxWidth="max-w-3xl">
        {grnPo && (
          <form onSubmit={handleReceiveGRN} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label>Received Date *</Label>
                <Input type="date" required value={grnDate} onChange={(e) => setGrnDate(e.target.value)} />
              </div>
              <div>
                <Label>Vendor Invoice / Bill #</Label>
                <Input value={grnBillNo} onChange={(e) => setGrnBillNo(e.target.value)} placeholder="e.g. AAM/26-27/510" />
              </div>
              <div>
                <Label>Warehouse / Bin</Label>
                <Input value={grnWarehouse} onChange={(e) => setGrnWarehouse(e.target.value)} placeholder="Cold Room A-1" />
              </div>
            </div>
            <div className="border border-[#E2E8F0] rounded-lg overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E8F0]">
                  <tr>
                    <th className="px-3 py-2 text-left">Product</th>
                    <th className="px-3 py-2 text-right">Pending</th>
                    <th className="px-3 py-2 text-right w-28">Receive Now</th>
                    <th className="px-3 py-2 text-left w-32">Batch / Lot</th>
                    <th className="px-3 py-2 text-left w-36">Expiry (Optional)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {grnPo.items.map((it) => {
                    const pending = round2(Math.max(0, it.ordered_qty - it.received_qty));
                    const row = grnQtys[it.id] ?? { qty: '0', batch: '', expiry: '' };
                    return (
                      <tr key={it.id}>
                        <td className="px-3 py-2 font-medium">
                          {it.product_name}
                          <span className="block text-[11px] text-[#64748B]">{formatINR(it.unit_rate)} / {it.unit_code}</span>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {formatQty(pending)} {it.unit_code}
                        </td>
                        <td className="p-2">
                          <Input
                            type="number"
                            min={0}
                            max={pending}
                            step="any"
                            disabled={pending <= 0}
                            className="text-right"
                            value={row.qty}
                            onChange={(e) =>
                              setGrnQtys({
                                ...grnQtys,
                                [it.id]: { ...row, qty: e.target.value },
                              })
                            }
                          />
                        </td>
                        <td className="p-2">
                          <Input
                            placeholder="LOT-01"
                            value={row.batch}
                            onChange={(e) =>
                              setGrnQtys({
                                ...grnQtys,
                                [it.id]: { ...row, batch: e.target.value },
                              })
                            }
                          />
                        </td>
                        <td className="p-2">
                          <Input
                            type="date"
                            value={row.expiry}
                            onChange={(e) =>
                              setGrnQtys({
                                ...grnQtys,
                                [it.id]: { ...row, expiry: e.target.value },
                              })
                            }
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div>
              <Label>GRN Remarks / Quality Check</Label>
              <Input value={grnRemarks} onChange={(e) => setGrnRemarks(e.target.value)} placeholder="Checked weight & freshness at unloading gate" />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
              <Button type="button" variant="outline" onClick={() => setGrnPo(null)}>
                Cancel
              </Button>
              <Button type="submit">Post GRN & Update Stock</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Add / Edit Vendor Modal */}
      <Modal
        open={vendorModalOpen}
        onClose={() => {
          setVendorModalOpen(false);
          setEditingVendorId(null);
        }}
        title={editingVendorId ? `Edit Vendor — ${vendorForm.business_name}` : 'Add Vendor / Supplier'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveVendor} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Vendor Code</Label>
              <Input value={vendorForm.vendor_code} onChange={(e) => setVendorForm({ ...vendorForm, vendor_code: e.target.value })} placeholder="Auto if empty" />
            </div>
            <div>
              <Label>Business Name *</Label>
              <Input required value={vendorForm.business_name} onChange={(e) => setVendorForm({ ...vendorForm, business_name: e.target.value })} />
            </div>
            <div>
              <Label>Contact Person *</Label>
              <Input required value={vendorForm.contact_person} onChange={(e) => setVendorForm({ ...vendorForm, contact_person: e.target.value })} />
            </div>
            <div>
              <Label>Mobile *</Label>
              <Input required value={vendorForm.mobile} onChange={(e) => setVendorForm({ ...vendorForm, mobile: e.target.value })} />
            </div>
            <div>
              <Label>Email</Label>
              <Input type="email" value={vendorForm.email} onChange={(e) => setVendorForm({ ...vendorForm, email: e.target.value })} />
            </div>
            <div>
              <Label>GSTIN</Label>
              <Input
                value={vendorForm.gstin}
                onChange={(e) => setVendorForm({ ...vendorForm, gstin: e.target.value.toUpperCase() })}
                maxLength={15}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Address *</Label>
              <Input required value={vendorForm.address} onChange={(e) => setVendorForm({ ...vendorForm, address: e.target.value })} />
            </div>
            <div>
              <Label>City</Label>
              <Input value={vendorForm.city} onChange={(e) => setVendorForm({ ...vendorForm, city: e.target.value })} />
            </div>
            <div>
              <Label>PIN Code</Label>
              <Input value={vendorForm.pin_code} onChange={(e) => setVendorForm({ ...vendorForm, pin_code: e.target.value })} maxLength={6} />
            </div>
            <div>
              <Label>State</Label>
              <Select
                value={vendorForm.state}
                onChange={(e) => setVendorForm({ ...vendorForm, state: e.target.value, state_code: getStateCodeByName(e.target.value) })}
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s.code} value={s.name}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Credit Period (Days)</Label>
              <Input
                type="number"
                min={0}
                value={vendorForm.credit_period_days}
                onChange={(e) =>
                  setVendorForm({
                    ...vendorForm,
                    credit_period_days: e.target.value,
                    payment_terms: Number(e.target.value) > 0 ? `Net ${e.target.value} Days` : 'Advance / Cash',
                  })
                }
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Bank / UPI Details</Label>
              <Input value={vendorForm.bank_details} onChange={(e) => setVendorForm({ ...vendorForm, bank_details: e.target.value })} placeholder="Bank Name • A/c No • IFSC" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setVendorModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingVendorId ? 'Update Vendor' : 'Save Vendor'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

