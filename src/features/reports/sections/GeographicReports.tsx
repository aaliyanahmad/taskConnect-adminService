import { Download } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Button } from "@/components/ui/button";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { formatCurrency } from "@/lib/utils";
import type { DateRange } from "@/components/DateRangePicker";
import { useGeographicAnalytics, exportCsv } from "../useReports";

export function GeographicReports({ dateRange }: { dateRange: DateRange }) {
  const { data, isLoading } = useGeographicAnalytics(dateRange);
  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      {/* Tasks by City Chart */}
      {data.by_city.length > 0 && (
        <div className="rounded-xl border bg-card p-4">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-sm font-semibold">Tasks by City</h3>
            <Button variant="ghost" size="sm" onClick={() => exportCsv("geo-tasks", ["City","Tasks","Completed","GMV","Users","Complete%"],
              data.by_city.map((c) => [c.city, c.tasks, c.completed, c.gmv, c.users, c.completion_rate]))} className="gap-1"><Download className="h-3 w-3" /></Button>
          </div>
          <ResponsiveContainer width="100%" height={Math.max(250, data.by_city.length * 35)}>
            <BarChart data={data.by_city.slice(0, 15)} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" /><XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} /><YAxis dataKey="city" type="category" tick={{ fontSize: 11 }} width={100} />
              <Tooltip /><Bar dataKey="tasks" fill="#3b82f6" radius={[0, 4, 4, 0]} name="Tasks" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Tables side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border bg-card p-4">
          <h3 className="text-sm font-semibold mb-3">City Performance</h3>
          <div className="overflow-auto max-h-[350px]">
            <table className="w-full text-sm"><thead><tr className="border-b bg-muted/50"><th className="text-left p-2">City</th><th className="text-right p-2">Tasks</th><th className="text-right p-2">Done</th><th className="text-right p-2">GMV</th><th className="text-right p-2">Rate</th></tr></thead>
            <tbody>{data.by_city.map((c) => (
              <tr key={c.city} className="border-b last:border-0"><td className="p-2 font-medium">{c.city}</td><td className="p-2 text-right">{c.tasks}</td><td className="p-2 text-right">{c.completed}</td><td className="p-2 text-right">{formatCurrency(c.gmv)}</td><td className="p-2 text-right">{c.completion_rate}%</td></tr>
            ))}</tbody></table>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <h3 className="text-sm font-semibold mb-3">User Distribution</h3>
          <div className="overflow-auto max-h-[350px]">
            <table className="w-full text-sm"><thead><tr className="border-b bg-muted/50"><th className="text-left p-2">City</th><th className="text-right p-2">Users</th><th className="text-right p-2">Clients</th><th className="text-right p-2">Taskers</th></tr></thead>
            <tbody>{data.user_distribution.map((c) => (
              <tr key={c.city} className="border-b last:border-0"><td className="p-2 font-medium">{c.city}</td><td className="p-2 text-right">{c.users}</td><td className="p-2 text-right">{c.clients}</td><td className="p-2 text-right">{c.taskers}</td></tr>
            ))}</tbody></table>
          </div>
        </div>
      </div>
    </div>
  );
}
