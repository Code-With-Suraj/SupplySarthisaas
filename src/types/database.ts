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
  order_cutoff_time: string;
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
  dispatched_qty?: number;
  accepted_qty?: number;
  rejected_qty?: number;
  short_qty?: number;
  rejection_reason?: string;
  delivered_qty: number;
  billed_qty: number;
  original_rate: number;
  billing_rate: number;
  rate_change_reason?: string;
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
  billing_mode: 'daily' | 'monthly_consolidated' | 'individual_delivery' | 'selected_deliveries' | 'manual';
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
  cess_amount?: number;
  round_off: number;
  grand_total: number;
  paid_amount: number;
  outstanding_amount: number;
  delivery_ids: string[];
  is_manual?: boolean;
  supply_category?: 'taxable' | 'exempt' | 'nil_rated' | 'non_gst' | 'export' | 'sez';
  reverse_charge?: boolean;
  po_reference?: string;
  eway_bill_number?: string;
  cancelled_reason?: string;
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

export interface CreditNote {
  id: string;
  tenant_id: string;
  credit_note_number: string;
  customer_id: string;
  invoice_id?: string;
  issue_id?: string;
  note_date: string;
  reason: string;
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
  product_id: string;
  product_name: string;
  delivery_item_id?: string;
  claimed_qty: number;
  approved_qty: number;
  unit_rate: number;
  gst_rate_pct: number;
}

export interface Issue {
  id: string;
  tenant_id: string;
  issue_number: string;
  customer_id: string;
  order_id: string;
  order_number: string;
  delivery_id?: string;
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
  | 'procurement_stock'
  | 'inventory_control'
  | 'site_wise_pricing'
  | 'tally_export'
  | 'advanced_analytics'
  | 'audit_logs'
  | 'smart_procurement'
  | 'procurement_pdf'
  | 'digital_pod'
  | 'automatic_payment_recovery'
  | 'customer_profitability'
  | 'delivery_rate_override'
  | 'manual_invoice'
  | 'eway_bill'
  | 'gstr1_export';

export interface PlanFeatureFlags {
  procurement_stock: boolean;
  inventory_control: boolean;
  site_wise_pricing: boolean;
  tally_export: boolean;
  advanced_analytics: boolean;
  audit_logs: boolean;
  smart_procurement: boolean;
  procurement_pdf: boolean;
  digital_pod: boolean;
  automatic_payment_recovery: boolean;
  customer_profitability: boolean;
  delivery_rate_override: boolean;
  manual_invoice: boolean;
  eway_bill: boolean;
  gstr1_export: boolean;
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

// ---------------------------------------------------------------------------
// Eight Advanced Business Features
// ---------------------------------------------------------------------------

export interface ProcurementPlanItem {
  id: string;
  product_id: string;
  product_code: string;
  product_name: string;
  category_name?: string;
  unit_code: UnitCode;
  confirmed_demand: number;
  already_delivered: number;
  remaining_demand: number;
  pending_order_qty: number;
  physical_stock: number;
  reserved_stock: number;
  damaged_stock: number;
  expired_stock: number;
  usable_stock: number;
  incoming_qty: number;
  safety_stock: number;
  wastage_allowance: number;
  net_required_qty: number;
  pack_size: number;
  suggested_qty: number;
  final_qty: number;
  estimated_rate: number;
  estimated_amount: number;
  vendor_id?: string;
  vendor_name?: string;
  is_excluded: boolean;
  exclude_reason?: string;
  remarks?: string;
  is_manual_item?: boolean;
  has_missing_rate?: boolean;
}

export interface ProcurementPlan {
  id: string;
  tenant_id: string;
  plan_number: string;
  delivery_date: string;
  status: 'draft' | 'approved' | 'converted' | 'cancelled';
  include_pending_orders: boolean;
  total_orders: number;
  total_customers: number;
  total_products: number;
  items_to_purchase: number;
  estimated_amount: number;
  remarks?: string;
  items: ProcurementPlanItem[];
  created_at: string;
}

export interface DeliveryEvidenceItem {
  id: string;
  evidence_type: 'delivery_photo' | 'material_photo' | 'signed_challan' | 'signature' | 'other';
  file_name: string;
  mime_type: string;
  file_size_bytes: number;
  data_url: string;
  created_at: string;
}

export interface DeliveryProof {
  id: string;
  tenant_id: string;
  delivery_id: string;
  customer_id: string;
  receiver_name: string;
  receiver_designation?: string;
  receiver_mobile?: string;
  delivery_person?: string;
  vehicle_number?: string;
  latitude?: number;
  longitude?: number;
  signature_data_url?: string;
  otp_verified: boolean;
  verification_status: 'pending' | 'verified' | 'disputed' | 'rejected';
  remarks?: string;
  evidence: DeliveryEvidenceItem[];
  acknowledged_at: string;
}

export interface DeliveryRateHistory {
  id: string;
  tenant_id: string;
  delivery_id: string;
  delivery_item_id: string;
  product_name: string;
  original_rate: number;
  previous_rate: number;
  revised_rate: number;
  reason: string;
  approval_status: 'pending_approval' | 'approved' | 'rejected';
  changed_by_name: string;
  changed_at: string;
}

export type ReminderChannel = 'whatsapp' | 'email' | 'in_app';

export interface ReminderRule {
  id: string;
  tenant_id: string;
  name: string;
  days_offset: number;
  channel: ReminderChannel;
  language: 'en' | 'hi';
  template_text: string;
  min_outstanding_amount: number;
  max_reminders: number;
  is_active: boolean;
  auto_hold_orders: boolean;
}

export type PromiseStatus =
  | 'pending'
  | 'partially_fulfilled'
  | 'fulfilled'
  | 'broken'
  | 'rescheduled'
  | 'cancelled';

export interface PaymentPromise {
  id: string;
  tenant_id: string;
  customer_id: string;
  invoice_id?: string;
  promised_amount: number;
  fulfilled_amount: number;
  promised_date: string;
  contact_person?: string;
  remarks?: string;
  next_followup_date?: string;
  assigned_staff_name?: string;
  status: PromiseStatus;
  created_at: string;
}

export interface ReminderLog {
  id: string;
  tenant_id: string;
  customer_id: string;
  invoice_id?: string;
  rule_id?: string;
  channel: ReminderChannel | 'manual_whatsapp';
  outstanding_snapshot: number;
  status: 'queued' | 'sent' | 'delivered' | 'failed' | 'skipped' | 'manual_link_opened';
  skip_reason?: string;
  message_preview?: string;
  created_at: string;
}

export type ExpenseCategory =
  | 'vehicle_rent'
  | 'fuel'
  | 'driver_expense'
  | 'loading_unloading'
  | 'packing'
  | 'transportation'
  | 'delivery_charge'
  | 'labour'
  | 'damage'
  | 'wastage'
  | 'other_direct';

export type ExpenseAllocationMethod =
  | 'direct_customer'
  | 'direct_site'
  | 'equal'
  | 'sales_value'
  | 'delivery_count'
  | 'manual';

export interface CustomerExpense {
  id: string;
  tenant_id: string;
  expense_date: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  allocation_method: ExpenseAllocationMethod;
  customer_id?: string;
  site_id?: string;
  allocations?: { customer_id: string; site_id?: string; amount: number }[];
  created_at: string;
}

export type EWayBillStatus =
  | 'draft'
  | 'validation_failed'
  | 'ready'
  | 'processing'
  | 'generated'
  | 'externally_recorded'
  | 'cancelled'
  | 'expired'
  | 'failed'
  | 'reconciliation_required';

export interface EWayBill {
  id: string;
  tenant_id: string;
  source_type: 'invoice' | 'challan';
  source_id: string;
  doc_number: string;
  doc_date: string;
  customer_id?: string;
  ewb_number?: string;
  ewb_date?: string;
  valid_until?: string;
  supply_type: 'O' | 'I';
  sub_supply_type: string;
  doc_type: 'INV' | 'CHL' | 'BIL' | 'OTH';
  supplier_gstin?: string;
  recipient_gstin?: string;
  from_pincode: string;
  to_pincode: string;
  transport_mode: '1' | '2' | '3' | '4';
  transporter_id?: string;
  transporter_name?: string;
  trans_doc_no?: string;
  trans_doc_date?: string;
  vehicle_number?: string;
  vehicle_type: 'R' | 'O';
  distance_km: number;
  total_value: number;
  status: EWayBillStatus;
  verification_source: 'api_verified' | 'portal_assisted' | 'external_entry';
  cancel_reason?: string;
  created_at: string;
}

export interface GSTR1PeriodLock {
  id: string;
  tenant_id: string;
  tax_period: string;
  return_type: 'GSTR1';
  is_locked: boolean;
  locked_at: string;
  locked_by_name: string;
  notes?: string;
}

export interface GSTR1Snapshot {
  id: string;
  tenant_id: string;
  tax_period: string;
  financial_year: string;
  status:
    | 'draft'
    | 'validation_pending'
    | 'ready_for_export'
    | 'exported'
    | 'uploaded'
    | 'externally_filed'
    | 'verified_filed';
  filing_reference?: string;
  total_taxable_value: number;
  total_tax: number;
  total_invoices: number;
  error_count: number;
  created_at: string;
}
