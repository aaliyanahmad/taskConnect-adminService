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

export function GmvTrendChart({ data, loading }: Props) {
  if (loading) return <Skeleton className="h-[300px] w-full" />;
  if (!data || data.length === 0) return <p className="text-sm text-muted-foreground py-8 text-center">No revenue data yet.</p>;

  const formatted = data.map((d) => ({
    label: format(parseISO(d.day), "MMM d"),
    gmv: Number(d.gmv),
  }));

  return (
    <div className="rounded-xl border bg-card p-4">
      <h3 className="font-semibold mb-4">GMV Trend</h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={formatted}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
          <XAxis dataKey="label" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip formatter={(value: number) => [`PKR ${value.toLocaleString()}`, "GMV"]} />
          <Bar dataKey="gmv" fill="#f97316" radius={[4, 4, 0, 0]} name="GMV" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
