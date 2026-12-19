-- SupplySarthi 2.0 — Migration 018: Optional Business Registrations & Licenses
-- Stores FSSAI, Udyam/MSME, CIN/LLPIN, Trade License, Drug License, IEC, Website.

ALTER TABLE public.business_settings
  ADD COLUMN IF NOT EXISTS registrations JSONB NOT NULL DEFAULT '{}'::jsonb;

