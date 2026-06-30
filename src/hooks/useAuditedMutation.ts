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
  options?: Omit<UseMutationOptions<TData, TError, TVariables>, "mutationFn"> & {
    /**
     * Admin mutations are server-audited by default. Set this to false only
     * for a mutation whose RPC/Edge Function does not write an audit row.
     */
    auditHandledByServer?: boolean;
  }
) {
  const { admin } = useAuth();
  const { auditHandledByServer = true, ...mutationOptions } = options ?? {};

  return useMutation<TData, TError, TVariables>({
    ...mutationOptions,
    mutationFn: async (variables) => {
      const result = await mutationFn(variables);

      const meta = typeof auditMeta === "function" ? auditMeta(variables) : auditMeta;

      if (admin && !auditHandledByServer) {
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
