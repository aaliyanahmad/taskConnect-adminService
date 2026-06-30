import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuditedMutation, useQueryClient, toast } from "@/hooks/useAuditedMutation";

// ── Types ────────────────────────────────────────────────────

export interface TaskRow {
  id: string; title: string; description: string | null;
  status: string; urgency: string;
  budget_amount: number; final_amount: number | null; escrow_amount: number;
  payment_status: string; city: string | null;
  visibility: string; is_active: boolean;
  offer_count: number; view_count: number; created_at: string;
  client_id: string; client_name: string | null;
  assigned_tasker_id: string | null; tasker_name: string | null;
  category_id: string | null; category_name: string | null; category_icon: string | null;
  total_count: number;
}

export interface TaskFilters {
  search: string; status: string; urgency: string;
  category_id: string; payment_status: string;
  city: string; is_active: string; visibility: string;
  page: number; pageSize: number;
}

export interface TaskDetail {
  id: string; title: string; description: string | null;
  status: string; urgency: string;
  budget_amount: number; final_amount: number | null;
  escrow_amount: number; currency: string;
  payment_status: string;
  address: string | null; city: string | null;
  latitude: number | null; longitude: number | null;
  is_flexible_schedule: boolean; scheduled_at: string | null;
  estimated_duration: string | null;
  requires_tools: boolean; tools_needed: string | null;
  other_category: string | null;
  is_active: boolean; visibility: string;
  view_count: number; offer_count: number;
  expires_at: string | null; started_at: string | null;
  completed_at: string | null; cancelled_at: string | null;
  cancellation_reason: string | null;
  created_at: string; updated_at: string;
  category_name: string | null; category_icon: string | null;
  client: { id: string; full_name: string; profile_image: string | null; avg_rating: number; role: string };
  tasker: { id: string; full_name: string; profile_image: string | null; avg_rating: number; role: string } | null;
  media: { id: string; url: string; media_type: string; sort_order: number }[];
  offers: TaskOffer[];
  reports: TaskReport[];
  conversation_id: string | null;
}

export interface TaskOffer {
  id: string; tasker_id: string; tasker_name: string;
  tasker_image: string | null; tasker_rating: number;
  offer_amount: number; message: string | null;
  status: string; created_at: string; responded_at: string | null;
}

export interface TaskReport {
  id: string; reporter_name: string; reason: string;
  details: string | null; status: string; created_at: string;
}

export interface MapTask {
  id: string; title: string; status: string;
  category_name: string | null; category_color: string | null;
  latitude: number; longitude: number;
  budget_amount: number; city: string | null;
}

export interface CategoryRow {
  id: string; name: string; icon_name: string | null;
  color_hex: string | null; is_active: boolean;
  sort_order: number; created_at: string;
  task_count: number; active_task_count: number;
}

// ── Hooks ────────────────────────────────────────────────────

export function useTasksList(filters: TaskFilters) {
  return useQuery({
    queryKey: ["admin-tasks", filters],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_tasks_list", {
        p_search: filters.search || null,
        p_status: filters.status || null,
        p_urgency: filters.urgency || null,
        p_category_id: filters.category_id || null,
        p_payment_status: filters.payment_status || null,
        p_city: filters.city || null,
        p_is_active: filters.is_active === "" ? null : filters.is_active === "true",
        p_visibility: filters.visibility || null,
        p_limit: filters.pageSize,
        p_offset: filters.page * filters.pageSize,
      });
      if (error) throw error;
      return (data as TaskRow[]) ?? [];
    },
    placeholderData: (prev) => prev,
  });
}

export function useTaskDetail(taskId: string | undefined) {
  return useQuery({
    queryKey: ["admin-task-detail", taskId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_task_detail", { p_task_id: taskId! });
      if (error) throw error;
      return data as TaskDetail;
    },
    enabled: !!taskId,
  });
}

export function useMapTasks() {
  return useQuery({
    queryKey: ["admin-map-tasks"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_map_tasks");
      if (error) throw error;
      return (data as MapTask[]) ?? [];
    },
    staleTime: 60_000,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ["admin-categories"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_categories");
      if (error) throw error;
      return (data as CategoryRow[]) ?? [];
    },
  });
}

export function useUpsertCategory() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async (cat: { id?: string; name: string; icon_name?: string; color_hex?: string; is_active: boolean; sort_order: number }) => {
      const { data, error } = await supabase.rpc("admin_upsert_category", {
        p_id: cat.id ?? null,
        p_name: cat.name,
        p_icon_name: cat.icon_name ?? null,
        p_color_hex: cat.color_hex ?? null,
        p_is_active: cat.is_active,
        p_sort_order: cat.sort_order,
      });
      if (error) throw error;
      return data;
    },
    (cat) => ({ action: cat.id ? "update_category" : "create_category", targetTable: "categories", targetId: cat.id }),
    {
      onSuccess: () => { toast.success("Category saved"); qc.invalidateQueries({ queryKey: ["admin-categories"] }); },
      onError: (err: Error) => toast.error(err.message),
    }
  );
}

export function useForceCancelTask() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async ({ taskId, reason }: { taskId: string; reason: string }) => {
      const { error } = await supabase.rpc("admin_force_cancel_task", { p_task_id: taskId, p_reason: reason });
      if (error) throw error;
    },
    (vars) => ({ action: "force_cancel_task", targetTable: "tasks", targetId: vars.taskId, notes: vars.reason }),
    {
      onSuccess: (_d, vars) => {
        toast.success("Task cancelled");
        qc.invalidateQueries({ queryKey: ["admin-task-detail", vars.taskId] });
        qc.invalidateQueries({ queryKey: ["admin-tasks"] });
      },
      onError: (err: Error) => toast.error(err.message),
    }
  );
}
