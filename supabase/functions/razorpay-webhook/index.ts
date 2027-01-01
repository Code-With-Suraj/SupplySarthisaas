import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

async function hmacSha256Hex(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

Deno.serve(async (req) => {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature') ?? '';
    const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET') ?? '';

    if (!webhookSecret) {
      return new Response(JSON.stringify({ error: 'Webhook secret is not configured' }), { status: 503 });
    }

    const expected = await hmacSha256Hex(webhookSecret, rawBody);
    if (!timingSafeEqualHex(expected, signature)) {
      return new Response(JSON.stringify({ error: 'Invalid webhook signature' }), { status: 400 });
    }

    const payload = JSON.parse(rawBody);
    const eventId = req.headers.get('x-razorpay-event-id') ?? payload.event + '_' + (payload.payload?.payment?.entity?.id ?? Date.now());

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    // Idempotent event deduplication
    const { data: existing } = await admin.from('payment_events').select('id, processed').eq('event_id', eventId).maybeSingle();
    if (existing?.processed) {
      return new Response(JSON.stringify({ status: 'duplicate_ignored' }), { status: 200 });
    }

    const paymentEntity = payload.payload?.payment?.entity;
    const rzpOrderId = paymentEntity?.order_id as string | undefined;
    const rzpPaymentId = paymentEntity?.id as string | undefined;

    await admin.from('payment_events').upsert({
      event_id: eventId,
      event_type: payload.event,
      gateway_provider: 'razorpay',
      razorpay_order_id: rzpOrderId,
      razorpay_payment_id: rzpPaymentId,
      payload,
      processed: false,
    }, { onConflict: 'event_id' });

    if (payload.event === 'payment.captured' && rzpOrderId) {
      const { data: orderRow } = await admin
        .from('subscription_payment_orders')
        .select('*')
        .eq('razorpay_order_id', rzpOrderId)
        .maybeSingle();

      if (orderRow && orderRow.status !== 'paid') {
        const expectedAmountPaise = Math.round(Number(orderRow.amount) * 100);
        const capturedAmountPaise = Number(paymentEntity?.amount ?? -1);
        if (capturedAmountPaise !== expectedAmountPaise) {
          return new Response(JSON.stringify({ error: 'Captured amount mismatch' }), { status: 400 });
        }

        await admin
          .from('subscription_payment_orders')
          .update({ status: 'paid', updated_at: new Date().toISOString() })
          .eq('id', orderRow.id);

        await admin.from('subscription_payments').upsert(
          {
            tenant_id: orderRow.tenant_id,
            payment_order_id: orderRow.id,
            gateway_provider: 'razorpay',
            razorpay_payment_id: rzpPaymentId ?? `rzp_${rzpOrderId}`,
            razorpay_order_id: rzpOrderId,
            amount: orderRow.amount,
            currency: orderRow.currency,
            status: 'captured',
            receipt_number: `SUB-${Date.now()}`,
            metadata: { source: 'webhook', event: payload.event },
          },
          { onConflict: 'razorpay_payment_id' }
        );

        const periodStart = new Date();
        const periodEnd = new Date(periodStart);
        periodEnd.setDate(periodEnd.getDate() + (orderRow.billing_cycle === 'yearly' ? 365 : 30));

        await admin
          .from('subscriptions')
          .update({
            plan_id: orderRow.plan_id,
            billing_cycle: orderRow.billing_cycle,
            status: 'active',
            current_period_start: periodStart.toISOString(),
            current_period_end: periodEnd.toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('tenant_id', orderRow.tenant_id);
      }
    }

    await admin
      .from('payment_events')
      .update({ processed: true, processed_at: new Date().toISOString() })
      .eq('event_id', eventId);

    return new Response(JSON.stringify({ status: 'ok' }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), { status: 500 });
  }
});

