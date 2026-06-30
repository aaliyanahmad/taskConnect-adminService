import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuditedMutation, useQueryClient, toast } from "@/hooks/useAuditedMutation";

export interface BlockedUserRow {
  id: string;
  blocker_id: string;
  blocker_name: string;
  blocked_id: string;
  blocked_name: string;
  reason: string | null;
  created_at: string;
  total_count: number;
}

export interface TaskReportRow {
  id: string;
  task_id: string;
  task_title: string;
  reporter_id: string;
  reporter_name: string;
  reason: string;
  details: string | null;
  status: string;
  reviewed_by: string | null;
  reviewer_name: string | null;
  reviewed_at: string | null;
  created_at: string;
  total_count: number;
}

export function useBlockedUsers(search: string, page: number, pageSize: number) {
  return useQuery({
    queryKey: ["blocked-users", search, page, pageSize],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_blocked_users_list", {
        p_search: search || null,
        p_limit: pageSize,
        p_offset: page * pageSize,
      });
      if (error) throw error;
      return (data as BlockedUserRow[]) ?? [];
    },
    placeholderData: (previous) => previous,
  });
}

export function useTaskReports(status: string, search: string, page: number, pageSize: number) {
  return useQuery({
    queryKey: ["task-reports", status, search, page, pageSize],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_task_reports_list", {
        p_status: status || null,
        p_search: search || null,
        p_limit: pageSize,
        p_offset: page * pageSize,
      });
      if (error) throw error;
      return (data as TaskReportRow[]) ?? [];
    },
    placeholderData: (previous) => previous,
  });
}

export function useUpdateTaskReport() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async ({ reportId, status }: { reportId: string; status: string }) => {
      const { error } = await supabase.rpc("admin_update_task_report", {
        p_report_id: reportId,
        p_status: status,
      });
      if (error) throw error;
    },
    (vars) => ({ action: `update_task_report_${vars.status}`, targetTable: "task_reports", targetId: vars.reportId }),
    {
      onSuccess: () => {
        toast.success("Report status updated");
        qc.invalidateQueries({ queryKey: ["task-reports"] });
      },
      onError: (err: Error) => toast.error(err.message),
    }
  );
}
