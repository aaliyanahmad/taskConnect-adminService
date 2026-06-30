import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import { Search, ScrollText } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { DataTable } from "@/components/DataTable";
import { StatusBadge } from "@/components/StatusBadge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAppLogs, type AppLogFilters, type AppLogRow } from "./useAppLogs";

const EVENT_TYPES = [
  ["new_user", "New users"],
  ["new_task", "New tasks"],
  ["kyc_submitted", "KYC submissions"],
  ["withdrawal_requested", "Withdrawal requests"],
  ["support_ticket", "Support tickets"],
  ["task_reported", "Task reports"],
] as const;

const EVENT_SOURCE: Record<string, string> = {
  new_user: "profiles",
  new_task: "tasks",
  kyc_submitted: "user_documents",
  withdrawal_requested: "withdrawal_requests",
  support_ticket: "support_tickets",
  task_reported: "task_reports",
};

export function AppLogsPage() {
  const [filters, setFilters] = useState<AppLogFilters>({
    search: "", eventType: "", page: 0, pageSize: 20,
  });
  const [searchInput, setSearchInput] = useState("");
  const [detail, setDetail] = useState<AppLogRow | null>(null);
  const { data, isLoading, error } = useAppLogs(filters);
  const totalCount = data?.[0]?.total_count ?? 0;

  const columns = useMemo<ColumnDef<AppLogRow, unknown>[]>(() => [
    {
      accessorKey: "event_type",
      header: "Event",
      cell: ({ getValue }) => <StatusBadge status={getValue() as string} />,
    },
    {
      accessorKey: "title",
      header: "Activity",
      cell: ({ row }) => (
        <div>
          <p className="font-medium">{row.original.title || "—"}</p>
          <p className="text-xs text-muted-foreground">{row.original.subtitle || "—"}</p>
        </div>
      ),
    },
    {
      accessorKey: "event_id",
      header: "Record ID",
      cell: ({ getValue }) => (
        <span className="font-mono text-xs text-muted-foreground">{getValue() as string}</span>
      ),
    },
    {
      accessorKey: "created_at",
      header: "When",
      cell: ({ getValue }) => format(parseISO(getValue() as string), "MMM d, yyyy h:mm:ss a"),
    },
    {
      id: "detail",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          aria-label="View log details"
          title="View details"
          onClick={(event) => {
            event.stopPropagation();
            setDetail(row.original);
          }}
        >
          <ScrollText className="h-3.5 w-3.5" />
        </Button>
      ),
    },
  ], []);

  const updateFilter = (key: "search" | "eventType", value: string) => {
    setFilters((current) => ({ ...current, [key]: value, page: 0 }));
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="App Logs"
        description={`${totalCount} platform activities from users and marketplace workflows`}
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-8"
            placeholder="Search activity..."
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && updateFilter("search", searchInput)}
          />
        </div>
        <select
          className="h-9 rounded-md border bg-background px-3 text-sm"
          value={filters.eventType}
          onChange={(event) => updateFilter("eventType", event.target.value)}
        >
          <option value="">All activity</option>
          {EVENT_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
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
          onPageChange: (page) => setFilters((current) => ({ ...current, page })),
          onPageSizeChange: (pageSize) => setFilters((current) => ({ ...current, page: 0, pageSize })),
        }}
      />

      <Dialog open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-w-2xl">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <StatusBadge status={detail.event_type} />
                  <span>App activity details</span>
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-muted-foreground">Source table</p>
                    <p className="font-mono text-xs">{EVENT_SOURCE[detail.event_type] ?? "—"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Occurred at</p>
                    <p>{format(parseISO(detail.created_at), "MMM d, yyyy h:mm:ss a")}</p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-muted-foreground">Record ID</p>
                    <p className="break-all font-mono text-xs">{detail.event_id}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Title</p>
                    <p className="font-medium">{detail.title || "—"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Status / context</p>
                    <p>{detail.subtitle || "—"}</p>
                  </div>
                </div>

                <div>
                  <p className="mb-1 text-muted-foreground">Log payload</p>
                  <pre className="max-h-[260px] overflow-auto whitespace-pre-wrap rounded-md border bg-muted/50 p-3 text-xs">
                    {JSON.stringify({
                      event_type: detail.event_type,
                      event_id: detail.event_id,
                      source_table: EVENT_SOURCE[detail.event_type] ?? null,
                      title: detail.title,
                      subtitle: detail.subtitle,
                      created_at: detail.created_at,
                    }, null, 2)}
                  </pre>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
