import { BRAND } from '@/config/brand';

export interface EmailLinkOptions {
  subject?: string;
  body?: string;
}

export type SupportEmailSubjectKey =
  | 'general'
  | 'demo'
  | 'pricing'
  | 'technical'
  | 'subscription'
  | 'refund'
  | 'privacy'
  | 'data_deletion'
  | 'account_deletion'
  | 'security'
  | 'grievance';

export const EMAIL_SUBJECTS: Record<SupportEmailSubjectKey, string> = {
  general: 'SupplySarthi General Enquiry',
  demo: 'SupplySarthi Product Demo Request',
  pricing: 'SupplySarthi Pricing Enquiry',
  technical: 'SupplySarthi Technical Support',
  subscription: 'SupplySarthi Subscription Assistance',
  refund: 'SupplySarthi Refund Enquiry',
  privacy: 'SupplySarthi Privacy Request',
  data_deletion: 'SupplySarthi Data Deletion Request',
  account_deletion: 'SupplySarthi Account Deletion Request',
  security: 'SupplySarthi Security Concern',
  grievance: 'SupplySarthi Grievance',
};

/**
 * Generates an encoded WhatsApp click-to-chat URL for official SupplySarthi platform support.
 * Uses only the platform support number; never use for tenant/customer/vendor messaging.
 */
export function getWhatsAppUrl(message?: string): string {
  const base = `https://wa.me/${BRAND.contact.whatsappNumber}`;
  if (!message || !message.trim()) return base;
  return `${base}?text=${encodeURIComponent(message.trim())}`;
}

/**
 * Generates a click-to-call tel: URI for the official SupplySarthi phone number.
 */
export function getCallUrl(): string {
  return `tel:${BRAND.contact.phoneE164}`;
}

/**
 * Generates an encoded mailto: URI for the official SupplySarthi email address.
 */
export function getSupportEmailUrl(options?: EmailLinkOptions): string {
  const params = new URLSearchParams();
  if (options?.subject) params.set('subject', options.subject);
  if (options?.body) params.set('body', options.body);
  const query = params.toString();
  // Replace + with %20 so email clients display spaces cleanly instead of literal plus signs.
  const formattedQuery = query.replace(/\+/g, '%20');
  return formattedQuery
    ? `mailto:${BRAND.contact.email}?${formattedQuery}`
    : `mailto:${BRAND.contact.email}`;
}

/**
 * Contextual WhatsApp URL for general enquiries.
 */
export function getBusinessEnquiryUrl(context?: string): string {
  const msg = context
    ? `Hello ${BRAND.productName} Team,\nI would like to enquire about ${context}.`
    : `Hello ${BRAND.productName} Team,\nI would like to know more about your software.`;
  return getWhatsAppUrl(msg);
}

/**
 * Contextual WhatsApp URL for product demonstration requests.
 */
export function getDemoRequestUrl(details?: {
  name?: string;
  businessName?: string;
  industry?: string;
  mobile?: string;
  preferredDate?: string;
  preferredTime?: string;
  interestedPlan?: string;
  requirements?: string;
}): string {
  if (!details) {
    return getWhatsAppUrl(
      `Hello ${BRAND.productName} Team,\nI would like to request a product demonstration for my business.`
    );
  }
  const lines = [
    `Hello ${BRAND.productName} Team,`,
    '',
    'I would like to request a product demonstration.',
    '',
    `Name: ${(details.name ?? '').trim()}`,
    `Business Name: ${(details.businessName ?? '').trim()}`,
    `Industry: ${(details.industry ?? '').trim()}`,
    `Contact Number: ${(details.mobile ?? '').trim()}`,
    `Preferred Date: ${(details.preferredDate ?? '').trim()}`,
    `Preferred Time: ${(details.preferredTime ?? '').trim()}`,
    `Interested Plan: ${(details.interestedPlan ?? '').trim() || '14-Day Free Trial / General Walkthrough'}`,
  ];
  if (details.requirements && details.requirements.trim()) {
    lines.push(`Requirements: ${details.requirements.trim()}`);
  }
  lines.push('', 'Please confirm an available demo slot.');
  return getWhatsAppUrl(lines.join('\n'));
}

/**
 * Contextual WhatsApp URL for technical/module support requests.
 */
export function getSupportRequestUrl(moduleName?: string): string {
  const msg = moduleName
    ? `Hello ${BRAND.productName} Support,\n\nI need assistance with ${moduleName}.\n\nPlease guide me.`
    : `Hello ${BRAND.productName} Support,\n\nI need help with my account.`;
  return getWhatsAppUrl(msg);
}

/**
 * Contextual WhatsApp URL for pricing enquiries.
 */
export function getPricingEnquiryUrl(planName?: string): string {
  const msg = planName
    ? `Hello ${BRAND.productName} Team,\nI would like to understand the ${planName} subscription plan and pricing.`
    : `Hello ${BRAND.productName} Team,\nI would like to understand your subscription plans and pricing.`;
  return getWhatsAppUrl(msg);
}

/**
 * Contextual WhatsApp URL for subscription upgrade assistance.
 */
export function getUpgradeAssistanceUrl(targetPlan?: string): string {
  const msg = targetPlan
    ? `Hello ${BRAND.productName} Team,\nI would like assistance with upgrading my subscription to ${targetPlan}.`
    : `Hello ${BRAND.productName} Team,\nI would like assistance with upgrading my subscription.`;
  return getWhatsAppUrl(msg);
}

/**
 * Pre-formatted mailto URL using approved SupplySarthi email subjects.
 */
export function getSubjectEmailUrl(subjectKey: SupportEmailSubjectKey, body?: string): string {
  return getSupportEmailUrl({
    subject: EMAIL_SUBJECTS[subjectKey],
    body,
  });
}

