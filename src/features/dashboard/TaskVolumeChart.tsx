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

const tickStyle = { fontSize: 12, fill: "hsl(var(--muted-foreground))" };

export function TaskVolumeChart({ data, loading }: Props) {
  if (loading) return <Skeleton className="h-[250px] sm:h-[300px] w-full rounded-xl" />;
  if (!data || data.length === 0) return <p className="text-sm text-muted-foreground py-8 text-center">No task data yet.</p>;

  const formatted = data.map((d) => ({
    ...d,
    label: format(parseISO(d.day), "MMM d"),
  }));

  return (
    <div className="rounded-xl border bg-card p-4">
      <h3 className="font-semibold mb-4">Task Volume</h3>
      <ResponsiveContainer width="100%" height={280}>
        <AreaChart data={formatted}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="label" tick={tickStyle} />
          <YAxis tick={tickStyle} allowDecimals={false} />
          <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, color: "hsl(var(--card-foreground))" }} />
          <Legend />
          <Area type="monotone" dataKey="created" stackId="1" stroke="#3b82f6" fill="#3b82f680" name="Created" />
          <Area type="monotone" dataKey="completed" stackId="1" stroke="#00d68f" fill="#00d68f80" name="Completed" />
          <Area type="monotone" dataKey="cancelled" stackId="1" stroke="#ef4444" fill="#ef444480" name="Cancelled" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
