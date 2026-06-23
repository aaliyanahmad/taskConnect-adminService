import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import type { CategoryStat } from "./useDashboardData";

interface Props {
  data: CategoryStat[] | undefined;
  loading: boolean;
}

const tickStyle = { fontSize: 12, fill: "hsl(var(--muted-foreground))" };
const tooltipStyle = { backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, color: "hsl(var(--card-foreground))" };

export function TopCategoriesChart({ data, loading }: Props) {
  if (loading) return <Skeleton className="h-[250px] sm:h-[300px] w-full rounded-xl" />;
  if (!data || data.length === 0) return <p className="text-sm text-muted-foreground py-8 text-center">No categories yet.</p>;

  const formatted = data.map((d) => ({
    name: d.category_name,
    tasks: Number(d.task_count),
  }));

  return (
    <div className="rounded-xl border bg-card p-4">
      <h3 className="font-semibold mb-4">Top Categories</h3>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={formatted} layout="vertical">
          <XAxis type="number" tick={tickStyle} allowDecimals={false} />
          <YAxis dataKey="name" type="category" tick={tickStyle} width={100} />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="tasks" fill="#6366f1" radius={[0, 4, 4, 0]} name="Tasks" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
