# Changelog — SupplySarthi 2.0

## [2.0.0] — 2026-12-18
- Initial greenfield release of SupplySarthi 2.0 Multi-Tenant B2B Supply Chain, Distribution, Customer Ordering, GST Billing & Receivables SaaS Platform.
- Added 9 PostgreSQL migrations with RLS, composite tenant foreign keys, transactional RPCs, and 8 private Storage buckets.
- Added 4 Supabase Edge Functions for Razorpay subscription billing & idempotent webhooks.
- Built 3 portals (Supplier Business Portal, Mobile-First Multi-Supplier Buyer Portal, Platform Super Admin) + Public Marketing Landing Page & PWA.
- Added A4 PDF generation (Tax Invoice, Delivery Challan, Payment Receipt, Ledger Statement), ExcelJS export with formula-injection protection, and Tally XML voucher export.
- Added 20 automated Vitest unit/business rule tests (covering 25 mandatory scenarios) and Playwright E2E browser journeys.

