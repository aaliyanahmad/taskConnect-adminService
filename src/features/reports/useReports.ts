import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { DateRange } from "@/components/DateRangePicker";

function dr(d: DateRange) { return { p_from: d.from.toISOString(), p_to: d.to.toISOString() }; }

export function useExecutiveOverview() {
  return useQuery({
    queryKey: ["rpt-executive"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_executive_overview");
      if (error) throw error;
      return data as PeriodKPI[];
    },
    staleTime: 60_000,
  });
}

export interface PeriodKPI {
  period: string; gmv: number; prev_gmv: number;
  new_users: number; prev_new_users: number;
  tasks_created: number; prev_tasks_created: number;
  tasks_completed: number; prev_tasks_completed: number;
  active_users: number; completion_rate: number;
  escrow_held: number; pending_withdrawals: number;
  pending_withdrawal_amount: number; kyc_approval_rate: number;
}

export function useFinancialAnalytics(d: DateRange) {
  return useQuery({
    queryKey: ["rpt-financial", d.from.toISOString(), d.to.toISOString()],
    queryFn: async () => { const { data, error } = await supabase.rpc("get_financial_analytics", dr(d)); if (error) throw error; return data as FinancialData; },
    staleTime: 60_000,
  });
}
export interface FinancialData {
  summary: { gmv: number; total_escrow: number; released_payments: number; refunds: number; withdrawals_approved: number; withdrawals_count: number; topups: number; referral_rewards: number };
  wallet_stats: { total_balance: number; avg_balance: number; frozen_count: number; zero_balance: number; top_wallets: { full_name: string; balance: number }[] };
  withdrawal_metrics: { pending_count: number; pending_amount: number; approved_count: number; rejected_count: number; rejection_rate: number };
  revenue_by_category: { category: string; gmv: number; tasks: number }[];
  daily_revenue: { day: string; gmv: number; tasks: number }[];
}

export function useUserAnalytics(d: DateRange) {
  return useQuery({
    queryKey: ["rpt-users", d.from.toISOString(), d.to.toISOString()],
    queryFn: async () => { const { data, error } = await supabase.rpc("get_user_analytics", dr(d)); if (error) throw error; return data as UserData; },
    staleTime: 60_000,
  });
}
export interface UserData {
  growth: { total: number; new_signups: number; new_clients: number; new_taskers: number; verified: number; daily_signups: { day: string; signups: number; clients: number; taskers: number }[] };
  funnel: { total_signups: number; profile_with_phone: number; kyc_submitted: number; kyc_approved: number; posted_task: number; completed_task: number };
  retention: { active_1d: number; active_7d: number; active_30d: number; inactive_30d: number; inactive_60d: number; inactive_90d: number };
  power_users: { top_clients: PowerUser[]; top_taskers: PowerUser[]; highest_earners: PowerUser[] };
  by_city: { city: string; users: number }[];
}
export interface PowerUser { id: string; full_name: string; profile_image: string | null; total_tasks_posted?: number; total_tasks_done?: number; total_earned?: number; avg_rating: number }

export function useMarketplaceAnalytics(d: DateRange) {
  return useQuery({
    queryKey: ["rpt-marketplace", d.from.toISOString(), d.to.toISOString()],
    queryFn: async () => { const { data, error } = await supabase.rpc("get_marketplace_analytics", dr(d)); if (error) throw error; return data as MarketplaceData; },
    staleTime: 60_000,
  });
}
export interface MarketplaceData {
  task_funnel: { posted: number; received_offer: number; offer_accepted: number; assigned: number; started: number; completed: number; reviewed: number };
  offer_health: { total_offers: number; acceptance_rate: number; avg_offers_per_task: number; avg_offer_to_budget: number; avg_time_to_first_offer_hrs: number };
  kpis: { task_success_rate: number; assignment_rate: number; cancellation_rate: number; avg_completion_time_hrs: number };
}

export function useTaskAnalytics(d: DateRange) {
  return useQuery({
    queryKey: ["rpt-tasks", d.from.toISOString(), d.to.toISOString()],
    queryFn: async () => { const { data, error } = await supabase.rpc("get_task_analytics", dr(d)); if (error) throw error; return data as TaskData; },
    staleTime: 60_000,
  });
}
export interface TaskData {
  lifecycle: { open: number; assigned: number; in_progress: number; completed: number; cancelled: number; disputed: number };
  time_metrics: { avg_to_first_offer: number; avg_to_assignment: number; avg_to_completion: number; median_to_completion: number };
  cancellations_by_category: { category: string; total: number; cancelled: number; rate: number }[];
  cancellations_by_city: { city: string; total: number; cancelled: number; rate: number }[];
  budget_analytics: { avg_budget: number; avg_final_price: number; avg_budget_variance_pct: number; by_range: { range: string; tasks: number; avg_budget: number }[] };
  daily_tasks: { day: string; created: number; completed: number; cancelled: number }[];
}

export function useTaskerAnalytics(d: DateRange) {
  return useQuery({
    queryKey: ["rpt-taskers", d.from.toISOString(), d.to.toISOString()],
    queryFn: async () => { const { data, error } = await supabase.rpc("get_tasker_analytics", { ...dr(d), p_limit: 20 }); if (error) throw error; return data as TaskerData; },
    staleTime: 60_000,
  });
}
export interface TaskerData {
  leaderboard: { id: string; full_name: string; profile_image: string | null; tasks_completed: number; avg_rating: number; total_earned: number; avg_completion_hrs: number; offer_acceptance_rate: number; completion_rate: number }[];
  risk_indicators: { id: string; full_name: string; profile_image: string | null; avg_rating: number; total_reviews: number; cancellations: number; rejections: number; account_status: string }[];
  summary: { total_active_taskers: number; avg_tasks_per_tasker: number; avg_rating: number };
}

export function useCategoryIntelligence(d: DateRange) {
  return useQuery({
    queryKey: ["rpt-categories", d.from.toISOString(), d.to.toISOString()],
    queryFn: async () => { const { data, error } = await supabase.rpc("get_category_intelligence", dr(d)); if (error) throw error; return data as CategoryData[]; },
    staleTime: 60_000,
  });
}
export interface CategoryData { id: string; name: string; color_hex: string | null; icon_name: string | null; is_active: boolean; tasks_posted: number; tasks_completed: number; tasks_cancelled: number; gmv: number; avg_budget: number; avg_completion_hrs: number; cancellation_rate: number; completion_rate: number }

export function useGeographicAnalytics(d: DateRange) {
  return useQuery({
    queryKey: ["rpt-geo", d.from.toISOString(), d.to.toISOString()],
    queryFn: async () => { const { data, error } = await supabase.rpc("get_geographic_analytics", dr(d)); if (error) throw error; return data as GeoData; },
    staleTime: 60_000,
  });
}
export interface GeoData { by_city: { city: string; tasks: number; completed: number; gmv: number; users: number; completion_rate: number }[]; user_distribution: { city: string; users: number; clients: number; taskers: number }[] }

export function useVerificationAnalytics(d: DateRange) {
  return useQuery({
    queryKey: ["rpt-verification", d.from.toISOString(), d.to.toISOString()],
    queryFn: async () => { const { data, error } = await supabase.rpc("get_verification_analytics", dr(d)); if (error) throw error; return data as VerificationData; },
    staleTime: 60_000,
  });
}
export interface VerificationData { overview: { submitted: number; approved: number; rejected: number; pending: number; approval_rate: number }; rejection_reasons: { reason: string; cnt: number }[]; daily: { day: string; submitted: number }[] }

export function useSupportAnalytics(d: DateRange) {
  return useQuery({
    queryKey: ["rpt-support", d.from.toISOString(), d.to.toISOString()],
    queryFn: async () => { const { data, error } = await supabase.rpc("get_support_analytics", dr(d)); if (error) throw error; return data as SupportData; },
    staleTime: 60_000,
  });
}
export interface SupportData { overview: { total_tickets: number; open: number; resolved: number; avg_resolution_hrs: number }; by_priority: { priority: string; cnt: number }[]; ai_chats: { total_messages: number; unique_users: number } }

export function useReferralAnalytics(d: DateRange) {
  return useQuery({
    queryKey: ["rpt-referrals", d.from.toISOString(), d.to.toISOString()],
    queryFn: async () => { const { data, error } = await supabase.rpc("get_referral_analytics", dr(d)); if (error) throw error; return data as ReferralData; },
    staleTime: 60_000,
  });
}
export interface ReferralData { overview: { total_referrals: number; completed: number; pending: number; conversion_rate: number; total_rewards: number }; top_referrers: { id: string; full_name: string; profile_image: string | null; referrals: number; rewards: number }[] }

// CSV export helper
export function exportCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const csv = [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = `${filename}.csv`; a.click();
  URL.revokeObjectURL(url);
}
