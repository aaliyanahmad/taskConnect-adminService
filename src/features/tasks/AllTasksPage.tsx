import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { type ColumnDef } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import { Search } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { DataTable } from "@/components/DataTable";
import { StatusBadge } from "@/components/StatusBadge";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/utils";
import { useTasksList, useCategories, type TaskRow, type TaskFilters } from "./useTasks";

export function AllTasksPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<TaskFilters>({
    search: "", status: "", urgency: "", category_id: "",
    payment_status: "", city: "", is_active: "", visibility: "",
    page: 0, pageSize: 20,
  });
  const [searchInput, setSearchInput] = useState("");
  const { data, isLoading, error } = useTasksList(filters);
  const categories = useCategories();
  const totalCount = data?.[0]?.total_count ?? 0;

  const columns = useMemo<ColumnDef<TaskRow, unknown>[]>(() => [
    { accessorKey: "title", header: "Title", cell: ({ getValue }) => <span className="font-medium text-sm max-w-[220px] truncate block">{getValue() as string}</span> },
    { accessorKey: "category_name", header: "Category", cell: ({ getValue }) => <span className="text-sm">{(getValue() as string) || "—"}</span> },
    { accessorKey: "client_name", header: "Client", cell: ({ row }) => (
      <button className="text-sm text-primary hover:underline" onClick={(e) => { e.stopPropagation(); navigate(`/users/${row.original.client_id}`); }}>
        {row.original.client_name || "—"}
      </button>
    )},
    { accessorKey: "tasker_name", header: "Tasker", cell: ({ row }) => row.original.assigned_tasker_id ? (
      <button className="text-sm text-primary hover:underline" onClick={(e) => { e.stopPropagation(); navigate(`/users/${row.original.assigned_tasker_id}`); }}>
        {row.original.tasker_name}
      </button>
    ) : <span className="text-xs text-muted-foreground">—</span> },
    { accessorKey: "status", header: "Status", cell: ({ getValue }) => <StatusBadge status={getValue() as string} /> },
    { accessorKey: "urgency", header: "Urgency", cell: ({ getValue }) => <StatusBadge status={getValue() as string} /> },
    { accessorKey: "budget_amount", header: "Budget", cell: ({ getValue }) => <span className="text-sm">{formatCurrency(getValue() as number)}</span> },
    { accessorKey: "payment_status", header: "Payment", cell: ({ getValue }) => <StatusBadge status={getValue() as string} /> },
    { accessorKey: "offer_count", header: "Offers" },
    { accessorKey: "city", header: "City", cell: ({ getValue }) => <span className="text-sm">{(getValue() as string) || "—"}</span> },
    { accessorKey: "created_at", header: "Created", cell: ({ getValue }) => <span className="text-sm">{format(parseISO(getValue() as string), "MMM d, yyyy")}</span> },
  ], [navigate]);

  const set = (key: keyof TaskFilters, val: string) => setFilters((f) => ({ ...f, [key]: val, page: 0 }));

  return (
    <div className="space-y-4">
      <PageHeader title="All Tasks" description={`${totalCount} total tasks`} />
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search title..." value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && set("search", searchInput)}
            className="pl-8" />
        </div>
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={filters.status} onChange={(e) => set("status", e.target.value)}>
          <option value="">All Statuses</option>
          {["open","assigned","in_progress","completed","cancelled","disputed"].map((s) => <option key={s} value={s}>{s.replace("_"," ")}</option>)}
        </select>
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={filters.urgency} onChange={(e) => set("urgency", e.target.value)}>
          <option value="">All Urgency</option>
          {["flexible","urgent","emergency"].map((u) => <option key={u} value={u}>{u}</option>)}
        </select>
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={filters.category_id} onChange={(e) => set("category_id", e.target.value)}>
          <option value="">All Categories</option>
          {(categories.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={filters.payment_status} onChange={(e) => set("payment_status", e.target.value)}>
          <option value="">All Payments</option>
          {["UNPAID","HELD","RELEASED","REFUNDED"].map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={filters.is_active} onChange={(e) => set("is_active", e.target.value)}>
          <option value="">Active & Inactive</option>
          <option value="true">Active only</option>
          <option value="false">Inactive only</option>
        </select>
      </div>
      <DataTable columns={columns} data={data ?? []} loading={isLoading} error={error?.message}
        pageSize={filters.pageSize} onRowClick={(row) => navigate(`/tasks/${row.id}`)}
        serverPagination={{ pageIndex: filters.page, pageSize: filters.pageSize, totalCount,
          onPageChange: (page) => setFilters((f) => ({ ...f, page })),
          onPageSizeChange: (pageSize) => setFilters((f) => ({ ...f, page: 0, pageSize })) }} />
    </div>
  );
}
