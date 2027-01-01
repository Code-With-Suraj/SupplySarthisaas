import { describe, expect, it } from 'vitest';
import {
  ALL_PERMISSIONS,
  ASSIGNABLE_ROLES,
  ROLE_DEFINITIONS,
  ROLE_PERMISSION_MATRIX,
  roleHasPermission,
} from '@/utils/rbac';

describe('RBAC Role Matrix', () => {
  it('defines all 8 supplier roles with strictly distinct permission sets', () => {
    expect(ROLE_DEFINITIONS).toHaveLength(8);
    const signatures = new Set(
      ROLE_DEFINITIONS.map((r) => [...ROLE_PERMISSION_MATRIX[r.code]].sort().join(','))
    );
    expect(signatures.size).toBe(8);
  });

  it('protects owner role and restricts manage_subscription exclusively to owner', () => {
    expect(ASSIGNABLE_ROLES).not.toContain('owner');
    expect(ROLE_PERMISSION_MATRIX.owner).toHaveLength(ALL_PERMISSIONS.length);
    expect(roleHasPermission('owner', 'manage_subscription')).toBe(true);
    expect(roleHasPermission('admin', 'manage_subscription')).toBe(false);
    expect(roleHasPermission('admin', 'manage_staff')).toBe(true);
  });

  it('grants minimal field rights to delivery_staff and view-only rights to read_only', () => {
    expect(ROLE_PERMISSION_MATRIX.delivery_staff).toEqual(['view_assigned_deliveries', 'manage_deliveries']);
    expect(roleHasPermission('delivery_staff', 'view_dashboard')).toBe(false);
    expect(roleHasPermission('delivery_staff', 'generate_invoices')).toBe(false);

    expect(roleHasPermission('read_only', 'view_dashboard')).toBe(true);
    expect(roleHasPermission('read_only', 'view_ledger')).toBe(true);
    expect(roleHasPermission('read_only', 'view_reports')).toBe(true);
    expect(roleHasPermission('read_only', 'create_orders')).toBe(false);
    expect(roleHasPermission('read_only', 'export_data')).toBe(false);
  });

  it('separates sales_manager, accountant, and order_operator duties', () => {
    expect(roleHasPermission('sales_manager', 'manage_pricing')).toBe(true);
    expect(roleHasPermission('sales_manager', 'generate_invoices')).toBe(false);
    expect(roleHasPermission('sales_manager', 'export_data')).toBe(false);

    expect(roleHasPermission('accountant', 'generate_invoices')).toBe(true);
    expect(roleHasPermission('accountant', 'record_payments')).toBe(true);
    expect(roleHasPermission('accountant', 'export_data')).toBe(true);
    expect(roleHasPermission('accountant', 'manage_pricing')).toBe(false);
    expect(roleHasPermission('accountant', 'cancel_orders')).toBe(false);

    expect(roleHasPermission('order_operator', 'create_orders')).toBe(true);
    expect(roleHasPermission('order_operator', 'approve_orders')).toBe(true);
    expect(roleHasPermission('order_operator', 'manage_inventory')).toBe(true);
    expect(roleHasPermission('order_operator', 'cancel_orders')).toBe(false);
    expect(roleHasPermission('order_operator', 'manage_settings')).toBe(false);

    expect(roleHasPermission('dispatch_executive', 'manage_dispatch')).toBe(true);
    expect(roleHasPermission('dispatch_executive', 'manage_inventory')).toBe(true);
    expect(roleHasPermission('dispatch_executive', 'generate_invoices')).toBe(false);
    expect(roleHasPermission('dispatch_executive', 'manage_staff')).toBe(false);
  });
});
