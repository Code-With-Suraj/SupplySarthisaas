export type MarketingEventName =
  | 'landing_page_view'
  | 'hero_demo_click'
  | 'hero_trial_click'
  | 'product_preview_interaction'
  | 'trial_registration_start'
  | 'trial_registration_complete'
  | 'trial_signup_click'
  | 'trial_signup_complete'
  | 'demo_booking_click'
  | 'demo_booking_start'
  | 'demo_booking_success'
  | 'demo_booking_complete'
  | 'whatsapp_click'
  | 'instagram_click'
  | 'pricing_plan_select'
  | 'pricing_cycle_change'
  | 'plan_recommendation_complete'
  | 'interactive_demo_start'
  | 'interactive_demo_complete'
  | 'billing_demo_generate'
  | 'sample_invoice_download'
  | 'feature_explore_click'
  | 'monthly_invoice_demo'
  | 'customer_portal_demo'
  | 'industry_page_view'
  | 'resource_article_view'
  | 'navigation_demo_click'
  | 'interactive_demo_open'
  | 'interactive_demo_action'
  | 'pricing_view'
  | 'billing_cycle_change'
  | 'plan_selected'
  | 'plan_recommended'
  | 'demo_form_started'
  | 'demo_form_validated'
  | 'whatsapp_request_click'
  | 'login_click'
  | 'faq_open'
  | 'pricing_objection_open'
  | 'roi_calculator_interaction'
  | 'walkthrough_interaction'
  | 'resource_click'
  | 'footer_demo_click'
  | 'language_change'
  | 'tool_usage'
  | 'template_download'
  | 'compare_page_view'
  | 'pricing_interaction'
  | 'organic_landing_page_view';

export type MarketingEventPayload = Record<string, string | number | boolean>;

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    __SUPPLYSARTHI_ANALYTICS_CONSENT__?: boolean;
  }
}

const DISALLOWED_PII_KEYS = new Set([
  'name',
  'fullName',
  'phone',
  'mobile',
  'whatsapp',
  'email',
  'businessName',
  'company',
  'address',
  'gstin',
]);

function sanitizePayload(payload?: MarketingEventPayload): MarketingEventPayload {
  if (!payload) return {};
  const clean: MarketingEventPayload = {};
  for (const [key, value] of Object.entries(payload)) {
    if (DISALLOWED_PII_KEYS.has(key)) continue;
    clean[key] = value;
  }
  return clean;
}

/**
 * Lightweight, consent-aware marketing event tracker.
 * - Never sends personal form data (names, phones, emails).
 * - Never throws when analytics scripts are absent or blocked.
 * - Does NOT treat a WhatsApp click as a confirmed booking.
 */
export function trackMarketingEvent(event: MarketingEventName, payload?: MarketingEventPayload): void {
  if (typeof window === 'undefined') return;
  const safePayload = sanitizePayload(payload);

  if (window.__SUPPLYSARTHI_ANALYTICS_CONSENT__ === false) return;

  if (Array.isArray(window.dataLayer)) {
    window.dataLayer.push({
      event,
      ...safePayload,
      timestamp: new Date().toISOString(),
    });
  }
}
