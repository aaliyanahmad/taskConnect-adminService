import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export interface AppLogRow {
  event_type: string;
  event_id: string;
  title: string;
  subtitle: string;
  created_at: string;
  total_count: number;
}

export interface AppLogFilters {
  search: string;
  eventType: string;
  page: number;
  pageSize: number;
}

export function useAppLogs(filters: AppLogFilters) {
  return useQuery({
    queryKey: ["admin-app-logs", filters],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_app_activity", {
        p_search: filters.search || null,
        p_event_type: filters.eventType || null,
        p_limit: filters.pageSize,
        p_offset: filters.page * filters.pageSize,
      });
      if (error) throw error;
      return (data as AppLogRow[]) ?? [];
    },
    placeholderData: (previous) => previous,
    refetchInterval: 30_000,
  });
}

