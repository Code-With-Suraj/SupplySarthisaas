import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  try {
    const { razorpay_order_id } = await req.json();
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: order } = await admin.from('subscription_payment_orders').select('*').eq('razorpay_order_id', razorpay_order_id).single();
    if (!order) return new Response(JSON.stringify({ error: 'Order not found' }), { status: 404 });
    return new Response(JSON.stringify({ status: order.status, order_id: order.id }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), { status: 500 });
  }
});

