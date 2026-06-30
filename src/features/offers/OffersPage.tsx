import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { type ColumnDef } from "@tanstack/react-table";
import { format, parseISO, isBefore, addHours } from "date-fns";
import {
  Search, HandCoins, TrendingUp, Clock, CheckCircle2, Percent,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { DataTable } from "@/components/DataTable";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/utils";
import { useOffersList, useOfferStats, type OfferRow, type OffersFilters } from "./useOffers";

function safe(d: string | null | undefined, fmt: string) {
  if (!d) return "—";
  try { return format(parseISO(d), fmt); } catch { return "—"; }
}

export function OffersPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<OffersFilters>({
    search: "", status: "", page: 0, pageSize: 20,
  });
  const [searchInput, setSearchInput] = useState("");
  const { data, isLoading, error } = useOffersList(filters);
  const stats = useOfferStats();
  const totalCount = data?.[0]?.total_count ?? 0;

  const columns = useMemo<ColumnDef<OfferRow, unknown>[]>(() => [
    {
      accessorKey: "task_title", header: "Task",
      cell: ({ row }) => (
        <button className="text-sm font-medium text-primary hover:underline max-w-[200px] truncate block text-left"
          onClick={(e) => { e.stopPropagation(); navigate(`/tasks/${row.original.task_id}`); }}>
          {row.original.task_title}
        </button>
      ),
    },
    {
      accessorKey: "tasker_name", header: "Tasker",
      cell: ({ row }) => (
        <button className="text-sm text-primary hover:underline"
          onClick={(e) => { e.stopPropagation(); navigate(`/users/${row.original.tasker_id}`); }}>
          {row.original.tasker_name}
        </button>
      ),
    },
    {
      accessorKey: "offer_amount", header: "Offer",
      cell: ({ row }) => {
        const ratio = row.original.task_budget > 0
          ? Math.round((row.original.offer_amount / row.original.task_budget) * 100)
          : null;
        return (
          <div>
            <span className="text-sm font-medium">{formatCurrency(row.original.offer_amount)}</span>
            {ratio !== null && (
              <span className={`text-xs ml-1 ${ratio > 100 ? "text-red-600" : ratio < 80 ? "text-amber-600" : "text-green-600"}`}>
                ({ratio}%)
              </span>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "task_budget", header: "Budget",
      cell: ({ getValue }) => <span className="text-sm text-muted-foreground">{formatCurrency(getValue() as number)}</span>,
    },
    { accessorKey: "status", header: "Status", cell: ({ getValue }) => <StatusBadge status={getValue() as string} /> },
    {
      accessorKey: "message", header: "Message",
      cell: ({ getValue }) => <span className="text-sm text-muted-foreground max-w-[180px] truncate block">{(getValue() as string) || "—"}</span>,
    },
    {
      accessorKey: "created_at", header: "Submitted",
      cell: ({ getValue }) => <span className="text-sm">{safe(getValue() as string, "MMM d, yyyy")}</span>,
    },
    {
      accessorKey: "responded_at", header: "Responded",
      cell: ({ getValue }) => <span className="text-sm">{safe(getValue() as string, "MMM d, yyyy")}</span>,
    },
    {
      accessorKey: "expires_at", header: "Expires",
      cell: ({ row }) => {
        const exp = row.original.expires_at;
        if (!exp) return <span className="text-xs text-muted-foreground">—</span>;
        const expDate = parseISO(exp);
        const isExpiringSoon = row.original.status === "pending" && isBefore(expDate, addHours(new Date(), 24)) && !isBefore(expDate, new Date());
        const isExpired = isBefore(expDate, new Date());
        return (
          <span className={`text-sm ${isExpired ? "text-red-600 line-through" : isExpiringSoon ? "text-amber-600 font-medium" : ""}`}>
            {safe(exp, "MMM d, h:mm a")}
          </span>
        );
      },
    },
  ], [navigate]);

  const set = (key: keyof OffersFilters, val: string) => setFilters((f) => ({ ...f, [key]: val, page: 0 }));

  return (
    <div className="space-y-6">
      <PageHeader title="Offers & Bidding" description={`${totalCount} total offers — read-only oversight`} />

      {/* Stat cards */}
      {stats.isLoading ? <LoadingSkeleton variant="cards" /> : stats.data && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard label="Total Offers" value={stats.data.total_offers.toLocaleString()} icon={HandCoins} />
          <StatCard label="Pending" value={stats.data.pending_offers.toLocaleString()} icon={Clock} />
          <StatCard label="Accepted" value={stats.data.accepted_offers.toLocaleString()} icon={CheckCircle2} />
          <StatCard label="Acceptance Rate" value={`${stats.data.acceptance_rate}%`} icon={TrendingUp} />
          <StatCard label="Avg Offer/Budget" value={`${stats.data.avg_budget_ratio}%`} icon={Percent}
            deltaLabel={Number(stats.data.avg_budget_ratio) > 100 ? "overbidding" : Number(stats.data.avg_budget_ratio) < 80 ? "lowballing" : "healthy"} />
          <StatCard label="Expiring <24h" value={stats.data.expiring_soon.toString()} icon={Clock}
            className={stats.data.expiring_soon > 0 ? "border-amber-200 bg-amber-50/50" : ""} />
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search task or tasker..." value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && set("search", searchInput)}
            className="pl-8" />
        </div>
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={filters.status} onChange={(e) => set("status", e.target.value)}>
          <option value="">All Statuses</option>
          {["pending", "accepted", "rejected", "withdrawn", "completed"].map((s) => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
      </div>

      <DataTable columns={columns} data={data ?? []} loading={isLoading} error={error?.message} pageSize={filters.pageSize}
        serverPagination={{ pageIndex: filters.page, pageSize: filters.pageSize, totalCount,
          onPageChange: (page) => setFilters((f) => ({ ...f, page })),
          onPageSizeChange: (pageSize) => setFilters((f) => ({ ...f, page: 0, pageSize })) }} />
    </div>
  );
}
