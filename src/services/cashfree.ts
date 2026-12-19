import { supabase } from '@/lib/supabase';
import type { PlanCode } from '@/types/database';

interface CashfreeCheckoutInstance {
  checkout: (options: {
    paymentSessionId: string;
    redirectTarget?: '_self' | '_blank' | '_modal';
  }) => Promise<{
    error?: { message?: string };
    redirect?: boolean;
    paymentDetails?: { paymentMessage?: string };
  }>;
}

declare global {
  interface Window {
    Cashfree?: (config: { mode: 'sandbox' | 'production' }) => CashfreeCheckoutInstance;
  }
}

const CASHFREE_SDK_URL = 'https://sdk.cashfree.com/js/v3/cashfree.js';

function loadCashfreeSdk(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (typeof window.Cashfree === 'function') return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${CASHFREE_SDK_URL}"]`
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(typeof window.Cashfree === 'function'));
      existing.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.src = CASHFREE_SDK_URL;
    script.async = true;
    script.onload = () => resolve(typeof window.Cashfree === 'function');
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

export interface StartCashfreeResult {
  ok: boolean;
  error?: string;
  cfOrderId?: string;
}

/**
 * Initiates a Cashfree subscription order strictly via the server-side
 * Supabase Edge Function (`cashfree-create-order`).
 * No Cashfree secret key is ever exposed in the browser.
 */
export async function startCashfreeSubscriptionCheckout(params: {
  tenantId: string;
  planCode: PlanCode;
  billingCycle: 'monthly' | 'yearly';
}): Promise<StartCashfreeResult> {
  if (!supabase) {
    return {
      ok: false,
      error: 'Live backend is not configured. Use Demo/Test mode or connect Supabase.',
    };
  }

  const { data, error } = await supabase.functions.invoke<{
    error?: string;
    cf_order_id?: string;
    payment_session_id?: string;
    environment?: 'sandbox' | 'production';
  }>('cashfree-create-order', {
    body: {
      tenant_id: params.tenantId,
      plan_code: params.planCode,
      billing_cycle: params.billingCycle,
      return_url: `${window.location.origin}/app/subscription`,
    },
  });

  if (error || data?.error || !data?.payment_session_id) {
    return {
      ok: false,
      error:
        data?.error ||
        error?.message ||
        'Unable to create Cashfree payment order. Check Supabase Edge Function deployment and secrets.',
    };
  }

  const loaded = await loadCashfreeSdk();
  if (!loaded || typeof window.Cashfree !== 'function') {
    return { ok: false, error: 'Failed to load Cashfree Checkout SDK.' };
  }

  const cashfree = window.Cashfree({
    mode: data.environment === 'sandbox' ? 'sandbox' : 'production',
  });

  const checkoutResult = await cashfree.checkout({
    paymentSessionId: data.payment_session_id,
    redirectTarget: '_modal',
  });

  if (checkoutResult?.error?.message) {
    return {
      ok: false,
      error: checkoutResult.error.message,
      cfOrderId: data.cf_order_id,
    };
  }

  return { ok: true, cfOrderId: data.cf_order_id };
}

/**
 * Verifies a completed Cashfree order server-side via `cashfree-verify-payment`
 * and activates the tenant subscription upon confirmed PAID status.
 */
export async function verifyCashfreeSubscriptionPayment(cfOrderId: string): Promise<{
  ok: boolean;
  status?: string;
  error?: string;
}> {
  if (!supabase) {
    return { ok: false, error: 'Live backend is not configured.' };
  }

  const { data, error } = await supabase.functions.invoke<{
    status?: string;
    error?: string;
  }>('cashfree-verify-payment', {
    body: { cf_order_id: cfOrderId },
  });

  if (error || data?.error) {
    return {
      ok: false,
      error: data?.error || error?.message || 'Cashfree verification failed.',
    };
  }

  return { ok: true, status: data?.status };
}

