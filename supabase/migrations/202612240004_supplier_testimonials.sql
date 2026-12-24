-- SupplySarthi 2.0 — Migration 004 (2026-12-24):
-- Supplier Testimonials table for SupplySarthi landing page social proof.

CREATE TABLE IF NOT EXISTS public.testimonials (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  author_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL DEFAULT 'Owner',
  business_name TEXT NOT NULL,
  city TEXT,
  industry TEXT,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  headline TEXT,
  quote TEXT NOT NULL CHECK (char_length(quote) BETWEEN 15 AND 600),
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('pending', 'published', 'hidden')),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_testimonials_status_created
  ON public.testimonials(status, is_featured DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_testimonials_tenant_id
  ON public.testimonials(tenant_id);

ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.testimonials TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.testimonials TO authenticated;

DROP POLICY IF EXISTS testimonials_public_read ON public.testimonials;
CREATE POLICY testimonials_public_read ON public.testimonials
  FOR SELECT
  TO anon, authenticated
  USING (status = 'published' OR public.is_tenant_member(tenant_id));

DROP POLICY IF EXISTS testimonials_tenant_insert ON public.testimonials;
CREATE POLICY testimonials_tenant_insert ON public.testimonials
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_tenant_member(tenant_id)
    AND (author_user_id IS NULL OR author_user_id = (select auth.uid()))
  );

DROP POLICY IF EXISTS testimonials_tenant_update ON public.testimonials;
CREATE POLICY testimonials_tenant_update ON public.testimonials
  FOR UPDATE
  TO authenticated
  USING (public.is_tenant_member(tenant_id))
  WITH CHECK (public.is_tenant_member(tenant_id));

DROP POLICY IF EXISTS testimonials_tenant_delete ON public.testimonials;
CREATE POLICY testimonials_tenant_delete ON public.testimonials
  FOR DELETE
  TO authenticated
  USING (public.is_tenant_member(tenant_id));
