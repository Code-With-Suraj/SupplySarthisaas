export type UnitCode =
  | 'KG'
  | 'GM'
  | 'PCS'
  | 'BOX'
  | 'PACKET'
  | 'LTR'
  | 'BAG'
  | 'DOZEN'
  | 'CRATE'
  | 'BOTTLE';

export type TenantRole =
  | 'owner'
  | 'admin'
  | 'sales_manager'
  | 'accountant'
  | 'order_operator'
  | 'dispatch_executive'
  | 'delivery_staff'
  | 'read_only';

export type BuyerRole =
  | 'customer_owner'
  | 'purchase_manager'
  | 'site_manager'
  | 'accounts_viewer'
  | 'order_entry_user';

export type PlatformRole = 'super_admin' | 'support_executive' | 'billing_manager';

export type OrderStatus =
  | 'draft'
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'processing'
  | 'partially_delivered'
  | 'delivered'
  | 'cancelled'
  | 'closed';

export type BillingStatus = 'unbilled' | 'partially_billed' | 'billed';
export type PaymentStatus = 'unpaid' | 'partially_paid' | 'paid';
export type SubscriptionStatus = 'trial' | 'active' | 'past_due' | 'expired' | 'suspended' | 'cancelled';
export type PlanCode = 'trial' | 'starter' | 'growth' | 'business';

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  mobile: string;
  is_suspended: boolean;
  preferred_language: 'en' | 'hi';
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  business_type: string;
  business_description?: string;
  owner_name: string;
  owner_user_id: string;
  gst_registered: boolean;
  gstin: string;
  pan?: string;
  address: string;
  state: string;
  state_code: string;
  city: string;
  pin_code: string;
  email: string;
  mobile: string;
  logo_url?: string;
  signature_url?: string;
  status: 'active' | 'suspended' | 'archived';
  created_at: string;
}

export interface TenantMember {
  id: string;
  tenant_id: string;
  user_id: string;
  full_name: string;
  email: string;
  role_code: TenantRole;
  designation: string;
  is_active: boolean;
  custom_permissions?: string[];
}

export interface BusinessRegistrations {
  fssai_no?: string;
  udyam_no?: string;
  cin_no?: string;
  trade_license_no?: string;
  drug_license_no?: string;
  iec_code?: string;
  website?: string;
}

export interface DocumentBrandingConfig {
  logo_url?: string;
  signature_url?: string;
  accent_color?: string;
  tagline?: string;
  footer_note?: string;
}

export interface BusinessSettings {
  tenant_id: string;
  financial_year_start_month: number;
  tax_inclusive_pricing: boolean;
  invoice_prefix: string;
  order_prefix: string;
  challan_prefix: string;
  receipt_prefix: string;
  credit_note_prefix: string;
  debit_note_prefix: string;
  starting_doc_number: number;
  default_payment_terms: string;
  default_credit_period_days: number;
  bank_name: string;
  bank_account_no: string;
  bank_ifsc: string;
  bank_branch: string;
  upi_id: string;
  invoice_footer: string;
  terms_and_conditions: string;
  registrations?: BusinessRegistrations;
  document_branding?: DocumentBrandingConfig;
  order_cutoff_time: string;
  /** Minutes after order creation during which buyers can edit/delete same-day delivery orders. Default: 30. 0 disables. */
  buyer_same_day_edit_window_minutes?: number;
  /** Minutes after order creation during which buyers can edit/delete next-day or later delivery orders. Default: 120 (2 hours). 0 disables. */
  buyer_future_edit_window_minutes?: number;
  working_days: string[];
  tally_config: {
    salesLedger: string;
    cgstLedger: string;
    sgstLedger: string;
    igstLedger: string;
    bankLedger: string;
    cashLedger: string;
  };
}

export interface Category {
  id: string;
  tenant_id: string;
  name: string;
  description?: string;
  sort_order: number;
  is_active: boolean;
}

export interface Product {
  id: string;
  tenant_id: string;
  product_code: string;
  sku: string;
  name: string;
  category_id: string;
  category_name?: string;
  brand?: string;
  description?: string;
  unit_code: UnitCode;
  hsn_sac_code: string;
  gst_rate_pct: number;
  default_selling_price: number;
  min_order_qty: number;
  qty_increment: number;
  max_order_qty?: number;
  is_available: boolean;
  is_archived: boolean;
  primary_image_path?: string;
  image_url?: string;
  updated_at: string;
}

export interface SupplierCustomer {
  id: string;
  tenant_id: string;
  buyer_org_id?: string;
  customer_code: string;
  business_name: string;
  contact_person: string;
  mobile: string;
  email: string;
  gstin?: string;
  billing_address: string;
  state: string;
  state_code: string;
  city: string;
  pin_code: string;
  opening_balance: number;
  opening_balance_type: 'debit' | 'credit';
  credit_limit_enabled: boolean;
  credit_limit: number;
  credit_period_days: number;
  default_discount_pct: number;
  payment_terms: string;
  billing_frequency: 'daily' | 'monthly' | 'manual';
  status: 'active' | 'inactive' | 'blocked';
  /** Controlled solely by the buyer from their portal. When false on a portal-linked customer, suppliers cannot place orders on their behalf. */
  allow_supplier_order_entry?: boolean;
  supplier_order_permission_updated_at?: string | null;
  supplier_order_permission_updated_by?: string | null;
  /** Controlled by supplier via Smart Payment Recovery (Growth & Business only). Blocks new orders when true. */
  orders_paused?: boolean;
  orders_paused_reason?: string | null;
  orders_paused_at?: string | null;
  orders_paused_by?: string | null;
  auto_pause_exempt?: boolean;
  created_at: string;
}

export interface CustomerSite {
  id: string;
  tenant_id: string;
  customer_id: string;
  site_code: string;
  site_name: string;
  address: string;
  state: string;
  state_code: string;
  city: string;
  pin_code: string;
  contact_person: string;
  mobile: string;
  email?: string;
  delivery_instructions?: string;
  gstin?: string;
  site_discount_pct?: number | null;
  status: 'active' | 'inactive';
}

export interface CustomerPrice {
  id: string;
  tenant_id: string;
  customer_id: string;
  product_id: string;
  rate: number;
  effective_from: string;
  effective_to?: string;
  is_active: boolean;
  updated_at: string;
}

export interface SitePrice {
  id: string;
  tenant_id: string;
  customer_id: string;
  site_id: string;
  product_id: string;
  rate: number;
  effective_from: string;
  effective_to?: string;
  is_active: boolean;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  tenant_id: string;
  order_id: string;
  product_id: string;
  product_name_snapshot: string;
  unit_code: UnitCode;
  hsn_sac_code?: string;
  gst_rate_pct: number;
  ordered_qty: number;
  delivered_qty: number;
  dispatched_qty?: number;
  returned_qty?: number;
  wastage_qty?: number;
  unit_rate: number;
  rate_source: 'site' | 'customer' | 'default';
  line_subtotal: number;
  line_discount: number;
  line_taxable: number;
  line_tax: number;
  line_total: number;
  approval_status?: 'pending' | 'approved' | 'rejected';
  rejection_reason?: string;
}

export interface Order {
  id: string;
  tenant_id: string;
  order_number: string;
  order_date: string;
  delivery_date: string;
  customer_id: string;
  site_id: string;
  status: OrderStatus;
  billing_status: BillingStatus;
  payment_status: PaymentStatus;
  source: 'customer_portal' | 'supplier_admin' | 'sales_employee' | 'purchase_manager';
  subtotal_amount: number;
  discount_pct: number;
  discount_amount: number;
  discount_source: string;
  taxable_amount: number;
  tax_amount: number;
  total_amount: number;
  reserved_credit_amount: number;
  credit_override: boolean;
  credit_override_reason?: string;
  rejection_reason?: string;
  remarks?: string;
  assigned_staff_id?: string;
  idempotency_key?: string;
  created_at: string;
  /** Full ISO timestamp of order creation used for exact edit/delete time-window checks. */
  created_at_iso?: string;
  created_by: string;
  items: OrderItem[];
}

export interface DeliveryItem {
  id: string;
  tenant_id: string;
  delivery_id: string;
  order_item_id: string;
  product_id: string;
  product_name: string;
  unit_code: UnitCode;
  delivered_qty: number;
  billed_qty: number;
  dispatched_qty?: number;
  pending_return_qty?: number;
  returned_qty?: number;
  wastage_qty?: number;
  return_verification_status?: 'none' | 'pending' | 'verified';
  return_verified_by?: string;
  return_verified_at?: string;
  return_remarks?: string;
  original_rate: number;
  billing_rate: number;
  gst_rate_pct: number;
}

export interface Delivery {
  id: string;
  tenant_id: string;
  order_id: string;
  order_number: string;
  customer_id: string;
  site_id: string;
  delivery_date: string;
  delivered_at: string;
  delivered_by: string;
  receiver_name?: string;
  remarks?: string;
  pod_confirmed?: boolean;
  pod_signature_name?: string;
  pod_photo_url?: string;
  pod_captured_at?: string;
  billing_status: BillingStatus;
  challan_number?: string;
  challan_show_rates?: boolean;
  idempotency_key?: string;
  items: DeliveryItem[];
}

export interface InvoiceItem {
  id: string;
  product_id?: string;
  product_name: string;
  hsn_sac_code?: string;
  unit_code: UnitCode;
  quantity: number;
  rate: number;
  gross_amount: number;
  discount_amount: number;
  taxable_amount: number;
  gst_rate_pct: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  line_total: number;
  challan_ref?: string;
  delivery_date?: string;
}

export interface Invoice {
  id: string;
  tenant_id: string;
  invoice_number: string;
  invoice_type: 'tax_invoice' | 'bill_of_supply';
  billing_mode: 'daily' | 'monthly_consolidated' | 'individual_delivery' | 'selected_deliveries';
  invoice_date: string;
  due_date: string;
  customer_id: string;
  site_id?: string;
  place_of_supply_state: string;
  place_of_supply_code: string;
  is_inter_state: boolean;
  status: 'draft' | 'posted' | 'partially_paid' | 'paid' | 'overdue' | 'reversed';
  subtotal_amount: number;
  discount_amount: number;
  taxable_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  round_off: number;
  grand_total: number;
  paid_amount: number;
  outstanding_amount: number;
  delivery_ids: string[];
  remarks?: string;
  created_at: string;
  items: InvoiceItem[];
}

export interface PaymentAllocation {
  invoice_id: string;
  invoice_number: string;
  allocated_amount: number;
  is_reversed: boolean;
}

export type ChequeStatus = 'in_hand' | 'deposited' | 'cleared' | 'bounced' | 'cancelled';

export interface Payment {
  id: string;
  tenant_id: string;
  receipt_number: string;
  customer_id: string;
  payment_date: string;
  payment_mode: 'cash' | 'upi' | 'bank_transfer' | 'neft' | 'rtgs' | 'imps' | 'cheque' | 'other';
  amount: number;
  allocated_amount: number;
  unallocated_amount: number;
  reference_number?: string;
  bank_name?: string;
  remarks?: string;
  status: 'posted' | 'reversed';
  idempotency_key?: string;
  reversed_at?: string;
  reversal_reason?: string;
  allocations: PaymentAllocation[];
  created_at: string;
  // Accounting-standard Cheque / PDC tracking fields (when payment_mode === 'cheque')
  cheque_number?: string;
  cheque_date?: string;
  cheque_branch?: string;
  cheque_ifsc?: string;
  drawer_name?: string;
  is_pdc?: boolean;
  cheque_status?: ChequeStatus;
  deposit_bank?: string;
  deposit_date?: string;
  clearance_date?: string;
  bounce_date?: string;
  bounce_reason?: string;
  bounce_charges?: number;
}

export interface LedgerEntry {
  id: string;
  tenant_id: string;
  customer_id: string;
  entry_date: string;
  doc_type: 'opening_balance' | 'invoice' | 'payment' | 'credit_note' | 'debit_note' | 'adjustment' | 'reversal';
  doc_id?: string;
  doc_number: string;
  particulars: string;
  debit: number;
  credit: number;
  created_at: string;
}

export type AccountingReasonCode =
  | '01_sales_return'
  | '02_post_sale_discount'
  | '03_deficiency_in_services'
  | '04_invoice_correction'
  | '05_change_in_pos'
  | '06_quality_defect'
  | '07_short_quantity'
  | 'other';

export interface CreditNote {
  id: string;
  tenant_id: string;
  credit_note_number: string;
  customer_id: string;
  invoice_id?: string;
  issue_id?: string;
  note_date: string;
  reason: string;
  original_invoice_number?: string;
  original_invoice_date?: string;
  accounting_reason_code?: AccountingReasonCode;
  is_inter_state?: boolean;
  cgst_amount?: number;
  sgst_amount?: number;
  igst_amount?: number;
  subtotal_amount: number;
  tax_amount: number;
  total_amount: number;
  status: 'draft' | 'posted' | 'reversed';
  remarks?: string;
  created_at: string;
}

export interface DebitNote {
  id: string;
  tenant_id: string;
  debit_note_number: string;
  customer_id: string;
  invoice_id?: string;
  note_date: string;
  reason: string;
  subtotal_amount: number;
  tax_amount: number;
  total_amount: number;
  status: 'draft' | 'posted' | 'reversed';
  remarks?: string;
  created_at: string;
}

export interface IssueItem {
  id: string;
  product_id?: string;
  product_name: string;
  description?: string;
  hsn_sac_code?: string;
  unit_code?: string;
  delivery_item_id?: string;
  claimed_qty: number;
  approved_qty: number;
  unit_rate: number;
  gst_rate_pct: number;
  taxable_amount?: number;
  tax_amount?: number;
  line_total?: number;
}

export interface Issue {
  id: string;
  tenant_id: string;
  issue_number: string;
  issue_type?: 'order_linked' | 'standalone';
  customer_id: string;
  order_id?: string;
  order_number?: string;
  delivery_id?: string;
  invoice_id?: string;
  reference_invoice_number?: string;
  reference_invoice_date?: string;
  accounting_reason_code?: AccountingReasonCode;
  is_inter_state?: boolean;
  place_of_supply_code?: string;
  claimed_subtotal?: number;
  claimed_tax_amount?: number;
  claimed_total_amount?: number;
  cgst_amount?: number;
  sgst_amount?: number;
  igst_amount?: number;
  category: 'damaged_product' | 'missing_product' | 'wrong_product' | 'short_quantity' | 'poor_quality' | 'pricing_issue' | 'other';
  status: 'open' | 'under_review' | 'information_required' | 'approved' | 'partially_approved' | 'rejected' | 'resolved' | 'closed';
  description: string;
  supplier_remarks?: string;
  approved_credit_amount: number;
  credit_note_id?: string;
  evidence_urls: string[];
  items: IssueItem[];
  created_at: string;
}

export type PlanFeatureKey =
  | 'digital_pod'
  | 'procurement_stock'
  | 'inventory_control'
  | 'site_wise_pricing'
  | 'tally_export'
  | 'cheque_tracking'
  | 'advanced_analytics'
  | 'audit_logs';

export interface PlanFeatureFlags {
  digital_pod: boolean;
  procurement_stock: boolean;
  inventory_control: boolean;
  site_wise_pricing: boolean;
  tally_export: boolean;
  cheque_tracking: boolean;
  advanced_analytics: boolean;
  audit_logs: boolean;
}

export interface Plan {
  id: string;
  code: PlanCode;
  name: string;
  description: string;
  monthly_price: number;
  yearly_price: number;
  trial_days: number;
  grace_period_days: number;
  max_customers: number;
  max_monthly_orders: number;
  max_staff_seats: number;
  is_active: boolean;
  features?: Partial<PlanFeatureFlags>;
}

export interface Subscription {
  id: string;
  tenant_id: string;
  plan_code: PlanCode;
  billing_cycle: 'trial' | 'monthly' | 'yearly';
  status: SubscriptionStatus;
  trial_ends_at: string;
  current_period_end: string;
  grace_period_ends_at?: string;
}

export interface Invitation {
  id: string;
  tenant_id: string;
  customer_id: string;
  customer_name: string;
  email?: string;
  mobile?: string;
  token: string;
  status: 'pending' | 'accepted' | 'revoked' | 'expired';
  expires_at: string;
  created_at: string;
}

export interface AppNotification {
  id: string;
  tenant_id?: string;
  user_id: string;
  event_type: string;
  title: string;
  body: string;
  link?: string;
  is_read: boolean;
  created_at: string;
}

export interface AuditLog {
  id: string;
  tenant_id?: string;
  actor_name: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Purchase & Inventory Modules (Supplier Operations)
// ---------------------------------------------------------------------------

export interface Vendor {
  id: string;
  tenant_id: string;
  vendor_code: string;
  business_name: string;
  contact_person: string;
  mobile: string;
  email?: string;
  gstin?: string;
  address: string;
  city: string;
  state: string;
  state_code: string;
  pin_code: string;
  payment_terms: string;
  credit_period_days: number;
  bank_details?: string;
  status: 'active' | 'inactive';
  created_at: string;
}

export type PurchaseOrderStatus = 'draft' | 'ordered' | 'partially_received' | 'received' | 'cancelled';

export interface PurchaseOrderItem {
  id: string;
  product_id: string;
  product_name: string;
  unit_code: UnitCode;
  hsn_sac_code?: string;
  ordered_qty: number;
  received_qty: number;
  unit_rate: number;
  gst_rate_pct: number;
  taxable_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  line_total: number;
}

export interface PurchaseOrder {
  id: string;
  tenant_id: string;
  po_number: string;
  vendor_id: string;
  po_date: string;
  expected_date: string;
  status: PurchaseOrderStatus;
  is_inter_state: boolean;
  subtotal_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  tax_amount: number;
  grand_total: number;
  remarks?: string;
  items: PurchaseOrderItem[];
  pdf_download_count?: number;
  last_printed_at?: string;
  shared_with_vendor_at?: string;
  created_at: string;
}

export interface GoodsReceiptItem {
  id: string;
  po_item_id: string;
  product_id: string;
  product_name: string;
  unit_code: UnitCode;
  received_qty: number;
  unit_rate: number;
  batch_number?: string;
  expiry_date?: string;
}

export interface GoodsReceipt {
  id: string;
  tenant_id: string;
  grn_number: string;
  po_id: string;
  po_number: string;
  vendor_id: string;
  vendor_bill_number?: string;
  received_date: string;
  warehouse_location: string;
  remarks?: string;
  total_value: number;
  items: GoodsReceiptItem[];
  created_at: string;
}

export type StockMovementType =
  | 'opening_stock'
  | 'purchase_inward'
  | 'sales_outward'
  | 'warehouse_dispatch_out'
  | 'return_in_warehouse'
  | 'adjustment_in'
  | 'adjustment_out'
  | 'wastage'
  | 'return_in';

export interface InventoryItem {
  id: string;
  tenant_id: string;
  product_id: string;
  stock_qty: number;
  reorder_level: number;
  target_level: number;
  avg_cost: number;
  warehouse_location: string;
  last_restocked_at?: string;
  updated_at: string;
}

export interface StockMovement {
  id: string;
  tenant_id: string;
  product_id: string;
  product_name: string;
  unit_code: UnitCode;
  movement_type: StockMovementType;
  qty_in: number;
  qty_out: number;
  balance_after: number;
  unit_cost: number;
  reference_doc?: string;
  remarks?: string;
  created_by: string;
  created_at: string;
}

export interface VendorPayment {
  id: string;
  tenant_id: string;
  voucher_number: string;
  vendor_id: string;
  po_id?: string;
  payment_date: string;
  payment_mode: 'cash' | 'upi' | 'bank_transfer' | 'neft' | 'rtgs' | 'imps' | 'cheque' | 'other';
  amount: number;
  reference_number?: string;
  bank_name?: string;
  remarks?: string;
  status: 'posted' | 'reversed';
  reversed_at?: string;
  reversal_reason?: string;
  created_at: string;
}

export interface VendorCreditNote {
  id: string;
  tenant_id: string;
  note_number: string;
  vendor_id: string;
  po_id?: string;
  note_date: string;
  reason: string;
  subtotal_amount: number;
  tax_amount: number;
  total_amount: number;
  status: 'posted' | 'reversed';
  remarks?: string;
  created_at: string;
}

export interface VendorDebitNote {
  id: string;
  tenant_id: string;
  note_number: string;
  vendor_id: string;
  po_id?: string;
  note_date: string;
  reason: string;
  subtotal_amount: number;
  tax_amount: number;
  total_amount: number;
  status: 'posted' | 'reversed';
  remarks?: string;
  created_at: string;
}

export interface VendorLedgerEntry {
  id: string;
  tenant_id: string;
  vendor_id: string;
  entry_date: string;
  doc_type: 'purchase_bill' | 'payment' | 'credit_note' | 'debit_note' | 'reversal';
  doc_id?: string;
  doc_number: string;
  particulars: string;
  /** Debit reduces payable (payments, credit notes). */
  debit: number;
  /** Credit increases payable (purchase bills/GRNs, debit notes). */
  credit: number;
  created_at: string;
}
