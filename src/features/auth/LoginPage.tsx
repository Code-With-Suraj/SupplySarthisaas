import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button, Card, Input, Label, Modal } from '@/components/ui/primitives';
import { useAppStore } from '@/services/engine';
import { supabase } from '@/lib/supabase';
import { sbCheckPreRegisteredBuyerEmail, sbLinkBuyerAccessByEmail } from '@/services/supabaseSync';
import { DEV_ACCOUNTS } from '@/services/seedData';
import { toast } from 'sonner';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  // First-time customer / site person password setup modal state
  const [setupOpen, setSetupOpen] = useState(false);
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState('');
  const [showSetupPwd, setShowSetupPwd] = useState(false);
  const [setupError, setSetupError] = useState('');
  const [setupSubmitting, setSetupSubmitting] = useState(false);
  const [setupDoneMsg, setSetupDoneMsg] = useState('');

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [error, setError] = useState('');

  const { loginWithSupabasePassword, loginWithGoogle, hydrateSupabaseSession } = useAppStore();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const setupPwdStrength = (() => {
    if (!setupPassword) return { score: 0, label: '', color: 'bg-[#E2E8F0]' };
    let score = 0;
    if (setupPassword.length >= 6) score += 1;
    if (setupPassword.length >= 10) score += 1;
    if (/[A-Z]/.test(setupPassword) && /[0-9]/.test(setupPassword)) score += 1;
    if (/[^A-Za-z0-9]/.test(setupPassword)) score += 1;
    if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-red-500' };
    if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-500' };
    if (score === 3) return { score: 3, label: 'Good', color: 'bg-emerald-500' };
    return { score: 4, label: 'Strong', color: 'bg-[#15803D]' };
  })();

  const handleGoogleLogin = async () => {
    setError('');
    const res = await loginWithGoogle();
    if (!res.ok) {
      setError(res.error ?? 'Google sign-in failed.');
      toast.error(res.error ?? 'Google sign-in failed.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await loginWithSupabasePassword(email, password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? 'Login failed');
      return;
    }
    const session = useAppStore.getState().session;
    if (res.portal !== 'buyer') {
      toast.success(`Welcome back, ${session?.user.full_name}`);
    }
    if (res.portal === 'platform') navigate('/platform');
    else if (res.portal === 'buyer') navigate('/buyer');
    else if (res.portal === 'onboarding') navigate('/onboarding');
    else navigate('/app');
  };

  const handleFirstTimePasswordSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError('');
    setSetupDoneMsg('');

    const normalizedEmail = setupEmail.trim().toLowerCase();
    if (!normalizedEmail) {
      setSetupError('Please enter the email address registered by your supplier.');
      return;
    }
    if (setupPassword.length < 6) {
      setSetupError('Password must be at least 6 characters long.');
      return;
    }
    if (setupPassword !== setupConfirmPassword) {
      setSetupError('Passwords do not match. Please re-enter carefully.');
      return;
    }

    if (!supabase) {
      setSetupError('Authentication service is not configured in this environment.');
      return;
    }

    setSetupSubmitting(true);
    try {
      // 1. Verify email was pre-registered by a supplier on a customer or delivery site
      const check = await sbCheckPreRegisteredBuyerEmail(normalizedEmail);
      if (check.error) {
        setSetupError(check.error);
        return;
      }
      if (!check.eligible) {
        setSetupError(
          'This email address is not registered by any supplier yet. Please ask your supplier to add your email in your Customer or Delivery Site details first.',
        );
        return;
      }
      if (check.account_exists) {
        setSetupError(
          'An account already exists for this email. Please close this window and Sign In (or click "Forgot password?" if you need to reset it).',
        );
        return;
      }

      // 2. Create auth account using ONLY email + password (all other details come from supplier)
      const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
        email: normalizedEmail,
        password: setupPassword,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (signUpErr) {
        setSetupError(signUpErr.message);
        toast.error(signUpErr.message);
        return;
      }

      const roleLabel =
        check.role === 'staff'
          ? 'Supplier Workspace'
          : check.role === 'customer_owner'
            ? 'Customer Portal'
            : 'Delivery Site Portal';

      if (!signUpData.session) {
        setSetupDoneMsg(
          `Password set! We've sent a confirmation link to ${normalizedEmail}. Confirm your email once, then sign in to access your ${roleLabel}.`,
        );
        toast.success(`Confirmation link sent to ${normalizedEmail}`);
        return;
      }

      // Immediate session: auto-link customer / site access and enter buyer portal
      await sbLinkBuyerAccessByEmail();
      const hydrated = await hydrateSupabaseSession();
      toast.success(`Password set! Opening your ${roleLabel}...`);
      setSetupOpen(false);
      if (hydrated?.portal === 'buyer') navigate('/buyer');
      else if (hydrated?.portal === 'platform') navigate('/platform');
      else if (hydrated?.portal === 'supplier') navigate('/app');
      else navigate('/buyer');
    } finally {
      setSetupSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh grid grid-cols-1 lg:grid-cols-12 bg-[#F8FAFC]">
      {/* LEFT BRAND PANEL (~48% width on desktop) — Stitch Design */}
      <aside className="hidden lg:flex lg:col-span-5 xl:col-span-6 relative flex-col justify-between overflow-hidden bg-[#052E16] text-white p-10 xl:p-14">
        {/* Subtle Radial Emerald Glow & Geometric Grid Texture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -right-32 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(4,120,87,0.55)_0%,rgba(5,46,22,0)_70%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 -left-24 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.22)_0%,rgba(5,46,22,0)_70%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />

        {/* Top: White Brand Logo */}
        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center focus:outline-none">
            <BrandLogo size={38} dark />
          </Link>
        </div>

        {/* Center: Headline, Subtitle & Frosted Workflow Snapshot Card */}
        <div className="relative z-10 max-w-lg space-y-7 my-10">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              B2B Supply &amp; GST Billing
            </span>
            <h2 className="font-display text-4xl xl:text-[2.75rem] font-extrabold tracking-[-0.03em] leading-[1.08] text-white">
              Daily Deliveries.
              <br />
              <span className="text-emerald-300">One Monthly Invoice.</span>
            </h2>
            <p className="text-sm xl:text-[15px] leading-relaxed text-emerald-100/80">
              Manage B2B customer orders, customer-wise rates, digital delivery challans, monthly GST
              billing, and outstanding payments in one connected platform.
            </p>
          </div>

          {/* Frosted Glass Workflow Snapshot Card */}
          <div className="rounded-2xl border border-white/15 bg-white/[0.06] backdrop-blur-md p-5 shadow-2xl space-y-3.5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                Connected Workflow Snapshot
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                <CheckCircle2 className="h-3 w-3" /> Live Ready
              </span>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between rounded-xl bg-white/[0.06] border border-white/10 px-3.5 py-2.5">
                <span className="font-medium text-white">31 Delivery Challans → 1 Consolidated GST Invoice</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0 ml-2" />
              </div>
              <div className="flex items-center justify-between rounded-xl bg-white/[0.06] border border-white/10 px-3.5 py-2.5">
                <span className="font-medium text-white">FIFO Payment Allocation &amp; Ageing Buckets</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0 ml-2" />
              </div>
              <div className="flex items-center justify-between rounded-xl bg-white/[0.06] border border-white/10 px-3.5 py-2.5">
                <span className="font-medium text-white">Direct Email Login for Customers &amp; Site Staff</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0 ml-2" />
              </div>
            </div>
          </div>
        </div>

        {/* Bottom: Trust Row */}
        <div className="relative z-10 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-emerald-100/75 border-t border-white/10 pt-5">
          <span>14-Day Free Trial</span>
          <span aria-hidden="true" className="text-emerald-400/50">&bull;</span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
            Multi-Tenant RLS Security
          </span>
          <span aria-hidden="true" className="text-emerald-400/50">&bull;</span>
          <span>Made for India</span>
        </div>
      </aside>

      {/* RIGHT AUTHENTICATION PANEL (~52% width on desktop) */}
      <main className="lg:col-span-7 xl:col-span-6 flex flex-col justify-center items-center px-4 py-8 sm:px-8 lg:px-12">
        <div className="w-full max-w-[440px] space-y-5">
          {/* Mobile / Tablet Logo */}
          <div className="text-center lg:hidden">
            <Link to="/" className="inline-block">
              <BrandLogo size={38} />
            </Link>
            <p className="text-xs text-[#64748B] mt-2">
              Daily Deliveries. One Monthly Invoice.
            </p>
          </div>

          <Card className="p-6 sm:p-8 rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_12px_40px_-16px_rgba(15,23,42,0.12)]">
            <div className="mb-6">
              <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#0F172A]">
                Welcome back
              </h1>
              <p className="text-xs sm:text-sm text-[#64748B] mt-1">
                Sign in to your Supplier, Customer, or Site workspace
              </p>
            </div>

            {error && (
              <div className="mb-4 flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-[#DC2626]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="email">Email Address</Label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3 top-3" />
                  <Input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.in"
                    className="pl-9 h-10 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(email);
                      setForgotOpen(true);
                    }}
                    className="text-[11px] font-semibold text-[#047857] hover:underline mb-1"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3 top-3" />
                  <Input
                    id="password"
                    type={showPwd ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="pl-9 pr-9 h-10 rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd(!showPwd)}
                    className="absolute right-3 top-3 text-[#94A3B8] hover:text-[#0F172A]"
                    aria-label="Toggle password visibility"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white font-semibold shadow-sm"
              >
                {submitting ? (
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in...
                  </span>
                ) : (
                  'Sign In'
                )}
              </Button>

              <div className="relative my-3">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-[#E2E8F0]" />
                </div>
                <div className="relative flex justify-center text-[11px] uppercase">
                  <span className="bg-white px-2.5 text-[#94A3B8] font-medium">Or</span>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                className="w-full h-10 rounded-xl"
                onClick={handleGoogleLogin}
              >
                <svg className="w-4 h-4 shrink-0" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                </svg>
                Continue with Google
              </Button>
            </form>

            {/* Stitch Design: First-Time Customer / Site Person Set Password Card + Supplier Signup */}
            <div className="mt-5 pt-4 border-t border-[#E2E8F0] space-y-2.5 text-center">
              <button
                type="button"
                onClick={() => {
                  setSetupEmail(email);
                  setSetupPassword('');
                  setSetupConfirmPassword('');
                  setSetupError('');
                  setSetupDoneMsg('');
                  setSetupOpen(true);
                }}
                className="w-full rounded-xl border border-dashed border-[#BBF7D0] bg-[#ECFDF5]/60 hover:bg-[#ECFDF5] hover:border-[#059669] px-3.5 py-2.5 transition-colors flex items-center justify-between gap-2 text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white border border-[#BBF7D0] text-[#047857]">
                    <KeyRound className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0F172A]">Customer, Site Person or Staff — First Time?</p>
                    <p className="text-[11px] text-[#475569] truncate">Set a password using your registered email address</p>
                  </div>
                </div>
                <span className="shrink-0 text-[11px] font-semibold text-[#047857]">Set Password &rarr;</span>
              </button>

              <Link to="/onboarding" className="block">
                <Button variant="outline" className="w-full h-10 rounded-xl">
                  Create Business Account (14-Day Free Trial)
                </Button>
              </Link>
            </div>
          </Card>

          {import.meta.env.DEV && (
            <Card className="p-4 bg-white/90 rounded-2xl">
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider mb-2">
                Local Dev Quick-Fill (DEV Mode Only)
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {DEV_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword(acc.password);
                    }}
                    className="text-left px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] hover:border-[#047857] hover:bg-emerald-50/40 text-[11px]"
                  >
                    <span className="font-semibold text-[#0F172A] block truncate">{acc.roleLabel}</span>
                    <span className="text-[#64748B] block truncate">{acc.email}</span>
                  </button>
                ))}
              </div>
            </Card>
          )}

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-[#64748B]">
            <Link to="/support" className="hover:text-[#047857] hover:underline">Need Help?</Link>
            <span>&middot;</span>
            <Link to="/help-center" className="hover:text-[#047857] hover:underline">Help Centre</Link>
            <span>&middot;</span>
            <Link to="/privacy-policy" className="hover:text-[#047857] hover:underline">Privacy Policy</Link>
            <span>&middot;</span>
            <Link to="/terms-and-conditions" className="hover:text-[#047857] hover:underline">Terms</Link>
          </div>
        </div>
      </main>

      {/* First-Time Customer / Site Person Password Setup Modal */}
      <Modal
        open={setupOpen}
        onClose={() => {
          if (!setupSubmitting) setSetupOpen(false);
        }}
        title="Set Your Portal Password"
      >
        <form onSubmit={handleFirstTimePasswordSetup} className="space-y-4">
          <div className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] p-3 text-xs text-[#065F46] leading-relaxed">
            Your business/supplier has already added your email. Just enter your registered{' '}
            <strong>Staff, Customer or Site Person email</strong> and choose a password to activate your login.
          </div>

          {setupError && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-[#DC2626]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{setupError}</span>
            </div>
          )}

          {setupDoneMsg ? (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] p-3.5 text-xs text-[#065F46]">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#047857]" />
                <span>{setupDoneMsg}</span>
              </div>
              <div className="flex justify-end">
                <Button
                  type="button"
                  onClick={() => {
                    setEmail(setupEmail.trim().toLowerCase());
                    setSetupOpen(false);
                  }}
                >
                  Back to Sign In
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div>
                <Label htmlFor="setup-email">Registered Email Address</Label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                  <Input
                    id="setup-email"
                    type="email"
                    value={setupEmail}
                    onChange={(e) => {
                      setSetupEmail(e.target.value);
                      setSetupError('');
                    }}
                    placeholder="you@company.in"
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="setup-password">Create Password</Label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                  <Input
                    id="setup-password"
                    type={showSetupPwd ? 'text' : 'password'}
                    value={setupPassword}
                    onChange={(e) => {
                      setSetupPassword(e.target.value);
                      setSetupError('');
                    }}
                    placeholder="Minimum 6 characters"
                    className="pl-9 pr-9"
                    minLength={6}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowSetupPwd((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="absolute right-2.5 top-2.5 text-[#94A3B8] hover:text-[#0F172A]"
                  >
                    {showSetupPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {setupPassword && (
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="flex-1 grid grid-cols-4 gap-1">
                      {[1, 2, 3, 4].map((lvl) => (
                        <span
                          key={lvl}
                          className={`h-1 rounded-full transition-colors ${
                            lvl <= setupPwdStrength.score ? setupPwdStrength.color : 'bg-[#E2E8F0]'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[10px] font-semibold text-[#64748B]">
                      {setupPwdStrength.label}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <Label htmlFor="setup-confirm-password">Confirm Password</Label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                  <Input
                    id="setup-confirm-password"
                    type={showSetupPwd ? 'text' : 'password'}
                    value={setupConfirmPassword}
                    onChange={(e) => {
                      setSetupConfirmPassword(e.target.value);
                      setSetupError('');
                    }}
                    placeholder="Re-enter password"
                    className="pl-9"
                    minLength={6}
                    required
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#047857]" />
                <span>Only emails added by a supplier/admin can activate a Staff, Customer, or Site login here.</span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  disabled={setupSubmitting}
                  onClick={() => setSetupOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={setupSubmitting} className="min-w-[160px]">
                  {setupSubmitting ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Setting up...
                    </span>
                  ) : (
                    'Set Password & Activate'
                  )}
                </Button>
              </div>
            </>
          )}
        </form>
      </Modal>

      <Modal open={forgotOpen} onClose={() => setForgotOpen(false)} title="Reset Password">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (supabase) {
              const { error: resetErr } = await supabase.auth.resetPasswordForEmail(resetEmail, {
                redirectTo: `${window.location.origin}/login`,
              });
              if (resetErr) {
                toast.error(resetErr.message);
                return;
              }
              toast.success(`Password reset email sent to ${resetEmail}`);
            } else {
              toast.success(`Reset instructions prepared for ${resetEmail}`);
            }
            setForgotOpen(false);
          }}
          className="space-y-4"
        >
          <p className="text-xs text-[#64748B]">Enter your registered email address to receive a password reset link.</p>
          <div>
            <Label htmlFor="reset-email">Email Address</Label>
            <Input id="reset-email" type="email" required value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} placeholder="name@company.in" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setForgotOpen(false)}>Cancel</Button>
            <Button type="submit">Send Reset Link</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
