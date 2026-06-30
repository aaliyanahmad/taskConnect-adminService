import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { type ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/DataTable";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCurrency } from "@/lib/utils";
import { useUserTransactions, type UserTransactionRow, type UserDetail } from "../useUsers";

export function UserWalletTab({ user }: { user: UserDetail }) {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const { data, isLoading, error } = useUserTransactions(user.id, page, pageSize);
  const totalCount = data?.[0]?.total_count ?? 0;

  const columns = useMemo<ColumnDef<UserTransactionRow, unknown>[]>(() => [
    { accessorKey: "type", header: "Type", cell: ({ getValue }) => <StatusBadge status={getValue() as string} /> },
    {
      accessorKey: "amount", header: "Amount",
      cell: ({ row }) => {
        const amt = row.original.amount;
        const isCredit = ["deposit", "escrow_release", "refund", "referral_bonus", "adjustment"].includes(row.original.type);
        return <span className={`text-sm font-medium ${isCredit ? "text-green-600" : "text-red-600"}`}>{isCredit ? "+" : "-"}{formatCurrency(Math.abs(amt))}</span>;
      },
    },
    { accessorKey: "balance_after", header: "Balance After", cell: ({ getValue }) => <span className="text-sm">{formatCurrency(getValue() as number)}</span> },
    { accessorKey: "status", header: "Status", cell: ({ getValue }) => <StatusBadge status={getValue() as string} /> },
    { accessorKey: "description", header: "Description", cell: ({ getValue }) => <span className="text-sm text-muted-foreground max-w-[200px] truncate block">{(getValue() as string) || "—"}</span> },
    { accessorKey: "reference_id", header: "Ref", cell: ({ getValue }) => <span className="text-xs font-mono text-muted-foreground">{(getValue() as string) || "—"}</span> },
    { accessorKey: "created_at", header: "Date", cell: ({ getValue }) => <span className="text-sm">{format(parseISO(getValue() as string), "MMM d, yyyy h:mm a")}</span> },
  ], []);

  return (
    <div className="space-y-4 pt-2">
      {/* Balance card */}
      {user.wallet && (
        <div className="rounded-xl border bg-card p-4">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-sm">
            <div><p className="text-muted-foreground">Balance</p><p className="text-lg font-bold">{formatCurrency(user.wallet.balance)}</p></div>
            <div><p className="text-muted-foreground">Earned</p><p className="font-medium">{formatCurrency(user.wallet.total_earned)}</p></div>
            <div><p className="text-muted-foreground">Spent</p><p className="font-medium">{formatCurrency(user.wallet.total_spent)}</p></div>
            <div><p className="text-muted-foreground">Withdrawn</p><p className="font-medium">{formatCurrency(user.wallet.total_withdrawn)}</p></div>
            <div><p className="text-muted-foreground">Frozen</p><p className={`font-medium ${user.wallet.is_frozen ? "text-red-600" : ""}`}>{user.wallet.is_frozen ? "Yes" : "No"}</p></div>
          </div>
        </div>
      )}

      <DataTable columns={columns} data={data ?? []} loading={isLoading} error={error?.message} pageSize={pageSize}
        serverPagination={{ pageIndex: page, pageSize, totalCount, onPageChange: setPage,
          onPageSizeChange: (size) => { setPageSize(size); setPage(0); } }} />
    </div>
  );
}
