import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json();
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const rzpSecret = Deno.env.get('RAZORPAY_KEY_SECRET') ?? '';

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: orderRow, error: ordErr } = await admin
      .from('subscription_payment_orders')
      .select('*')
      .eq('razorpay_order_id', razorpay_order_id)
      .single();

    if (ordErr || !orderRow) return new Response(JSON.stringify({ error: 'Order not found' }), { status: 404, headers: corsHeaders });
    if (orderRow.status === 'paid') {
      return new Response(JSON.stringify({ status: 'already_activated' }), { status: 200, headers: corsHeaders });
    }

    if (rzpSecret) {
      const expected = await hmacSha256Hex(rzpSecret, `${razorpay_order_id}|${razorpay_payment_id}`);
      if (expected !== razorpay_signature) {
        return new Response(JSON.stringify({ error: 'Invalid payment signature' }), { status: 400, headers: corsHeaders });
      }
    }

    // Activate subscription once
    await admin.from('subscription_payment_orders').update({ status: 'paid' }).eq('id', orderRow.id);
    await admin.from('subscription_payments').upsert(
      {
        tenant_id: orderRow.tenant_id,
        payment_order_id: orderRow.id,
        gateway_provider: 'razorpay',
        razorpay_payment_id,
        razorpay_order_id,
        amount: orderRow.amount,
        currency: orderRow.currency,
        status: 'captured',
        receipt_number: `SUB-${Date.now()}`,
      },
      { onConflict: 'razorpay_payment_id' }
    );

    const periodEnd = new Date();
    periodEnd.setDate(periodEnd.getDate() + (orderRow.billing_cycle === 'yearly' ? 365 : 30));

    await admin
      .from('subscriptions')
      .update({
        plan_id: orderRow.plan_id,
        billing_cycle: orderRow.billing_cycle,
        status: 'active',
        current_period_start: new Date().toISOString(),
        current_period_end: periodEnd.toISOString(),
      })
      .eq('tenant_id', orderRow.tenant_id);

    return new Response(JSON.stringify({ status: 'verified_and_activated' }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), { status: 500, headers: corsHeaders });
  }
});

