# AGENTS.md — SupplySarthi 2.0 Engineering Conventions

## Project Overview
SupplySarthi 2.0 is a Multi-Tenant B2B Supply Chain, Distribution, Ordering, GST Billing, and Receivables SaaS Platform for India, built by Suraj Automation.

## Environment Notes (Windows)
- Shell: Windows PowerShell 5.1. Use `npm.cmd` and `npx.cmd` instead of `npm`/`npx` if `.ps1` execution policy blocks scripts.
- Use forward slashes in markdown `file://` links.
- Never commit `.env`, `.env.local`, or test credential files to git.

## Architecture Rules
1. **Strict TypeScript:** `strict: true`, no `any` escapes, no `@ts-ignore`.
2. **Multi-Tenant Security:** Every tenant-owned table has `tenant_id UUID NOT NULL`. Never trust client-supplied `tenant_id` without RLS and membership verification.
3. **Financial Precision:** Money `NUMERIC(18,2)`, Quantity `NUMERIC(18,4)`, Rate `NUMERIC(18,4)`, Percentage `NUMERIC(7,4)`. All authoritative pricing, discounts, GST, credit checks, and ledger postings run in PostgreSQL RPCs / transactions.
4. **No Fake Successes:** Never mock away failed tests or claim unverified integrations. Mark external-credential-dependent items as `BLOCKED` with exact reasons if credentials are absent.
5. **Indian Formatting:** Currency `₹` with Indian numbering (`en-IN`, e.g., `₹1,25,000.00`), dates `DD-MM-YYYY`, timezone `Asia/Kolkata`, FY April–March.
6. **Code Organization:** Feature-based folders under `src/features/`, `src/buyer/`, `src/platform/`, `src/marketing/`. Keep business logic/services separate from UI components.

## Verification Commands
- `npm.cmd run typecheck` — TypeScript check
- `npm.cmd run lint` — ESLint
- `npm.cmd run test` — Vitest unit & integration tests
- `npm.cmd run test:e2e` — Playwright browser E2E tests
- `npm.cmd run build` — Vite production build
- `npm.cmd run verify` — Full verification suite

