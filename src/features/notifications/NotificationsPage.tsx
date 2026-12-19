import { Bell, Check, CheckCheck, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Card } from '@/components/ui/primitives';
import { useAppStore } from '@/services/engine';
import { formatDateTimeIN } from '@/utils/formatters';

export function NotificationsPage() {
  const { session, notifications, markNotificationRead, markAllNotificationsRead } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const list = notifications.filter((n) => n.tenant_id === tenantId || n.user_id === session?.user.id);
  const unreadCount = list.filter((n) => !n.is_read).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Notification Center</h1>
          <p className="text-xs text-[#64748B]">
            Real-time alerts for orders, dispatches, deliveries, challans, invoices, payments &amp; complaints
          </p>
        </div>
        {unreadCount > 0 && (
          <Button size="sm" variant="outline" onClick={() => markAllNotificationsRead(tenantId)}>
            <CheckCheck className="w-3.5 h-3.5" /> Mark All Read ({unreadCount})
          </Button>
        )}
      </div>
      <Card className="divide-y divide-[#E2E8F0]">
        {list.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#64748B]">No notifications yet.</div>
        ) : (
          list.map((n) => (
            <div
              key={n.id}
              className={`p-4 flex flex-wrap items-start justify-between gap-3 ${!n.is_read ? 'bg-emerald-50/40' : ''}`}
            >
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-emerald-50 text-[#15803D]">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">{n.title}</p>
                  <p className="text-xs text-[#475569] mt-0.5">{n.body}</p>
                  <p className="text-[11px] text-[#94A3B8] mt-1">{formatDateTimeIN(n.created_at)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {n.link && (
                  <Link
                    to={n.link}
                    onClick={() => {
                      if (!n.is_read) markNotificationRead(n.id);
                    }}
                  >
                    <Button size="sm" variant="outline">
                      Open <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </Link>
                )}
                {!n.is_read && (
                  <Button size="sm" variant="outline" onClick={() => markNotificationRead(n.id)}>
                    <Check className="w-3.5 h-3.5" /> Mark Read
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
