import { format, parseISO } from "date-fns";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import type { TaskVolumePoint } from "./useDashboardData";

interface Props {
  data: TaskVolumePoint[] | undefined;
  loading: boolean;
}

const tickStyle = { fontSize: 12, fill: "hsl(var(--muted-foreground))" };
const tooltipStyle = { backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, color: "hsl(var(--card-foreground))" };

export function GmvTrendChart({ data, loading }: Props) {
  if (loading) return <Skeleton className="h-[250px] sm:h-[300px] w-full rounded-xl" />;
  if (!data || data.length === 0) return <p className="text-sm text-muted-foreground py-8 text-center">No revenue data yet.</p>;

  const formatted = data.map((d) => ({
    label: format(parseISO(d.day), "MMM d"),
    gmv: Number(d.gmv),
  }));

  return (
    <div className="rounded-xl border bg-card p-4">
      <h3 className="font-semibold mb-4">GMV Trend</h3>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={formatted}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="label" tick={tickStyle} />
          <YAxis tick={tickStyle} />
          <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => [`PKR ${value.toLocaleString()}`, "GMV"]} />
          <Bar dataKey="gmv" fill="#ff6b35" radius={[4, 4, 0, 0]} name="GMV" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
