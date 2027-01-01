import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
    const { data: { user }, error: userErr } = await userClient.auth.getUser();
    if (userErr || !user) return new Response(JSON.stringify({ error: 'Invalid session' }), { status: 401, headers: corsHeaders });

    const { tenant_id, plan_code, billing_cycle } = await req.json();
    if (!tenant_id || !plan_code || (billing_cycle !== 'monthly' && billing_cycle !== 'yearly')) {
      return new Response(JSON.stringify({ error: 'Invalid tenant_id, plan_code, or billing_cycle' }), { status: 400, headers: corsHeaders });
    }
    const admin = createClient(supabaseUrl, serviceKey);

    // Verify tenant owner/admin
    const { data: member } = await admin
      .from('tenant_members')
      .select('role_code')
      .eq('tenant_id', tenant_id)
      .eq('user_id', user.id)
      .eq('is_active', true)
      .single();

    if (!member || !['owner', 'admin'].includes(member.role_code)) {
      return new Response(JSON.stringify({ error: 'Only tenant owner/admin can manage subscription' }), { status: 403, headers: corsHeaders });
    }

    // Authoritative plan pricing from DB
    const { data: plan, error: planErr } = await admin.from('plans').select('*').eq('code', plan_code).single();
    if (planErr || !plan) return new Response(JSON.stringify({ error: 'Plan not found' }), { status: 404, headers: corsHeaders });

    const amount = billing_cycle === 'yearly' ? Number(plan.yearly_price) : Number(plan.monthly_price);
    const amountPaise = Math.round(amount * 100);

    const rzpKeyId = Deno.env.get('RAZORPAY_KEY_ID');
    const rzpSecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    let razorpayOrderId = `order_test_${crypto.randomUUID().slice(0, 14)}`;
    let isTestFixture = true;

    if (rzpKeyId && rzpSecret && !rzpKeyId.includes('placeholder')) {
      const resp = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Basic ' + btoa(`${rzpKeyId}:${rzpSecret}`),
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt: `ss_${tenant_id.slice(0, 8)}_${Date.now()}`,
          notes: { tenant_id, plan_code, billing_cycle },
        }),
      });
      if (!resp.ok) throw new Error('Razorpay order creation failed');
      const rzpData = await resp.json();
      razorpayOrderId = rzpData.id;
      isTestFixture = false;
    }

    const { data: orderRow, error: insErr } = await admin
      .from('subscription_payment_orders')
      .insert({
        tenant_id,
        plan_id: plan.id,
        billing_cycle,
        amount,
        currency: 'INR',
        gateway_provider: 'razorpay',
        razorpay_order_id: razorpayOrderId,
        status: 'created',
        created_by: user.id,
      })
      .select()
      .single();

    if (insErr) throw insErr;

    return new Response(
      JSON.stringify({
        order_id: orderRow.id,
        razorpay_order_id: razorpayOrderId,
        amount: amountPaise,
        currency: 'INR',
        key_id: rzpKeyId ?? 'rzp_test_placeholder',
        test_fixture: isTestFixture,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), { status: 500, headers: corsHeaders });
  }
});

