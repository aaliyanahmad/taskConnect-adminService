import { useState } from "react";
import { subDays } from "date-fns";
import { PageHeader } from "@/components/PageHeader";
import { DateRangePicker, type DateRange } from "@/components/DateRangePicker";
import {
  useDashboardStats,
  useTaskVolumeSeries,
  useUserGrowthSeries,
  useTopCategories,
  useCityDistribution,
  useActivityFeed,
} from "./useDashboardData";
import { KpiCards } from "./KpiCards";
import { TaskVolumeChart } from "./TaskVolumeChart";
import { UserGrowthChart } from "./UserGrowthChart";
import { GmvTrendChart } from "./GmvTrendChart";
import { TaskFunnelChart } from "./TaskFunnelChart";
import { TopCategoriesChart } from "./TopCategoriesChart";
import { CityDistribution } from "./CityDistribution";
import { ActivityFeed } from "./ActivityFeed";
import { QuickActions } from "./QuickActions";

const DEFAULT_RANGE: DateRange = {
  from: subDays(new Date(), 30),
  to: new Date(),
  label: "Last 30 days",
};

export function DashboardPage() {
  const [dateRange, setDateRange] = useState<DateRange>(DEFAULT_RANGE);

  const stats = useDashboardStats(dateRange);
  const taskVolume = useTaskVolumeSeries(dateRange);
  const userGrowth = useUserGrowthSeries(dateRange);
  const topCategories = useTopCategories();
  const cityDist = useCityDistribution();
  const activity = useActivityFeed();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Platform overview at a glance."
        action={<DateRangePicker value={dateRange} onChange={setDateRange} />}
      />

      {/* KPI Cards */}
      <KpiCards stats={stats.data} loading={stats.isLoading} />

      {/* Row 1: Task Volume + User Growth */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <TaskVolumeChart data={taskVolume.data} loading={taskVolume.isLoading} />
        <UserGrowthChart data={userGrowth.data} loading={userGrowth.isLoading} />
      </div>

      {/* Row 2: GMV Trend + Task Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <GmvTrendChart data={taskVolume.data} loading={taskVolume.isLoading} />
        <TaskFunnelChart stats={stats.data} loading={stats.isLoading} />
      </div>

      {/* Row 3: Categories + City Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <TopCategoriesChart data={topCategories.data} loading={topCategories.isLoading} />
        <CityDistribution data={cityDist.data} loading={cityDist.isLoading} />
      </div>

      {/* Row 4: Activity Feed + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <ActivityFeed data={activity.data} loading={activity.isLoading} />
        </div>
        <QuickActions stats={stats.data} />
      </div>
    </div>
  );
}
