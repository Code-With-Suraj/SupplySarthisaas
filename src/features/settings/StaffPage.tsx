import React, { useState } from 'react';
import { Check, Copy, Lock, MessageCircle, Minus, ShieldCheck, UserPlus } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { PlanLimitBanner, PlanLimitModal } from '@/components/ui/PlanLimitBanner';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { TenantRole } from '@/types/database';
import { evaluatePlanLimits } from '@/utils/planLimits';
import {
  ALL_PERMISSIONS,
  ASSIGNABLE_ROLES,
  getRoleDefinition,
  ROLE_DEFINITIONS,
  ROLE_PERMISSION_MATRIX,
} from '@/utils/rbac';
import { toast } from 'sonner';

export function StaffPage() {
  const {
    session,
    tenantMembers,
    invitations,
    plans,
    subscriptions,
    customers,
    orders,
    updateStaffRole,
    inviteStaff,
    hasPermission,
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
  const members = tenantMembers.filter((m) => m.tenant_id === tenantId);
  const staffInvites = invitations.filter((i) => i.tenant_id === tenantId && !i.customer_id);
  const currentActor = members.find((m) => m.user_id === session?.user.id);
  const isActorOwner = currentActor?.role_code === 'owner' || session?.account.portal === 'platform';

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteMobile, setInviteMobile] = useState('');
  const [inviteRole, setInviteRole] = useState<TenantRole>('sales_manager');
  const [submitting, setSubmitting] = useState(false);
  const [lastToken, setLastToken] = useState<string | null>(null);
  const [showMatrix, setShowMatrix] = useState(true);

  if (!hasPermission('manage_staff')) {
    return (
      <Card className="p-8 text-center">
        <ShieldCheck className="w-8 h-8 text-[#DC2626] mx-auto mb-2" />
        <h2 className="text-base font-bold">Access Denied</h2>
        <p className="text-xs text-[#64748B] mt-1">You do not have permission to manage staff or roles.</p>
      </Card>
    );
  }

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await inviteStaff(tenantId, inviteEmail, inviteRole, inviteMobile);
    setSubmitting(false);
    if (!res.ok || !res.token) {
      toast.error(res.error ?? 'Failed to invite staff.');
      return;
    }
    setLastToken(res.token);
    toast.success(`Invitation created for ${inviteEmail}`);
  };

  const handleRoleChange = (memberId: string, fullName: string, nextRole: TenantRole) => {
    const res = updateStaffRole(tenantId, memberId, nextRole);
    if (res.ok) {
      const def = getRoleDefinition(nextRole);
      toast.success(`Updated ${fullName} to ${def.label} (${ROLE_PERMISSION_MATRIX[nextRole].length} rights)`);
    } else {
      toast.error(res.error ?? 'Failed to update role.');
    }
  };

  const loginUrl = `${window.location.origin}/login`;
  const inviteRoleDef = getRoleDefinition(inviteRole);

  // Group permissions by module for the RBAC matrix
  const groupedPermissions = ALL_PERMISSIONS.reduce<Record<string, typeof ALL_PERMISSIONS>>((acc, p) => {
    if (!acc[p.module]) acc[p.module] = [];
    acc[p.module].push(p);
    return acc;
  }, {});

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Staff Management &amp; RBAC</h1>
          <p className="text-xs text-[#64748B]">
            Each of the {ROLE_DEFINITIONS.length} roles has distinct, database-enforced permissions for sales, accounting, inventory, dispatch, and delivery staff
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            if (planLimits.staff.status === 'reached') {
              setLimitModalOpen(true);
              return;
            }
            setInviteEmail('');
            setInviteMobile('');
            setInviteRole('sales_manager');
            setLastToken(null);
            setInviteOpen(true);
          }}
        >
          <UserPlus className="w-3.5 h-3.5" /> Invite Staff
        </Button>
      </div>

      <PlanLimitBanner summary={planLimits.staff} currentPlanName={currentPlanName} />

      {/* Mobile Staff Cards */}
      <div className="md:hidden space-y-3">
        {members.length === 0 ? (
          <Card className="p-8 text-center text-xs text-[#64748B]">
            No staff members found yet. Click <strong>Invite Staff</strong> to add your team.
          </Card>
        ) : (
          members.map((m) => {
            const roleDef = getRoleDefinition(m.role_code);
            const permCount = ROLE_PERMISSION_MATRIX[m.role_code]?.length ?? 0;
            const roleLocked = m.role_code === 'owner' || (m.role_code === 'admin' && !isActorOwner);
            return (
              <MobileDataCard
                key={m.id}
                title={m.full_name}
                subtitle={m.email || 'No email on profile'}
                badge={<Badge variant="success">Active</Badge>}
                fields={[
                  { label: 'Designation', value: m.designation || '—' },
                  {
                    label: 'Rights',
                    value: <span className="text-xs font-medium text-[#15803D]">{permCount} / {ALL_PERMISSIONS.length} permissions</span>,
                  },
                  {
                    label: 'Role',
                    value: roleLocked ? (
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                        <Lock className="w-3 h-3 text-[#64748B]" />
                        {roleDef.label}
                      </div>
                    ) : (
                      <Select
                        value={m.role_code}
                        onChange={(e) => handleRoleChange(m.id, m.full_name, e.target.value as TenantRole)}
                        className="w-full h-8 text-xs"
                      >
                        {ASSIGNABLE_ROLES.map((r) => (
                          <option key={r} value={r}>{getRoleDefinition(r).label}</option>
                        ))}
                      </Select>
                    ),
                  },
                ]}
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
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Designation</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Access Scope</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {members.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#64748B]">
                    No staff members found yet. Click <strong>Invite Staff</strong> to add your team.
                  </td>
                </tr>
              ) : (
                members.map((m) => {
                  const roleDef = getRoleDefinition(m.role_code);
                  const permCount = ROLE_PERMISSION_MATRIX[m.role_code]?.length ?? 0;
                  const roleLocked = m.role_code === 'owner' || (m.role_code === 'admin' && !isActorOwner);
                  return (
                    <tr key={m.id}>
                      <td className="px-4 py-3 font-medium text-[#0F172A]">{m.full_name}</td>
                      <td className="px-4 py-3 text-[#64748B]">{m.email || '—'}</td>
                      <td className="px-4 py-3 text-[#334155]">{m.designation || '—'}</td>
                      <td className="px-4 py-3">
                        {roleLocked ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#334155]">
                            <Lock className="w-3 h-3 text-[#64748B]" />
                            {roleDef.label}
                          </span>
                        ) : (
                          <Select
                            value={m.role_code}
                            onChange={(e) => handleRoleChange(m.id, m.full_name, e.target.value as TenantRole)}
                            className="w-44"
                          >
                            {ASSIGNABLE_ROLES.map((r) => (
                              <option key={r} value={r}>{getRoleDefinition(r).label}</option>
                            ))}
                          </Select>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-semibold text-[#15803D]">
                            {permCount} / {ALL_PERMISSIONS.length} rights
                          </span>
                          <span className="text-[11px] text-[#64748B] max-w-[260px] truncate" title={roleDef.shortDesc}>
                            {roleDef.shortDesc}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3"><Badge variant="success">Active</Badge></td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Pending Staff Invitations */}
      {staffInvites.length > 0 && (
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            <h2 className="text-xs font-semibold text-[#0F172A]">Pending Staff Invitations</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Email / Mobile</th>
                  <th className="px-4 py-2.5 font-semibold">Role</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Share Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {staffInvites.map((inv) => {
                  const link = `${window.location.origin}/login?invite=${encodeURIComponent(inv.token)}`;
                  return (
                    <tr key={inv.id}>
                      <td className="px-4 py-2.5 font-medium">{inv.email || inv.mobile}</td>
                      <td className="px-4 py-2.5 text-[#64748B]">{inv.customer_name}</td>
                      <td className="px-4 py-2.5"><Badge variant="warning">{inv.status}</Badge></td>
                      <td className="px-4 py-2.5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard.writeText(link);
                            toast.success('Invite link copied!');
                          }}
                          className="text-[#15803D] hover:underline font-medium inline-flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" /> Copy
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Role Rights & Permissions Matrix */}
      <Card className="overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#15803D]" /> Role Rights &amp; Permissions Matrix
            </h2>
            <p className="text-[11px] text-[#64748B] mt-0.5">
              Synced with PostgreSQL RLS policies and RPC checks across all {ALL_PERMISSIONS.length} permissions
            </p>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={() => setShowMatrix((v) => !v)}>
            {showMatrix ? 'Hide Matrix' : 'Show Matrix'}
          </Button>
        </div>

        {showMatrix && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[780px]">
              <thead className="border-b border-[#E2E8F0] bg-white text-[#475569]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold w-56 sticky left-0 bg-white z-10 border-r border-[#F1F5F9]">
                    Permission / Module
                  </th>
                  {ROLE_DEFINITIONS.map((role) => (
                    <th key={role.code} className="px-2.5 py-2.5 font-semibold text-center whitespace-nowrap">
                      <div className="flex flex-col items-center gap-0.5">
                        <span className="text-[#0F172A]">{role.label}</span>
                        <span className="text-[10px] font-medium text-[#15803D]">
                          {ROLE_PERMISSION_MATRIX[role.code].length} rights
                        </span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {Object.entries(groupedPermissions).map(([moduleName, perms]) => (
                  <React.Fragment key={moduleName}>
                    <tr className="bg-[#F8FAFC]">
                      <td
                        colSpan={ROLE_DEFINITIONS.length + 1}
                        className="px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#64748B]"
                      >
                        {moduleName}
                      </td>
                    </tr>
                    {perms.map((perm) => (
                      <tr key={perm.key} className="hover:bg-[#F8FAFC]/60">
                        <td className="px-4 py-2 sticky left-0 bg-white border-r border-[#F1F5F9]">
                          <p className="font-medium text-[#0F172A]">{perm.label}</p>
                          <p className="text-[10px] text-[#64748B]">{perm.description}</p>
                        </td>
                        {ROLE_DEFINITIONS.map((role) => {
                          const allowed = ROLE_PERMISSION_MATRIX[role.code].includes(perm.key);
                          return (
                            <td key={role.code} className="px-2.5 py-2 text-center">
                              {allowed ? (
                                <span
                                  className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-50 text-[#15803D] border border-emerald-200"
                                  title={`${role.label} can ${perm.label.toLowerCase()}`}
                                >
                                  <Check className="w-3 h-3" />
                                </span>
                              ) : (
                                <span
                                  className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[#CBD5E1]"
                                  title={`${role.label} does not have this right`}
                                >
                                  <Minus className="w-3 h-3" />
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add Staff Modal (Direct Email Login — No Invite Token Needed) */}
      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Add Staff Member">
        {!lastToken ? (
          <form onSubmit={handleInviteSubmit} className="space-y-3">
            <p className="text-xs text-[#64748B]">
              Add your staff member&apos;s email and role. They only need to visit <strong>/login</strong>, click <strong>Set Password</strong>, and create their password.
            </p>
            <div>
              <Label>Staff Email</Label>
              <Input type="email" required value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="staff@yourbusiness.in" />
            </div>
            <div>
              <Label>Mobile Number (Optional)</Label>
              <Input value={inviteMobile} onChange={(e) => setInviteMobile(e.target.value)} placeholder="98XXXXXXXX" />
            </div>
            <div>
              <Label>Assigned Role</Label>
              <Select value={inviteRole} onChange={(e) => setInviteRole(e.target.value as TenantRole)}>
                {ASSIGNABLE_ROLES.map((r) => (
                  <option key={r} value={r}>{getRoleDefinition(r).label}</option>
                ))}
              </Select>
              <div className="mt-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-[11px] text-[#475569]">
                <span className="font-semibold text-[#0F172A]">{inviteRoleDef.label}</span>
                {' · '}
                <span className="font-semibold text-[#15803D]">{ROLE_PERMISSION_MATRIX[inviteRole].length} rights</span>
                <p className="mt-0.5 text-[#64748B]">{inviteRoleDef.shortDesc}</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
              <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={submitting}>{submitting ? 'Saving...' : 'Add Staff Access'}</Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] p-3.5 text-xs text-[#065F46] leading-relaxed">
              <p className="font-semibold">Staff access enabled for {inviteEmail}!</p>
              <p className="mt-1">
                Role assigned: <strong>{inviteRoleDef.label}</strong>. No token is needed — ask them to open{' '}
                <strong>{loginUrl}</strong>, click <strong>&ldquo;Set Password&rdquo;</strong>, enter this email, and set their password.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  void navigator.clipboard.writeText(loginUrl);
                  toast.success('Login URL copied');
                }}
              >
                <Copy className="w-3.5 h-3.5" /> Copy Login Link
              </Button>
              <a
                href={`https://wa.me/${inviteMobile ? `91${inviteMobile.replace(/\D/g, '')}` : ''}?text=${encodeURIComponent(`Your SupplySarthi account (${inviteRoleDef.label}) is ready!\n\n1. Open: ${loginUrl}\n2. Click "Set Password"\n3. Enter email: ${inviteEmail}\n4. Create your password and login.`)}`}
                target="_blank"
                rel="noreferrer"
              >
                <Button type="button" size="sm">
                  <MessageCircle className="w-3.5 h-3.5" /> Send Login Instructions
                </Button>
              </a>
            </div>
            <div className="flex justify-end pt-3 border-t border-[#E2E8F0]">
              <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>Done</Button>
            </div>
          </div>
        )}
      </Modal>

      <PlanLimitModal
        open={limitModalOpen}
        onClose={() => setLimitModalOpen(false)}
        summary={planLimits.staff}
        currentPlanName={currentPlanName}
        actionLabel="Add more staff members"
      />
    </div>
  );
}
