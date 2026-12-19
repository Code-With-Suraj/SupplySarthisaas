-- SupplySarthi 2.0 — Migration 014: Enable Supabase Realtime for live updates
-- Idempotent: safe to run even if tables are already part of supabase_realtime.

DO $$
DECLARE
  v_table TEXT;
  v_tables TEXT[] := ARRAY[
    'orders',
    'deliveries',
    'delivery_challans',
    'invoices',
    'notifications'
  ];
BEGIN
  FOREACH v_table IN ARRAY v_tables LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = v_table
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', v_table);
    END IF;
  END LOOP;
END;
$$;

