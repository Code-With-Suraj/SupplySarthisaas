import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, UserPlus } from 'lucide-react';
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
  const [inviteSubmitting, setInviteSubmitting] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [error, setError] = useState('');

  const { loginWithSupabasePassword, loginWithGoogle, acceptInvitation, acceptInvitationRemote } = useAppStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const invParam = searchParams.get('invite');
    if (invParam) {
      setInviteToken(invParam);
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
    toast.success(`Welcome back, ${session?.user.full_name}`);
    if (res.portal === 'platform') navigate('/platform');
    else if (res.portal === 'buyer') navigate('/buyer');
    else if (res.portal === 'onboarding') navigate('/onboarding');
    else navigate('/app');
  };

  const handleInviteAccept = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = inviteToken.trim();
    if (!token) {
      toast.error('Please enter an invitation token.');
      return;
    }

    if (supabase) {
      if (inviteMode === 'signup') {
        if (!inviteName.trim() || !inviteEmail.trim() || invitePassword.length < 6) {
          toast.error('Please enter your name, email, and a password (min 6 characters).');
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
    }

    const res = acceptInvitation(token, 'buy-abc-catering');
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success('Supplier invitation accepted! Sign in to access their catalogue.');
    setShowInvite(false);
  };

  return (
    <div className="min-h-dvh bg-[#F8FAFC] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <Link to="/" className="inline-block">
            <BrandLogo size={38} />
          </Link>
          <p className="text-xs text-[#64748B] mt-2">Smart Orders. Better Distribution. Faster Collections.</p>
        </div>

        <Card className="p-6">
          <h1 className="text-lg font-bold text-[#0F172A]">Sign in to SupplySarthi</h1>
          <p className="text-xs text-[#64748B] mt-0.5 mb-5">Access your Supplier, Buyer, or Platform workspace</p>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#DC2626]">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="email">Email Address</Label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.in"
                  className="pl-9"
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
                  className="text-[11px] text-[#15803D] hover:underline mb-1"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                <Input
                  id="password"
                  type={showPwd ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="pl-9 pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-2.5 top-2.5 text-[#94A3B8] hover:text-[#0F172A]"
                  aria-label="Toggle password visibility"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" disabled={submitting} className="w-full h-10">
              {submitting ? 'Signing in...' : 'Sign In'}
            </Button>

            <div className="relative my-3">
              <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-[#E2E8F0]" /></div>
              <div className="relative flex justify-center text-[11px] uppercase"><span className="bg-white px-2 text-[#94A3B8]">Or</span></div>
            </div>

            <Button type="button" variant="outline" className="w-full h-10" onClick={handleGoogleLogin}>
              <svg className="w-4 h-4 shrink-0" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
              </svg>
              Continue with Google
            </Button>
          </form>

          <div className="mt-5 pt-4 border-t border-[#E2E8F0] flex flex-col gap-2 text-center">
            <Link to="/onboarding">
              <Button variant="outline" className="w-full">Create Business Account (14-Day Free Trial)</Button>
            </Link>
            <button
              type="button"
              onClick={() => setShowInvite(!showInvite)}
              className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#15803D] hover:underline py-1"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Customer / Staff Invitation Access
            </button>
          </div>

          {showInvite && (
            <form onSubmit={handleInviteAccept} className="mt-3 p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5">
              <div className="grid grid-cols-2 gap-1 p-0.5 rounded-md bg-[#E2E8F0]/60 text-[11px] font-medium">
                <button
                  type="button"
                  onClick={() => setInviteMode('signup')}
                  className={`py-1 rounded ${inviteMode === 'signup' ? 'bg-white text-[#15803D] shadow-sm' : 'text-[#64748B]'}`}
                >
                  New Account
                </button>
                <button
                  type="button"
                  onClick={() => setInviteMode('existing')}
                  className={`py-1 rounded ${inviteMode === 'existing' ? 'bg-white text-[#15803D] shadow-sm' : 'text-[#64748B]'}`}
                >
                  Existing Account
                </button>
              </div>
              <div>
                <Label>Invitation Token</Label>
                <Input
                  value={inviteToken}
                  onChange={(e) => setInviteToken(e.target.value)}
                  placeholder="ss_inv_... or ss_staff_..."
                  required
                />
              </div>
              {inviteMode === 'signup' && (
                <>
                  <div>
                    <Label>Full Name</Label>
                    <Input
                      value={inviteName}
                      onChange={(e) => setInviteName(e.target.value)}
                      placeholder="Your Name"
                      required
                    />
                  </div>
                  <div>
                    <Label>Email Address</Label>
                    <Input
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="you@company.in"
                      required
                    />
                  </div>
                  <div>
                    <Label>Create Password</Label>
                    <Input
                      type="password"
                      value={invitePassword}
                      onChange={(e) => setInvitePassword(e.target.value)}
                      placeholder="Min 6 characters"
                      minLength={6}
                      required
                    />
                  </div>
                </>
              )}
              <Button type="submit" size="sm" disabled={inviteSubmitting} className="w-full">
                {inviteSubmitting
                  ? 'Creating Account...'
                  : inviteMode === 'signup'
                    ? 'Create Account & Accept Invitation'
                    : 'Accept Invitation'}
              </Button>
            </form>
          )}
        </Card>

        {import.meta.env.DEV && (
          <Card className="p-4 bg-white/80">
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
                  className="text-left px-2.5 py-1.5 rounded-md border border-[#E2E8F0] hover:border-[#15803D] hover:bg-emerald-50/40 text-[11px]"
                >
                  <span className="font-semibold text-[#0F172A] block truncate">{acc.roleLabel}</span>
                  <span className="text-[#64748B] block truncate">{acc.email}</span>
                </button>
              ))}
            </div>
          </Card>
        )}

        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-[#64748B]">
          <Link to="/support" className="hover:text-[#15803D] hover:underline">Need Help?</Link>
          <span>&middot;</span>
          <Link to="/help-center" className="hover:text-[#15803D] hover:underline">Help Centre</Link>
          <span>&middot;</span>
          <Link to="/privacy-policy" className="hover:text-[#15803D] hover:underline">Privacy Policy</Link>
          <span>&middot;</span>
          <Link to="/terms-and-conditions" className="hover:text-[#15803D] hover:underline">Terms</Link>
        </div>
      </div>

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

