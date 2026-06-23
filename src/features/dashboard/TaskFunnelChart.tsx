import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import type { DashboardStats } from "./useDashboardData";

interface Props {
  stats: DashboardStats | undefined;
  loading: boolean;
}

const COLORS: Record<string, string> = {
  Open: "#3b82f6",
  Assigned: "#8b5cf6",
  "In Progress": "#f59e0b",
  Completed: "#22c55e",
  Cancelled: "#ef4444",
  Disputed: "#dc2626",
};

export function TaskFunnelChart({ stats, loading }: Props) {
  if (loading) return <Skeleton className="h-[300px] w-full" />;
  if (!stats) return null;

  const data = [
    { name: "Open", value: stats.tasks_open },
    { name: "Assigned", value: stats.tasks_assigned },
    { name: "In Progress", value: stats.tasks_in_progress },
    { name: "Completed", value: stats.tasks_completed },
    { name: "Cancelled", value: stats.tasks_cancelled },
    { name: "Disputed", value: stats.tasks_disputed },
  ];

  return (
    <div className="rounded-xl border bg-card p-4">
      <h3 className="font-semibold mb-4">Task Status Funnel</h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} layout="vertical">
          <XAxis type="number" tick={{ fontSize: 12 }} allowDecimals={false} />
          <YAxis dataKey="name" type="category" tick={{ fontSize: 12 }} width={90} />
          <Tooltip />
          <Bar dataKey="value" radius={[0, 4, 4, 0]} name="Tasks">
            {data.map((entry) => (
              <Cell key={entry.name} fill={COLORS[entry.name]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
