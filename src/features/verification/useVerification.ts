import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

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
  return useMutation({
    mutationFn: async (userId: string) => {
      const { data, error } = await supabase.functions.invoke("admin-approve-kyc", {
        body: { user_id: userId },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success("KYC approved");
      qc.invalidateQueries({ queryKey: ["verification-queue"] });
      qc.invalidateQueries({ queryKey: ["admin-user-detail"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useRejectKyc() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, reason }: { userId: string; reason: string }) => {
      const { data, error } = await supabase.functions.invoke("admin-reject-kyc", {
        body: { user_id: userId, reason },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success("KYC rejected");
      qc.invalidateQueries({ queryKey: ["verification-queue"] });
      qc.invalidateQueries({ queryKey: ["admin-user-detail"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
