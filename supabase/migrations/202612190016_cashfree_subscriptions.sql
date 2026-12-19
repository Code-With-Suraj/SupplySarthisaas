-- SupplySarthi 2.0 — Migration 016: Cashfree Subscription Payment Gateway Support
-- Safe additive migration: preserves all existing Razorpay columns and records.

ALTER TABLE public.subscription_payment_orders
  ADD COLUMN IF NOT EXISTS gateway_provider TEXT NOT NULL DEFAULT 'cashfree'
    CHECK (gateway_provider IN ('cashfree', 'razorpay', 'manual')),
  ADD COLUMN IF NOT EXISTS cf_order_id TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS cf_payment_session_id TEXT;

ALTER TABLE public.subscription_payments
  ADD COLUMN IF NOT EXISTS gateway_provider TEXT NOT NULL DEFAULT 'cashfree'
    CHECK (gateway_provider IN ('cashfree', 'razorpay', 'manual')),
  ADD COLUMN IF NOT EXISTS cf_order_id TEXT,
  ADD COLUMN IF NOT EXISTS cf_payment_id TEXT UNIQUE;

ALTER TABLE public.payment_events
  ADD COLUMN IF NOT EXISTS gateway_provider TEXT NOT NULL DEFAULT 'cashfree',
  ADD COLUMN IF NOT EXISTS cf_order_id TEXT,
  ADD COLUMN IF NOT EXISTS cf_payment_id TEXT;

CREATE INDEX IF NOT EXISTS idx_sub_pay_orders_cf_order_id
  ON public.subscription_payment_orders (cf_order_id)
  WHERE cf_order_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_sub_payments_cf_order_id
  ON public.subscription_payments (cf_order_id)
  WHERE cf_order_id IS NOT NULL;

