import { useQuery } from "@tanstack/react-query";
import { supabase, invokeEdgeFunction } from "@/lib/supabase";
import { useAuditedMutation, useQueryClient, toast } from "@/hooks/useAuditedMutation";

export interface KycSubmission {
  doc_id: string;
  user_id: string;
  full_name: string;
  profile_image: string | null;
  full_name_cnic: string;
  cnic_number: string;
  issue_date: string;
  expiry_date: string;
  cnic_front_url: string | null;
  cnic_back_url: string | null;
  face_selfie_url: string | null;
  rejection_reason: string | null;
  v_status: string;
  submitted_at: string;
  cnic_duplicate: boolean;
  total_count: number;
}

export type VerificationStatus = "unverified" | "pending" | "approved" | "rejected";

export function useVerificationQueue(status: string, search: string) {
  return useQuery({
    queryKey: ["verification-queue", status, search],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_verification_queue", {
        p_status: status,
        p_search: search || null,
        p_limit: 100,
        p_offset: 0,
      });
      if (error) throw error;
      return (data as KycSubmission[]) ?? [];
    },
  });
}

export function useApproveKyc() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async (userId: string) => {
      return invokeEdgeFunction("admin-approve-kyc", { userId });
    },
    (userId) => ({ action: "approve_kyc", targetTable: "kyc_documents", targetId: userId }),
    {
      auditHandledByServer: true,
      onSuccess: () => {
        toast.success("KYC approved");
        qc.invalidateQueries({ queryKey: ["verification-queue"] });
        qc.invalidateQueries({ queryKey: ["admin-user-detail"] });
      },
      onError: (err: Error) => toast.error(err.message),
    }
  );
}

export function useRejectKyc() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async ({ userId, reason }: { userId: string; reason: string }) => {
      return invokeEdgeFunction("admin-reject-kyc", { userId, reason });
    },
    (vars) => ({ action: "reject_kyc", targetTable: "kyc_documents", targetId: vars.userId, notes: vars.reason }),
    {
      auditHandledByServer: true,
      onSuccess: () => {
        toast.success("KYC rejected");
        qc.invalidateQueries({ queryKey: ["verification-queue"] });
        qc.invalidateQueries({ queryKey: ["admin-user-detail"] });
      },
      onError: (err: Error) => toast.error(err.message),
    }
  );
}

export function useUpdateVerificationStatus() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async ({ userId, status, reason }: { userId: string; status: VerificationStatus; reason?: string }) => {
      const { error } = await supabase.rpc("admin_update_verification_status", {
        p_user_id: userId,
        p_status: status,
        p_reason: reason?.trim() || null,
      });
      if (error) throw error;
    },
    (vars) => ({
      action: "update_verification_status",
      targetTable: "profiles",
      targetId: vars.userId,
      notes: vars.reason,
    }),
    {
      auditHandledByServer: true,
      onSuccess: () => {
        toast.success("Verification status updated");
        qc.invalidateQueries({ queryKey: ["verification-queue"] });
        qc.invalidateQueries({ queryKey: ["admin-users"] });
        qc.invalidateQueries({ queryKey: ["admin-user-detail"] });
        qc.invalidateQueries({ queryKey: ["dashboard-stats"] });
      },
      onError: (err: Error) => toast.error(err.message),
    },
  );
}
