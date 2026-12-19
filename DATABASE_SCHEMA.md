# Database Schema — SupplySarthi 2.0 (PostgreSQL + Supabase)

All migrations are located in [`supabase/migrations/`](file:///g:/My%20Drive/Web%20Dep/Projects/Supplysarthi/supabase/migrations).

## Precision & Multi-Tenancy Standards
- **Primary Keys:** Non-null `UUID` (`uuid_generate_v4()`).
- **Multi-Tenant Isolation:** Every tenant-owned table includes `tenant_id UUID NOT NULL REFERENCES tenants(id)` with composite foreign keys `(tenant_id, id)`.
- **Financial Precision:** Money `NUMERIC(18,2)`, Quantity `NUMERIC(18,4)`, Rate `NUMERIC(18,4)`, Percentage `NUMERIC(7,4)`.

## Migration Files
1. `202612180001_extensions_and_platform.sql` — `profiles`, `platform_roles`, `platform_settings`, `plans`, `plan_features`, `tenants`, `permissions`, `roles`, `role_permissions`, `tenant_members`, `invitations`, `audit_logs`, `notifications`.
2. `202612180002_customer_and_master.sql` — `buyer_organizations`, `buyer_members`, `supplier_customers`, `customer_sites`, `buyer_site_permissions`, `business_settings`, `categories`, `brands`, `units`, `tax_rates`, `products`, `product_images`, `customer_prices`, `site_prices`, `price_history`, `discount_rules`, `document_sequences`, `payment_methods`.
3. `202612180003_orders_and_deliveries.sql` — `carts`, `cart_items`, `orders`, `order_items`, `order_status_history`, `delivery_assignments`, `deliveries`, `delivery_items`, `delivery_challans`, `delivered_rate_adjustments`.
4. `202612180004_accounting_and_complaints.sql` — `financial_years`, `accounting_periods`, `invoices`, `invoice_items`, `invoice_delivery_allocations`, `payments`, `payment_allocations`, `ledger_entries`, `credit_notes`, `credit_note_items`, `debit_notes`, `debit_note_items`, `issues`, `issue_items`, `issue_attachments`, `issue_logs`.
5. `202612180005_subscriptions_and_system.sql` — `subscriptions`, `subscription_payment_orders`, `subscription_payments`, `payment_events`, `usage_counters`, `subscription_history`, `import_jobs`, `export_jobs`, `integration_settings`, `notification_logs`, `idempotency_keys`, `background_jobs`, `platform_announcements`, `support_tickets`.
6. `202612180006_rls_helpers_and_policies.sql` — Non-recursive `SECURITY DEFINER` authorization helpers & RLS policies on all 70+ tables.
7. `202612180007_rpc_functions.sql` — `next_document_number`, `get_effective_product_price`, `get_customer_credit_summary`, `onboard_supplier_tenant`, `place_order`, `approve_complaint_with_credit_note`.
8. `202612180008_storage_buckets.sql` — 8 private Supabase Storage buckets with tenant-isolated folder policies.
9. `202612180009_billing_and_payment_rpcs.sql` — `record_delivery`, `generate_invoice`, `record_payment`, `reverse_payment`.

