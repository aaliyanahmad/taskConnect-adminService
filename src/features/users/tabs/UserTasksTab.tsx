import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { type ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/DataTable";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCurrency } from "@/lib/utils";
import { useUserTasks, type UserTaskRow } from "../useUsers";

export function UserTasksTab({ userId }: { userId: string }) {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const { data, isLoading, error } = useUserTasks(userId, page, pageSize);
  const totalCount = data?.[0]?.total_count ?? 0;

  const columns = useMemo<ColumnDef<UserTaskRow, unknown>[]>(() => [
    { accessorKey: "title", header: "Title", cell: ({ getValue }) => <span className="font-medium text-sm max-w-[200px] truncate block">{getValue() as string}</span> },
    { accessorKey: "user_role_in_task", header: "Role", cell: ({ getValue }) => <StatusBadge status={getValue() as string} /> },
    { accessorKey: "status", header: "Status", cell: ({ getValue }) => <StatusBadge status={getValue() as string} /> },
    { accessorKey: "category_name", header: "Category", cell: ({ getValue }) => <span className="text-sm">{(getValue() as string) || "—"}</span> },
    { accessorKey: "budget_amount", header: "Budget", cell: ({ getValue }) => <span className="text-sm">{formatCurrency(getValue() as number)}</span> },
    { accessorKey: "final_amount", header: "Final", cell: ({ getValue }) => { const v = getValue() as number | null; return <span className="text-sm">{v ? formatCurrency(v) : "—"}</span>; } },
    { accessorKey: "city", header: "City", cell: ({ getValue }) => <span className="text-sm">{(getValue() as string) || "—"}</span> },
    { accessorKey: "created_at", header: "Created", cell: ({ getValue }) => <span className="text-sm">{format(parseISO(getValue() as string), "MMM d, yyyy")}</span> },
  ], []);

  return (
    <div className="pt-2">
      <DataTable columns={columns} data={data ?? []} loading={isLoading} error={error?.message} pageSize={pageSize}
        serverPagination={{ pageIndex: page, pageSize, totalCount, onPageChange: setPage,
          onPageSizeChange: (size) => { setPageSize(size); setPage(0); } }} />
    </div>
  );
}
