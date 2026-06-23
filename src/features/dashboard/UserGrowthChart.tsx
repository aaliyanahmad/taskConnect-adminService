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

export function UserGrowthChart({ data, loading }: Props) {
  if (loading) return <Skeleton className="h-[300px] w-full" />;
  if (!data || data.length === 0) return <p className="text-sm text-muted-foreground py-8 text-center">No user data yet.</p>;

  const formatted = data.map((d) => ({
    ...d,
    label: format(parseISO(d.day), "MMM d"),
  }));

  return (
    <div className="rounded-xl border bg-card p-4">
      <h3 className="font-semibold mb-4">User Growth</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={formatted}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
          <XAxis dataKey="label" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey="cumulative_total" stroke="#3b82f6" strokeWidth={2} dot={false} name="Total Users" />
          <Line type="monotone" dataKey="new_clients" stroke="#f97316" strokeWidth={2} dot={false} name="New Clients" />
          <Line type="monotone" dataKey="new_taskers" stroke="#22c55e" strokeWidth={2} dot={false} name="New Taskers" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
