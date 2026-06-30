import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuditedMutation, useQueryClient, toast } from "@/hooks/useAuditedMutation";

// ── App Config ───────────────────────────────────────────────

export interface AppConfig {
  id: number; latest_version: string; force_update: boolean;
  update_url: string; min_supported_version: string | null;
  maintenance_mode: boolean; created_at: string;
}

export function useAppConfig() {
  return useQuery({
    queryKey: ["admin-app-config"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_app_config");
      if (error) throw error;
      return data as AppConfig | null;
    },
  });
}

export function useUpdateAppConfig() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async (cfg: Partial<AppConfig>) => {
      const { error } = await supabase.rpc("admin_update_app_config", {
        p_latest_version: cfg.latest_version ?? null,
        p_force_update: cfg.force_update ?? null,
        p_update_url: cfg.update_url ?? null,
        p_min_supported_version: cfg.min_supported_version ?? null,
        p_maintenance_mode: cfg.maintenance_mode ?? null,
      });
      if (error) throw error;
    },
    { action: "update_app_config", targetTable: "app_config" },
    {
      onSuccess: () => { toast.success("Config updated"); qc.invalidateQueries({ queryKey: ["admin-app-config"] }); },
      onError: (err: Error) => toast.error(err.message),
    }
  );
}

// ── FAQs ─────────────────────────────────────────────────────

export interface FaqRow {
  id: string; question: string; answer: string; category: string | null;
  sort_order: number; is_active: boolean; created_at: string;
}

export function useFaqs() {
  return useQuery({
    queryKey: ["admin-faqs"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_faqs");
      if (error) throw error;
      return (data as FaqRow[]) ?? [];
    },
  });
}

export function useUpsertFaq() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async (f: { id?: string; question: string; answer: string; category: string; sort_order: number; is_active: boolean }) => {
      const { data, error } = await supabase.rpc("admin_upsert_faq", {
        p_id: f.id ?? null, p_question: f.question, p_answer: f.answer,
        p_category: f.category || null, p_sort_order: f.sort_order, p_is_active: f.is_active,
      });
      if (error) throw error;
      return data;
    },
    (f) => ({ action: f.id ? "update_faq" : "create_faq", targetTable: "faqs", targetId: f.id }),
    {
      onSuccess: () => { toast.success("FAQ saved"); qc.invalidateQueries({ queryKey: ["admin-faqs"] }); },
      onError: (err: Error) => toast.error(err.message),
    }
  );
}

export function useDeleteFaq() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async (id: string) => {
      const { error } = await supabase.rpc("admin_delete_faq", { p_id: id });
      if (error) throw error;
    },
    (id) => ({ action: "delete_faq", targetTable: "faqs", targetId: id }),
    {
      onSuccess: () => { toast.success("FAQ deleted"); qc.invalidateQueries({ queryKey: ["admin-faqs"] }); },
      onError: (err: Error) => toast.error(err.message),
    }
  );
}

// ── Admin Team ───────────────────────────────────────────────

export interface AdminUserRow {
  id: string; auth_user_id: string; full_name: string; email: string;
  role: string; is_active: boolean; last_login_at: string | null; created_at: string;
}

export function useAdminTeam() {
  return useQuery({
    queryKey: ["admin-team"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_team");
      if (error) throw error;
      return (data as AdminUserRow[]) ?? [];
    },
  });
}

export function useUpsertAdminUser() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async (u: { id?: string; full_name: string; email: string; role: string; is_active: boolean }) => {
      const { data, error } = await supabase.rpc("admin_upsert_admin_user", {
        p_id: u.id ?? null, p_full_name: u.full_name, p_email: u.email,
        p_role: u.role, p_is_active: u.is_active,
      });
      if (error) throw error;
      return data;
    },
    (u) => ({ action: u.id ? "update_admin_user" : "create_admin_user", targetTable: "admin_users", targetId: u.id }),
    {
      onSuccess: () => { toast.success("Admin user saved"); qc.invalidateQueries({ queryKey: ["admin-team"] }); },
      onError: (err: Error) => toast.error(err.message),
    }
  );
}
