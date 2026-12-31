import React, { useMemo, useState } from 'react';
import { Edit3, MapPin, Plus, Search } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { INDIAN_STATES, getStateCodeByName } from '@/utils/indiaStates';
import { CustomerSite } from '@/types/database';
import { toast } from 'sonner';

interface SiteFormState {
  customer_id: string;
  site_code: string;
  site_name: string;
  address: string;
  state: string;
  state_code: string;
  city: string;
  pin_code: string;
  contact_person: string;
  mobile: string;
  email: string;
  gstin: string;
  delivery_instructions: string;
  site_discount_pct: string;
  status: 'active' | 'inactive';
}

export function SitesPage() {
  const { session, sites, customers, createSite, updateSite } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';

  const [search, setSearch] = useState('');
  const [customerFilter, setCustomerFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSiteId, setEditingSiteId] = useState<string | null>(null);

  const tenantCustomers = useMemo(() => customers.filter((c) => c.tenant_id === tenantId), [customers, tenantId]);
  const tSites = useMemo(
    () =>
      sites
        .filter((s) => s.tenant_id === tenantId)
        .filter((s) => (customerFilter === 'all' ? true : s.customer_id === customerFilter))
        .filter((s) => (statusFilter === 'all' ? true : s.status === statusFilter))
        .filter((s) => {
          const custName = customers.find((c) => c.id === s.customer_id)?.business_name ?? '';
          return `${s.site_code} ${s.site_name} ${s.address} ${s.city} ${s.contact_person} ${s.mobile} ${s.email ?? ''} ${custName}`
            .toLowerCase()
            .includes(search.toLowerCase());
        }),
    [sites, customers, tenantId, search, customerFilter, statusFilter]
  );

  const [form, setForm] = useState<SiteFormState>({
    customer_id: tenantCustomers[0]?.id ?? '',
    site_code: '',
    site_name: '',
    address: '',
    state: 'Uttar Pradesh',
    state_code: '09',
    city: 'Noida',
    pin_code: '201301',
    contact_person: '',
    mobile: '',
    email: '',
    gstin: '',
    delivery_instructions: '',
    site_discount_pct: '',
    status: 'active',
  });

  const openAdd = () => {
    const firstCust = tenantCustomers[0];
    setEditingSiteId(null);
    setForm({
      customer_id: firstCust?.id ?? '',
      site_code: '',
      site_name: '',
      address: '',
      state: firstCust?.state ?? 'Delhi',
      state_code: firstCust?.state_code ?? '07',
      city: firstCust?.city ?? 'New Delhi',
      pin_code: firstCust?.pin_code ?? '110001',
      contact_person: firstCust?.contact_person ?? '',
      mobile: firstCust?.mobile ?? '',
      email: '',
      gstin: '',
      delivery_instructions: '',
      site_discount_pct: '',
      status: 'active',
    });
    setModalOpen(true);
  };

  const openEdit = (s: CustomerSite) => {
    setEditingSiteId(s.id);
    setForm({
      customer_id: s.customer_id,
      site_code: s.site_code,
      site_name: s.site_name,
      address: s.address,
      state: s.state,
      state_code: s.state_code,
      city: s.city,
      pin_code: s.pin_code,
      contact_person: s.contact_person,
      mobile: s.mobile,
      email: s.email ?? '',
      gstin: s.gstin ?? '',
      delivery_instructions: s.delivery_instructions ?? '',
      site_discount_pct: s.site_discount_pct != null ? String(s.site_discount_pct) : '',
      status: s.status,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customer_id) {
      toast.error('Please select a customer.');
      return;
    }

    if (editingSiteId) {
      const res = updateSite(tenantId, editingSiteId, {
        customer_id: form.customer_id,
        site_code: form.site_code.trim(),
        site_name: form.site_name.trim(),
        address: form.address.trim(),
        state: form.state,
        state_code: form.state_code,
        city: form.city.trim(),
        pin_code: form.pin_code.trim(),
        contact_person: form.contact_person.trim(),
        mobile: form.mobile.trim(),
        email: form.email.trim().toLowerCase() || undefined,
        gstin: form.gstin.trim().toUpperCase() || undefined,
        delivery_instructions: form.delivery_instructions.trim() || undefined,
        site_discount_pct: form.site_discount_pct !== '' ? Number(form.site_discount_pct) : null,
        status: form.status,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(`Updated site ${form.site_name}`);
      setModalOpen(false);
      setEditingSiteId(null);
      return;
    }

    const existingCount = sites.filter((s) => s.tenant_id === tenantId && s.customer_id === form.customer_id).length;
    createSite(tenantId, {
      customer_id: form.customer_id,
      site_code: form.site_code.trim() || `SITE-${existingCount + 1}`,
      site_name: form.site_name.trim(),
      address: form.address.trim(),
      state: form.state,
      state_code: form.state_code,
      city: form.city.trim(),
      pin_code: form.pin_code.trim(),
      contact_person: form.contact_person.trim(),
      mobile: form.mobile.trim(),
      email: form.email.trim().toLowerCase() || undefined,
      gstin: form.gstin.trim().toUpperCase() || undefined,
      delivery_instructions: form.delivery_instructions.trim() || undefined,
      site_discount_pct: form.site_discount_pct !== '' ? Number(form.site_discount_pct) : null,
      status: form.status,
    });
    toast.success('Delivery site added');
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Customer Delivery Sites</h1>
          <p className="text-xs text-[#64748B]">
            {tSites.length} delivery locations • Add, edit & update site addresses, contacts, discounts & status
          </p>
        </div>
        <Button size="sm" onClick={openAdd} disabled={tenantCustomers.length === 0}>
          <Plus className="w-3.5 h-3.5" /> Add Delivery Site
        </Button>
      </div>

      <Card className="p-4 flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search site, customer, city, contact..." className="pl-9" />
        </div>
        <div className="w-full sm:w-56">
          <Select value={customerFilter} onChange={(e) => setCustomerFilter(e.target.value)}>
            <option value="all">All Customers</option>
            {tenantCustomers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.business_name}
              </option>
            ))}
          </Select>
        </div>
        <div className="w-full sm:w-36">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}>
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        </div>
      </Card>

      {/* Mobile Modern Site Cards */}
      <div className="md:hidden space-y-3">
        {tSites.length === 0 ? (
          <Card className="p-8 text-center text-xs text-[#64748B]">No delivery sites match your filter.</Card>
        ) : (
          tSites.map((s) => {
            const cust = customers.find((c) => c.id === s.customer_id);
            return (
              <MobileDataCard
                key={s.id}
                title={
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#15803D] shrink-0" />
                    <span>{s.site_name}</span>
                  </span>
                }
                subtitle={`${cust?.business_name ?? '—'} • ${s.site_code}`}
                badge={<Badge variant={s.status === 'active' ? 'success' : 'neutral'}>{s.status}</Badge>}
                fields={[
                  { label: 'Address', value: `${s.address}, ${s.city} - ${s.pin_code}`, fullWidth: true },
                  { label: 'Contact', value: `${s.contact_person || '—'}${s.mobile ? ` (${s.mobile})` : ''}${s.email ? ` • ${s.email}` : ''}` },
                  {
                    label: 'Discount',
                    value: s.site_discount_pct != null ? `${s.site_discount_pct}%` : 'Default',
                  },
                ]}
                actions={
                  <Button size="sm" variant="outline" className="w-full h-9" onClick={() => openEdit(s)}>
                    <Edit3 className="w-3.5 h-3.5" /> Edit Site
                  </Button>
                }
              />
            );
          })
        )}
      </div>

      {/* Desktop Table */}
      <Card className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Site Code</th>
                <th className="px-4 py-3 font-semibold">Site Name</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Address</th>
                <th className="px-4 py-3 font-semibold">Contact</th>
                <th className="px-4 py-3 font-semibold">Discount</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {tSites.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[#64748B]">
                    No delivery sites match your filter.
                  </td>
                </tr>
              ) : (
                tSites.map((s) => {
                  const cust = customers.find((c) => c.id === s.customer_id);
                  return (
                    <tr key={s.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3 font-mono text-[11px]">{s.site_code}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#0F172A] flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#15803D] shrink-0" /> {s.site_name}
                        </div>
                        {s.delivery_instructions && (
                          <p className="text-[11px] text-[#15803D] mt-0.5 pl-5 truncate max-w-[220px]">{s.delivery_instructions}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#334155]">{cust?.business_name ?? '—'}</td>
                      <td className="px-4 py-3 text-[#64748B]">
                        {s.address}, {s.city}
                        <span className="block text-[11px] text-[#94A3B8]">
                          {s.state} ({s.state_code}) - {s.pin_code}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="block font-medium text-[#0F172A]">{s.contact_person}</span>
                        <span className="block text-[11px] text-[#64748B]">{s.mobile}</span>
                        {s.email && <span className="block text-[11px] text-[#047857]">{s.email}</span>}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {s.site_discount_pct != null ? `${s.site_discount_pct}%` : <span className="text-[#94A3B8]">Customer default</span>}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={s.status === 'active' ? 'success' : 'neutral'}>{s.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button size="sm" variant="outline" onClick={() => openEdit(s)}>
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add / Edit Delivery Site Modal */}
      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingSiteId(null);
        }}
        title={editingSiteId ? `Edit Delivery Site — ${form.site_name}` : 'Add Delivery Site'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <Label>Customer *</Label>
              <Select
                required
                value={form.customer_id}
                onChange={(e) => setForm({ ...form, customer_id: e.target.value })}
              >
                {tenantCustomers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.business_name} ({c.customer_code})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Site Code</Label>
              <Input
                value={form.site_code}
                onChange={(e) => setForm({ ...form, site_code: e.target.value })}
                placeholder="Auto if empty"
                required={Boolean(editingSiteId)}
              />
            </div>
            <div>
              <Label>Site Name *</Label>
              <Input required value={form.site_name} onChange={(e) => setForm({ ...form, site_name: e.target.value })} placeholder="Noida Sector 62" />
            </div>
            <div className="sm:col-span-2">
              <Label>Delivery Address *</Label>
              <Input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div>
              <Label>City *</Label>
              <Input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div>
              <Label>PIN Code</Label>
              <Input value={form.pin_code} onChange={(e) => setForm({ ...form, pin_code: e.target.value })} maxLength={6} />
            </div>
            <div>
              <Label>State</Label>
              <Select
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value, state_code: getStateCodeByName(e.target.value) })}
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s.code} value={s.name}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as 'active' | 'inactive' })}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>
            </div>
            <div>
              <Label>Contact Person *</Label>
              <Input required value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} />
            </div>
            <div>
              <Label>Mobile *</Label>
              <Input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <Label>Site Person Email (Portal Login)</Label>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="site.manager@company.in"
              />
              <p className="text-[10px] text-[#64748B] mt-1">
                Site person can set a password &amp; log in directly to place orders and view deliveries for this site.
              </p>
            </div>
            <div>
              <Label>Site Discount % (Optional)</Label>
              <Input
                type="number"
                step="0.1"
                min={0}
                max={100}
                value={form.site_discount_pct}
                onChange={(e) => setForm({ ...form, site_discount_pct: e.target.value })}
                placeholder="Overrides customer discount"
              />
            </div>
            <div>
              <Label>Site GSTIN (Optional)</Label>
              <Input
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                maxLength={15}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Delivery Instructions</Label>
              <Input
                value={form.delivery_instructions}
                onChange={(e) => setForm({ ...form, delivery_instructions: e.target.value })}
                placeholder="e.g. Gate 2 service entry before 8 AM"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setModalOpen(false);
                setEditingSiteId(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit">{editingSiteId ? 'Update Site' : 'Save Site'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
