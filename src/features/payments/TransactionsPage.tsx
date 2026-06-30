import { useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { type ColumnDef } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import { Search, AlertTriangle, Download } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { DataTable } from "@/components/DataTable";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/utils";
import { useTransactionsLedger, useDiscrepancyCount, type TxnRow, type TxnFilters } from "./useFinance";

function safe(d: string | null | undefined, fmt: string) { if (!d) return "—"; try { return format(parseISO(d), fmt); } catch { return "—"; } }

const TXN_TYPES = ["deposit", "withdrawal", "escrow_hold", "escrow_release", "refund", "platform_fee", "referral_bonus", "adjustment"];

export function TransactionsPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<TxnFilters>({ search: "", type: "", status: "", page: 0, pageSize: 20 });
  const [searchInput, setSearchInput] = useState("");
  const { data, isLoading, error } = useTransactionsLedger(filters);
  const discrepancy = useDiscrepancyCount();
  const totalCount = data?.[0]?.total_count ?? 0;

  const exportCsv = useCallback(() => {
    if (!data?.length) return;
    const headers = ["ID", "User", "Type", "Amount", "Balance Before", "Balance After", "Status", "Description", "Reference", "Task", "Date"];
    const rows = data.map((t) => [t.id, t.user_name, t.type, t.amount, t.balance_before, t.balance_after, t.status, t.description ?? "", t.reference_id ?? "", t.task_title ?? "", t.created_at]);
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `transactions-${format(new Date(), "yyyy-MM-dd")}.csv`; a.click();
    URL.revokeObjectURL(url);
  }, [data]);

  const columns = useMemo<ColumnDef<TxnRow, unknown>[]>(() => [
    { accessorKey: "user_name", header: "User", cell: ({ row }) => (
      <button className="text-sm text-primary hover:underline" onClick={(e) => { e.stopPropagation(); navigate(`/users/${row.original.user_id}`); }}>{row.original.user_name}</button>
    )},
    { accessorKey: "type", header: "Type", cell: ({ getValue }) => <StatusBadge status={getValue() as string} /> },
    { accessorKey: "amount", header: "Amount", cell: ({ row }) => {
      const isCredit = row.original.amount > 0;
      return <span className={`text-sm font-medium ${isCredit ? "text-green-600" : "text-red-600"}`}>{isCredit ? "+" : ""}{formatCurrency(row.original.amount)}</span>;
    }},
    { accessorKey: "balance_before", header: "Before", cell: ({ getValue }) => <span className="text-sm text-muted-foreground">{formatCurrency(getValue() as number)}</span> },
    { accessorKey: "balance_after", header: "After", cell: ({ getValue }) => <span className="text-sm">{formatCurrency(getValue() as number)}</span> },
    { accessorKey: "status", header: "Status", cell: ({ getValue }) => <StatusBadge status={getValue() as string} /> },
    { accessorKey: "gateway", header: "Gateway", cell: ({ getValue }) => <span className="text-sm">{(getValue() as string) || "—"}</span> },
    { accessorKey: "reference_id", header: "Ref", cell: ({ getValue }) => <span className="text-xs font-mono text-muted-foreground">{(getValue() as string) || "—"}</span> },
    { accessorKey: "task_title", header: "Task", cell: ({ row }) => row.original.task_id ? (
      <button className="text-sm text-primary hover:underline max-w-[120px] truncate block" onClick={(e) => { e.stopPropagation(); navigate(`/tasks/${row.original.task_id}`); }}>{row.original.task_title}</button>
    ) : <span className="text-xs text-muted-foreground">—</span> },
    { accessorKey: "created_at", header: "Date", cell: ({ getValue }) => <span className="text-sm">{safe(getValue() as string, "MMM d, h:mm a")}</span> },
    { id: "flag", header: "", cell: ({ row }) => row.original.is_discrepancy ? (
      <span title="Ledger discrepancy"><AlertTriangle className="h-4 w-4 text-red-500" /></span>
    ) : null },
  ], [navigate]);

  const set = (key: keyof TxnFilters, val: string) => setFilters((f) => ({ ...f, [key]: val, page: 0 }));

  return (
    <div className="space-y-4">
      <PageHeader title="Transactions Ledger" description={`${totalCount} transactions`}
        action={<Button variant="outline" size="sm" onClick={exportCsv} className="gap-2" disabled={!data?.length}><Download className="h-4 w-4" /> Export CSV</Button>}
      />

      {/* Discrepancy warning */}
      {discrepancy.data != null && discrepancy.data > 0 && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span><strong>{discrepancy.data} ledger discrepancies</strong> detected — transactions where balance_after - balance_before does not equal amount. Investigate immediately.</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search user or reference..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && set("search", searchInput)} className="pl-8" />
        </div>
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={filters.type} onChange={(e) => set("type", e.target.value)}>
          <option value="">All Types</option>
          {TXN_TYPES.map((t) => <option key={t} value={t}>{t.replace("_", " ")}</option>)}
        </select>
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={filters.status} onChange={(e) => set("status", e.target.value)}>
          <option value="">All Statuses</option>
          {["pending", "completed", "failed", "reversed"].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <DataTable columns={columns} data={data ?? []} loading={isLoading} error={error?.message} pageSize={filters.pageSize}
        serverPagination={{ pageIndex: filters.page, pageSize: filters.pageSize, totalCount,
          onPageChange: (page) => setFilters((f) => ({ ...f, page })),
          onPageSizeChange: (pageSize) => setFilters((f) => ({ ...f, page: 0, pageSize })) }} />
    </div>
  );
}
