import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Download, TrendingUp, TrendingDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { formatCurrency } from "@/lib/utils";
import type { DateRange } from "@/components/DateRangePicker";
import { useCategoryIntelligence, exportCsv, type CategoryData } from "../useReports";

const COLORS = ["#2563eb", "#7c3aed", "#ec4899", "#f59e0b", "#10b981", "#06b6d4", "#f97316", "#6366f1", "#14b8a6", "#e11d48"];

export function CategoryIntelligence({ dateRange }: { dateRange: DateRange }) {
  const { data, isLoading } = useCategoryIntelligence(dateRange);
  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (!data || data.length === 0) return null;

  const sorted = [...data].sort((a, b) => b.tasks_posted - a.tasks_posted);
  const topByGmv = [...data].sort((a, b) => b.gmv - a.gmv).slice(0, 5);
  const worstCompletion = [...data].filter((c) => c.tasks_posted >= 3).sort((a, b) => a.completion_rate - b.completion_rate).slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={() => exportCsv("category-intelligence",
          ["Category","Posted","Completed","Cancelled","GMV","Avg Budget","Avg Hrs","Completion%","Cancel%"],
          sorted.map((c) => [c.name, c.tasks_posted, c.tasks_completed, c.tasks_cancelled, c.gmv, c.avg_budget, c.avg_completion_hrs, c.completion_rate, c.cancellation_rate])
        )} className="gap-1"><Download className="h-3.5 w-3.5" /> Export CSV</Button>
      </div>

      {/* Volume Chart */}
      <div className="rounded-xl border bg-card p-4">
        <h3 className="text-sm font-semibold mb-3">Task Volume by Category</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={sorted.slice(0, 12)} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" className="stroke-border" /><XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} /><YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={100} />
            <Tooltip /><Bar dataKey="tasks_posted" name="Tasks" radius={[0, 4, 4, 0]}>{sorted.slice(0, 12).map((c, i) => <Cell key={c.name} fill={c.color_hex || COLORS[i % COLORS.length]} />)}</Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border bg-card p-4">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2"><TrendingUp className="h-4 w-4 text-green-600" /> Most Profitable</h3>
          {topByGmv.map((c: CategoryData) => (
            <div key={c.name} className="flex justify-between py-2 border-b last:border-0 text-sm">
              <span className="font-medium">{c.name}</span>
              <span className="font-bold">{formatCurrency(c.gmv)}</span>
            </div>
          ))}
        </div>
        <div className="rounded-xl border bg-card p-4">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2"><TrendingDown className="h-4 w-4 text-red-600" /> Worst Completion Rate</h3>
          {worstCompletion.map((c: CategoryData) => (
            <div key={c.name} className="flex justify-between py-2 border-b last:border-0 text-sm">
              <span className="font-medium">{c.name}</span>
              <span className="text-red-600 font-bold">{c.completion_rate}%</span>
            </div>
          ))}
        </div>
      </div>

      {/* Full Table */}
      <div className="rounded-xl border bg-card p-4 overflow-auto">
        <h3 className="text-sm font-semibold mb-3">All Categories</h3>
        <table className="w-full text-sm">
          <thead><tr className="border-b bg-muted/50">
            <th className="text-left p-2">Category</th><th className="text-right p-2">Posted</th><th className="text-right p-2">Completed</th><th className="text-right p-2">Cancelled</th>
            <th className="text-right p-2">GMV</th><th className="text-right p-2">Avg Budget</th><th className="text-right p-2">Avg Hrs</th><th className="text-right p-2">Complete%</th><th className="text-right p-2">Cancel%</th>
          </tr></thead>
          <tbody>{sorted.map((c: CategoryData) => (
            <tr key={c.name} className="border-b last:border-0">
              <td className="p-2 font-medium flex items-center gap-2">{c.color_hex && <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: c.color_hex }} />}{c.name}</td>
              <td className="p-2 text-right">{c.tasks_posted}</td><td className="p-2 text-right">{c.tasks_completed}</td><td className="p-2 text-right text-red-600">{c.tasks_cancelled}</td>
              <td className="p-2 text-right font-medium">{formatCurrency(c.gmv)}</td><td className="p-2 text-right">{formatCurrency(c.avg_budget)}</td><td className="p-2 text-right">{c.avg_completion_hrs}h</td>
              <td className="p-2 text-right">{c.completion_rate}%</td><td className="p-2 text-right">{c.cancellation_rate}%</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
