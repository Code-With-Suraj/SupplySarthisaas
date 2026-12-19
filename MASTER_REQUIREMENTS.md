# SupplySarthi 2.0 — Master Requirements Specification

**Parent Brand:** Suraj Automation  
**Tagline:** Smart Orders. Better Distribution. Faster Collections.  
**Product Type:** Multi-Tenant B2B Supply Chain Management, Distribution Management, Customer Ordering, Billing and Receivables SaaS Platform  
**Locale:** India | **Currency:** INR (₹) | **Timezone:** Asia/Kolkata | **Date Format:** DD-MM-YYYY | **FY:** April–March | **Numbering:** Indian Numbering System (e.g., ₹1,25,000.00)

---

## 1. Architecture & Multi-Tenancy
- **Stack:** React.js + TypeScript (strict), Vite, Tailwind CSS, shadcn/ui, Lucide React, React Router, TanStack Query, Zustand, React Hook Form, Zod, TanStack Table, Recharts, date-fns, @react-pdf/renderer (or equivalent), ExcelJS.
- **Backend:** Supabase (PostgreSQL, Auth, Storage, Edge Functions, RPC, RLS, Realtime).
- **Testing:** Vitest, React Testing Library, Playwright, PostgreSQL/RLS integration tests.
- **Multi-Tenancy:** Single shared schema with `tenant_id` (non-null UUID) on all tenant-owned tables, composite tenant-safe foreign keys, strict PostgreSQL Row Level Security (RLS), and backend permission checks.
- **Three Portals:**
  1. **Platform Super Admin** (`/platform/*`) — Suraj Automation SaaS management.
  2. **Supplier Business Portal** (`/app/*`) — Supplier owners, managers, accountants, operators, delivery staff.
  3. **Customer Ordering Portal** (`/buyer/*`) — Multi-supplier B2B buyers with supplier switching and site-level access.
  4. **Public Marketing Site & PWA** (`/*`) — Landing page, pricing, legal drafts, login, onboarding, installable PWA.

## 2. Core Business Modules
1. **Authentication & RBAC:** Supabase Auth, workspace switcher, Platform/Supplier/Customer roles, granular permission matrix, invitation acceptance.
2. **Self-Service Onboarding:** 7-step atomic wizard (Account, Business Details/GSTIN, Branding, Billing Config, Product Setup, Customer Setup, Activation with 14-day trial).
3. **Supplier Dashboard:** KPIs, charts (Sales/Order/Collection trends, Top Products/Customers, Ageing), quick actions, recent activity, date-range filters.
4. **Product Management:** SKU/Code, Category, Brand, HSN/SAC, GST Rate, Units (KG, GM, PCS, BOX, PACKET, LTR, BAG, DOZEN, CRATE, BOTTLE), fractional quantities, MOQ/increment/max, image upload, archive without breaking history, bulk import/price update.
5. **Customer & Site Management:** Customer master, opening balance, credit limit/period, billing frequency (Daily/Monthly/Manual), multiple delivery sites, site-specific instructions & discounts, offline customer creation + later secure invitation linking (Email, Link, WhatsApp share, QR).
6. **Dynamic Pricing & Discounts:** 3-level priority (Site Price > Customer Price > Default Price), effective dates, bulk Excel-like price grid, category/percentage/fixed updates, historical snapshots. Site discount overrides customer discount (no stacking unless configured).
7. **Credit Limit Engine:** `Available Credit = Credit Limit - Outstanding Receivables - Reserved Credit (unbilled open orders)`. Transactional row locking (`place_order()`), credit override with audit, release on cancel/reject, conversion to invoice outstanding without double counting.
8. **Customer Ordering Portal:** Mobile-first bottom nav, supplier switcher (independent carts, prices, sites, credit), quick order table, repeat last order, favorites, offline cart drafts (scoped by account+tenant+customer).
9. **Order Management:** Atomic `place_order()`, idempotency keys, `ORD-YYYY-YY-NNNNNN` numbering, statuses (Draft, Pending, Accepted, Rejected, Processing, Partially Delivered, Delivered, Cancelled, Closed), separate billing/payment statuses.
10. **Demand Planning & Procurement:** Consolidate customer orders by product/date/site/category, exclude cancelled/rejected, print & Excel/WhatsApp export.
11. **Delivery Management & Challans:** Partial/short deliveries, multiple deliveries per order, delivery assignment, POD, `DC-YYYY-YY-NNNNNN` challans (with/without rates, A4 PDF).
12. **Delivered Product Rate Management:** Pre-invoicing rate revision on unbilled deliveries with audit trail while preserving original order rate and posted invoices.
13. **GST & Invoicing:** Daily, Monthly Consolidated, Individual/Selected Deliveries, Customer/Site-wise. Preserve distinct rates per line. CGST+SGST (intra-state) vs IGST (inter-state), Tax Inclusive/Exclusive, Bill of Supply for non-GST, `INV-YYZZ-NNNNNN`, immutable posted snapshots, A4 PDF, duplicate billing prevention.
14. **Payments, Ledger & Ageing:** Cash/UPI/Bank/NEFT/RTGS/IMPS/Cheque, full/partial/advance/multi-invoice/auto-FIFO/manual allocation, payment reversal, atomic ledger posting (`Opening + Debit - Credit`), deterministic running balance, ageing buckets (Not Due, Due Today, 1-30, 31-60, 61-90, >90 days), WhatsApp/Email reminders.
15. **Credit Notes, Debit Notes & Complaints:** Customer complaint submission with image evidence, supplier review/approval, atomic credit note generation preventing duplicate/excess claims, independent numbering.
16. **Reports & Exports:** 25 business reports with filters, pagination, ExcelJS export (formula-injection protected), PDF/print, Tally XML export (Sales, Receipt, Credit Note, Debit Note vouchers with configurable ledger mapping).
17. **Excel Import Engine:** Template download, upload, column mapping, validation, duplicate handling (Skip/Update/Reject), error report.
18. **Subscriptions & Razorpay:** 14-day Free Trial, Starter (₹499/mo, ₹4,999/yr), Growth (₹999/mo, ₹9,999/yr), Business (₹1,999/mo, ₹19,999/yr). Backend usage limit enforcement, Edge Functions (`create-payment-order`, `verify-payment`, `razorpay-webhook`, `reconcile-payment`), idempotent webhook handling.
19. **Platform Super Admin:** SaaS KPIs (MRR, ARR, churn, trial conversion), tenant/subscription/plan/payment/trial/announcement/audit management.
20. **Notifications & Settings:** In-app notification center, email/WhatsApp adapters, configurable order cut-off times, working days/holidays, document sequences.

