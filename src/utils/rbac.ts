import { TenantRole } from '@/types/database';

export type PermissionKey =
  | 'view_dashboard'
  | 'create_orders'
  | 'approve_orders'
  | 'cancel_orders'
  | 'manage_deliveries'
  | 'manage_dispatch'
  | 'view_assigned_deliveries'
  | 'manage_purchases'
  | 'manage_inventory'
  | 'manage_products'
  | 'manage_customers'
  | 'manage_pricing'
  | 'generate_invoices'
  | 'record_payments'
  | 'view_ledger'
  | 'manage_credit_notes'
  | 'manage_debit_notes'
  | 'manage_complaints'
  | 'view_reports'
  | 'export_data'
  | 'manage_staff'
  | 'view_audit_logs'
  | 'manage_settings'
  | 'manage_subscription';

export interface PermissionDefinition {
  key: PermissionKey;
  module: string;
  label: string;
  description: string;
}

export interface RoleDefinition {
  code: TenantRole;
  label: string;
  shortDesc: string;
  badgeVariant: 'success' | 'info' | 'warning' | 'neutral' | 'danger';
  assignable: boolean;
}

export const ALL_PERMISSIONS: PermissionDefinition[] = [
  { key: 'view_dashboard', module: 'Dashboard', label: 'View Dashboard', description: 'View supplier dashboard and KPIs' },
  { key: 'create_orders', module: 'Orders', label: 'Create Orders', description: 'Create orders on behalf of customers' },
  { key: 'approve_orders', module: 'Orders', label: 'Approve / Reject Orders', description: 'Accept or reject customer orders' },
  { key: 'cancel_orders', module: 'Orders', label: 'Cancel Orders', description: 'Cancel orders' },
  { key: 'manage_deliveries', module: 'Deliveries', label: 'Manage Deliveries', description: 'Record deliveries and generate challans' },
  { key: 'manage_dispatch', module: 'Deliveries', label: 'Warehouse Dispatch & Returns', description: 'Record warehouse stock outward and verify returned stock' },
  { key: 'view_assigned_deliveries', module: 'Deliveries', label: 'Assigned Deliveries', description: 'View assigned deliveries only' },
  { key: 'manage_purchases', module: 'Procurement', label: 'Purchases & Vendors', description: 'Manage purchase orders, GRN, and vendors' },
  { key: 'manage_inventory', module: 'Inventory', label: 'Inventory & Stock', description: 'Manage stock levels and inventory adjustments' },
  { key: 'manage_products', module: 'Products', label: 'Manage Products', description: 'Create, edit, and archive products' },
  { key: 'manage_customers', module: 'Customers', label: 'Manage Customers', description: 'Create and edit customers and sites' },
  { key: 'manage_pricing', module: 'Pricing', label: 'Pricing & Discounts', description: 'Manage customer and site pricing' },
  { key: 'generate_invoices', module: 'Billing', label: 'Generate Invoices', description: 'Generate daily and monthly invoices' },
  { key: 'record_payments', module: 'Payments', label: 'Record Payments', description: 'Record and reverse customer payments' },
  { key: 'view_ledger', module: 'Accounting', label: 'View Ledger', description: 'View customer ledger and outstanding' },
  { key: 'manage_credit_notes', module: 'Accounting', label: 'Credit Notes', description: 'Create and post credit notes' },
  { key: 'manage_debit_notes', module: 'Accounting', label: 'Debit Notes', description: 'Create and post debit notes' },
  { key: 'manage_complaints', module: 'Complaints', label: 'Manage Complaints', description: 'Review and resolve customer complaints' },
  { key: 'view_reports', module: 'Reports', label: 'Reports & Analytics', description: 'View business reports and analytics' },
  { key: 'export_data', module: 'Reports', label: 'Export & Tally XML', description: 'Export Excel, PDF, and Tally XML' },
  { key: 'manage_staff', module: 'Administration', label: 'Manage Staff & RBAC', description: 'Invite and manage staff roles' },
  { key: 'view_audit_logs', module: 'Administration', label: 'View Audit Logs', description: 'View immutable activity and security logs' },
  { key: 'manage_settings', module: 'Administration', label: 'Business Settings', description: 'Configure business and Tally settings' },
  { key: 'manage_subscription', module: 'Administration', label: 'Subscription & Billing', description: 'Manage SaaS subscription and billing (Owner only)' },
];

export const ROLE_DEFINITIONS: RoleDefinition[] = [
  {
    code: 'owner',
    label: 'Owner',
    shortDesc: 'Full access including SaaS subscription, billing & ownership control',
    badgeVariant: 'success',
    assignable: false,
  },
  {
    code: 'admin',
    label: 'Admin',
    shortDesc: 'Full operations, accounting, staff & settings (no subscription billing)',
    badgeVariant: 'info',
    assignable: true,
  },
  {
    code: 'sales_manager',
    label: 'Sales Manager',
    shortDesc: 'Customers, pricing, products, orders lifecycle, deliveries & complaints',
    badgeVariant: 'info',
    assignable: true,
  },
  {
    code: 'accountant',
    label: 'Accountant',
    shortDesc: 'GST invoices, payments, ledger, notes, purchases, reports & Tally export',
    badgeVariant: 'warning',
    assignable: true,
  },
  {
    code: 'order_operator',
    label: 'Order Operator',
    shortDesc: 'Daily order entry, approvals, deliveries & inventory updates',
    badgeVariant: 'neutral',
    assignable: true,
  },
  {
    code: 'dispatch_executive',
    label: 'Dispatch Executive',
    shortDesc: 'Warehouse stock outward, return verification & inventory updates',
    badgeVariant: 'warning',
    assignable: true,
  },
  {
    code: 'delivery_staff',
    label: 'Delivery Staff',
    shortDesc: 'View assigned deliveries & record dispatch / POD only',
    badgeVariant: 'neutral',
    assignable: true,
  },
  {
    code: 'read_only',
    label: 'Read Only',
    shortDesc: 'View-only access to dashboard, ledger & reports (no edits)',
    badgeVariant: 'neutral',
    assignable: true,
  },
];

export const ASSIGNABLE_ROLES: TenantRole[] = ROLE_DEFINITIONS.filter((r) => r.assignable).map((r) => r.code);

export const ROLE_PERMISSION_MATRIX: Record<TenantRole, PermissionKey[]> = {
  owner: ALL_PERMISSIONS.map((p) => p.key),
  admin: ALL_PERMISSIONS.map((p) => p.key).filter((k) => k !== 'manage_subscription'),
  sales_manager: [
    'view_dashboard',
    'create_orders',
    'approve_orders',
    'cancel_orders',
    'manage_deliveries',
    'manage_customers',
    'manage_pricing',
    'manage_products',
    'manage_complaints',
    'view_reports',
  ],
  accountant: [
    'view_dashboard',
    'generate_invoices',
    'record_payments',
    'view_ledger',
    'manage_credit_notes',
    'manage_debit_notes',
    'manage_purchases',
    'view_reports',
    'export_data',
  ],
  order_operator: [
    'view_dashboard',
    'create_orders',
    'approve_orders',
    'manage_deliveries',
    'manage_dispatch',
    'manage_inventory',
  ],
  dispatch_executive: [
    'view_dashboard',
    'manage_inventory',
    'manage_dispatch',
    'view_assigned_deliveries',
    'manage_deliveries',
  ],
  delivery_staff: [
    'view_assigned_deliveries',
    'manage_deliveries',
  ],
  read_only: [
    'view_dashboard',
    'view_ledger',
    'view_reports',
  ],
};

export function roleHasPermission(roleCode: TenantRole, perm: string): boolean {
  const perms = ROLE_PERMISSION_MATRIX[roleCode];
  if (!perms) return false;
  return perms.includes(perm as PermissionKey);
}

export function getRoleDefinition(roleCode: TenantRole): RoleDefinition {
  return ROLE_DEFINITIONS.find((r) => r.code === roleCode) ?? ROLE_DEFINITIONS[ROLE_DEFINITIONS.length - 1];
}
