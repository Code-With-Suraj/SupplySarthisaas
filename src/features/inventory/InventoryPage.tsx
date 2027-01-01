import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Boxes,
  CheckCircle2,
  Download,
  History,
  Lock,
  Plus,
  Search,
  Settings2,
  ShoppingCart,
} from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { ProductThumbnail } from '@/components/ui/ProductThumbnail';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { formatDateIN, formatINR, formatQty, round2, sanitizeSpreadsheetCell } from '@/utils/formatters';
import { getPlanFeatures } from '@/utils/planFeatures';
import { InventoryItem, Product, StockMovementType } from '@/types/database';
import { toast } from 'sonner';

type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock' | 'overstock';

function getStockStatus(qty: number, reorder: number, target: number): StockStatus {
  if (qty <= 0) return 'out_of_stock';
  if (qty <= reorder) return 'low_stock';
  if (target > 0 && qty > target * 1.2) return 'overstock';
  return 'in_stock';
}

function getStockStatusLabel(status: StockStatus): string {
  switch (status) {
    case 'in_stock':
      return 'In Stock';
    case 'low_stock':
      return 'Low Stock';
    case 'out_of_stock':
      return 'Out of Stock';
    case 'overstock':
      return 'Overstock';
  }
}

function stockBadgeVariant(s: StockStatus): 'success' | 'warning' | 'danger' | 'info' {
  switch (s) {
    case 'out_of_stock':
      return 'danger';
    case 'low_stock':
      return 'warning';
    case 'overstock':
      return 'info';
    default:
      return 'success';
  }
}

const MOVEMENT_LABELS: Record<StockMovementType, string> = {
  opening_stock: 'Opening Stock',
  purchase_inward: 'Purchase Inward (GRN)',
  sales_outward: 'Sales Dispatch (Challan)',
  warehouse_dispatch_out: 'Warehouse Dispatch (-)',
  return_in_warehouse: 'Returned to Warehouse (+)',
  adjustment_in: 'Adjustment (+)',
  adjustment_out: 'Adjustment (-)',
  wastage: 'Wastage / Spoilage',
  return_in: 'Customer Return (+)',
};

export function InventoryPage() {
  const navigate = useNavigate();
  const {
    session,
    plans,
    subscriptions,
    products,
    categories,
    inventoryItems,
    stockMovements,
    recordStockAdjustment,
    updateInventoryConfig,
  } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const activeSub = subscriptions.find((s) => s.tenant_id === tenantId);
  const activePlan = plans.find((p) => p.code === activeSub?.plan_code);
  const planFeatures = getPlanFeatures(activeSub?.plan_code, activePlan, activeSub);

  const [tab, setTab] = useState<'stock' | 'ledger'>('stock');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | StockStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [movementFilter, setMovementFilter] = useState<'all' | StockMovementType>('all');

  // Stock Adjustment Modal
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjProductId, setAdjProductId] = useState('');
  const [adjType, setAdjType] = useState<Exclude<StockMovementType, 'purchase_inward' | 'sales_outward' | 'warehouse_dispatch_out' | 'return_in_warehouse'>>('adjustment_in');
  const [adjQty, setAdjQty] = useState('');
  const [adjCost, setAdjCost] = useState('');
  const [adjRef, setAdjRef] = useState('');
  const [adjRemarks, setAdjRemarks] = useState('');

  // Config Modal (Reorder Level / Target / Warehouse Bin)
  const [configRow, setConfigRow] = useState<{ product: Product; inv: InventoryItem } | null>(null);
  const [cfgReorder, setCfgReorder] = useState('10');
  const [cfgTarget, setCfgTarget] = useState('100');
  const [cfgBin, setCfgBin] = useState('Main Store');

  const tProducts = useMemo(() => products.filter((p) => p.tenant_id === tenantId && !p.is_archived), [products, tenantId]);
  const tCategories = useMemo(() => categories.filter((c) => c.tenant_id === tenantId), [categories, tenantId]);
  const tMovements = useMemo(() => stockMovements.filter((m) => m.tenant_id === tenantId), [stockMovements, tenantId]);

  const rows = useMemo(() => {
    return tProducts.map((product) => {
      const inv =
        inventoryItems.find((i) => i.tenant_id === tenantId && i.product_id === product.id) ?? {
          id: `inv-fallback-${product.id}`,
          tenant_id: tenantId,
          product_id: product.id,
          stock_qty: 0,
          reorder_level: 10,
          target_level: 100,
          avg_cost: round2(product.default_selling_price * 0.75),
          warehouse_location: 'Main Store',
          updated_at: product.updated_at,
        };
      const status = getStockStatus(inv.stock_qty, inv.reorder_level, inv.target_level);
      const valuation = round2(Math.max(0, inv.stock_qty) * inv.avg_cost);
      const marginPct =
        product.default_selling_price > 0
          ? round2(((product.default_selling_price - inv.avg_cost) / product.default_selling_price) * 100)
          : 0;
      return { product, inv, status, valuation, marginPct };
    });
  }, [tProducts, inventoryItems, tenantId]);

  const filteredRows = useMemo(
    () =>
      rows
        .filter((r) => (statusFilter === 'all' ? true : r.status === statusFilter))
        .filter((r) => (categoryFilter === 'all' ? true : r.product.category_id === categoryFilter))
        .filter((r) =>
          `${r.product.name} ${r.product.product_code} ${r.product.sku} ${r.inv.warehouse_location}`
            .toLowerCase()
            .includes(search.toLowerCase())
        ),
    [rows, statusFilter, categoryFilter, search]
  );

  const filteredMovements = useMemo(
    () =>
      tMovements
        .filter((m) => (movementFilter === 'all' ? true : m.movement_type === movementFilter))
        .filter((m) =>
          `${m.product_name} ${m.reference_doc ?? ''} ${m.remarks ?? ''} ${m.created_by}`
            .toLowerCase()
            .includes(search.toLowerCase())
        ),
    [tMovements, movementFilter, search]
  );

  // KPI metrics
  const totalValuation = useMemo(() => round2(rows.reduce((s, r) => s + r.valuation, 0)), [rows]);
  const lowStockCount = useMemo(() => rows.filter((r) => r.status === 'low_stock').length, [rows]);
  const outOfStockCount = useMemo(() => rows.filter((r) => r.status === 'out_of_stock').length, [rows]);

  const openAdjust = (productId?: string, type: Exclude<StockMovementType, 'purchase_inward' | 'sales_outward' | 'warehouse_dispatch_out' | 'return_in_warehouse'> = 'adjustment_in') => {
    const pid = productId ?? tProducts[0]?.id ?? '';
    const match = rows.find((r) => r.product.id === pid);
    setAdjProductId(pid);
    setAdjType(type);
    setAdjQty('');
    setAdjCost(match ? String(match.inv.avg_cost) : '');
    setAdjRef('');
    setAdjRemarks('');
    setAdjustOpen(true);
  };

  const adjCurrentRow = rows.find((r) => r.product.id === adjProductId);
  const adjIsInward = ['opening_stock', 'adjustment_in', 'return_in', 'return_in_warehouse'].includes(adjType);
  const adjPreviewQty = adjCurrentRow
    ? adjIsInward
      ? round2(adjCurrentRow.inv.stock_qty + (Number(adjQty) || 0))
      : round2(Math.max(0, adjCurrentRow.inv.stock_qty - (Number(adjQty) || 0)))
    : 0;

  const handleSaveAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    const res = recordStockAdjustment({
      tenantId,
      productId: adjProductId,
      movementType: adjType,
      quantity: Number(adjQty) || 0,
      unitCost: adjCost ? Number(adjCost) : undefined,
      referenceDoc: adjRef,
      remarks: adjRemarks,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Stock updated (${MOVEMENT_LABELS[adjType]})`);
    setAdjustOpen(false);
  };

  const openConfig = (row: { product: Product; inv: InventoryItem }) => {
    setConfigRow(row);
    setCfgReorder(String(row.inv.reorder_level));
    setCfgTarget(String(row.inv.target_level));
    setCfgBin(row.inv.warehouse_location);
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!configRow) return;
    updateInventoryConfig(tenantId, configRow.product.id, {
      reorder_level: Math.max(0, Number(cfgReorder) || 0),
      target_level: Math.max(0, Number(cfgTarget) || 0),
      warehouse_location: cfgBin.trim() || 'Main Store',
    });
    toast.success(`Updated stock settings for ${configRow.product.name}`);
    setConfigRow(null);
  };

  const exportValuationCSV = () => {
    const header = ['SKU', 'Product', 'Unit', 'Warehouse', 'Stock Qty', 'Reorder Level', 'Avg Cost (INR)', 'Valuation (INR)', 'Selling Price (INR)', 'Margin %', 'Status'];
    const lines = [
      header.join(','),
      ...filteredRows.map((r) =>
        [
          r.product.sku,
          r.product.name,
          r.product.unit_code,
          r.inv.warehouse_location,
          r.inv.stock_qty,
          r.inv.reorder_level,
          r.inv.avg_cost,
          r.valuation,
          r.product.default_selling_price,
          r.marginPct,
          r.status.replace('_', ' '),
        ]
          .map((v) => `"${String(sanitizeSpreadsheetCell(v)).replace(/"/g, '""')}"`)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventory-valuation-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Stock valuation exported to CSV');
  };

  if (!planFeatures.procurementStock || !planFeatures.inventoryControl) {
    const planLabel = activeSub?.plan_code === 'trial' ? '14-Day Free Trial' : activeSub?.plan_code === 'starter' ? 'Starter' : 'Current';
    return (
      <div className="max-w-xl mx-auto py-10">
        <Card className="p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6 text-[#D97706]" />
          </div>
          <div>
            <Badge variant="warning" className="mb-2">Growth &amp; Business Feature</Badge>
            <h1 className="text-xl font-bold text-[#0F172A]">Inventory &amp; Stock Control</h1>
            <p className="text-xs text-[#64748B] mt-1.5">
              Inventory &amp; Stock Control is not available on the <strong>{planLabel}</strong> plan. Upgrade to{' '}
              <strong>Growth</strong> or <strong>Business</strong> to unlock real-time stock management.
            </p>
          </div>
          <ul className="text-left text-xs text-[#334155] space-y-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
            {[
              'Real-time stock on hand & low-stock / out-of-stock alerts',
              'Weighted average cost (WAC) & stock valuation reports',
              'Auto stock inward from GRN & auto outward from deliveries',
              'Wastage, spoilage & audit adjustment ledger with CSV export',
              'One-click reorder Purchase Order from low-stock items',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-center gap-2 pt-2">
            <Button variant="outline" onClick={() => navigate('/app/purchases')}>
              Go to Purchases
            </Button>
            <Button onClick={() => navigate('/app/subscription')}>Upgrade Plan</Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Inventory & Stock Control</h1>
          <p className="text-xs text-[#64748B]">Real-time stock on hand, low-stock alerts, weighted average cost & full movement ledger</p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={exportValuationCSV}>
            <Download className="w-3.5 h-3.5" /> Export CSV
          </Button>
          <Button size="sm" onClick={() => openAdjust()}>
            <Plus className="w-3.5 h-3.5" /> Adjust Stock / Wastage
          </Button>
        </div>
      </div>

      {/* KPI Strip (interactive filters) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => { setTab('stock'); setStatusFilter('all'); }}
          className={`text-left rounded-xl border bg-white p-4 transition-all hover:border-[#D0D5DD] ${
            statusFilter === 'all' && tab === 'stock' ? 'border-[#167A45] ring-1 ring-[#167A45]/20' : 'border-[#E4E7EC]'
          }`}
        >
          <p className="text-[11px] font-medium text-[#667085]">Products Tracked</p>
          <p className="text-xl font-bold text-[#101828] mt-1 tabular-nums">{rows.length}</p>
        </button>
        <div className="rounded-xl border border-[#E4E7EC] bg-white p-4">
          <p className="text-[11px] font-medium text-[#667085]">Total Stock Value</p>
          <p className="text-xl font-bold text-[#167A45] mt-1 tabular-nums">{formatINR(totalValuation)}</p>
        </div>
        <button
          type="button"
          onClick={() => { setTab('stock'); setStatusFilter('low_stock'); }}
          className={`text-left rounded-xl border bg-white p-4 transition-all hover:border-[#D0D5DD] ${
            statusFilter === 'low_stock' ? 'border-[#F79009] ring-1 ring-[#F79009]/25' : 'border-[#E4E7EC]'
          }`}
        >
          <p className="text-[11px] font-medium text-[#667085] flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-[#B54708]" /> Low Stock
          </p>
          <p className="text-xl font-bold text-[#B54708] mt-1 tabular-nums">{lowStockCount}</p>
        </button>
        <button
          type="button"
          onClick={() => { setTab('stock'); setStatusFilter('out_of_stock'); }}
          className={`text-left rounded-xl border bg-white p-4 transition-all hover:border-[#D0D5DD] ${
            statusFilter === 'out_of_stock' ? 'border-[#F04438] ring-1 ring-[#F04438]/25' : 'border-[#E4E7EC]'
          }`}
        >
          <p className="text-[11px] font-medium text-[#667085]">Out of Stock</p>
          <p className="text-xl font-bold text-[#B42318] mt-1 tabular-nums">{outOfStockCount}</p>
        </button>
      </div>

      {/* Tabs + Filters */}
      <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-[#F1F5F9] p-1 rounded-lg">
          <button
            onClick={() => setTab('stock')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium ${
              tab === 'stock' ? 'bg-white text-[#15803D] shadow-sm' : 'text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            <Boxes className="w-3.5 h-3.5" /> Stock Overview ({rows.length})
          </button>
          <button
            onClick={() => setTab('ledger')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium ${
              tab === 'ledger' ? 'bg-white text-[#15803D] shadow-sm' : 'text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            <History className="w-3.5 h-3.5" /> Movement Ledger ({tMovements.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-60">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search product, SKU, bin, doc..." className="pl-9" />
          </div>
          {tab === 'stock' ? (
            <>
              <div className="w-40">
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | StockStatus)}>
                  <option value="all">All Stock Status</option>
                  <option value="low_stock">Low Stock</option>
                  <option value="out_of_stock">Out of Stock</option>
                  <option value="in_stock">In Stock</option>
                  <option value="overstock">Overstock</option>
                </Select>
              </div>
              <div className="w-44">
                <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                  <option value="all">All Categories</option>
                  {tCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
            </>
          ) : (
            <div className="w-48">
              <Select value={movementFilter} onChange={(e) => setMovementFilter(e.target.value as 'all' | StockMovementType)}>
                <option value="all">All Movement Types</option>
                {(Object.keys(MOVEMENT_LABELS) as StockMovementType[]).map((k) => (
                  <option key={k} value={k}>
                    {MOVEMENT_LABELS[k]}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>
      </Card>

      {/* Tab 1: Stock Overview */}
      {tab === 'stock' && (
        <>
          <div className="md:hidden space-y-3">
            {filteredRows.map((row) => (
              <MobileDataCard
                key={row.product.id}
                title={
                  <span className="flex items-center gap-2.5 min-w-0">
                    <ProductThumbnail src={row.product.image_url} alt={row.product.name} size="md" previewable />
                    <span className="truncate">{row.product.name}</span>
                  </span>
                }
                subtitle={`${row.product.sku} • ${row.inv.warehouse_location}`}
                badge={<Badge variant={stockBadgeVariant(row.status)}>{getStockStatusLabel(row.status)}</Badge>}
                amount={`${formatQty(row.inv.stock_qty)} ${row.product.unit_code}`}
                amountLabel="On Hand"
                fields={[
                  { label: 'Reorder Level', value: formatQty(row.inv.reorder_level) },
                  { label: 'Avg Cost', value: formatINR(row.inv.avg_cost) },
                  { label: 'Valuation', value: formatINR(row.valuation) },
                  {
                    label: 'Margin',
                    value: <span className={row.marginPct >= 15 ? 'text-[#067647] font-semibold' : 'text-[#B54708] font-semibold'}>{row.marginPct}%</span>,
                  },
                ]}
                actions={
                  <div className="flex flex-wrap items-center gap-2 w-full">
                    {(row.status === 'low_stock' || row.status === 'out_of_stock') && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 h-9 border-[#167A45] text-[#167A45] hover:bg-[#ECFDF3]"
                        onClick={() => navigate(`/app/purchases?product=${row.product.id}`)}
                      >
                        <ShoppingCart className="w-3.5 h-3.5" /> Reorder
                      </Button>
                    )}
                    <Button size="sm" variant="outline" className="flex-1 h-9" onClick={() => openAdjust(row.product.id)}>
                      Adjust
                    </Button>
                    <Button size="sm" variant="outline" className="h-9" onClick={() => openConfig(row)}>
                      <Settings2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                }
              />
            ))}
          </div>
          <Card className="hidden md:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Product / SKU</th>
                  <th className="px-4 py-3 font-semibold">Location</th>
                  <th className="px-4 py-3 font-semibold text-right">On Hand</th>
                  <th className="px-4 py-3 font-semibold text-right">Reorder</th>
                  <th className="px-4 py-3 font-semibold text-right">Avg Cost</th>
                  <th className="px-4 py-3 font-semibold text-right">Valuation</th>
                  <th className="px-4 py-3 font-semibold text-right">Margin</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredRows.map((row) => (
                  <tr key={row.product.id} className="hover:bg-[#F7F9FB]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <ProductThumbnail src={row.product.image_url} alt={row.product.name} size="md" previewable />
                        <div className="min-w-0">
                          <span className="font-semibold text-[#101828] block truncate">{row.product.name}</span>
                          <span className="block font-mono text-[11px] text-[#667085]">
                            {row.product.sku} • {row.product.unit_code}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#475467]">{row.inv.warehouse_location}</td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums text-[#101828]">
                      {formatQty(row.inv.stock_qty)} <span className="font-normal text-[#667085]">{row.product.unit_code}</span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-[#667085]">{formatQty(row.inv.reorder_level)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatINR(row.inv.avg_cost)}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-medium">{formatINR(row.valuation)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <span className={row.marginPct >= 15 ? 'text-[#067647] font-medium' : 'text-[#B54708]'}>{row.marginPct}%</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={stockBadgeVariant(row.status)}>{getStockStatusLabel(row.status)}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {(row.status === 'low_stock' || row.status === 'out_of_stock') && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-[#167A45] text-[#167A45] hover:bg-[#ECFDF3]"
                            onClick={() => navigate(`/app/purchases?product=${row.product.id}`)}
                            title="Create Purchase Order for this item"
                          >
                            <ShoppingCart className="w-3.5 h-3.5" /> Reorder
                          </Button>
                        )}
                        <Button size="sm" variant="outline" onClick={() => openAdjust(row.product.id)}>
                          Adjust
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => openConfig(row)} title="Edit reorder level & bin">
                          <Settings2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        </>
      )}

      {/* Tab 2: Stock Movement Ledger */}
      {tab === 'ledger' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Movement Type</th>
                  <th className="px-4 py-3 font-semibold">Ref Doc</th>
                  <th className="px-4 py-3 font-semibold text-right">In</th>
                  <th className="px-4 py-3 font-semibold text-right">Out</th>
                  <th className="px-4 py-3 font-semibold text-right">Balance</th>
                  <th className="px-4 py-3 font-semibold">Remarks / By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredMovements.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-[#64748B]">
                      No stock movements found.
                    </td>
                  </tr>
                ) : (
                  filteredMovements.map((m) => (
                    <tr key={m.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3 whitespace-nowrap">{formatDateIN(m.created_at)}</td>
                      <td className="px-4 py-3 font-medium text-[#0F172A]">{m.product_name}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 font-medium">
                          {m.qty_in > 0 ? (
                            <ArrowDownLeft className="w-3.5 h-3.5 text-[#15803D]" />
                          ) : (
                            <ArrowUpRight className="w-3.5 h-3.5 text-[#DC2626]" />
                          )}
                          {MOVEMENT_LABELS[m.movement_type]}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px]">{m.reference_doc || '—'}</td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold text-[#15803D]">
                        {m.qty_in > 0 ? `+${formatQty(m.qty_in)} ${m.unit_code}` : '—'}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold text-[#DC2626]">
                        {m.qty_out > 0 ? `-${formatQty(m.qty_out)} ${m.unit_code}` : '—'}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-bold">
                        {formatQty(m.balance_after)} {m.unit_code}
                      </td>
                      <td className="px-4 py-3 text-[#64748B]">
                        {m.remarks || '—'} <span className="block text-[10px] text-[#94A3B8]">by {m.created_by}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Stock Adjustment Modal */}
      <Modal open={adjustOpen} onClose={() => setAdjustOpen(false)} title="Adjust Stock / Record Wastage" maxWidth="max-w-lg">
        <form onSubmit={handleSaveAdjustment} className="space-y-3">
          <div>
            <Label>Product *</Label>
            <Select required value={adjProductId} onChange={(e) => setAdjProductId(e.target.value)}>
              {tProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku} — {p.unit_code})
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Movement Type *</Label>
              <Select
                value={adjType}
                onChange={(e) => setAdjType(e.target.value as Exclude<StockMovementType, 'purchase_inward' | 'sales_outward' | 'warehouse_dispatch_out' | 'return_in_warehouse'>)}
              >
                <option value="adjustment_in">Stock Count Correction (+)</option>
                <option value="adjustment_out">Stock Count Correction (-)</option>
                <option value="wastage">Wastage / Spoilage (-)</option>
                <option value="return_in">Customer Return Restock (+)</option>
                <option value="opening_stock">Opening Stock B/F (+)</option>
              </Select>
            </div>
            <div>
              <Label>Quantity ({adjCurrentRow?.product.unit_code ?? 'QTY'}) *</Label>
              <Input type="number" min={0.01} step="any" required value={adjQty} onChange={(e) => setAdjQty(e.target.value)} />
            </div>
            <div>
              <Label>Unit Cost (₹)</Label>
              <Input type="number" min={0} step="0.01" value={adjCost} onChange={(e) => setAdjCost(e.target.value)} />
            </div>
            <div>
              <Label>Reference Doc (Optional)</Label>
              <Input value={adjRef} onChange={(e) => setAdjRef(e.target.value)} placeholder="e.g. WST-005 / AUDIT-12" />
            </div>
          </div>
          <div>
            <Label>Remarks / Reason</Label>
            <Input value={adjRemarks} onChange={(e) => setAdjRemarks(e.target.value)} placeholder="e.g. Cold room physical count match" />
          </div>

          {adjCurrentRow && (
            <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between text-xs">
              <span className="text-[#64748B]">Stock Preview</span>
              <span className="font-semibold text-[#0F172A] tabular-nums">
                {formatQty(adjCurrentRow.inv.stock_qty)} →{' '}
                <span className={adjIsInward ? 'text-[#15803D]' : 'text-[#DC2626]'}>
                  {formatQty(adjPreviewQty)} {adjCurrentRow.product.unit_code}
                </span>
              </span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setAdjustOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Post Stock Movement</Button>
          </div>
        </form>
      </Modal>

      {/* Inventory Settings Modal */}
      <Modal open={Boolean(configRow)} onClose={() => setConfigRow(null)} title={`Stock Settings — ${configRow?.product.name ?? ''}`} maxWidth="max-w-md">
        <form onSubmit={handleSaveConfig} className="space-y-3">
          <div>
            <Label>Warehouse / Cold Room Bin</Label>
            <Input value={cfgBin} onChange={(e) => setCfgBin(e.target.value)} placeholder="Cold Room A-1" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Reorder Alert Level</Label>
              <Input type="number" min={0} step="any" value={cfgReorder} onChange={(e) => setCfgReorder(e.target.value)} />
            </div>
            <div>
              <Label>Par / Target Stock Level</Label>
              <Input type="number" min={0} step="any" value={cfgTarget} onChange={(e) => setCfgTarget(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setConfigRow(null)}>
              Cancel
            </Button>
            <Button type="submit">Save Settings</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

