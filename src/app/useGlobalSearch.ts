import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export interface GlobalSearchResult {
  entity_type: "user" | "task";
  entity_id: string;
  title: string;
  subtitle: string;
  path: string;
}

export function useGlobalSearch(search: string) {
  return useQuery({
    queryKey: ["admin-global-search", search],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_global_search", {
        p_search: search,
        p_limit: 8,
      });
      if (error) throw error;
      return (data as GlobalSearchResult[]) ?? [];
    },
    enabled: search.trim().length >= 2,
    staleTime: 30_000,
  });
}

