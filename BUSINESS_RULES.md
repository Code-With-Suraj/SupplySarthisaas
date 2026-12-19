# Business Rules — SupplySarthi 2.0

1. **Dynamic Pricing Hierarchy:** `Site Price (Priority 1) > Customer Price (Priority 2) > Default Product Price (Priority 3)`. Authoritative rates are always resolved on the backend.
2. **Discount Priority:** Site-specific discount overrides customer-level discount. Discounts do not stack unless explicitly configured.
3. **Credit Limit Engine:** `Available Credit = Credit Limit - Outstanding Receivables - Reserved Credit (unbilled open orders)`. Order placement locks the customer row (`FOR UPDATE`) to prevent concurrent overspending. Reserved credit is released upon rejection/cancellation or converted to invoice outstanding upon billing without double counting.
4. **GST Calculation:** Intra-state (`supplier.state_code === customer.state_code`) splits GST equally into CGST + SGST; Inter-state applies IGST. Unregistered suppliers generate `Bill of Supply` with 0% GST.
5. **Duplicate Billing Prevention:** `invoice_delivery_allocations` enforces `UNIQUE (tenant_id, delivery_item_id)` so delivered quantities can never be invoiced twice.
6. **Customer Ledger:** Immutable append-only entries. `Closing Balance = Opening Balance + Total Debit - Total Credit`. Payments & Credit Notes decrease receivables; Invoices & Debit Notes increase receivables. Reversals create counter-entries.
7. **Complaint Credit Notes:** Claimed quantities cannot exceed delivered quantities; duplicate credit note generation for the same complaint is blocked.
8. **Multi-Supplier Buyer Isolation:** Carts are scoped by `(user_id, tenant_id, customer_id)`. Switching suppliers isolates prices, sites, credit, and cart state.

