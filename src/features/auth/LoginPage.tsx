import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPaste,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button, Card, Input, Label, Modal } from '@/components/ui/primitives';
import { useAppStore } from '@/services/engine';
import { supabase } from '@/lib/supabase';
import { DEV_ACCOUNTS } from '@/services/seedData';
import { toast } from 'sonner';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [inviteToken, setInviteToken] = useState('');
  const [inviteMode, setInviteMode] = useState<'signup' | 'existing'>('signup');
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [invitePassword, setInvitePassword] = useState('');
  const [showInvitePwd, setShowInvitePwd] = useState(false);
  const [inviteError, setInviteError] = useState('');
  const [inviteFromUrl, setInviteFromUrl] = useState(false);
  const [inviteSubmitting, setInviteSubmitting] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [error, setError] = useState('');

  const { loginWithSupabasePassword, loginWithGoogle, acceptInvitation, acceptInvitationRemote } = useAppStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [submitting, setSubmitting] = useState(false);

  const normalizedToken = inviteToken.trim();
  const detectedInviteType: 'customer' | 'staff' | 'unknown' | null = !normalizedToken
    ? null
    : normalizedToken.startsWith('ss_inv_')
      ? 'customer'
      : normalizedToken.startsWith('ss_staff_')
        ? 'staff'
        : 'unknown';

  const invitePwdStrength = (() => {
    if (!invitePassword) return { score: 0, label: '', color: 'bg-[#E2E8F0]' };
    let score = 0;
    if (invitePassword.length >= 6) score += 1;
    if (invitePassword.length >= 10) score += 1;
    if (/[A-Z]/.test(invitePassword) && /[0-9]/.test(invitePassword)) score += 1;
    if (/[^A-Za-z0-9]/.test(invitePassword)) score += 1;
    if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-red-500' };
    if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-500' };
    if (score === 3) return { score: 3, label: 'Good', color: 'bg-emerald-500' };
    return { score: 4, label: 'Strong', color: 'bg-[#15803D]' };
  })();

  const handlePasteToken = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text?.trim()) {
        setInviteToken(text.trim());
        setInviteError('');
        toast.success('Invitation token pasted.');
      }
    } catch {
      toast.error('Clipboard access blocked. Please paste manually with Ctrl+V.');
    }
  };

  useEffect(() => {
    const invParam = searchParams.get('invite');
    if (invParam) {
      setInviteToken(invParam);
      setInviteFromUrl(true);
      setShowInvite(true);
    }
  }, [searchParams]);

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

  const handleInviteAccept = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteError('');
    const token = inviteToken.trim();
    if (!token) {
      setInviteError('Please enter your invitation token.');
      return;
    }

    if (supabase) {
      if (inviteMode === 'signup') {
        if (!inviteName.trim() || !inviteEmail.trim() || invitePassword.length < 6) {
          setInviteError('Please enter your full name, valid email address, and a password of at least 6 characters.');
          return;
        }
        setInviteSubmitting(true);
        try {
          const normalizedEmail = inviteEmail.trim().toLowerCase();
          try {
            localStorage.setItem('ss_pending_invite', token);
          } catch {
            // ignore storage errors; user_metadata also stores pending_invite
          }
          const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
            email: normalizedEmail,
            password: invitePassword,
            options: {
              emailRedirectTo: `${window.location.origin}/auth/callback`,
              data: {
                full_name: inviteName.trim(),
                pending_invite: token,
              },
            },
          });
          if (signUpErr) {
            setInviteError(signUpErr.message);
            toast.error(signUpErr.message);
            return;
          }
          if (!signUpData.session) {
            toast.info(
              'Account created! Please confirm your email from your inbox — your invitation will activate automatically when you click the link or sign in.',
            );
            setShowInvite(false);
            return;
          }
          const res = await acceptInvitationRemote(token);
          if (!res.ok) {
            setInviteError(res.error ?? 'Invalid or expired invitation token.');
            toast.error(res.error ?? 'Invalid invitation token.');
            return;
          }
          try {
            localStorage.removeItem('ss_pending_invite');
          } catch {
            // ignore
          }
          await supabase.auth.updateUser({ data: { pending_invite: null } });
          toast.success(
            res.type === 'staff'
              ? 'Account created & staff invitation accepted!'
              : 'Account created & connected to supplier!',
          );
          navigate(res.type === 'staff' ? '/app' : '/buyer');
          return;
        } finally {
          setInviteSubmitting(false);
        }
      }

      setInviteSubmitting(true);
      try {
        const { data: { session: sbSession } } = await supabase.auth.getSession();
        if (!sbSession) {
          try {
            localStorage.setItem('ss_pending_invite', token);
          } catch {
            // ignore storage errors
          }
          toast.info('Invitation saved! Please sign in below — your invite will be activated automatically.');
          setShowInvite(false);
          return;
        }
        const res = await acceptInvitationRemote(token);
        if (!res.ok) {
          setInviteError(res.error ?? 'Invalid or expired invitation token.');
          toast.error(res.error ?? 'Invalid invitation token.');
          return;
        }
        toast.success(
          res.type === 'staff'
            ? 'Staff invitation accepted! Opening supplier workspace...'
            : 'Supplier invitation accepted! Opening buyer portal...',
        );
        navigate(res.type === 'staff' ? '/app' : '/buyer');
        return;
      } finally {
        setInviteSubmitting(false);
      }
    }

    const res = acceptInvitation(token, 'buy-abc-catering');
    if (!res.ok) {
      setInviteError(res.error ?? 'Invalid invitation token.');
      toast.error(res.error);
      return;
    }
    toast.success('Supplier invitation accepted! Sign in to access their catalogue.');
    setShowInvite(false);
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
                <span className="font-medium text-white">Self-Service Customer Ordering Portal Active</span>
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
                Sign in to your Supplier, Buyer, or Platform workspace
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

            <div className="mt-5 pt-4 border-t border-[#E2E8F0] space-y-2.5 text-center">
              <Link to="/onboarding" className="block">
                <Button variant="outline" className="w-full h-10 rounded-xl">
                  Create Business Account (14-Day Free Trial)
                </Button>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setInviteError('');
                  setShowInvite(true);
                }}
                className="w-full rounded-xl border border-dashed border-[#BBF7D0] bg-[#ECFDF5]/60 hover:bg-[#ECFDF5] hover:border-[#059669] px-3.5 py-2.5 transition-colors flex items-center justify-between gap-2 text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white border border-[#BBF7D0] text-[#047857]">
                    <UserPlus className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0F172A]">Have an Invitation Token?</p>
                    <p className="text-[11px] text-[#475569] truncate">Join as a Customer or Staff Member</p>
                  </div>
                </div>
                <span className="shrink-0 text-[11px] font-semibold text-[#047857]">Accept &rarr;</span>
              </button>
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

      {/* Modern Customer / Staff Invitation Modal */}
      <Modal
        open={showInvite}
        onClose={() => {
          if (!inviteSubmitting) setShowInvite(false);
        }}
        title="Accept Customer / Staff Invitation"
      >
        <form onSubmit={handleInviteAccept} className="space-y-4">
          {inviteFromUrl && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] p-3 text-xs text-[#065F46]">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#047857]" />
              <div>
                <p className="font-semibold">Invitation link detected</p>
                <p className="text-[#047857]/90 mt-0.5">
                  Complete the details below to activate your access securely.
                </p>
              </div>
            </div>
          )}

          {/* Segmented Mode Switcher */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#F1F5F9] p-1 border border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => {
                setInviteMode('signup');
                setInviteError('');
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
                inviteMode === 'signup'
                  ? 'bg-white text-[#047857] shadow-sm'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              New Account
            </button>
            <button
              type="button"
              onClick={() => {
                setInviteMode('existing');
                setInviteError('');
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
                inviteMode === 'existing'
                  ? 'bg-white text-[#047857] shadow-sm'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              Existing Account
            </button>
          </div>

          {inviteError && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-[#DC2626]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{inviteError}</span>
            </div>
          )}

          {/* Token Field with Paste & Auto-Detection */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="invite-token" className="mb-0">Invitation Token</Label>
              {detectedInviteType === 'customer' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] border border-[#BBF7D0] px-2 py-0.5 text-[10px] font-bold text-[#047857]">
                  <CheckCircle2 className="h-3 w-3" /> Customer Invite
                </span>
              )}
              {detectedInviteType === 'staff' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                  <ShieldCheck className="h-3 w-3" /> Staff Invite
                </span>
              )}
              {detectedInviteType === 'unknown' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                  Starts with ss_inv_ or ss_staff_
                </span>
              )}
            </div>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
              <Input
                id="invite-token"
                value={inviteToken}
                onChange={(e) => {
                  setInviteToken(e.target.value);
                  setInviteError('');
                }}
                placeholder="ss_inv_... or ss_staff_..."
                className="pl-9 pr-20 font-mono text-xs"
                required
              />
              <button
                type="button"
                onClick={handlePasteToken}
                className="absolute right-1.5 top-1.5 inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white px-2 py-1 text-[11px] font-semibold text-[#334155] transition-colors"
              >
                <ClipboardPaste className="h-3 w-3" />
                Paste
              </button>
            </div>
          </div>

          {inviteMode === 'signup' ? (
            <div className="space-y-3">
              <div>
                <Label htmlFor="invite-name">Full Name</Label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                  <Input
                    id="invite-name"
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    placeholder="e.g. Amit Kumar"
                    className="pl-9"
                    required
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="invite-email">Email Address</Label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                  <Input
                    id="invite-email"
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="you@company.in"
                    className="pl-9"
                    required
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="invite-password">Create Password</Label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                  <Input
                    id="invite-password"
                    type={showInvitePwd ? 'text' : 'password'}
                    value={invitePassword}
                    onChange={(e) => setInvitePassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="pl-9 pr-9"
                    minLength={6}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowInvitePwd((v) => !v)}
                    aria-label="Toggle invitation password visibility"
                    className="absolute right-2.5 top-2.5 text-[#94A3B8] hover:text-[#0F172A]"
                  >
                    {showInvitePwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {invitePassword && (
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="flex-1 grid grid-cols-4 gap-1">
                      {[1, 2, 3, 4].map((lvl) => (
                        <span
                          key={lvl}
                          className={`h-1 rounded-full transition-colors ${
                            lvl <= invitePwdStrength.score ? invitePwdStrength.color : 'bg-[#E2E8F0]'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[10px] font-semibold text-[#64748B]">
                      {invitePwdStrength.label}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs text-[#475569] leading-relaxed">
              <p className="font-semibold text-[#0F172A] mb-1">Already have a SupplySarthi account?</p>
              <p>
                Click <strong>Continue &amp; Link Invitation</strong>. If you aren&apos;t signed in yet, we&apos;ll securely save your token and automatically link it the moment you sign in.
              </p>
            </div>
          )}

          <div className="flex items-center gap-2 text-[11px] text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#047857]" />
            <span>
              {inviteMode === 'signup'
                ? 'Your account connects automatically once email is verified.'
                : 'Your existing workspaces and history remain completely untouched.'}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              disabled={inviteSubmitting}
              onClick={() => setShowInvite(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={inviteSubmitting} className="min-w-[190px]">
              {inviteSubmitting ? (
                <span className="inline-flex items-center gap-1.5">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {inviteMode === 'signup' ? 'Creating Account...' : 'Verifying...'}
                </span>
              ) : inviteMode === 'signup' ? (
                'Create Account & Join'
              ) : (
                'Continue & Link Invitation'
              )}
            </Button>
          </div>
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

