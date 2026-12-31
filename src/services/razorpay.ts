import { supabase } from '@/lib/supabase';
import type { PlanCode } from '@/types/database';

interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  theme?: { color?: string };
  handler: (response: RazorpayResponse) => void;
  modal?: { ondismiss?: () => void };
}

interface RazorpayInstance {
  open: () => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

const RAZORPAY_SDK_URL = 'https://checkout.razorpay.com/v1/checkout.js';

function loadRazorpaySdk(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (typeof window.Razorpay === 'function') return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_SDK_URL}"]`
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(typeof window.Razorpay === 'function'));
      existing.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_SDK_URL;
    script.async = true;
    script.onload = () => resolve(typeof window.Razorpay === 'function');
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

export interface RazorpayCheckoutResult {
  ok: boolean;
  status?: 'verified_and_activated' | 'already_activated' | 'dismissed' | 'test_fixture';
  error?: string;
}

/**
 * Initiates a Razorpay subscription payment strictly via server-side
 * Supabase Edge Functions (`create-payment-order` and `verify-payment`).
 * Razorpay secret keys are never exposed in the browser.
 */
export async function startRazorpaySubscriptionCheckout(params: {
  tenantId: string;
  planCode: PlanCode;
  planName: string;
  billingCycle: 'monthly' | 'yearly';
  prefill?: { name?: string; email?: string; contact?: string };
}): Promise<RazorpayCheckoutResult> {
  if (!supabase) {
    return {
      ok: false,
      error: 'Live backend is not configured. Use Demo Mode or connect Supabase.',
    };
  }

  const { data, error } = await supabase.functions.invoke<{
    order_id?: string;
    razorpay_order_id?: string;
    amount?: number;
    currency?: string;
    key_id?: string;
    test_fixture?: boolean;
    error?: string;
  }>('create-payment-order', {
    body: {
      tenant_id: params.tenantId,
      plan_code: params.planCode,
      billing_cycle: params.billingCycle,
    },
  });

  if (error || data?.error || !data?.razorpay_order_id || !data?.key_id || !data?.amount) {
    return {
      ok: false,
      error:
        data?.error ||
        error?.message ||
        'Unable to create Razorpay payment order. Check Supabase Edge Function secrets.',
    };
  }

  if (data.test_fixture || data.key_id.includes('placeholder')) {
    return {
      ok: false,
      status: 'test_fixture',
      error:
        'Razorpay live keys (RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET) are not configured in Supabase Edge Function Secrets yet.',
    };
  }

  const loaded = await loadRazorpaySdk();
  if (!loaded || typeof window.Razorpay !== 'function') {
    return { ok: false, error: 'Failed to load Razorpay Checkout SDK.' };
  }

  return new Promise<RazorpayCheckoutResult>((resolve) => {
    let settled = false;
    const finish = (result: RazorpayCheckoutResult) => {
      if (!settled) {
        settled = true;
        resolve(result);
      }
    };

    const rzp = new window.Razorpay!({
      key: data.key_id!,
      amount: data.amount!,
      currency: data.currency ?? 'INR',
      name: 'SupplySarthi',
      description: `${params.planName} (${params.billingCycle}) Subscription`,
      order_id: data.razorpay_order_id!,
      prefill: params.prefill,
      theme: { color: '#15803D' },
      modal: {
        ondismiss: () => finish({ ok: false, status: 'dismissed' }),
      },
      handler: async (response) => {
        try {
          const { data: verifyData, error: verifyErr } = await supabase!.functions.invoke<{
            status?: 'verified_and_activated' | 'already_activated';
            error?: string;
          }>('verify-payment', {
            body: {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            },
          });

          if (verifyErr || verifyData?.error) {
            finish({
              ok: false,
              error:
                verifyData?.error ||
                verifyErr?.message ||
                'Razorpay payment signature verification failed.',
            });
            return;
          }

          finish({
            ok: true,
            status: verifyData?.status ?? 'verified_and_activated',
          });
        } catch (err) {
          finish({
            ok: false,
            error: (err as Error).message || 'Verification request failed.',
          });
        }
      },
    });

    rzp.open();
  });
}

export async function startRazorpayTemplateCheckout(params: {
  tenantId: string;
  purchaseType: 'single' | 'style_set';
  templateId?: string;
  styleKey?: 'emerald' | 'navy' | 'tally' | 'minimal';
  prefill?: { name?: string; email?: string; contact?: string };
}): Promise<{ ok: boolean; status?: 'paid' | 'dismissed'; error?: string }> {
  if (!supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const sdkReady = await loadRazorpaySdk();
  if (!sdkReady || !window.Razorpay) {
    return { ok: false, error: 'Could not load Razorpay Checkout SDK. Check your internet connection.' };
  }

  const { data, error } = await supabase.functions.invoke<{
    ok?: boolean;
    order_id?: string;
    amount?: number;
    currency?: string;
    key_id?: string;
    label?: string;
    error?: string;
  }>('create-template-order', {
    body: {
      tenant_id: params.tenantId,
      purchase_type: params.purchaseType,
      template_id: params.templateId ?? null,
      style_key: params.styleKey ?? null,
    },
  });

  if (error || !data?.ok || !data.order_id || !data.key_id) {
    return { ok: false, error: data?.error || error?.message || 'Failed to create Razorpay order.' };
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (res: { ok: boolean; status?: 'paid' | 'dismissed'; error?: string }) => {
      if (settled) return;
      settled = true;
      resolve(res);
    };

    const rzp = new window.Razorpay!({
      key: data.key_id!,
      amount: data.amount!,
      currency: data.currency || 'INR',
      name: 'SupplySarthi',
      description: data.label || 'Document Template Add-on (One-Time)',
      order_id: data.order_id!,
      prefill: params.prefill,
      theme: { color: '#047857' },
      modal: {
        ondismiss: () => finish({ ok: false, status: 'dismissed' }),
      },
      handler: async (response) => {
        try {
          const { data: verifyData, error: verifyErr } = await supabase!.functions.invoke<{
            ok?: boolean;
            error?: string;
          }>('verify-template-payment', {
            body: {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            },
          });

          if (verifyErr || !verifyData?.ok) {
            finish({
              ok: false,
              error: verifyData?.error || verifyErr?.message || 'Payment signature verification failed.',
            });
            return;
          }

          finish({ ok: true, status: 'paid' });
        } catch (err) {
          finish({ ok: false, error: (err as Error).message || 'Verification failed.' });
        }
      },
    });

    rzp.open();
  });
}

