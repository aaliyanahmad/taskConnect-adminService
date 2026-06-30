import { useState, useMemo } from "react";
import { type ColumnDef } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import { Search, ScrollText } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { DataTable } from "@/components/DataTable";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuditLog, useAuditActions, useAuditTables, type AuditLogRow, type AuditFilters } from "./useAuditLog";

function safe(d: string | null | undefined, f: string) { if (!d) return "—"; try { return format(parseISO(d), f); } catch { return "—"; } }

export function AuditLogPage() {
  const [filters, setFilters] = useState<AuditFilters>({
    search: "", admin_id: "", action: "", target_table: "", page: 0, pageSize: 20,
  });
  const [searchInput, setSearchInput] = useState("");
  const [detail, setDetail] = useState<AuditLogRow | null>(null);

  const { data, isLoading, error } = useAuditLog(filters);
  const actions = useAuditActions();
  const tables = useAuditTables();
  const totalCount = data?.[0]?.total_count ?? 0;

  const columns = useMemo<ColumnDef<AuditLogRow, unknown>[]>(() => [
    { accessorKey: "admin_name", header: "Admin", cell: ({ row }) => (
      <div><p className="text-sm font-medium">{row.original.admin_name}</p><p className="text-xs text-muted-foreground">{row.original.admin_email}</p></div>
    )},
    { accessorKey: "action", header: "Action", cell: ({ getValue }) => <StatusBadge status={getValue() as string} /> },
    { accessorKey: "target_table", header: "Table", cell: ({ getValue }) => <span className="text-xs font-mono bg-muted px-1.5 py-0.5 rounded">{getValue() as string}</span> },
    { accessorKey: "target_id", header: "Target ID", cell: ({ getValue }) => { const v = getValue() as string | null; return v ? <span className="text-xs font-mono text-muted-foreground">{v.slice(0, 8)}...</span> : <span className="text-xs text-muted-foreground">—</span>; } },
    { accessorKey: "notes", header: "Notes", cell: ({ getValue }) => <span className="text-sm text-muted-foreground max-w-[180px] truncate block">{(getValue() as string) || "—"}</span> },
    { accessorKey: "ip_address", header: "IP", cell: ({ getValue }) => <span className="text-xs font-mono text-muted-foreground">{(getValue() as string) || "—"}</span> },
    { accessorKey: "created_at", header: "When", cell: ({ getValue }) => <span className="text-sm">{safe(getValue() as string, "MMM d, h:mm a")}</span> },
    { id: "detail", header: "", cell: ({ row }) => (
      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); setDetail(row.original); }}>
        <ScrollText className="h-3.5 w-3.5" />
      </Button>
    )},
  ], []);

  const set = (key: keyof AuditFilters, val: string) => setFilters((f) => ({ ...f, [key]: val, page: 0 }));

  return (
    <div className="space-y-4">
      <PageHeader title="Audit Log" description={`${totalCount} entries — accountability backbone`} />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search action, notes, admin..." value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && set("search", searchInput)} className="pl-8" />
        </div>
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={filters.action} onChange={(e) => set("action", e.target.value)}>
          <option value="">All Actions</option>
          {(actions.data ?? []).map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={filters.target_table} onChange={(e) => set("target_table", e.target.value)}>
          <option value="">All Tables</option>
          {(tables.data ?? []).map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={data ?? []}
        loading={isLoading}
        error={error?.message}
        pageSize={filters.pageSize}
        serverPagination={{
          pageIndex: filters.page,
          pageSize: filters.pageSize,
          totalCount,
          onPageChange: (page) => setFilters((f) => ({ ...f, page })),
          onPageSizeChange: (pageSize) => setFilters((f) => ({ ...f, page: 0, pageSize })),
        }}
      />

      {/* Detail dialog */}
      <Dialog open={!!detail} onOpenChange={() => setDetail(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-auto">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <StatusBadge status={detail.action} />
                  <span className="text-xs font-mono bg-muted px-1.5 py-0.5 rounded">{detail.target_table}</span>
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-4">
                  <div><p className="text-muted-foreground">Admin</p><p className="font-medium">{detail.admin_name}</p><p className="text-xs text-muted-foreground">{detail.admin_email}</p></div>
                  <div><p className="text-muted-foreground">When</p><p>{safe(detail.created_at, "MMM d, yyyy h:mm:ss a")}</p></div>
                  <div><p className="text-muted-foreground">Target ID</p><p className="font-mono text-xs">{detail.target_id || "—"}</p></div>
                  <div><p className="text-muted-foreground">IP Address</p><p className="font-mono text-xs">{detail.ip_address || "—"}</p></div>
                </div>
                {detail.notes && (
                  <div><p className="text-muted-foreground">Notes</p><p>{detail.notes}</p></div>
                )}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div>
                    <p className="text-muted-foreground mb-1">Before</p>
                    {detail.before_data ? (
                      <pre className="text-xs bg-red-50 border border-red-200 p-3 rounded-md overflow-auto max-h-[250px] whitespace-pre-wrap">{JSON.stringify(detail.before_data, null, 2)}</pre>
                    ) : <span className="text-xs text-muted-foreground">—</span>}
                  </div>
                  <div>
                    <p className="text-muted-foreground mb-1">After</p>
                    {detail.after_data ? (
                      <pre className="text-xs bg-green-50 border border-green-200 p-3 rounded-md overflow-auto max-h-[250px] whitespace-pre-wrap">{JSON.stringify(detail.after_data, null, 2)}</pre>
                    ) : <span className="text-xs text-muted-foreground">—</span>}
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
