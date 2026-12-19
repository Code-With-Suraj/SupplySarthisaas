# Security Architecture — SupplySarthi 2.0

- **Row Level Security (RLS):** Enabled on all 70+ PostgreSQL tables in `202612180006_rls_helpers_and_policies.sql`.
- **Authorization Helpers:** `is_platform_admin()`, `is_super_admin()`, `is_tenant_member()`, `has_tenant_permission()`, `is_buyer_for_customer()`, `has_site_access()`, `is_tenant_subscription_active()` — implemented as `SECURITY DEFINER` functions with `SET search_path = public, auth`.
- **Privilege Escalation Prevention:** Direct `INSERT`/`UPDATE`/`DELETE` on `platform_roles`, `subscriptions`, `ledger_entries`, `audit_logs`, `document_sequences`, and `payment_events` are restricted; mutations execute via authorized RPCs or protected Edge Functions.
- **Storage Isolation:** All 8 Storage buckets are private (`public = FALSE`) and enforce `(storage.foldername(name))[1]::UUID` tenant membership checks.
- **Spreadsheet Formula Injection Protection:** Exported cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` are escaped with a leading `'`.
- **Offline PWA Cache Safety:** Service Worker excludes `/rest/v1/*`, `/auth/v1/*`, and `/functions/v1/*` from shared caches.

