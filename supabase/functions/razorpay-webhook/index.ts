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

Deno.serve(async (req) => {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature') ?? '';
    const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET') ?? '';

    if (webhookSecret) {
      const expected = await hmacSha256Hex(webhookSecret, rawBody);
      if (expected !== signature) {
        return new Response(JSON.stringify({ error: 'Invalid webhook signature' }), { status: 400 });
      }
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
    await admin.from('payment_events').upsert({
      event_id: eventId,
      event_type: payload.event,
      razorpay_order_id: paymentEntity?.order_id,
      razorpay_payment_id: paymentEntity?.id,
      payload,
      processed: true,
      processed_at: new Date().toISOString(),
    }, { onConflict: 'event_id' });

    return new Response(JSON.stringify({ status: 'ok' }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), { status: 500 });
  }
});

