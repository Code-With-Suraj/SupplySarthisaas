import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/services/engine';

interface RealtimePayload {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  new: Record<string, unknown>;
  old: Record<string, unknown>;
}

function asStr(v: unknown, fallback = ''): string {
  return typeof v === 'string' && v.trim() ? v : fallback;
}

/**
 * Subscribe to live Supabase Realtime updates for orders, deliveries,
 * delivery_challans, invoices, and notifications — for both Suppliers and Customers.
 */
export function useSupabaseRealtime(params: {
  mode: 'supplier' | 'buyer';
  tenantId?: string | null;
  buyerOrgId?: string | null;
  connectedTenantIds?: string[];
}) {
  const { mode, tenantId, buyerOrgId, connectedTenantIds = [] } = params;
  const dataSource = useAppStore((s) => s.dataSource);
  const userId = useAppStore((s) => s.session?.user.id ?? '');
  const syncFromSupabase = useAppStore((s) => s.syncFromSupabase);
  const syncBuyerFromSupabase = useAppStore((s) => s.syncBuyerFromSupabase);
  const pushNotification = useAppStore((s) => s.pushNotification);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const connectedKey = connectedTenantIds.slice().sort().join(',');

  useEffect(() => {
    const client = supabase;
    if (!client || dataSource !== 'supabase') return;

    const targetTenantIds =
      mode === 'supplier'
        ? tenantId
          ? [tenantId]
          : []
        : connectedKey
          ? connectedKey.split(',').filter(Boolean)
          : [];

    if (targetTenantIds.length === 0) return;

    const scheduleSync = () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        if (mode === 'supplier' && tenantId) {
          void syncFromSupabase(tenantId);
        } else if (mode === 'buyer' && buyerOrgId) {
          void syncBuyerFromSupabase(buyerOrgId);
        }
      }, 120);
    };

    const allowedTenantSet = new Set(targetTenantIds);

    const notify = (opts: {
      tenantId: string;
      type: string;
      title: string;
      body: string;
      linkPath: string;
    }) => {
      pushNotification({
        tenant_id: opts.tenantId,
        user_id: userId,
        event_type: opts.type,
        title: opts.title,
        body: opts.body,
        link: opts.linkPath,
      });
      toast.info(`${opts.title}: ${opts.body}`);
    };

    const handleTableEvent = (table: string, payload: RealtimePayload) => {
      const row = payload.new ?? {};
      const rowTenantId = asStr(row.tenant_id);
      if (rowTenantId && !allowedTenantSet.has(rowTenantId)) return;

      const resolvedTenantId = rowTenantId || targetTenantIds[0];

      if (table === 'orders') {
        const orderNo = asStr(row.order_number, 'Order');
        const status = asStr(row.status, '').replace('_', ' ');
        if (payload.eventType === 'INSERT') {
          notify({
            tenantId: resolvedTenantId,
            type: 'order_created',
            title: mode === 'supplier' ? 'New Order Received' : 'Order Placed',
            body: `${orderNo} (${status || 'pending'})`,
            linkPath: mode === 'supplier' ? '/app/orders' : '/buyer/orders',
          });
          if (mode === 'supplier' && tenantId) {
            void syncFromSupabase(tenantId);
          }
        } else if (payload.eventType === 'UPDATE') {
          notify({
            tenantId: resolvedTenantId,
            type: 'order_updated',
            title: 'Order Status Updated',
            body: `${orderNo} is now ${status || 'updated'}`,
            linkPath: mode === 'supplier' ? '/app/orders' : '/buyer/orders',
          });
        }
      } else if (table === 'deliveries') {
        const date = asStr(row.delivery_date);
        const billingStatus = asStr(row.billing_status, '').replace('_', ' ');
        if (payload.eventType === 'INSERT') {
          notify({
            tenantId: resolvedTenantId,
            type: 'delivery_created',
            title: 'Dispatched / Delivered',
            body: `Delivery recorded${date ? ` for ${date}` : ''}`,
            linkPath: mode === 'supplier' ? '/app/deliveries' : '/buyer/orders?tab=challans',
          });
        } else if (payload.eventType === 'UPDATE') {
          notify({
            tenantId: resolvedTenantId,
            type: 'delivery_updated',
            title: 'Delivery Updated',
            body: `Delivery updated${billingStatus ? ` (${billingStatus})` : ''}`,
            linkPath: mode === 'supplier' ? '/app/deliveries' : '/buyer/orders?tab=challans',
          });
        }
      } else if (table === 'delivery_challans' && payload.eventType === 'INSERT') {
        const challanNo = asStr(row.challan_number, 'Challan');
        notify({
          tenantId: resolvedTenantId,
          type: 'challan_created',
          title: 'Delivery Challan Ready',
          body: `${challanNo} is available to download`,
          linkPath: mode === 'supplier' ? '/app/challans' : '/buyer/orders?tab=challans',
        });
      } else if (table === 'invoices') {
        const invNo = asStr(row.invoice_number, 'Invoice');
        const status = asStr(row.status, '').replace('_', ' ');
        if (payload.eventType === 'INSERT') {
          notify({
            tenantId: resolvedTenantId,
            type: 'invoice_created',
            title: 'New Invoice Generated',
            body: `${invNo} is ready to view & download`,
            linkPath: mode === 'supplier' ? '/app/invoices' : '/buyer/orders?tab=invoices',
          });
        } else if (payload.eventType === 'UPDATE') {
          notify({
            tenantId: resolvedTenantId,
            type: 'invoice_updated',
            title: 'Invoice Updated',
            body: `${invNo}${status ? ` is now ${status}` : ' updated'}`,
            linkPath: mode === 'supplier' ? '/app/invoices' : '/buyer/orders?tab=invoices',
          });
        }
      } else if (table === 'subscriptions' && mode === 'supplier') {
        const status = asStr(row.status, '').replace('_', ' ');
        if (status === 'suspended' || status === 'cancelled' || status === 'expired') {
          notify({
            tenantId: resolvedTenantId,
            type: 'subscription_updated',
            title: 'Subscription Status Changed',
            body: `Your plan is now ${status}. Paid features have been updated accordingly.`,
            linkPath: '/app/subscription',
          });
        } else {
          notify({
            tenantId: resolvedTenantId,
            type: 'subscription_updated',
            title: 'Subscription Updated',
            body: `Your plan or status was updated${status ? ` (${status})` : ''}. Features refreshed.`,
            linkPath: '/app/subscription',
          });
        }
      } else if (table === 'notifications' && payload.eventType === 'INSERT') {
        const title = asStr(row.title);
        const body = asStr(row.body);
        const notifId = asStr(row.id);
        if (title) {
          pushNotification({
            id: notifId || undefined,
            tenant_id: resolvedTenantId,
            user_id: asStr(row.user_id, userId),
            event_type: asStr(row.event_type, 'system'),
            title,
            body,
            link: asStr(row.link, mode === 'supplier' ? '/app/orders' : '/buyer/orders'),
          });
          toast.info(body ? `${title}: ${body}` : title);
        }
      }

      scheduleSync();
    };

    const channelName =
      mode === 'supplier'
        ? `ss-rt-supplier-${tenantId}`
        : `ss-rt-buyer-${buyerOrgId ?? 'anon'}`;

    const filter = mode === 'supplier' && tenantId ? `tenant_id=eq.${tenantId}` : undefined;

    const channel = client
      .channel(channelName)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders', ...(filter ? { filter } : {}) },
        (payload) => handleTableEvent('orders', payload as unknown as RealtimePayload)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'deliveries', ...(filter ? { filter } : {}) },
        (payload) => handleTableEvent('deliveries', payload as unknown as RealtimePayload)
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'delivery_challans', ...(filter ? { filter } : {}) },
        (payload) => handleTableEvent('delivery_challans', payload as unknown as RealtimePayload)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'invoices', ...(filter ? { filter } : {}) },
        (payload) => handleTableEvent('invoices', payload as unknown as RealtimePayload)
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', ...(filter ? { filter } : {}) },
        (payload) => handleTableEvent('notifications', payload as unknown as RealtimePayload)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'subscriptions', ...(filter ? { filter } : {}) },
        (payload) => handleTableEvent('subscriptions', payload as unknown as RealtimePayload)
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'plans' },
        () => scheduleSync()
      )
      .subscribe();

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      void client.removeChannel(channel);
    };
  }, [mode, tenantId, buyerOrgId, connectedKey, dataSource, userId, syncFromSupabase, syncBuyerFromSupabase, pushNotification]);
}
