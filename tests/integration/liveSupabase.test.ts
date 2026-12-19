import { describe, expect, it } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import path from 'node:path';

function loadEnv() {
  const envPath = path.resolve(process.cwd(), '.env');
  const vars: Record<string, string> = {};
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([^#=]+)=(.*)$/);
      if (m) vars[m[1].trim()] = m[2].trim();
    }
  }
  return vars;
}

const env = loadEnv();
const supabaseUrl = env.VITE_SUPABASE_URL;
const supabaseKey = env.VITE_SUPABASE_PUBLISHABLE_KEY;

describe('Live Supabase Integration & RLS Verification', () => {
  it('connects to live Supabase and reads public reference tables (plans, units, permissions)', async () => {
    expect(supabaseUrl).toContain('supabase.co');
    expect(supabaseKey).toBeTruthy();

    const client = createClient(supabaseUrl, supabaseKey);

    const { data: plans, error: plansErr } = await client.from('plans').select('code, name, monthly_price').order('sort_order');
    expect(plansErr).toBeNull();
    expect(plans?.length).toBe(4);
    expect(plans?.map((p) => p.code)).toEqual(['trial', 'starter', 'growth', 'business']);

    const { data: units, error: unitsErr } = await client.from('units').select('code');
    expect(unitsErr).toBeNull();
    expect(units?.length).toBe(10);

    const { data: perms, error: permsErr } = await client.from('permissions').select('key');
    expect(permsErr).toBeNull();
    expect(perms?.length).toBe(20);
  });

  it('enforces RLS: anonymous client sees 0 rows on private tenant tables', async () => {
    const client = createClient(supabaseUrl, supabaseKey);
    const privateTables = ['tenants', 'supplier_customers', 'orders', 'invoices', 'payments', 'ledger_entries', 'issues'];

    for (const table of privateTables) {
      const { data, error } = await client.from(table).select('*').limit(5);
      expect(error).toBeNull();
      expect(data).toEqual([]);
    }
  });

  it('blocks anonymous execution of SECURITY DEFINER RPCs (place_order, generate_invoice)', async () => {
    const client = createClient(supabaseUrl, supabaseKey);
    const { error: orderErr } = await client.rpc('place_order', {
      p_tenant_id: '00000000-0000-0000-0000-000000000000',
      p_customer_id: '00000000-0000-0000-0000-000000000000',
      p_site_id: '00000000-0000-0000-0000-000000000000',
      p_delivery_date: '2026-12-20',
      p_items: [],
    });
    expect(orderErr).not.toBeNull();

    const { error: invErr } = await client.rpc('generate_invoice', {
      p_tenant_id: '00000000-0000-0000-0000-000000000000',
      p_customer_id: '00000000-0000-0000-0000-000000000000',
      p_delivery_ids: [],
    });
    expect(invErr).not.toBeNull();
  });

  it('verifies deployed Edge Function endpoint responds (create-payment-order rejects unauthenticated)', async () => {
    const resp = await fetch(`${supabaseUrl}/functions/v1/create-payment-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: supabaseKey },
      body: JSON.stringify({ tenant_id: '00000000-0000-0000-0000-000000000000', plan_code: 'starter', billing_cycle: 'monthly' }),
    });
    expect([401, 403]).toContain(resp.status);
  });
});

