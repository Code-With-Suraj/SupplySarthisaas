import React, { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, MessageCircle } from 'lucide-react';
import { Badge, Button, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { Invoice, SupplierCustomer, Tenant, TenantMember } from '@/types/database';
import {
  ContactMethod,
  CustomerRecoveryProfile,
  CustomerResponseType,
  ReminderChannel,
  ReminderLanguage,
  ReminderTemplateKey,
} from '@/types/recovery';
import { useRecoveryStore } from '@/features/recovery/recoveryStore';
import {
  buildWhatsAppClickUrl,
  renderReminderTemplate,
} from '@/features/recovery/reminderTemplates';
import { getTodayIST } from '@/features/recovery/recoveryEngine';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { toast } from 'sonner';

const CONTACT_METHODS: Array<{ value: ContactMethod; label: string }> = [
  { value: 'phone', label: 'Phone Call' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'email', label: 'Email' },
  { value: 'personal_visit', label: 'Personal Visit' },
  { value: 'other', label: 'Other' },
];

const CUSTOMER_RESPONSES: Array<{ value: CustomerResponseType; label: string }> = [
  { value: 'will_pay_today', label: 'Will Pay Today' },
  { value: 'will_pay_tomorrow', label: 'Will Pay Tomorrow' },
  { value: 'will_pay_later', label: 'Will Pay Later' },
  { value: 'partial_payment_expected', label: 'Partial Payment Expected' },
  { value: 'payment_already_made', label: 'Payment Already Made' },
  { value: 'invoice_not_received', label: 'Invoice Not Received' },
  { value: 'invoice_disputed', label: 'Invoice Disputed' },
  { value: 'statement_required', label: 'Statement Required' },
  { value: 'unable_to_contact', label: 'Unable to Contact' },
  { value: 'requested_additional_time', label: 'Requested Additional Time' },
  { value: 'other', label: 'Other' },
];

export function FollowUpModal({
  open,
  onClose,
  tenantId,
  customer,
  outstandingAmount,
  invoices,
  staff,
  actorName,
}: {
  open: boolean;
  onClose: () => void;
  tenantId: string;
  customer: SupplierCustomer | null;
  outstandingAmount: number;
  invoices: Invoice[];
  staff: TenantMember[];
  actorName: string;
}) {
  const addFollowUp = useRecoveryStore((s) => s.addFollowUp);
  const addCommitment = useRecoveryStore((s) => s.addCommitment);
  const today = getTodayIST();

  const [date, setDate] = useState(today);
  const [time, setTime] = useState('10:30');
  const [method, setMethod] = useState<ContactMethod>('phone');
  const [contactPerson, setContactPerson] = useState(customer?.contact_person ?? '');
  const [response, setResponse] = useState<CustomerResponseType>('will_pay_later');
  const [remarks, setRemarks] = useState('');
  const [expectedAmount, setExpectedAmount] = useState('');
  const [expectedDate, setExpectedDate] = useState('');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [assignedStaffId, setAssignedStaffId] = useState(staff[0]?.user_id ?? '');
  const [selectedInvIds, setSelectedInvIds] = useState<string[]>([]);
  const [attachmentName, setAttachmentName] = useState('');
  const [createPromise, setCreatePromise] = useState(false);

  const custInvoices = useMemo(
    () =>
      customer
        ? invoices.filter((i) => i.customer_id === customer.id && i.status !== 'reversed' && i.outstanding_amount > 0)
        : [],
    [invoices, customer]
  );

  if (!customer) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const assigned = staff.find((s) => s.user_id === assignedStaffId);
    addFollowUp({
      tenant_id: tenantId,
      customer_id: customer.id,
      followup_date: date,
      followup_time: time,
      contact_method: method,
      contact_person: contactPerson || customer.contact_person,
      customer_response: response,
      outstanding_amount: outstandingAmount,
      remarks,
      expected_payment_amount: expectedAmount ? Number(expectedAmount) : undefined,
      expected_payment_date: expectedDate || undefined,
      next_followup_date: nextFollowUpDate || undefined,
      assigned_staff_id: assignedStaffId || undefined,
      assigned_staff_name: assigned?.full_name,
      linked_invoice_ids: selectedInvIds,
      attachment_name: attachmentName || undefined,
      status: 'completed',
      created_by: actorName,
    });

    if (createPromise && Number(expectedAmount) > 0 && expectedDate) {
      addCommitment({
        tenant_id: tenantId,
        customer_id: customer.id,
        commitment_date: date,
        promised_date: expectedDate,
        promised_amount: Number(expectedAmount),
        linked_invoice_ids: selectedInvIds,
        assigned_executive_id: assignedStaffId || undefined,
        assigned_executive_name: assigned?.full_name,
        remarks: remarks || 'Created from follow-up entry',
        status: 'upcoming',
        created_by: actorName,
      });
    }

    toast.success(`Follow-up recorded for ${customer.business_name}`);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={`Record Follow-up — ${customer.business_name}`}>
      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between">
          <span className="text-[#64748B]">Current Outstanding</span>
          <strong className="text-sm text-[#0F172A] tabular-nums">{formatINR(outstandingAmount)}</strong>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div>
            <Label>Follow-up Date</Label>
            <Input type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <Label>Time</Label>
            <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
          <div>
            <Label>Contact Method</Label>
            <Select value={method} onChange={(e) => setMethod(e.target.value as ContactMethod)}>
              {CONTACT_METHODS.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>Contact Person</Label>
            <Input value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} placeholder={customer.contact_person} />
          </div>
          <div>
            <Label>Customer Response</Label>
            <Select value={response} onChange={(e) => setResponse(e.target.value as CustomerResponseType)}>
              {CUSTOMER_RESPONSES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <Label>Expected Amount (₹)</Label>
            <Input type="number" min={0} step="0.01" value={expectedAmount} onChange={(e) => setExpectedAmount(e.target.value)} placeholder="0.00" />
          </div>
          <div>
            <Label>Expected Payment Date</Label>
            <Input type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} />
          </div>
          <div>
            <Label>Next Follow-up Date</Label>
            <Input type="date" value={nextFollowUpDate} onChange={(e) => setNextFollowUpDate(e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>Assigned Executive</Label>
            <Select value={assignedStaffId} onChange={(e) => setAssignedStaffId(e.target.value)}>
              <option value="">Unassigned</option>
              {staff.map((m) => (
                <option key={m.user_id} value={m.user_id}>{m.full_name} ({m.role_code.replace('_', ' ')})</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Attachment Reference (Optional)</Label>
            <Input
              value={attachmentName}
              onChange={(e) => setAttachmentName(e.target.value)}
              placeholder="e.g., cheque_photo.jpg or receipt_note.pdf"
            />
          </div>
        </div>

        {custInvoices.length > 0 && (
          <div>
            <Label>Link Unpaid Invoices</Label>
            <div className="max-h-24 overflow-y-auto border border-[#E2E8F0] rounded-lg p-2 space-y-1">
              {custInvoices.map((inv) => {
                const checked = selectedInvIds.includes(inv.id);
                return (
                  <label key={inv.id} className="flex items-center justify-between gap-2 cursor-pointer text-[11px]">
                    <span className="inline-flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setSelectedInvIds(
                            e.target.checked
                              ? [...selectedInvIds, inv.id]
                              : selectedInvIds.filter((id) => id !== inv.id)
                          )
                        }
                        className="accent-[#059669]"
                      />
                      {inv.invoice_number} (Due {formatDateIN(inv.due_date)})
                    </span>
                    <span className="font-semibold tabular-nums">{formatINR(inv.outstanding_amount)}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <Label>Conversation Remarks</Label>
          <textarea
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            rows={2}
            required
            placeholder="Summarize discussion and agreed next steps..."
            className="w-full rounded-lg border border-[#E2E8F0] p-2 text-xs focus:outline-none focus:border-[#059669]"
          />
        </div>

        {Number(expectedAmount) > 0 && expectedDate && (
          <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-[#047857]">
            <input
              type="checkbox"
              checked={createPromise}
              onChange={(e) => setCreatePromise(e.target.checked)}
              className="accent-[#059669]"
            />
            Also create a Promise-to-Pay commitment for {formatINR(Number(expectedAmount))} on {formatDateIN(expectedDate)}
          </label>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit">Save Follow-up</Button>
        </div>
      </form>
    </Modal>
  );
}

export function CommitmentModal({
  open,
  onClose,
  tenantId,
  customer,
  staff,
  actorName,
}: {
  open: boolean;
  onClose: () => void;
  tenantId: string;
  customer: SupplierCustomer | null;
  staff: TenantMember[];
  actorName: string;
}) {
  const addCommitment = useRecoveryStore((s) => s.addCommitment);
  const today = getTodayIST();

  const [promisedDate, setPromisedDate] = useState(today);
  const [promisedAmount, setPromisedAmount] = useState('');
  const [executiveId, setExecutiveId] = useState(staff[0]?.user_id ?? '');
  const [remarks, setRemarks] = useState('');

  if (!customer) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(promisedAmount);
    if (!amt || amt <= 0) {
      toast.error('Enter a valid promised amount.');
      return;
    }
    const exec = staff.find((s) => s.user_id === executiveId);
    addCommitment({
      tenant_id: tenantId,
      customer_id: customer.id,
      commitment_date: today,
      promised_date: promisedDate,
      promised_amount: amt,
      linked_invoice_ids: [],
      assigned_executive_id: executiveId || undefined,
      assigned_executive_name: exec?.full_name,
      remarks,
      status: 'upcoming',
      created_by: actorName,
    });
    toast.success(`Payment promise recorded for ${customer.business_name}`);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={`Record Payment Promise — ${customer.business_name}`}>
      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>Promised Payment Date *</Label>
            <Input type="date" required value={promisedDate} onChange={(e) => setPromisedDate(e.target.value)} />
          </div>
          <div>
            <Label>Promised Amount (₹) *</Label>
            <Input type="number" required min={1} step="0.01" value={promisedAmount} onChange={(e) => setPromisedAmount(e.target.value)} placeholder="e.g., 20000" />
          </div>
        </div>
        <div>
          <Label>Assigned Executive</Label>
          <Select value={executiveId} onChange={(e) => setExecutiveId(e.target.value)}>
            <option value="">Unassigned</option>
            {staff.map((m) => (
              <option key={m.user_id} value={m.user_id}>{m.full_name}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label>Remarks</Label>
          <textarea
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            rows={2}
            placeholder="Mode promised (UPI / NEFT / Cash) or notes..."
            className="w-full rounded-lg border border-[#E2E8F0] p-2 text-xs focus:outline-none focus:border-[#059669]"
          />
        </div>
        <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit">Save Commitment</Button>
        </div>
      </form>
    </Modal>
  );
}

export function WhatsAppReminderModal({
  open,
  onClose,
  tenant,
  customer,
  profile,
  outstandingAmount,
  overdueAmount,
  overdueDays,
  promisedAmount,
  promisedDate,
  actorName,
}: {
  open: boolean;
  onClose: () => void;
  tenant: Tenant;
  customer: SupplierCustomer | null;
  profile?: CustomerRecoveryProfile;
  outstandingAmount: number;
  overdueAmount: number;
  overdueDays: number;
  promisedAmount?: number;
  promisedDate?: string;
  actorName: string;
}) {
  const { getTenantTemplates, addReminderLog, updateReminderStatus } = useRecoveryStore();
  const [templateKey, setTemplateKey] = useState<ReminderTemplateKey>(
    overdueAmount > 0 ? 'overdue_payment' : 'friendly_reminder'
  );
  const [language, setLanguage] = useState<ReminderLanguage>(profile?.preferred_language ?? 'hinglish');
  const [customBody, setCustomBody] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [lastLogId, setLastLogId] = useState<string | null>(null);

  const templates = getTenantTemplates(tenant.id);
  const selectedTemplate = templates.find((t) => t.key === templateKey && t.language === language);

  const renderedDefault = useMemo(() => {
    if (!customer || !selectedTemplate) return '';
    return renderReminderTemplate(selectedTemplate.body, {
      customer_name: customer.business_name,
      outstanding_amount: outstandingAmount,
      overdue_amount: overdueAmount || outstandingAmount,
      overdue_days: overdueDays,
      due_date: getTodayIST(),
      promised_amount: promisedAmount,
      promised_date: promisedDate,
      supplier_name: tenant.name,
    });
  }, [customer, selectedTemplate, outstandingAmount, overdueAmount, overdueDays, promisedAmount, promisedDate, tenant.name]);

  if (!customer) return null;

  const message = customBody || renderedDefault;
  const mobile = profile?.collection_mobile || customer.mobile;
  const waUrl = buildWhatsAppClickUrl(mobile, message);

  const handleOpenWhatsApp = () => {
    if (!waUrl) {
      toast.error('Valid customer mobile number is required.');
      return;
    }
    const res = addReminderLog({
      tenant_id: tenant.id,
      customer_id: customer.id,
      customer_name: customer.business_name,
      reminder_date: getTodayIST(),
      channel: 'whatsapp_manual',
      template_key: templateKey,
      language,
      message_preview: message,
      outstanding_amount: outstandingAmount,
      linked_invoice_ids: [],
      linked_invoice_numbers: [],
      status: 'whatsapp_opened',
      sent_by: actorName,
      idempotency_key: `wa-manual-${customer.id}-${getTodayIST()}-${templateKey}-${Date.now()}`,
      provider_name: 'whatsapp_click',
    });
    if (res.log) setLastLogId(res.log.id);
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    toast.info('WhatsApp opened — status logged as "WhatsApp Opened" (never auto-marked delivered).');
  };

  return (
    <Modal open={open} onClose={onClose} title={`Send WhatsApp Reminder — ${customer.business_name}`}>
      <div className="space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>Reminder Template</Label>
            <Select
              value={templateKey}
              onChange={(e) => {
                setTemplateKey(e.target.value as ReminderTemplateKey);
                setCustomBody('');
              }}
            >
              <option value="friendly_reminder">Friendly Reminder</option>
              <option value="overdue_payment">Overdue Payment</option>
              <option value="payment_promise">Payment Promise</option>
              <option value="statement_sharing">Statement Sharing</option>
            </Select>
          </div>
          <div>
            <Label>Language</Label>
            <Select
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value as ReminderLanguage);
                setCustomBody('');
              }}
            >
              <option value="hinglish">Hinglish</option>
              <option value="en">English</option>
              <option value="hi">Hindi</option>
            </Select>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-[#64748B]">
          <span>To: <strong className="text-[#0F172A]">{mobile || 'No mobile configured'}</strong></span>
          <Badge variant="neutral">Manual Click-to-WhatsApp</Badge>
        </div>

        <div>
          <Label>Message Preview (Editable)</Label>
          <textarea
            value={message}
            onChange={(e) => setCustomBody(e.target.value)}
            rows={7}
            className="w-full rounded-lg border border-[#E2E8F0] p-2.5 text-xs font-sans focus:outline-none focus:border-[#059669]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              navigator.clipboard?.writeText(message);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
              toast.success('Message copied to clipboard');
            }}
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
            Copy Message
          </Button>
          <div className="flex items-center gap-2">
            {lastLogId && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  updateReminderStatus(tenant.id, lastLogId, 'manually_confirmed_sent');
                  toast.success('Marked as Manually Confirmed Sent.');
                  onClose();
                }}
              >
                Confirm Sent
              </Button>
            )}
            <Button type="button" size="sm" onClick={handleOpenWhatsApp}>
              <MessageCircle className="w-3.5 h-3.5" /> Open WhatsApp <ExternalLink className="w-3 h-3" />
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function CustomerRecoverySettingsModal({
  open,
  onClose,
  tenantId,
  customer,
  profile,
  staff,
}: {
  open: boolean;
  onClose: () => void;
  tenantId: string;
  customer: SupplierCustomer | null;
  profile?: CustomerRecoveryProfile;
  staff: TenantMember[];
}) {
  const upsertCustomerProfile = useRecoveryStore((s) => s.upsertCustomerProfile);
  const [contactPerson, setContactPerson] = useState(profile?.collection_contact_person ?? customer?.contact_person ?? '');
  const [mobile, setMobile] = useState(profile?.collection_mobile ?? customer?.mobile ?? '');
  const [email, setEmail] = useState(profile?.collection_email ?? customer?.email ?? '');
  const [language, setLanguage] = useState<ReminderLanguage>(profile?.preferred_language ?? 'hinglish');
  const [channel, setChannel] = useState<ReminderChannel>(profile?.preferred_channel ?? 'whatsapp_manual');
  const [executiveId, setExecutiveId] = useState(profile?.assigned_executive_id ?? '');
  const [consent, setConsent] = useState(profile?.reminder_consent ?? true);
  const [paused, setPaused] = useState(profile?.reminder_paused ?? false);
  const [pauseUntil, setPauseUntil] = useState(profile?.reminder_pause_until ?? '');
  const [pauseReason, setPauseReason] = useState(profile?.reminder_pause_reason ?? '');

  if (!customer) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    upsertCustomerProfile({
      tenant_id: tenantId,
      customer_id: customer.id,
      collection_contact_person: contactPerson,
      collection_mobile: mobile,
      collection_email: email,
      preferred_language: language,
      preferred_channel: channel,
      assigned_executive_id: executiveId || undefined,
      reminder_consent: consent,
      reminder_paused: paused,
      reminder_pause_until: paused && pauseUntil ? pauseUntil : null,
      reminder_pause_reason: paused ? pauseReason : undefined,
    });
    toast.success(`Collection settings updated for ${customer.business_name}`);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={`Collection Settings — ${customer.business_name}`}>
      <form onSubmit={handleSave} className="space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>Collection Contact Person</Label>
            <Input value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} />
          </div>
          <div>
            <Label>Collection Mobile</Label>
            <Input value={mobile} onChange={(e) => setMobile(e.target.value)} />
          </div>
          <div>
            <Label>Collection Email</Label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <Label>Assigned Executive</Label>
            <Select value={executiveId} onChange={(e) => setExecutiveId(e.target.value)}>
              <option value="">Unassigned</option>
              {staff.map((m) => (
                <option key={m.user_id} value={m.user_id}>{m.full_name}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Preferred Language</Label>
            <Select value={language} onChange={(e) => setLanguage(e.target.value as ReminderLanguage)}>
              <option value="hinglish">Hinglish</option>
              <option value="en">English</option>
              <option value="hi">Hindi</option>
            </Select>
          </div>
          <div>
            <Label>Preferred Channel</Label>
            <Select value={channel} onChange={(e) => setChannel(e.target.value as ReminderChannel)}>
              <option value="whatsapp_manual">WhatsApp (Manual)</option>
              <option value="whatsapp_api">WhatsApp (API)</option>
              <option value="email">Email</option>
              <option value="internal">Internal Only</option>
            </Select>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
          <label className="flex items-center gap-2 cursor-pointer font-medium text-[#0F172A]">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="accent-[#059669]" />
            Reminder Consent Granted (uncheck to opt-out)
          </label>
          <label className="flex items-center gap-2 cursor-pointer font-medium text-[#D97706]">
            <input type="checkbox" checked={paused} onChange={(e) => setPaused(e.target.checked)} className="accent-[#D97706]" />
            Pause Automated Reminders for this Customer
          </label>
          {paused && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <Input type="date" value={pauseUntil} onChange={(e) => setPauseUntil(e.target.value)} placeholder="Pause until" />
              <Input value={pauseReason} onChange={(e) => setPauseReason(e.target.value)} placeholder="Reason for pause" />
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit">Save Settings</Button>
        </div>
      </form>
    </Modal>
  );
}
