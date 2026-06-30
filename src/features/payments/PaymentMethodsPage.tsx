import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { type ColumnDef } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import { Search, ShieldAlert } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { DataTable } from "@/components/DataTable";
import { StatusBadge } from "@/components/StatusBadge";
import { Input } from "@/components/ui/input";
import { usePaymentMethods, type PaymentMethodRow } from "./useFinance";

export function PaymentMethodsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const { data, isLoading, error } = usePaymentMethods(search, page, pageSize);
  const totalCount = data?.[0]?.total_count ?? 0;

  const columns = useMemo<ColumnDef<PaymentMethodRow, unknown>[]>(() => [
    { accessorKey: "user_name", header: "User", cell: ({ row }) => (
      <button className="text-sm font-medium text-primary hover:underline" onClick={(e) => { e.stopPropagation(); navigate(`/users/${row.original.user_id}`); }}>{row.original.user_name}</button>
    )},
    { accessorKey: "type", header: "Type", cell: ({ getValue }) => <StatusBadge status={getValue() as string} /> },
    { accessorKey: "display_name", header: "Name", cell: ({ getValue }) => <span className="text-sm">{getValue() as string}</span> },
    { accessorKey: "masked_number", header: "Number", cell: ({ getValue }) => <span className="text-sm font-mono">{(getValue() as string) || "—"}</span> },
    { accessorKey: "card_brand", header: "Brand", cell: ({ getValue }) => <span className="text-sm">{(getValue() as string) || "—"}</span> },
    { accessorKey: "bank_name", header: "Bank", cell: ({ getValue }) => <span className="text-sm">{(getValue() as string) || "—"}</span> },
    { accessorKey: "is_default", header: "Default", cell: ({ getValue }) => getValue() ? <span className="text-xs font-medium text-green-700 bg-green-100 px-2 py-0.5 rounded-full">Default</span> : <span className="text-xs text-muted-foreground">—</span> },
    { accessorKey: "is_verified", header: "Verified", cell: ({ getValue }) => getValue() ? <span className="text-xs font-medium text-green-700 bg-green-100 px-2 py-0.5 rounded-full">Yes</span> : <span className="text-xs text-muted-foreground">No</span> },
    { accessorKey: "created_at", header: "Added", cell: ({ getValue }) => { try { return <span className="text-sm">{format(parseISO(getValue() as string), "MMM d, yyyy")}</span>; } catch { return <span>—</span>; } } },
  ], [navigate]);

  return (
    <div className="space-y-4">
      <PageHeader title="Payment Methods" description={`${totalCount} methods — read-only, masked data only`} />

      <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700">
        <ShieldAlert className="h-4 w-4 mt-0.5 shrink-0" />
        <span>PCI compliance: This screen shows masked data only. Full card numbers and gateway tokens are never queried or displayed. No export available.</span>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search user or method..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} className="pl-8" />
      </div>

      <DataTable columns={columns} data={data ?? []} loading={isLoading} error={error?.message} pageSize={pageSize}
        serverPagination={{ pageIndex: page, pageSize, totalCount, onPageChange: setPage,
          onPageSizeChange: (size) => { setPageSize(size); setPage(0); } }} />
    </div>
  );
}
