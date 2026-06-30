import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { type ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/DataTable";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCurrency } from "@/lib/utils";
import { useUserOffers, type UserOfferRow } from "../useUsers";

export function UserOffersTab({ userId }: { userId: string }) {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const { data, isLoading, error } = useUserOffers(userId, page, pageSize);
  const totalCount = data?.[0]?.total_count ?? 0;

  const columns = useMemo<ColumnDef<UserOfferRow, unknown>[]>(() => [
    { accessorKey: "task_title", header: "Task", cell: ({ getValue }) => <span className="font-medium text-sm max-w-[200px] truncate block">{getValue() as string}</span> },
    { accessorKey: "offer_amount", header: "Amount", cell: ({ getValue }) => <span className="text-sm">{formatCurrency(getValue() as number)}</span> },
    { accessorKey: "status", header: "Status", cell: ({ getValue }) => <StatusBadge status={getValue() as string} /> },
    { accessorKey: "message", header: "Message", cell: ({ getValue }) => <span className="text-sm text-muted-foreground max-w-[200px] truncate block">{(getValue() as string) || "—"}</span> },
    { accessorKey: "created_at", header: "Submitted", cell: ({ getValue }) => <span className="text-sm">{format(parseISO(getValue() as string), "MMM d, yyyy")}</span> },
    { accessorKey: "responded_at", header: "Responded", cell: ({ getValue }) => { const v = getValue() as string | null; return <span className="text-sm">{v ? format(parseISO(v), "MMM d, yyyy") : "—"}</span>; } },
  ], []);

  return (
    <div className="pt-2">
      <DataTable columns={columns} data={data ?? []} loading={isLoading} error={error?.message} pageSize={pageSize}
        serverPagination={{ pageIndex: page, pageSize, totalCount, onPageChange: setPage,
          onPageSizeChange: (size) => { setPageSize(size); setPage(0); } }} />
    </div>
  );
}
