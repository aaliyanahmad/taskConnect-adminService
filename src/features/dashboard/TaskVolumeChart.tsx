import { format, parseISO } from "date-fns";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import type { TaskVolumePoint } from "./useDashboardData";

interface Props {
  data: TaskVolumePoint[] | undefined;
  loading: boolean;
}

export function TaskVolumeChart({ data, loading }: Props) {
  if (loading) return <Skeleton className="h-[300px] w-full" />;
  if (!data || data.length === 0) return <p className="text-sm text-muted-foreground py-8 text-center">No task data yet.</p>;

  const formatted = data.map((d) => ({
    ...d,
    label: format(parseISO(d.day), "MMM d"),
  }));

  return (
    <div className="rounded-xl border bg-card p-4">
      <h3 className="font-semibold mb-4">Task Volume</h3>
      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={formatted}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
          <XAxis dataKey="label" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
          <Tooltip />
          <Legend />
          <Area type="monotone" dataKey="created" stackId="1" stroke="#3b82f6" fill="#3b82f680" name="Created" />
          <Area type="monotone" dataKey="completed" stackId="1" stroke="#22c55e" fill="#22c55e80" name="Completed" />
          <Area type="monotone" dataKey="cancelled" stackId="1" stroke="#ef4444" fill="#ef444480" name="Cancelled" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
