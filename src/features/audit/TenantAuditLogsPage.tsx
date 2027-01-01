import { useMemo, useState } from 'react';
import { Activity, Download, Search, ShieldCheck } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Select } from '@/components/ui/primitives';
import { DEFAULT_PAGE_SIZE, Pagination, paginateSlice } from '@/components/ui/Pagination';
import { PlanUpgradeGate } from '@/components/ui/PlanUpgradeGate';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { exportToExcel } from '@/services/documents';
import { formatDateTimeIN } from '@/utils/formatters';
import { getPlanFeatures } from '@/utils/planFeatures';

export function TenantAuditLogsPage() {
  const { session, plans, subscriptions, auditLogs } = useAppStore();
  const tenantId = session?.activeTenantId ?? '';
  const activeSub = subscriptions.find((s) => s.tenant_id === tenantId);
  const activePlan = plans.find((p) => p.code === activeSub?.plan_code);
  const features = getPlanFeatures(activeSub?.plan_code, activePlan, activeSub);

  const [query, setQuery] = useState('');
  const [entityFilter, setEntityFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);

  const tenantLogs = useMemo(
    () => auditLogs.filter((l) => !l.tenant_id || l.tenant_id === tenantId),
    [auditLogs, tenantId]
  );

  const entityTypes = useMemo(
    () => Array.from(new Set(tenantLogs.map((l) => l.entity_type))).sort(),
    [tenantLogs]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tenantLogs.filter((l) => {
      if (entityFilter !== 'all' && l.entity_type !== entityFilter) return false;
      if (!q) return true;
      return (
        l.action.toLowerCase().includes(q) ||
        l.actor_name.toLowerCase().includes(q) ||
        l.entity_type.toLowerCase().includes(q) ||
        JSON.stringify(l.metadata ?? {}).toLowerCase().includes(q)
      );
    });
  }, [tenantLogs, entityFilter, query]);

  const visibleLogs = useMemo(
    () => paginateSlice(filtered, page, pageSize),
    [filtered, page, pageSize]
  );

  if (!features.auditLogs) {
    return (
      <PlanUpgradeGate
        featureName="Audit Logs"
        description="Track every order, delivery, invoice, payment, pricing, and staff permission change with an immutable searchable audit trail on Growth & Business plans."
        currentPlanCode={activeSub?.plan_code}
        subscription={activeSub}
      />
    );
  }

  const handleExport = () => {
    exportToExcel({
      filename: 'Tenant-Audit-Logs',
      sheetName: 'Audit Logs',
      headers: ['Timestamp', 'Actor', 'Action', 'Entity', 'Entity ID'],
      rows: filtered.map((l) => [
        formatDateTimeIN(l.created_at),
        l.actor_name,
        l.action,
        l.entity_type,
        l.entity_id ?? '',
      ]),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#15803D]" /> Audit Logs
          </h1>
          <p className="text-xs text-[#64748B]">
            Immutable activity trail for security, compliance, and operational accountability
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={handleExport}>
          <Download className="w-3.5 h-3.5" /> Export Excel
        </Button>
      </div>

      <Card className="p-4">
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <Label>Search logs</Label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-2.5" />
              <Input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by actor, action, entity or metadata..."
                className="pl-8"
              />
            </div>
          </div>
          <div>
            <Label>Entity Type</Label>
            <Select
              value={entityFilter}
              onChange={(e) => {
                setEntityFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Entities</option>
              {entityTypes.map((et) => (
                <option key={et} value={et}>
                  {et}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </Card>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-2.5">
        {visibleLogs.map((l) => (
          <MobileDataCard
            key={l.id}
            title={l.action}
            subtitle={`${l.actor_name} • ${formatDateTimeIN(l.created_at)}`}
            badge={<Badge variant="neutral">{l.entity_type}</Badge>}
            fields={[{ label: 'Entity ID', value: l.entity_id ?? '—' }]}
          />
        ))}
        <Card className="overflow-hidden">
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={filtered.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </Card>
      </div>

      {/* Desktop Table */}
      <Card className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Timestamp</th>
                <th className="px-4 py-3 font-semibold">Actor</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold">Entity</th>
                <th className="px-4 py-3 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {visibleLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-[#64748B]">
                    No audit log entries match your filter.
                  </td>
                </tr>
              ) : (
                visibleLogs.map((l) => (
                  <tr key={l.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-2.5 whitespace-nowrap">{formatDateTimeIN(l.created_at)}</td>
                    <td className="px-4 py-2.5 font-medium text-[#0F172A]">{l.actor_name}</td>
                    <td className="px-4 py-2.5 font-mono text-[#15803D]">
                      <span className="inline-flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5" /> {l.action}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge variant="neutral">{l.entity_type}</Badge>
                    </td>
                    <td className="px-4 py-2.5 text-[#64748B] max-w-xs truncate">
                      {l.entity_id ? `ID: ${l.entity_id.slice(0, 12)}` : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={page}
          pageSize={pageSize}
          totalItems={filtered.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </Card>
    </div>
  );
}

