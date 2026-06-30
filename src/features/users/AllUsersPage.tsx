import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { type ColumnDef } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import { PageHeader } from "@/components/PageHeader";
import { DataTable } from "@/components/DataTable";
import { StatusBadge } from "@/components/StatusBadge";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils";
import { useUsersList, type UserRow, type UsersFilters } from "./useUsers";
import { Search, Star, Circle } from "lucide-react";
import { VerificationStatusControl } from "@/features/verification/VerificationStatusControl";

export function AllUsersPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<UsersFilters>({
    search: "", role: "", v_status: "", account_status: "",
    page: 0, pageSize: 20,
  });
  const [searchInput, setSearchInput] = useState("");

  const { data, isLoading, error } = useUsersList(filters);
  const totalCount = data?.[0]?.total_count ?? 0;

  const columns = useMemo<ColumnDef<UserRow, unknown>[]>(() => [
    {
      id: "user",
      header: "User",
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <div className="relative">
            <Avatar className="h-8 w-8">
              {row.original.profile_image && <AvatarImage src={row.original.profile_image} />}
              <AvatarFallback className="text-xs">{getInitials(row.original.full_name || "?")}</AvatarFallback>
            </Avatar>
            {row.original.is_online && (
              <Circle className="absolute -bottom-0.5 -right-0.5 h-3 w-3 fill-green-500 text-green-500" />
            )}
          </div>
          <div>
            <p className="font-medium text-sm">{row.original.full_name || "—"}</p>
            <p className="text-xs text-muted-foreground">{row.original.email}</p>
          </div>
        </div>
      ),
    },
    { accessorKey: "phone", header: "Phone", cell: ({ getValue }) => <span className="text-sm">{(getValue() as string) || "—"}</span> },
    { accessorKey: "role", header: "Role", cell: ({ getValue }) => <StatusBadge status={getValue() as string} /> },
    {
      accessorKey: "v_status",
      header: "KYC",
      enableSorting: false,
      cell: ({ row }) => (
        <VerificationStatusControl
          userId={row.original.id}
          currentStatus={row.original.v_status}
          compact
        />
      ),
    },
    { accessorKey: "account_status", header: "Status", cell: ({ getValue }) => <StatusBadge status={getValue() as string} /> },
    {
      accessorKey: "avg_rating", header: "Rating",
      cell: ({ getValue }) => {
        const r = getValue() as number;
        return r > 0 ? (
          <span className="flex items-center gap-1 text-sm"><Star className="h-3 w-3 fill-amber-400 text-amber-400" />{Number(r).toFixed(1)}</span>
        ) : <span className="text-xs text-muted-foreground">—</span>;
      },
    },
    { accessorKey: "total_tasks_posted", header: "Posted" },
    { accessorKey: "total_tasks_done", header: "Done" },
    { accessorKey: "city", header: "City", cell: ({ getValue }) => <span className="text-sm">{(getValue() as string) || "—"}</span> },
    {
      accessorKey: "created_at", header: "Joined",
      cell: ({ getValue }) => <span className="text-sm">{format(parseISO(getValue() as string), "MMM d, yyyy")}</span>,
    },
  ], []);

  return (
    <div className="space-y-4">
      <PageHeader title="All Users" description={`${totalCount} total users`} />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search name, email, phone..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && setFilters((f) => ({ ...f, search: searchInput, page: 0 }))}
            className="pl-8"
          />
        </div>
        <select
          className="h-9 rounded-md border bg-background px-3 text-sm"
          value={filters.role}
          onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value, page: 0 }))}
        >
          <option value="">All Roles</option>
          <option value="client">Client</option>
          <option value="tasker">Tasker</option>
          <option value="both">Both</option>
        </select>
        <select
          className="h-9 rounded-md border bg-background px-3 text-sm"
          value={filters.v_status}
          onChange={(e) => setFilters((f) => ({ ...f, v_status: e.target.value, page: 0 }))}
        >
          <option value="">All KYC</option>
          <option value="unverified">Unverified</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <select
          className="h-9 rounded-md border bg-background px-3 text-sm"
          value={filters.account_status}
          onChange={(e) => setFilters((f) => ({ ...f, account_status: e.target.value, page: 0 }))}
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="banned">Banned</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={data ?? []}
        loading={isLoading}
        error={error?.message}
        pageSize={filters.pageSize}
        onRowClick={(row) => navigate(`/users/${row.id}`)}
        serverPagination={{
          pageIndex: filters.page,
          pageSize: filters.pageSize,
          totalCount,
          onPageChange: (page) => setFilters((f) => ({ ...f, page })),
          onPageSizeChange: (pageSize) => setFilters((f) => ({ ...f, page: 0, pageSize })),
        }}
      />
    </div>
  );
}
