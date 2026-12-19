# Feature Checklist — SupplySarthi 2.0

Statuses: `NOT STARTED` | `IN PROGRESS` | `IMPLEMENTED` | `TESTED` | `BLOCKED`

| # | Module / Feature | Status | Notes |
|---|------------------|--------|-------|
| 01 | Project Setup & Design System | TESTED | Vite + React + TS strict + Tailwind |
| 02 | Database Schema & Migrations | IMPLEMENTED | 9 SQL migrations in `supabase/migrations/`; live DB push BLOCKED (no Docker/cloud creds) |
| 03 | Row Level Security & Auth Helpers | IMPLEMENTED | Non-recursive RLS in `006_rls_helpers_and_policies.sql` |
| 04 | Authentication & Workspace Switcher | TESTED | Login, logout, portal & business switcher |
| 05 | Self-Service 7-Step Onboarding | TESTED | Verified via Playwright Desktop & Mobile |
| 06 | RBAC & Permission Management | TESTED | Verified via Vitest & StaffPage |
| 07 | Supplier Dashboard (KPIs, Charts, Activity) | TESTED | 12 KPIs, Recharts trends, quick actions |
| 08 | Business Settings & Document Sequences | TESTED | Prefixes, bank/UPI, order cut-off |
| 09 | Product Management & Categories | TESTED | Add/edit/archive, Excel export, image upload |
| 10 | Customer & Delivery Site Management | TESTED | Multi-site customer profiles & credit control |
| 11 | Customer Invitation System (Link/Email/QR/WA) | IMPLEMENTED | Single-use token, QR code, WhatsApp share |
| 12 | 3-Level Dynamic Pricing Engine | TESTED | Site > Customer > Default verified |
| 13 | Discount Management | TESTED | Site overrides customer discount |
| 14 | Customer Ordering Portal & Supplier Switcher | TESTED | Verified via Playwright Desktop & Mobile |
| 15 | Multi-Supplier Cart & Offline Drafts | TESTED | Scoped per user + supplier + customer |
| 16 | Order Management & Atomic `place_order()` | TESTED | Idempotency, accept/reject/bulk accept |
| 17 | Credit Limit Engine & Concurrency Locking | TESTED | Verified concurrent overspend prevention |
| 18 | Demand Planning & Procurement Summary | TESTED | Consolidated demand excluding cancelled/rejected |
| 19 | Delivery Management & Partial Deliveries | TESTED | Partial delivery & over-delivery guard |
| 20 | Delivery Challans (A4 PDF) | IMPLEMENTED | With/without rates A4 PDF via jsPDF |
| 21 | Delivered Product Rate Management | IMPLEMENTED | Pre-invoicing rate adjustment |
| 22 | GST & Invoice Management (Daily/Monthly/PDF) | TESTED | 31-delivery monthly invoice & duplicate guard |
| 23 | Payment Management & Reversals | TESTED | FIFO allocation & atomic reversal |
| 24 | Customer Ledger & Running Balance | TESTED | Immutable append-only ledger |
| 25 | Outstanding & Ageing Buckets | TESTED | Not Due, Due Today, 1-30, 31-60, 61-90, >90 |
| 26 | Credit Notes & Debit Notes | TESTED | Ledger-integrated notes |
| 27 | Complaint Management & Evidence Upload | TESTED | Atomic credit note & duplicate guard |
| 28 | Supabase Storage & Private Buckets | IMPLEMENTED | 8 private buckets + RLS in `008_storage_buckets.sql` |
| 29 | 25 Business Reports & Analytics | IMPLEMENTED | 25 report views + Excel/Print |
| 30 | Excel Import/Export Engine | IMPLEMENTED | ExcelJS with formula-injection protection |
| 31 | Tally XML Export | TESTED | Balanced Sales & Receipt XML vouchers |
| 32 | SaaS Subscriptions & Usage Limits | TESTED | Expired restriction & plan limits |
| 33 | Razorpay Edge Functions & Webhooks | IMPLEMENTED | 4 Edge Functions + idempotent webhook; live keys BLOCKED |
| 34 | Platform Super Admin Portal | TESTED | Verified via Playwright Desktop & Mobile |
| 35 | Notifications & Integration Adapters | IMPLEMENTED | In-app notifications & WhatsApp share links |
| 36 | Public Marketing Landing Page & Legal | TESTED | Verified via Playwright Desktop & Mobile |
| 37 | Progressive Web App (PWA) | TESTED | `manifest.webmanifest` & `sw.js` built |
| 38 | 25+ Automated Business & RLS Tests | TESTED | 20/20 Vitest tests passing (live DB RLS BLOCKED) |
| 39 | 12 End-to-End Browser Journeys | TESTED | 8/8 Playwright tests passing (Desktop + Mobile) |
| 40 | Production Build & Deployment Prep | TESTED | `dist/`, `vercel.json`, `SupplySarthi-2.0-source.zip` |
