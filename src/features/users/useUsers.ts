import { useQuery } from "@tanstack/react-query";
import { supabase, invokeEdgeFunction } from "@/lib/supabase";
import { useAuditedMutation, useQueryClient, toast } from "@/hooks/useAuditedMutation";

// ── Types ────────────────────────────────────────────────────

export interface UserRow {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: string;
  profile_image: string | null;
  v_status: string;
  account_status: string;
  avg_rating: number;
  total_reviews: number;
  total_tasks_posted: number;
  total_tasks_done: number;
  city: string | null;
  is_online: boolean;
  created_at: string;
  total_count: number;
}

export interface UserDetail {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: string;
  profile_image: string | null;
  bio: string | null;
  v_status: string;
  account_status: string;
  suspended_reason: string | null;
  suspended_at: string | null;
  avg_rating: number;
  total_reviews: number;
  total_tasks_posted: number;
  total_tasks_done: number;
  address: string | null;
  city: string | null;
  state: string | null;
  is_online: boolean;
  last_seen_at: string | null;
  referral_code: string | null;
  referred_by: string | null;
  created_at: string;
  wallet: { id: string; balance: number; total_earned: number; total_spent: number; total_withdrawn: number; is_frozen: boolean } | null;
  kyc: { id: string; full_name_cnic: string; cnic_number: string; issue_date: string; expiry_date: string; cnic_front_url: string | null; cnic_back_url: string | null; face_selfie_url: string | null; rejection_reason: string | null; submitted_at: string } | null;
  referrer_name: string | null;
  referrals_made: number;
}

export interface UserTaskRow {
  id: string; title: string; status: string; budget_amount: number;
  final_amount: number | null; city: string | null; created_at: string;
  completed_at: string | null; category_name: string | null;
  user_role_in_task: string; total_count: number;
}

export interface UserOfferRow {
  id: string; task_id: string; task_title: string; offer_amount: number;
  status: string; message: string | null; created_at: string;
  responded_at: string | null; total_count: number;
}

export interface UserTransactionRow {
  id: string; type: string; amount: number; balance_before: number;
  balance_after: number; status: string; description: string | null;
  reference_id: string | null; created_at: string; total_count: number;
}

export interface UserReviewRow {
  id: string; task_id: string; task_title: string; reviewer_name: string;
  reviewee_name: string; reviewer_role: string; rating: number;
  comment: string | null; is_flagged: boolean; created_at: string;
  direction: string; total_count: number;
}

export interface UsersFilters {
  search: string;
  role: string;
  v_status: string;
  account_status: string;
  page: number;
  pageSize: number;
}

// ── Hooks ────────────────────────────────────────────────────

export function useUsersList(filters: UsersFilters) {
  return useQuery({
    queryKey: ["admin-users", filters],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_users_list", {
        p_search: filters.search || null,
        p_role: filters.role || null,
        p_v_status: filters.v_status || null,
        p_account_status: filters.account_status || null,
        p_limit: filters.pageSize,
        p_offset: filters.page * filters.pageSize,
      });
      if (error) throw error;
      return (data as UserRow[]) ?? [];
    },
    placeholderData: (prev) => prev,
  });
}

export function useUserDetail(userId: string | undefined) {
  return useQuery({
    queryKey: ["admin-user-detail", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_user_detail", {
        p_user_id: userId!,
      });
      if (error) throw error;
      return data as UserDetail;
    },
    enabled: !!userId,
    // Overview figures are operational data; refresh while the detail page is
    // open and whenever an admin returns to the tab.
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  });
}

export function useUserTasks(userId: string | undefined, page = 0, pageSize = 20) {
  return useQuery({
    queryKey: ["admin-user-tasks", userId, page, pageSize],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_user_tasks", {
        p_user_id: userId!, p_limit: pageSize, p_offset: page * pageSize,
      });
      if (error) throw error;
      return (data as UserTaskRow[]) ?? [];
    },
    enabled: !!userId,
    placeholderData: (previous) => previous,
  });
}

export function useUserOffers(userId: string | undefined, page = 0, pageSize = 20) {
  return useQuery({
    queryKey: ["admin-user-offers", userId, page, pageSize],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_user_offers", {
        p_user_id: userId!, p_limit: pageSize, p_offset: page * pageSize,
      });
      if (error) throw error;
      return (data as UserOfferRow[]) ?? [];
    },
    enabled: !!userId,
    placeholderData: (previous) => previous,
  });
}

export function useUserTransactions(userId: string | undefined, page = 0, pageSize = 20) {
  return useQuery({
    queryKey: ["admin-user-transactions", userId, page, pageSize],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_user_transactions", {
        p_user_id: userId!, p_limit: pageSize, p_offset: page * pageSize,
      });
      if (error) throw error;
      return (data as UserTransactionRow[]) ?? [];
    },
    enabled: !!userId,
    placeholderData: (previous) => previous,
  });
}

export function useUserReviews(userId: string | undefined) {
  return useQuery({
    queryKey: ["admin-user-reviews", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_user_reviews", {
        p_user_id: userId!, p_limit: 100, p_offset: 0,
      });
      if (error) throw error;
      return (data as UserReviewRow[]) ?? [];
    },
    enabled: !!userId,
  });
}

// ── Mutations (Edge Functions) ───────────────────────────────

export function useSuspendUser() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async ({ userId, reason, action }: { userId: string; reason: string; action: "suspend" | "ban" | "reactivate" }) => {
      return invokeEdgeFunction("admin-suspend-user", { userId, action, reason });
    },
    (vars) => ({ action: `${vars.action}_user`, targetTable: "users", targetId: vars.userId, notes: vars.reason }),
    {
      auditHandledByServer: true,
      onSuccess: (_data, vars) => {
        toast.success(`User ${vars.action === "reactivate" ? "reactivated" : vars.action === "ban" ? "banned" : "suspended"} successfully`);
        qc.invalidateQueries({ queryKey: ["admin-user-detail", vars.userId] });
        qc.invalidateQueries({ queryKey: ["admin-users"] });
      },
      onError: (err: Error) => toast.error(err.message),
    }
  );
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async ({ userId }: { userId: string }) => {
      return invokeEdgeFunction("admin-delete-user", { userId });
    },
    (vars) => ({ action: "delete_user", targetTable: "profiles", targetId: vars.userId }),
    {
      auditHandledByServer: true,
      onSuccess: (_data, vars) => {
        toast.success("User deleted successfully");
        qc.removeQueries({ queryKey: ["admin-user-detail", vars.userId] });
        qc.invalidateQueries({ queryKey: ["admin-users"] });
      },
      onError: (err: Error) => toast.error(err.message),
    },
  );
}

export function useToggleReviewFlag() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async ({ reviewId, flagged, reason }: { reviewId: string; flagged: boolean; reason?: string }) => {
      const { error } = await supabase.rpc("admin_toggle_review_flag", {
        p_review_id: reviewId,
        p_flagged: flagged,
        p_reason: reason ?? null,
      });
      if (error) throw error;
    },
    (vars) => ({ action: vars.flagged ? "flag_review" : "unflag_review", targetTable: "reviews", targetId: vars.reviewId }),
    {
      onSuccess: () => {
        toast.success("Review flag updated");
        qc.invalidateQueries({ queryKey: ["admin-user-reviews"] });
      },
      onError: (err: Error) => toast.error(err.message),
    }
  );
}
