import { format, parseISO } from "date-fns";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import type { UserGrowthPoint } from "./useDashboardData";

interface Props {
  data: UserGrowthPoint[] | undefined;
  loading: boolean;
}

const tickStyle = { fontSize: 12, fill: "hsl(var(--muted-foreground))" };
const tooltipStyle = { backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, color: "hsl(var(--card-foreground))" };

export function UserGrowthChart({ data, loading }: Props) {
  if (loading) return <Skeleton className="h-[250px] sm:h-[300px] w-full rounded-xl" />;
  if (!data || data.length === 0) return <p className="text-sm text-muted-foreground py-8 text-center">No user data yet.</p>;

  const formatted = data.map((d) => ({
    ...d,
    label: format(parseISO(d.day), "MMM d"),
  }));

  return (
    <div className="rounded-xl border bg-card p-4">
      <h3 className="font-semibold mb-4">User Growth</h3>
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={formatted}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="label" tick={tickStyle} />
          <YAxis tick={tickStyle} allowDecimals={false} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend />
          <Line type="monotone" dataKey="cumulative_total" stroke="#3b82f6" strokeWidth={2} dot={false} name="Total Users" />
          <Line type="monotone" dataKey="new_clients" stroke="#ff6b35" strokeWidth={2} dot={false} name="New Clients" />
          <Line type="monotone" dataKey="new_taskers" stroke="#00d68f" strokeWidth={2} dot={false} name="New Taskers" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
