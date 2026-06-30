import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuditedMutation, useQueryClient, toast } from "@/hooks/useAuditedMutation";

export interface ReviewRow {
  id: string; task_id: string; task_title: string;
  reviewer_id: string; reviewer_name: string; reviewer_image: string | null;
  reviewee_id: string; reviewee_name: string; reviewee_image: string | null;
  reviewer_role: string; rating: number; comment: string | null;
  is_public: boolean; is_flagged: boolean;
  flagged_reason: string | null; created_at: string; total_count: number;
}

export interface ReviewsFilters {
  search: string; is_flagged: string; reviewer_role: string;
  min_rating: string; max_rating: string;
  page: number; pageSize: number;
}

export interface LowRatedUser {
  user_id: string; full_name: string; profile_image: string | null;
  role: string; avg_rating: number; total_reviews: number; account_status: string;
}

export function useReviewsList(f: ReviewsFilters) {
  return useQuery({
    queryKey: ["admin-reviews", f],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_reviews_list", {
        p_search: f.search || null,
        p_is_flagged: f.is_flagged === "" ? null : f.is_flagged === "true",
        p_reviewer_role: f.reviewer_role || null,
        p_min_rating: f.min_rating ? Number(f.min_rating) : null,
        p_max_rating: f.max_rating ? Number(f.max_rating) : null,
        p_limit: f.pageSize, p_offset: f.page * f.pageSize,
      });
      if (error) throw error;
      return (data as ReviewRow[]) ?? [];
    },
    placeholderData: (prev) => prev,
  });
}

export function useLowRatedUsers() {
  return useQuery({
    queryKey: ["admin-low-rated"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_low_rated_users", {
        p_max_rating: 2.5, p_min_reviews: 3, p_limit: 10,
      });
      if (error) throw error;
      return (data as LowRatedUser[]) ?? [];
    },
    staleTime: 5 * 60_000,
  });
}

export function useToggleFlag() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async ({ reviewId, flagged, reason }: { reviewId: string; flagged: boolean; reason?: string }) => {
      const { error } = await supabase.rpc("admin_toggle_review_flag", {
        p_review_id: reviewId, p_flagged: flagged, p_reason: reason ?? null,
      });
      if (error) throw error;
    },
    (vars) => ({ action: vars.flagged ? "flag_review" : "unflag_review", targetTable: "reviews", targetId: vars.reviewId }),
    {
      onSuccess: () => { toast.success("Flag updated"); qc.invalidateQueries({ queryKey: ["admin-reviews"] }); },
      onError: (err: Error) => toast.error(err.message),
    }
  );
}

export function useTogglePublic() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async ({ reviewId, isPublic }: { reviewId: string; isPublic: boolean }) => {
      const { error } = await supabase.rpc("admin_toggle_review_public", {
        p_review_id: reviewId, p_public: isPublic,
      });
      if (error) throw error;
    },
    (vars) => ({ action: vars.isPublic ? "show_review" : "hide_review", targetTable: "reviews", targetId: vars.reviewId }),
    {
      onSuccess: () => { toast.success("Visibility updated"); qc.invalidateQueries({ queryKey: ["admin-reviews"] }); },
      onError: (err: Error) => toast.error(err.message),
    }
  );
}

export function useSoftDeleteReview() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async (reviewId: string) => {
      const { error } = await supabase.rpc("admin_soft_delete_review", { p_review_id: reviewId });
      if (error) throw error;
    },
    (reviewId) => ({ action: "delete_review", targetTable: "reviews", targetId: reviewId }),
    {
      onSuccess: () => { toast.success("Review deleted"); qc.invalidateQueries({ queryKey: ["admin-reviews"] }); },
      onError: (err: Error) => toast.error(err.message),
    }
  );
}
