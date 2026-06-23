import { format, parseISO } from "date-fns";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { formatCurrency } from "@/lib/utils";
import type { DateRange } from "@/components/DateRangePicker";
import { useFinancialAnalytics, exportCsv } from "../useReports";

const COLORS = ["#2563eb", "#7c3aed", "#ec4899", "#f59e0b", "#10b981", "#06b6d4", "#f97316", "#6366f1"];

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return <div className="rounded-lg border bg-card p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="text-xl font-bold mt-1">{value}</p>{sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}</div>;
}

export function FinancialReports({ dateRange }: { dateRange: DateRange }) {
  const { data, isLoading } = useFinancialAnalytics(dateRange);

  const handleExport = () => {
    if (!data) return;
    const s = data.summary;
    exportCsv("financial-report", ["Metric", "Value"], [
      ["GMV", s.gmv], ["Total Escrow", s.total_escrow], ["Released Payments", s.released_payments],
      ["Refunds", s.refunds], ["Withdrawals Approved", s.withdrawals_approved], ["Top-ups", s.topups], ["Referral Rewards", s.referral_rewards],
    ]);
  };

  if (isLoading) return <LoadingSkeleton variant="cards" />;
  if (!data) return null;
  const { summary: s, wallet_stats: w, withdrawal_metrics: wd } = data;

  return (
    <div className="space-y-6">
      <div className="flex justify-end"><Button variant="outline" size="sm" onClick={handleExport} className="gap-1"><Download className="h-3.5 w-3.5" /> Export CSV</Button></div>

      {/* Revenue Summary */}
      <div>
        <h3 className="text-sm font-semibold mb-3">Revenue Summary</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat label="GMV" value={formatCurrency(s.gmv)} />
          <Stat label="Escrow Held" value={formatCurrency(s.total_escrow)} />
          <Stat label="Released" value={formatCurrency(s.released_payments)} />
          <Stat label="Refunds" value={formatCurrency(s.refunds)} />
          <Stat label="Withdrawals Paid" value={formatCurrency(s.withdrawals_approved)} sub={`${s.withdrawals_count} payouts`} />
          <Stat label="Top-ups" value={formatCurrency(s.topups)} />
          <Stat label="Referral Rewards" value={formatCurrency(s.referral_rewards)} />
        </div>
      </div>

      {/* Daily Revenue Chart */}
      {data.daily_revenue.length > 0 && (
        <div className="rounded-xl border bg-card p-4">
          <h3 className="text-sm font-semibold mb-3">Daily Revenue</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.daily_revenue.map((d) => ({ ...d, label: format(parseISO(d.day), "MMM d") }))}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Bar dataKey="gmv" fill="#f97316" radius={[3, 3, 0, 0]} name="GMV" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Revenue by Category */}
      {data.revenue_by_category.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border bg-card p-4">
            <h3 className="text-sm font-semibold mb-3">Revenue by Category</h3>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart><Pie data={data.revenue_by_category} dataKey="gmv" nameKey="category" cx="50%" cy="50%" outerRadius={100} label={({ category, percent }) => `${category} ${(percent * 100).toFixed(0)}%`}>
                {data.revenue_by_category.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie><Legend /><Tooltip formatter={(v: number) => formatCurrency(v)} /></PieChart>
            </ResponsiveContainer>
          </div>
          <div className="rounded-xl border bg-card p-4">
            <h3 className="text-sm font-semibold mb-3">Category Breakdown</h3>
            <div className="overflow-auto max-h-[280px]">
              <table className="w-full text-sm"><thead><tr className="border-b"><th className="text-left p-2">Category</th><th className="text-right p-2">GMV</th><th className="text-right p-2">Tasks</th></tr></thead>
              <tbody>{data.revenue_by_category.map((c) => (
                <tr key={c.category} className="border-b last:border-0"><td className="p-2">{c.category}</td><td className="p-2 text-right font-medium">{formatCurrency(c.gmv)}</td><td className="p-2 text-right">{c.tasks}</td></tr>
              ))}</tbody></table>
            </div>
          </div>
        </div>
      )}

      {/* Wallet & Withdrawal Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border bg-card p-4">
          <h3 className="text-sm font-semibold mb-3">Wallet Analytics</h3>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Total Balance" value={formatCurrency(w.total_balance)} />
            <Stat label="Avg Balance" value={formatCurrency(w.avg_balance)} />
            <Stat label="Frozen Wallets" value={w.frozen_count} />
            <Stat label="Zero Balance" value={w.zero_balance} />
          </div>
          {w.top_wallets.length > 0 && (
            <div className="mt-3"><p className="text-xs font-medium text-muted-foreground mb-2">Top Wallets</p>
              {w.top_wallets.slice(0, 5).map((tw, i) => (
                <div key={i} className="flex justify-between text-sm py-1 border-b last:border-0"><span>{tw.full_name}</span><span className="font-medium">{formatCurrency(tw.balance)}</span></div>
              ))}
            </div>
          )}
        </div>
        <div className="rounded-xl border bg-card p-4">
          <h3 className="text-sm font-semibold mb-3">Withdrawal Metrics</h3>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Pending" value={wd.pending_count} sub={formatCurrency(wd.pending_amount)} />
            <Stat label="Approved" value={wd.approved_count} />
            <Stat label="Rejected" value={wd.rejected_count} />
            <Stat label="Rejection Rate" value={`${wd.rejection_rate}%`} />
          </div>
        </div>
      </div>
    </div>
  );
}
