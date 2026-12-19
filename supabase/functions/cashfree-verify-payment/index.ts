import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const CASHFREE_API_VERSION = '2023-08-01';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const cfAppId = Deno.env.get('CASHFREE_APP_ID');
    const cfSecretKey = Deno.env.get('CASHFREE_SECRET_KEY');
    const cfEnv = (Deno.env.get('CASHFREE_ENV') || 'production').toLowerCase();
    const cfBaseUrl =
      cfEnv === 'sandbox'
        ? 'https://sandbox.cashfree.com/pg'
        : 'https://api.cashfree.com/pg';

    if (!cfAppId || !cfSecretKey) {
      return new Response(
        JSON.stringify({ error: 'Cashfree credentials are not configured on the server.' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: userErr,
    } = await userClient.auth.getUser();
    if (userErr || !user) {
      return new Response(JSON.stringify({ error: 'Invalid session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { cf_order_id } = await req.json();
    if (!cf_order_id || typeof cf_order_id !== 'string') {
      return new Response(JSON.stringify({ error: 'Missing cf_order_id' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: orderRow, error: ordErr } = await admin
      .from('subscription_payment_orders')
      .select('*')
      .eq('cf_order_id', cf_order_id)
      .single();

    if (ordErr || !orderRow) {
      return new Response(JSON.stringify({ error: 'Order not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Ensure caller belongs to this tenant as owner/admin
    const { data: member } = await admin
      .from('tenant_members')
      .select('role_code')
      .eq('tenant_id', orderRow.tenant_id)
      .eq('user_id', user.id)
      .eq('is_active', true)
      .single();

    if (!member || !['owner', 'admin'].includes(member.role_code)) {
      return new Response(JSON.stringify({ error: 'Forbidden' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (orderRow.status === 'paid') {
      return new Response(
        JSON.stringify({ status: 'already_activated', cf_order_id }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Server-to-server verification against Cashfree
    const cfResp = await fetch(`${cfBaseUrl}/orders/${encodeURIComponent(cf_order_id)}`, {
      method: 'GET',
      headers: {
        'x-client-id': cfAppId,
        'x-client-secret': cfSecretKey,
        'x-api-version': CASHFREE_API_VERSION,
      },
    });
    const cfOrder = await cfResp.json();
    if (!cfResp.ok) {
      return new Response(
        JSON.stringify({ error: cfOrder?.message || 'Unable to verify order with Cashfree.' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (cfOrder.order_status !== 'PAID') {
      return new Response(
        JSON.stringify({
          status: 'pending',
          order_status: cfOrder.order_status,
          cf_order_id,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch payment ID for audit trail
    const payResp = await fetch(`${cfBaseUrl}/orders/${encodeURIComponent(cf_order_id)}/payments`, {
      method: 'GET',
      headers: {
        'x-client-id': cfAppId,
        'x-client-secret': cfSecretKey,
        'x-api-version': CASHFREE_API_VERSION,
      },
    });
    const payments = payResp.ok ? await payResp.json() : [];
    const successPayment = Array.isArray(payments)
      ? payments.find((p) => p.payment_status === 'SUCCESS') ?? payments[0]
      : null;
    const cfPaymentId = successPayment?.cf_payment_id ? String(successPayment.cf_payment_id) : `cf_${cf_order_id}`;

    await admin
      .from('subscription_payment_orders')
      .update({ status: 'paid', updated_at: new Date().toISOString() })
      .eq('id', orderRow.id);

    await admin.from('subscription_payments').upsert(
      {
        tenant_id: orderRow.tenant_id,
        payment_order_id: orderRow.id,
        gateway_provider: 'cashfree',
        cf_order_id,
        cf_payment_id: cfPaymentId,
        amount: orderRow.amount,
        currency: orderRow.currency,
        status: 'captured',
        receipt_number: `SUB-CF-${Date.now()}`,
        metadata: { cf_order_status: cfOrder.order_status },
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

    return new Response(
      JSON.stringify({
        status: 'verified_and_activated',
        cf_order_id,
        cf_payment_id: cfPaymentId,
        current_period_end: periodEnd.toISOString(),
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

