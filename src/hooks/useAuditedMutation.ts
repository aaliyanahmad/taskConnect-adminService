import { useMutation, useQueryClient, type UseMutationOptions } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/features/auth/AuthContext";
import { toast } from "sonner";

interface AuditMeta {
  action: string;
  targetTable: string;
  targetId?: string | null;
  beforeData?: unknown;
  notes?: string;
}

export function useAuditedMutation<TData, TError, TVariables>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  auditMeta: AuditMeta | ((variables: TVariables) => AuditMeta),
  options?: Omit<UseMutationOptions<TData, TError, TVariables>, "mutationFn">
) {
  const { admin } = useAuth();

  return useMutation<TData, TError, TVariables>({
    ...options,
    mutationFn: async (variables) => {
      const result = await mutationFn(variables);

      const meta = typeof auditMeta === "function" ? auditMeta(variables) : auditMeta;

      if (admin) {
        try {
          await supabase.from("admin_audit_log").insert({
            admin_id: admin.id,
            action: meta.action,
            target_table: meta.targetTable,
            target_id: meta.targetId ?? null,
            before_data: meta.beforeData ?? null,
            after_data: result ?? null,
            notes: meta.notes ?? null,
          });
        } catch {
          console.error("Audit log write failed");
        }
      }

      return result;
    },
  });
}

export { type AuditMeta };
export { useQueryClient, toast };
