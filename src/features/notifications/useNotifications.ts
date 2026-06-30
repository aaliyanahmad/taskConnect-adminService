import { useQuery } from "@tanstack/react-query";
import { supabase, invokeEdgeFunction } from "@/lib/supabase";
import { useAuditedMutation, useQueryClient, toast } from "@/hooks/useAuditedMutation";

export interface NotificationRow {
  id: string; user_id: string; user_name: string;
  type: string; title: string; body: string | null;
  deep_link: string | null; is_read: boolean;
  sent_at: string; created_at: string; total_count: number;
}

export interface NotificationStats {
  total: number; unread: number; system: number; today: number;
}

export interface NotifFilters {
  search: string; type: string; is_read: string;
  page: number; pageSize: number;
}

export interface UserSearchResult {
  id: string; full_name: string; role: string; profile_image: string | null;
}

export function useNotificationsLog(f: NotifFilters) {
  return useQuery({
    queryKey: ["admin-notifications", f],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_notifications_log", {
        p_search: f.search || null,
        p_type: f.type || null,
        p_is_read: f.is_read === "" ? null : f.is_read === "true",
        p_limit: f.pageSize, p_offset: f.page * f.pageSize,
      });
      if (error) throw error;
      return (data as NotificationRow[]) ?? [];
    },
    placeholderData: (prev) => prev,
  });
}

export function useNotificationStats() {
  return useQuery({
    queryKey: ["admin-notif-stats"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_notification_stats");
      if (error) throw error;
      return data as NotificationStats;
    },
    staleTime: 60_000,
  });
}

export function useUserSearch(search: string) {
  return useQuery({
    queryKey: ["admin-user-search", search],
    queryFn: async () => {
      if (!search || search.length < 2) return [];
      const { data, error } = await supabase.rpc("get_admin_user_search", {
        p_search: search, p_limit: 10,
      });
      if (error) throw error;
      return (data as UserSearchResult[]) ?? [];
    },
    enabled: search.length >= 2,
  });
}

export function useSendNotification() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async (payload: {
      target: "single" | "segment" | "broadcast";
      userId?: string;
      segment?: { role?: string; vStatus?: string };
      title: string;
      body?: string;
      deepLink?: string;
    }) => {
      return invokeEdgeFunction<{ success: boolean; recipientCount: number }>("admin-send-notification", payload as unknown as Record<string, unknown>);
    },
    (payload) => ({ action: `send_notification_${payload.target}`, targetTable: "notifications", targetId: payload.userId, notes: payload.title }),
    {
      auditHandledByServer: true,
      onSuccess: (data) => {
        toast.success(`Notification sent to ${data.recipientCount} recipient(s)`);
        qc.invalidateQueries({ queryKey: ["admin-notifications"] });
        qc.invalidateQueries({ queryKey: ["admin-notif-stats"] });
      },
      onError: (err: Error) => toast.error(err.message),
    }
  );
}
