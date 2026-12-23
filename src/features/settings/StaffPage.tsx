import React, { useState } from 'react';
import { Copy, MessageCircle, ShieldCheck, UserPlus } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { TenantRole } from '@/types/database';
import { toast } from 'sonner';

const ROLES: TenantRole[] = ['owner', 'admin', 'sales_manager', 'accountant', 'order_operator', 'delivery_staff', 'read_only'];
const INVITABLE_ROLES: TenantRole[] = ['admin', 'sales_manager', 'accountant', 'order_operator', 'delivery_staff', 'read_only'];

export function StaffPage() {
  const { session, tenantMembers, invitations, updateStaffRole, inviteStaff, hasPermission } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const members = tenantMembers.filter((m) => m.tenant_id === tenantId);
  const staffInvites = invitations.filter((i) => i.tenant_id === tenantId && !i.customer_id);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteMobile, setInviteMobile] = useState('');
  const [inviteRole, setInviteRole] = useState<TenantRole>('sales_manager');
  const [submitting, setSubmitting] = useState(false);
  const [lastToken, setLastToken] = useState<string | null>(null);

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

  const inviteLink = lastToken ? `${window.location.origin}/login?invite=${encodeURIComponent(lastToken)}` : '';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Staff Management & RBAC</h1>
          <p className="text-xs text-[#64748B]">Assign role-based permissions for sales, accounting, and delivery staff</p>
        </div>
        <Button
          size="sm"
          onClick={() => {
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

      {/* Mobile Staff Cards */}
      <div className="md:hidden space-y-3">
        {members.length === 0 ? (
          <Card className="p-8 text-center text-xs text-[#64748B]">
            No staff members found yet. Click <strong>Invite Staff</strong> to add your team.
          </Card>
        ) : (
          members.map((m) => (
            <MobileDataCard
              key={m.id}
              title={m.full_name}
              subtitle={m.email}
              badge={<Badge variant="success">Active</Badge>}
              fields={[
                { label: 'Designation', value: m.designation || '—' },
                {
                  label: 'Role',
                  value: (
                    <Select
                      value={m.role_code}
                      disabled={m.role_code === 'owner'}
                      onChange={(e) => {
                        const res = updateStaffRole(tenantId, m.id, e.target.value as TenantRole);
                        if (res.ok) toast.success(`Updated role for ${m.full_name}`);
                        else toast.error(res.error);
                      }}
                      className="w-full h-8 text-xs"
                    >
                      {ROLES.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                    </Select>
                  ),
                },
              ]}
            />
          ))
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
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {members.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#64748B]">
                    No staff members found yet. Click <strong>Invite Staff</strong> to add your team.
                  </td>
                </tr>
              ) : (
                members.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-3 font-medium">{m.full_name}</td>
                    <td className="px-4 py-3 text-[#64748B]">{m.email}</td>
                    <td className="px-4 py-3">{m.designation}</td>
                    <td className="px-4 py-3">
                      <Select
                        value={m.role_code}
                        disabled={m.role_code === 'owner'}
                        onChange={(e) => {
                          const res = updateStaffRole(tenantId, m.id, e.target.value as TenantRole);
                          if (res.ok) toast.success(`Updated role for ${m.full_name}`);
                          else toast.error(res.error);
                        }}
                        className="w-40"
                      >
                        {ROLES.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                      </Select>
                    </td>
                    <td className="px-4 py-3"><Badge variant="success">Active</Badge></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {staffInvites.length > 0 && (
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            <h2 className="text-xs font-semibold text-[#0F172A]">Pending Staff Invitations</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Email</th>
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

      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite Staff Member">
        {!lastToken ? (
          <form onSubmit={handleInviteSubmit} className="space-y-3">
            <p className="text-xs text-[#64748B]">
              Create a secure single-use invitation (valid 7 days) saved in PostgreSQL.
            </p>
            <div>
              <Label>Staff Email</Label>
              <Input type="email" required value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="accountant@yourbusiness.in" />
            </div>
            <div>
              <Label>Mobile Number (Optional)</Label>
              <Input value={inviteMobile} onChange={(e) => setInviteMobile(e.target.value)} placeholder="98XXXXXXXX" />
            </div>
            <div>
              <Label>Assigned Role</Label>
              <Select value={inviteRole} onChange={(e) => setInviteRole(e.target.value as TenantRole)}>
                {INVITABLE_ROLES.map((r) => (
                  <option key={r} value={r}>{r.replace('_', ' ')}</option>
                ))}
              </Select>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
              <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={submitting}>{submitting ? 'Creating Invite...' : 'Generate Invite Link'}</Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-[#15803D] font-medium">Invitation created and saved! Share this link with your staff member:</p>
            <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] font-mono break-all">
              {inviteLink}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  void navigator.clipboard.writeText(inviteLink);
                  toast.success('Copied to clipboard');
                }}
              >
                <Copy className="w-3.5 h-3.5" /> Copy Link
              </Button>
              <a
                href={`https://wa.me/${inviteMobile ? `91${inviteMobile.replace(/\D/g, '')}` : ''}?text=${encodeURIComponent(`You're invited to join our team on SupplySarthi as ${inviteRole.replace('_', ' ')}: ${inviteLink}`)}`}
                target="_blank"
                rel="noreferrer"
              >
                <Button type="button" size="sm">
                  <MessageCircle className="w-3.5 h-3.5" /> Share on WhatsApp
                </Button>
              </a>
            </div>
            <div className="flex justify-end pt-3 border-t border-[#E2E8F0]">
              <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>Done</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
