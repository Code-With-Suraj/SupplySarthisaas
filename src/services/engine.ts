import { create } from 'zustand';
import {
  AppNotification,
  AuditLog,
  BusinessSettings,
  Category,
  CreditNote,
  CustomerPrice,
  CustomerSite,
  DebitNote,
  Delivery,
  DeliveryItem,
  GoodsReceipt,
  GoodsReceiptItem,
  InventoryItem,
  Invitation,
  Invoice,
  Issue,
  LedgerEntry,
  Order,
  OrderStatus,
  Payment,
  Plan,
  PlanCode,
  Product,
  PurchaseOrder,
  PurchaseOrderItem,
  PurchaseOrderStatus,
  SitePrice,
  StockMovement,
  StockMovementType,
  Subscription,
  SupplierCustomer,
  Tenant,
  TenantMember,
  TenantRole,
  UnitCode,
  UserProfile,
  Vendor,
  VendorCreditNote,
  VendorDebitNote,
  VendorLedgerEntry,
  VendorPayment,
} from '@/types/database';
import {
  calculateCreditSummary,
  canSupplierPlaceOrderOnBehalf,
  getBuyerOrderModificationStatus,
  resolveGSTTreatment,
  resolveInvoiceType,
  calculateGSTLine,
  resolveEffectiveDiscountPct,
  resolveEffectivePrice,
} from '@/services/businessRules';
import { supabase } from '@/lib/supabase';
import {
  fetchBuyerWorkspaceFromSupabase,
  fetchPlatformWorkspaceFromSupabase,
  fetchTenantWorkspaceFromSupabase,
  sbAdminUpdatePlan,
  sbDeleteChallan,
  sbDeleteInvoice,
  sbDeleteNote,
  sbDeleteOrder,
  sbFetchPublicPlans,
  sbAdminUpdateSubscription,
  sbAcceptInvitation,
  sbLinkBuyerAccessByEmail,
  sbApproveComplaint,
  sbCreateCategory,
  sbCreateCreditNote,
  sbCreateCustomer,
  sbCreateCustomerInvitation,
  sbCreateDebitNote,
  sbCreateSite,
  sbCreateVendor,
  sbUpdateVendor,
  sbCreatePurchaseOrder,
  sbUpdatePurchaseOrderStatus,
  sbRecordGoodsReceipt,
  sbRecordStockAdjustment,
  sbUpdateInventoryConfig,
  sbRecordVendorPayment,
  sbReverseVendorPayment,
  sbCreateVendorCreditNote,
  sbCreateVendorDebitNote,
  sbCreateStaffInvitation,
  sbCreateManualInvoice,
  sbGenerateInvoice,
  sbMarkNotificationRead,
  sbPlaceOrder,
  sbRecordDelivery,
  sbRecordPayment,
  sbRejectComplaint,
  sbReversePayment,
  sbUpdateChequeMetadata,
  sbSetSupplierOrderPermission,
  sbSubmitComplaint,
  sbDeleteProduct,
  sbToggleProductArchive,
  sbUpdateBusinessSettings,
  sbUpdateCustomer,
  sbUpdateSite,
  sbUpdateTenantProfile,
  sbApplyOrderItemDecision,
  sbBuyerDeleteOrder,
  sbBuyerUpdateOrder,
  sbUpdateDeliveredRate,
  sbUpdateOrderStatus,
  sbUpdateStaffRole,
  sbUpsertCustomerPrice,
  sbUpsertProduct,
  sbUpsertSitePrice,
} from '@/services/supabaseSync';
import { createSeedState, DEV_ACCOUNTS, DevAccount } from '@/services/seedData';
import { createPurchaseInventorySeed } from '@/services/purchaseInventorySeed';
import { getFinancialYearCode, round2 } from '@/utils/formatters';
import { roleHasPermission } from '@/utils/rbac';

let activeHydratePromise: Promise<{ portal: 'platform' | 'supplier' | 'buyer' | 'onboarding' } | null> | null = null;

export interface CartItemDraft {
  product_id: string;
  quantity: number;
}

export interface SupplierCart {
  tenant_id: string;
  customer_id: string;
  site_id: string;
  delivery_date: string;
  delivery_instructions: string;
  remarks: string;
  items: CartItemDraft[];
}

export interface AuthSession {
  user: UserProfile;
  account: DevAccount;
  activePortal: 'platform' | 'supplier' | 'buyer';
  activeTenantId: string | null;
  activeBuyerSupplierTenantId: string | null;
}

interface AppState {
  session: AuthSession | null;
  dataSource: 'local' | 'supabase';
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  lastSyncError: string | null;
  syncFromSupabase: (tenantId?: string) => Promise<void>;
  syncPlatformFromSupabase: () => Promise<void>;
  syncBuyerFromSupabase: (buyerOrgId?: string) => Promise<void>;
  profiles: UserProfile[];
  tenants: Tenant[];
  tenantMembers: TenantMember[];
  businessSettings: BusinessSettings[];
  plans: Plan[];
  subscriptions: Subscription[];
  categories: Category[];
  products: Product[];
  customers: SupplierCustomer[];
  sites: CustomerSite[];
  customerPrices: CustomerPrice[];
  sitePrices: SitePrice[];
  orders: Order[];
  deliveries: Delivery[];
  invoices: Invoice[];
  payments: Payment[];
  ledgerEntries: LedgerEntry[];
  creditNotes: CreditNote[];
  debitNotes: DebitNote[];
  issues: Issue[];
  invitations: Invitation[];
  vendors: Vendor[];
  purchaseOrders: PurchaseOrder[];
  goodsReceipts: GoodsReceipt[];
  inventoryItems: InventoryItem[];
  stockMovements: StockMovement[];
  vendorPayments: VendorPayment[];
  vendorCreditNotes: VendorCreditNote[];
  vendorDebitNotes: VendorDebitNote[];
  vendorLedgerEntries: VendorLedgerEntry[];
  notifications: AppNotification[];
  auditLogs: AuditLog[];
  carts: Record<string, SupplierCart>;
  processedPaymentEvents: string[];
  docCounters: Record<string, number>;

  // Auth & Workspace
  login: (email: string, password: string) => { ok: boolean; error?: string };
  loginWithSupabasePassword: (email: string, password: string) => Promise<{ ok: boolean; portal?: 'platform' | 'supplier' | 'buyer' | 'onboarding'; error?: string }>;
  loginWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  hydrateSupabaseSession: () => Promise<{ portal: 'platform' | 'supplier' | 'buyer' | 'onboarding' } | null>;
  logout: () => void;
  switchPortal: (portal: 'platform' | 'supplier' | 'buyer', tenantId?: string) => void;
  switchBuyerSupplier: (tenantId: string) => void;
  hasPermission: (perm: string) => boolean;

  // Onboarding
  onboardSupplier: (input: {
    fullName: string;
    mobile: string;
    email: string;
    password: string;
    businessName: string;
    businessType: string;
    ownerName: string;
    gstRegistered: boolean;
    gstin: string;
    pan?: string;
    address: string;
    state: string;
    stateCode: string;
    city: string;
    pinCode: string;
    invoicePrefix: string;
    orderPrefix: string;
    challanPrefix: string;
    receiptPrefix: string;
    startingNumber: number;
  }) => { ok: boolean; tenantId?: string; error?: string };

  // Cart (scoped per user + supplier + customer)
  getCartKey: (tenantId: string, customerId: string) => string;
  setCartItems: (tenantId: string, customerId: string, siteId: string, items: CartItemDraft[]) => void;
  updateCartItem: (tenantId: string, customerId: string, siteId: string, productId: string, quantity: number) => void;
  updateCartMeta: (tenantId: string, customerId: string, patch: Partial<SupplierCart>) => void;
  clearCart: (tenantId: string, customerId: string) => void;

  // Masters
  createCategory: (tenantId: string, name: string, description?: string) => Promise<{ ok: boolean; category?: Category; error?: string }>;
  upsertProduct: (tenantId: string, prod: Omit<Product, 'id' | 'tenant_id' | 'updated_at'> & { id?: string }) => Product;
  toggleProductArchive: (tenantId: string, productId: string, archive: boolean) => void;
  deleteProduct: (tenantId: string, productId: string) => Promise<{ ok: boolean; error?: string }>;
  createCustomer: (tenantId: string, cust: Omit<SupplierCustomer, 'id' | 'tenant_id' | 'created_at'>) => { ok: boolean; customer?: SupplierCustomer; error?: string };
  updateCustomer: (tenantId: string, customerId: string, patch: Partial<Omit<SupplierCustomer, 'id' | 'tenant_id' | 'created_at'>>) => { ok: boolean; customer?: SupplierCustomer; error?: string };
  setSupplierOrderPermission: (tenantId: string, customerId: string, allow: boolean) => Promise<{ ok: boolean; error?: string }>;
  createSite: (tenantId: string, site: Omit<CustomerSite, 'id' | 'tenant_id'>) => CustomerSite;
  updateSite: (tenantId: string, siteId: string, patch: Partial<Omit<CustomerSite, 'id' | 'tenant_id'>>) => { ok: boolean; site?: CustomerSite; error?: string };

  // Purchase & Inventory (Supplier Operations)
  upsertVendor: (tenantId: string, vendor: Omit<Vendor, 'id' | 'tenant_id' | 'created_at'> & { id?: string }) => { ok: boolean; vendor?: Vendor; error?: string };
  toggleVendorStatus: (tenantId: string, vendorId: string, status: Vendor['status']) => void;
  createPurchaseOrder: (params: {
    tenantId: string;
    vendorId: string;
    poDate: string;
    expectedDate: string;
    remarks?: string;
    status?: PurchaseOrderStatus;
    items: { product_id: string; ordered_qty: number; unit_rate: number; gst_rate_pct?: number }[];
  }) => { ok: boolean; po?: PurchaseOrder; error?: string };
  updatePurchaseOrderStatus: (tenantId: string, poId: string, status: PurchaseOrderStatus) => { ok: boolean; error?: string };
  recordGoodsReceipt: (params: {
    tenantId: string;
    poId: string;
    receivedDate: string;
    vendorBillNumber?: string;
    warehouseLocation: string;
    remarks?: string;
    items: { po_item_id: string; received_qty: number; batch_number?: string; expiry_date?: string }[];
  }) => { ok: boolean; grn?: GoodsReceipt; error?: string };
  recordStockAdjustment: (params: {
    tenantId: string;
    productId: string;
    movementType: Exclude<StockMovementType, 'purchase_inward' | 'sales_outward'>;
    quantity: number;
    unitCost?: number;
    referenceDoc?: string;
    remarks?: string;
  }) => { ok: boolean; item?: InventoryItem; error?: string };
  updateInventoryConfig: (tenantId: string, productId: string, patch: { reorder_level?: number; target_level?: number; warehouse_location?: string }) => void;

  // Vendor Accounting (Payments, Ledger, Credit & Debit Notes)
  recordVendorPayment: (params: {
    tenantId: string;
    vendorId: string;
    poId?: string;
    amount: number;
    paymentMode: VendorPayment['payment_mode'];
    paymentDate: string;
    referenceNumber?: string;
    bankName?: string;
    remarks?: string;
  }) => { ok: boolean; payment?: VendorPayment; error?: string };
  reverseVendorPayment: (tenantId: string, paymentId: string, reason: string) => { ok: boolean; error?: string };
  createVendorCreditNote: (params: {
    tenantId: string;
    vendorId: string;
    poId?: string;
    noteDate: string;
    reason: string;
    subtotalAmount: number;
    taxAmount?: number;
    remarks?: string;
  }) => { ok: boolean; note?: VendorCreditNote; error?: string };
  createVendorDebitNote: (params: {
    tenantId: string;
    vendorId: string;
    poId?: string;
    noteDate: string;
    reason: string;
    subtotalAmount: number;
    taxAmount?: number;
    remarks?: string;
  }) => { ok: boolean; note?: VendorDebitNote; error?: string };
  upsertCustomerPrice: (tenantId: string, customerId: string, productId: string, rate: number) => void;
  upsertSitePrice: (tenantId: string, customerId: string, siteId: string, productId: string, rate: number) => void;
  createInvitation: (tenantId: string, customerId: string, email?: string, mobile?: string) => Invitation;
  acceptInvitation: (token: string, buyerOrgId: string) => { ok: boolean; error?: string };
  acceptInvitationRemote: (token: string) => Promise<{ ok: boolean; type?: 'staff' | 'customer'; error?: string }>;

  // Orders & Credit
  placeOrder: (params: {
    tenantId: string;
    customerId: string;
    siteId: string;
    deliveryDate: string;
    items: { product_id: string; quantity: number }[];
    remarks?: string;
    source?: Order['source'];
    idempotencyKey?: string;
    creditOverride?: boolean;
    creditOverrideReason?: string;
  }) => { ok: boolean; order?: Order; error?: string };
  updateOrderStatus: (tenantId: string, orderId: string, status: OrderStatus, reason?: string) => { ok: boolean; error?: string };
  buyerEditOrder: (params: {
    tenantId: string;
    orderId: string;
    deliveryDate: string;
    items: { product_id: string; quantity: number }[];
    remarks?: string;
  }) => Promise<{ ok: boolean; order?: Order; error?: string }>;
  buyerDeleteOrder: (tenantId: string, orderId: string) => Promise<{ ok: boolean; error?: string }>;
  applyOrderItemDecision: (params: {
    tenantId: string;
    orderId: string;
    itemDecisions: Record<string, { status: 'approved' | 'rejected'; reason?: string }>;
    overallReason?: string;
  }) => { ok: boolean; status?: OrderStatus; approvedCount?: number; rejectedCount?: number; error?: string };

  // Deliveries & Delivered Pricing
  recordDelivery: (params: {
    tenantId: string;
    orderId: string;
    items: { order_item_id: string; delivered_qty: number }[];
    deliveryDate: string;
    receiverName?: string;
    remarks?: string;
    generateChallan?: boolean;
    challanShowRates?: boolean;
    podConfirmed?: boolean;
    podSignatureName?: string;
    podPhotoUrl?: string;
    idempotencyKey?: string;
  }) => { ok: boolean; delivery?: Delivery; error?: string };
  updateDeliveredRate: (tenantId: string, deliveryId: string, deliveryItemId: string, newRate: number, reason: string) => { ok: boolean; error?: string };

  // Invoicing & Payments
  generateInvoice: (params: {
    tenantId: string;
    customerId: string;
    deliveryIds: string[];
    billingMode: Invoice['billing_mode'];
    invoiceDate: string;
    siteId?: string;
    remarks?: string;
  }) => { ok: boolean; invoice?: Invoice; error?: string };
  createManualInvoice: (params: {
    tenantId: string;
    customerId: string;
    siteId?: string;
    invoiceDate: string;
    discountPct?: number;
    remarks?: string;
    items: Array<{
      productId?: string;
      productName: string;
      hsnSacCode?: string;
      unitCode: UnitCode;
      quantity: number;
      rate: number;
      gstRatePct: number;
    }>;
  }) => { ok: boolean; invoice?: Invoice; error?: string };
  recordPayment: (params: {
    tenantId: string;
    customerId: string;
    amount: number;
    paymentMode: Payment['payment_mode'];
    paymentDate: string;
    referenceNumber?: string;
    bankName?: string;
    remarks?: string;
    allocations?: { invoice_id: string; amount: number }[];
    idempotencyKey?: string;
    chequeNumber?: string;
    chequeDate?: string;
    chequeBranch?: string;
    chequeIfsc?: string;
    drawerName?: string;
    chequeStatus?: Payment['cheque_status'];
    depositBank?: string;
    depositDate?: string;
  }) => { ok: boolean; payment?: Payment; error?: string };
  updateChequeStatus: (params: {
    tenantId: string;
    paymentId: string;
    status: NonNullable<Payment['cheque_status']>;
    actionDate?: string;
    depositBank?: string;
    bounceReason?: string;
    bounceCharges?: number;
  }) => { ok: boolean; error?: string };
  reversePayment: (tenantId: string, paymentId: string, reason: string) => { ok: boolean; error?: string };

  // Notes & Complaints
  createCreditNote: (tenantId: string, customerId: string, amount: number, reason: string, remarks?: string) => CreditNote;
  createDebitNote: (tenantId: string, customerId: string, amount: number, reason: string, remarks?: string) => DebitNote;
  submitComplaint: (params: {
    tenantId: string;
    customerId: string;
    orderId?: string;
    issueType?: 'order_linked' | 'standalone';
    invoiceId?: string;
    referenceInvoiceNumber?: string;
    referenceInvoiceDate?: string;
    accountingReasonCode?: Issue['accounting_reason_code'];
    isInterState?: boolean;
    placeOfSupplyCode?: string;
    category: Issue['category'];
    description: string;
    items: {
      product_id?: string;
      description?: string;
      hsn_sac_code?: string;
      unit_code?: string;
      claimed_qty: number;
      unit_rate: number;
      gst_rate_pct: number;
    }[];
    evidenceUrls?: string[];
  }) => { ok: boolean; issue?: Issue; error?: string };
  approveComplaint: (params: {
    tenantId: string;
    issueId: string;
    approvedItems: { item_id: string; approved_qty: number }[];
    remarks?: string;
  }) => { ok: boolean; creditNote?: CreditNote; error?: string };
  rejectComplaint: (tenantId: string, issueId: string, remarks: string) => void;

  // Settings, Staff, Subscriptions & Super Admin
  updateBusinessSettings: (tenantId: string, patch: Partial<BusinessSettings>) => void;
  updateTenantProfile: (tenantId: string, patch: Partial<Tenant>) => void;
  updateStaffRole: (tenantId: string, memberId: string, role: TenantRole) => { ok: boolean; error?: string };
  inviteStaff: (tenantId: string, email: string, role: TenantRole, mobile?: string) => Promise<{ ok: boolean; token?: string; error?: string }>;
  activateSubscriptionTest: (tenantId: string, planCode: PlanCode, cycle: 'monthly' | 'yearly', eventId: string) => { ok: boolean; alreadyProcessed?: boolean };
  adminUpdateSubscription: (tenantId: string, status: Subscription['status'], planCode?: PlanCode, extendDays?: number) => { ok: boolean; error?: string };
  adminUpdatePlan: (planCode: PlanCode, patch: Partial<Plan>) => Promise<{ ok: boolean; error?: string }>;
  fetchPublicPlans: () => Promise<void>;
  deleteOrder: (tenantId: string, orderId: string) => Promise<{ ok: boolean; error?: string }>;
  deleteChallan: (tenantId: string, deliveryId: string) => Promise<{ ok: boolean; error?: string }>;
  deleteInvoice: (tenantId: string, invoiceId: string) => Promise<{ ok: boolean; error?: string }>;
  deleteNote: (tenantId: string, noteType: 'credit' | 'debit', noteId: string) => Promise<{ ok: boolean; error?: string }>;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (tenantId?: string) => void;
  pushNotification: (notif: Omit<AppNotification, 'id' | 'created_at' | 'is_read'> & { id?: string }) => void;
}

const seed = createSeedState();
const piSeed = createPurchaseInventorySeed(seed.products);

function nextNumber(counters: Record<string, number>, prefix: string, fy = getFinancialYearCode()): { num: string; nextCounters: Record<string, number> } {
  const key = `${prefix}-${fy}`;
  const next = (counters[key] ?? 250) + 1;
  return {
    num: `${prefix}-${fy}-${String(next).padStart(6, '0')}`,
    nextCounters: { ...counters, [key]: next },
  };
}

const SESSION_STORAGE_KEY = 'ss_auth_session';

function loadPersistedSession(): AuthSession | null {
  try {
    const raw = typeof window !== 'undefined' ? window.sessionStorage.getItem(SESSION_STORAGE_KEY) : null;
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

function savePersistedSession(s: AuthSession | null) {
  try {
    if (typeof window === 'undefined') return;
    if (s) window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(s));
    else window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // ignore storage quota errors
  }
}

export const useAppStore = create<AppState>((set, get) => ({
  session: loadPersistedSession(),
  dataSource: 'local',
  syncStatus: 'idle',
  lastSyncError: null,
  syncFromSupabase: async (tenantId) => {
    const tid = tenantId ?? get().session?.activeTenantId;
    if (!supabase || !tid) return;
    set({ syncStatus: 'syncing', lastSyncError: null });
    try {
      const snap = await fetchTenantWorkspaceFromSupabase(tid);
      set({
        ...snap,
        dataSource: 'supabase',
        syncStatus: 'synced',
        lastSyncError: null,
      });
    } catch (err) {
      set({ syncStatus: 'error', lastSyncError: (err as Error).message });
    }
  },
  syncPlatformFromSupabase: async () => {
    if (!supabase) return;
    set({ syncStatus: 'syncing', lastSyncError: null });
    try {
      const snap = await fetchPlatformWorkspaceFromSupabase();
      set({
        ...snap,
        dataSource: 'supabase',
        syncStatus: 'synced',
        lastSyncError: null,
      });
    } catch (err) {
      set({ syncStatus: 'error', lastSyncError: (err as Error).message });
    }
  },
  syncBuyerFromSupabase: async (buyerOrgId) => {
    const bid = buyerOrgId ?? get().session?.account.buyerOrgId;
    if (!supabase || !bid) return;
    set({ syncStatus: 'syncing', lastSyncError: null });
    try {
      const snap = await fetchBuyerWorkspaceFromSupabase(bid);
      set((prev) => ({
        ...snap,
        activeBuyerSupplierTenantId: prev.session?.activeBuyerSupplierTenantId ?? snap.customers[0]?.tenant_id ?? null,
        session: prev.session
          ? {
              ...prev.session,
              activeBuyerSupplierTenantId: prev.session.activeBuyerSupplierTenantId ?? snap.customers[0]?.tenant_id ?? null,
            }
          : null,
        dataSource: 'supabase',
        syncStatus: 'synced',
        lastSyncError: null,
      }));
    } catch (err) {
      set({ syncStatus: 'error', lastSyncError: (err as Error).message });
    }
  },
  profiles: seed.profiles,
  tenants: seed.tenants,
  tenantMembers: seed.tenantMembers,
  businessSettings: seed.businessSettings,
  plans: seed.plans,
  subscriptions: seed.subscriptions,
  categories: seed.categories,
  products: seed.products,
  customers: seed.customers,
  sites: seed.sites,
  customerPrices: seed.customerPrices,
  sitePrices: seed.sitePrices,
  orders: seed.orders,
  deliveries: seed.deliveries,
  invoices: seed.invoices,
  payments: seed.payments,
  ledgerEntries: seed.ledgerEntries,
  creditNotes: seed.creditNotes,
  debitNotes: seed.debitNotes,
  issues: seed.issues,
  invitations: [],
  vendors: piSeed.vendors,
  purchaseOrders: piSeed.purchaseOrders,
  goodsReceipts: piSeed.goodsReceipts,
  inventoryItems: piSeed.inventoryItems,
  stockMovements: piSeed.stockMovements,
  vendorPayments: piSeed.vendorPayments,
  vendorCreditNotes: piSeed.vendorCreditNotes,
  vendorDebitNotes: piSeed.vendorDebitNotes,
  vendorLedgerEntries: piSeed.vendorLedgerEntries,
  notifications: [
    {
      id: 'notif-1',
      tenant_id: 'ten-fresh-basket',
      user_id: 'usr-sup1-owner',
      event_type: 'new_order',
      title: 'New Order Received',
      body: 'ABC Corporate Catering placed an order for Noida Sector 62.',
      link: '/app/orders',
      is_read: false,
      created_at: new Date().toISOString(),
    },
  ],
  auditLogs: seed.auditLogs,
  carts: {},
  processedPaymentEvents: [],
  docCounters: {},

  login: (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    const account = DEV_ACCOUNTS.find((a) => a.email.toLowerCase() === cleanEmail && a.password === password);
    if (!account) {
      // Also check dynamically onboarded profiles
      const dynProfile = get().profiles.find((p) => p.email.toLowerCase() === cleanEmail);
      if (dynProfile && password.length >= 6) {
        const mem = get().tenantMembers.find((m) => m.user_id === dynProfile.id);
        const dynAcc: DevAccount = {
          id: dynProfile.id,
          email: dynProfile.email,
          password,
          full_name: dynProfile.full_name,
          mobile: dynProfile.mobile,
          roleLabel: mem ? `Supplier (${mem.role_code})` : 'Supplier Owner',
          portal: 'supplier',
          tenantMemberships: mem ? [{ tenant_id: mem.tenant_id, role_code: mem.role_code }] : [],
        };
        const nextSession: AuthSession = {
          user: dynProfile,
          account: dynAcc,
          activePortal: 'supplier',
          activeTenantId: mem?.tenant_id ?? null,
          activeBuyerSupplierTenantId: null,
        };
        savePersistedSession(nextSession);
        set({ session: nextSession });
        return { ok: true };
      }
      return { ok: false, error: 'Invalid email or password.' };
    }

    const profile = get().profiles.find((p) => p.id === account.id)!;
    if (profile.is_suspended) {
      return { ok: false, error: 'Your account is suspended. Contact administrator.' };
    }

    const firstTenant = account.tenantMemberships?.[0]?.tenant_id ?? null;
    const buyerFirstSupplier =
      account.portal === 'buyer'
        ? get().customers.find((c) => c.buyer_org_id === account.buyerOrgId)?.tenant_id ?? null
        : null;

    const nextSession: AuthSession = {
      user: profile,
      account,
      activePortal: account.portal,
      activeTenantId: firstTenant,
      activeBuyerSupplierTenantId: buyerFirstSupplier,
    };
    savePersistedSession(nextSession);
    set({ session: nextSession });
    return { ok: true };
  },

  loginWithSupabasePassword: async (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    // 1. Try real Supabase Auth first (for onboarded / Google / live DB users)
    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (!error && data.session) {
        const res = await get().hydrateSupabaseSession();
        return { ok: true, portal: res?.portal ?? 'supplier' };
      }
      // If it's a real DEV demo account, allow seamless local demo login fallback
      const isDevAccount = DEV_ACCOUNTS.some((a) => a.email.toLowerCase() === cleanEmail && a.password === password);
      if (isDevAccount) {
        const localRes = get().login(cleanEmail, password);
        if (localRes.ok) {
          return { ok: true, portal: get().session?.activePortal ?? 'supplier' };
        }
      }
      return { ok: false, error: error?.message ?? 'Invalid email or password.' };
    }
    // 2. Offline / no Supabase configured: use local engine
    const localRes = get().login(cleanEmail, password);
    if (!localRes.ok) return { ok: false, error: localRes.error };
    return { ok: true, portal: get().session?.activePortal ?? 'supplier' };
  },

  loginWithGoogle: async () => {
    if (!supabase) {
      return { ok: false, error: 'Supabase is not configured in .env.' };
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  },

  hydrateSupabaseSession: async () => {
    if (!supabase) return null;
    if (activeHydratePromise) return activeHydratePromise;

    activeHydratePromise = (async () => {
      if (!supabase) return null;
      const { data: { session: sbSession }, error } = await supabase.auth.getSession();
      if (error || !sbSession?.user) return null;

    const sbUser = sbSession.user;
    const email = sbUser.email ?? '';

    // Auto-link buyer customer / delivery site access by the authenticated user's verified email
    try {
      await sbLinkBuyerAccessByEmail();
    } catch {
      // ignore transient network errors; memberships will still be fetched below
    }
    const fullName =
      (sbUser.user_metadata?.full_name as string | undefined) ||
      (sbUser.user_metadata?.name as string | undefined) ||
      email.split('@')[0] ||
      'Google User';

    // Check existing memberships in Supabase PostgreSQL
    const [{ data: platRole }, { data: tenMembers }, { data: buyMembers }] = await Promise.all([
      supabase.from('platform_roles').select('role').eq('user_id', sbUser.id).eq('is_active', true).maybeSingle(),
      supabase.from('tenant_members').select('tenant_id, role_code').eq('user_id', sbUser.id).eq('is_active', true),
      supabase.from('buyer_members').select('id, buyer_org_id, role_code').eq('user_id', sbUser.id).eq('is_active', true),
    ]);

    let allowedSiteIds: string[] | undefined;
    if (buyMembers?.[0]?.role_code === 'site_manager') {
      const { data: perms } = await supabase
        .from('buyer_site_permissions')
        .select('site_id')
        .eq('buyer_member_id', buyMembers[0].id);
      allowedSiteIds = (perms ?? []).map((p) => p.site_id as string);
    }

    const profile: UserProfile = {
      id: sbUser.id,
      full_name: fullName,
      email,
      mobile: sbUser.phone ?? '',
      is_suspended: false,
      preferred_language: 'en',
    };

    let portal: 'platform' | 'supplier' | 'buyer' = 'supplier';
    if (platRole) portal = 'platform';
    else if (buyMembers && buyMembers.length > 0 && (!tenMembers || tenMembers.length === 0)) portal = 'buyer';

    const tenantMemberships = (tenMembers ?? []).map((m) => ({
      tenant_id: m.tenant_id as string,
      role_code: m.role_code as TenantMember['role_code'],
    }));

    // Auto-complete deferred onboarding after email confirmation so user never has to redo the wizard
    if (!platRole && tenantMemberships.length === 0 && (!buyMembers || buyMembers.length === 0)) {
      interface PendingOnboardingData {
        businessName: string;
        businessType?: string;
        businessDescription?: string;
        ownerName?: string;
        gstRegistered?: boolean;
        gstin?: string | null;
        pan?: string | null;
        address?: string;
        state?: string;
        stateCode?: string;
        city?: string;
        pinCode?: string;
        email?: string;
        mobile?: string;
        invoicePrefix?: string;
        orderPrefix?: string;
        challanPrefix?: string;
        receiptPrefix?: string;
        startingNumber?: number;
      }

      const storageKey = `ss_pending_onboarding_${email.toLowerCase()}`;
      let pending = (sbUser.user_metadata?.pending_onboarding ?? null) as PendingOnboardingData | null;
      if (!pending && email) {
        try {
          const raw = localStorage.getItem(storageKey);
          if (raw) pending = JSON.parse(raw) as PendingOnboardingData;
        } catch {
          // ignore invalid local cache
        }
      }

      if (pending?.businessName) {
        const { data: createdTenantId, error: onboardErr } = await supabase.rpc('onboard_supplier_tenant', {
          p_business_name: pending.businessName,
          p_business_type: pending.businessType ?? 'Suppliers',
          p_business_description: pending.businessDescription ?? null,
          p_owner_name: pending.ownerName ?? fullName,
          p_gst_registered: pending.gstRegistered ?? true,
          p_gstin: pending.gstin ?? null,
          p_pan: pending.pan ?? null,
          p_address: pending.address ?? '',
          p_state: pending.state ?? 'Delhi',
          p_state_code: pending.stateCode ?? '07',
          p_city: pending.city ?? 'New Delhi',
          p_pin_code: pending.pinCode ?? '110001',
          p_email: pending.email ?? email,
          p_mobile: pending.mobile ?? '',
          p_invoice_prefix: pending.invoicePrefix ?? 'INV',
          p_order_prefix: pending.orderPrefix ?? 'ORD',
          p_challan_prefix: pending.challanPrefix ?? 'DC',
          p_receipt_prefix: pending.receiptPrefix ?? 'RCP',
          p_starting_number: Number(pending.startingNumber) || 1,
        });

        if (!onboardErr && createdTenantId) {
          const id = createdTenantId as string;
          if (!tenantMemberships.some((m) => m.tenant_id === id)) {
            tenantMemberships.push({ tenant_id: id, role_code: 'owner' });
          }
          try {
            localStorage.removeItem(storageKey);
          } catch {
            // ignore
          }
          await supabase.auth.updateUser({ data: { pending_onboarding: null } });
        }
      }
    }

    const devAcc: DevAccount = {
      id: sbUser.id,
      email,
      password: '',
      full_name: fullName,
      mobile: sbUser.phone ?? '',
      roleLabel: platRole ? 'Platform Super Admin' : buyMembers?.length ? (buyMembers[0].role_code === 'site_manager' ? 'Customer Site Manager' : 'Customer Owner') : 'Supplier',
      portal,
      tenantMemberships,
      buyerOrgId: buyMembers?.[0]?.buyer_org_id as string | undefined,
      buyerRole: buyMembers?.[0]?.role_code as DevAccount['buyerRole'],
      allowedSiteIds,
    };

    const nextSession: AuthSession = {
      user: profile,
      account: devAcc,
      activePortal: portal,
      activeTenantId: tenantMemberships[0]?.tenant_id ?? null,
      activeBuyerSupplierTenantId: null,
    };
    savePersistedSession(nextSession);
    set((prev) => ({
      profiles: prev.profiles.some((p) => p.id === profile.id) ? prev.profiles : [...prev.profiles, profile],
      session: nextSession,
      dataSource: 'supabase',
    }));

    if (portal === 'platform') {
      await get().syncPlatformFromSupabase();
    } else if (portal === 'buyer' && devAcc.buyerOrgId) {
      await get().syncBuyerFromSupabase(devAcc.buyerOrgId);
    } else if (tenantMemberships[0]?.tenant_id) {
      await get().syncFromSupabase(tenantMemberships[0].tenant_id);
    }

    if (!platRole && tenantMemberships.length === 0 && (!buyMembers || buyMembers.length === 0)) {
      return { portal: 'onboarding' as const };
    }
    return { portal };
    })();

    try {
      return await activeHydratePromise;
    } finally {
      activeHydratePromise = null;
    }
  },

  logout: () => {
    void supabase?.auth.signOut();
    savePersistedSession(null);
    set({ session: null, dataSource: 'local', syncStatus: 'idle', lastSyncError: null });
  },

  switchPortal: (portal, tenantId) => {
    const s = get().session;
    if (!s) return;
    set({
      session: {
        ...s,
        activePortal: portal,
        activeTenantId: tenantId ?? s.activeTenantId,
      },
    });
  },

  switchBuyerSupplier: (tenantId) => {
    const s = get().session;
    if (!s) return;
    set({
      session: {
        ...s,
        activeBuyerSupplierTenantId: tenantId,
      },
    });
  },

  hasPermission: (perm) => {
    const s = get().session;
    if (!s) return false;
    if (s.account.portal === 'platform') return true;
    const tid = s.activeTenantId;
    if (!tid) return false;
    const member = get().tenantMembers.find((m) => m.tenant_id === tid && m.user_id === s.user.id && m.is_active);
    const sessionMem = s.account.tenantMemberships?.find((m) => m.tenant_id === tid);
    const roleCode = member?.role_code ?? sessionMem?.role_code;
    if (!roleCode) return false;
    return roleHasPermission(roleCode, perm);
  },

  onboardSupplier: (input) => {
    const state = get();
    if (state.tenants.some((t) => t.name.toLowerCase() === input.businessName.trim().toLowerCase())) {
      return { ok: false, error: 'A business with this name already exists.' };
    }
    const userId = `usr-${crypto.randomUUID().slice(0, 8)}`;
    const tenantId = `ten-${crypto.randomUUID().slice(0, 8)}`;
    const profile: UserProfile = {
      id: userId,
      full_name: input.fullName,
      email: input.email,
      mobile: input.mobile,
      is_suspended: false,
      preferred_language: 'en',
    };
    const tenant: Tenant = {
      id: tenantId,
      name: input.businessName,
      slug: input.businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      business_type: input.businessType,
      owner_name: input.ownerName,
      owner_user_id: userId,
      gst_registered: input.gstRegistered,
      gstin: input.gstin,
      pan: input.pan,
      address: input.address,
      state: input.state,
      state_code: input.stateCode,
      city: input.city,
      pin_code: input.pinCode,
      email: input.email,
      mobile: input.mobile,
      status: 'active',
      created_at: new Date().toISOString().slice(0, 10),
    };
    const member: TenantMember = {
      id: `tm-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: tenantId,
      user_id: userId,
      full_name: input.fullName,
      email: input.email,
      role_code: 'owner',
      designation: 'Owner',
      is_active: true,
    };
    const settings: BusinessSettings = {
      tenant_id: tenantId,
      financial_year_start_month: 4,
      tax_inclusive_pricing: false,
      invoice_prefix: input.invoicePrefix || 'INV',
      order_prefix: input.orderPrefix || 'ORD',
      challan_prefix: input.challanPrefix || 'DC',
      receipt_prefix: input.receiptPrefix || 'RCP',
      credit_note_prefix: 'CN',
      debit_note_prefix: 'DN',
      starting_doc_number: input.startingNumber || 1,
      default_payment_terms: 'Net 15 Days',
      default_credit_period_days: 15,
      bank_name: '',
      bank_account_no: '',
      bank_ifsc: '',
      bank_branch: '',
      upi_id: '',
      invoice_footer: 'Thank you for your business!',
      terms_and_conditions: 'Subject to local jurisdiction.',
      order_cutoff_time: '20:00',
      working_days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
      tally_config: {
        salesLedger: 'Sales Account',
        cgstLedger: 'Output CGST',
        sgstLedger: 'Output SGST',
        igstLedger: 'Output IGST',
        bankLedger: 'Bank Account',
        cashLedger: 'Cash',
      },
    };
    const trialEnd = new Date(Date.now() + 14 * 86400000).toISOString();
    const sub: Subscription = {
      id: `sub-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: tenantId,
      plan_code: 'trial',
      billing_cycle: 'trial',
      status: 'trial',
      trial_ends_at: trialEnd,
      current_period_end: trialEnd,
    };
    const defaultCat: Category = {
      id: `cat-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: tenantId,
      name: 'General Products',
      sort_order: 1,
      is_active: true,
    };

    const devAcc: DevAccount = {
      id: userId,
      email: input.email,
      password: input.password,
      full_name: input.fullName,
      mobile: input.mobile,
      roleLabel: 'Supplier Owner',
      portal: 'supplier',
      tenantMemberships: [{ tenant_id: tenantId, role_code: 'owner' }],
    };

    set({
      profiles: [...state.profiles, profile],
      tenants: [...state.tenants, tenant],
      tenantMembers: [...state.tenantMembers, member],
      businessSettings: [...state.businessSettings, settings],
      subscriptions: [...state.subscriptions, sub],
      categories: [...state.categories, defaultCat],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          tenant_id: tenantId,
          actor_name: input.fullName,
          action: 'tenant.onboarded',
          entity_type: 'tenant',
          entity_id: tenantId,
          created_at: new Date().toISOString(),
        },
        ...state.auditLogs,
      ],
      session: {
        user: profile,
        account: devAcc,
        activePortal: 'supplier',
        activeTenantId: tenantId,
        activeBuyerSupplierTenantId: null,
      },
    });
    return { ok: true, tenantId };
  },

  getCartKey: (tenantId, customerId) => {
    const uid = get().session?.user.id ?? 'anon';
    return `${uid}::${tenantId}::${customerId}`;
  },

  setCartItems: (tenantId, customerId, siteId, items) => {
    const key = get().getCartKey(tenantId, customerId);
    const existing = get().carts[key];
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    set({
      carts: {
        ...get().carts,
        [key]: {
          tenant_id: tenantId,
          customer_id: customerId,
          site_id: siteId || existing?.site_id || '',
          delivery_date: existing?.delivery_date || tomorrow,
          delivery_instructions: existing?.delivery_instructions || '',
          remarks: existing?.remarks || '',
          items: items.filter((i) => i.quantity > 0),
        },
      },
    });
  },

  updateCartItem: (tenantId, customerId, siteId, productId, quantity) => {
    const key = get().getCartKey(tenantId, customerId);
    const existing = get().carts[key];
    const currentItems = existing?.items ?? [];
    const nextItems =
      quantity <= 0
        ? currentItems.filter((i) => i.product_id !== productId)
        : currentItems.some((i) => i.product_id === productId)
        ? currentItems.map((i) => (i.product_id === productId ? { ...i, quantity } : i))
        : [...currentItems, { product_id: productId, quantity }];
    get().setCartItems(tenantId, customerId, siteId, nextItems);
  },

  updateCartMeta: (tenantId, customerId, patch) => {
    const key = get().getCartKey(tenantId, customerId);
    const existing = get().carts[key] ?? {
      tenant_id: tenantId,
      customer_id: customerId,
      site_id: '',
      delivery_date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      delivery_instructions: '',
      remarks: '',
      items: [],
    };
    set({ carts: { ...get().carts, [key]: { ...existing, ...patch } } });
  },

  clearCart: (tenantId, customerId) => {
    const key = get().getCartKey(tenantId, customerId);
    const next = { ...get().carts };
    delete next[key];
    set({ carts: next });
  },

  createCategory: async (tenantId, name, description) => {
    const cleanName = name.trim();
    if (!cleanName) return { ok: false, error: 'Category name is required.' };
    if (get().categories.some((c) => c.tenant_id === tenantId && c.name.toLowerCase() === cleanName.toLowerCase())) {
      return { ok: false, error: 'Category already exists.' };
    }
    if (get().dataSource === 'supabase') {
      try {
        const row = await sbCreateCategory(tenantId, cleanName, description);
        if (row) {
          const cat: Category = {
            id: row.id as string,
            tenant_id: row.tenant_id as string,
            name: row.name as string,
            description: (row.description as string | null) ?? undefined,
            sort_order: Number(row.sort_order ?? 0),
            is_active: Boolean(row.is_active),
          };
          set({ categories: [...get().categories, cat] });
          return { ok: true, category: cat };
        }
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Failed to create category.' };
      }
    }
    const cat: Category = {
      id: `cat-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: tenantId,
      name: cleanName,
      description: description?.trim() || undefined,
      sort_order: get().categories.filter((c) => c.tenant_id === tenantId).length + 1,
      is_active: true,
    };
    set({ categories: [...get().categories, cat] });
    return { ok: true, category: cat };
  },

  upsertProduct: (tenantId, prod) => {
    const state = get();
    const now = new Date().toISOString().slice(0, 10);
    if (prod.id) {
      const updated = state.products.map((p) => (p.id === prod.id && p.tenant_id === tenantId ? { ...p, ...prod, updated_at: now } : p));
      set({ products: updated });
      if (state.dataSource === 'supabase') {
        void sbUpsertProduct(tenantId, prod).then((res) => {
          if (res.error) {
            console.error('Failed to update product in Supabase:', res.error);
            set({ syncStatus: 'error', lastSyncError: res.error });
            return;
          }
          void get().syncFromSupabase(tenantId);
        });
      }
      return updated.find((p) => p.id === prod.id)!;
    }
    const created: Product = {
      ...prod,
      id: `prd-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: tenantId,
      updated_at: now,
    };
    const defaultInv: InventoryItem = {
      id: `inv-item-${created.id}`,
      tenant_id: tenantId,
      product_id: created.id,
      stock_qty: 0,
      reorder_level: 10,
      target_level: 100,
      avg_cost: round2(created.default_selling_price * 0.75),
      warehouse_location: 'Main Store',
      updated_at: now,
    };
    set({
      products: [created, ...state.products],
      inventoryItems: [...state.inventoryItems, defaultInv],
    });
    if (state.dataSource === 'supabase') {
      void sbUpsertProduct(tenantId, prod).then((res) => {
        if (res.error) {
          console.error('Failed to create product in Supabase:', res.error);
          set({ syncStatus: 'error', lastSyncError: res.error });
          return;
        }
        void get().syncFromSupabase(tenantId);
      });
    }
    return created;
  },

  toggleProductArchive: (tenantId, productId, archive) => {
    set({
      products: get().products.map((p) => (p.tenant_id === tenantId && p.id === productId ? { ...p, is_archived: archive } : p)),
    });
    if (get().dataSource === 'supabase') {
      void sbToggleProductArchive(tenantId, productId, archive).then(() => get().syncFromSupabase(tenantId));
    }
  },

  deleteProduct: async (tenantId, productId) => {
    const state = get();
    const target = state.products.find((p) => p.tenant_id === tenantId && p.id === productId);
    if (!target) {
      return { ok: false, error: 'Product not found.' };
    }
    if (state.dataSource === 'supabase') {
      const res = await sbDeleteProduct(tenantId, productId, target.primary_image_path);
      if (!res.ok) {
        return res;
      }
      set({
        products: get().products.filter((p) => !(p.tenant_id === tenantId && p.id === productId)),
        inventoryItems: get().inventoryItems.filter((i) => !(i.tenant_id === tenantId && i.product_id === productId)),
      });
      void get().syncFromSupabase(tenantId);
      return { ok: true };
    }
    const usedInOrders = state.orders.some((o) => o.tenant_id === tenantId && o.items.some((i) => i.product_id === productId));
    if (usedInOrders) {
      return {
        ok: false,
        error: 'This product is linked to existing orders. Please Archive it instead.',
      };
    }
    set({
      products: state.products.filter((p) => !(p.tenant_id === tenantId && p.id === productId)),
      inventoryItems: state.inventoryItems.filter((i) => !(i.tenant_id === tenantId && i.product_id === productId)),
    });
    return { ok: true };
  },

  createCustomer: (tenantId, cust) => {
    const state = get();
    const sub = state.subscriptions.find((s) => s.tenant_id === tenantId);
    const plan = state.plans.find((p) => p.code === sub?.plan_code);
    const currentCount = state.customers.filter((c) => c.tenant_id === tenantId).length;
    if (plan && currentCount >= plan.max_customers) {
      return { ok: false, error: `Customer limit (${plan.max_customers}) reached for ${plan.name} plan. Please upgrade.` };
    }
    const created: SupplierCustomer = {
      ...cust,
      allow_supplier_order_entry: cust.allow_supplier_order_entry ?? true,
      id: `cust-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: tenantId,
      created_at: new Date().toISOString().slice(0, 10),
    };
    const nextLedger = [...state.ledgerEntries];
    if (created.opening_balance > 0) {
      nextLedger.push({
        id: `led-open-${created.id}`,
        tenant_id: tenantId,
        customer_id: created.id,
        entry_date: created.created_at,
        doc_type: 'opening_balance',
        doc_number: 'OPEN-BAL',
        particulars: 'Opening Balance B/F',
        debit: created.opening_balance_type === 'debit' ? created.opening_balance : 0,
        credit: created.opening_balance_type === 'credit' ? created.opening_balance : 0,
        created_at: created.created_at,
      });
    }
    set({ customers: [created, ...state.customers], ledgerEntries: nextLedger });
    if (state.dataSource === 'supabase') {
      void sbCreateCustomer(tenantId, cust).then(() => get().syncFromSupabase(tenantId));
    }
    return { ok: true, customer: created };
  },

  updateCustomer: (tenantId, customerId, patch) => {
    const state = get();
    const existing = state.customers.find((c) => c.tenant_id === tenantId && c.id === customerId);
    if (!existing) {
      return { ok: false, error: 'Customer not found.' };
    }
    // Strip buyer-controlled order permission fields so suppliers can never overwrite them
    const {
      allow_supplier_order_entry: _a,
      supplier_order_permission_updated_at: _b,
      supplier_order_permission_updated_by: _c,
      ...safePatch
    } = patch;
    void _a; void _b; void _c;
    const updatedCustomer: SupplierCustomer = {
      ...existing,
      ...safePatch,
      id: existing.id,
      tenant_id: existing.tenant_id,
      created_at: existing.created_at,
    };
    set({
      customers: state.customers.map((c) => (c.tenant_id === tenantId && c.id === customerId ? updatedCustomer : c)),
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          tenant_id: tenantId,
          actor_name: state.session?.user.full_name ?? 'User',
          action: 'customer.updated',
          entity_type: 'supplier_customer',
          entity_id: customerId,
          metadata: { business_name: updatedCustomer.business_name, credit_limit: updatedCustomer.credit_limit, status: updatedCustomer.status },
          created_at: new Date().toISOString(),
        },
        ...state.auditLogs,
      ],
    });
    if (state.dataSource === 'supabase') {
      void sbUpdateCustomer(tenantId, customerId, safePatch).then(() => get().syncFromSupabase(tenantId));
    }
    return { ok: true, customer: updatedCustomer };
  },

  setSupplierOrderPermission: async (tenantId, customerId, allow) => {
    const state = get();
    const session = state.session;
    if (!session || session.activePortal !== 'buyer') {
      return { ok: false, error: 'Only the customer can change supplier order-on-behalf permission from the Buyer Portal.' };
    }
    const existing = state.customers.find((c) => c.tenant_id === tenantId && c.id === customerId);
    if (!existing) {
      return { ok: false, error: 'Supplier connection not found.' };
    }
    if (!existing.buyer_org_id || existing.buyer_org_id !== session.account.buyerOrgId) {
      return { ok: false, error: 'Unauthorized to update permission for this customer account.' };
    }
    const buyerRole = session.account.buyerRole;
    if (buyerRole && !['customer_owner', 'purchase_manager'].includes(buyerRole)) {
      return { ok: false, error: 'Only the customer owner or purchase manager can update supplier order permissions.' };
    }

    const updatedAt = new Date().toISOString();
    const prevCustomers = state.customers;

    // Optimistic update
    set({
      customers: state.customers.map((c) =>
        c.tenant_id === tenantId && c.id === customerId
          ? {
              ...c,
              allow_supplier_order_entry: allow,
              supplier_order_permission_updated_at: updatedAt,
              supplier_order_permission_updated_by: session.user.id,
            }
          : c
      ),
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          tenant_id: tenantId,
          actor_name: session.user.full_name,
          action: 'customer.supplier_order_permission_updated',
          entity_type: 'supplier_customer',
          entity_id: customerId,
          metadata: {
            customer_name: existing.business_name,
            allow_supplier_order_entry: allow,
          },
          created_at: updatedAt,
        },
        ...state.auditLogs,
      ],
      notifications: [
        {
          id: `notif-${Date.now()}`,
          tenant_id: tenantId,
          user_id: state.tenants.find((t) => t.id === tenantId)?.owner_user_id ?? 'system',
          event_type: 'supplier_order_permission',
          title: allow ? 'Order-on-Behalf Permission Granted' : 'Order-on-Behalf Permission Revoked',
          body: `${existing.business_name} ${allow ? 'enabled' : 'disabled'} supplier order entry on their behalf.`,
          link: '/app/customers',
          is_read: false,
          created_at: updatedAt,
        },
        ...state.notifications,
      ],
    });

    if (state.dataSource === 'supabase') {
      const res = await sbSetSupplierOrderPermission(tenantId, customerId, allow);
      if (!res.ok) {
        // Revert optimistic update on failure
        set({ customers: prevCustomers });
        return { ok: false, error: res.error ?? 'Failed to update permission.' };
      }
      if (res.updatedAt) {
        set((s) => ({
          customers: s.customers.map((c) =>
            c.tenant_id === tenantId && c.id === customerId
              ? { ...c, supplier_order_permission_updated_at: res.updatedAt }
              : c
          ),
        }));
      }
    }

    return { ok: true };
  },

  createSite: (tenantId, site) => {
    const created: CustomerSite = {
      ...site,
      id: `site-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: tenantId,
    };
    set({ sites: [...get().sites, created] });
    if (get().dataSource === 'supabase') {
      void sbCreateSite(tenantId, site).then(() => get().syncFromSupabase(tenantId));
    }
    return created;
  },

  updateSite: (tenantId, siteId, patch) => {
    const state = get();
    const existing = state.sites.find((s) => s.tenant_id === tenantId && s.id === siteId);
    if (!existing) {
      return { ok: false, error: 'Delivery site not found.' };
    }
    const updatedSite: CustomerSite = {
      ...existing,
      ...patch,
      id: existing.id,
      tenant_id: existing.tenant_id,
    };
    set({
      sites: state.sites.map((s) => (s.tenant_id === tenantId && s.id === siteId ? updatedSite : s)),
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          tenant_id: tenantId,
          actor_name: state.session?.user.full_name ?? 'User',
          action: 'customer_site.updated',
          entity_type: 'customer_site',
          entity_id: siteId,
          metadata: { site_name: updatedSite.site_name, status: updatedSite.status },
          created_at: new Date().toISOString(),
        },
        ...state.auditLogs,
      ],
    });
    if (state.dataSource === 'supabase') {
      void sbUpdateSite(tenantId, siteId, patch).then(() => get().syncFromSupabase(tenantId));
    }
    return { ok: true, site: updatedSite };
  },

  // -------------------------------------------------------------------------
  // Purchase & Inventory Actions
  // -------------------------------------------------------------------------

  upsertVendor: (tenantId, vendor) => {
    const state = get();
    if (!vendor.business_name.trim()) {
      return { ok: false, error: 'Vendor business name is required.' };
    }
    if (vendor.id) {
      const existing = state.vendors.find((v) => v.tenant_id === tenantId && v.id === vendor.id);
      if (!existing) return { ok: false, error: 'Vendor not found.' };
      const updated: Vendor = { ...existing, ...vendor, id: existing.id, tenant_id: tenantId, created_at: existing.created_at };
      set({
        vendors: state.vendors.map((v) => (v.id === existing.id ? updated : v)),
      });
      if (state.dataSource === 'supabase') {
        void sbUpdateVendor(tenantId, existing.id, vendor).then(() => get().syncFromSupabase(tenantId));
      }
      return { ok: true, vendor: updated };
    }
    const created: Vendor = {
      ...vendor,
      id: `vnd-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: tenantId,
      vendor_code: vendor.vendor_code || `VND-${String(state.vendors.filter((v) => v.tenant_id === tenantId).length + 1).padStart(3, '0')}`,
      created_at: new Date().toISOString().slice(0, 10),
    };
    set({ vendors: [created, ...state.vendors] });
    if (state.dataSource === 'supabase') {
      void sbCreateVendor(tenantId, {
        vendor_code: created.vendor_code,
        business_name: created.business_name,
        contact_person: created.contact_person,
        mobile: created.mobile,
        email: created.email,
        gstin: created.gstin,
        address: created.address,
        city: created.city,
        state: created.state,
        state_code: created.state_code,
        pin_code: created.pin_code,
        payment_terms: created.payment_terms,
        credit_period_days: created.credit_period_days,
        bank_details: created.bank_details,
        status: created.status,
      }).then(() => get().syncFromSupabase(tenantId));
    }
    return { ok: true, vendor: created };
  },

  toggleVendorStatus: (tenantId, vendorId, status) => {
    set({
      vendors: get().vendors.map((v) => (v.tenant_id === tenantId && v.id === vendorId ? { ...v, status } : v)),
    });
    if (get().dataSource === 'supabase') {
      void sbUpdateVendor(tenantId, vendorId, { status }).then(() => get().syncFromSupabase(tenantId));
    }
  },

  createPurchaseOrder: (params) => {
    const state = get();
    const vendor = state.vendors.find((v) => v.tenant_id === params.tenantId && v.id === params.vendorId);
    const tenant = state.tenants.find((t) => t.id === params.tenantId);
    if (!vendor) return { ok: false, error: 'Please select a valid vendor.' };
    const validLines = params.items.filter((i) => i.product_id && i.ordered_qty > 0 && i.unit_rate >= 0);
    if (!validLines.length) return { ok: false, error: 'Add at least one product line with quantity > 0.' };

    const isInterState = (tenant?.state_code ?? '07') !== vendor.state_code;
    let subtotal = 0;
    let cgstTotal = 0;
    let sgstTotal = 0;
    let igstTotal = 0;
    let grandTotal = 0;

    const poItems: PurchaseOrderItem[] = validLines.map((line) => {
      const prod = state.products.find((p) => p.tenant_id === params.tenantId && p.id === line.product_id);
      if (!prod) throw new Error(`Product ${line.product_id} not found.`);
      const gstRate = line.gst_rate_pct ?? prod.gst_rate_pct ?? 0;
      const calc = calculateGSTLine({
        quantity: line.ordered_qty,
        rate: line.unit_rate,
        discountPct: 0,
        gstRatePct: gstRate,
        isInterState,
        gstRegistered: Boolean(vendor.gstin),
        taxInclusive: false,
      });
      subtotal = round2(subtotal + calc.taxableAmount);
      cgstTotal = round2(cgstTotal + calc.cgstAmount);
      sgstTotal = round2(sgstTotal + calc.sgstAmount);
      igstTotal = round2(igstTotal + calc.igstAmount);
      grandTotal = round2(grandTotal + calc.lineTotal);
      return {
        id: `poi-${crypto.randomUUID().slice(0, 8)}`,
        product_id: prod.id,
        product_name: prod.name,
        unit_code: prod.unit_code,
        hsn_sac_code: prod.hsn_sac_code,
        ordered_qty: line.ordered_qty,
        received_qty: 0,
        unit_rate: line.unit_rate,
        gst_rate_pct: gstRate,
        taxable_amount: calc.taxableAmount,
        cgst_amount: calc.cgstAmount,
        sgst_amount: calc.sgstAmount,
        igst_amount: calc.igstAmount,
        line_total: calc.lineTotal,
      };
    });

    const { num: poNumber, nextCounters } = nextNumber(state.docCounters, 'PO');
    const created: PurchaseOrder = {
      id: `po-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: params.tenantId,
      po_number: poNumber,
      vendor_id: vendor.id,
      po_date: params.poDate,
      expected_date: params.expectedDate,
      status: params.status ?? 'ordered',
      is_inter_state: isInterState,
      subtotal_amount: subtotal,
      cgst_amount: cgstTotal,
      sgst_amount: sgstTotal,
      igst_amount: igstTotal,
      tax_amount: round2(cgstTotal + sgstTotal + igstTotal),
      grand_total: grandTotal,
      remarks: params.remarks,
      items: poItems,
      created_at: new Date().toISOString().slice(0, 10),
    };

    set({
      purchaseOrders: [created, ...state.purchaseOrders],
      docCounters: nextCounters,
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          tenant_id: params.tenantId,
          actor_name: state.session?.user.full_name ?? 'User',
          action: 'purchase_order.created',
          entity_type: 'purchase_order',
          entity_id: created.id,
          metadata: { po_number: poNumber, vendor: vendor.business_name, grand_total: grandTotal },
          created_at: new Date().toISOString(),
        },
        ...state.auditLogs,
      ],
    });
    if (state.dataSource === 'supabase') {
      void sbCreatePurchaseOrder(created).then(() => get().syncFromSupabase(params.tenantId));
    }
    return { ok: true, po: created };
  },

  updatePurchaseOrderStatus: (tenantId, poId, status) => {
    const state = get();
    const po = state.purchaseOrders.find((p) => p.tenant_id === tenantId && p.id === poId);
    if (!po) return { ok: false, error: 'Purchase order not found.' };
    if (po.status === 'received' && status === 'cancelled') {
      return { ok: false, error: 'Cannot cancel a fully received purchase order.' };
    }
    set({
      purchaseOrders: state.purchaseOrders.map((p) => (p.id === poId ? { ...p, status } : p)),
    });
    if (state.dataSource === 'supabase') {
      void sbUpdatePurchaseOrderStatus(tenantId, poId, status).then(() => get().syncFromSupabase(tenantId));
    }
    return { ok: true };
  },

  recordGoodsReceipt: (params) => {
    const state = get();
    const po = state.purchaseOrders.find((p) => p.tenant_id === params.tenantId && p.id === params.poId);
    if (!po || po.status === 'cancelled' || po.status === 'received') {
      return { ok: false, error: 'This purchase order is not eligible for goods receipt.' };
    }

    const grnItems: GoodsReceiptItem[] = [];
    for (const line of params.items) {
      if (line.received_qty <= 0) continue;
      const poItem = po.items.find((i) => i.id === line.po_item_id);
      if (!poItem) return { ok: false, error: 'PO item not found.' };
      if (round2(poItem.received_qty + line.received_qty) > poItem.ordered_qty) {
        return { ok: false, error: `Received qty exceeds ordered qty for ${poItem.product_name}.` };
      }
      grnItems.push({
        id: `grni-${crypto.randomUUID().slice(0, 8)}`,
        po_item_id: poItem.id,
        product_id: poItem.product_id,
        product_name: poItem.product_name,
        unit_code: poItem.unit_code,
        received_qty: line.received_qty,
        unit_rate: poItem.unit_rate,
        batch_number: line.batch_number?.trim() || undefined,
        expiry_date: line.expiry_date || undefined,
      });
    }

    if (!grnItems.length) {
      return { ok: false, error: 'Enter at least one received quantity greater than 0.' };
    }

    const { num: grnNumber, nextCounters } = nextNumber(state.docCounters, 'GRN');
    const totalValue = round2(grnItems.reduce((s, i) => s + i.received_qty * i.unit_rate, 0));

    const grn: GoodsReceipt = {
      id: `grn-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: params.tenantId,
      grn_number: grnNumber,
      po_id: po.id,
      po_number: po.po_number,
      vendor_id: po.vendor_id,
      vendor_bill_number: params.vendorBillNumber?.trim() || undefined,
      received_date: params.receivedDate,
      warehouse_location: params.warehouseLocation || 'Main Store',
      remarks: params.remarks,
      total_value: totalValue,
      items: grnItems,
      created_at: params.receivedDate,
    };

    // Update PO received quantities & status
    const updatedPOs = state.purchaseOrders.map((p) => {
      if (p.id !== po.id) return p;
      const nextItems = p.items.map((pi) => {
        const match = grnItems.find((gi) => gi.po_item_id === pi.id);
        return match ? { ...pi, received_qty: round2(pi.received_qty + match.received_qty) } : pi;
      });
      const anyRemaining = nextItems.some((pi) => pi.received_qty < pi.ordered_qty);
      return {
        ...p,
        items: nextItems,
        status: (anyRemaining ? 'partially_received' : 'received') as PurchaseOrderStatus,
      };
    });

    // Update Inventory stock & weighted average cost + create stock movements
    const nextInv = [...state.inventoryItems];
    const newMovements: StockMovement[] = [];
    const actor = state.session?.user.full_name ?? 'User';

    for (const gi of grnItems) {
      const idx = nextInv.findIndex((x) => x.tenant_id === params.tenantId && x.product_id === gi.product_id);
      if (idx >= 0) {
        const cur = nextInv[idx];
        const prevQty = Math.max(0, cur.stock_qty);
        const newQty = round2(cur.stock_qty + gi.received_qty);
        const totalCostBasis = prevQty * cur.avg_cost + gi.received_qty * gi.unit_rate;
        const newAvgCost = newQty > 0 ? round2(totalCostBasis / (prevQty + gi.received_qty)) : gi.unit_rate;
        nextInv[idx] = {
          ...cur,
          stock_qty: newQty,
          avg_cost: newAvgCost,
          warehouse_location: params.warehouseLocation || cur.warehouse_location,
          last_restocked_at: params.receivedDate,
          updated_at: params.receivedDate,
        };
        newMovements.push({
          id: `sm-${crypto.randomUUID().slice(0, 8)}`,
          tenant_id: params.tenantId,
          product_id: gi.product_id,
          product_name: gi.product_name,
          unit_code: gi.unit_code,
          movement_type: 'purchase_inward',
          qty_in: gi.received_qty,
          qty_out: 0,
          balance_after: newQty,
          unit_cost: gi.unit_rate,
          reference_doc: grnNumber,
          remarks: `Inward against ${po.po_number}${gi.batch_number ? ` • Batch ${gi.batch_number}` : ''}`,
          created_by: actor,
          created_at: params.receivedDate,
        });
      } else {
        const createdInv: InventoryItem = {
          id: `inv-item-${gi.product_id}`,
          tenant_id: params.tenantId,
          product_id: gi.product_id,
          stock_qty: gi.received_qty,
          reorder_level: 10,
          target_level: 100,
          avg_cost: gi.unit_rate,
          warehouse_location: params.warehouseLocation || 'Main Store',
          last_restocked_at: params.receivedDate,
          updated_at: params.receivedDate,
        };
        nextInv.push(createdInv);
        newMovements.push({
          id: `sm-${crypto.randomUUID().slice(0, 8)}`,
          tenant_id: params.tenantId,
          product_id: gi.product_id,
          product_name: gi.product_name,
          unit_code: gi.unit_code,
          movement_type: 'purchase_inward',
          qty_in: gi.received_qty,
          qty_out: 0,
          balance_after: gi.received_qty,
          unit_cost: gi.unit_rate,
          reference_doc: grnNumber,
          remarks: `Inward against ${po.po_number}`,
          created_by: actor,
          created_at: params.receivedDate,
        });
      }
    }

    const vendorBillLedgerEntry: VendorLedgerEntry = {
      id: `vled-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: params.tenantId,
      vendor_id: po.vendor_id,
      entry_date: params.receivedDate,
      doc_type: 'purchase_bill',
      doc_id: grn.id,
      doc_number: grnNumber,
      particulars: `Goods received against ${po.po_number}${params.vendorBillNumber?.trim() ? ` (Bill ${params.vendorBillNumber.trim()})` : ''}`,
      debit: 0,
      credit: totalValue,
      created_at: params.receivedDate,
    };

    set({
      purchaseOrders: updatedPOs,
      goodsReceipts: [grn, ...state.goodsReceipts],
      inventoryItems: nextInv,
      stockMovements: [...newMovements, ...state.stockMovements],
      vendorLedgerEntries: [...state.vendorLedgerEntries, vendorBillLedgerEntry],
      docCounters: nextCounters,
    });
    if (state.dataSource === 'supabase') {
      const updatedPo = updatedPOs.find((p) => p.id === po.id);
      void sbRecordGoodsReceipt({
        grn,
        poStatus: updatedPo?.status ?? 'partially_received',
        poItemUpdates: (updatedPo?.items ?? []).map((it) => ({ id: it.id, received_qty: it.received_qty })),
        ledgerEntry: {
          tenant_id: vendorBillLedgerEntry.tenant_id,
          vendor_id: vendorBillLedgerEntry.vendor_id,
          entry_date: vendorBillLedgerEntry.entry_date,
          doc_type: vendorBillLedgerEntry.doc_type,
          doc_number: vendorBillLedgerEntry.doc_number,
          particulars: vendorBillLedgerEntry.particulars,
          debit: vendorBillLedgerEntry.debit,
          credit: vendorBillLedgerEntry.credit,
        },
      }).then(() => get().syncFromSupabase(params.tenantId));
    }
    return { ok: true, grn };
  },

  recordStockAdjustment: (params) => {
    const state = get();
    const prod = state.products.find((p) => p.tenant_id === params.tenantId && p.id === params.productId);
    if (!prod) return { ok: false, error: 'Product not found.' };
    if (params.quantity <= 0) return { ok: false, error: 'Quantity must be greater than 0.' };

    const today = new Date().toISOString().slice(0, 10);
    const isInward = ['opening_stock', 'adjustment_in', 'return_in'].includes(params.movementType);
    const existingIdx = state.inventoryItems.findIndex((i) => i.tenant_id === params.tenantId && i.product_id === params.productId);
    const curItem: InventoryItem =
      existingIdx >= 0
        ? state.inventoryItems[existingIdx]
        : {
            id: `inv-item-${prod.id}`,
            tenant_id: params.tenantId,
            product_id: prod.id,
            stock_qty: 0,
            reorder_level: 10,
            target_level: 100,
            avg_cost: params.unitCost ?? round2(prod.default_selling_price * 0.75),
            warehouse_location: 'Main Store',
            updated_at: today,
          };

    const nextQty = isInward
      ? round2(curItem.stock_qty + params.quantity)
      : round2(Math.max(0, curItem.stock_qty - params.quantity));
    const unitCost = params.unitCost && params.unitCost > 0 ? params.unitCost : curItem.avg_cost;

    const updatedItem: InventoryItem = {
      ...curItem,
      stock_qty: nextQty,
      avg_cost: params.movementType === 'opening_stock' && params.unitCost ? params.unitCost : curItem.avg_cost,
      last_restocked_at: isInward ? today : curItem.last_restocked_at,
      updated_at: today,
    };

    const nextInv =
      existingIdx >= 0
        ? state.inventoryItems.map((i, idx) => (idx === existingIdx ? updatedItem : i))
        : [...state.inventoryItems, updatedItem];

    const movement: StockMovement = {
      id: `sm-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: params.tenantId,
      product_id: prod.id,
      product_name: prod.name,
      unit_code: prod.unit_code,
      movement_type: params.movementType,
      qty_in: isInward ? params.quantity : 0,
      qty_out: isInward ? 0 : params.quantity,
      balance_after: nextQty,
      unit_cost: unitCost,
      reference_doc: params.referenceDoc?.trim() || `ADJ-${Date.now().toString().slice(-5)}`,
      remarks: params.remarks?.trim() || undefined,
      created_by: state.session?.user.full_name ?? 'User',
      created_at: today,
    };

    set({
      inventoryItems: nextInv,
      stockMovements: [movement, ...state.stockMovements],
    });
    if (state.dataSource === 'supabase') {
      void sbRecordStockAdjustment({
        tenantId: params.tenantId,
        productId: params.productId,
        movementType: params.movementType,
        qty: params.quantity,
        unitCost: params.unitCost,
        referenceNumber: movement.reference_doc,
        remarks: movement.remarks,
      }).then(() => get().syncFromSupabase(params.tenantId));
    }
    return { ok: true, item: updatedItem };
  },

  updateInventoryConfig: (tenantId, productId, patch) => {
    const state = get();
    const today = new Date().toISOString().slice(0, 10);
    const exists = state.inventoryItems.some((i) => i.tenant_id === tenantId && i.product_id === productId);
    if (exists) {
      set({
        inventoryItems: state.inventoryItems.map((i) =>
          i.tenant_id === tenantId && i.product_id === productId ? { ...i, ...patch, updated_at: today } : i
        ),
      });
    } else {
      const prod = state.products.find((p) => p.tenant_id === tenantId && p.id === productId);
      if (!prod) return;
      set({
        inventoryItems: [
          ...state.inventoryItems,
          {
            id: `inv-item-${prod.id}`,
            tenant_id: tenantId,
            product_id: prod.id,
            stock_qty: 0,
            reorder_level: patch.reorder_level ?? 10,
            target_level: patch.target_level ?? 100,
            avg_cost: round2(prod.default_selling_price * 0.75),
            warehouse_location: patch.warehouse_location ?? 'Main Store',
            updated_at: today,
          },
        ],
      });
    }
    if (state.dataSource === 'supabase') {
      void sbUpdateInventoryConfig(tenantId, productId, patch).then(() => get().syncFromSupabase(tenantId));
    }
  },

  recordVendorPayment: (params) => {
    const state = get();
    const vendor = state.vendors.find((v) => v.tenant_id === params.tenantId && v.id === params.vendorId);
    if (!vendor) return { ok: false, error: 'Vendor not found.' };
    if (!Number.isFinite(params.amount) || params.amount <= 0) {
      return { ok: false, error: 'Payment amount must be greater than 0.' };
    }

    const amount = round2(params.amount);
    const { num: voucherNumber, nextCounters } = nextNumber(state.docCounters, 'VPAY');
    const payment: VendorPayment = {
      id: `vpay-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: params.tenantId,
      voucher_number: voucherNumber,
      vendor_id: vendor.id,
      po_id: params.poId || undefined,
      payment_date: params.paymentDate,
      payment_mode: params.paymentMode,
      amount,
      reference_number: params.referenceNumber?.trim() || undefined,
      bank_name: params.bankName?.trim() || undefined,
      remarks: params.remarks?.trim() || undefined,
      status: 'posted',
      created_at: params.paymentDate,
    };

    const ledgerEntry: VendorLedgerEntry = {
      id: `vled-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: params.tenantId,
      vendor_id: vendor.id,
      entry_date: params.paymentDate,
      doc_type: 'payment',
      doc_id: payment.id,
      doc_number: voucherNumber,
      particulars: `${params.paymentMode.replace('_', ' ').toUpperCase()} payment${
        params.referenceNumber?.trim() ? ` • Ref ${params.referenceNumber.trim()}` : ''
      }`,
      debit: amount,
      credit: 0,
      created_at: params.paymentDate,
    };

    set({
      vendorPayments: [payment, ...state.vendorPayments],
      vendorLedgerEntries: [...state.vendorLedgerEntries, ledgerEntry],
      docCounters: nextCounters,
    });
    if (state.dataSource === 'supabase') {
      void sbRecordVendorPayment(payment, {
        tenant_id: ledgerEntry.tenant_id,
        vendor_id: ledgerEntry.vendor_id,
        entry_date: ledgerEntry.entry_date,
        doc_type: ledgerEntry.doc_type,
        doc_number: ledgerEntry.doc_number,
        particulars: ledgerEntry.particulars,
        debit: ledgerEntry.debit,
        credit: ledgerEntry.credit,
      }).then(() => get().syncFromSupabase(params.tenantId));
    }
    return { ok: true, payment };
  },

  reverseVendorPayment: (tenantId, paymentId, reason) => {
    const state = get();
    const existing = state.vendorPayments.find((p) => p.tenant_id === tenantId && p.id === paymentId);
    if (!existing) return { ok: false, error: 'Vendor payment not found.' };
    if (existing.status === 'reversed') return { ok: false, error: 'Payment is already reversed.' };

    const today = new Date().toISOString().slice(0, 10);
    const revEntry: VendorLedgerEntry = {
      id: `vled-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: tenantId,
      vendor_id: existing.vendor_id,
      entry_date: today,
      doc_type: 'reversal',
      doc_id: existing.id,
      doc_number: `REV-${existing.voucher_number}`,
      particulars: `Reversal of ${existing.voucher_number}${reason.trim() ? ` — ${reason.trim()}` : ''}`,
      debit: 0,
      credit: existing.amount,
      created_at: today,
    };

    set({
      vendorPayments: state.vendorPayments.map((p) =>
        p.id === paymentId ? { ...p, status: 'reversed', reversed_at: today, reversal_reason: reason.trim() || 'Reversed' } : p
      ),
      vendorLedgerEntries: [...state.vendorLedgerEntries, revEntry],
    });
    if (state.dataSource === 'supabase') {
      void sbReverseVendorPayment(tenantId, paymentId, reason.trim() || 'Reversed', {
        tenant_id: revEntry.tenant_id,
        vendor_id: revEntry.vendor_id,
        entry_date: revEntry.entry_date,
        doc_type: revEntry.doc_type,
        doc_number: revEntry.doc_number,
        particulars: revEntry.particulars,
        debit: revEntry.debit,
        credit: revEntry.credit,
      }).then(() => get().syncFromSupabase(tenantId));
    }
    return { ok: true };
  },

  createVendorCreditNote: (params) => {
    const state = get();
    const vendor = state.vendors.find((v) => v.tenant_id === params.tenantId && v.id === params.vendorId);
    if (!vendor) return { ok: false, error: 'Vendor not found.' };
    const subtotal = round2(params.subtotalAmount);
    const tax = round2(params.taxAmount ?? 0);
    const total = round2(subtotal + tax);
    if (total <= 0) return { ok: false, error: 'Amount must be greater than 0.' };

    const { num: noteNumber, nextCounters } = nextNumber(state.docCounters, 'VCN');
    const note: VendorCreditNote = {
      id: `vcn-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: params.tenantId,
      note_number: noteNumber,
      vendor_id: vendor.id,
      po_id: params.poId || undefined,
      note_date: params.noteDate,
      reason: params.reason.trim() || 'Purchase Return / Credit Adjustment',
      subtotal_amount: subtotal,
      tax_amount: tax,
      total_amount: total,
      status: 'posted',
      remarks: params.remarks?.trim() || undefined,
      created_at: params.noteDate,
    };

    const ledgerEntry: VendorLedgerEntry = {
      id: `vled-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: params.tenantId,
      vendor_id: vendor.id,
      entry_date: params.noteDate,
      doc_type: 'credit_note',
      doc_id: note.id,
      doc_number: noteNumber,
      particulars: `Vendor Credit Note — ${note.reason}`,
      debit: total,
      credit: 0,
      created_at: params.noteDate,
    };

    set({
      vendorCreditNotes: [note, ...state.vendorCreditNotes],
      vendorLedgerEntries: [...state.vendorLedgerEntries, ledgerEntry],
      docCounters: nextCounters,
    });
    if (state.dataSource === 'supabase') {
      void sbCreateVendorCreditNote(note, {
        tenant_id: ledgerEntry.tenant_id,
        vendor_id: ledgerEntry.vendor_id,
        entry_date: ledgerEntry.entry_date,
        doc_type: ledgerEntry.doc_type,
        doc_number: ledgerEntry.doc_number,
        particulars: ledgerEntry.particulars,
        debit: ledgerEntry.debit,
        credit: ledgerEntry.credit,
      }).then(() => get().syncFromSupabase(params.tenantId));
    }
    return { ok: true, note };
  },

  createVendorDebitNote: (params) => {
    const state = get();
    const vendor = state.vendors.find((v) => v.tenant_id === params.tenantId && v.id === params.vendorId);
    if (!vendor) return { ok: false, error: 'Vendor not found.' };
    const subtotal = round2(params.subtotalAmount);
    const tax = round2(params.taxAmount ?? 0);
    const total = round2(subtotal + tax);
    if (total <= 0) return { ok: false, error: 'Amount must be greater than 0.' };

    const { num: noteNumber, nextCounters } = nextNumber(state.docCounters, 'VDN');
    const note: VendorDebitNote = {
      id: `vdn-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: params.tenantId,
      note_number: noteNumber,
      vendor_id: vendor.id,
      po_id: params.poId || undefined,
      note_date: params.noteDate,
      reason: params.reason.trim() || 'Additional Charge / Debit Adjustment',
      subtotal_amount: subtotal,
      tax_amount: tax,
      total_amount: total,
      status: 'posted',
      remarks: params.remarks?.trim() || undefined,
      created_at: params.noteDate,
    };

    const ledgerEntry: VendorLedgerEntry = {
      id: `vled-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: params.tenantId,
      vendor_id: vendor.id,
      entry_date: params.noteDate,
      doc_type: 'debit_note',
      doc_id: note.id,
      doc_number: noteNumber,
      particulars: `Vendor Debit Note — ${note.reason}`,
      debit: 0,
      credit: total,
      created_at: params.noteDate,
    };

    set({
      vendorDebitNotes: [note, ...state.vendorDebitNotes],
      vendorLedgerEntries: [...state.vendorLedgerEntries, ledgerEntry],
      docCounters: nextCounters,
    });
    if (state.dataSource === 'supabase') {
      void sbCreateVendorDebitNote(note, {
        tenant_id: ledgerEntry.tenant_id,
        vendor_id: ledgerEntry.vendor_id,
        entry_date: ledgerEntry.entry_date,
        doc_type: ledgerEntry.doc_type,
        doc_number: ledgerEntry.doc_number,
        particulars: ledgerEntry.particulars,
        debit: ledgerEntry.debit,
        credit: ledgerEntry.credit,
      }).then(() => get().syncFromSupabase(params.tenantId));
    }
    return { ok: true, note };
  },

  upsertCustomerPrice: (tenantId, customerId, productId, rate) => {
    const state = get();
    const today = new Date().toISOString().slice(0, 10);
    const exists = state.customerPrices.find((cp) => cp.tenant_id === tenantId && cp.customer_id === customerId && cp.product_id === productId);
    if (exists) {
      set({
        customerPrices: state.customerPrices.map((cp) => (cp.id === exists.id ? { ...cp, rate, updated_at: today } : cp)),
      });
    } else {
      set({
        customerPrices: [
          ...state.customerPrices,
          { id: `cp-${crypto.randomUUID().slice(0, 8)}`, tenant_id: tenantId, customer_id: customerId, product_id: productId, rate, effective_from: today, is_active: true, updated_at: today },
        ],
      });
    }
    if (state.dataSource === 'supabase') {
      void sbUpsertCustomerPrice(tenantId, customerId, productId, rate).then(() => get().syncFromSupabase(tenantId));
    }
  },

  upsertSitePrice: (tenantId, customerId, siteId, productId, rate) => {
    const state = get();
    const today = new Date().toISOString().slice(0, 10);
    const exists = state.sitePrices.find((sp) => sp.tenant_id === tenantId && sp.site_id === siteId && sp.product_id === productId);
    if (exists) {
      set({
        sitePrices: state.sitePrices.map((sp) => (sp.id === exists.id ? { ...sp, rate, updated_at: today } : sp)),
      });
    } else {
      set({
        sitePrices: [
          ...state.sitePrices,
          { id: `sp-${crypto.randomUUID().slice(0, 8)}`, tenant_id: tenantId, customer_id: customerId, site_id: siteId, product_id: productId, rate, effective_from: today, is_active: true, updated_at: today },
        ],
      });
    }
    if (state.dataSource === 'supabase') {
      void sbUpsertSitePrice(tenantId, customerId, siteId, productId, rate).then(() => get().syncFromSupabase(tenantId));
    }
  },

  createInvitation: (tenantId, customerId, email, mobile) => {
    const cust = get().customers.find((c) => c.id === customerId);
    const inv: Invitation = {
      id: `invt-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: tenantId,
      customer_id: customerId,
      customer_name: cust?.business_name ?? 'Customer',
      email,
      mobile,
      token: `ss_inv_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`,
      status: 'pending',
      expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
      created_at: new Date().toISOString(),
    };
    set({ invitations: [inv, ...get().invitations] });
    if (get().dataSource === 'supabase') {
      void sbCreateCustomerInvitation(tenantId, customerId, inv.token, email, mobile);
    }
    return inv;
  },

  acceptInvitation: (token, buyerOrgId) => {
    const state = get();
    const inv = state.invitations.find((i) => i.token === token);
    if (!inv) return { ok: false, error: 'Invalid invitation token.' };
    if (inv.status !== 'pending') return { ok: false, error: 'Invitation has already been used or revoked.' };
    if (new Date(inv.expires_at).getTime() < Date.now()) return { ok: false, error: 'Invitation has expired.' };

    set({
      invitations: state.invitations.map((i) => (i.id === inv.id ? { ...i, status: 'accepted' } : i)),
      customers: state.customers.map((c) => (c.id === inv.customer_id ? { ...c, buyer_org_id: buyerOrgId } : c)),
    });
    return { ok: true };
  },

  acceptInvitationRemote: async (token) => {
    const clean = token.trim();
    if (!clean) return { ok: false, error: 'Invitation token is required.' };
    if (!supabase) return { ok: false, error: 'Supabase not configured.' };
    const res = await sbAcceptInvitation(clean);
    if (!res.ok || !res.result) {
      return { ok: false, error: res.error ?? 'Invalid invitation token.' };
    }
    await get().hydrateSupabaseSession();
    return { ok: true, type: res.result.type };
  },

  placeOrder: (params) => {
    const state = get();
    if (params.idempotencyKey) {
      const existing = state.orders.find((o) => o.tenant_id === params.tenantId && o.idempotency_key === params.idempotencyKey);
      if (existing) return { ok: true, order: existing };
    }

    const sub = state.subscriptions.find((s) => s.tenant_id === params.tenantId);
    if (sub && ['expired', 'suspended', 'cancelled'].includes(sub.status)) {
      return { ok: false, error: 'Supplier subscription is expired or suspended. Order placement is restricted.' };
    }

    const cust = state.customers.find((c) => c.tenant_id === params.tenantId && c.id === params.customerId);
    const site = state.sites.find((s) => s.tenant_id === params.tenantId && s.id === params.siteId);
    const tenant = state.tenants.find((t) => t.id === params.tenantId);
    if (!cust || cust.status !== 'active') return { ok: false, error: 'Customer account is not active.' };
    if (cust.orders_paused) {
      return {
        ok: false,
        error:
          cust.orders_paused_reason ||
          'Orders are temporarily paused for this customer due to overdue balance. Resume orders from Smart Payment Recovery first.',
      };
    }
    if (!site || site.status !== 'active') return { ok: false, error: 'Delivery site is not active.' };
    if (!params.items.length) return { ok: false, error: 'Order must contain at least one product.' };

    // Enforce buyer-controlled permission for supplier-on-behalf orders
    const isSupplierOnBehalf =
      params.source === 'supplier_admin' ||
      params.source === 'sales_employee' ||
      state.session?.activePortal === 'supplier';
    if (isSupplierOnBehalf) {
      const permission = canSupplierPlaceOrderOnBehalf(cust);
      if (!permission.allowed) {
        return {
          ok: false,
          error:
            permission.reason ??
            'This customer has not granted permission to place orders on their behalf.',
        };
      }
    }

    const { discountPct, source: discountSource } = resolveEffectiveDiscountPct({
      customerDiscountPct: cust.default_discount_pct,
      siteDiscountPct: site.site_discount_pct,
    });
    const isInterState = (tenant?.state_code ?? '07') !== cust.state_code;

    const orderId = `ord-${crypto.randomUUID().slice(0, 8)}`;
    let subtotal = 0;
    let discountTotal = 0;
    let taxableTotal = 0;
    let taxTotal = 0;
    let grandTotal = 0;

    const orderItems = params.items.map((item) => {
      const prod = state.products.find((p) => p.tenant_id === params.tenantId && p.id === item.product_id && !p.is_archived);
      if (!prod) throw new Error(`Product ${item.product_id} not found.`);
      const { rate, source } = resolveEffectivePrice({
        product: prod,
        customerId: cust.id,
        siteId: site.id,
        customerPrices: state.customerPrices,
        sitePrices: state.sitePrices,
      });
      const calc = calculateGSTLine({
        quantity: item.quantity,
        rate,
        discountPct,
        gstRatePct: prod.gst_rate_pct,
        isInterState,
        gstRegistered: tenant?.gst_registered ?? true,
        taxInclusive: state.businessSettings.find((b) => b.tenant_id === params.tenantId)?.tax_inclusive_pricing ?? false,
      });
      subtotal = round2(subtotal + calc.grossAmount);
      discountTotal = round2(discountTotal + calc.discountAmount);
      taxableTotal = round2(taxableTotal + calc.taxableAmount);
      taxTotal = round2(taxTotal + calc.taxAmount);
      grandTotal = round2(grandTotal + calc.lineTotal);

      return {
        id: `oi-${crypto.randomUUID().slice(0, 8)}`,
        tenant_id: params.tenantId,
        order_id: orderId,
        product_id: prod.id,
        product_name_snapshot: prod.name,
        unit_code: prod.unit_code,
        hsn_sac_code: prod.hsn_sac_code,
        gst_rate_pct: prod.gst_rate_pct,
        ordered_qty: item.quantity,
        delivered_qty: 0,
        unit_rate: rate,
        rate_source: source,
        line_subtotal: calc.grossAmount,
        line_discount: calc.discountAmount,
        line_taxable: calc.taxableAmount,
        line_tax: calc.taxAmount,
        line_total: calc.lineTotal,
      };
    });

    const credit = calculateCreditSummary({
      creditLimit: cust.credit_limit,
      creditLimitEnabled: cust.credit_limit_enabled,
      ledgerEntries: state.ledgerEntries,
      orders: state.orders,
      customerId: cust.id,
    });

    if (credit.creditLimitEnabled && grandTotal > credit.available && !params.creditOverride) {
      return {
        ok: false,
        error: `Credit limit exceeded. Available Credit: ₹${credit.available.toFixed(2)}, Order Total: ₹${grandTotal.toFixed(2)}`,
      };
    }

    const settings = state.businessSettings.find((b) => b.tenant_id === params.tenantId);
    const { num: orderNumber, nextCounters } = nextNumber(state.docCounters, settings?.order_prefix ?? 'ORD');

    const newOrder: Order = {
      id: orderId,
      tenant_id: params.tenantId,
      order_number: orderNumber,
      order_date: new Date().toISOString().slice(0, 10),
      delivery_date: params.deliveryDate,
      customer_id: cust.id,
      site_id: site.id,
      status: 'pending',
      billing_status: 'unbilled',
      payment_status: 'unpaid',
      source: params.source ?? 'customer_portal',
      subtotal_amount: subtotal,
      discount_pct: discountPct,
      discount_amount: discountTotal,
      discount_source: discountSource,
      taxable_amount: taxableTotal,
      tax_amount: taxTotal,
      total_amount: grandTotal,
      reserved_credit_amount: grandTotal,
      credit_override: Boolean(params.creditOverride),
      credit_override_reason: params.creditOverrideReason,
      remarks: params.remarks,
      idempotency_key: params.idempotencyKey,
      created_at: new Date().toISOString().slice(0, 10),
      created_at_iso: new Date().toISOString(),
      created_by: state.session?.user.id ?? 'system',
      items: orderItems,
    };

    set({
      orders: [newOrder, ...state.orders],
      docCounters: nextCounters,
      notifications: [
        {
          id: `notif-${Date.now()}`,
          tenant_id: params.tenantId,
          user_id: tenant?.owner_user_id ?? 'usr-sup1-owner',
          event_type: 'new_order',
          title: `New Order ${orderNumber}`,
          body: `${cust.business_name} (${site.site_name}) placed an order for ₹${grandTotal.toFixed(2)}.`,
          link: '/app/orders',
          is_read: false,
          created_at: new Date().toISOString(),
        },
        ...state.notifications,
      ],
    });

    if (state.dataSource === 'supabase') {
      void sbPlaceOrder(params).then(() => get().syncFromSupabase(params.tenantId));
    }

    return { ok: true, order: newOrder };
  },

  updateOrderStatus: (tenantId, orderId, status, reason) => {
    const state = get();
    const order = state.orders.find((o) => o.tenant_id === tenantId && o.id === orderId);
    if (!order) return { ok: false, error: 'Order not found.' };
    const releaseCredit = ['rejected', 'cancelled', 'delivered', 'closed'].includes(status);
    set({
      orders: state.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status,
              rejection_reason: reason ?? o.rejection_reason,
              reserved_credit_amount: releaseCredit ? 0 : o.reserved_credit_amount,
            }
          : o
      ),
    });
    if (state.dataSource === 'supabase') {
      void sbUpdateOrderStatus(tenantId, orderId, status, reason).then(() => get().syncFromSupabase(tenantId));
    }
    return { ok: true };
  },

  buyerEditOrder: async (params) => {
    const state = get();
    const order = state.orders.find((o) => o.tenant_id === params.tenantId && o.id === params.orderId);
    if (!order) return { ok: false, error: 'Order not found.' };

    const settings = state.businessSettings.find((b) => b.tenant_id === params.tenantId);
    const hasDeliveries = state.deliveries.some(
      (d) => d.tenant_id === params.tenantId && d.order_id === params.orderId
    );
    const mod = getBuyerOrderModificationStatus({ order, settings, hasDeliveries });
    if (!mod.allowed) {
      return { ok: false, error: mod.reason ?? 'Order can no longer be edited.' };
    }
    if (!params.items.length) {
      return { ok: false, error: 'Order must contain at least one product.' };
    }

    if (state.dataSource === 'supabase') {
      const res = await sbBuyerUpdateOrder(params);
      if (!res.ok) return { ok: false, error: res.error ?? 'Failed to update order.' };
      await get().syncFromSupabase(params.tenantId);
      const updated = get().orders.find((o) => o.tenant_id === params.tenantId && o.id === params.orderId);
      return { ok: true, order: updated };
    }

    const cust = state.customers.find((c) => c.tenant_id === params.tenantId && c.id === order.customer_id);
    const site = state.sites.find((s) => s.tenant_id === params.tenantId && s.id === order.site_id);
    const tenant = state.tenants.find((t) => t.id === params.tenantId);
    if (!cust || !site) return { ok: false, error: 'Customer or delivery site not found.' };

    const { discountPct, source: discountSource } = resolveEffectiveDiscountPct({
      customerDiscountPct: cust.default_discount_pct,
      siteDiscountPct: site.site_discount_pct,
    });
    const isInterState = (tenant?.state_code ?? '07') !== cust.state_code;

    let subtotal = 0;
    let discountTotal = 0;
    let taxableTotal = 0;
    let taxTotal = 0;
    let grandTotal = 0;

    const orderItems = [];
    for (const item of params.items) {
      if (item.quantity <= 0) {
        return { ok: false, error: 'Item quantity must be greater than zero.' };
      }
      const prod = state.products.find(
        (p) => p.tenant_id === params.tenantId && p.id === item.product_id && !p.is_archived && p.is_available
      );
      if (!prod) return { ok: false, error: 'One of the selected products is unavailable.' };
      if (item.quantity < prod.min_order_qty) {
        return { ok: false, error: `Quantity for ${prod.name} is below minimum order quantity (${prod.min_order_qty}).` };
      }
      const { rate, source } = resolveEffectivePrice({
        product: prod,
        customerId: cust.id,
        siteId: site.id,
        customerPrices: state.customerPrices,
        sitePrices: state.sitePrices,
      });
      const calc = calculateGSTLine({
        quantity: item.quantity,
        rate,
        discountPct,
        gstRatePct: prod.gst_rate_pct,
        isInterState,
        gstRegistered: tenant?.gst_registered ?? true,
        taxInclusive: settings?.tax_inclusive_pricing ?? false,
      });
      subtotal = round2(subtotal + calc.grossAmount);
      discountTotal = round2(discountTotal + calc.discountAmount);
      taxableTotal = round2(taxableTotal + calc.taxableAmount);
      taxTotal = round2(taxTotal + calc.taxAmount);
      grandTotal = round2(grandTotal + calc.lineTotal);
      orderItems.push({
        id: `oi-${crypto.randomUUID().slice(0, 8)}`,
        tenant_id: params.tenantId,
        order_id: order.id,
        product_id: prod.id,
        product_name_snapshot: prod.name,
        unit_code: prod.unit_code,
        hsn_sac_code: prod.hsn_sac_code,
        gst_rate_pct: prod.gst_rate_pct,
        ordered_qty: item.quantity,
        delivered_qty: 0,
        unit_rate: rate,
        rate_source: source,
        line_subtotal: calc.grossAmount,
        line_discount: calc.discountAmount,
        line_taxable: calc.taxableAmount,
        line_tax: calc.taxAmount,
        line_total: calc.lineTotal,
      });
    }

    const credit = calculateCreditSummary({
      creditLimit: cust.credit_limit,
      creditLimitEnabled: cust.credit_limit_enabled,
      ledgerEntries: state.ledgerEntries,
      orders: state.orders,
      customerId: cust.id,
    });
    const effectiveAvailable = round2(credit.available + order.reserved_credit_amount);
    if (credit.creditLimitEnabled && grandTotal > effectiveAvailable) {
      return {
        ok: false,
        error: `Credit limit exceeded. Available Credit: ₹${effectiveAvailable.toFixed(2)}, Updated Total: ₹${grandTotal.toFixed(2)}`,
      };
    }

    const updatedOrder: Order = {
      ...order,
      delivery_date: params.deliveryDate,
      remarks: params.remarks,
      discount_pct: discountPct,
      discount_source: discountSource,
      subtotal_amount: subtotal,
      discount_amount: discountTotal,
      taxable_amount: taxableTotal,
      tax_amount: taxTotal,
      total_amount: grandTotal,
      reserved_credit_amount: grandTotal,
      items: orderItems,
    };

    set({
      orders: state.orders.map((o) => (o.id === order.id ? updatedOrder : o)),
      notifications: [
        {
          id: `notif-${Date.now()}`,
          tenant_id: params.tenantId,
          user_id: tenant?.owner_user_id ?? 'usr-sup1-owner',
          event_type: 'order_edited',
          title: `Order ${order.order_number} Updated by Buyer`,
          body: `${cust.business_name} edited their pending order. New total: ₹${grandTotal.toFixed(2)}.`,
          link: '/app/orders',
          is_read: false,
          created_at: new Date().toISOString(),
        },
        ...state.notifications,
      ],
    });

    return { ok: true, order: updatedOrder };
  },

  buyerDeleteOrder: async (tenantId, orderId) => {
    const state = get();
    const order = state.orders.find((o) => o.tenant_id === tenantId && o.id === orderId);
    if (!order) return { ok: false, error: 'Order not found.' };

    const settings = state.businessSettings.find((b) => b.tenant_id === tenantId);
    const hasDeliveries = state.deliveries.some((d) => d.tenant_id === tenantId && d.order_id === orderId);
    const mod = getBuyerOrderModificationStatus({ order, settings, hasDeliveries });
    if (!mod.allowed) {
      return { ok: false, error: mod.reason ?? 'Order can no longer be deleted.' };
    }

    if (state.dataSource === 'supabase') {
      const res = await sbBuyerDeleteOrder(tenantId, orderId);
      if (!res.ok) return { ok: false, error: res.error ?? 'Failed to delete order.' };
      await get().syncFromSupabase(tenantId);
      return { ok: true };
    }

    const cust = state.customers.find((c) => c.tenant_id === tenantId && c.id === order.customer_id);
    const tenant = state.tenants.find((t) => t.id === tenantId);
    set({
      orders: state.orders.filter((o) => !(o.tenant_id === tenantId && o.id === orderId)),
      notifications: [
        {
          id: `notif-${Date.now()}`,
          tenant_id: tenantId,
          user_id: tenant?.owner_user_id ?? 'usr-sup1-owner',
          event_type: 'order_deleted',
          title: `Order ${order.order_number} Deleted by Buyer`,
          body: `${cust?.business_name ?? 'Buyer'} deleted their pending order (₹${order.total_amount.toFixed(2)}).`,
          link: '/app/orders',
          is_read: false,
          created_at: new Date().toISOString(),
        },
        ...state.notifications,
      ],
    });
    return { ok: true };
  },

  applyOrderItemDecision: ({ tenantId, orderId, itemDecisions, overallReason }) => {
    const state = get();
    const order = state.orders.find((o) => o.tenant_id === tenantId && o.id === orderId);
    if (!order) return { ok: false, error: 'Order not found.' };

    const updatedItems = order.items.map((it) => {
      const dec = itemDecisions[it.id];
      if (!dec) return it;
      return {
        ...it,
        approval_status: dec.status,
        rejection_reason: dec.status === 'rejected' ? dec.reason?.trim() || 'Rejected by supplier' : undefined,
      };
    });

    const approvedItems = updatedItems.filter((it) => it.approval_status !== 'rejected');
    const rejectedItems = updatedItems.filter((it) => it.approval_status === 'rejected');

    const nextStatus: OrderStatus = approvedItems.length === 0 ? 'rejected' : 'accepted';
    const nextSubtotal = round2(approvedItems.reduce((s, it) => s + it.line_subtotal, 0));
    const nextDiscount = round2(approvedItems.reduce((s, it) => s + it.line_discount, 0));
    const nextTaxable = round2(approvedItems.reduce((s, it) => s + it.line_taxable, 0));
    const nextTax = round2(approvedItems.reduce((s, it) => s + it.line_tax, 0));
    const nextTotal = round2(approvedItems.reduce((s, it) => s + it.line_total, 0));
    const nextReservedCredit = nextStatus === 'rejected' ? 0 : nextTotal;

    const rejectedSummary =
      rejectedItems.length > 0
        ? `Rejected items: ${rejectedItems
            .map((it) => `${it.product_name_snapshot} (${it.ordered_qty} ${it.unit_code})${it.rejection_reason ? ` - ${it.rejection_reason}` : ''}`)
            .join('; ')}`
        : undefined;
    const finalReason = [overallReason?.trim(), rejectedSummary].filter(Boolean).join(' | ') || undefined;

    set({
      orders: state.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: nextStatus,
              items: updatedItems,
              subtotal_amount: nextStatus === 'rejected' ? o.subtotal_amount : nextSubtotal,
              discount_amount: nextStatus === 'rejected' ? o.discount_amount : nextDiscount,
              taxable_amount: nextStatus === 'rejected' ? o.taxable_amount : nextTaxable,
              tax_amount: nextStatus === 'rejected' ? o.tax_amount : nextTax,
              total_amount: nextStatus === 'rejected' ? o.total_amount : nextTotal,
              reserved_credit_amount: nextReservedCredit,
              rejection_reason: finalReason ?? o.rejection_reason,
            }
          : o
      ),
    });

    if (state.dataSource === 'supabase') {
      void sbApplyOrderItemDecision({
        tenantId,
        orderId,
        status: nextStatus,
        subtotalAmount: nextStatus === 'rejected' ? order.subtotal_amount : nextSubtotal,
        discountAmount: nextStatus === 'rejected' ? order.discount_amount : nextDiscount,
        taxableAmount: nextStatus === 'rejected' ? order.taxable_amount : nextTaxable,
        taxAmount: nextStatus === 'rejected' ? order.tax_amount : nextTax,
        totalAmount: nextStatus === 'rejected' ? order.total_amount : nextTotal,
        reservedCreditAmount: nextReservedCredit,
        rejectionReason: finalReason,
      }).then(() => get().syncFromSupabase(tenantId));
    }

    return {
      ok: true,
      status: nextStatus,
      approvedCount: approvedItems.length,
      rejectedCount: rejectedItems.length,
    };
  },

  recordDelivery: (params) => {
    const state = get();
    if (params.idempotencyKey) {
      const existing = state.deliveries.find((d) => d.tenant_id === params.tenantId && d.idempotency_key === params.idempotencyKey);
      if (existing) return { ok: true, delivery: existing };
    }

    const order = state.orders.find((o) => o.tenant_id === params.tenantId && o.id === params.orderId);
    if (!order || ['cancelled', 'rejected', 'draft'].includes(order.status)) {
      return { ok: false, error: 'Order is not eligible for delivery.' };
    }

    const deliveryId = `del-${crypto.randomUUID().slice(0, 8)}`;
    const deliveryItems: DeliveryItem[] = [];

    for (const item of params.items) {
      if (item.delivered_qty <= 0) continue;
      const oi = order.items.find((x) => x.id === item.order_item_id);
      if (!oi) return { ok: false, error: 'Order item not found.' };
      if (round2(oi.delivered_qty + item.delivered_qty) > oi.ordered_qty) {
        return { ok: false, error: `Delivered qty exceeds ordered qty for ${oi.product_name_snapshot}.` };
      }
      deliveryItems.push({
        id: `di-${crypto.randomUUID().slice(0, 8)}`,
        tenant_id: params.tenantId,
        delivery_id: deliveryId,
        order_item_id: oi.id,
        product_id: oi.product_id,
        product_name: oi.product_name_snapshot,
        unit_code: oi.unit_code,
        delivered_qty: item.delivered_qty,
        billed_qty: 0,
        original_rate: oi.unit_rate,
        billing_rate: oi.unit_rate,
        gst_rate_pct: oi.gst_rate_pct,
      });
    }

    if (!deliveryItems.length) return { ok: false, error: 'Enter at least one delivered quantity > 0.' };

    const settings = state.businessSettings.find((b) => b.tenant_id === params.tenantId);
    let challanNum: string | undefined;
    let nextCounters = state.docCounters;
    if (params.generateChallan !== false) {
      const res = nextNumber(state.docCounters, settings?.challan_prefix ?? 'DC');
      challanNum = res.num;
      nextCounters = res.nextCounters;
    }

    const newDelivery: Delivery = {
      id: deliveryId,
      tenant_id: params.tenantId,
      order_id: order.id,
      order_number: order.order_number,
      customer_id: order.customer_id,
      site_id: order.site_id,
      delivery_date: params.deliveryDate,
      delivered_at: new Date().toISOString(),
      delivered_by: state.session?.user.id ?? 'system',
      receiver_name: params.receiverName,
      remarks: params.remarks,
      pod_confirmed: Boolean(params.podConfirmed),
      pod_signature_name: params.podSignatureName?.trim() || undefined,
      pod_photo_url: params.podPhotoUrl || undefined,
      pod_captured_at: params.podConfirmed ? new Date().toISOString() : undefined,
      billing_status: 'unbilled',
      challan_number: challanNum,
      challan_show_rates: Boolean(params.challanShowRates),
      idempotency_key: params.idempotencyKey,
      items: deliveryItems,
    };

    const updatedOrders = state.orders.map((o) => {
      if (o.id !== order.id) return o;
      const updatedItems = o.items.map((oi) => {
        const matched = deliveryItems.find((di) => di.order_item_id === oi.id);
        return matched ? { ...oi, delivered_qty: round2(oi.delivered_qty + matched.delivered_qty) } : oi;
      });
      const anyRemaining = updatedItems.some((oi) => oi.delivered_qty < oi.ordered_qty);
      return {
        ...o,
        items: updatedItems,
        status: (anyRemaining ? 'partially_delivered' : 'delivered') as OrderStatus,
      };
    });

    // Auto-deduct inventory stock for delivered items (linked to Challan)
    const nextInvAfterDel = [...state.inventoryItems];
    const delMovements: StockMovement[] = [];
    const delActor = state.session?.user.full_name ?? 'User';
    for (const di of deliveryItems) {
      const idx = nextInvAfterDel.findIndex((x) => x.tenant_id === params.tenantId && x.product_id === di.product_id);
      if (idx >= 0) {
        const cur = nextInvAfterDel[idx];
        const newQty = round2(Math.max(0, cur.stock_qty - di.delivered_qty));
        nextInvAfterDel[idx] = { ...cur, stock_qty: newQty, updated_at: params.deliveryDate };
        delMovements.push({
          id: `sm-${crypto.randomUUID().slice(0, 8)}`,
          tenant_id: params.tenantId,
          product_id: di.product_id,
          product_name: di.product_name,
          unit_code: di.unit_code,
          movement_type: 'sales_outward',
          qty_in: 0,
          qty_out: di.delivered_qty,
          balance_after: newQty,
          unit_cost: cur.avg_cost,
          reference_doc: challanNum ?? order.order_number,
          remarks: `Dispatched against ${order.order_number}`,
          created_by: delActor,
          created_at: params.deliveryDate,
        });
      }
    }

    set({
      deliveries: [newDelivery, ...state.deliveries],
      orders: updatedOrders,
      inventoryItems: nextInvAfterDel,
      stockMovements: [...delMovements, ...state.stockMovements],
      docCounters: nextCounters,
    });
    if (state.dataSource === 'supabase') {
      void sbRecordDelivery(params).then(() => get().syncFromSupabase(params.tenantId));
    }
    return { ok: true, delivery: newDelivery };
  },

  updateDeliveredRate: (tenantId, deliveryId, deliveryItemId, newRate, reason) => {
    const state = get();
    const del = state.deliveries.find((d) => d.tenant_id === tenantId && d.id === deliveryId);
    if (!del) return { ok: false, error: 'Delivery not found.' };
    if (del.billing_status === 'billed') return { ok: false, error: 'Cannot adjust rate on already invoiced delivery.' };
    set({
      deliveries: state.deliveries.map((d) =>
        d.id === deliveryId
          ? {
              ...d,
              items: d.items.map((di) => (di.id === deliveryItemId ? { ...di, billing_rate: newRate } : di)),
            }
          : d
      ),
    });
    if (state.dataSource === 'supabase') {
      void sbUpdateDeliveredRate(tenantId, deliveryItemId, newRate, reason).then(() => get().syncFromSupabase(tenantId));
    }
    return { ok: true };
  },

  generateInvoice: (params) => {
    const state = get();
    const tenant = state.tenants.find((t) => t.id === params.tenantId);
    const cust = state.customers.find((c) => c.tenant_id === params.tenantId && c.id === params.customerId);
    if (!tenant || !cust) return { ok: false, error: 'Tenant or customer not found.' };

    const eligibleDeliveries = state.deliveries.filter(
      (d) =>
        d.tenant_id === params.tenantId &&
        d.customer_id === params.customerId &&
        params.deliveryIds.includes(d.id) &&
        d.billing_status !== 'billed'
    );

    if (!eligibleDeliveries.length) {
      return { ok: false, error: 'Selected deliveries are already billed or ineligible (duplicate billing prevented).' };
    }

    const site = params.siteId
      ? state.sites.find((s) => s.tenant_id === params.tenantId && s.id === params.siteId)
      : undefined;
    const treatment = resolveGSTTreatment({
      gstRegistered: tenant.gst_registered,
      supplierStateCode: tenant.state_code,
      supplierGstin: tenant.gstin,
      customerStateCode: cust.state_code,
      customerState: cust.state,
      customerGstin: cust.gstin,
      siteStateCode: site?.state_code,
      siteState: site?.state,
      siteGstin: site?.gstin,
      items: eligibleDeliveries.flatMap((d) =>
        d.items.filter((di) => di.billed_qty < di.delivered_qty).map((di) => ({ gst_rate_pct: di.gst_rate_pct }))
      ),
    });
    const isInterState = treatment.isInterState;
    const discPct = cust.default_discount_pct;
    let subTotal = 0;
    let discTotal = 0;
    let taxableTotal = 0;
    let cgstTotal = 0;
    let sgstTotal = 0;
    let igstTotal = 0;
    let grandTotal = 0;

    const invoiceItems = eligibleDeliveries.flatMap((del) =>
      del.items
        .filter((di) => di.billed_qty < di.delivered_qty)
        .map((di) => {
          const qtyToBill = round2(di.delivered_qty - di.billed_qty);
          const calc = calculateGSTLine({
            quantity: qtyToBill,
            rate: di.billing_rate,
            discountPct: discPct,
            gstRatePct: di.gst_rate_pct,
            isInterState,
            gstRegistered: tenant.gst_registered,
            taxInclusive: state.businessSettings.find((b) => b.tenant_id === params.tenantId)?.tax_inclusive_pricing ?? false,
          });
          subTotal = round2(subTotal + calc.grossAmount);
          discTotal = round2(discTotal + calc.discountAmount);
          taxableTotal = round2(taxableTotal + calc.taxableAmount);
          cgstTotal = round2(cgstTotal + calc.cgstAmount);
          sgstTotal = round2(sgstTotal + calc.sgstAmount);
          igstTotal = round2(igstTotal + calc.igstAmount);
          grandTotal = round2(grandTotal + calc.lineTotal);

          return {
            id: `ii-${crypto.randomUUID().slice(0, 8)}`,
            product_id: di.product_id,
            product_name: di.product_name,
            unit_code: di.unit_code,
            quantity: qtyToBill,
            rate: di.billing_rate,
            gross_amount: calc.grossAmount,
            discount_amount: calc.discountAmount,
            taxable_amount: calc.taxableAmount,
            gst_rate_pct: di.gst_rate_pct,
            cgst_amount: calc.cgstAmount,
            sgst_amount: calc.sgstAmount,
            igst_amount: calc.igstAmount,
            line_total: calc.lineTotal,
            challan_ref: del.challan_number,
            delivery_date: del.delivery_date,
          };
        })
    );

    if (!invoiceItems.length) {
      return { ok: false, error: 'No unbilled quantities remaining in selected deliveries.' };
    }

    const settings = state.businessSettings.find((b) => b.tenant_id === params.tenantId);
    const { num: invNum, nextCounters } = nextNumber(state.docCounters, settings?.invoice_prefix ?? 'INV', '2627');
    const dueDate = new Date(new Date(params.invoiceDate).getTime() + (cust.credit_period_days || 15) * 86400000)
      .toISOString()
      .slice(0, 10);

    const invId = `inv-${crypto.randomUUID().slice(0, 8)}`;
    const resolvedInvoiceType = resolveInvoiceType({
      gstRegistered: tenant.gst_registered,
      items: invoiceItems,
      totalTaxAmount: cgstTotal + sgstTotal + igstTotal,
    });
    const newInvoice: Invoice = {
      id: invId,
      tenant_id: params.tenantId,
      invoice_number: invNum,
      invoice_type: resolvedInvoiceType,
      billing_mode: params.billingMode,
      invoice_date: params.invoiceDate,
      due_date: dueDate,
      customer_id: cust.id,
      site_id: params.siteId,
      place_of_supply_state: treatment.placeOfSupplyState || cust.state,
      place_of_supply_code: treatment.placeOfSupplyCode || cust.state_code,
      is_inter_state: isInterState,
      status: 'posted',
      subtotal_amount: subTotal,
      discount_amount: discTotal,
      taxable_amount: taxableTotal,
      cgst_amount: cgstTotal,
      sgst_amount: sgstTotal,
      igst_amount: igstTotal,
      round_off: 0,
      grand_total: grandTotal,
      paid_amount: 0,
      outstanding_amount: grandTotal,
      delivery_ids: eligibleDeliveries.map((d) => d.id),
      remarks: params.remarks,
      created_at: new Date().toISOString().slice(0, 10),
      items: invoiceItems,
    };

    const linkedOrderIds = new Set(eligibleDeliveries.map((d) => d.order_id));

    set({
      invoices: [newInvoice, ...state.invoices],
      deliveries: state.deliveries.map((d) =>
        eligibleDeliveries.some((ed) => ed.id === d.id)
          ? { ...d, billing_status: 'billed', items: d.items.map((di) => ({ ...di, billed_qty: di.delivered_qty })) }
          : d
      ),
      orders: state.orders.map((o) =>
        linkedOrderIds.has(o.id) ? { ...o, billing_status: 'billed', reserved_credit_amount: 0 } : o
      ),
      ledgerEntries: [
        ...state.ledgerEntries,
        {
          id: `led-${crypto.randomUUID().slice(0, 8)}`,
          tenant_id: params.tenantId,
          customer_id: cust.id,
          entry_date: params.invoiceDate,
          doc_type: 'invoice',
          doc_id: invId,
          doc_number: invNum,
          particulars: `Sales Invoice ${invNum}`,
          debit: grandTotal,
          credit: 0,
          created_at: new Date().toISOString(),
        },
      ],
      docCounters: nextCounters,
    });

    if (state.dataSource === 'supabase') {
      void sbGenerateInvoice(params).then(() => get().syncFromSupabase(params.tenantId));
    }

    return { ok: true, invoice: newInvoice };
  },

  createManualInvoice: (params) => {
    const state = get();
    const tenant = state.tenants.find((t) => t.id === params.tenantId);
    const cust = state.customers.find((c) => c.tenant_id === params.tenantId && c.id === params.customerId);
    if (!tenant || !cust) return { ok: false, error: 'Tenant or customer not found.' };

    const validItems = params.items.filter((it) => it.productName.trim() && it.quantity > 0 && it.rate >= 0);
    if (!validItems.length) {
      return { ok: false, error: 'Add at least one valid product line with quantity greater than 0.' };
    }

    const site = params.siteId
      ? state.sites.find((s) => s.tenant_id === params.tenantId && s.id === params.siteId)
      : undefined;
    const settings = state.businessSettings.find((b) => b.tenant_id === params.tenantId);

    const treatment = resolveGSTTreatment({
      gstRegistered: tenant.gst_registered,
      supplierStateCode: tenant.state_code,
      supplierGstin: tenant.gstin,
      customerStateCode: cust.state_code,
      customerState: cust.state,
      customerGstin: cust.gstin,
      siteStateCode: site?.state_code,
      siteState: site?.state,
      siteGstin: site?.gstin,
      items: validItems.map((it) => ({ gst_rate_pct: Number(it.gstRatePct) || 0 })),
    });

    const discPct =
      params.discountPct !== undefined && Number.isFinite(params.discountPct)
        ? Math.max(0, Math.min(100, params.discountPct))
        : resolveEffectiveDiscountPct({
            customerDiscountPct: cust.default_discount_pct,
            siteDiscountPct: site?.site_discount_pct,
          }).discountPct;

    let subTotal = 0;
    let discTotal = 0;
    let taxableTotal = 0;
    let cgstTotal = 0;
    let sgstTotal = 0;
    let igstTotal = 0;
    let grandTotal = 0;

    const invoiceItems = validItems.map((it) => {
      const gstRate = Math.max(0, Number(it.gstRatePct) || 0);
      const calc = calculateGSTLine({
        quantity: it.quantity,
        rate: it.rate,
        discountPct: discPct,
        gstRatePct: gstRate,
        isInterState: treatment.isInterState,
        gstRegistered: tenant.gst_registered,
        taxInclusive: settings?.tax_inclusive_pricing ?? false,
      });
      subTotal = round2(subTotal + calc.grossAmount);
      discTotal = round2(discTotal + calc.discountAmount);
      taxableTotal = round2(taxableTotal + calc.taxableAmount);
      cgstTotal = round2(cgstTotal + calc.cgstAmount);
      sgstTotal = round2(sgstTotal + calc.sgstAmount);
      igstTotal = round2(igstTotal + calc.igstAmount);
      grandTotal = round2(grandTotal + calc.lineTotal);

      return {
        id: `ii-${crypto.randomUUID().slice(0, 8)}`,
        product_id: it.productId,
        product_name: it.productName.trim(),
        hsn_sac_code: it.hsnSacCode?.trim() || undefined,
        unit_code: it.unitCode,
        quantity: it.quantity,
        rate: it.rate,
        gross_amount: calc.grossAmount,
        discount_amount: calc.discountAmount,
        taxable_amount: calc.taxableAmount,
        gst_rate_pct: gstRate,
        cgst_amount: calc.cgstAmount,
        sgst_amount: calc.sgstAmount,
        igst_amount: calc.igstAmount,
        line_total: calc.lineTotal,
      };
    });

    const { num: invNum, nextCounters } = nextNumber(state.docCounters, settings?.invoice_prefix ?? 'INV', '2627');
    const dueDate = new Date(new Date(params.invoiceDate).getTime() + (cust.credit_period_days || 15) * 86400000)
      .toISOString()
      .slice(0, 10);
    const invId = `inv-${crypto.randomUUID().slice(0, 8)}`;
    const resolvedType = resolveInvoiceType({
      gstRegistered: tenant.gst_registered,
      items: invoiceItems,
      totalTaxAmount: cgstTotal + sgstTotal + igstTotal,
    });

    const newInvoice: Invoice = {
      id: invId,
      tenant_id: params.tenantId,
      invoice_number: invNum,
      invoice_type: resolvedType,
      billing_mode: 'selected_deliveries',
      invoice_date: params.invoiceDate,
      due_date: dueDate,
      customer_id: cust.id,
      site_id: params.siteId,
      place_of_supply_state: treatment.placeOfSupplyState || cust.state,
      place_of_supply_code: treatment.placeOfSupplyCode || cust.state_code,
      is_inter_state: treatment.isInterState,
      status: 'posted',
      subtotal_amount: subTotal,
      discount_amount: discTotal,
      taxable_amount: taxableTotal,
      cgst_amount: cgstTotal,
      sgst_amount: sgstTotal,
      igst_amount: igstTotal,
      round_off: 0,
      grand_total: grandTotal,
      paid_amount: 0,
      outstanding_amount: grandTotal,
      delivery_ids: [],
      remarks: params.remarks,
      created_at: new Date().toISOString().slice(0, 10),
      items: invoiceItems,
    };

    set({
      invoices: [newInvoice, ...state.invoices],
      ledgerEntries: [
        ...state.ledgerEntries,
        {
          id: `led-${crypto.randomUUID().slice(0, 8)}`,
          tenant_id: params.tenantId,
          customer_id: cust.id,
          entry_date: params.invoiceDate,
          doc_type: 'invoice',
          doc_id: invId,
          doc_number: invNum,
          particulars: `${resolvedType === 'bill_of_supply' ? 'Bill of Supply' : 'Sales Invoice'} ${invNum} (Manual)`,
          debit: grandTotal,
          credit: 0,
          created_at: new Date().toISOString(),
        },
      ],
      docCounters: nextCounters,
    });

    if (state.dataSource === 'supabase') {
      void sbCreateManualInvoice(params).then(() => get().syncFromSupabase(params.tenantId));
    }

    return { ok: true, invoice: newInvoice };
  },

  recordPayment: (params) => {
    const state = get();
    if (params.idempotencyKey) {
      const existing = state.payments.find((p) => p.tenant_id === params.tenantId && p.idempotency_key === params.idempotencyKey);
      if (existing) return { ok: true, payment: existing };
    }
    if (params.amount <= 0) return { ok: false, error: 'Payment amount must be greater than zero.' };

    const settings = state.businessSettings.find((b) => b.tenant_id === params.tenantId);
    const { num: rcpNum, nextCounters } = nextNumber(state.docCounters, settings?.receipt_prefix ?? 'RCP');
    let remaining = params.amount;
    const allocations: Payment['allocations'] = [];

    const openInvoices = state.invoices
      .filter((i) => i.tenant_id === params.tenantId && i.customer_id === params.customerId && i.outstanding_amount > 0 && i.status !== 'reversed')
      .sort((a, b) => a.invoice_date.localeCompare(b.invoice_date));

    const updatedInvoices = state.invoices.map((inv) => {
      if (inv.tenant_id !== params.tenantId || inv.customer_id !== params.customerId || inv.outstanding_amount <= 0 || inv.status === 'reversed') {
        return inv;
      }
      if (params.allocations && params.allocations.length > 0) {
        const req = params.allocations.find((a) => a.invoice_id === inv.id);
        if (!req || req.amount <= 0 || remaining <= 0) return inv;
        const alloc = round2(Math.min(remaining, req.amount, inv.outstanding_amount));
        remaining = round2(remaining - alloc);
        allocations.push({ invoice_id: inv.id, invoice_number: inv.invoice_number, allocated_amount: alloc, is_reversed: false });
        const nextOut = round2(inv.outstanding_amount - alloc);
        return {
          ...inv,
          paid_amount: round2(inv.paid_amount + alloc),
          outstanding_amount: nextOut,
          status: (nextOut <= 0 ? 'paid' : 'partially_paid') as Invoice['status'],
        };
      }
      return inv;
    });

    let finalInvoices = updatedInvoices;
    if (!params.allocations || params.allocations.length === 0) {
      // Auto FIFO
      const fifoMap = new Map<string, number>();
      for (const inv of openInvoices) {
        if (remaining <= 0) break;
        const alloc = round2(Math.min(remaining, inv.outstanding_amount));
        if (alloc > 0) {
          fifoMap.set(inv.id, alloc);
          allocations.push({ invoice_id: inv.id, invoice_number: inv.invoice_number, allocated_amount: alloc, is_reversed: false });
          remaining = round2(remaining - alloc);
        }
      }
      finalInvoices = state.invoices.map((inv) => {
        const alloc = fifoMap.get(inv.id);
        if (!alloc) return inv;
        const nextOut = round2(inv.outstanding_amount - alloc);
        return {
          ...inv,
          paid_amount: round2(inv.paid_amount + alloc),
          outstanding_amount: nextOut,
          status: (nextOut <= 0 ? 'paid' : 'partially_paid') as Invoice['status'],
        };
      });
    }

    const payId = `pay-${crypto.randomUUID().slice(0, 8)}`;
    const isCheque = params.paymentMode === 'cheque';
    const effectiveChequeDate = params.chequeDate || params.paymentDate;
    const isPdc = isCheque ? effectiveChequeDate > new Date().toISOString().slice(0, 10) : false;
    const newPayment: Payment = {
      id: payId,
      tenant_id: params.tenantId,
      receipt_number: rcpNum,
      customer_id: params.customerId,
      payment_date: params.paymentDate,
      payment_mode: params.paymentMode,
      amount: params.amount,
      allocated_amount: round2(params.amount - remaining),
      unallocated_amount: remaining,
      reference_number: params.referenceNumber || (isCheque ? params.chequeNumber : undefined),
      bank_name: params.bankName,
      remarks: params.remarks,
      status: 'posted',
      allocations,
      created_at: new Date().toISOString().slice(0, 10),
      ...(isCheque
        ? {
            cheque_number: params.chequeNumber || params.referenceNumber || '',
            cheque_date: effectiveChequeDate,
            cheque_branch: params.chequeBranch,
            cheque_ifsc: params.chequeIfsc,
            drawer_name: params.drawerName,
            is_pdc: isPdc,
            cheque_status: params.chequeStatus ?? 'in_hand',
            deposit_bank: params.depositBank,
            deposit_date: params.depositDate,
            clearance_date: params.chequeStatus === 'cleared' ? params.paymentDate : undefined,
          }
        : {}),
    };

    set({
      payments: [newPayment, ...state.payments],
      invoices: finalInvoices,
      ledgerEntries: [
        ...state.ledgerEntries,
        {
          id: `led-${crypto.randomUUID().slice(0, 8)}`,
          tenant_id: params.tenantId,
          customer_id: params.customerId,
          entry_date: params.paymentDate,
          doc_type: 'payment',
          doc_id: payId,
          doc_number: rcpNum,
          particulars: `Payment Received (${params.paymentMode.toUpperCase()})`,
          debit: 0,
          credit: params.amount,
          created_at: new Date().toISOString(),
        },
      ],
      docCounters: nextCounters,
    });

    if (state.dataSource === 'supabase') {
      void sbRecordPayment(params).then(async (res) => {
        if (isCheque && res.id) {
          await sbUpdateChequeMetadata(params.tenantId, res.id, {
            cheque_number: params.chequeNumber || params.referenceNumber || '',
            cheque_date: effectiveChequeDate,
            cheque_branch: params.chequeBranch,
            cheque_ifsc: params.chequeIfsc,
            drawer_name: params.drawerName,
            is_pdc: isPdc,
            cheque_status: params.chequeStatus ?? 'in_hand',
            deposit_bank: params.depositBank,
            deposit_date: params.depositDate,
            clearance_date: params.chequeStatus === 'cleared' ? params.paymentDate : undefined,
          });
        }
        await get().syncFromSupabase(params.tenantId);
      });
    }

    return { ok: true, payment: newPayment };
  },

  updateChequeStatus: (params) => {
    const state = get();
    const pay = state.payments.find(
      (p) => p.tenant_id === params.tenantId && p.id === params.paymentId && p.payment_mode === 'cheque'
    );
    if (!pay) return { ok: false, error: 'Cheque record not found.' };

    const actionDate = params.actionDate || new Date().toISOString().slice(0, 10);

    if (params.status === 'bounced' && pay.status === 'posted') {
      const reason = params.bounceReason?.trim() || 'Cheque dishonoured / bounced by bank';
      const rev = get().reversePayment(params.tenantId, params.paymentId, `Cheque Bounce (${pay.cheque_number || pay.reference_number || ''}): ${reason}`);
      if (!rev.ok) return rev;

      const charges = round2(params.bounceCharges ?? 0);
      set((curr) => ({
        payments: curr.payments.map((p) =>
          p.id === params.paymentId
            ? {
                ...p,
                cheque_status: 'bounced',
                bounce_date: actionDate,
                bounce_reason: reason,
                bounce_charges: charges > 0 ? charges : undefined,
              }
            : p
        ),
        ...(charges > 0
          ? {
              ledgerEntries: [
                ...curr.ledgerEntries,
                {
                  id: `led-${crypto.randomUUID().slice(0, 8)}`,
                  tenant_id: params.tenantId,
                  customer_id: pay.customer_id,
                  entry_date: actionDate,
                  doc_type: 'debit_note',
                  doc_id: pay.id,
                  doc_number: `${pay.receipt_number}-CHG`,
                  particulars: `Cheque Bounce Charges (${pay.cheque_number || pay.reference_number || 'CHQ'})`,
                  debit: charges,
                  credit: 0,
                  created_at: new Date().toISOString(),
                },
              ],
            }
          : {}),
      }));
      if (state.dataSource === 'supabase') {
        void sbUpdateChequeMetadata(params.tenantId, params.paymentId, {
          cheque_status: 'bounced',
          bounce_date: actionDate,
          bounce_reason: reason,
          bounce_charges: charges > 0 ? charges : undefined,
        }).then(() => get().syncFromSupabase(params.tenantId));
      }
      return { ok: true };
    }

    if (params.status === 'cancelled' && pay.status === 'posted') {
      const rev = get().reversePayment(params.tenantId, params.paymentId, 'Cheque cancelled / returned before clearing');
      if (!rev.ok) return rev;
    }

    set((curr) => ({
      payments: curr.payments.map((p) =>
        p.id === params.paymentId
          ? {
              ...p,
              cheque_status: params.status,
              ...(params.status === 'deposited'
                ? {
                    deposit_date: actionDate,
                    deposit_bank: params.depositBank || p.deposit_bank,
                  }
                : {}),
              ...(params.status === 'cleared'
                ? {
                    clearance_date: actionDate,
                    deposit_date: p.deposit_date || actionDate,
                  }
                : {}),
            }
          : p
      ),
    }));
    if (state.dataSource === 'supabase') {
      void sbUpdateChequeMetadata(params.tenantId, params.paymentId, {
        cheque_status: params.status,
        ...(params.status === 'deposited'
          ? { deposit_date: actionDate, deposit_bank: params.depositBank || pay.deposit_bank }
          : {}),
        ...(params.status === 'cleared'
          ? { clearance_date: actionDate, deposit_date: pay.deposit_date || actionDate }
          : {}),
      }).then(() => get().syncFromSupabase(params.tenantId));
    }
    return { ok: true };
  },

  reversePayment: (tenantId, paymentId, reason) => {
    const state = get();
    const pay = state.payments.find((p) => p.tenant_id === tenantId && p.id === paymentId);
    if (!pay || pay.status === 'reversed') return { ok: false, error: 'Payment not found or already reversed.' };

    const updatedInvoices = state.invoices.map((inv) => {
      const alloc = pay.allocations.find((a) => a.invoice_id === inv.id && !a.is_reversed);
      if (!alloc) return inv;
      const nextPaid = round2(inv.paid_amount - alloc.allocated_amount);
      const nextOut = round2(inv.outstanding_amount + alloc.allocated_amount);
      return {
        ...inv,
        paid_amount: nextPaid,
        outstanding_amount: nextOut,
        status: (nextPaid <= 0 ? 'posted' : 'partially_paid') as Invoice['status'],
      };
    });

    set({
      invoices: updatedInvoices,
      payments: state.payments.map((p) =>
        p.id === paymentId
          ? {
              ...p,
              status: 'reversed',
              reversed_at: new Date().toISOString(),
              reversal_reason: reason,
              allocations: p.allocations.map((a) => ({ ...a, is_reversed: true })),
            }
          : p
      ),
      ledgerEntries: [
        ...state.ledgerEntries,
        {
          id: `led-${crypto.randomUUID().slice(0, 8)}`,
          tenant_id: tenantId,
          customer_id: pay.customer_id,
          entry_date: new Date().toISOString().slice(0, 10),
          doc_type: 'reversal',
          doc_id: paymentId,
          doc_number: `${pay.receipt_number}-REV`,
          particulars: `Payment Reversal: ${reason}`,
          debit: pay.amount,
          credit: 0,
          created_at: new Date().toISOString(),
        },
      ],
    });
    if (state.dataSource === 'supabase') {
      void sbReversePayment(tenantId, paymentId, reason).then(() => get().syncFromSupabase(tenantId));
    }
    return { ok: true };
  },

  createCreditNote: (tenantId, customerId, amount, reason, remarks) => {
    const state = get();
    const settings = state.businessSettings.find((b) => b.tenant_id === tenantId);
    const { num, nextCounters } = nextNumber(state.docCounters, settings?.credit_note_prefix ?? 'CN');
    const cn: CreditNote = {
      id: `cn-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: tenantId,
      credit_note_number: num,
      customer_id: customerId,
      note_date: new Date().toISOString().slice(0, 10),
      reason,
      subtotal_amount: amount,
      tax_amount: 0,
      total_amount: amount,
      status: 'posted',
      remarks,
      created_at: new Date().toISOString().slice(0, 10),
    };
    set({
      creditNotes: [cn, ...state.creditNotes],
      ledgerEntries: [
        ...state.ledgerEntries,
        {
          id: `led-${crypto.randomUUID().slice(0, 8)}`,
          tenant_id: tenantId,
          customer_id: customerId,
          entry_date: cn.note_date,
          doc_type: 'credit_note',
          doc_id: cn.id,
          doc_number: num,
          particulars: `Credit Note (${reason})`,
          debit: 0,
          credit: amount,
          created_at: new Date().toISOString(),
        },
      ],
      docCounters: nextCounters,
    });
    if (state.dataSource === 'supabase') {
      void sbCreateCreditNote(tenantId, customerId, amount, reason, remarks).then(() => get().syncFromSupabase(tenantId));
    }
    return cn;
  },

  createDebitNote: (tenantId, customerId, amount, reason, remarks) => {
    const state = get();
    const settings = state.businessSettings.find((b) => b.tenant_id === tenantId);
    const { num, nextCounters } = nextNumber(state.docCounters, settings?.debit_note_prefix ?? 'DN');
    const dn: DebitNote = {
      id: `dn-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: tenantId,
      debit_note_number: num,
      customer_id: customerId,
      note_date: new Date().toISOString().slice(0, 10),
      reason,
      subtotal_amount: amount,
      tax_amount: 0,
      total_amount: amount,
      status: 'posted',
      remarks,
      created_at: new Date().toISOString().slice(0, 10),
    };
    set({
      debitNotes: [dn, ...state.debitNotes],
      ledgerEntries: [
        ...state.ledgerEntries,
        {
          id: `led-${crypto.randomUUID().slice(0, 8)}`,
          tenant_id: tenantId,
          customer_id: customerId,
          entry_date: dn.note_date,
          doc_type: 'debit_note',
          doc_id: dn.id,
          doc_number: num,
          particulars: `Debit Note (${reason})`,
          debit: amount,
          credit: 0,
          created_at: new Date().toISOString(),
        },
      ],
      docCounters: nextCounters,
    });
    if (state.dataSource === 'supabase') {
      void sbCreateDebitNote(tenantId, customerId, amount, reason, remarks).then(() => get().syncFromSupabase(tenantId));
    }
    return dn;
  },

  submitComplaint: (params) => {
    const state = get();
    const issueType = params.issueType ?? (params.orderId ? 'order_linked' : 'standalone');
    if (params.items.length === 0) {
      return { ok: false, error: 'Select at least one product or add a claim line item.' };
    }

    let orderNumber: string | undefined;
    if (issueType === 'order_linked') {
      const order = state.orders.find((o) => o.tenant_id === params.tenantId && o.id === params.orderId);
      if (!order) return { ok: false, error: 'Order not found.' };
      orderNumber = order.order_number;

      for (const item of params.items) {
        if (item.claimed_qty <= 0) {
          return { ok: false, error: 'Claimed quantity must be greater than zero.' };
        }
        const oi = order.items.find((x) => x.product_id === item.product_id);
        const maxEligible = oi ? (oi.delivered_qty > 0 ? oi.delivered_qty : oi.ordered_qty) : 0;
        if (item.claimed_qty > maxEligible) {
          return { ok: false, error: `Claimed quantity for ${oi?.product_name_snapshot ?? 'item'} cannot exceed eligible quantity (${maxEligible}).` };
        }
      }
    }

    const isInter = Boolean(params.isInterState);
    let claimedSubtotal = 0;
    let claimedTax = 0;
    const items = params.items.map((it) => {
      const prod = it.product_id ? state.products.find((p) => p.id === it.product_id) : undefined;
      const taxable = round2(it.claimed_qty * it.unit_rate);
      const tax = round2(taxable * (it.gst_rate_pct / 100));
      claimedSubtotal = round2(claimedSubtotal + taxable);
      claimedTax = round2(claimedTax + tax);
      return {
        id: `ii-${crypto.randomUUID().slice(0, 8)}`,
        product_id: it.product_id,
        product_name: it.description || prod?.name || 'Claim Line Item',
        description: it.description,
        hsn_sac_code: it.hsn_sac_code ?? prod?.hsn_sac_code,
        unit_code: it.unit_code ?? prod?.unit_code,
        claimed_qty: it.claimed_qty,
        approved_qty: 0,
        unit_rate: it.unit_rate,
        gst_rate_pct: it.gst_rate_pct,
        taxable_amount: taxable,
        tax_amount: tax,
        line_total: round2(taxable + tax),
      };
    });
    const claimedTotal = round2(claimedSubtotal + claimedTax);
    const cgst = isInter ? 0 : round2(claimedTax / 2);
    const sgst = isInter ? 0 : round2(claimedTax - cgst);
    const igst = isInter ? claimedTax : 0;

    const { num: issNum, nextCounters } = nextNumber(state.docCounters, 'ISS');
    const issue: Issue = {
      id: `iss-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: params.tenantId,
      issue_number: issNum,
      issue_type: issueType,
      customer_id: params.customerId,
      order_id: params.orderId,
      order_number: orderNumber,
      invoice_id: params.invoiceId,
      reference_invoice_number: params.referenceInvoiceNumber,
      reference_invoice_date: params.referenceInvoiceDate,
      accounting_reason_code: params.accountingReasonCode,
      is_inter_state: isInter,
      place_of_supply_code: params.placeOfSupplyCode,
      claimed_subtotal: claimedSubtotal,
      claimed_tax_amount: claimedTax,
      claimed_total_amount: claimedTotal,
      cgst_amount: cgst,
      sgst_amount: sgst,
      igst_amount: igst,
      category: params.category,
      status: 'open',
      description: params.description,
      approved_credit_amount: 0,
      evidence_urls: params.evidenceUrls ?? [],
      items,
      created_at: new Date().toISOString().slice(0, 10),
    };

    set({ issues: [issue, ...state.issues], docCounters: nextCounters });
    if (state.dataSource === 'supabase') {
      void sbSubmitComplaint(params).then((res) => {
        if (res.error) {
          console.error('Failed to submit complaint to Supabase:', res.error);
          set({ syncStatus: 'error', lastSyncError: res.error });
        }
        if (state.session?.activePortal === 'buyer') void get().syncBuyerFromSupabase();
        else void get().syncFromSupabase(params.tenantId);
      });
    }
    return { ok: true, issue };
  },

  approveComplaint: (params) => {
    const state = get();
    const issue = state.issues.find((i) => i.tenant_id === params.tenantId && i.id === params.issueId);
    if (!issue) return { ok: false, error: 'Complaint not found.' };
    if (issue.credit_note_id) return { ok: false, error: 'Credit note already generated for this complaint (duplicate prevented).' };

    let totalSub = 0;
    let totalTax = 0;
    let totalCredit = 0;
    let anyPartial = false;
    let totalApprovedQty = 0;
    const isInter = Boolean(issue.is_inter_state);
    const updatedItems = issue.items.map((ii) => {
      const app = params.approvedItems.find((a) => a.item_id === ii.id);
      const qty = app ? app.approved_qty : 0;
      if (qty > ii.claimed_qty) throw new Error('Approved quantity exceeds claimed quantity.');
      if (qty < ii.claimed_qty) anyPartial = true;
      totalApprovedQty += qty;
      const lineSub = round2(qty * ii.unit_rate);
      const lineTax = round2(lineSub * (ii.gst_rate_pct / 100));
      totalSub = round2(totalSub + lineSub);
      totalTax = round2(totalTax + lineTax);
      totalCredit = round2(totalCredit + lineSub + lineTax);
      return { ...ii, approved_qty: qty };
    });

    if (totalApprovedQty <= 0) {
      return { ok: false, error: 'At least one item must have an approved quantity greater than zero.' };
    }

    const cgst = isInter ? 0 : round2(totalTax / 2);
    const sgst = isInter ? 0 : round2(totalTax - cgst);
    const igst = isInter ? totalTax : 0;
    const nextStatus: Issue['status'] = anyPartial ? 'partially_approved' : 'approved';
    const cnReasonMap: Record<string, string> = {
      '01_sales_return': 'product_return',
      '02_post_sale_discount': 'discount_adjustment',
      '04_invoice_correction': 'price_difference',
      '06_quality_defect': 'damaged_goods',
      '07_short_quantity': 'missing_quantity',
    };
    const cnReason = (issue.accounting_reason_code && cnReasonMap[issue.accounting_reason_code]) || 'complaint_resolution';

    let cn: CreditNote;
    if (state.dataSource === 'supabase') {
      const settings = state.businessSettings.find((b) => b.tenant_id === params.tenantId);
      const { num, nextCounters } = nextNumber(state.docCounters, settings?.credit_note_prefix ?? 'CN');
      const today = new Date().toISOString().slice(0, 10);
      cn = {
        id: `cn-${crypto.randomUUID().slice(0, 8)}`,
        tenant_id: params.tenantId,
        credit_note_number: num,
        customer_id: issue.customer_id,
        invoice_id: issue.invoice_id,
        issue_id: issue.id,
        note_date: today,
        reason: cnReason,
        original_invoice_number: issue.reference_invoice_number,
        original_invoice_date: issue.reference_invoice_date,
        accounting_reason_code: issue.accounting_reason_code,
        is_inter_state: isInter,
        cgst_amount: cgst,
        sgst_amount: sgst,
        igst_amount: igst,
        subtotal_amount: totalSub,
        tax_amount: totalTax,
        total_amount: totalCredit,
        status: 'posted',
        remarks: params.remarks,
        created_at: today,
      };
      set({
        creditNotes: [cn, ...get().creditNotes],
        docCounters: nextCounters,
        issues: get().issues.map((i) =>
          i.id === issue.id
            ? {
                ...i,
                status: nextStatus,
                supplier_remarks: params.remarks,
                approved_credit_amount: totalCredit,
                credit_note_id: cn.id,
                items: updatedItems,
              }
            : i
        ),
      });
      void sbApproveComplaint(params.tenantId, params.issueId, params.approvedItems, params.remarks)
        .then(() => get().syncFromSupabase(params.tenantId))
        .catch((err: unknown) => {
          const message = err instanceof Error ? err.message : 'Failed to approve complaint in Supabase.';
          console.error('Failed to approve complaint in Supabase:', message);
          set({ syncStatus: 'error', lastSyncError: message });
        });
      return { ok: true, creditNote: cn };
    }

    cn = get().createCreditNote(params.tenantId, issue.customer_id, totalCredit, cnReason, params.remarks);

    set({
      creditNotes: get().creditNotes.map((item) =>
        item.id === cn.id
          ? {
              ...item,
              invoice_id: issue.invoice_id,
              issue_id: issue.id,
              original_invoice_number: issue.reference_invoice_number,
              original_invoice_date: issue.reference_invoice_date,
              accounting_reason_code: issue.accounting_reason_code,
              is_inter_state: isInter,
              cgst_amount: cgst,
              sgst_amount: sgst,
              igst_amount: igst,
              subtotal_amount: totalSub,
              tax_amount: totalTax,
              total_amount: totalCredit,
            }
          : item
      ),
      issues: get().issues.map((i) =>
        i.id === issue.id
          ? {
              ...i,
              status: nextStatus,
              supplier_remarks: params.remarks,
              approved_credit_amount: totalCredit,
              credit_note_id: cn.id,
              items: updatedItems,
            }
          : i
      ),
    });

    return { ok: true, creditNote: cn };
  },

  rejectComplaint: (tenantId, issueId, remarks) => {
    set({
      issues: get().issues.map((i) => (i.tenant_id === tenantId && i.id === issueId ? { ...i, status: 'rejected', supplier_remarks: remarks } : i)),
    });
    if (get().dataSource === 'supabase') {
      void sbRejectComplaint(tenantId, issueId, remarks).then(() => get().syncFromSupabase(tenantId));
    }
  },

  updateBusinessSettings: (tenantId, patch) => {
    set({
      businessSettings: get().businessSettings.map((b) => (b.tenant_id === tenantId ? { ...b, ...patch } : b)),
    });
    if (get().dataSource === 'supabase') {
      void sbUpdateBusinessSettings(tenantId, patch).then(() => get().syncFromSupabase(tenantId));
    }
  },

  updateTenantProfile: (tenantId, patch) => {
    set({
      tenants: get().tenants.map((t) => (t.id === tenantId ? { ...t, ...patch } : t)),
    });
    if (get().dataSource === 'supabase') {
      void sbUpdateTenantProfile(tenantId, patch).then(() => get().syncFromSupabase(tenantId));
    }
  },

  updateStaffRole: (tenantId, memberId, role) => {
    if (!get().hasPermission('manage_staff')) {
      return { ok: false, error: 'Access denied: insufficient permissions to manage staff.' };
    }
    if (role === 'owner') {
      return { ok: false, error: 'Owner role is protected and cannot be assigned from staff management.' };
    }
    const target = get().tenantMembers.find((m) => m.tenant_id === tenantId && m.id === memberId);
    if (!target) {
      return { ok: false, error: 'Staff member not found.' };
    }
    if (target.role_code === 'owner') {
      return { ok: false, error: 'Owner role cannot be changed.' };
    }
    const prevRole = target.role_code;
    set({
      tenantMembers: get().tenantMembers.map((m) => (m.tenant_id === tenantId && m.id === memberId ? { ...m, role_code: role } : m)),
    });
    if (get().dataSource === 'supabase') {
      void sbUpdateStaffRole(tenantId, memberId, role).then((res) => {
        if (!res.ok) {
          set({
            tenantMembers: get().tenantMembers.map((m) => (m.tenant_id === tenantId && m.id === memberId ? { ...m, role_code: prevRole } : m)),
          });
        }
        void get().syncFromSupabase(tenantId);
      });
    }
    return { ok: true };
  },

  inviteStaff: async (tenantId, email, role, mobile) => {
    if (!get().hasPermission('manage_staff')) {
      return { ok: false, error: 'Access denied: insufficient permissions to invite staff.' };
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return { ok: false, error: 'Staff email is required.' };
    if (get().dataSource === 'supabase') {
      try {
        const res = await sbCreateStaffInvitation(tenantId, cleanEmail, role, mobile);
        if (res) {
          const inv: Invitation = {
            id: res.row.id as string,
            tenant_id: tenantId,
            customer_id: '',
            customer_name: `Staff (${role.replace('_', ' ')})`,
            email: cleanEmail,
            mobile: mobile?.trim() || undefined,
            token: res.token,
            status: 'pending',
            expires_at: res.row.expires_at as string,
            created_at: new Date().toISOString(),
          };
          set({ invitations: [inv, ...get().invitations] });
          return { ok: true, token: res.token };
        }
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Failed to create staff invitation.' };
      }
    }
    const token = `ss_staff_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const inv: Invitation = {
      id: `inv-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: tenantId,
      customer_id: '',
      customer_name: `Staff (${role.replace('_', ' ')})`,
      email: cleanEmail,
      mobile: mobile?.trim() || undefined,
      token,
      status: 'pending',
      expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
      created_at: new Date().toISOString(),
    };
    set({ invitations: [inv, ...get().invitations] });
    return { ok: true, token };
  },

  activateSubscriptionTest: (tenantId, planCode, cycle, eventId) => {
    const state = get();
    if (state.processedPaymentEvents.includes(eventId)) {
      return { ok: true, alreadyProcessed: true };
    }
    const periodEnd = new Date(Date.now() + (cycle === 'yearly' ? 365 : 30) * 86400000).toISOString();
    set({
      processedPaymentEvents: [...state.processedPaymentEvents, eventId],
      subscriptions: state.subscriptions.map((s) =>
        s.tenant_id === tenantId ? { ...s, plan_code: planCode, billing_cycle: cycle, status: 'active', current_period_end: periodEnd } : s
      ),
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          tenant_id: tenantId,
          actor_name: state.session?.user.full_name ?? 'System',
          action: 'subscription.activated',
          entity_type: 'subscription',
          metadata: { planCode, cycle, eventId },
          created_at: new Date().toISOString(),
        },
        ...state.auditLogs,
      ],
    });
    return { ok: true, alreadyProcessed: false };
  },

  adminUpdateSubscription: (tenantId, status, planCode, extendDays) => {
    const state = get();
    if (state.session?.account.portal !== 'platform') {
      return { ok: false, error: 'Access denied: Platform Super Admin required.' };
    }
    set({
      subscriptions: state.subscriptions.map((s) => {
        if (s.tenant_id !== tenantId) return s;
        const baseTime = new Date(s.trial_ends_at || Date.now()).getTime();
        const nextTrialEnd = extendDays ? new Date(baseTime + extendDays * 86400000).toISOString() : s.trial_ends_at;
        return {
          ...s,
          status,
          plan_code: planCode ?? s.plan_code,
          trial_ends_at: nextTrialEnd,
          current_period_end: nextTrialEnd,
        };
      }),
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          tenant_id: tenantId,
          actor_name: state.session.user.full_name,
          action: 'platform.subscription_updated',
          entity_type: 'subscription',
          metadata: { status, planCode, extendDays },
          created_at: new Date().toISOString(),
        },
        ...state.auditLogs,
      ],
    });
    if (state.dataSource === 'supabase') {
      void sbAdminUpdateSubscription(tenantId, status, planCode, extendDays).then(() => get().syncPlatformFromSupabase());
    }
    return { ok: true };
  },

  fetchPublicPlans: async () => {
    const livePlans = await sbFetchPublicPlans();
    if (livePlans && livePlans.length > 0) {
      set({ plans: livePlans });
    }
  },

  deleteOrder: async (tenantId, orderId) => {
    const state = get();
    const order = state.orders.find((o) => o.id === orderId && o.tenant_id === tenantId);
    if (!order) return { ok: false, error: 'Order not found.' };

    const linkedDelIds = new Set(
      state.deliveries.filter((d) => d.tenant_id === tenantId && d.order_id === orderId).map((d) => d.id)
    );
    const hasInvoice = state.invoices.some(
      (inv) => inv.tenant_id === tenantId && inv.delivery_ids.some((id) => linkedDelIds.has(id))
    );
    if (hasInvoice) {
      return { ok: false, error: 'Order is linked to an invoice. Delete the invoice first.' };
    }

    if (state.dataSource === 'supabase') {
      const res = await sbDeleteOrder(tenantId, orderId);
      if (!res.ok) return res;
    }

    set({
      orders: state.orders.filter((o) => !(o.tenant_id === tenantId && o.id === orderId)),
      deliveries: state.deliveries.filter((d) => !(d.tenant_id === tenantId && d.order_id === orderId)),
    });
    return { ok: true };
  },

  deleteChallan: async (tenantId, deliveryId) => {
    const state = get();
    const del = state.deliveries.find((d) => d.id === deliveryId && d.tenant_id === tenantId);
    if (!del) return { ok: false, error: 'Challan not found.' };

    const isBilled = state.invoices.some(
      (inv) => inv.tenant_id === tenantId && inv.delivery_ids.includes(deliveryId)
    );
    if (isBilled || del.billing_status === 'billed') {
      return { ok: false, error: 'Challan is already billed in an invoice. Delete the invoice first.' };
    }

    if (state.dataSource === 'supabase') {
      const res = await sbDeleteChallan(tenantId, deliveryId);
      if (!res.ok) return res;
    }

    set({
      deliveries: state.deliveries.filter((d) => !(d.tenant_id === tenantId && d.id === deliveryId)),
    });
    return { ok: true };
  },

  deleteInvoice: async (tenantId, invoiceId) => {
    const state = get();
    const inv = state.invoices.find((i) => i.id === invoiceId && i.tenant_id === tenantId);
    if (!inv) return { ok: false, error: 'Invoice not found.' };
    if (inv.paid_amount > 0) {
      return { ok: false, error: 'Cannot delete a paid or partially paid invoice.' };
    }

    if (state.dataSource === 'supabase') {
      const res = await sbDeleteInvoice(tenantId, invoiceId);
      if (!res.ok) return res;
    }

    const delIds = new Set(inv.delivery_ids);
    set({
      invoices: state.invoices.filter((i) => !(i.tenant_id === tenantId && i.id === invoiceId)),
      ledgerEntries: state.ledgerEntries.filter(
        (le) => !(le.tenant_id === tenantId && le.doc_type === 'invoice' && le.doc_number === inv.invoice_number)
      ),
      deliveries: state.deliveries.map((d) =>
        d.tenant_id === tenantId && delIds.has(d.id) ? { ...d, billing_status: 'unbilled' } : d
      ),
    });
    return { ok: true };
  },

  deleteNote: async (tenantId, noteType, noteId) => {
    const state = get();
    const docNumber =
      noteType === 'credit'
        ? state.creditNotes.find((c) => c.id === noteId && c.tenant_id === tenantId)?.credit_note_number
        : state.debitNotes.find((d) => d.id === noteId && d.tenant_id === tenantId)?.debit_note_number;

    if (!docNumber) {
      return { ok: false, error: `${noteType === 'credit' ? 'Credit' : 'Debit'} Note not found.` };
    }

    if (state.dataSource === 'supabase') {
      const res = await sbDeleteNote(tenantId, noteType, noteId);
      if (!res.ok) return res;
    }

    set({
      creditNotes:
        noteType === 'credit'
          ? state.creditNotes.filter((c) => !(c.tenant_id === tenantId && c.id === noteId))
          : state.creditNotes,
      debitNotes:
        noteType === 'debit'
          ? state.debitNotes.filter((d) => !(d.tenant_id === tenantId && d.id === noteId))
          : state.debitNotes,
      ledgerEntries: state.ledgerEntries.filter(
        (le) =>
          !(
            le.tenant_id === tenantId &&
            le.doc_number === docNumber &&
            le.doc_type === (noteType === 'credit' ? 'credit_note' : 'debit_note')
          )
      ),
    });
    return { ok: true };
  },

  adminUpdatePlan: async (planCode, patch) => {
    const prevPlans = get().plans;
    const state = get();
    if (state.dataSource === 'supabase') {
      const res = await sbAdminUpdatePlan(planCode, patch);
      if (!res.ok) {
        return res;
      }
      set({
        plans: prevPlans.map((p) =>
          p.code === planCode
            ? {
                ...p,
                ...patch,
                features: patch.features
                  ? { ...p.features, ...patch.features }
                  : p.features,
              }
            : p
        ),
        auditLogs: state.session
          ? [
              {
                id: `aud-${Date.now()}`,
                actor_name: state.session.user.full_name,
                action: 'platform.plan_updated',
                entity_type: 'plan',
                metadata: { planCode, ...patch },
                created_at: new Date().toISOString(),
              },
              ...state.auditLogs,
            ]
          : state.auditLogs,
      });
      await get().syncPlatformFromSupabase();
      return { ok: true };
    }

    set({
      plans: prevPlans.map((p) => (p.code === planCode ? { ...p, ...patch } : p)),
      auditLogs: state.session
        ? [
            {
              id: `aud-${Date.now()}`,
              actor_name: state.session.user.full_name,
              action: 'platform.plan_updated',
              entity_type: 'plan',
              metadata: { planCode, ...patch },
              created_at: new Date().toISOString(),
            },
            ...state.auditLogs,
          ]
        : state.auditLogs,
    });
    return { ok: true };
  },

  markNotificationRead: (id) => {
    set({
      notifications: get().notifications.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
    });
    if (get().dataSource === 'supabase' && !id.startsWith('rt-')) {
      void sbMarkNotificationRead(id);
    }
  },

  markAllNotificationsRead: (tenantId) => {
    const uid = get().session?.user.id;
    const unreadIds: string[] = [];
    set({
      notifications: get().notifications.map((n) => {
        const matches = tenantId ? n.tenant_id === tenantId || n.user_id === uid : true;
        if (matches && !n.is_read) {
          if (!n.id.startsWith('rt-')) unreadIds.push(n.id);
          return { ...n, is_read: true };
        }
        return n;
      }),
    });
    if (get().dataSource === 'supabase') {
      unreadIds.forEach((id) => {
        void sbMarkNotificationRead(id);
      });
    }
  },

  pushNotification: (notif) => {
    const entry: AppNotification = {
      id: notif.id ?? `rt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tenant_id: notif.tenant_id,
      user_id: notif.user_id,
      event_type: notif.event_type,
      title: notif.title,
      body: notif.body,
      link: notif.link,
      is_read: false,
      created_at: new Date().toISOString(),
    };
    set((prev) => ({
      notifications: [entry, ...prev.notifications].slice(0, 100),
    }));
  },
}));
