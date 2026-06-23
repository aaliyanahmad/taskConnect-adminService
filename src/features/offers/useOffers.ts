import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export interface OfferRow {
  id: string; task_id: string; task_title: string; task_budget: number;
  tasker_id: string; tasker_name: string; tasker_image: string | null;
  offer_amount: number; status: string; message: string | null;
  created_at: string; responded_at: string | null; expires_at: string | null;
  total_count: number;
}

export interface OfferStats {
  total_offers: number;
  pending_offers: number;
  accepted_offers: number;
  rejected_offers: number;
  expiring_soon: number;
  avg_offer_amount: number;
  avg_budget_ratio: number;
  acceptance_rate: number;
}

export interface OffersFilters {
  search: string;
  status: string;
  page: number;
  pageSize: number;
}

export function useOffersList(filters: OffersFilters) {
  return useQuery({
    queryKey: ["admin-offers", filters],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_offers_list", {
        p_search: filters.search || null,
        p_status: filters.status || null,
        p_limit: filters.pageSize,
        p_offset: filters.page * filters.pageSize,
      });
      if (error) throw error;
      return (data as OfferRow[]) ?? [];
    },
    placeholderData: (prev) => prev,
  });
}

export function useOfferStats() {
  return useQuery({
    queryKey: ["admin-offer-stats"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_offer_stats");
      if (error) throw error;
      return data as OfferStats;
    },
    staleTime: 60_000,
  });
}
