import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuditedMutation, useQueryClient, toast } from "@/hooks/useAuditedMutation";

export interface PromotionRow {
  id: string; title: string; subtitle: string | null; tag: string | null;
  category: string | null; promo_type: string; discount_percentage: number | null;
  gradient_start: string | null; gradient_end: string | null;
  is_active: boolean; starts_at: string | null; expires_at: string | null;
  created_at: string; is_expired: boolean; total_count: number;
}

export interface PromoForm {
  id?: string; title: string; subtitle: string; tag: string;
  category: string; promo_type: string; discount_percentage: string;
  gradient_start: string; gradient_end: string;
  is_active: boolean; starts_at: string; expires_at: string;
}

export const EMPTY_FORM: PromoForm = {
  title: "", subtitle: "", tag: "", category: "",
  promo_type: "trending", discount_percentage: "",
  gradient_start: "#6366f1", gradient_end: "#ec4899",
  is_active: true, starts_at: "", expires_at: "",
};

export function usePromotions(search: string, isActive: string, page: number, pageSize: number) {
  return useQuery({
    queryKey: ["admin-promotions", search, isActive, page, pageSize],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_promotions", {
        p_search: search || null,
        p_is_active: isActive === "" ? null : isActive === "true",
        p_limit: pageSize, p_offset: page * pageSize,
      });
      if (error) throw error;
      return (data as PromotionRow[]) ?? [];
    },
    placeholderData: (previous) => previous,
  });
}

export function useUpsertPromotion() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async (f: PromoForm) => {
      const { data, error } = await supabase.rpc("admin_upsert_promotion", {
        p_id: f.id ?? null,
        p_title: f.title, p_subtitle: f.subtitle || null,
        p_tag: f.tag || null, p_category: f.category || null,
        p_promo_type: f.promo_type || "trending",
        p_discount_percentage: f.discount_percentage ? Number(f.discount_percentage) : null,
        p_gradient_start: f.gradient_start || null,
        p_gradient_end: f.gradient_end || null,
        p_is_active: f.is_active,
        p_starts_at: f.starts_at || null,
        p_expires_at: f.expires_at || null,
      });
      if (error) throw error;
      return data;
    },
    (f) => ({ action: f.id ? "update_promotion" : "create_promotion", targetTable: "promotions", targetId: f.id }),
    {
      onSuccess: () => { toast.success("Promotion saved"); qc.invalidateQueries({ queryKey: ["admin-promotions"] }); },
      onError: (err: Error) => toast.error(err.message),
    }
  );
}
