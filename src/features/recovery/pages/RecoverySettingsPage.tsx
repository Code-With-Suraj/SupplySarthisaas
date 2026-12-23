import { useState } from 'react';
import { AlertTriangle, BellRing, Save, SlidersHorizontal } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Select } from '@/components/ui/primitives';
import { useRecoveryData } from '@/features/recovery/useRecoveryData';
import { useRecoveryStore } from '@/features/recovery/recoveryStore';
import { RecoveryGuard } from '@/features/recovery/components/RecoveryGuard';
import { toast } from 'sonner';

function RecoverySettingsContent() {
  const { tenantId, settings, access } = useRecoveryData();
  const {
    updateTenantSettings,
    getTenantAutomationRules,
    updateAutomationRule,
    getTenantTemplates,
    updateTemplate,
  } = useRecoveryStore();

  const rules = getTenantAutomationRules(tenantId);
  const templates = getTenantTemplates(tenantId);

  const [weights, setWeights] = useState(settings.priority_config.weights);
  const [thresholds, setThresholds] = useState(settings.priority_config.thresholds);
  const [quietStart, setQuietStart] = useState(settings.quiet_hours_start);
  const [quietEnd, setQuietEnd] = useState(settings.quiet_hours_end);
  const [dailyLimit, setDailyLimit] = useState(settings.daily_message_limit);
  const [automationEnabled, setAutomationEnabled] = useState(settings.automation_enabled);
  const [editingTplId, setEditingTplId] = useState<string>(templates[0]?.id ?? '');
  const [editingTplBody, setEditingTplBody] = useState<string>(templates[0]?.body ?? '');

  const weightSum =
    weights.overdueDays +
    weights.outstandingAmount +
    weights.brokenPromises +
    weights.creditUtilization +
    weights.followUpInactivity;

  const handleSaveGeneral = () => {
    if (weightSum !== 100) {
      toast.error(`Priority weights must total 100 (currently ${weightSum}).`);
      return;
    }
    updateTenantSettings(tenantId, {
      automation_enabled: automationEnabled,
      quiet_hours_start: quietStart,
      quiet_hours_end: quietEnd,
      daily_message_limit: Number(dailyLimit),
      priority_config: {
        ...settings.priority_config,
        weights,
        thresholds,
      },
    });
    toast.success('Recovery settings saved.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Recovery Settings &amp; Automation</h1>
          <p className="text-xs text-[#64748B]">
            Configure priority scoring, automated reminder rules (Asia/Kolkata), quiet hours &amp; message templates
          </p>
        </div>
        <Button size="sm" onClick={handleSaveGeneral}>
          <Save className="w-3.5 h-3.5" /> Save Settings
        </Button>
      </div>

      {/* Provider Status Banner */}
      <Card className="p-4 flex flex-wrap items-center justify-between gap-3 border-amber-200 bg-amber-50/50">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-bold text-[#0F172A]">WhatsApp Business API Provider Not Connected</p>
            <p className="text-[#475569] mt-0.5">
              Automated reminders run safely in mock validation mode until live provider credentials
              (<code className="text-[11px]">WHATSAPP_CLOUD_API_TOKEN</code> &amp;{' '}
              <code className="text-[11px]">WHATSAPP_CLOUD_PHONE_NUMBER_ID</code>) are configured on Supabase Edge Functions.
              Manual Click-to-WhatsApp works immediately.
            </p>
          </div>
        </div>
        <Badge variant="warning">Provider Not Connected</Badge>
      </Card>

      {/* Priority Engine Weights */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
            <SlidersHorizontal className="w-4 h-4 text-[#059669]" /> Smart Payment Priority Weights
          </h2>
          <Badge variant={weightSum === 100 ? 'success' : 'danger'}>Total: {weightSum} / 100</Badge>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          <div>
            <Label>Overdue Days</Label>
            <Input type="number" min={0} max={100} value={weights.overdueDays} onChange={(e) => setWeights({ ...weights, overdueDays: Number(e.target.value) })} />
          </div>
          <div>
            <Label>Outstanding Amt</Label>
            <Input type="number" min={0} max={100} value={weights.outstandingAmount} onChange={(e) => setWeights({ ...weights, outstandingAmount: Number(e.target.value) })} />
          </div>
          <div>
            <Label>Broken Promises</Label>
            <Input type="number" min={0} max={100} value={weights.brokenPromises} onChange={(e) => setWeights({ ...weights, brokenPromises: Number(e.target.value) })} />
          </div>
          <div>
            <Label>Credit Utilization</Label>
            <Input type="number" min={0} max={100} value={weights.creditUtilization} onChange={(e) => setWeights({ ...weights, creditUtilization: Number(e.target.value) })} />
          </div>
          <div>
            <Label>Inactivity</Label>
            <Input type="number" min={0} max={100} value={weights.followUpInactivity} onChange={(e) => setWeights({ ...weights, followUpInactivity: Number(e.target.value) })} />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 text-xs pt-2 border-t border-[#E2E8F0]">
          <div>
            <Label>Critical Threshold (≥)</Label>
            <Input type="number" value={thresholds.critical} onChange={(e) => setThresholds({ ...thresholds, critical: Number(e.target.value) })} />
          </div>
          <div>
            <Label>High Threshold (≥)</Label>
            <Input type="number" value={thresholds.high} onChange={(e) => setThresholds({ ...thresholds, high: Number(e.target.value) })} />
          </div>
          <div>
            <Label>Medium Threshold (≥)</Label>
            <Input type="number" value={thresholds.medium} onChange={(e) => setThresholds({ ...thresholds, medium: Number(e.target.value) })} />
          </div>
        </div>
      </Card>

      {/* Automation Controls & Rules */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
              <BellRing className="w-4 h-4 text-[#059669]" /> Automated Payment Reminder Rules
            </h2>
            <p className="text-[11px] text-[#64748B]">Timezone: Asia/Kolkata · Inactive until explicitly enabled</p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              disabled={!access.automatedPaymentReminders.allowed}
              checked={automationEnabled}
              onChange={(e) => setAutomationEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#059669]"
            />
            Enable Automation
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <Label>Quiet Hours Start</Label>
            <Input type="time" value={quietStart} onChange={(e) => setQuietStart(e.target.value)} />
          </div>
          <div>
            <Label>Quiet Hours End</Label>
            <Input type="time" value={quietEnd} onChange={(e) => setQuietEnd(e.target.value)} />
          </div>
          <div>
            <Label>Daily Tenant Message Limit</Label>
            <Input type="number" min={1} value={dailyLimit} onChange={(e) => setDailyLimit(Number(e.target.value))} />
          </div>
        </div>

        <div className="overflow-x-auto border border-[#E2E8F0] rounded-lg">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-3 py-2 font-semibold">Enabled</th>
                <th className="px-3 py-2 font-semibold">Trigger</th>
                <th className="px-3 py-2 font-semibold">Channel</th>
                <th className="px-3 py-2 font-semibold">Time (IST)</th>
                <th className="px-3 py-2 font-semibold">Min Amount (₹)</th>
                <th className="px-3 py-2 font-semibold">Max Reminders</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {rules.map((rule) => (
                <tr key={rule.id}>
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      disabled={!access.automatedPaymentReminders.allowed}
                      checked={rule.enabled}
                      onChange={(e) => updateAutomationRule(tenantId, rule.id, { enabled: e.target.checked })}
                      className="h-4 w-4 accent-[#059669]"
                    />
                  </td>
                  <td className="px-3 py-2 font-medium text-[#0F172A]">{rule.label}</td>
                  <td className="px-3 py-2 uppercase text-[10px]">{rule.channel.replace('_', ' ')}</td>
                  <td className="px-3 py-2 tabular-nums">{rule.send_time}</td>
                  <td className="px-3 py-2 tabular-nums">₹{rule.min_overdue_amount}</td>
                  <td className="px-3 py-2 tabular-nums">{rule.max_reminders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Template Editor */}
      <Card className="p-5 space-y-3 text-xs">
        <h2 className="text-sm font-bold text-[#0F172A]">Reminder Message Templates</h2>
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[220px]">
            <Label>Select Template</Label>
            <Select
              value={editingTplId}
              onChange={(e) => {
                setEditingTplId(e.target.value);
                const tpl = templates.find((t) => t.id === e.target.value);
                setEditingTplBody(tpl?.body ?? '');
              }}
            >
              {templates.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </Select>
          </div>
          <Button
            size="sm"
            onClick={() => {
              updateTemplate(tenantId, editingTplId, editingTplBody);
              toast.success('Template saved');
            }}
          >
            Save Template
          </Button>
        </div>
        <textarea
          rows={6}
          value={editingTplBody}
          onChange={(e) => setEditingTplBody(e.target.value)}
          className="w-full rounded-lg border border-[#E2E8F0] p-2.5 text-xs focus:outline-none focus:border-[#059669]"
        />
        <p className="text-[11px] text-[#64748B]">
          Variables: <code>{'{{customer_name}}'}</code>, <code>{'{{outstanding_amount}}'}</code>,{' '}
          <code>{'{{overdue_amount}}'}</code>, <code>{'{{overdue_days}}'}</code>, <code>{'{{due_date}}'}</code>,{' '}
          <code>{'{{promised_amount}}'}</code>, <code>{'{{promised_date}}'}</code>,{' '}
          <code>{'{{statement_link}}'}</code>, <code>{'{{supplier_name}}'}</code>
        </p>
      </Card>
    </div>
  );
}

export function RecoverySettingsPage() {
  return (
    <RecoveryGuard requiredPermission="manage_recovery_settings">
      <RecoverySettingsContent />
    </RecoveryGuard>
  );
}
