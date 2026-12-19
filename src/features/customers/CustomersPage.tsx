import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, MapPin, Plus, QrCode, Search, Share2, Users } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { useAppStore } from '@/services/engine';
import { calculateCreditSummary } from '@/services/businessRules';
import { formatINR } from '@/utils/formatters';
import { toast } from 'sonner';

export function CustomersPage() {
  const {
    session,
    customers,
    sites,
    orders,
    ledgerEntries,
    invitations,
    createCustomer,
    createSite,
    createInvitation,
  } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';

  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(searchParams.get('new') === '1');

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setAddOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [profileTab, setProfileTab] = useState<'overview' | 'sites' | 'invite'>('overview');
  const [siteModalOpen, setSiteModalOpen] = useState(false);

  const [form, setForm] = useState({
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
    credit_limit: '100000',
    credit_period_days: '15',
    default_discount_pct: '0',
    billing_frequency: 'monthly' as 'daily' | 'monthly' | 'manual',
  });

  const [siteForm, setSiteForm] = useState({
    site_code: '',
    site_name: '',
    address: '',
    state: 'Uttar Pradesh',
    state_code: '09',
    city: 'Noida',
    pin_code: '201301',
    contact_person: '',
    mobile: '',
    delivery_instructions: '',
    site_discount_pct: '',
  });

  const tCustomers = useMemo(
    () =>
      customers
        .filter((c) => c.tenant_id === tenantId)
        .filter((c) => `${c.business_name} ${c.customer_code} ${c.mobile}`.toLowerCase().includes(search.toLowerCase())),
    [customers, tenantId, search]
  );

  const selectedCustomer = customers.find((c) => c.id === selectedId);
  const selectedSites = sites.filter((s) => s.tenant_id === tenantId && s.customer_id === selectedId);
  const selectedInvite = invitations.find((i) => i.tenant_id === tenantId && i.customer_id === selectedId && i.status === 'pending');

  const handleCreateCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createCustomer(tenantId, {
      customer_code: form.customer_code || `CUST-${String(tCustomers.length + 1).padStart(3, '0')}`,
      business_name: form.business_name,
      contact_person: form.contact_person,
      mobile: form.mobile,
      email: form.email,
      gstin: form.gstin || undefined,
      billing_address: form.billing_address,
      state: form.state,
      state_code: form.state_code,
      city: form.city,
      pin_code: form.pin_code,
      opening_balance: Number(form.opening_balance) || 0,
      opening_balance_type: 'debit',
      credit_limit_enabled: true,
      credit_limit: Number(form.credit_limit) || 0,
      credit_period_days: Number(form.credit_period_days) || 15,
      default_discount_pct: Number(form.default_discount_pct) || 0,
      payment_terms: `Net ${form.credit_period_days} Days`,
      billing_frequency: form.billing_frequency,
      status: 'active',
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success('Customer created');
    setAddOpen(false);
    if (res.customer) setSelectedId(res.customer.id);
  };

  const handleCreateSite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    createSite(tenantId, {
      customer_id: selectedId,
      site_code: siteForm.site_code || `SITE-${selectedSites.length + 1}`,
      site_name: siteForm.site_name,
      address: siteForm.address,
      state: siteForm.state,
      state_code: siteForm.state_code,
      city: siteForm.city,
      pin_code: siteForm.pin_code,
      contact_person: siteForm.contact_person,
      mobile: siteForm.mobile,
      delivery_instructions: siteForm.delivery_instructions || undefined,
      site_discount_pct: siteForm.site_discount_pct ? Number(siteForm.site_discount_pct) : null,
      status: 'active',
    });
    toast.success('Delivery site added');
    setSiteModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Customers & Credit Control</h1>
          <p className="text-xs text-[#64748B]">{tCustomers.length} B2B customers • Multi-site delivery & invitations</p>
        </div>
        <Button size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="w-3.5 h-3.5" /> Add Customer
        </Button>
      </div>

      <Card className="p-4">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search customer name, code, mobile..." className="pl-9" />
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Code</th>
                <th className="px-4 py-3 font-semibold">Business Name</th>
                <th className="px-4 py-3 font-semibold">Sites</th>
                <th className="px-4 py-3 font-semibold text-right">Credit Limit</th>
                <th className="px-4 py-3 font-semibold text-right">Outstanding</th>
                <th className="px-4 py-3 font-semibold text-right">Available Credit</th>
                <th className="px-4 py-3 font-semibold">Portal Link</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {tCustomers.map((c) => {
                const credit = calculateCreditSummary({
                  creditLimit: c.credit_limit,
                  creditLimitEnabled: c.credit_limit_enabled,
                  ledgerEntries: ledgerEntries.filter((l) => l.tenant_id === tenantId),
                  orders: orders.filter((o) => o.tenant_id === tenantId),
                  customerId: c.id,
                });
                const siteCount = sites.filter((s) => s.customer_id === c.id).length;
                return (
                  <tr key={c.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-mono text-[11px]">{c.customer_code}</td>
                    <td className="px-4 py-3 font-medium text-[#0F172A]">
                      {c.business_name}
                      <span className="block text-[11px] text-[#64748B]">{c.contact_person} • {c.mobile}</span>
                    </td>
                    <td className="px-4 py-3">{siteCount} sites</td>
                    <td className="px-4 py-3 text-right tabular-nums">{c.credit_limit_enabled ? formatINR(c.credit_limit) : 'Unlimited'}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-medium">{formatINR(credit.outstanding)}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-semibold text-[#15803D]">{formatINR(credit.available)}</td>
                    <td className="px-4 py-3">
                      <Badge variant={c.buyer_org_id ? 'success' : 'neutral'}>{c.buyer_org_id ? 'Connected' : 'Offline'}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="outline" size="sm" onClick={() => { setSelectedId(c.id); setProfileTab('overview'); }}>
                        Manage
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add Customer Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add B2B Customer" maxWidth="max-w-xl">
        <form onSubmit={handleCreateCustomer} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Customer Code</Label><Input value={form.customer_code} onChange={(e) => setForm({ ...form, customer_code: e.target.value })} placeholder="Auto if empty" /></div>
            <div><Label>Business Name</Label><Input required value={form.business_name} onChange={(e) => setForm({ ...form, business_name: e.target.value })} placeholder="e.g. Royal Hospitality" /></div>
            <div><Label>Contact Person</Label><Input required value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} /></div>
            <div><Label>Mobile</Label><Input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} /></div>
            <div><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div><Label>GSTIN</Label><Input value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} /></div>
            <div className="col-span-2"><Label>Billing Address</Label><Input required value={form.billing_address} onChange={(e) => setForm({ ...form, billing_address: e.target.value })} /></div>
            <div><Label>State</Label><Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></div>
            <div><Label>State Code</Label><Input value={form.state_code} onChange={(e) => setForm({ ...form, state_code: e.target.value })} /></div>
            <div><Label>Credit Limit (₹)</Label><Input type="number" value={form.credit_limit} onChange={(e) => setForm({ ...form, credit_limit: e.target.value })} /></div>
            <div><Label>Default Discount (%)</Label><Input type="number" step="0.1" value={form.default_discount_pct} onChange={(e) => setForm({ ...form, default_discount_pct: e.target.value })} /></div>
            <div><Label>Opening Balance (₹)</Label><Input type="number" value={form.opening_balance} onChange={(e) => setForm({ ...form, opening_balance: e.target.value })} /></div>
            <div>
              <Label>Billing Frequency</Label>
              <Select value={form.billing_frequency} onChange={(e) => setForm({ ...form, billing_frequency: e.target.value as 'daily' | 'monthly' | 'manual' })}>
                <option value="monthly">Monthly Consolidated</option>
                <option value="daily">Daily</option>
                <option value="manual">Manual</option>
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit">Save Customer</Button>
          </div>
        </form>
      </Modal>

      {/* Customer Profile Modal */}
      <Modal open={Boolean(selectedCustomer)} onClose={() => setSelectedId(null)} title={selectedCustomer?.business_name ?? 'Customer'} maxWidth="max-w-2xl">
        {selectedCustomer && (
          <div className="space-y-4">
            <div className="flex gap-2 border-b border-[#E2E8F0] pb-2">
              {(['overview', 'sites', 'invite'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setProfileTab(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize ${profileTab === t ? 'bg-[#15803D] text-white' : 'text-[#64748B] hover:bg-[#F1F5F9]'}`}
                >
                  {t === 'invite' ? 'Invite & QR' : t}
                </button>
              ))}
            </div>

            {profileTab === 'overview' && (
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <p className="text-[#64748B]">Contact</p>
                  <p className="font-semibold mt-0.5">{selectedCustomer.contact_person} ({selectedCustomer.mobile})</p>
                </div>
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <p className="text-[#64748B]">Billing Frequency & Terms</p>
                  <p className="font-semibold mt-0.5 capitalize">{selectedCustomer.billing_frequency} • {selectedCustomer.payment_terms}</p>
                </div>
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <p className="text-[#64748B]">Credit Limit</p>
                  <p className="font-semibold mt-0.5">{formatINR(selectedCustomer.credit_limit)}</p>
                </div>
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <p className="text-[#64748B]">Default Discount</p>
                  <p className="font-semibold mt-0.5">{selectedCustomer.default_discount_pct}%</p>
                </div>
              </div>
            )}

            {profileTab === 'sites' && (
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <p className="text-xs text-[#64748B]">{selectedSites.length} delivery sites configured</p>
                  <Button size="sm" onClick={() => setSiteModalOpen(true)}><MapPin className="w-3.5 h-3.5" /> Add Site</Button>
                </div>
                <div className="space-y-2">
                  {selectedSites.map((s) => (
                    <div key={s.id} className="p-3 rounded-lg border border-[#E2E8F0] flex justify-between items-start text-xs">
                      <div>
                        <p className="font-semibold text-[#0F172A]">{s.site_name} ({s.site_code})</p>
                        <p className="text-[#64748B]">{s.address}, {s.city}</p>
                        {s.delivery_instructions && <p className="text-[11px] text-[#15803D] mt-0.5">Note: {s.delivery_instructions}</p>}
                      </div>
                      <Badge variant="success">{s.status}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {profileTab === 'invite' && (
              <div className="space-y-4">
                {!selectedInvite ? (
                  <div className="text-center py-4 space-y-3">
                    <Users className="w-8 h-8 text-[#15803D] mx-auto" />
                    <p className="text-xs text-[#64748B]">Generate a secure single-use invitation link & QR code for {selectedCustomer.business_name}.</p>
                    <Button
                      onClick={() => {
                        createInvitation(tenantId, selectedCustomer.id, selectedCustomer.email, selectedCustomer.mobile);
                        toast.success('Secure invitation generated');
                      }}
                    >
                      <QrCode className="w-4 h-4" /> Generate Invitation
                    </Button>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col sm:flex-row items-center gap-4">
                    <div className="p-2 bg-white rounded-lg border border-[#E2E8F0]">
                      <QRCodeSVG value={`${window.location.origin}/login?invite=${selectedInvite.token}`} size={110} />
                    </div>
                    <div className="flex-1 space-y-2 text-xs">
                      <p className="font-semibold text-[#0F172A]">Active Single-Use Invitation</p>
                      <Input readOnly value={selectedInvite.token} />
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            navigator.clipboard?.writeText(selectedInvite.token);
                            toast.success('Token copied');
                          }}
                        >
                          <Copy className="w-3.5 h-3.5" /> Copy Token
                        </Button>
                        <a
                          href={`https://wa.me/${selectedCustomer.mobile}?text=${encodeURIComponent(`Join us on SupplySarthi! Use invitation token: ${selectedInvite.token}`)}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <Button size="sm"><Share2 className="w-3.5 h-3.5" /> Share on WhatsApp</Button>
                        </a>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Add Site Modal */}
      <Modal open={siteModalOpen} onClose={() => setSiteModalOpen(false)} title="Add Delivery Site">
        <form onSubmit={handleCreateSite} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Site Code</Label><Input value={siteForm.site_code} onChange={(e) => setSiteForm({ ...siteForm, site_code: e.target.value })} placeholder="SITE-N62" /></div>
            <div><Label>Site Name</Label><Input required value={siteForm.site_name} onChange={(e) => setSiteForm({ ...siteForm, site_name: e.target.value })} placeholder="Noida Sector 62" /></div>
            <div className="col-span-2"><Label>Delivery Address</Label><Input required value={siteForm.address} onChange={(e) => setSiteForm({ ...siteForm, address: e.target.value })} /></div>
            <div><Label>Contact Person</Label><Input required value={siteForm.contact_person} onChange={(e) => setSiteForm({ ...siteForm, contact_person: e.target.value })} /></div>
            <div><Label>Mobile</Label><Input required value={siteForm.mobile} onChange={(e) => setSiteForm({ ...siteForm, mobile: e.target.value })} /></div>
            <div><Label>Site Discount % (Optional)</Label><Input type="number" step="0.1" value={siteForm.site_discount_pct} onChange={(e) => setSiteForm({ ...siteForm, site_discount_pct: e.target.value })} /></div>
            <div><Label>City</Label><Input value={siteForm.city} onChange={(e) => setSiteForm({ ...siteForm, city: e.target.value })} /></div>
            <div className="col-span-2"><Label>Delivery Instructions</Label><Input value={siteForm.delivery_instructions} onChange={(e) => setSiteForm({ ...siteForm, delivery_instructions: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setSiteModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Site</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

