import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import type { DateRange } from "@/components/DateRangePicker";
import { useSupportAnalytics } from "../useReports";

const COLORS = ["#ef4444", "#f59e0b", "#3b82f6", "#22c55e"];

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return <div className="rounded-lg border bg-card p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="text-xl font-bold mt-1">{value}</p>{sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}</div>;
}

export function SupportReports({ dateRange }: { dateRange: DateRange }) {
  const { data, isLoading } = useSupportAnalytics(dateRange);
  if (isLoading) return <LoadingSkeleton variant="cards" />;
  if (!data) return null;
  const o = data.overview;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label="Total Tickets" value={o.total_tickets} />
        <Stat label="Open" value={o.open} />
        <Stat label="Resolved" value={o.resolved} />
        <Stat label="Avg Resolution" value={`${o.avg_resolution_hrs}h`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {data.by_priority.length > 0 && (
          <div className="rounded-xl border bg-card p-4">
            <h3 className="text-sm font-semibold mb-3">Tickets by Priority</h3>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart><Pie data={data.by_priority} dataKey="cnt" nameKey="priority" cx="50%" cy="50%" outerRadius={80} label={({ priority, percent }) => `${priority} ${(percent * 100).toFixed(0)}%`}>
                {data.by_priority.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie><Legend /><Tooltip /></PieChart>
            </ResponsiveContainer>
          </div>
        )}
        <div className="rounded-xl border bg-card p-4">
          <h3 className="text-sm font-semibold mb-3">AI Chat Support</h3>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="AI Messages" value={data.ai_chats.total_messages.toLocaleString()} />
            <Stat label="Unique Users" value={data.ai_chats.unique_users.toLocaleString()} />
          </div>
        </div>
      </div>
    </div>
  );
}
