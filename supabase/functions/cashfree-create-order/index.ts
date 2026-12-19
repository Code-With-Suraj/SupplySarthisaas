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
    const appUrl = (Deno.env.get('APP_URL') || 'https://supplysarthi.in').replace(/\/+$/, '');

    const cfAppId = Deno.env.get('CASHFREE_APP_ID');
    const cfSecretKey = Deno.env.get('CASHFREE_SECRET_KEY');
    const cfEnv = (Deno.env.get('CASHFREE_ENV') || 'production').toLowerCase();
    const cfBaseUrl =
      cfEnv === 'sandbox'
        ? 'https://sandbox.cashfree.com/pg'
        : 'https://api.cashfree.com/pg';

    if (!cfAppId || !cfSecretKey) {
      return new Response(
        JSON.stringify({
          error: 'Cashfree credentials are not configured in Supabase Edge Function secrets.',
        }),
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

    const { tenant_id, plan_code, billing_cycle, return_url } = await req.json();
    if (!tenant_id || !plan_code || !['monthly', 'yearly'].includes(billing_cycle)) {
      return new Response(JSON.stringify({ error: 'Invalid subscription request parameters.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const admin = createClient(supabaseUrl, serviceKey);

    // Verify caller is owner/admin of tenant
    const { data: member } = await admin
      .from('tenant_members')
      .select('role_code')
      .eq('tenant_id', tenant_id)
      .eq('user_id', user.id)
      .eq('is_active', true)
      .single();

    if (!member || !['owner', 'admin'].includes(member.role_code)) {
      return new Response(
        JSON.stringify({ error: 'Only tenant owner/admin can manage subscription.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Authoritative plan pricing from PostgreSQL
    const { data: plan, error: planErr } = await admin
      .from('plans')
      .select('*')
      .eq('code', plan_code)
      .single();
    if (planErr || !plan) {
      return new Response(JSON.stringify({ error: 'Plan not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: tenant } = await admin
      .from('tenants')
      .select('name, email, mobile')
      .eq('id', tenant_id)
      .single();

    const amount = Number(billing_cycle === 'yearly' ? plan.yearly_price : plan.monthly_price);
    if (!Number.isFinite(amount) || amount <= 0) {
      return new Response(JSON.stringify({ error: 'Invalid plan amount.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const cfOrderId = `SS_${tenant_id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8)}_${Date.now()}`;
    const rawPhone = (tenant?.mobile || '').replace(/\D/g, '').slice(-10);
    const customerPhone = rawPhone.length === 10 ? rawPhone : '9999999999';
    const customerEmail = (tenant?.email || user.email || 'billing@supplysarthi.in').trim();
    const safeReturnBase =
      typeof return_url === 'string' && return_url.startsWith('http')
        ? return_url.split('?')[0]
        : `${appUrl}/app/subscription`;

    const cfResp = await fetch(`${cfBaseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-client-id': cfAppId,
        'x-client-secret': cfSecretKey,
        'x-api-version': CASHFREE_API_VERSION,
      },
      body: JSON.stringify({
        order_id: cfOrderId,
        order_amount: Number(amount.toFixed(2)),
        order_currency: 'INR',
        order_note: `SupplySarthi ${plan.name} (${billing_cycle}) subscription`,
        customer_details: {
          customer_id: user.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48),
          customer_name: (tenant?.name || 'SupplySarthi Subscriber').slice(0, 90),
          customer_email: customerEmail,
          customer_phone: customerPhone,
        },
        order_meta: {
          return_url: `${safeReturnBase}?cf_order_id={order_id}`,
          notify_url: `${supabaseUrl}/functions/v1/cashfree-webhook`,
        },
        order_tags: {
          tenant_id: String(tenant_id),
          plan_code: String(plan_code),
          billing_cycle: String(billing_cycle),
        },
      }),
    });

    const cfData = await cfResp.json();
    if (!cfResp.ok || !cfData?.payment_session_id) {
      return new Response(
        JSON.stringify({
          error: cfData?.message || 'Cashfree order creation failed.',
        }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: orderRow, error: insErr } = await admin
      .from('subscription_payment_orders')
      .insert({
        tenant_id,
        plan_id: plan.id,
        billing_cycle,
        amount,
        currency: 'INR',
        gateway_provider: 'cashfree',
        cf_order_id: cfOrderId,
        cf_payment_session_id: cfData.payment_session_id,
        status: 'created',
        created_by: user.id,
      })
      .select()
      .single();

    if (insErr) throw insErr;

    return new Response(
      JSON.stringify({
        order_id: orderRow.id,
        cf_order_id: cfOrderId,
        payment_session_id: cfData.payment_session_id,
        environment: cfEnv === 'sandbox' ? 'sandbox' : 'production',
        amount,
        currency: 'INR',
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

