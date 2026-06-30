import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { type ColumnDef } from "@tanstack/react-table";
import { Search, CheckCircle, XCircle, Eye } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { DataTable } from "@/components/DataTable";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useBlockedUsers,
  useTaskReports,
  useUpdateTaskReport,
  type BlockedUserRow,
  type TaskReportRow,
} from "./useReports";

export function UserReportsPage() {
  const [blocksSearch, setBlocksSearch] = useState("");
  const [reportsSearch, setReportsSearch] = useState("");
  const [reportsStatus, setReportsStatus] = useState("");
  const [blocksPage, setBlocksPage] = useState(0);
  const [blocksPageSize, setBlocksPageSize] = useState(20);
  const [reportsPage, setReportsPage] = useState(0);
  const [reportsPageSize, setReportsPageSize] = useState(20);
  const navigate = useNavigate();

  const blocks = useBlockedUsers(blocksSearch, blocksPage, blocksPageSize);
  const reports = useTaskReports(reportsStatus, reportsSearch, reportsPage, reportsPageSize);
  const blocksTotal = blocks.data?.[0]?.total_count ?? 0;
  const reportsTotal = reports.data?.[0]?.total_count ?? 0;
  const updateReport = useUpdateTaskReport();

  const blockedColumns = useMemo<ColumnDef<BlockedUserRow, unknown>[]>(() => [
    {
      accessorKey: "blocker_name", header: "Blocker",
      cell: ({ row }) => (
        <button className="text-sm font-medium text-primary hover:underline" onClick={() => navigate(`/users/${row.original.blocker_id}`)}>
          {row.original.blocker_name}
        </button>
      ),
    },
    {
      accessorKey: "blocked_name", header: "Blocked",
      cell: ({ row }) => (
        <button className="text-sm font-medium text-primary hover:underline" onClick={() => navigate(`/users/${row.original.blocked_id}`)}>
          {row.original.blocked_name}
        </button>
      ),
    },
    { accessorKey: "reason", header: "Reason", cell: ({ getValue }) => <span className="text-sm text-muted-foreground max-w-[200px] truncate block">{(getValue() as string) || "—"}</span> },
    { accessorKey: "created_at", header: "Date", cell: ({ getValue }) => <span className="text-sm">{format(parseISO(getValue() as string), "MMM d, yyyy")}</span> },
  ], [navigate]);

  const reportColumns = useMemo<ColumnDef<TaskReportRow, unknown>[]>(() => [
    {
      accessorKey: "task_title", header: "Task",
      cell: ({ row }) => (
        <button className="text-sm font-medium text-primary hover:underline max-w-[200px] truncate block" onClick={() => navigate(`/tasks`)}>
          {row.original.task_title}
        </button>
      ),
    },
    {
      accessorKey: "reporter_name", header: "Reporter",
      cell: ({ row }) => (
        <button className="text-sm text-primary hover:underline" onClick={() => navigate(`/users/${row.original.reporter_id}`)}>
          {row.original.reporter_name}
        </button>
      ),
    },
    { accessorKey: "reason", header: "Reason", cell: ({ getValue }) => <span className="text-sm font-medium">{getValue() as string}</span> },
    { accessorKey: "details", header: "Details", cell: ({ getValue }) => <span className="text-sm text-muted-foreground max-w-[200px] truncate block">{(getValue() as string) || "—"}</span> },
    { accessorKey: "status", header: "Status", cell: ({ getValue }) => <StatusBadge status={getValue() as string} /> },
    { accessorKey: "created_at", header: "Reported", cell: ({ getValue }) => <span className="text-sm">{format(parseISO(getValue() as string), "MMM d, yyyy")}</span> },
    {
      id: "actions", header: "Actions",
      cell: ({ row }) => {
        const r = row.original;
        if (r.status !== "open") return <span className="text-xs text-muted-foreground">{r.reviewer_name ? `by ${r.reviewer_name}` : "—"}</span>;
        return (
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => updateReport.mutate({ reportId: r.id, status: "reviewed" })} title="Mark Reviewed">
              <CheckCircle className="h-3.5 w-3.5 text-green-600" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => updateReport.mutate({ reportId: r.id, status: "dismissed" })} title="Dismiss">
              <XCircle className="h-3.5 w-3.5 text-muted-foreground" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => navigate(`/users/${r.reporter_id}`)} title="View Reporter">
              <Eye className="h-3.5 w-3.5" />
            </Button>
          </div>
        );
      },
    },
  ], [navigate, updateReport]);

  return (
    <div className="space-y-4">
      <PageHeader title="Blocked / Reports" description="User-to-user blocks and task reports." />

      <Tabs defaultValue="reports">
        <TabsList>
          <TabsTrigger value="reports">Task Reports</TabsTrigger>
          <TabsTrigger value="blocks">User Blocks</TabsTrigger>
        </TabsList>

        <TabsContent value="reports" className="space-y-3 mt-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search task, reporter, reason..." value={reportsSearch} onChange={(e) => { setReportsSearch(e.target.value); setReportsPage(0); }} className="pl-8" />
            </div>
            <select className="h-9 rounded-md border bg-background px-3 text-sm" value={reportsStatus} onChange={(e) => { setReportsStatus(e.target.value); setReportsPage(0); }}>
              <option value="">All Statuses</option>
              <option value="open">Open</option>
              <option value="reviewed">Reviewed</option>
              <option value="dismissed">Dismissed</option>
            </select>
          </div>
          <DataTable columns={reportColumns} data={reports.data ?? []} loading={reports.isLoading} error={reports.error?.message} pageSize={reportsPageSize}
            serverPagination={{ pageIndex: reportsPage, pageSize: reportsPageSize, totalCount: reportsTotal, onPageChange: setReportsPage,
              onPageSizeChange: (size) => { setReportsPageSize(size); setReportsPage(0); } }} />
        </TabsContent>

        <TabsContent value="blocks" className="space-y-3 mt-3">
          <div className="relative max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search users..." value={blocksSearch} onChange={(e) => { setBlocksSearch(e.target.value); setBlocksPage(0); }} className="pl-8" />
          </div>
          <DataTable columns={blockedColumns} data={blocks.data ?? []} loading={blocks.isLoading} error={blocks.error?.message} pageSize={blocksPageSize}
            serverPagination={{ pageIndex: blocksPage, pageSize: blocksPageSize, totalCount: blocksTotal, onPageChange: setBlocksPage,
              onPageSizeChange: (size) => { setBlocksPageSize(size); setBlocksPage(0); } }} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
