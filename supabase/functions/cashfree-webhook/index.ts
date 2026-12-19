import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-signature, x-webhook-timestamp',
};

async function verifyCashfreeSignature(params: {
  secret: string;
  timestamp: string;
  rawBody: string;
  signature: string;
}): Promise<boolean> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(params.secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signed = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(`${params.timestamp}${params.rawBody}`)
  );
  const expectedBase64 = btoa(String.fromCharCode(...new Uint8Array(signed)));
  return expectedBase64 === params.signature;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-webhook-signature') ?? '';
    const timestamp = req.headers.get('x-webhook-timestamp') ?? '';
    const cfSecretKey = Deno.env.get('CASHFREE_SECRET_KEY') ?? '';

    if (!cfSecretKey) {
      return new Response(JSON.stringify({ error: 'Webhook secret not configured.' }), {
        status: 503,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const valid = await verifyCashfreeSignature({
      secret: cfSecretKey,
      timestamp,
      rawBody,
      signature,
    });
    if (!valid) {
      return new Response(JSON.stringify({ error: 'Invalid webhook signature' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const payload = JSON.parse(rawBody);
    const eventType = String(payload?.type || '');
    const cfOrderId = String(payload?.data?.order?.order_id || '');
    const cfPaymentId = String(payload?.data?.payment?.cf_payment_id || '');
    const eventId = `cf_${eventType}_${cfOrderId}_${cfPaymentId || timestamp}`;

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const admin = createClient(supabaseUrl, serviceKey);

    // Idempotency guard
    const { data: existingEvent } = await admin
      .from('payment_events')
      .select('id, processed')
      .eq('event_id', eventId)
      .maybeSingle();

    if (existingEvent?.processed) {
      return new Response(JSON.stringify({ status: 'duplicate_ignored' }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    await admin.from('payment_events').upsert(
      {
        event_id: eventId,
        event_type: eventType,
        gateway_provider: 'cashfree',
        cf_order_id: cfOrderId || null,
        cf_payment_id: cfPaymentId || null,
        payload,
        processed: false,
      },
      { onConflict: 'event_id' }
    );

    if (eventType === 'PAYMENT_SUCCESS_WEBHOOK' && cfOrderId) {
      const { data: orderRow } = await admin
        .from('subscription_payment_orders')
        .select('*')
        .eq('cf_order_id', cfOrderId)
        .maybeSingle();

      if (orderRow && orderRow.status !== 'paid') {
        await admin
          .from('subscription_payment_orders')
          .update({ status: 'paid', updated_at: new Date().toISOString() })
          .eq('id', orderRow.id);

        await admin.from('subscription_payments').upsert(
          {
            tenant_id: orderRow.tenant_id,
            payment_order_id: orderRow.id,
            gateway_provider: 'cashfree',
            cf_order_id: cfOrderId,
            cf_payment_id: cfPaymentId || `cf_${cfOrderId}`,
            amount: orderRow.amount,
            currency: orderRow.currency,
            status: 'captured',
            receipt_number: `SUB-CF-${Date.now()}`,
            metadata: { source: 'webhook', event_type: eventType },
          },
          { onConflict: 'cf_payment_id' }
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

    return new Response(JSON.stringify({ status: 'ok' }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

