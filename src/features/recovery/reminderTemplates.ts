import { ReminderLanguage, ReminderTemplate, ReminderTemplateKey } from '@/types/recovery';
import { formatDateIN, formatINR } from '@/utils/formatters';

export interface ReminderTemplateVars {
  customer_name: string;
  outstanding_amount: number;
  overdue_amount?: number;
  overdue_days?: number;
  due_date?: string;
  promised_amount?: number;
  promised_date?: string;
  statement_link?: string;
  supplier_name: string;
}

export const BUILTIN_TEMPLATES: Record<
  ReminderTemplateKey,
  Record<ReminderLanguage, { name: string; body: string }>
> = {
  friendly_reminder: {
    hinglish: {
      name: 'Friendly Reminder (Hinglish)',
      body: `Namaste {{customer_name}},

Aapka {{outstanding_amount}} payment {{due_date}} ko due hai.

Kripya payment schedule confirm kar dein.

Dhanyavaad,
{{supplier_name}}`,
    },
    en: {
      name: 'Friendly Reminder (English)',
      body: `Dear {{customer_name}},

This is a friendly reminder that your payment of {{outstanding_amount}} is due on {{due_date}}.

Kindly confirm your payment schedule.

Regards,
{{supplier_name}}`,
    },
    hi: {
      name: 'Friendly Reminder (Hindi)',
      body: `नमस्ते {{customer_name}},

आपका {{outstanding_amount}} का भुगतान {{due_date}} को देय है।

कृपया भुगतान की तिथि कन्फर्म कर दें।

धन्यवाद,
{{supplier_name}}`,
    },
  },
  overdue_payment: {
    hinglish: {
      name: 'Overdue Payment (Hinglish)',
      body: `Namaste {{customer_name}},

Aapka {{overdue_amount}} payment {{overdue_days}} din se pending hai.

Kripya payment status confirm kar dein.

Invoice ya statement ki copy chahiye ho toh humein bata sakte hain.

{{supplier_name}}`,
    },
    en: {
      name: 'Overdue Payment (English)',
      body: `Dear {{customer_name}},

Your payment of {{overdue_amount}} is overdue by {{overdue_days}} day(s).

Please confirm the payment status. Let us know if you need a copy of the invoice or statement.

Regards,
{{supplier_name}}`,
    },
    hi: {
      name: 'Overdue Payment (Hindi)',
      body: `नमस्ते {{customer_name}},

आपका {{overdue_amount}} का भुगतान {{overdue_days}} दिन से लंबित है।

कृपया भुगतान की स्थिति कन्फर्म करें। यदि इनवॉइस या स्टेटमेंट की कॉपी चाहिए तो हमें बताएं।

धन्यवाद,
{{supplier_name}}`,
    },
  },
  payment_promise: {
    hinglish: {
      name: 'Payment Promise (Hinglish)',
      body: `Namaste {{customer_name}},

Hamari baat ke according aapne {{promised_amount}} ka payment {{promised_date}} ko karne ke liye confirm kiya tha.

Kripya payment update share karein.

Dhanyavaad,
{{supplier_name}}`,
    },
    en: {
      name: 'Payment Promise (English)',
      body: `Dear {{customer_name}},

As per our conversation, you confirmed a payment of {{promised_amount}} on {{promised_date}}.

Kindly share the payment update.

Regards,
{{supplier_name}}`,
    },
    hi: {
      name: 'Payment Promise (Hindi)',
      body: `नमस्ते {{customer_name}},

हमारी बातचीत के अनुसार आपने {{promised_amount}} का भुगतान {{promised_date}} को करने की पुष्टि की थी।

कृपया भुगतान का अपडेट शेयर करें।

धन्यवाद,
{{supplier_name}}`,
    },
  },
  statement_sharing: {
    hinglish: {
      name: 'Statement Sharing (Hinglish)',
      body: `Namaste {{customer_name}},

Aapka latest account statement taiyaar hai.

Total Outstanding: {{outstanding_amount}}

Statement: {{statement_link}}

Dhanyavaad,
{{supplier_name}}`,
    },
    en: {
      name: 'Statement Sharing (English)',
      body: `Dear {{customer_name}},

Please find your latest account statement.

Total Outstanding: {{outstanding_amount}}

Statement: {{statement_link}}

Regards,
{{supplier_name}}`,
    },
    hi: {
      name: 'Statement Sharing (Hindi)',
      body: `नमस्ते {{customer_name}},

कृपया अपना नवीनतम खाता स्टेटमेंट देखें।

कुल बकाया: {{outstanding_amount}}

स्टेटमेंट: {{statement_link}}

धन्यवाद,
{{supplier_name}}`,
    },
  },
};

export function createDefaultReminderTemplates(tenantId: string): ReminderTemplate[] {
  const now = new Date().toISOString();
  const list: ReminderTemplate[] = [];
  (Object.keys(BUILTIN_TEMPLATES) as ReminderTemplateKey[]).forEach((key) => {
    (['hinglish', 'en', 'hi'] as ReminderLanguage[]).forEach((lang) => {
      const def = BUILTIN_TEMPLATES[key][lang];
      list.push({
        id: `tpl-${tenantId}-${key}-${lang}`,
        tenant_id: tenantId,
        key,
        name: def.name,
        language: lang,
        body: def.body,
        is_default: true,
        updated_at: now,
      });
    });
  });
  return list;
}

export function renderReminderTemplate(
  templateBody: string,
  vars: ReminderTemplateVars
): string {
  return templateBody
    .replace(/\{\{customer_name\}\}/g, vars.customer_name)
    .replace(/\{\{outstanding_amount\}\}/g, formatINR(vars.outstanding_amount))
    .replace(/\{\{overdue_amount\}\}/g, formatINR(vars.overdue_amount ?? vars.outstanding_amount))
    .replace(/\{\{overdue_days\}\}/g, String(vars.overdue_days ?? 0))
    .replace(/\{\{due_date\}\}/g, vars.due_date ? formatDateIN(vars.due_date) : 'today')
    .replace(/\{\{promised_amount\}\}/g, formatINR(vars.promised_amount ?? vars.outstanding_amount))
    .replace(/\{\{promised_date\}\}/g, vars.promised_date ? formatDateIN(vars.promised_date) : 'today')
    .replace(/\{\{statement_link\}\}/g, vars.statement_link || '(Request link from supplier)')
    .replace(/\{\{supplier_name\}\}/g, vars.supplier_name);
}

export function normalizeWhatsAppNumber(mobile?: string): string | null {
  if (!mobile) return null;
  const digits = mobile.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  if (digits.length >= 11) return digits;
  return null;
}

export function buildWhatsAppClickUrl(mobile: string, message: string): string | null {
  const digits = normalizeWhatsAppNumber(mobile);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
