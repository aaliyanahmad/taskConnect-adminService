import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export interface AuditLogRow {
  id: string; admin_id: string; admin_name: string; admin_email: string;
  action: string; target_table: string; target_id: string | null;
  before_data: Record<string, unknown> | null; after_data: Record<string, unknown> | null;
  notes: string | null; ip_address: string | null;
  created_at: string; total_count: number;
}

export interface AuditFilters {
  search: string; admin_id: string; action: string; target_table: string;
  page: number; pageSize: number;
}

export function useAuditLog(f: AuditFilters) {
  return useQuery({
    queryKey: ["admin-audit-log", f],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_audit_log", {
        p_search: f.search || null, p_admin_id: f.admin_id || null,
        p_action: f.action || null, p_target_table: f.target_table || null,
        p_limit: f.pageSize, p_offset: f.page * f.pageSize,
      });
      if (error) throw error;
      return (data as AuditLogRow[]) ?? [];
    },
    placeholderData: (prev) => prev,
  });
}

export function useAuditActions() {
  return useQuery({
    queryKey: ["admin-audit-actions"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_audit_actions");
      if (error) throw error;
      return (data as { action: string }[])?.map((d) => d.action) ?? [];
    },
    staleTime: 5 * 60_000,
  });
}

export function useAuditTables() {
  return useQuery({
    queryKey: ["admin-audit-tables"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_audit_tables");
      if (error) throw error;
      return (data as { target_table: string }[])?.map((d) => d.target_table) ?? [];
    },
    staleTime: 5 * 60_000,
  });
}
