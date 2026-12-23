import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ExcelJS from 'exceljs';
import { Download, Grid, List, Package, Plus, Search, Trash2, Upload } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { DEFAULT_PAGE_SIZE, Pagination, paginateSlice } from '@/components/ui/Pagination';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { sbUploadProductImage } from '@/services/supabaseSync';
import { Product, UnitCode } from '@/types/database';
import { formatINR } from '@/utils/formatters';
import { compressImageToWebP, fileToDataUrl } from '@/utils/image';
import { exportToExcel } from '@/services/documents';
import { toast } from 'sonner';

const UNITS: UnitCode[] = ['KG', 'GM', 'PCS', 'BOX', 'PACKET', 'LTR', 'BAG', 'DOZEN', 'CRATE', 'BOTTLE'];

const CSV_TEMPLATE_HEADERS = [
  'Product Code',
  'SKU',
  'Product Name',
  'Description',
  'Category',
  'Unit',
  'HSN/SAC',
  'GST Rate %',
  'Default Selling Price',
  'Min Order Qty',
  'Qty Increment',
  'Available',
];

function escapeCsvCell(value: string | number | boolean): string {
  const s = String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function parseNumericCell(raw: string | undefined, fallback = 0): number {
  if (!raw) return fallback;
  const cleaned = raw.replace(/[₹%,\s]/g, '').trim();
  if (!cleaned) return fallback;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : fallback;
}

interface ImportColumnMap {
  code?: number;
  sku?: number;
  name?: number;
  description?: number;
  category?: number;
  unit?: number;
  hsn?: number;
  gst?: number;
  price?: number;
  minOrderQty?: number;
  qtyIncrement?: number;
  available?: number;
}

function resolveImportColumnMap(headerCells: string[]): ImportColumnMap | null {
  const map: ImportColumnMap = {};
  const norm = headerCells.map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
  norm.forEach((h, idx) => {
    if (!h) return;
    if (map.code === undefined && (h === 'code' || h === 'productcode' || h === 'itemcode')) map.code = idx;
    else if (map.sku === undefined && h === 'sku') map.sku = idx;
    else if (map.name === undefined && (h === 'name' || h === 'productname' || h === 'itemname')) map.name = idx;
    else if (map.description === undefined && (h === 'description' || h === 'desc' || h === 'productdescription')) map.description = idx;
    else if (map.category === undefined && (h === 'category' || h === 'categoryname')) map.category = idx;
    else if (map.unit === undefined && (h === 'unit' || h === 'unitcode' || h === 'uom')) map.unit = idx;
    else if (map.hsn === undefined && (h.includes('hsn') || h.includes('sac'))) map.hsn = idx;
    else if (map.gst === undefined && (h.includes('gst') || h === 'tax' || h === 'taxrate' || h === 'taxpct')) map.gst = idx;
    else if (map.price === undefined && (h.includes('price') || h.includes('rate'))) map.price = idx;
    else if (map.minOrderQty === undefined && (h.includes('minorder') || h === 'moq')) map.minOrderQty = idx;
    else if (map.qtyIncrement === undefined && (h.includes('increment') || h.includes('step'))) map.qtyIncrement = idx;
    else if (map.available === undefined && (h.includes('avail') || h === 'status' || h === 'active')) map.available = idx;
  });
  return map.code !== undefined || map.name !== undefined ? map : null;
}

const UNIT_ALIASES: Record<string, UnitCode> = {
  KG: 'KG', KGS: 'KG', KILO: 'KG', KILOGRAM: 'KG', KILOGRAMS: 'KG',
  GM: 'GM', GMS: 'GM', G: 'GM', GRAM: 'GM', GRAMS: 'GM',
  PCS: 'PCS', PC: 'PCS', PIECE: 'PCS', PIECES: 'PCS', UNIT: 'PCS', UNITS: 'PCS', EA: 'PCS', EACH: 'PCS', NO: 'PCS', NOS: 'PCS',
  BOX: 'BOX', BOXES: 'BOX', BX: 'BOX', CARTON: 'BOX', CTN: 'BOX',
  PACKET: 'PACKET', PACKETS: 'PACKET', PKT: 'PACKET', PKTS: 'PACKET', PACK: 'PACKET', PACKS: 'PACKET', POUCH: 'PACKET',
  LTR: 'LTR', LTRS: 'LTR', L: 'LTR', LITER: 'LTR', LITERS: 'LTR', LITRE: 'LTR', LITRES: 'LTR',
  BAG: 'BAG', BAGS: 'BAG', SACK: 'BAG',
  DOZEN: 'DOZEN', DOZ: 'DOZEN', DZ: 'DOZEN',
  CRATE: 'CRATE', CRATES: 'CRATE', CRT: 'CRATE',
  BOTTLE: 'BOTTLE', BOTTLES: 'BOTTLE', BTL: 'BOTTLE', BTLS: 'BOTTLE',
};

function normalizeUnitCode(raw: string | undefined): { unit: UnitCode; valid: boolean; raw: string } {
  const cleaned = (raw ?? '').trim().toUpperCase().replace(/[^A-Z]/g, '');
  if (!cleaned) return { unit: 'KG', valid: true, raw: '' };
  const mapped = UNIT_ALIASES[cleaned];
  if (mapped) return { unit: mapped, valid: true, raw: cleaned };
  return { unit: 'KG', valid: false, raw: (raw ?? '').trim() };
}

interface ParsedImportRow {
  code: string;
  sku: string;
  name: string;
  description: string;
  category: string;
  unit: UnitCode;
  unitValid: boolean;
  unitRaw: string;
  hsn: string;
  gst: number;
  price: number;
  minOrderQty: number;
  qtyIncrement: number;
  isAvailable: boolean;
  status: 'ready' | 'duplicate' | 'invalid';
}

export function ProductsPage() {
  const { session, dataSource, products, categories, createCategory, upsertProduct, toggleProductArchive, deleteProduct } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';

  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [view, setView] = useState<'table' | 'grid'>('table');
  const [showArchived, setShowArchived] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [savingCat, setSavingCat] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [dupMode, setDupMode] = useState<'skip' | 'update' | 'reject'>('skip');
  const [importRows, setImportRows] = useState<ParsedImportRow[]>([]);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const [form, setForm] = useState({
    product_code: '',
    sku: '',
    name: '',
    description: '',
    category_id: '',
    unit_code: 'KG' as UnitCode,
    hsn_sac_code: '',
    gst_rate_pct: '0',
    default_selling_price: '0',
    min_order_qty: '1',
    qty_increment: '1',
    is_available: true,
    primary_image_path: '',
    image_url: '',
  });

  const tenantCats = categories.filter((c) => c.tenant_id === tenantId);
  const filtered = useMemo(() => {
    return products
      .filter((p) => p.tenant_id === tenantId && (showArchived ? true : !p.is_archived))
      .filter((p) => (catFilter === 'all' ? true : p.category_id === catFilter))
      .filter((p) =>
        `${p.name} ${p.product_code} ${p.sku}`.toLowerCase().includes(search.toLowerCase())
      );
  }, [products, tenantId, showArchived, catFilter, search]);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);
  const pagedProducts = useMemo(() => paginateSlice(filtered, page, pageSize), [filtered, page, pageSize]);

  const openNew = () => {
    setEditing(null);
    setForm({
      product_code: `PRD-${String(filtered.length + 1).padStart(3, '0')}`,
      sku: '',
      name: '',
      description: '',
      category_id: tenantCats[0]?.id ?? '',
      unit_code: 'KG',
      hsn_sac_code: '0701',
      gst_rate_pct: '0',
      default_selling_price: '',
      min_order_qty: '1',
      qty_increment: '1',
      is_available: true,
      primary_image_path: '',
      image_url: '',
    });
    setModalOpen(true);
  };

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openNew();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      product_code: p.product_code,
      sku: p.sku,
      name: p.name,
      description: p.description ?? '',
      category_id: p.category_id,
      unit_code: p.unit_code,
      hsn_sac_code: p.hsn_sac_code,
      gst_rate_pct: String(p.gst_rate_pct),
      default_selling_price: String(p.default_selling_price),
      min_order_qty: String(p.min_order_qty),
      qty_increment: String(p.qty_increment),
      is_available: p.is_available,
      primary_image_path: p.primary_image_path ?? '',
      image_url: p.image_url ?? '',
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cat = tenantCats.find((c) => c.id === form.category_id);
    upsertProduct(tenantId, {
      id: editing?.id,
      product_code: form.product_code,
      sku: form.sku || form.product_code,
      name: form.name,
      description: form.description.trim() || undefined,
      category_id: form.category_id,
      category_name: cat?.name,
      unit_code: form.unit_code,
      hsn_sac_code: form.hsn_sac_code,
      gst_rate_pct: Number(form.gst_rate_pct) || 0,
      default_selling_price: Number(form.default_selling_price) || 0,
      min_order_qty: Number(form.min_order_qty) || 1,
      qty_increment: Number(form.qty_increment) || 1,
      is_available: form.is_available,
      is_archived: editing?.is_archived ?? false,
      primary_image_path: form.primary_image_path,
      image_url: form.image_url || undefined,
    });
    toast.success(editing ? 'Product updated' : 'Product added');
    setModalOpen(false);
  };

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image must be smaller than 10 MB.');
      return;
    }
    setUploadingImage(true);
    try {
      if (dataSource === 'supabase') {
        const uploaded = await sbUploadProductImage(tenantId, file);
        setForm((prev) => ({
          ...prev,
          primary_image_path: uploaded.path,
          image_url: uploaded.signedUrl,
        }));
        const kb = Math.max(1, Math.round(uploaded.sizeBytes / 1024));
        toast.success(`Image saved as WebP (${kb} KB). Click Save to apply.`);
      } else {
        const webpFile = await compressImageToWebP(file, { maxDimension: 1024, quality: 0.78 });
        const dataUrl = await fileToDataUrl(webpFile);
        setForm((prev) => ({ ...prev, image_url: dataUrl }));
        const kb = Math.max(1, Math.round(webpFile.size / 1024));
        toast.success(`Image compressed to WebP (${kb} KB).`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to process image.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Product Catalogue</h1>
          <p className="text-xs text-[#64748B]">{filtered.length} products • Fractional quantities & HSN/GST configured</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              exportToExcel({
                filename: 'SupplySarthi-Products',
                sheetName: 'Products',
                headers: CSV_TEMPLATE_HEADERS,
                rows: filtered.map((p) => [
                  p.product_code,
                  p.sku,
                  p.name,
                  p.description ?? '',
                  p.category_name ?? '',
                  p.unit_code,
                  p.hsn_sac_code,
                  p.gst_rate_pct,
                  p.default_selling_price,
                  p.min_order_qty,
                  p.qty_increment,
                  p.is_available ? 'TRUE' : 'FALSE',
                ]),
              })
            }
          >
            <Download className="w-3.5 h-3.5" /> Export Excel
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setImportRows([]);
              setImportOpen(true);
            }}
          >
            <Upload className="w-3.5 h-3.5" /> Import CSV / Excel
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const sampleCategory = tenantCats[0]?.name ?? 'Vegetables';
              const rows = [
                CSV_TEMPLATE_HEADERS,
                ['PRD-100', 'SKU-100', 'Fresh Tomato (Hybrid)', 'Farm fresh red tomatoes, suitable for hotels & catering', sampleCategory, 'KG', '0702', 0, 40, 5, 1, 'TRUE'],
                ['PRD-101', 'SKU-101', 'Potato (Agra)', 'Clean graded Agra potatoes for daily kitchen supply', sampleCategory, 'KG', '0701', 0, 28, 10, 5, 'TRUE'],
              ];
              const csvContent = rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
              const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = url;
              link.download = 'Product-Import-Template.csv';
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              URL.revokeObjectURL(url);
            }}
          >
            <Download className="w-3.5 h-3.5" /> CSV Template
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setNewCatName('');
              setNewCatDesc('');
              setCatModalOpen(true);
            }}
          >
            <Plus className="w-3.5 h-3.5" /> Add Category
          </Button>
          <Button size="sm" onClick={openNew}>
            <Plus className="w-3.5 h-3.5" /> Add Product
          </Button>
        </div>
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search product or SKU..." className="pl-9" />
            </div>
            <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="w-44">
              <option value="all">All Categories</option>
              {tenantCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            <label className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
              <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
              Show Archived
            </label>
          </div>
          <div className="inline-flex border border-[#E2E8F0] rounded-lg p-0.5">
            <button onClick={() => setView('table')} className={`p-1.5 rounded ${view === 'table' ? 'bg-[#15803D] text-white' : 'text-[#64748B]'}`}><List className="w-4 h-4" /></button>
            <button onClick={() => setView('grid')} className={`p-1.5 rounded ${view === 'grid' ? 'bg-[#15803D] text-white' : 'text-[#64748B]'}`}><Grid className="w-4 h-4" /></button>
          </div>
        </div>
      </Card>

      {view === 'table' ? (
        <>
          {/* Mobile Modern Product Cards */}
          <div className="md:hidden space-y-3">
            {pagedProducts.map((p) => (
              <MobileDataCard
                key={p.id}
                title={
                  <div className="flex items-center gap-2.5">
                    {p.image_url ? (
                      <img src={p.image_url} alt={p.name} className="w-9 h-9 rounded-lg object-cover border border-[#E2E8F0] shrink-0" />
                    ) : (
                      <div className="w-9 h-9 rounded-lg bg-emerald-50 text-[#15803D] flex items-center justify-center shrink-0">
                        <Package className="w-4 h-4" />
                      </div>
                    )}
                    <span className="truncate">{p.name}</span>
                  </div>
                }
                subtitle={`${p.product_code} • ${p.category_name ?? 'Uncategorized'}`}
                badge={
                  <Badge variant={p.is_archived ? 'neutral' : p.is_available ? 'success' : 'warning'}>
                    {p.is_archived ? 'Archived' : p.is_available ? 'Available' : 'Out'}
                  </Badge>
                }
                amount={formatINR(p.default_selling_price)}
                amountLabel={`per ${p.unit_code}`}
                fields={[
                  { label: 'HSN / SAC', value: p.hsn_sac_code || '—' },
                  { label: 'GST Rate', value: `${p.gst_rate_pct}%` },
                ]}
                actions={
                  <div className="flex items-center gap-2 w-full">
                    <Button size="sm" variant="outline" className="flex-1 h-9" onClick={() => openEdit(p)}>
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-9 text-[#64748B]"
                      onClick={() => toggleProductArchive(tenantId, p.id, !p.is_archived)}
                    >
                      {p.is_archived ? 'Restore' : 'Archive'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-9 text-[#DC2626] border-red-200 hover:bg-red-50"
                      onClick={() => setDeletingProduct(p)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                }
              />
            ))}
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

          {/* Desktop Table */}
          <Card className="hidden md:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Code</th>
                  <th className="px-4 py-3 font-semibold">Product Name</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Unit</th>
                  <th className="px-4 py-3 font-semibold">HSN / GST</th>
                  <th className="px-4 py-3 font-semibold text-right">Default Rate</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {pagedProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-mono text-[11px]">{p.product_code}</td>
                    <td className="px-4 py-3 font-medium text-[#0F172A]">
                      <div className="flex items-center gap-2.5">
                        {p.image_url ? (
                          <img src={p.image_url} alt={p.name} className="w-8 h-8 rounded-md object-cover border border-[#E2E8F0] shrink-0" />
                        ) : (
                          <div className="w-8 h-8 rounded-md bg-emerald-50 text-[#15803D] flex items-center justify-center shrink-0"><Package className="w-3.5 h-3.5" /></div>
                        )}
                        <div className="min-w-0">
                          <div className="truncate">{p.name}</div>
                          {p.description && (
                            <div className="text-[11px] font-normal text-[#64748B] truncate max-w-[260px]">{p.description}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#64748B]">{p.category_name ?? '—'}</td>
                    <td className="px-4 py-3">{p.unit_code}</td>
                    <td className="px-4 py-3">{p.hsn_sac_code || '—'} ({p.gst_rate_pct}%)</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatINR(p.default_selling_price)}</td>
                    <td className="px-4 py-3">
                      <Badge variant={p.is_archived ? 'neutral' : p.is_available ? 'success' : 'warning'}>
                        {p.is_archived ? 'Archived' : p.is_available ? 'Available' : 'Out of Stock'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      <button onClick={() => openEdit(p)} className="text-[#15803D] font-medium hover:underline">Edit</button>
                      <button
                        onClick={() => toggleProductArchive(tenantId, p.id, !p.is_archived)}
                        className="text-[#64748B] hover:text-[#D97706]"
                      >
                        {p.is_archived ? 'Restore' : 'Archive'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingProduct(p)}
                        className="text-[#DC2626] hover:underline inline-flex items-center gap-0.5"
                        title="Delete product"
                      >
                        <Trash2 className="w-3 h-3" /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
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
        </>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {pagedProducts.map((p) => (
            <Card key={p.id} className="overflow-hidden flex flex-col justify-between">
              <div>
                <div className="relative h-36 w-full bg-[#F1F5F9] flex items-center justify-center overflow-hidden">
                  {p.image_url ? (
                    <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-[#94A3B8]">
                      <Package className="w-8 h-8" />
                      <span className="text-[10px]">No image</span>
                    </div>
                  )}
                  <div className="absolute top-2 right-2">
                    <Badge variant={p.is_available ? 'success' : 'warning'}>{p.is_available ? 'Available' : 'Paused'}</Badge>
                  </div>
                </div>
                <div className="p-4 pb-0">
                  <span className="text-[11px] font-mono text-[#64748B]">{p.product_code}</span>
                  <h4 className="text-sm font-semibold text-[#0F172A] mt-0.5 line-clamp-1">{p.name}</h4>
                  <p className="text-xs text-[#64748B] mt-0.5">{p.category_name || 'Uncategorized'} • {p.unit_code}</p>
                  {p.description && (
                    <p className="text-[11px] text-[#475569] mt-1.5 line-clamp-2 leading-relaxed">{p.description}</p>
                  )}
                </div>
              </div>
              <div className="p-4 pt-3 mt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                <span className="text-base font-bold tabular-nums text-[#15803D]">{formatINR(p.default_selling_price)}</span>
                <div className="flex items-center gap-1.5">
                  <Button variant="outline" size="sm" onClick={() => openEdit(p)}>Edit</Button>
                  <button
                    type="button"
                    aria-label={`Delete ${p.name}`}
                    onClick={() => setDeletingProduct(p)}
                    className="h-8 w-8 rounded-lg border border-[#FECACA] text-[#DC2626] hover:bg-[#FEF2F2] flex items-center justify-center"
                    title="Delete product"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Product' : 'Add Product'}>
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Product Code</Label><Input required value={form.product_code} onChange={(e) => setForm({ ...form, product_code: e.target.value })} /></div>
            <div><Label>SKU</Label><Input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></div>
          </div>
          <div><Label>Product Name</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Potato (Agra)" /></div>
          <div>
            <Label>Description</Label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="e.g. Fresh farm-grade Agra potatoes, ideal for hotel kitchens & catering"
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#15803D]/30 focus:border-[#15803D] resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between">
                <Label>Category</Label>
                <button
                  type="button"
                  onClick={() => {
                    setNewCatName('');
                    setNewCatDesc('');
                    setCatModalOpen(true);
                  }}
                  className="text-[11px] font-medium text-[#15803D] hover:underline mb-1"
                >
                  + Add Category
                </button>
              </div>
              <Select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
                <option value="">{tenantCats.length ? 'Select Category' : 'No categories yet — click + Add'}</option>
                {tenantCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
            <div>
              <Label>Unit</Label>
              <Select value={form.unit_code} onChange={(e) => setForm({ ...form, unit_code: e.target.value as UnitCode })}>
                {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
              </Select>
              <p className="text-[10px] text-[#94A3B8] mt-1">10 standard B2B units pre-configured</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><Label>Default Price (₹)</Label><Input type="number" step="0.01" required value={form.default_selling_price} onChange={(e) => setForm({ ...form, default_selling_price: e.target.value })} /></div>
            <div><Label>HSN/SAC</Label><Input value={form.hsn_sac_code} onChange={(e) => setForm({ ...form, hsn_sac_code: e.target.value })} /></div>
            <div><Label>GST Rate (%)</Label><Input type="number" step="0.01" value={form.gst_rate_pct} onChange={(e) => setForm({ ...form, gst_rate_pct: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Min Order Qty</Label><Input type="number" step="0.1" value={form.min_order_qty} onChange={(e) => setForm({ ...form, min_order_qty: e.target.value })} /></div>
            <div><Label>Qty Increment</Label><Input type="number" step="0.1" value={form.qty_increment} onChange={(e) => setForm({ ...form, qty_increment: e.target.value })} /></div>
          </div>
          <div>
            <Label>Product Image (File or Camera)</Label>
            <div className="flex items-center gap-3">
              {form.image_url ? (
                <img
                  src={form.image_url}
                  alt="Preview"
                  className="w-12 h-12 rounded-lg object-cover border border-[#E2E8F0]"
                />
              ) : (
                <div className="w-12 h-12 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-center text-[#94A3B8]">
                  <Package className="w-5 h-5" />
                </div>
              )}
              <div className="flex-1">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  capture="environment"
                  disabled={uploadingImage}
                  onChange={handleImageFile}
                  className="text-xs"
                />
                {uploadingImage && (
                  <p className="text-[11px] text-[#15803D] mt-1">Uploading to Supabase Storage...</p>
                )}
              </div>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={form.is_available} onChange={(e) => setForm({ ...form, is_available: e.target.checked })} />
            Available for Customer Ordering
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={uploadingImage}>
              {uploadingImage ? 'Uploading Image...' : editing ? 'Save Changes' : 'Create Product'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={catModalOpen} onClose={() => setCatModalOpen(false)} title="Add Product Category">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSavingCat(true);
            const res = await createCategory(tenantId, newCatName, newCatDesc);
            setSavingCat(false);
            if (!res.ok || !res.category) {
              toast.error(res.error ?? 'Failed to create category.');
              return;
            }
            setForm((prev) => ({ ...prev, category_id: res.category!.id }));
            toast.success(`Category "${res.category.name}" added`);
            setCatModalOpen(false);
          }}
          className="space-y-3"
        >
          <div>
            <Label>Category Name</Label>
            <Input
              required
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="e.g. Vegetables, Fruits, Dairy"
            />
          </div>
          <div>
            <Label>Description (Optional)</Label>
            <Input
              value={newCatDesc}
              onChange={(e) => setNewCatDesc(e.target.value)}
              placeholder="Short description"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setCatModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={savingCat}>{savingCat ? 'Saving...' : 'Create Category'}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(deletingProduct)} onClose={() => { if (!deletingBusy) setDeletingProduct(null); }} title="Delete Product">
        <div className="space-y-4">
          <p className="text-xs text-[#475569] leading-relaxed">
            Are you sure you want to permanently delete{' '}
            <span className="font-semibold text-[#0F172A]">{deletingProduct?.name}</span>
            {deletingProduct?.product_code ? ` (${deletingProduct.product_code})` : ''}?
            This will also remove its stored product image.
          </p>
          <p className="text-[11px] text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2">
            Note: Products already used in orders, deliveries, or purchases cannot be deleted — use Archive instead.
          </p>
          <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" disabled={deletingBusy} onClick={() => setDeletingProduct(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={deletingBusy}
              onClick={async () => {
                if (!deletingProduct) return;
                setDeletingBusy(true);
                const res = await deleteProduct(tenantId, deletingProduct.id);
                setDeletingBusy(false);
                if (!res.ok) {
                  toast.error(res.error ?? 'Failed to delete product.');
                  return;
                }
                toast.success(`Deleted "${deletingProduct.name}"`);
                setDeletingProduct(null);
              }}
            >
              <Trash2 className="w-3.5 h-3.5" /> {deletingBusy ? 'Deleting...' : 'Delete Product'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={importOpen} onClose={() => setImportOpen(false)} title="Bulk Import Products (CSV / Excel)" maxWidth="max-w-3xl">
        <div className="space-y-4 text-xs">
          <p className="text-[11px] text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2">
            Columns: <span className="font-medium text-[#0F172A]">{CSV_TEMPLATE_HEADERS.join(', ')}</span>
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label>Upload .csv or .xlsx File</Label>
              <input
                type="file"
                accept=".csv,.xlsx"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const toParsedRow = (cells: string[], colMap: ImportColumnMap | null): ParsedImportRow => {
                    const isNewFormat = cells.length >= 9;
                    const get = (mappedIdx: number | undefined, fallbackIdx: number) =>
                      cells[mappedIdx !== undefined ? mappedIdx : fallbackIdx] ?? '';

                    const code = (colMap ? get(colMap.code, 0) : cells[0] ?? '').trim();
                    const sku = (colMap ? get(colMap.sku, 1) : cells[1] ?? code).trim() || code;
                    const name = (colMap ? get(colMap.name, 2) : cells[2] ?? '').trim();
                    const description = colMap
                      ? (colMap.description !== undefined ? cells[colMap.description] ?? '' : '').trim()
                      : isNewFormat
                        ? (cells[3] ?? '').trim()
                        : '';
                    const category = colMap
                      ? (colMap.category !== undefined ? cells[colMap.category] ?? '' : '').trim()
                      : isNewFormat
                        ? (cells[4] ?? '').trim()
                        : '';
                    const unitInfo = normalizeUnitCode(colMap ? get(colMap.unit, isNewFormat ? 5 : 3) : cells[isNewFormat ? 5 : 3]);
                    const unit = unitInfo.unit;
                    const hsn = (colMap ? (colMap.hsn !== undefined ? cells[colMap.hsn] ?? '' : '') : cells[isNewFormat ? 6 : 4] ?? '').trim();
                    const gst = colMap
                      ? (colMap.gst !== undefined ? parseNumericCell(cells[colMap.gst], 0) : 0)
                      : parseNumericCell(cells[isNewFormat ? 7 : 5], 0);
                    const price = colMap
                      ? (colMap.price !== undefined ? parseNumericCell(cells[colMap.price], 0) : 0)
                      : parseNumericCell(cells[isNewFormat ? 8 : 6], 0);
                    const minOrderQty = colMap
                      ? Math.max(0.1, colMap.minOrderQty !== undefined ? parseNumericCell(cells[colMap.minOrderQty], 1) : 1)
                      : isNewFormat
                        ? Math.max(0.1, parseNumericCell(cells[9], 1))
                        : 1;
                    const qtyIncrement = colMap
                      ? Math.max(0.1, colMap.qtyIncrement !== undefined ? parseNumericCell(cells[colMap.qtyIncrement], 1) : 1)
                      : isNewFormat
                        ? Math.max(0.1, parseNumericCell(cells[10], 1))
                        : 1;
                    const availRaw = (
                      colMap
                        ? (colMap.available !== undefined ? cells[colMap.available] ?? 'TRUE' : 'TRUE')
                        : isNewFormat
                          ? cells[11] ?? 'TRUE'
                          : 'TRUE'
                    ).trim().toLowerCase();
                    const isAvailable = !['false', '0', 'no', 'n', 'inactive', 'paused'].includes(availRaw);
                    const isDup = products.some((p) => p.tenant_id === tenantId && p.product_code === code);
                    return {
                      code,
                      sku,
                      name,
                      description,
                      category,
                      unit,
                      unitValid: unitInfo.valid,
                      unitRaw: unitInfo.raw,
                      hsn,
                      gst,
                      price,
                      minOrderQty,
                      qtyIncrement,
                      isAvailable,
                      status: !code || !name ? 'invalid' : isDup ? 'duplicate' : 'ready',
                    };
                  };

                  if (f.name.toLowerCase().endsWith('.csv')) {
                    const text = await f.text();
                    const lines = text
                      .replace(/^\uFEFF/, '')
                      .split(/\r?\n/)
                      .filter((l) => l.trim().length > 0);
                    const headerCells = lines[0] ? parseCsvLine(lines[0]) : [];
                    const colMap = resolveImportColumnMap(headerCells);
                    const parsed = lines.slice(1).map((line) => toParsedRow(parseCsvLine(line), colMap));
                    setImportRows(parsed);
                    return;
                  }

                  const buf = await f.arrayBuffer();
                  const wb = new ExcelJS.Workbook();
                  await wb.xlsx.load(buf);
                  const ws = wb.worksheets[0];
                  let colMap: ImportColumnMap | null = null;
                  const parsed: ParsedImportRow[] = [];
                  ws?.eachRow((row, idx) => {
                    const maxCol = Math.max(12, row.cellCount);
                    const cells: string[] = [];
                    for (let col = 1; col <= maxCol; col++) {
                      const val = row.getCell(col).value;
                      cells.push(val == null ? '' : String(val));
                    }
                    if (idx === 1) {
                      colMap = resolveImportColumnMap(cells);
                      return;
                    }
                    parsed.push(toParsedRow(cells, colMap));
                  });
                  setImportRows(parsed);
                }}
              />
            </div>
            <div>
              <Label>Duplicate Handling</Label>
              <Select value={dupMode} onChange={(e) => setDupMode(e.target.value as 'skip' | 'update' | 'reject')}>
                <option value="skip">Skip Duplicates</option>
                <option value="update">Update Existing</option>
                <option value="reject">Reject Import if Duplicates</option>
              </Select>
            </div>
          </div>

          {importRows.length > 0 && (
            <div className="border border-[#E2E8F0] rounded-lg max-h-56 overflow-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
                  <tr>
                    <th className="px-3 py-2">Code</th>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Category</th>
                    <th className="px-3 py-2">Unit</th>
                    <th className="px-3 py-2">GST%</th>
                    <th className="px-3 py-2 text-right">Price</th>
                    <th className="px-3 py-2">MOQ</th>
                    <th className="px-3 py-2">Validation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {importRows.map((r, i) => (
                    <tr key={i}>
                      <td className="px-3 py-1.5 font-mono">{r.code}</td>
                      <td className="px-3 py-1.5">
                        <div>{r.name}</div>
                        {r.description && <div className="text-[10px] text-[#64748B] truncate max-w-[180px]">{r.description}</div>}
                      </td>
                      <td className="px-3 py-1.5 text-[#64748B]">
                        {r.category ? (
                          <span className="inline-flex items-center gap-1">
                            <span>{r.category}</span>
                            {!tenantCats.some((c) => c.name.trim().toLowerCase() === r.category.trim().toLowerCase()) && (
                              <Badge variant="info" className="text-[9px]">New</Badge>
                            )}
                          </span>
                        ) : '—'}
                      </td>
                      <td className="px-3 py-1.5">
                        {r.unitValid ? (
                          <span className="font-medium">{r.unit}</span>
                        ) : (
                          <span className="text-[#D97706] font-medium" title={`Unrecognized unit "${r.unitRaw}" — allowed: ${UNITS.join(', ')}`}>
                            {r.unitRaw} → {r.unit}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-1.5 font-medium">{r.gst}%</td>
                      <td className="px-3 py-1.5 text-right">{formatINR(r.price)}</td>
                      <td className="px-3 py-1.5">{r.minOrderQty}</td>
                      <td className="px-3 py-1.5"><Badge variant={r.status === 'ready' ? 'success' : r.status === 'duplicate' ? 'warning' : 'danger'}>{r.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button variant="outline" onClick={() => setImportOpen(false)}>Cancel</Button>
            <Button
              disabled={!importRows.length || importRows.every((r) => r.status === 'invalid')}
              onClick={async () => {
                if (dupMode === 'reject' && importRows.some((r) => r.status === 'duplicate')) {
                  toast.error('Import rejected due to duplicate product codes.');
                  return;
                }
                const invalidUnits = importRows.filter((r) => r.status !== 'invalid' && !r.unitValid);
                if (invalidUnits.length > 0) {
                  const sample = Array.from(new Set(invalidUnits.map((r) => r.unitRaw))).slice(0, 4).join(', ');
                  toast.error(`Invalid unit(s): ${sample}. Allowed units: ${UNITS.join(', ')}`);
                  return;
                }

                // Auto-create any new categories referenced in the CSV so products never silently fall back to the first category
                const categoryCache = new Map<string, { id: string; name: string }>();
                for (const c of tenantCats) {
                  categoryCache.set(c.name.trim().toLowerCase(), { id: c.id, name: c.name });
                }
                let createdCatCount = 0;
                for (const r of importRows) {
                  if (r.status === 'invalid') continue;
                  const catName = r.category.trim();
                  if (!catName) continue;
                  const key = catName.toLowerCase();
                  if (!categoryCache.has(key)) {
                    const res = await createCategory(tenantId, catName);
                    if (res.ok && res.category) {
                      categoryCache.set(key, { id: res.category.id, name: res.category.name });
                      createdCatCount++;
                    }
                  }
                }

                let imported = 0;
                for (const r of importRows) {
                  if (r.status === 'invalid') continue;
                  const existing = products.find((p) => p.tenant_id === tenantId && p.product_code === r.code);
                  if (existing && dupMode === 'skip') continue;
                  const catKey = r.category.trim().toLowerCase();
                  const matchedCat = catKey ? categoryCache.get(catKey) : undefined;
                  const fallbackCat = existing
                    ? tenantCats.find((c) => c.id === existing.category_id)
                    : undefined;
                  const chosenCat = matchedCat ?? fallbackCat;
                  upsertProduct(tenantId, {
                    id: existing?.id,
                    product_code: r.code,
                    sku: r.sku,
                    name: r.name,
                    description: r.description || existing?.description,
                    category_id: chosenCat?.id ?? '',
                    category_name: chosenCat?.name,
                    unit_code: r.unit,
                    hsn_sac_code: r.hsn,
                    gst_rate_pct: r.gst,
                    default_selling_price: r.price,
                    min_order_qty: r.minOrderQty,
                    qty_increment: r.qtyIncrement,
                    is_available: r.isAvailable,
                    is_archived: existing?.is_archived ?? false,
                    primary_image_path: existing?.primary_image_path,
                    image_url: existing?.image_url,
                  });
                  imported++;
                }
                toast.success(
                  `Imported ${imported} products${createdCatCount > 0 ? ` (${createdCatCount} new categories created)` : ''}`
                );
                setImportOpen(false);
              }}
            >
              Confirm Import
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

