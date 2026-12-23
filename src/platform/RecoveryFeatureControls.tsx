import { useState } from 'react';
import { CheckCircle2, History, ShieldAlert, ShieldOff, XCircle } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Select } from '@/components/ui/primitives';
import { Plan, PlanFeatureKey, Subscription, Tenant } from '@/types/database';
import { FeatureOverrideMode } from '@/types/recovery';
import { useRecoveryStore } from '@/features/recovery/recoveryStore';
import { evaluateEffectiveFeatureAccess } from '@/utils/recoveryAccess';
import { formatDateTimeIN } from '@/utils/formatters';
import { toast } from 'sonner';

const RECOVERY_FEATURE_KEYS: Array<{ key: PlanFeatureKey; label: string; desc: string }> = [
  {
    key: 'smart_payment_recovery',
    label: 'Smart Payment Recovery',
    desc: 'Parent module: dashboard, follow-ups, commitments, calendar & priority scoring',
  },
  {
    key: 'automated_payment_reminders',
    label: 'Automated Payment Reminders',
    desc: 'Scheduled WhatsApp, Email & internal reminders (requires parent module)',
  },
  {
    key: 'recovery_report_exports',
    label: 'Recovery Report Exports',
    desc: 'PDF, Excel & print exports for all 12 recovery reports (requires parent module)',
  },
];

export function TenantFeatureOverridesPanel({
  tenant,
  subscription,
  plan,
  actorName,
}: {
  tenant: Tenant;
  subscription?: Subscription;
  plan?: Plan;
  actorName: string;
}) {
  const {
    tenantOverrides,
    globalDisabledFeatures,
    featureAudits,
    setTenantFeatureOverride,
    removeTenantFeatureOverride,
  } = useRecoveryStore();

  const [editingKey, setEditingKey] = useState<PlanFeatureKey>('smart_payment_recovery');
  const existing = tenantOverrides.find(
    (o) => o.tenant_id === tenant.id && o.feature_key === editingKey
  );

  const [mode, setMode] = useState<FeatureOverrideMode>(existing?.mode ?? 'inherit');
  const [isTemporary, setIsTemporary] = useState<boolean>(existing?.is_temporary ?? false);
  const [startsAt, setStartsAt] = useState<string>(existing?.starts_at?.slice(0, 10) ?? '');
  const [expiresAt, setExpiresAt] = useState<string>(existing?.expires_at?.slice(0, 10) ?? '');
  const [reason, setReason] = useState<string>(existing?.reason ?? '');
  const [internalRemarks, setInternalRemarks] = useState<string>(existing?.internal_remarks ?? '');

  const loadKey = (key: PlanFeatureKey) => {
    setEditingKey(key);
    const ov = tenantOverrides.find((o) => o.tenant_id === tenant.id && o.feature_key === key);
    setMode(ov?.mode ?? 'inherit');
    setIsTemporary(ov?.is_temporary ?? false);
    setStartsAt(ov?.starts_at?.slice(0, 10) ?? '');
    setExpiresAt(ov?.expires_at?.slice(0, 10) ?? '');
    setReason(ov?.reason ?? '');
    setInternalRemarks(ov?.internal_remarks ?? '');
  };

  const handleSave = () => {
    if (mode === 'inherit') {
      removeTenantFeatureOverride(tenant.id, editingKey, actorName);
      toast.success('Override removed — inheriting from plan default.');
      return;
    }
    if (!reason.trim()) {
      toast.error('Please enter an override reason for the audit trail.');
      return;
    }
    if (isTemporary && expiresAt && startsAt && expiresAt < startsAt) {
      toast.error('Expiry date cannot be before start date.');
      return;
    }
    setTenantFeatureOverride({
      tenantId: tenant.id,
      featureKey: editingKey,
      mode,
      isTemporary,
      startsAt: isTemporary && startsAt ? `${startsAt}T00:00:00Z` : null,
      expiresAt: isTemporary && expiresAt ? `${expiresAt}T23:59:59Z` : null,
      reason: reason.trim(),
      internalRemarks: internalRemarks.trim() || undefined,
      actorName,
    });
    toast.success(`Override saved for ${tenant.name}`);
  };

  const tenantAudits = featureAudits.filter(
    (a) => a.scope === 'tenant_override' && a.target_id === tenant.id
  );

  return (
    <div className="space-y-4 text-xs border-t border-[#E2E8F0] pt-4">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="font-bold text-[#0F172A] text-sm">Feature Access &amp; Individual Overrides</h4>
          <p className="text-[11px] text-[#64748B]">
            Force-enable or disable Smart Recovery features for {tenant.name} (auto-reverts after expiry).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2">
        {RECOVERY_FEATURE_KEYS.map((item) => {
          const ev = evaluateEffectiveFeatureAccess({
            featureKey: item.key,
            tenant,
            subscription,
            plan,
            overrides: tenantOverrides,
            globalDisabledKeys: globalDisabledFeatures,
          });
          const ov = tenantOverrides.find(
            (o) => o.tenant_id === tenant.id && o.feature_key === item.key
          );
          const selected = editingKey === item.key;

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => loadKey(item.key)}
              className={`text-left p-2.5 rounded-lg border transition-colors ${
                selected ? 'border-[#059669] bg-emerald-50/40' : 'border-[#E2E8F0] hover:bg-[#F8FAFC]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#0F172A]">{item.label}</span>
                <div className="flex items-center gap-1.5">
                  {ov && (
                    <Badge variant="info" className="text-[10px]">
                      {ov.mode === 'force_enable' ? 'Force ON' : ov.mode === 'force_disable' ? 'Force OFF' : 'Inherit'}
                    </Badge>
                  )}
                  <Badge variant={ev.allowed ? 'success' : 'danger'} className="text-[10px] inline-flex items-center gap-1">
                    {ev.allowed ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                    {ev.allowed ? 'Enabled' : 'Disabled'}
                  </Badge>
                </div>
              </div>
              <p className="text-[10px] text-[#64748B] mt-0.5">{ev.reason}</p>
            </button>
          );
        })}
      </div>

      <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>Override Mode ({editingKey.replace(/_/g, ' ')})</Label>
            <Select value={mode} onChange={(e) => setMode(e.target.value as FeatureOverrideMode)}>
              <option value="inherit">Inherit from Plan</option>
              <option value="force_enable">Force Enable</option>
              <option value="force_disable">Force Disable</option>
            </Select>
          </div>
          <div className="flex items-end pb-1.5">
            <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-[#334155]">
              <input
                type="checkbox"
                checked={isTemporary}
                disabled={mode === 'inherit'}
                onChange={(e) => setIsTemporary(e.target.checked)}
                className="h-4 w-4 rounded accent-[#059669]"
              />
              Temporary Override (with expiry)
            </label>
          </div>
        </div>

        {mode !== 'inherit' && isTemporary && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Start Date</Label>
              <Input type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
            </div>
            <div>
              <Label>Expiry Date</Label>
              <Input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
            </div>
          </div>
        )}

        {mode !== 'inherit' && (
          <>
            <div>
              <Label>Override Reason *</Label>
              <Input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g., Enterprise pilot approved for 30 days"
              />
            </div>
            <div>
              <Label>Internal Remarks (Optional)</Label>
              <Input
                value={internalRemarks}
                onChange={(e) => setInternalRemarks(e.target.value)}
                placeholder="Ticket ID or internal approval reference"
              />
            </div>
          </>
        )}

        <div className="flex justify-end gap-2">
          {existing && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                removeTenantFeatureOverride(tenant.id, editingKey, actorName);
                setMode('inherit');
                toast.info('Override cleared');
              }}
            >
              Restore Plan Default
            </Button>
          )}
          <Button size="sm" onClick={handleSave}>
            Save Override
          </Button>
        </div>
      </div>

      {tenantAudits.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold text-[#64748B] flex items-center gap-1">
            <History className="w-3.5 h-3.5" /> Override Audit History
          </p>
          <div className="max-h-32 overflow-y-auto divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-lg bg-white">
            {tenantAudits.slice(0, 6).map((a) => (
              <div key={a.id} className="px-3 py-1.5 text-[11px] flex items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[#0F172A]">{a.feature_key}</span>:{' '}
                  <span className="text-[#64748B]">{a.previous_value}</span> →{' '}
                  <span className="font-semibold text-[#059669]">{a.new_value}</span>
                  {a.reason && <span className="text-[#64748B]"> ({a.reason})</span>}
                </div>
                <span className="text-[10px] text-[#94A3B8] shrink-0">
                  {a.actor_name} · {formatDateTimeIN(a.created_at)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function PlatformGlobalRecoveryControls({ actorName }: { actorName: string }) {
  const { globalDisabledFeatures, toggleGlobalFeatureDisable, featureAudits } = useRecoveryStore();

  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-[#D97706]" /> Global Emergency Feature Switches
          </h2>
          <p className="text-xs text-[#64748B]">
            Platform-wide kill switch overrides all plans and individual tenant overrides immediately.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {RECOVERY_FEATURE_KEYS.map((item) => {
          const disabled = globalDisabledFeatures.includes(item.key);
          return (
            <div
              key={item.key}
              className={`p-3 rounded-lg border flex items-center justify-between gap-3 ${
                disabled ? 'border-red-300 bg-red-50/50' : 'border-[#E2E8F0] bg-[#F8FAFC]'
              }`}
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0F172A] truncate">{item.label}</p>
                <p className="text-[10px] text-[#64748B]">
                  {disabled ? 'Globally DISABLED' : 'Active per plan'}
                </p>
              </div>
              <Button
                size="sm"
                variant={disabled ? 'outline' : 'danger'}
                onClick={() => {
                  toggleGlobalFeatureDisable(
                    item.key,
                    !disabled,
                    actorName,
                    disabled ? 'Re-enabled globally' : 'Global emergency disable'
                  );
                  toast.success(`${item.label} ${disabled ? 're-enabled' : 'globally disabled'}`);
                }}
              >
                <ShieldOff className="w-3.5 h-3.5" />
                {disabled ? 'Enable' : 'Disable'}
              </Button>
            </div>
          );
        })}
      </div>

      {featureAudits.length > 0 && (
        <div className="space-y-1.5 pt-2 border-t border-[#E2E8F0]">
          <p className="text-[11px] font-semibold text-[#64748B] flex items-center gap-1">
            <History className="w-3.5 h-3.5" /> Recent Feature Configuration Audit Trail
          </p>
          <div className="max-h-40 overflow-y-auto divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-lg">
            {featureAudits.slice(0, 10).map((a) => (
              <div key={a.id} className="px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Badge variant="neutral" className="mr-1.5 text-[10px]">{a.scope}</Badge>
                  <span className="font-semibold text-[#0F172A]">{a.target_id}</span> ·{' '}
                  <span className="font-mono text-[#059669]">{a.feature_key}</span>{' '}
                  <span className="text-[#64748B]">({a.previous_value} → {a.new_value})</span>
                  {a.reason && <span className="text-[#64748B]"> — {a.reason}</span>}
                </div>
                <span className="text-[10px] text-[#94A3B8]">
                  {a.actor_name} · {formatDateTimeIN(a.created_at)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
