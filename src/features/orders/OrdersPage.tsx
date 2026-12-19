import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Plus, Search, X } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { useAppStore } from '@/services/engine';
import { OrderStatus } from '@/types/database';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { toast } from 'sonner';

export function OrdersPage() {
  const { session, orders, customers, sites, products, updateOrderStatus, placeOrder } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';

  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [newOpen, setNewOpen] = useState(searchParams.get('new') === '1');

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setNewOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const tCustomers = customers.filter((c) => c.tenant_id === tenantId);
  const tProducts = products.filter((p) => p.tenant_id === tenantId && !p.is_archived);
  const [newCustId, setNewCustId] = useState(tCustomers[0]?.id ?? '');
  const custSites = sites.filter((s) => s.customer_id === newCustId);
  const [newSiteId, setNewSiteId] = useState(custSites[0]?.id ?? '');
  const [newProdId, setNewProdId] = useState(tProducts[0]?.id ?? '');
  const [newQty, setNewQty] = useState('10');
  const [newDelDate, setNewDelDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));

  const filtered = useMemo(() => {
    return orders
      .filter((o) => o.tenant_id === tenantId)
      .filter((o) => (statusFilter === 'all' ? true : o.status === statusFilter))
      .filter((o) => {
        const cust = customers.find((c) => c.id === o.customer_id);
        return `${o.order_number} ${cust?.business_name ?? ''}`.toLowerCase().includes(search.toLowerCase());
      });
  }, [orders, tenantId, statusFilter, search, customers]);

  const handleBulkAccept = () => {
    selectedIds.forEach((id) => updateOrderStatus(tenantId, id, 'accepted'));
    toast.success(`Accepted ${selectedIds.length} orders`);
    setSelectedIds([]);
  };

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const res = placeOrder({
      tenantId,
      customerId: newCustId,
      siteId: newSiteId || custSites[0]?.id || '',
      deliveryDate: newDelDate,
      items: [{ product_id: newProdId, quantity: Number(newQty) || 1 }],
      source: 'supplier_admin',
      idempotencyKey: `sup_${Date.now()}`,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Order ${res.order?.order_number} created`);
    setNewOpen(false);
  };

  const statusTone = (s: OrderStatus) => {
    if (s === 'delivered') return 'success';
    if (s === 'pending') return 'warning';
    if (s === 'rejected' || s === 'cancelled') return 'danger';
    return 'info';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Order Management</h1>
          <p className="text-xs text-[#64748B]">{filtered.length} orders • Atomic credit reservation & site pricing</p>
        </div>
        <div className="flex items-center gap-2">
          {selectedIds.length > 0 && (
            <Button size="sm" variant="outline" onClick={handleBulkAccept}>
              <Check className="w-3.5 h-3.5" /> Bulk Accept ({selectedIds.length})
            </Button>
          )}
          <Button size="sm" onClick={() => setNewOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> New Order
          </Button>
        </div>
      </div>

      <Card className="p-4 flex flex-wrap gap-3">
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order # or customer..." className="pl-9" />
        </div>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-48">
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="partially_delivered">Partially Delivered</option>
          <option value="delivered">Delivered</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </Select>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 w-8"></th>
                <th className="px-4 py-3 font-semibold">Order #</th>
                <th className="px-4 py-3 font-semibold">Customer & Site</th>
                <th className="px-4 py-3 font-semibold">Delivery Date</th>
                <th className="px-4 py-3 font-semibold">Items</th>
                <th className="px-4 py-3 font-semibold text-right">Total</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filtered.slice(0, 60).map((o) => {
                const cust = customers.find((c) => c.id === o.customer_id);
                const site = sites.find((s) => s.id === o.site_id);
                return (
                  <tr key={o.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3">
                      {o.status === 'pending' && (
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(o.id)}
                          onChange={(e) =>
                            setSelectedIds((prev) => (e.target.checked ? [...prev, o.id] : prev.filter((x) => x !== o.id)))
                          }
                        />
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono font-medium text-[#0F172A]">{o.order_number}</td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-[#0F172A]">{cust?.business_name}</span>
                      <span className="block text-[11px] text-[#64748B]">{site?.site_name}</span>
                    </td>
                    <td className="px-4 py-3">{formatDateIN(o.delivery_date)}</td>
                    <td className="px-4 py-3">{o.items.length} items</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatINR(o.total_amount)}</td>
                    <td className="px-4 py-3">
                      <Badge variant={statusTone(o.status)}>{o.status.replace('_', ' ')}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5">
                      {o.status === 'pending' && (
                        <>
                          <button
                            onClick={() => {
                              updateOrderStatus(tenantId, o.id, 'accepted');
                              toast.success(`Accepted ${o.order_number}`);
                            }}
                            className="inline-flex items-center gap-0.5 px-2 py-1 rounded bg-emerald-50 text-[#15803D] font-medium hover:bg-emerald-100"
                          >
                            <Check className="w-3 h-3" /> Accept
                          </button>
                          <button
                            onClick={() => {
                              updateOrderStatus(tenantId, o.id, 'rejected', 'Rejected by supplier');
                              toast.info(`Rejected ${o.order_number} & released reserved credit`);
                            }}
                            className="inline-flex items-center gap-0.5 px-2 py-1 rounded bg-red-50 text-[#DC2626] font-medium hover:bg-red-100"
                          >
                            <X className="w-3 h-3" /> Reject
                          </button>
                        </>
                      )}
                      {o.status === 'accepted' && (
                        <button
                          onClick={() => {
                            updateOrderStatus(tenantId, o.id, 'cancelled', 'Cancelled');
                            toast.info(`Cancelled ${o.order_number}`);
                          }}
                          className="text-[#64748B] hover:text-[#DC2626]"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="Create Order (Supplier Entry)">
        <form onSubmit={handleCreateOrder} className="space-y-3">
          <div>
            <Label>Customer</Label>
            <Select
              value={newCustId}
              onChange={(e) => {
                setNewCustId(e.target.value);
                const firstSite = sites.find((s) => s.customer_id === e.target.value);
                setNewSiteId(firstSite?.id ?? '');
              }}
            >
              {tCustomers.map((c) => <option key={c.id} value={c.id}>{c.business_name}</option>)}
            </Select>
          </div>
          <div>
            <Label>Delivery Site</Label>
            <Select value={newSiteId} onChange={(e) => setNewSiteId(e.target.value)}>
              {custSites.map((s) => <option key={s.id} value={s.id}>{s.site_name}</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Product</Label>
              <Select value={newProdId} onChange={(e) => setNewProdId(e.target.value)}>
                {tProducts.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.unit_code})</option>)}
              </Select>
            </div>
            <div>
              <Label>Quantity</Label>
              <Input type="number" step="0.5" min="0.5" value={newQty} onChange={(e) => setNewQty(e.target.value)} />
            </div>
          </div>
          <div>
            <Label>Delivery Date</Label>
            <Input type="date" value={newDelDate} onChange={(e) => setNewDelDate(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setNewOpen(false)}>Cancel</Button>
            <Button type="submit">Place Order</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

