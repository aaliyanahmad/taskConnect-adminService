import { useState } from "react";
import { TrendingUp, TrendingDown } from "lucide-react";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { formatCurrency, cn } from "@/lib/utils";
import { useExecutiveOverview, type PeriodKPI } from "../useReports";

function delta(current: number, previous: number): { pct: number; up: boolean } | null {
  if (previous === 0) return current > 0 ? { pct: 100, up: true } : null;
  const pct = Math.round(((current - previous) / previous) * 100);
  return { pct: Math.abs(pct), up: pct >= 0 };
}

function KpiCard({ label, value, prev, format: fmt = "number" }: { label: string; value: number; prev: number; format?: "number" | "currency" | "pct" }) {
  const d = delta(value, prev);
  const display = fmt === "currency" ? formatCurrency(value) : fmt === "pct" ? `${value}%` : value.toLocaleString();
  return (
    <div className="rounded-xl border bg-card p-5 space-y-1">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="text-3xl font-bold tracking-tight">{display}</p>
      {d && (
        <div className={cn("flex items-center gap-1 text-sm font-medium", d.up ? "text-green-600" : "text-red-600")}>
          {d.up ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
          {d.pct}% vs previous period
        </div>
      )}
    </div>
  );
}

const PERIODS = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "7d", label: "7 Days" },
  { id: "30d", label: "30 Days" },
  { id: "90d", label: "Quarter" },
  { id: "year", label: "Year" },
] as const;

export function ExecutiveOverview() {
  const [selected, setSelected] = useState("30d");
  const { data, isLoading } = useExecutiveOverview();

  if (isLoading) return <LoadingSkeleton variant="cards" />;
  if (!data) return null;

  const period = data.find((p: PeriodKPI) => p.period === selected) ?? data[0];
  if (!period) return null;

  return (
    <div className="space-y-6">
      {/* Period selector */}
      <div className="flex gap-1 rounded-lg bg-muted p-1 w-fit">
        {PERIODS.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setSelected(id)}
            className={cn(
              "px-4 py-1.5 rounded-md text-sm font-medium transition-colors",
              selected === id
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* KPI cards for selected period */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        <KpiCard label="GMV" value={period.gmv} prev={period.prev_gmv} format="currency" />
        <KpiCard label="New Users" value={period.new_users} prev={period.prev_new_users} />
        <KpiCard label="Tasks Created" value={period.tasks_created} prev={period.prev_tasks_created} />
        <KpiCard label="Tasks Completed" value={period.tasks_completed} prev={period.prev_tasks_completed} />
        <KpiCard label="Active Users" value={period.active_users} prev={0} />
        <KpiCard label="Completion Rate" value={period.completion_rate} prev={0} format="pct" />
      </div>

      {/* Secondary metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-xl border bg-card p-5">
          <p className="text-xs font-medium text-muted-foreground">KYC Approval Rate</p>
          <p className="text-3xl font-bold tracking-tight mt-1">{period.kyc_approval_rate}%</p>
        </div>
        <div className="rounded-xl border bg-card p-5">
          <p className="text-xs font-medium text-muted-foreground">Escrow Held</p>
          <p className="text-3xl font-bold tracking-tight mt-1">{formatCurrency(period.escrow_held)}</p>
          <p className="text-xs text-muted-foreground mt-1">Platform liability</p>
        </div>
        <div className="rounded-xl border bg-card p-5">
          <p className="text-xs font-medium text-muted-foreground">Pending Withdrawals</p>
          <p className="text-3xl font-bold tracking-tight mt-1">{period.pending_withdrawals}</p>
          <p className="text-xs text-muted-foreground mt-1">{formatCurrency(period.pending_withdrawal_amount)}</p>
        </div>
        <div className="rounded-xl border bg-card p-5">
          <p className="text-xs font-medium text-muted-foreground">Active Users</p>
          <p className="text-3xl font-bold tracking-tight mt-1">{period.active_users}</p>
          <p className="text-xs text-muted-foreground mt-1">Unique in period</p>
        </div>
      </div>
    </div>
  );
}
