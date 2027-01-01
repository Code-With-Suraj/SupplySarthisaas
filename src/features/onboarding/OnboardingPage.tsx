import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button, Card, Input, Label, Select } from '@/components/ui/primitives';
import { useAppStore } from '@/services/engine';
import { supabase } from '@/lib/supabase';
import { getCitiesByState, getStateCodeByName, INDIAN_STATES } from '@/utils/indiaStates';
import { toast } from 'sonner';

const STEPS = [
  'Account Creation',
  'Business Details',
  'Branding',
  'Billing Configuration',
  'Product Setup',
  'Customer Setup',
  'Activation',
];

export function OnboardingPage() {
  const [step, setStep] = useState(1);
  const [activating, setActivating] = useState(false);
  const navigate = useNavigate();
  const { onboardSupplier, hydrateSupabaseSession, upsertProduct, createCustomer } = useAppStore();

  const [form, setForm] = useState({
    fullName: '',
    mobile: '',
    email: '',
    password: '',
    confirmPassword: '',
    businessName: '',
    businessType: 'Suppliers',
    businessDescription: '',
    ownerName: '',
    gstRegistered: true,
    gstin: '',
    pan: '',
    address: '',
    state: 'Delhi',
    stateCode: '07',
    city: 'New Delhi',
    pinCode: '110001',
    invoiceFooter: 'Thank you for your business!',
    terms: 'Subject to Delhi Jurisdiction.',
    invoicePrefix: 'INV',
    orderPrefix: 'ORD',
    challanPrefix: 'DC',
    receiptPrefix: 'RCP',
    startingNumber: 1,
    sampleProductName: '',
    sampleProductPrice: '30',
    sampleCustomerName: '',
    sampleCustomerMobile: '',
  });

  const update = (k: string, v: string | boolean | number) => setForm((prev) => ({ ...prev, [k]: v }));
  const cityOptions = getCitiesByState(form.state);
  const isCustomCity = form.city !== '' && !cityOptions.includes(form.city);
  const [showCustomCity, setShowCustomCity] = useState(false);

  const handleStateChange = (nextState: string) => {
    const nextCode = getStateCodeByName(nextState);
    const nextCities = getCitiesByState(nextState);
    setShowCustomCity(false);
    setForm((prev) => ({
      ...prev,
      state: nextState,
      stateCode: nextCode,
      city: nextCities[0] ?? '',
    }));
  };

  const handleActivate = async () => {
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match.');
      setStep(1);
      return;
    }

    setActivating(true);
    try {
      // Live Supabase Auth + PostgreSQL atomic onboarding
      if (supabase) {
        const { data: { session: existingSession } } = await supabase.auth.getSession();
        let activeSession = existingSession;

        const normalizedEmail = form.email.trim().toLowerCase();
        const pendingOnboarding = {
          businessName: form.businessName.trim(),
          businessType: form.businessType,
          businessDescription: form.businessDescription.trim() || null,
          ownerName: (form.ownerName || form.fullName || 'Business Owner').trim(),
          gstRegistered: form.gstRegistered,
          gstin: form.gstin.trim() || null,
          pan: form.pan.trim() || null,
          address: form.address.trim() || '',
          state: form.state,
          stateCode: form.stateCode,
          city: form.city,
          pinCode: form.pinCode,
          email: normalizedEmail,
          mobile: form.mobile || '',
          invoicePrefix: form.invoicePrefix || 'INV',
          orderPrefix: form.orderPrefix || 'ORD',
          challanPrefix: form.challanPrefix || 'DC',
          receiptPrefix: form.receiptPrefix || 'RCP',
          startingNumber: Number(form.startingNumber) || 1,
        };

        if (!activeSession) {
          const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
            email: normalizedEmail,
            password: form.password,
            options: {
              emailRedirectTo: `${window.location.origin}/auth/callback`,
              data: {
                full_name: form.fullName || form.ownerName || 'Business Owner',
                mobile: form.mobile || '',
                pending_onboarding: pendingOnboarding,
              },
            },
          });
          if (signUpErr) {
            // If user already exists, try signing in with provided password
            if (signUpErr.message.toLowerCase().includes('already')) {
              const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
                email: normalizedEmail,
                password: form.password,
              });
              if (signInErr) {
                toast.error(signInErr.message);
                return;
              }
              activeSession = signInData.session;
            } else {
              toast.error(signUpErr.message);
              return;
            }
          } else {
            activeSession = signUpData.session;
          }
        }

        if (!activeSession) {
          try {
            localStorage.setItem(`ss_pending_onboarding_${normalizedEmail}`, JSON.stringify(pendingOnboarding));
          } catch {
            // ignore storage quota errors; user_metadata already stores pending_onboarding
          }
          toast.info(
            'Account created! Please confirm your email from your inbox — your business workspace will activate automatically when you click the confirmation link or sign in.',
          );
          navigate('/login');
          return;
        }

        const { data: tenantId, error: rpcErr } = await supabase.rpc('onboard_supplier_tenant', {
          p_business_name: pendingOnboarding.businessName,
          p_business_type: pendingOnboarding.businessType,
          p_business_description: pendingOnboarding.businessDescription,
          p_owner_name: pendingOnboarding.ownerName,
          p_gst_registered: pendingOnboarding.gstRegistered,
          p_gstin: pendingOnboarding.gstin,
          p_pan: pendingOnboarding.pan,
          p_address: pendingOnboarding.address,
          p_state: pendingOnboarding.state,
          p_state_code: pendingOnboarding.stateCode,
          p_city: pendingOnboarding.city,
          p_pin_code: pendingOnboarding.pinCode,
          p_email: pendingOnboarding.email,
          p_mobile: pendingOnboarding.mobile,
          p_invoice_prefix: pendingOnboarding.invoicePrefix,
          p_order_prefix: pendingOnboarding.orderPrefix,
          p_challan_prefix: pendingOnboarding.challanPrefix,
          p_receipt_prefix: pendingOnboarding.receiptPrefix,
          p_starting_number: pendingOnboarding.startingNumber,
        });

        if (rpcErr || !tenantId) {
          toast.error(rpcErr?.message ?? 'Failed to activate business in Supabase.');
          return;
        }

        try {
          localStorage.removeItem(`ss_pending_onboarding_${normalizedEmail}`);
        } catch {
          // ignore
        }
        await supabase.auth.updateUser({ data: { pending_onboarding: null } });

        await hydrateSupabaseSession();

        if (form.sampleProductName.trim()) {
          upsertProduct(tenantId as string, {
            product_code: 'PRD-001',
            sku: 'SKU-001',
            name: form.sampleProductName.trim(),
            category_id: '',
            unit_code: 'KG',
            hsn_sac_code: '0701',
            gst_rate_pct: 0,
            default_selling_price: Number(form.sampleProductPrice) || 30,
            min_order_qty: 1,
            qty_increment: 1,
            is_available: true,
            is_archived: false,
          });
        }

        if (form.sampleCustomerName.trim()) {
          createCustomer(tenantId as string, {
            customer_code: 'CUST-001',
            business_name: form.sampleCustomerName.trim(),
            contact_person: form.sampleCustomerName.trim(),
            mobile: form.sampleCustomerMobile || '9800000001',
            email: '',
            billing_address: form.city,
            state: form.state,
            state_code: form.stateCode,
            city: form.city,
            pin_code: form.pinCode,
            opening_balance: 0,
            opening_balance_type: 'debit',
            credit_limit_enabled: true,
            credit_limit: 50000,
            credit_period_days: 15,
            default_discount_pct: 0,
            payment_terms: 'Net 15 Days',
            billing_frequency: 'monthly',
            status: 'active',
          });
        }

        toast.success('Business created with 14-day free trial!');
        navigate('/app');
        return;
      }

      // Offline fallback when Supabase is not configured
      const res = onboardSupplier({
        fullName: form.fullName || 'Business Owner',
        mobile: form.mobile || '9800000000',
        email: form.email,
        password: form.password,
        businessName: form.businessName,
        businessType: form.businessType,
        ownerName: form.ownerName || form.fullName,
        gstRegistered: form.gstRegistered,
        gstin: form.gstin,
        pan: form.pan,
        address: form.address,
        state: form.state,
        stateCode: form.stateCode,
        city: form.city,
        pinCode: form.pinCode,
        invoicePrefix: form.invoicePrefix,
        orderPrefix: form.orderPrefix,
        challanPrefix: form.challanPrefix,
        receiptPrefix: form.receiptPrefix,
        startingNumber: Number(form.startingNumber) || 1,
      });

      if (!res.ok || !res.tenantId) {
        toast.error(res.error ?? 'Onboarding failed.');
        return;
      }

      toast.success('Business activated with 14-day free trial!');
      navigate('/app');
    } finally {
      setActivating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-8 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <Link to="/"><BrandLogo size={32} /></Link>
          <Link to="/login" className="text-xs font-medium text-[#15803D] hover:underline">Already have an account? Sign In</Link>
        </div>

        {/* Stepper */}
        <div className="grid grid-cols-7 gap-1.5 mb-6">
          {STEPS.map((label, idx) => {
            const num = idx + 1;
            const active = num === step;
            const done = num < step;
            return (
              <div key={label} className="text-center">
                <div
                  className={`h-1.5 rounded-full mb-1.5 ${
                    done ? 'bg-[#16A34A]' : active ? 'bg-[#15803D]' : 'bg-[#E2E8F0]'
                  }`}
                />
                <span className={`hidden sm:block text-[10px] font-medium ${active ? 'text-[#15803D]' : 'text-[#64748B]'}`}>
                  {num}. {label}
                </span>
              </div>
            );
          })}
        </div>

        <Card className="p-6">
          <h2 className="text-lg font-bold text-[#0F172A] mb-1">
            Step {step} of 7: {STEPS[step - 1]}
          </h2>
          <p className="text-xs text-[#64748B] mb-5">Set up your supply business on SupplySarthi 2.0</p>

          {step === 1 && (
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>Full Name</Label><Input value={form.fullName} onChange={(e) => update('fullName', e.target.value)} placeholder="Rajesh Gupta" /></div>
              <div><Label>Mobile Number</Label><Input value={form.mobile} onChange={(e) => update('mobile', e.target.value)} placeholder="9811111111" /></div>
              <div className="sm:col-span-2"><Label>Email Address</Label><Input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="owner@business.in" /></div>
              <div><Label>Password</Label><Input type="password" value={form.password} onChange={(e) => update('password', e.target.value)} placeholder="Min 6 characters" /></div>
              <div><Label>Confirm Password</Label><Input type="password" value={form.confirmPassword} onChange={(e) => update('confirmPassword', e.target.value)} placeholder="Re-enter password" /></div>
            </div>
          )}

          {step === 2 && (
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>Business Name</Label><Input value={form.businessName} onChange={(e) => update('businessName', e.target.value)} placeholder="Green Harvest Wholesale" /></div>
              <div>
                <Label>Business Type *</Label>
                <Select value={form.businessType} onChange={(e) => update('businessType', e.target.value)}>
                  <option value="Manufacturers">Manufacturers</option>
                  <option value="Distributor">Distributor</option>
                  <option value="Wholesalers">Wholesalers</option>
                  <option value="Suppliers">Suppliers</option>
                  <option value="Dealers">Dealers</option>
                  <option value="Trader">Trader</option>
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Label>Description of Your Business</Label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={form.businessDescription}
                  onChange={(e) => update('businessDescription', e.target.value)}
                  placeholder="Briefly describe what you supply, your main product categories, and areas you serve..."
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#15803D] resize-none"
                />
                <p className="text-[10px] text-[#64748B] mt-1 text-right">
                  {form.businessDescription.length} / 500 characters
                </p>
              </div>
              <div><Label>Owner Name</Label><Input value={form.ownerName} onChange={(e) => update('ownerName', e.target.value)} placeholder="Owner Name" /></div>
              <div>
                <Label>GST Status</Label>
                <Select value={form.gstRegistered ? 'yes' : 'no'} onChange={(e) => update('gstRegistered', e.target.value === 'yes')}>
                  <option value="yes">GST Registered</option>
                  <option value="no">Unregistered / Composition</option>
                </Select>
              </div>
              {form.gstRegistered && <div><Label>GSTIN</Label><Input value={form.gstin} onChange={(e) => update('gstin', e.target.value)} placeholder="07AABCG1234A1Z5" /></div>}
              <div><Label>PAN (Optional)</Label><Input value={form.pan} onChange={(e) => update('pan', e.target.value)} placeholder="AABCG1234A" /></div>
              <div className="sm:col-span-2"><Label>Business Address</Label><Input value={form.address} onChange={(e) => update('address', e.target.value)} placeholder="Plot 12, Mandi Complex" /></div>
              <div>
                <Label>State</Label>
                <Select value={form.state} onChange={(e) => handleStateChange(e.target.value)}>
                  {INDIAN_STATES.map((s) => (
                    <option key={s.code} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>State Code</Label>
                <Input
                  value={form.stateCode}
                  readOnly
                  className="bg-[#F8FAFC] text-[#475569] cursor-not-allowed"
                  title="Auto-filled from selected State"
                />
              </div>
              <div>
                <Label>City</Label>
                <Select
                  value={showCustomCity || isCustomCity ? '__other__' : form.city}
                  onChange={(e) => {
                    if (e.target.value === '__other__') {
                      setShowCustomCity(true);
                      update('city', '');
                    } else {
                      setShowCustomCity(false);
                      update('city', e.target.value);
                    }
                  }}
                >
                  {cityOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="__other__">Other (Enter manually)</option>
                </Select>
                {(showCustomCity || isCustomCity) && (
                  <Input
                    className="mt-2"
                    value={form.city}
                    onChange={(e) => update('city', e.target.value)}
                    placeholder="Enter city name"
                  />
                )}
              </div>
              <div><Label>PIN Code</Label><Input value={form.pinCode} onChange={(e) => update('pinCode', e.target.value)} /></div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div><Label>Invoice Footer Note</Label><Input value={form.invoiceFooter} onChange={(e) => update('invoiceFooter', e.target.value)} /></div>
              <div><Label>Terms & Conditions</Label><Input value={form.terms} onChange={(e) => update('terms', e.target.value)} /></div>
              <p className="text-xs text-[#64748B]">Logo & Authorized Signature uploads can also be configured anytime in Business Settings.</p>
            </div>
          )}

          {step === 4 && (
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>Invoice Prefix</Label><Input value={form.invoicePrefix} onChange={(e) => update('invoicePrefix', e.target.value)} /></div>
              <div><Label>Order Prefix</Label><Input value={form.orderPrefix} onChange={(e) => update('orderPrefix', e.target.value)} /></div>
              <div><Label>Challan Prefix</Label><Input value={form.challanPrefix} onChange={(e) => update('challanPrefix', e.target.value)} /></div>
              <div><Label>Receipt Prefix</Label><Input value={form.receiptPrefix} onChange={(e) => update('receiptPrefix', e.target.value)} /></div>
              <div><Label>Starting Document Number</Label><Input type="number" value={form.startingNumber} onChange={(e) => update('startingNumber', Number(e.target.value))} /></div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <p className="text-xs text-[#64748B]">Optionally add your first product now, or skip and bulk import via Excel later.</p>
              <div className="grid sm:grid-cols-2 gap-4">
                <div><Label>First Product Name (Optional)</Label><Input value={form.sampleProductName} onChange={(e) => update('sampleProductName', e.target.value)} placeholder="e.g. Potato (Agra)" /></div>
                <div><Label>Default Price (₹)</Label><Input type="number" value={form.sampleProductPrice} onChange={(e) => update('sampleProductPrice', e.target.value)} /></div>
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <p className="text-xs text-[#64748B]">Optionally add your first B2B customer now, or skip for later.</p>
              <div className="grid sm:grid-cols-2 gap-4">
                <div><Label>Customer Business Name (Optional)</Label><Input value={form.sampleCustomerName} onChange={(e) => update('sampleCustomerName', e.target.value)} placeholder="e.g. Metro Kitchens" /></div>
                <div><Label>Mobile</Label><Input value={form.sampleCustomerMobile} onChange={(e) => update('sampleCustomerMobile', e.target.value)} placeholder="9822000000" /></div>
              </div>
            </div>
          )}

          {step === 7 && (
            <div className="text-center py-6 space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-[#15803D] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold">Ready to Activate {form.businessName || 'Your Business'}</h3>
              <p className="text-xs text-[#64748B] max-w-md mx-auto">
                Clicking Activate will create your isolated supplier workspace, configure document sequences, and start your 14-day free trial.
              </p>
            </div>
          )}

          <div className="flex items-center justify-between mt-6 pt-4 border-t border-[#E2E8F0]">
            <Button variant="outline" onClick={() => setStep(Math.max(1, step - 1))} disabled={step === 1}>
              Previous
            </Button>
            {step < 7 ? (
              <Button
                onClick={() => {
                  if (step === 1 && (!form.email || !form.password)) {
                    toast.error('Please enter email and password.');
                    return;
                  }
                  if (step === 2 && !form.businessName) {
                    toast.error('Please enter your business name.');
                    return;
                  }
                  setStep(step + 1);
                }}
              >
                Continue
              </Button>
            ) : (
              <Button disabled={activating} onClick={handleActivate}>
                {activating ? 'Activating...' : 'Activate 14-Day Free Trial & Open Dashboard'}
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
