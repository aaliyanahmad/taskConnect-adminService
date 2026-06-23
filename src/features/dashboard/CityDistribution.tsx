import { Skeleton } from "@/components/ui/skeleton";
import type { CityStat } from "./useDashboardData";

interface Props {
  data: CityStat[] | undefined;
  loading: boolean;
}

export function CityDistribution({ data, loading }: Props) {
  if (loading) return <Skeleton className="h-[300px] w-full" />;
  if (!data || data.length === 0) return <p className="text-sm text-muted-foreground py-8 text-center">No location data yet.</p>;

  const maxCount = Math.max(...data.map((d) => Number(d.task_count)));

  return (
    <div className="rounded-xl border bg-card p-4">
      <h3 className="font-semibold mb-4">Tasks by City</h3>
      <div className="space-y-3">
        {data.map((city) => {
          const count = Number(city.task_count);
          const pct = maxCount > 0 ? (count / maxCount) * 100 : 0;
          return (
            <div key={city.city_name} className="flex items-center gap-3">
              <span className="text-sm w-28 truncate shrink-0">{city.city_name}</span>
              <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary/70 rounded-full transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="text-sm font-medium w-10 text-right">{count}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
