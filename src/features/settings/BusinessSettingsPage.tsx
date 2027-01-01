import React, { useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { Button, Card, Input, Label, Select } from '@/components/ui/primitives';
import {
  DEFAULT_FUTURE_EDIT_WINDOW_MINUTES,
  DEFAULT_SAME_DAY_EDIT_WINDOW_MINUTES,
  formatWindowDuration,
} from '@/services/businessRules';
import { useAppStore } from '@/services/engine';
import { toast } from 'sonner';

const BUSINESS_TYPES = [
  'Manufacturers',
  'Distributor',
  'Wholesalers',
  'Suppliers',
  'Dealers',
  'Trader',
  'Vegetable & Fruit Supplier',
  'FMCG & Grocery Distributor',
  'Dairy & Bakery Supplier',
  'HoReCa & Kitchen Supplier',
  'Meat, Poultry & Seafood',
  'Beverages & Packaged Goods',
  'Industrial / Hardware Supplier',
  'General Wholesale Trader',
];

const INDIAN_STATES: { name: string; code: string }[] = [
  { name: 'Andhra Pradesh', code: '37' },
  { name: 'Assam', code: '18' },
  { name: 'Bihar', code: '10' },
  { name: 'Chhattisgarh', code: '22' },
  { name: 'Delhi', code: '07' },
  { name: 'Goa', code: '30' },
  { name: 'Gujarat', code: '24' },
  { name: 'Haryana', code: '06' },
  { name: 'Himachal Pradesh', code: '02' },
  { name: 'Jharkhand', code: '20' },
  { name: 'Karnataka', code: '29' },
  { name: 'Kerala', code: '32' },
  { name: 'Madhya Pradesh', code: '23' },
  { name: 'Maharashtra', code: '27' },
  { name: 'Odisha', code: '21' },
  { name: 'Punjab', code: '03' },
  { name: 'Rajasthan', code: '08' },
  { name: 'Tamil Nadu', code: '33' },
  { name: 'Telangana', code: '36' },
  { name: 'Uttar Pradesh', code: '09' },
  { name: 'Uttarakhand', code: '05' },
  { name: 'West Bengal', code: '19' },
];

export function BusinessSettingsPage() {
  const {
    session,
    tenants,
    businessSettings,
    updateBusinessSettings,
    updateTenantProfile,
    hasPermission,
  } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tenant = tenants.find((t) => t.id === tenantId);
  const settings = businessSettings.find((b) => b.tenant_id === tenantId);

  const [profileForm, setProfileForm] = useState({
    name: tenant?.name ?? '',
    business_type: tenant?.business_type ?? 'Suppliers',
    business_description: tenant?.business_description ?? '',
    owner_name: tenant?.owner_name ?? '',
    gst_registered: tenant?.gst_registered ?? true,
    gstin: tenant?.gstin ?? '',
    pan: tenant?.pan ?? '',
    email: tenant?.email ?? '',
    mobile: tenant?.mobile ?? '',
    address: tenant?.address ?? '',
    city: tenant?.city ?? '',
    state: tenant?.state ?? 'Delhi',
    state_code: tenant?.state_code ?? '07',
    pin_code: tenant?.pin_code ?? '',
  });

  const [settingsForm, setSettingsForm] = useState({
    invoice_prefix: settings?.invoice_prefix ?? 'INV',
    order_prefix: settings?.order_prefix ?? 'ORD',
    challan_prefix: settings?.challan_prefix ?? 'DC',
    receipt_prefix: settings?.receipt_prefix ?? 'RCP',
    credit_note_prefix: settings?.credit_note_prefix ?? 'CN',
    debit_note_prefix: settings?.debit_note_prefix ?? 'DN',
    starting_doc_number: settings?.starting_doc_number ?? 1,
    default_payment_terms: settings?.default_payment_terms ?? 'Net 15 Days',
    default_credit_period_days: settings?.default_credit_period_days ?? 15,
    order_cutoff_time: settings?.order_cutoff_time ?? '20:00',
    buyer_same_day_edit_window_minutes:
      settings?.buyer_same_day_edit_window_minutes ?? DEFAULT_SAME_DAY_EDIT_WINDOW_MINUTES,
    buyer_future_edit_window_minutes:
      settings?.buyer_future_edit_window_minutes ?? DEFAULT_FUTURE_EDIT_WINDOW_MINUTES,
    bank_name: settings?.bank_name ?? '',
    bank_branch: settings?.bank_branch ?? '',
    bank_account_no: settings?.bank_account_no ?? '',
    bank_ifsc: settings?.bank_ifsc ?? '',
    upi_id: settings?.upi_id ?? '',
    invoice_footer: settings?.invoice_footer ?? '',
    terms_and_conditions: settings?.terms_and_conditions ?? '',
    registrations: {
      fssai_no: settings?.registrations?.fssai_no ?? '',
      udyam_no: settings?.registrations?.udyam_no ?? '',
      cin_no: settings?.registrations?.cin_no ?? '',
      trade_license_no: settings?.registrations?.trade_license_no ?? '',
      drug_license_no: settings?.registrations?.drug_license_no ?? '',
      iec_code: settings?.registrations?.iec_code ?? '',
      website: settings?.registrations?.website ?? '',
    },
  });

  useEffect(() => {
    if (!tenant) return;
    setProfileForm({
      name: tenant.name,
      business_type: tenant.business_type,
      business_description: tenant.business_description ?? '',
      owner_name: tenant.owner_name,
      gst_registered: tenant.gst_registered,
      gstin: tenant.gstin ?? '',
      pan: tenant.pan ?? '',
      email: tenant.email ?? '',
      mobile: tenant.mobile ?? '',
      address: tenant.address ?? '',
      city: tenant.city ?? '',
      state: tenant.state ?? 'Delhi',
      state_code: tenant.state_code ?? '07',
      pin_code: tenant.pin_code ?? '',
    });
  }, [tenant]);

  useEffect(() => {
    if (!settings) return;
    setSettingsForm({
      invoice_prefix: settings.invoice_prefix,
      order_prefix: settings.order_prefix,
      challan_prefix: settings.challan_prefix,
      receipt_prefix: settings.receipt_prefix,
      credit_note_prefix: settings.credit_note_prefix,
      debit_note_prefix: settings.debit_note_prefix,
      starting_doc_number: settings.starting_doc_number,
      default_payment_terms: settings.default_payment_terms,
      default_credit_period_days: settings.default_credit_period_days,
      order_cutoff_time: settings.order_cutoff_time,
      buyer_same_day_edit_window_minutes:
        settings.buyer_same_day_edit_window_minutes ?? DEFAULT_SAME_DAY_EDIT_WINDOW_MINUTES,
      buyer_future_edit_window_minutes:
        settings.buyer_future_edit_window_minutes ?? DEFAULT_FUTURE_EDIT_WINDOW_MINUTES,
      bank_name: settings.bank_name,
      bank_branch: settings.bank_branch,
      bank_account_no: settings.bank_account_no,
      bank_ifsc: settings.bank_ifsc,
      upi_id: settings.upi_id,
      invoice_footer: settings.invoice_footer,
      terms_and_conditions: settings.terms_and_conditions,
      registrations: {
        fssai_no: settings.registrations?.fssai_no ?? '',
        udyam_no: settings.registrations?.udyam_no ?? '',
        cin_no: settings.registrations?.cin_no ?? '',
        trade_license_no: settings.registrations?.trade_license_no ?? '',
        drug_license_no: settings.registrations?.drug_license_no ?? '',
        iec_code: settings.registrations?.iec_code ?? '',
        website: settings.registrations?.website ?? '',
      },
    });
  }, [settings]);

  if (!hasPermission('manage_settings')) {
    return (
      <Card className="p-8 text-center">
        <ShieldAlert className="w-8 h-8 text-[#DC2626] mx-auto mb-2" />
        <h2 className="text-base font-bold">Access Denied</h2>
        <p className="text-xs text-[#64748B] mt-1">You do not have permission to modify business settings.</p>
      </Card>
    );
  }

  if (!tenant || !settings) {
    return <Card className="p-8 text-center text-xs text-[#64748B]">Loading business settings...</Card>;
  }

  const handleStateChange = (stateName: string) => {
    const matched = INDIAN_STATES.find((s) => s.name === stateName);
    setProfileForm((prev) => ({
      ...prev,
      state: stateName,
      state_code: matched?.code ?? prev.state_code,
    }));
  };

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileForm.name.trim()) {
      toast.error('Business name is required.');
      return;
    }
    const cleanGstin = profileForm.gstin.trim().toUpperCase();
    const cleanPan = profileForm.pan.trim().toUpperCase();

    if (profileForm.gst_registered) {
      if (!cleanGstin) {
        toast.error('GSTIN is mandatory for GST registered businesses.');
        return;
      }
      if (!GSTIN_REGEX.test(cleanGstin)) {
        toast.error('Please enter a valid 15-character GSTIN (e.g. 07ABCDE1234F1Z5).');
        return;
      }
      if (!cleanPan) {
        toast.error('PAN is mandatory for GST registered businesses.');
        return;
      }
      if (!PAN_REGEX.test(cleanPan)) {
        toast.error('Please enter a valid 10-character PAN (e.g. ABCDE1234F).');
        return;
      }
    } else {
      if (!cleanPan) {
        toast.error('PAN is mandatory for unregistered businesses.');
        return;
      }
      if (!PAN_REGEX.test(cleanPan)) {
        toast.error('Please enter a valid 10-character PAN (e.g. ABCDE1234F).');
        return;
      }
    }

    updateTenantProfile(tenantId, {
      ...profileForm,
      name: profileForm.name.trim(),
      owner_name: profileForm.owner_name.trim(),
      gstin: profileForm.gst_registered ? cleanGstin : '',
      pan: cleanPan,
      email: profileForm.email.trim(),
      mobile: profileForm.mobile.trim(),
      address: profileForm.address.trim(),
      city: profileForm.city.trim(),
      pin_code: profileForm.pin_code.trim(),
    });
    updateBusinessSettings(tenantId, {
      ...settingsForm,
      registrations: {
        fssai_no: settingsForm.registrations.fssai_no.trim() || undefined,
        udyam_no: settingsForm.registrations.udyam_no.trim().toUpperCase() || undefined,
        cin_no: settingsForm.registrations.cin_no.trim().toUpperCase() || undefined,
        trade_license_no: settingsForm.registrations.trade_license_no.trim() || undefined,
        drug_license_no: settingsForm.registrations.drug_license_no.trim() || undefined,
        iec_code: settingsForm.registrations.iec_code.trim().toUpperCase() || undefined,
        website: settingsForm.registrations.website.trim() || undefined,
      },
      starting_doc_number: Math.max(1, Number(settingsForm.starting_doc_number) || 1),
      default_credit_period_days: Math.max(0, Number(settingsForm.default_credit_period_days) || 0),
      buyer_same_day_edit_window_minutes: Math.min(
        1440,
        Math.max(0, Math.round(Number(settingsForm.buyer_same_day_edit_window_minutes) || 0))
      ),
      buyer_future_edit_window_minutes: Math.min(
        10080,
        Math.max(0, Math.round(Number(settingsForm.buyer_future_edit_window_minutes) || 0))
      ),
    });
    toast.success('Business profile & settings saved');
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-[#0F172A]">Business Settings</h1>
        <p className="text-xs text-[#64748B]">
          {tenant.name} •{' '}
          {tenant.gst_registered
            ? tenant.gstin
              ? `GSTIN: ${tenant.gstin}`
              : 'GST Registered (GSTIN Pending)'
            : 'Unregistered'}{' '}
          • {tenant.city}, {tenant.state} ({tenant.state_code})
        </p>
        {tenant.gst_registered && !tenant.gstin && (
          <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Your business is marked as <strong>GST Registered</strong>, but your <strong>GSTIN</strong> and{' '}
            <strong>PAN</strong> are not saved yet. Enter them below and click <strong>Save All Settings</strong> so
            they print on your Tax Invoices, Challans, Notes, and Ledgers.
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        {/* Onboarding Business Profile & Tax Details */}
        <Card className="p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A]">Business Profile &amp; Tax Details (Onboarding Info)</h3>
            <p className="text-[11px] text-[#64748B]">
              Printed on your Tax Invoices, Delivery Challans, Payment Receipts, and visible to connected customers.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="sm:col-span-2 lg:col-span-1">
              <Label>Business Name</Label>
              <Input
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                required
              />
            </div>
            <div>
              <Label>Business Type</Label>
              <Select
                value={profileForm.business_type}
                onChange={(e) => setProfileForm({ ...profileForm, business_type: e.target.value })}
              >
                {!BUSINESS_TYPES.includes(profileForm.business_type) && (
                  <option value={profileForm.business_type}>{profileForm.business_type}</option>
                )}
                {BUSINESS_TYPES.map((bt) => (
                  <option key={bt} value={bt}>
                    {bt}
                  </option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label>Description of Your Business</Label>
              <textarea
                rows={3}
                maxLength={500}
                value={profileForm.business_description}
                onChange={(e) => setProfileForm({ ...profileForm, business_description: e.target.value })}
                placeholder="Briefly describe what you supply, your main product categories, and areas you serve..."
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#15803D] resize-none"
              />
            </div>
            <div>
              <Label>Owner Name</Label>
              <Input
                value={profileForm.owner_name}
                onChange={(e) => setProfileForm({ ...profileForm, owner_name: e.target.value })}
              />
            </div>

            <div>
              <Label>GST Registered?</Label>
              <Select
                value={profileForm.gst_registered ? 'yes' : 'no'}
                onChange={(e) => setProfileForm({ ...profileForm, gst_registered: e.target.value === 'yes' })}
              >
                <option value="yes">Yes (GST Tax Invoice)</option>
                <option value="no">No (Bill of Supply)</option>
              </Select>
            </div>
            <div>
              <Label>GSTIN {profileForm.gst_registered && <span className="text-[#DC2626]">*</span>}</Label>
              <Input
                value={profileForm.gstin}
                required={profileForm.gst_registered}
                disabled={!profileForm.gst_registered}
                maxLength={15}
                placeholder="07ABCDE1234F1Z5"
                onChange={(e) => {
                  const nextGstin = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15);
                  setProfileForm((prev) => ({
                    ...prev,
                    gstin: nextGstin,
                    pan: !prev.pan && nextGstin.length === 15 ? nextGstin.slice(2, 12) : prev.pan,
                  }));
                }}
              />
            </div>
            <div>
              <Label>PAN <span className="text-[#DC2626]">*</span></Label>
              <Input
                value={profileForm.pan}
                required
                maxLength={10}
                placeholder="ABCDE1234F"
                onChange={(e) =>
                  setProfileForm({
                    ...profileForm,
                    pan: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10),
                  })
                }
              />
            </div>

            <div>
              <Label>Business Email</Label>
              <Input
                type="email"
                value={profileForm.email}
                onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
              />
            </div>
            <div>
              <Label>Business Mobile</Label>
              <Input
                value={profileForm.mobile}
                onChange={(e) => setProfileForm({ ...profileForm, mobile: e.target.value })}
              />
            </div>
            <div>
              <Label>PIN Code</Label>
              <Input
                value={profileForm.pin_code}
                onChange={(e) => setProfileForm({ ...profileForm, pin_code: e.target.value })}
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <Label>Registered Address</Label>
              <Input
                value={profileForm.address}
                onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                placeholder="Shop / Mandi / Industrial Area Address"
              />
            </div>

            <div>
              <Label>City</Label>
              <Input
                value={profileForm.city}
                onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
              />
            </div>
            <div>
              <Label>State</Label>
              <Select value={profileForm.state} onChange={(e) => handleStateChange(e.target.value)}>
                {!INDIAN_STATES.some((s) => s.name === profileForm.state) && (
                  <option value={profileForm.state}>{profileForm.state}</option>
                )}
                {INDIAN_STATES.map((s) => (
                  <option key={s.code} value={s.name}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>GST State Code</Label>
              <Input
                value={profileForm.state_code}
                onChange={(e) => setProfileForm({ ...profileForm, state_code: e.target.value })}
              />
            </div>
          </div>
        </Card>

        {/* Document Prefixes, Numbering & Billing Defaults */}
        <Card className="p-5 space-y-4">
          <h3 className="text-sm font-semibold text-[#0F172A]">Document Prefixes, Billing &amp; Order Cut-Off</h3>
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <Label>Invoice Prefix</Label>
              <Input
                value={settingsForm.invoice_prefix}
                onChange={(e) => setSettingsForm({ ...settingsForm, invoice_prefix: e.target.value })}
              />
            </div>
            <div>
              <Label>Order Prefix</Label>
              <Input
                value={settingsForm.order_prefix}
                onChange={(e) => setSettingsForm({ ...settingsForm, order_prefix: e.target.value })}
              />
            </div>
            <div>
              <Label>Challan Prefix</Label>
              <Input
                value={settingsForm.challan_prefix}
                onChange={(e) => setSettingsForm({ ...settingsForm, challan_prefix: e.target.value })}
              />
            </div>
            <div>
              <Label>Receipt Prefix</Label>
              <Input
                value={settingsForm.receipt_prefix}
                onChange={(e) => setSettingsForm({ ...settingsForm, receipt_prefix: e.target.value })}
              />
            </div>
            <div>
              <Label>Credit Note Prefix</Label>
              <Input
                value={settingsForm.credit_note_prefix}
                onChange={(e) => setSettingsForm({ ...settingsForm, credit_note_prefix: e.target.value })}
              />
            </div>
            <div>
              <Label>Debit Note Prefix</Label>
              <Input
                value={settingsForm.debit_note_prefix}
                onChange={(e) => setSettingsForm({ ...settingsForm, debit_note_prefix: e.target.value })}
              />
            </div>
            <div>
              <Label>Starting Document Number</Label>
              <Input
                type="number"
                min={1}
                value={settingsForm.starting_doc_number}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, starting_doc_number: Number(e.target.value) || 1 })
                }
              />
            </div>
            <div>
              <Label>Default Credit Period (Days)</Label>
              <Input
                type="number"
                min={0}
                value={settingsForm.default_credit_period_days}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, default_credit_period_days: Number(e.target.value) || 0 })
                }
              />
            </div>
            <div>
              <Label>Daily Order Cut-off Time</Label>
              <Input
                type="time"
                value={settingsForm.order_cutoff_time}
                onChange={(e) => setSettingsForm({ ...settingsForm, order_cutoff_time: e.target.value })}
              />
            </div>
            <div className="sm:col-span-3">
              <Label>Default Payment Terms</Label>
              <Input
                value={settingsForm.default_payment_terms}
                onChange={(e) => setSettingsForm({ ...settingsForm, default_payment_terms: e.target.value })}
                placeholder="Net 15 Days"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#E2E8F0] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-semibold text-[#0F172A]">
                  Buyer Order Edit &amp; Delete Time Window
                </h4>
                <p className="text-[11px] text-[#64748B]">
                  Control how long buyers can edit or delete a pending order after placing it (IST). Set 0 to disable.
                </p>
              </div>
              <span className="inline-flex items-center rounded-full bg-[#F0FDF4] border border-[#BBF7D0] px-2.5 py-1 text-[11px] font-medium text-[#15803D]">
                Same-day: {formatWindowDuration(settingsForm.buyer_same_day_edit_window_minutes)} • Next-day+: {formatWindowDuration(settingsForm.buyer_future_edit_window_minutes)}
              </span>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label>Same-Day Delivery Edit/Delete Window (Minutes)</Label>
                <Input
                  type="number"
                  min={0}
                  max={1440}
                  value={settingsForm.buyer_same_day_edit_window_minutes}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      buyer_same_day_edit_window_minutes:
                        e.target.value === '' ? 0 : Math.min(1440, Math.max(0, Math.round(Number(e.target.value)))),
                    })
                  }
                />
                <p className="text-[10px] text-[#64748B] mt-1">
                  Default: 30 minutes (for orders with delivery date = order date).
                </p>
              </div>
              <div>
                <Label>Next-Day or Later Delivery Edit/Delete Window (Minutes)</Label>
                <Input
                  type="number"
                  min={0}
                  max={10080}
                  value={settingsForm.buyer_future_edit_window_minutes}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      buyer_future_edit_window_minutes:
                        e.target.value === '' ? 0 : Math.min(10080, Math.max(0, Math.round(Number(e.target.value)))),
                    })
                  }
                />
                <p className="text-[10px] text-[#64748B] mt-1">
                  Default: 120 minutes / 2 hours (for orders scheduled for tomorrow or later).
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* Bank, UPI & Invoice Footer / Terms */}
        <Card className="p-5 space-y-4">
          <h3 className="text-sm font-semibold text-[#0F172A]">Bank, UPI &amp; Invoice Branding</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label>Bank Name</Label>
              <Input
                value={settingsForm.bank_name}
                onChange={(e) => setSettingsForm({ ...settingsForm, bank_name: e.target.value })}
              />
            </div>
            <div>
              <Label>Branch</Label>
              <Input
                value={settingsForm.bank_branch}
                onChange={(e) => setSettingsForm({ ...settingsForm, bank_branch: e.target.value })}
              />
            </div>
            <div>
              <Label>Account Number</Label>
              <Input
                value={settingsForm.bank_account_no}
                onChange={(e) => setSettingsForm({ ...settingsForm, bank_account_no: e.target.value })}
              />
            </div>
            <div>
              <Label>IFSC Code</Label>
              <Input
                value={settingsForm.bank_ifsc}
                onChange={(e) => setSettingsForm({ ...settingsForm, bank_ifsc: e.target.value.toUpperCase() })}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>UPI ID</Label>
              <Input
                value={settingsForm.upi_id}
                onChange={(e) => setSettingsForm({ ...settingsForm, upi_id: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Invoice Footer</Label>
              <Input
                value={settingsForm.invoice_footer}
                onChange={(e) => setSettingsForm({ ...settingsForm, invoice_footer: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Terms &amp; Conditions</Label>
              <Input
                value={settingsForm.terms_and_conditions}
                onChange={(e) => setSettingsForm({ ...settingsForm, terms_and_conditions: e.target.value })}
                placeholder="Subject to local jurisdiction."
              />
            </div>
          </div>
        </Card>

        {/* Optional Extra Business Registrations (Smartly Printed Only If Filled) */}
        <Card className="p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A]">
              Additional Registrations &amp; Licenses (Optional)
            </h3>
            <p className="text-[11px] text-[#64748B]">
              Only the fields you fill in will automatically print on your Invoices, Challans, Credit/Debit Notes,
              Payment Receipts, and Customer Ledger Statements.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <Label>FSSAI License No.</Label>
              <Input
                value={settingsForm.registrations.fssai_no}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    registrations: { ...settingsForm.registrations, fssai_no: e.target.value },
                  })
                }
                placeholder="e.g. 1272XXXXXXXXXX"
              />
            </div>
            <div>
              <Label>Udyam / MSME No.</Label>
              <Input
                value={settingsForm.registrations.udyam_no}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    registrations: { ...settingsForm.registrations, udyam_no: e.target.value.toUpperCase() },
                  })
                }
                placeholder="e.g. UDYAM-UP-XX-XXXXXXX"
              />
            </div>
            <div>
              <Label>CIN / LLPIN</Label>
              <Input
                value={settingsForm.registrations.cin_no}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    registrations: { ...settingsForm.registrations, cin_no: e.target.value.toUpperCase() },
                  })
                }
                placeholder="Optional"
              />
            </div>
            <div>
              <Label>Shop / Trade License No.</Label>
              <Input
                value={settingsForm.registrations.trade_license_no}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    registrations: { ...settingsForm.registrations, trade_license_no: e.target.value },
                  })
                }
                placeholder="Optional"
              />
            </div>
            <div>
              <Label>Drug License No.</Label>
              <Input
                value={settingsForm.registrations.drug_license_no}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    registrations: { ...settingsForm.registrations, drug_license_no: e.target.value },
                  })
                }
                placeholder="Optional"
              />
            </div>
            <div>
              <Label>IEC (Import-Export Code)</Label>
              <Input
                value={settingsForm.registrations.iec_code}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    registrations: { ...settingsForm.registrations, iec_code: e.target.value.toUpperCase() },
                  })
                }
                placeholder="Optional"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <Label>Website</Label>
              <Input
                value={settingsForm.registrations.website}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    registrations: { ...settingsForm.registrations, website: e.target.value },
                  })
                }
                placeholder="e.g. https://yourbusiness.in"
              />
            </div>
          </div>
          <Button type="submit">Save All Settings</Button>
        </Card>
      </form>
    </div>
  );
}
