import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Copy, Edit3, Mail, MapPin, Plus, Search, ShieldAlert, Users } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { PlanLimitBanner, PlanLimitModal } from '@/components/ui/PlanLimitBanner';
import { DEFAULT_PAGE_SIZE, Pagination, paginateSlice } from '@/components/ui/Pagination';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { calculateCreditSummary, canSupplierPlaceOrderOnBehalf } from '@/services/businessRules';
import { evaluatePlanLimits } from '@/utils/planLimits';
import { formatINR } from '@/utils/formatters';
import { INDIAN_STATES, getStateCodeByName } from '@/utils/indiaStates';
import { CustomerSite, SupplierCustomer } from '@/types/database';
import { toast } from 'sonner';

interface CustomerFormState {
  customer_code: string;
  business_name: string;
  contact_person: string;
  mobile: string;
  email: string;
  gstin: string;
  billing_address: string;
  state: string;
  state_code: string;
  city: string;
  pin_code: string;
  opening_balance: string;
  credit_limit_enabled: boolean;
  credit_limit: string;
  credit_period_days: string;
  default_discount_pct: string;
  payment_terms: string;
  billing_frequency: 'daily' | 'monthly' | 'manual';
  status: 'active' | 'inactive' | 'blocked';
}

const EMPTY_CUSTOMER_FORM: CustomerFormState = {
  customer_code: '',
  business_name: '',
  contact_person: '',
  mobile: '',
  email: '',
  gstin: '',
  billing_address: '',
  state: 'Delhi',
  state_code: '07',
  city: 'New Delhi',
  pin_code: '110001',
  opening_balance: '0',
  credit_limit_enabled: true,
  credit_limit: '100000',
  credit_period_days: '15',
  default_discount_pct: '0',
  payment_terms: 'Net 15 Days',
  billing_frequency: 'monthly',
  status: 'active',
};

interface SiteFormState {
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

const EMPTY_SITE_FORM: SiteFormState = {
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
};

export function CustomersPage() {
  const {
    session,
    customers,
    sites,
    orders,
    ledgerEntries,
    plans,
    subscriptions,
    tenantMembers,
    invitations,
    createCustomer,
    updateCustomer,
    createSite,
    updateSite,
  } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const planLimits = evaluatePlanLimits({
    tenantId,
    plans,
    subscriptions,
    customers,
    orders,
    tenantMembers,
    invitations,
  });
  const currentPlanName = planLimits.currentPlan?.name ?? planLimits.currentPlanCode.toUpperCase();
  const [limitModalOpen, setLimitModalOpen] = useState(false);

  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'blocked'>('all');
  const [customerModalOpen, setCustomerModalOpen] = useState(searchParams.get('new') === '1');
  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditingCustomerId(null);
      setForm(EMPTY_CUSTOMER_FORM);
      setCustomerModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [profileTab, setProfileTab] = useState<'overview' | 'sites' | 'invite'>('overview');

  const [siteModalOpen, setSiteModalOpen] = useState(false);
  const [editingSiteId, setEditingSiteId] = useState<string | null>(null);

  const [form, setForm] = useState<CustomerFormState>(EMPTY_CUSTOMER_FORM);
  const [siteForm, setSiteForm] = useState<SiteFormState>(EMPTY_SITE_FORM);

  const tenantCustomers = useMemo(
    () => customers.filter((c) => c.tenant_id === tenantId),
    [customers, tenantId]
  );

  const filteredCustomers = useMemo(
    () =>
      tenantCustomers
        .filter((c) => (statusFilter === 'all' ? true : c.status === statusFilter))
        .filter((c) =>
          `${c.business_name} ${c.customer_code} ${c.mobile} ${c.contact_person} ${c.city} ${c.gstin ?? ''}`
            .toLowerCase()
            .includes(search.toLowerCase())
        ),
    [tenantCustomers, search, statusFilter]
  );

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);
  const pagedCustomers = useMemo(
    () => paginateSlice(filteredCustomers, page, pageSize),
    [filteredCustomers, page, pageSize]
  );

  const selectedCustomer = customers.find((c) => c.id === selectedId);
  const selectedSites = sites.filter((s) => s.tenant_id === tenantId && s.customer_id === selectedId);

  const openAddCustomer = () => {
    if (planLimits.customers.status === 'reached') {
      setLimitModalOpen(true);
      return;
    }
    setEditingCustomerId(null);
    setForm(EMPTY_CUSTOMER_FORM);
    setCustomerModalOpen(true);
  };

  const openEditCustomer = (c: SupplierCustomer) => {
    setEditingCustomerId(c.id);
    setForm({
      customer_code: c.customer_code,
      business_name: c.business_name,
      contact_person: c.contact_person,
      mobile: c.mobile,
      email: c.email,
      gstin: c.gstin ?? '',
      billing_address: c.billing_address,
      state: c.state,
      state_code: c.state_code,
      city: c.city,
      pin_code: c.pin_code,
      opening_balance: String(c.opening_balance),
      credit_limit_enabled: c.credit_limit_enabled,
      credit_limit: String(c.credit_limit),
      credit_period_days: String(c.credit_period_days),
      default_discount_pct: String(c.default_discount_pct),
      payment_terms: c.payment_terms,
      billing_frequency: c.billing_frequency,
      status: c.status,
    });
    setCustomerModalOpen(true);
  };

  const openAddSite = () => {
    setEditingSiteId(null);
    setSiteForm({
      ...EMPTY_SITE_FORM,
      state: selectedCustomer?.state ?? 'Uttar Pradesh',
      state_code: selectedCustomer?.state_code ?? '09',
      city: selectedCustomer?.city ?? 'Noida',
      contact_person: selectedCustomer?.contact_person ?? '',
      mobile: selectedCustomer?.mobile ?? '',
    });
    setSiteModalOpen(true);
  };

  const openEditSite = (s: CustomerSite) => {
    setEditingSiteId(s.id);
    setSiteForm({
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
    setSiteModalOpen(true);
  };

  const handleSaveCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    const creditDays = Number(form.credit_period_days) || 0;
    const computedTerms = form.payment_terms.trim() || (creditDays > 0 ? `Net ${creditDays} Days` : 'Immediate / Cash');

    if (editingCustomerId) {
      const res = updateCustomer(tenantId, editingCustomerId, {
        customer_code: form.customer_code.trim(),
        business_name: form.business_name.trim(),
        contact_person: form.contact_person.trim(),
        mobile: form.mobile.trim(),
        email: form.email.trim(),
        gstin: form.gstin.trim().toUpperCase() || undefined,
        billing_address: form.billing_address.trim(),
        state: form.state,
        state_code: form.state_code,
        city: form.city.trim(),
        pin_code: form.pin_code.trim(),
        credit_limit_enabled: form.credit_limit_enabled,
        credit_limit: form.credit_limit_enabled ? Number(form.credit_limit) || 0 : 0,
        credit_period_days: creditDays,
        default_discount_pct: Number(form.default_discount_pct) || 0,
        payment_terms: computedTerms,
        billing_frequency: form.billing_frequency,
        status: form.status,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(`Updated ${form.business_name}`);
      setCustomerModalOpen(false);
      setEditingCustomerId(null);
      return;
    }

    const res = createCustomer(tenantId, {
      customer_code: form.customer_code.trim() || `CUST-${String(tenantCustomers.length + 1).padStart(3, '0')}`,
      business_name: form.business_name.trim(),
      contact_person: form.contact_person.trim(),
      mobile: form.mobile.trim(),
      email: form.email.trim(),
      gstin: form.gstin.trim().toUpperCase() || undefined,
      billing_address: form.billing_address.trim(),
      state: form.state,
      state_code: form.state_code,
      city: form.city.trim(),
      pin_code: form.pin_code.trim(),
      opening_balance: Number(form.opening_balance) || 0,
      opening_balance_type: 'debit',
      credit_limit_enabled: form.credit_limit_enabled,
      credit_limit: form.credit_limit_enabled ? Number(form.credit_limit) || 0 : 0,
      credit_period_days: creditDays,
      default_discount_pct: Number(form.default_discount_pct) || 0,
      payment_terms: computedTerms,
      billing_frequency: form.billing_frequency,
      status: form.status,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success('Customer created');
    setCustomerModalOpen(false);
    if (res.customer) setSelectedId(res.customer.id);
  };

  const handleSaveSite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;

    if (editingSiteId) {
      const res = updateSite(tenantId, editingSiteId, {
        site_code: siteForm.site_code.trim(),
        site_name: siteForm.site_name.trim(),
        address: siteForm.address.trim(),
        state: siteForm.state,
        state_code: siteForm.state_code,
        city: siteForm.city.trim(),
        pin_code: siteForm.pin_code.trim(),
        contact_person: siteForm.contact_person.trim(),
        mobile: siteForm.mobile.trim(),
        email: siteForm.email.trim().toLowerCase() || undefined,
        gstin: siteForm.gstin.trim().toUpperCase() || undefined,
        delivery_instructions: siteForm.delivery_instructions.trim() || undefined,
        site_discount_pct: siteForm.site_discount_pct !== '' ? Number(siteForm.site_discount_pct) : null,
        status: siteForm.status,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success('Delivery site updated');
      setSiteModalOpen(false);
      setEditingSiteId(null);
      return;
    }

    createSite(tenantId, {
      customer_id: selectedId,
      site_code: siteForm.site_code.trim() || `SITE-${selectedSites.length + 1}`,
      site_name: siteForm.site_name.trim(),
      address: siteForm.address.trim(),
      state: siteForm.state,
      state_code: siteForm.state_code,
      city: siteForm.city.trim(),
      pin_code: siteForm.pin_code.trim(),
      contact_person: siteForm.contact_person.trim(),
      mobile: siteForm.mobile.trim(),
      email: siteForm.email.trim().toLowerCase() || undefined,
      gstin: siteForm.gstin.trim().toUpperCase() || undefined,
      delivery_instructions: siteForm.delivery_instructions.trim() || undefined,
      site_discount_pct: siteForm.site_discount_pct !== '' ? Number(siteForm.site_discount_pct) : null,
      status: siteForm.status,
    });
    toast.success('Delivery site added');
    setSiteModalOpen(false);
  };

  const statusBadgeVariant = (status: SupplierCustomer['status']) =>
    status === 'active' ? 'success' : status === 'blocked' ? 'danger' : 'neutral';

  const blockedCount = tenantCustomers.filter((c) => c.status === 'blocked').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Customers & Credit Control</h1>
          <p className="text-xs text-[#64748B]">
            {tenantCustomers.length} B2B customers • Edit credit limits, payment terms, GSTIN, status & delivery sites
          </p>
        </div>
        <Button size="sm" onClick={openAddCustomer}>
          <Plus className="w-3.5 h-3.5" /> Add Customer
        </Button>
      </div>

      <PlanLimitBanner summary={planLimits.customers} currentPlanName={currentPlanName} />

      <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, code, mobile, city, GSTIN..."
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-2">
          {blockedCount > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#DC2626] bg-red-50 border border-red-200 px-2.5 py-1 rounded-md">
              <ShieldAlert className="w-3.5 h-3.5" /> {blockedCount} Blocked
            </span>
          )}
          <div className="w-36">
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive' | 'blocked')}>
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="blocked">Blocked</option>
            </Select>
          </div>
        </div>
      </Card>

      {/* Mobile Modern Customer Cards */}
      <div className="md:hidden space-y-3">
        {filteredCustomers.length === 0 ? (
          <Card className="p-8 text-center text-xs text-[#64748B]">No customers match your filter.</Card>
        ) : (
          pagedCustomers.map((c) => {
            const credit = calculateCreditSummary({
              creditLimit: c.credit_limit,
              creditLimitEnabled: c.credit_limit_enabled,
              ledgerEntries: ledgerEntries.filter((l) => l.tenant_id === tenantId),
              orders: orders.filter((o) => o.tenant_id === tenantId),
              customerId: c.id,
            });
            const siteCount = sites.filter((s) => s.tenant_id === tenantId && s.customer_id === c.id).length;
            return (
              <MobileDataCard
                key={c.id}
                onClick={() => {
                  setSelectedId(c.id);
                  setProfileTab('overview');
                }}
                title={c.business_name}
                subtitle={`${c.customer_code} • ${c.contact_person} • ${c.mobile}`}
                badge={<Badge variant={statusBadgeVariant(c.status)}>{c.status}</Badge>}
                amount={formatINR(credit.outstanding)}
                amountLabel="Outstanding"
                fields={[
                  { label: 'Credit Limit', value: c.credit_limit_enabled ? formatINR(c.credit_limit) : 'Unlimited' },
                  {
                    label: 'Available',
                    value: (
                      <span className={credit.available < 0 ? 'text-[#DC2626] font-semibold' : 'text-[#15803D] font-semibold'}>
                        {c.credit_limit_enabled ? formatINR(credit.available) : '∞'}
                      </span>
                    ),
                  },
                  { label: 'City', value: c.city || '—' },
                  { label: 'Sites', value: `${siteCount} site${siteCount === 1 ? '' : 's'}` },
                ]}
                actions={
                  <div className="flex items-center gap-2 w-full">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 h-9"
                      onClick={() => {
                        setSelectedId(c.id);
                        setProfileTab('overview');
                      }}
                    >
                      View Profile
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-9"
                      onClick={() => openEditCustomer(c)}
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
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
            totalItems={filteredCustomers.length}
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
                <th className="px-4 py-3 font-semibold">Business Name</th>
                <th className="px-4 py-3 font-semibold">Sites</th>
                <th className="px-4 py-3 font-semibold text-right">Credit Limit</th>
                <th className="px-4 py-3 font-semibold text-right">Outstanding</th>
                <th className="px-4 py-3 font-semibold text-right">Available</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[#64748B]">
                    No customers match your filter.
                  </td>
                </tr>
              ) : (
                pagedCustomers.map((c) => {
                  const credit = calculateCreditSummary({
                    creditLimit: c.credit_limit,
                    creditLimitEnabled: c.credit_limit_enabled,
                    ledgerEntries: ledgerEntries.filter((l) => l.tenant_id === tenantId),
                    orders: orders.filter((o) => o.tenant_id === tenantId),
                    customerId: c.id,
                  });
                  const siteCount = sites.filter((s) => s.tenant_id === tenantId && s.customer_id === c.id).length;
                  const utilPct =
                    c.credit_limit_enabled && c.credit_limit > 0
                      ? Math.min(100, Math.round(((credit.outstanding + credit.reserved) / c.credit_limit) * 100))
                      : 0;

                  return (
                    <tr key={c.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3 font-mono text-[11px] text-[#475569]">{c.customer_code}</td>
                      <td className="px-4 py-3 font-medium text-[#0F172A]">
                        {c.business_name}
                        <span className="block text-[11px] text-[#64748B] font-normal">
                          {c.contact_person} • {c.mobile} • {c.city}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 text-[#475569]">
                          <MapPin className="w-3 h-3 text-[#15803D]" /> {siteCount}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {c.credit_limit_enabled ? (
                          <div>
                            <span className="font-medium">{formatINR(c.credit_limit)}</span>
                            <div className="w-20 ml-auto h-1.5 bg-slate-100 rounded-full mt-1 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${utilPct >= 90 ? 'bg-[#DC2626]' : utilPct >= 70 ? 'bg-[#D97706]' : 'bg-[#15803D]'}`}
                                style={{ width: `${utilPct}%` }}
                              />
                            </div>
                          </div>
                        ) : (
                          <span className="text-[#64748B]">Unlimited</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium">{formatINR(credit.outstanding)}</td>
                      <td className={`px-4 py-3 text-right tabular-nums font-semibold ${credit.available < 0 ? 'text-[#DC2626]' : 'text-[#15803D]'}`}>
                        {c.credit_limit_enabled ? formatINR(credit.available) : '∞'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <Badge variant={statusBadgeVariant(c.status)}>{c.status}</Badge>
                          <span className="text-[10px] text-[#64748B]">{c.buyer_org_id ? 'Portal Linked' : 'Offline'}</span>
                          {c.buyer_org_id && (() => {
                            const perm = canSupplierPlaceOrderOnBehalf(c);
                            return (
                              <Badge
                                variant={perm.allowed ? 'success' : 'warning'}
                                className="text-[9px] normal-case"
                              >
                                {perm.allowed ? 'On-behalf: Allowed' : 'On-behalf: Blocked'}
                              </Badge>
                            );
                          })()}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button variant="outline" size="sm" onClick={() => openEditCustomer(c)} title="Edit customer & credit control">
                            <Edit3 className="w-3.5 h-3.5" /> Edit
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setSelectedId(c.id);
                              setProfileTab('overview');
                            }}
                          >
                            Manage
                          </Button>
                        </div>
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
          totalItems={filteredCustomers.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </Card>

      {/* Add / Edit Customer Modal */}
      <Modal
        open={customerModalOpen}
        onClose={() => {
          setCustomerModalOpen(false);
          setEditingCustomerId(null);
        }}
        title={editingCustomerId ? `Edit Customer — ${form.business_name}` : 'Add B2B Customer'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveCustomer} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Customer Code</Label>
              <Input
                value={form.customer_code}
                onChange={(e) => setForm({ ...form, customer_code: e.target.value })}
                placeholder="Auto if empty"
                required={Boolean(editingCustomerId)}
              />
            </div>
            <div>
              <Label>Business Name *</Label>
              <Input
                required
                value={form.business_name}
                onChange={(e) => setForm({ ...form, business_name: e.target.value })}
                placeholder="e.g. Royal Hospitality"
              />
            </div>
            <div>
              <Label>Contact Person *</Label>
              <Input required value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} />
            </div>
            <div>
              <Label>Mobile *</Label>
              <Input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
            </div>
            <div>
              <Label>Email (Portal Login)</Label>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="customer@company.in"
              />
              <p className="text-[10px] text-[#64748B] mt-1">
                Customer can set a password &amp; log in directly with this email.
              </p>
            </div>
            <div>
              <Label>GSTIN</Label>
              <Input
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                placeholder="e.g. 07ABCDE1234F1Z5"
                maxLength={15}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Billing Address *</Label>
              <Input required value={form.billing_address} onChange={(e) => setForm({ ...form, billing_address: e.target.value })} />
            </div>
            <div>
              <Label>City</Label>
              <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div>
              <Label>PIN Code</Label>
              <Input value={form.pin_code} onChange={(e) => setForm({ ...form, pin_code: e.target.value })} maxLength={6} />
            </div>
            <div>
              <Label>State (GST Place of Supply)</Label>
              <Select
                value={form.state}
                onChange={(e) => {
                  const st = e.target.value;
                  setForm({ ...form, state: st, state_code: getStateCodeByName(st) });
                }}
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s.code} value={s.name}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>State Code</Label>
              <Input value={form.state_code} onChange={(e) => setForm({ ...form, state_code: e.target.value })} maxLength={2} />
            </div>
          </div>

          {/* Credit Control Section */}
          <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#0F172A]">Credit Control & Billing Terms</p>
              <label className="inline-flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.credit_limit_enabled}
                  onChange={(e) => setForm({ ...form, credit_limit_enabled: e.target.checked })}
                  className="rounded border-[#CBD5E1] text-[#15803D] focus:ring-[#15803D]"
                />
                Enforce Credit Limit
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label>Credit Limit (₹)</Label>
                <Input
                  type="number"
                  min={0}
                  disabled={!form.credit_limit_enabled}
                  value={form.credit_limit}
                  onChange={(e) => setForm({ ...form, credit_limit: e.target.value })}
                />
              </div>
              <div>
                <Label>Credit Period (Days)</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.credit_period_days}
                  onChange={(e) => {
                    const days = e.target.value;
                    setForm({
                      ...form,
                      credit_period_days: days,
                      payment_terms: Number(days) > 0 ? `Net ${days} Days` : 'Immediate / Cash',
                    });
                  }}
                />
              </div>
              <div>
                <Label>Default Discount (%)</Label>
                <Input
                  type="number"
                  step="0.1"
                  min={0}
                  max={100}
                  value={form.default_discount_pct}
                  onChange={(e) => setForm({ ...form, default_discount_pct: e.target.value })}
                />
              </div>
              <div>
                <Label>Payment Terms</Label>
                <Input
                  value={form.payment_terms}
                  onChange={(e) => setForm({ ...form, payment_terms: e.target.value })}
                  placeholder="Net 15 Days"
                />
              </div>
              <div>
                <Label>Billing Frequency</Label>
                <Select
                  value={form.billing_frequency}
                  onChange={(e) => setForm({ ...form, billing_frequency: e.target.value as 'daily' | 'monthly' | 'manual' })}
                >
                  <option value="monthly">Monthly Consolidated</option>
                  <option value="daily">Daily</option>
                  <option value="manual">Manual</option>
                </Select>
              </div>
              <div>
                <Label>Account Status</Label>
                <Select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as 'active' | 'inactive' | 'blocked' })}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="blocked">Blocked (Hold Orders)</option>
                </Select>
              </div>
              {!editingCustomerId && (
                <div>
                  <Label>Opening Balance (₹)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={form.opening_balance}
                    onChange={(e) => setForm({ ...form, opening_balance: e.target.value })}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setCustomerModalOpen(false);
                setEditingCustomerId(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit">{editingCustomerId ? 'Update Customer' : 'Save Customer'}</Button>
          </div>
        </form>
      </Modal>

      {/* Customer Profile Modal */}
      <Modal
        open={Boolean(selectedCustomer)}
        onClose={() => setSelectedId(null)}
        title={selectedCustomer?.business_name ?? 'Customer'}
        maxWidth="max-w-2xl"
      >
        {selectedCustomer && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2">
              <div className="flex gap-2">
                {(['overview', 'sites', 'invite'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setProfileTab(t)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize ${
                      profileTab === t ? 'bg-[#15803D] text-white' : 'text-[#64748B] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    {t === 'invite' ? 'Portal Access' : t}
                  </button>
                ))}
              </div>
              <Button size="sm" variant="outline" onClick={() => openEditCustomer(selectedCustomer)}>
                <Edit3 className="w-3.5 h-3.5" /> Edit Customer & Credit
              </Button>
            </div>

            {profileTab === 'overview' && (
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <p className="text-[#64748B]">Contact</p>
                  <p className="font-semibold mt-0.5">
                    {selectedCustomer.contact_person} ({selectedCustomer.mobile})
                  </p>
                  {selectedCustomer.email && <p className="text-[11px] text-[#64748B] mt-0.5">{selectedCustomer.email}</p>}
                </div>
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <p className="text-[#64748B]">Status & GSTIN</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant={statusBadgeVariant(selectedCustomer.status)}>{selectedCustomer.status}</Badge>
                    <span className="font-mono text-[11px]">{selectedCustomer.gstin || 'Unregistered'}</span>
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <p className="text-[#64748B]">Billing Frequency & Terms</p>
                  <p className="font-semibold mt-0.5 capitalize">
                    {selectedCustomer.billing_frequency} • {selectedCustomer.payment_terms}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <p className="text-[#64748B]">Credit Limit</p>
                  <p className="font-semibold mt-0.5">
                    {selectedCustomer.credit_limit_enabled ? formatINR(selectedCustomer.credit_limit) : 'Unlimited Credit'}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <p className="text-[#64748B]">Default Discount</p>
                  <p className="font-semibold mt-0.5">{selectedCustomer.default_discount_pct}%</p>
                </div>
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <p className="text-[#64748B]">Billing Address</p>
                  <p className="font-medium mt-0.5">
                    {selectedCustomer.billing_address}, {selectedCustomer.city}, {selectedCustomer.state} ({selectedCustomer.state_code}) -{' '}
                    {selectedCustomer.pin_code}
                  </p>
                </div>
              </div>
            )}

            {profileTab === 'sites' && (
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <p className="text-xs text-[#64748B]">{selectedSites.length} delivery sites configured</p>
                  <Button size="sm" onClick={openAddSite}>
                    <MapPin className="w-3.5 h-3.5" /> Add Site
                  </Button>
                </div>
                <div className="space-y-2">
                  {selectedSites.map((s) => (
                    <div key={s.id} className="p-3 rounded-lg border border-[#E2E8F0] flex justify-between items-start gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#0F172A]">
                          {s.site_name} <span className="font-mono text-[11px] text-[#64748B]">({s.site_code})</span>
                        </p>
                        <p className="text-[#64748B]">
                          {s.address}, {s.city}, {s.state} - {s.pin_code}
                        </p>
                        <p className="text-[11px] text-[#475569] mt-0.5">
                          {s.contact_person} • {s.mobile}
                          {s.email ? ` • ${s.email}` : ''}
                          {s.site_discount_pct != null ? ` • Site Discount: ${s.site_discount_pct}%` : ''}
                        </p>
                        {s.delivery_instructions && <p className="text-[11px] text-[#15803D] mt-0.5">Note: {s.delivery_instructions}</p>}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant={s.status === 'active' ? 'success' : 'neutral'}>{s.status}</Badge>
                        <Button size="sm" variant="outline" onClick={() => openEditSite(s)}>
                          <Edit3 className="w-3 h-3" /> Edit
                        </Button>
                      </div>
                    </div>
                  ))}
                  {selectedSites.length === 0 && (
                    <p className="text-center text-xs text-[#64748B] py-6">No delivery sites added yet.</p>
                  )}
                </div>
              </div>
            )}

            {profileTab === 'invite' && (
              <div className="space-y-3 text-xs">
                <div className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] p-3.5 text-[#065F46] leading-relaxed">
                  <p className="font-semibold flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-[#047857]" /> Direct Email Login Enabled
                  </p>
                  <p className="mt-1">
                    No invitation token is needed. Once you save an email below, the customer or site person simply visits{' '}
                    <strong>{window.location.origin}/login</strong>, clicks{' '}
                    <strong>&ldquo;Set Password&rdquo;</strong>, and logs in with their email.
                  </p>
                </div>

                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                      Customer Login Email
                    </p>
                    <p className="font-semibold text-[#0F172A] mt-0.5 flex items-center gap-1.5 truncate">
                      <Mail className="w-3.5 h-3.5 text-[#047857] shrink-0" />
                      {selectedCustomer.email || 'Not added yet — click Edit Customer to add email'}
                    </p>
                  </div>
                  {selectedCustomer.email && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        navigator.clipboard?.writeText(selectedCustomer.email);
                        toast.success('Customer email copied');
                      }}
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </Button>
                  )}
                </div>

                <div className="rounded-xl border border-[#E2E8F0] p-3.5 space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                    Site Person Login Emails ({selectedSites.length} Sites)
                  </p>
                  {selectedSites.length === 0 ? (
                    <p className="text-[#64748B] py-2">No delivery sites added yet.</p>
                  ) : (
                    <div className="divide-y divide-[#E2E8F0]">
                      {selectedSites.map((s) => (
                        <div key={s.id} className="py-2 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0F172A] truncate">{s.site_name}</p>
                            <p className="text-[11px] text-[#64748B] truncate">
                              {s.email || 'No login email set'}
                            </p>
                          </div>
                          <Button size="sm" variant="outline" onClick={() => openEditSite(s)}>
                            <Edit3 className="w-3 h-3" /> {s.email ? 'Edit' : 'Add Email'}
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Add / Edit Site Modal */}
      <Modal
        open={siteModalOpen}
        onClose={() => {
          setSiteModalOpen(false);
          setEditingSiteId(null);
        }}
        title={editingSiteId ? `Edit Delivery Site — ${siteForm.site_name}` : 'Add Delivery Site'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveSite} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Site Code</Label>
              <Input
                value={siteForm.site_code}
                onChange={(e) => setSiteForm({ ...siteForm, site_code: e.target.value })}
                placeholder="SITE-N62"
                required={Boolean(editingSiteId)}
              />
            </div>
            <div>
              <Label>Site Name *</Label>
              <Input
                required
                value={siteForm.site_name}
                onChange={(e) => setSiteForm({ ...siteForm, site_name: e.target.value })}
                placeholder="Noida Sector 62"
              />
            </div>
            <div className="col-span-2">
              <Label>Delivery Address *</Label>
              <Input required value={siteForm.address} onChange={(e) => setSiteForm({ ...siteForm, address: e.target.value })} />
            </div>
            <div>
              <Label>City *</Label>
              <Input required value={siteForm.city} onChange={(e) => setSiteForm({ ...siteForm, city: e.target.value })} />
            </div>
            <div>
              <Label>PIN Code</Label>
              <Input value={siteForm.pin_code} onChange={(e) => setSiteForm({ ...siteForm, pin_code: e.target.value })} maxLength={6} />
            </div>
            <div>
              <Label>State</Label>
              <Select
                value={siteForm.state}
                onChange={(e) => setSiteForm({ ...siteForm, state: e.target.value, state_code: getStateCodeByName(e.target.value) })}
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
              <Select value={siteForm.status} onChange={(e) => setSiteForm({ ...siteForm, status: e.target.value as 'active' | 'inactive' })}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>
            </div>
            <div>
              <Label>Contact Person *</Label>
              <Input required value={siteForm.contact_person} onChange={(e) => setSiteForm({ ...siteForm, contact_person: e.target.value })} />
            </div>
            <div>
              <Label>Mobile *</Label>
              <Input required value={siteForm.mobile} onChange={(e) => setSiteForm({ ...siteForm, mobile: e.target.value })} />
            </div>
            <div className="col-span-2">
              <Label>Site Person Email (Portal Login)</Label>
              <Input
                type="email"
                value={siteForm.email}
                onChange={(e) => setSiteForm({ ...siteForm, email: e.target.value })}
                placeholder="site.manager@company.in"
              />
              <p className="text-[10px] text-[#64748B] mt-1">
                Site person can set a password &amp; log in directly to manage this site.
              </p>
            </div>
            <div>
              <Label>Site Discount % (Optional)</Label>
              <Input
                type="number"
                step="0.1"
                min={0}
                max={100}
                value={siteForm.site_discount_pct}
                onChange={(e) => setSiteForm({ ...siteForm, site_discount_pct: e.target.value })}
              />
            </div>
            <div>
              <Label>Site GSTIN (Optional)</Label>
              <Input
                value={siteForm.gstin}
                onChange={(e) => setSiteForm({ ...siteForm, gstin: e.target.value.toUpperCase() })}
                maxLength={15}
              />
            </div>
            <div className="col-span-2">
              <Label>Delivery Instructions</Label>
              <Input
                value={siteForm.delivery_instructions}
                onChange={(e) => setSiteForm({ ...siteForm, delivery_instructions: e.target.value })}
                placeholder="e.g. Gate 2 service entry before 8 AM"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSiteModalOpen(false);
                setEditingSiteId(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit">{editingSiteId ? 'Update Site' : 'Save Site'}</Button>
          </div>
        </form>
      </Modal>

      <PlanLimitModal
        open={limitModalOpen}
        onClose={() => setLimitModalOpen(false)}
        summary={planLimits.customers}
        currentPlanName={currentPlanName}
        actionLabel="Add more B2B customers"
      />
    </div>
  );
}
