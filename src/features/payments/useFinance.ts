import { useQuery } from "@tanstack/react-query";
import { supabase, invokeEdgeFunction } from "@/lib/supabase";
import { useAuditedMutation, useQueryClient, toast } from "@/hooks/useAuditedMutation";

// ── Wallets ──────────────────────────────────────────────────

export interface WalletRow {
  wallet_id: string; user_id: string; user_name: string; user_image: string | null;
  balance: number; total_earned: number; total_spent: number;
  total_withdrawn: number; total_topped_up: number;
  is_frozen: boolean; updated_at: string; total_count: number;
}

export interface WalletsFilters { search: string; is_frozen: string; page: number; pageSize: number }

export function useWalletsList(f: WalletsFilters) {
  return useQuery({
    queryKey: ["admin-wallets", f],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_wallets_list", {
        p_search: f.search || null,
        p_is_frozen: f.is_frozen === "" ? null : f.is_frozen === "true",
        p_limit: f.pageSize, p_offset: f.page * f.pageSize,
      });
      if (error) throw error;
      return (data as WalletRow[]) ?? [];
    },
    placeholderData: (prev) => prev,
  });
}

export function useWalletTransactions(walletId: string | null) {
  return useQuery({
    queryKey: ["admin-wallet-txns", walletId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_wallet_transactions", {
        p_wallet_id: walletId!, p_limit: 100, p_offset: 0,
      });
      if (error) throw error;
      return (data as TxnRow[]) ?? [];
    },
    enabled: !!walletId,
  });
}

export function useToggleWalletFrozen() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async ({ walletId, frozen }: { walletId: string; frozen: boolean }) => {
      const { error } = await supabase.rpc("admin_toggle_wallet_frozen", { p_wallet_id: walletId, p_frozen: frozen });
      if (error) throw error;
    },
    (vars) => ({ action: vars.frozen ? "freeze_wallet" : "unfreeze_wallet", targetTable: "wallets", targetId: vars.walletId }),
    {
      onSuccess: () => { toast.success("Wallet updated"); qc.invalidateQueries({ queryKey: ["admin-wallets"] }); },
      onError: (err: Error) => toast.error(err.message),
    }
  );
}

export function useAdjustWallet() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async ({ userId, amount, reason }: { userId: string; amount: number; reason: string }) => {
      return invokeEdgeFunction("admin-adjust-wallet", { userId, amount, reason });
    },
    (vars) => ({ action: "adjust_wallet", targetTable: "wallets", targetId: vars.userId, notes: `${vars.amount > 0 ? "+" : ""}${vars.amount}: ${vars.reason}` }),
    {
      auditHandledByServer: true,
      onSuccess: () => { toast.success("Wallet adjusted"); qc.invalidateQueries({ queryKey: ["admin-wallets"] }); qc.invalidateQueries({ queryKey: ["admin-wallet-txns"] }); },
      onError: (err: Error) => toast.error(err.message),
    }
  );
}

// ── Transactions Ledger ──────────────────────────────────────

export interface TxnRow {
  id: string; wallet_id: string; user_id: string; user_name: string;
  type: string; amount: number; balance_before: number; balance_after: number;
  status: string; description: string | null; reference_id: string | null;
  gateway: string | null; task_id: string | null; task_title: string | null;
  created_at: string; completed_at: string | null;
  is_discrepancy: boolean; total_count: number;
}

export interface TxnFilters { search: string; type: string; status: string; page: number; pageSize: number }

export function useTransactionsLedger(f: TxnFilters) {
  return useQuery({
    queryKey: ["admin-txn-ledger", f],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_transactions_ledger", {
        p_search: f.search || null, p_type: f.type || null,
        p_status: f.status || null, p_limit: f.pageSize, p_offset: f.page * f.pageSize,
      });
      if (error) throw error;
      return (data as TxnRow[]) ?? [];
    },
    placeholderData: (prev) => prev,
  });
}

export function useDiscrepancyCount() {
  return useQuery({
    queryKey: ["admin-discrepancy-count"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_ledger_discrepancy_count");
      if (error) throw error;
      return data as number;
    },
    staleTime: 5 * 60_000,
  });
}

// ── Withdrawals ──────────────────────────────────────────────

export interface WithdrawalRow {
  id: string; user_id: string; user_name: string; user_image: string | null;
  wallet_balance: number; wallet_frozen: boolean;
  amount: number; status: string; admin_notes: string | null;
  reference_id: string | null; created_at: string; processed_at: string | null;
  total_count: number;
}

export function useWithdrawalRequests(status: string, search: string) {
  return useQuery({
    queryKey: ["admin-withdrawals", status, search],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_withdrawal_requests", {
        p_status: status || null, p_search: search || null, p_limit: 100, p_offset: 0,
      });
      if (error) throw error;
      return (data as WithdrawalRow[]) ?? [];
    },
  });
}

export function useApproveWithdrawal() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async ({ id, notes }: { id: string; notes?: string }) => {
      return invokeEdgeFunction("admin-approve-withdrawal", { withdrawalRequestId: id, notes });
    },
    (vars) => ({ action: "approve_withdrawal", targetTable: "withdrawal_requests", targetId: vars.id }),
    {
      auditHandledByServer: true,
      onSuccess: () => { toast.success("Withdrawal approved"); qc.invalidateQueries({ queryKey: ["admin-withdrawals"] }); },
      onError: (err: Error) => toast.error(err.message),
    }
  );
}

export function useRejectWithdrawal() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async ({ id, notes }: { id: string; notes: string }) => {
      return invokeEdgeFunction("admin-reject-withdrawal", { withdrawalRequestId: id, adminNotes: notes });
    },
    (vars) => ({ action: "reject_withdrawal", targetTable: "withdrawal_requests", targetId: vars.id, notes: vars.notes }),
    {
      auditHandledByServer: true,
      onSuccess: () => { toast.success("Withdrawal rejected"); qc.invalidateQueries({ queryKey: ["admin-withdrawals"] }); },
      onError: (err: Error) => toast.error(err.message),
    }
  );
}

// ── Payment Methods ──────────────────────────────────────────

export interface PaymentMethodRow {
  id: string; user_id: string; user_name: string;
  type: string; display_name: string; masked_number: string | null;
  card_brand: string | null; bank_name: string | null;
  is_default: boolean; is_verified: boolean;
  created_at: string; total_count: number;
}

export function usePaymentMethods(search: string, page: number, pageSize: number) {
  return useQuery({
    queryKey: ["admin-payment-methods", search, page, pageSize],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_payment_methods", {
        p_search: search || null, p_limit: pageSize, p_offset: page * pageSize,
      });
      if (error) throw error;
      return (data as PaymentMethodRow[]) ?? [];
    },
    placeholderData: (previous) => previous,
  });
}
