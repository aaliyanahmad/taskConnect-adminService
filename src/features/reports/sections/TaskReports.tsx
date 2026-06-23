import { format, parseISO } from "date-fns";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Cell } from "recharts";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { formatCurrency } from "@/lib/utils";
import type { DateRange } from "@/components/DateRangePicker";
import { useTaskAnalytics, exportCsv } from "../useReports";

const STATUS_COLORS: Record<string, string> = { open: "#3b82f6", assigned: "#8b5cf6", in_progress: "#f59e0b", completed: "#22c55e", cancelled: "#ef4444", disputed: "#dc2626" };

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return <div className="rounded-lg border bg-card p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="text-xl font-bold mt-1">{value}</p>{sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}</div>;
}

export function TaskReports({ dateRange }: { dateRange: DateRange }) {
  const { data, isLoading } = useTaskAnalytics(dateRange);
  if (isLoading) return <LoadingSkeleton variant="cards" />;
  if (!data) return null;
  const { lifecycle: lc, time_metrics: tm, budget_analytics: ba } = data;

  const lifecycleData = Object.entries(lc).map(([k, v]) => ({ name: k.replace("_", " "), value: v as number }));

  return (
    <div className="space-y-6">
      {/* Lifecycle + Time Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border bg-card p-4">
          <h3 className="text-sm font-semibold mb-3">Task Lifecycle</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={lifecycleData} layout="vertical">
              <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} /><YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={80} />
              <Tooltip /><Bar dataKey="value" radius={[0, 4, 4, 0]}>{lifecycleData.map((e) => <Cell key={e.name} fill={STATUS_COLORS[e.name.replace(" ", "_")] || "#6b7280"} />)}</Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <h3 className="text-sm font-semibold mb-3">Time Metrics</h3>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Avg to 1st Offer" value={`${tm.avg_to_first_offer}h`} />
            <Stat label="Avg to Assignment" value={`${tm.avg_to_assignment}h`} />
            <Stat label="Avg to Completion" value={`${tm.avg_to_completion}h`} />
            <Stat label="Median to Completion" value={`${tm.median_to_completion}h`} />
          </div>
        </div>
      </div>

      {/* Daily Tasks Chart */}
      {data.daily_tasks.length > 0 && (
        <div className="rounded-xl border bg-card p-4">
          <h3 className="text-sm font-semibold mb-3">Daily Task Volume</h3>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={data.daily_tasks.map((d) => ({ ...d, label: format(parseISO(d.day), "MMM d") }))}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" /><XAxis dataKey="label" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip /><Legend />
              <Area type="monotone" dataKey="created" stackId="1" stroke="#3b82f6" fill="#3b82f680" name="Created" />
              <Area type="monotone" dataKey="completed" stackId="1" stroke="#22c55e" fill="#22c55e80" name="Completed" />
              <Area type="monotone" dataKey="cancelled" stackId="1" stroke="#ef4444" fill="#ef444480" name="Cancelled" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Budget Analytics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label="Avg Budget" value={formatCurrency(ba.avg_budget)} />
        <Stat label="Avg Final Price" value={formatCurrency(ba.avg_final_price)} />
        <Stat label="Budget Variance" value={`${ba.avg_budget_variance_pct}%`} sub={Number(ba.avg_budget_variance_pct) > 0 ? "over budget" : "under budget"} />
      </div>
      {ba.by_range.length > 0 && (
        <div className="rounded-xl border bg-card p-4">
          <h3 className="text-sm font-semibold mb-3">Tasks by Budget Range</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={ba.by_range}><CartesianGrid strokeDasharray="3 3" className="stroke-border" /><XAxis dataKey="range" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} allowDecimals={false} /><Tooltip /><Bar dataKey="tasks" fill="#6366f1" radius={[4, 4, 0, 0]} /></BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Cancellations Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {data.cancellations_by_category.length > 0 && (
          <div className="rounded-xl border bg-card p-4">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-sm font-semibold">Cancellations by Category</h3>
              <Button variant="ghost" size="sm" onClick={() => exportCsv("cancel-by-category", ["Category","Total","Cancelled","Rate%"], data.cancellations_by_category.map((c) => [c.category, c.total, c.cancelled, c.rate]))} className="gap-1"><Download className="h-3 w-3" /></Button>
            </div>
            <div className="overflow-auto max-h-[250px]"><table className="w-full text-sm"><thead><tr className="border-b"><th className="text-left p-2">Category</th><th className="text-right p-2">Total</th><th className="text-right p-2">Cancelled</th><th className="text-right p-2">Rate</th></tr></thead>
              <tbody>{data.cancellations_by_category.map((c) => (<tr key={c.category} className="border-b last:border-0"><td className="p-2">{c.category}</td><td className="p-2 text-right">{c.total}</td><td className="p-2 text-right text-red-600">{c.cancelled}</td><td className="p-2 text-right font-medium">{c.rate}%</td></tr>))}</tbody></table></div>
          </div>
        )}
        {data.cancellations_by_city.length > 0 && (
          <div className="rounded-xl border bg-card p-4">
            <h3 className="text-sm font-semibold mb-3">Cancellations by City</h3>
            <div className="overflow-auto max-h-[250px]"><table className="w-full text-sm"><thead><tr className="border-b"><th className="text-left p-2">City</th><th className="text-right p-2">Total</th><th className="text-right p-2">Cancelled</th><th className="text-right p-2">Rate</th></tr></thead>
              <tbody>{data.cancellations_by_city.map((c) => (<tr key={c.city} className="border-b last:border-0"><td className="p-2">{c.city}</td><td className="p-2 text-right">{c.total}</td><td className="p-2 text-right text-red-600">{c.cancelled}</td><td className="p-2 text-right font-medium">{c.rate}%</td></tr>))}</tbody></table></div>
          </div>
        )}
      </div>
    </div>
  );
}
