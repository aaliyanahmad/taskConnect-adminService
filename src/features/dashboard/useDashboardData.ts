import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { DateRange } from "@/components/DateRangePicker";

// ── KPI Stats ────────────────────────────────────────────────

export interface DashboardStats {
  total_users: number;
  new_users_today: number;
  new_users_period: number;
  prev_new_users: number;
  verified_taskers: number;
  pending_kyc: number;
  active_tasks: number;
  tasks_period: number;
  prev_tasks: number;
  tasks_open: number;
  tasks_assigned: number;
  tasks_in_progress: number;
  tasks_completed: number;
  tasks_cancelled: number;
  tasks_disputed: number;
  gmv_period: number;
  prev_gmv: number;
  total_escrowed: number;
  pending_withdrawals_count: number;
  pending_withdrawals_amount: number;
  open_tickets: number;
  tickets_high: number;
  tickets_medium: number;
  tickets_low: number;
}

export function useDashboardStats(dateRange: DateRange) {
  return useQuery({
    queryKey: ["dashboard-stats", dateRange.from.toISOString(), dateRange.to.toISOString()],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_dashboard_stats", {
        p_date_from: dateRange.from.toISOString(),
        p_date_to: dateRange.to.toISOString(),
      });
      if (error) throw error;
      return data as DashboardStats;
    },
    staleTime: 60 * 1000,
  });
}

// ── Task Volume Series ───────────────────────────────────────

export interface TaskVolumePoint {
  day: string;
  created: number;
  completed: number;
  cancelled: number;
  gmv: number;
}

export function useTaskVolumeSeries(dateRange: DateRange) {
  return useQuery({
    queryKey: ["task-volume", dateRange.from.toISOString(), dateRange.to.toISOString()],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_task_volume_series", {
        p_date_from: dateRange.from.toISOString(),
        p_date_to: dateRange.to.toISOString(),
      });
      if (error) throw error;
      return (data as TaskVolumePoint[]) ?? [];
    },
    staleTime: 60 * 1000,
  });
}

// ── User Growth Series ───────────────────────────────────────

export interface UserGrowthPoint {
  day: string;
  cumulative_total: number;
  new_clients: number;
  new_taskers: number;
}

export function useUserGrowthSeries(dateRange: DateRange) {
  return useQuery({
    queryKey: ["user-growth", dateRange.from.toISOString(), dateRange.to.toISOString()],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_user_growth_series", {
        p_date_from: dateRange.from.toISOString(),
        p_date_to: dateRange.to.toISOString(),
      });
      if (error) throw error;
      return (data as UserGrowthPoint[]) ?? [];
    },
    staleTime: 60 * 1000,
  });
}

// ── Top Categories ───────────────────────────────────────────

export interface CategoryStat {
  category_name: string;
  task_count: number;
}

export function useTopCategories() {
  return useQuery({
    queryKey: ["top-categories"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_top_categories", { p_limit: 8 });
      if (error) throw error;
      return (data as CategoryStat[]) ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });
}

// ── City Distribution ────────────────────────────────────────

export interface CityStat {
  city_name: string;
  task_count: number;
}

export function useCityDistribution() {
  return useQuery({
    queryKey: ["city-distribution"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_city_distribution", { p_limit: 10 });
      if (error) throw error;
      return (data as CityStat[]) ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });
}

// ── Activity Feed ────────────────────────────────────────────

export interface ActivityEvent {
  event_type: string;
  event_id: string;
  title: string;
  subtitle: string;
  created_at: string;
}

export function useActivityFeed() {
  return useQuery({
    queryKey: ["activity-feed"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_recent_admin_activity", { p_limit: 15 });
      if (error) throw error;
      return (data as ActivityEvent[]) ?? [];
    },
    staleTime: 30 * 1000,
    refetchInterval: 30 * 1000,
  });
}

// ── Helpers ──────────────────────────────────────────────────

export function calcDelta(current: number, previous: number): number | undefined {
  if (previous === 0) return current > 0 ? 100 : undefined;
  return Math.round(((current - previous) / previous) * 100);
}
