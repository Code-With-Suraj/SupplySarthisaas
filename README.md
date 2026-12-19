# SupplySarthi 2.0

**Smart Orders. Better Distribution. Faster Collections.**  
A Multi-Tenant B2B Supply Chain Management, Customer Ordering, GST Billing, and Receivables SaaS Platform by **Suraj Automation**.

## Key Portals
- **Public Marketing & Onboarding:** `/`, `/onboarding`, `/login`
- **Supplier Business Portal:** `/app/*` (Dashboard, Orders, Demand Planning, Deliveries, Challans, Delivered Pricing, Products, Customers, Sites, 3-Level Pricing, GST Invoices, Payments, Ledger, Ageing, Credit/Debit Notes, Complaints, 25 Reports, Tally XML, Staff RBAC, Subscriptions, Settings)
- **Customer Ordering Portal:** `/buyer/*` (Multi-Supplier Switcher, Site Selector, Quick Order Catalogue, Independent Carts, Orders, Invoices, Complaints)
- **Platform Super Admin:** `/platform/*` (SaaS KPIs, Tenants & Trials, Plans & Pricing, Audit Logs)

## Local Development
```bash
npm install --legacy-peer-deps
npm run dev
```

## Verification Scripts
- `npm run typecheck` — TypeScript strict compilation
- `npm run lint` — ESLint
- `npm run test` — Vitest automated business & security tests
- `npm run test:e2e` — Playwright end-to-end browser journeys
- `npm run build` — Production build

