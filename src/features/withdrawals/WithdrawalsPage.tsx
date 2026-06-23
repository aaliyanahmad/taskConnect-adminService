import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { Search, CheckCircle, XCircle, ChevronRight, Clock, AlertTriangle, Snowflake, ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/StatusBadge";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { cn, formatCurrency } from "@/lib/utils";
import { useQueueKeyboard } from "@/hooks/useQueueKeyboard";
import { useWithdrawalRequests, useApproveWithdrawal, useRejectWithdrawal, type WithdrawalRow } from "@/features/payments/useFinance";

function safe(d: string | null | undefined, f: string) { if (!d) return "—"; try { return format(parseISO(d), f); } catch { return "—"; } }

export function WithdrawalsPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("PENDING");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<WithdrawalRow | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectNotes, setRejectNotes] = useState("");

  const { data, isLoading } = useWithdrawalRequests(tab, search);
  const approveMutation = useApproveWithdrawal();
  const rejectMutation = useRejectWithdrawal();
  const totalCount = data?.[0]?.total_count ?? 0;

  const handleApprove = useCallback(async () => {
    if (!selected) return;
    await approveMutation.mutateAsync({ id: selected.id });
    setSelected(null);
  }, [selected, approveMutation]);

  const handleReject = async () => {
    if (!selected) return;
    await rejectMutation.mutateAsync({ id: selected.id, notes: rejectNotes });
    setRejectOpen(false); setRejectNotes(""); setSelected(null);
  };

  const openReject = useCallback(() => {
    if (selected) setRejectOpen(true);
  }, [selected]);

  useQueueKeyboard({
    items: data,
    selected,
    onSelect: setSelected,
    getId: (item) => item.id,
    onApprove: selected?.status === "PENDING" ? handleApprove : undefined,
    onReject: selected?.status === "PENDING" ? openReject : undefined,
  });

  return (
    <div className="space-y-4">
      <PageHeader title="Withdrawal Requests" description={`${totalCount} ${tab.toLowerCase()} requests`} />

      <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-3">
        <Tabs value={tab} onValueChange={(v) => { setTab(v); setSelected(null); }}>
          <TabsList className="w-full sm:w-auto">
            <TabsTrigger value="PENDING" className="flex-1 sm:flex-initial">Pending</TabsTrigger>
            <TabsTrigger value="APPROVED" className="flex-1 sm:flex-initial">Approved</TabsTrigger>
            <TabsTrigger value="REJECTED" className="flex-1 sm:flex-initial">Rejected</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative w-full sm:flex-1 sm:max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search user or reference..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8" />
        </div>
      </div>

      {isLoading ? <LoadingSkeleton rows={6} /> : !data?.length ? (
        <EmptyState title="No requests" description={`No ${tab.toLowerCase()} withdrawal requests.`} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-4 min-h-[400px] lg:min-h-[500px]">
          {/* List - hidden on mobile when selected */}
          <ScrollArea className={cn(
            "h-[500px] lg:h-[600px] rounded-xl border bg-card",
            selected && "hidden lg:block"
          )}>
            <div className="divide-y">
              {data.map((wr) => (
                <button key={wr.id} onClick={() => setSelected(wr)}
                  className={cn("w-full text-left p-4 hover:bg-muted/50 transition-colors flex items-center gap-3",
                    selected?.id === wr.id && "bg-primary/5 border-l-2 border-l-primary")}>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm truncate">{wr.user_name}</p>
                      {wr.wallet_frozen && <Snowflake className="h-3 w-3 text-blue-600 dark:text-blue-400" />}
                    </div>
                    <p className="text-lg font-bold">{formatCurrency(wr.amount)}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                      <Clock className="h-3 w-3" />
                      <span>{safe(wr.created_at, "MMM d, yyyy h:mm a")}</span>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </button>
              ))}
            </div>
          </ScrollArea>

          {/* Detail - full width on mobile when selected */}
          {selected ? (
            <div className="rounded-xl border bg-card p-4 sm:p-6 space-y-5 overflow-auto">
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="icon" className="lg:hidden h-8 w-8 shrink-0" onClick={() => setSelected(null)}>
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="flex-1 flex items-center justify-between min-w-0">
                  <div className="min-w-0">
                    <button className="text-lg font-bold text-primary hover:underline truncate" onClick={() => navigate(`/users/${selected.user_id}`)}>
                      {selected.user_name}
                    </button>
                    <p className="text-2xl font-bold mt-1">{formatCurrency(selected.amount)}</p>
                  </div>
                  <StatusBadge status={selected.status} />
                </div>
              </div>

              {selected.wallet_frozen && (
                <div className="flex items-start gap-2 rounded-md bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 p-3 text-sm text-blue-700 dark:text-blue-400">
                  <Snowflake className="h-4 w-4 mt-0.5 shrink-0" />
                  <p><span className="font-medium">Wallet is frozen.</span> Approving will fail until the wallet is unfrozen.</p>
                </div>
              )}
              {selected.wallet_balance < selected.amount && (
                <div className="flex items-start gap-2 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 p-3 text-sm text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                  <p><span className="font-medium">Insufficient balance.</span> Wallet has {formatCurrency(selected.wallet_balance)} but request is for {formatCurrency(selected.amount)}.</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><p className="text-muted-foreground">Wallet Balance</p><p className="font-medium">{formatCurrency(selected.wallet_balance)}</p></div>
                <div><p className="text-muted-foreground">Reference</p><p className="font-mono text-xs break-all">{selected.reference_id || "—"}</p></div>
                <div><p className="text-muted-foreground">Requested</p><p>{safe(selected.created_at, "MMM d, yyyy h:mm a")}</p></div>
                <div><p className="text-muted-foreground">Processed</p><p>{safe(selected.processed_at, "MMM d, yyyy h:mm a")}</p></div>
              </div>

              {selected.admin_notes && (
                <div className="rounded-md bg-muted p-3 text-sm">
                  <p className="font-medium text-xs text-muted-foreground mb-1">Admin Notes</p>
                  <p>{selected.admin_notes}</p>
                </div>
              )}

              {selected.status === "PENDING" && (
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <Button onClick={handleApprove} disabled={approveMutation.isPending || selected.wallet_frozen} className="gap-2 flex-1 sm:flex-initial">
                    <CheckCircle className="h-4 w-4" /> Approve
                    <kbd className="hidden sm:inline-flex ml-1 h-5 items-center rounded border bg-primary-foreground/20 px-1 font-mono text-[10px]">A</kbd>
                  </Button>
                  <Button variant="destructive" onClick={() => setRejectOpen(true)} disabled={rejectMutation.isPending} className="gap-2 flex-1 sm:flex-initial">
                    <XCircle className="h-4 w-4" /> Reject
                    <kbd className="hidden sm:inline-flex ml-1 h-5 items-center rounded border bg-destructive-foreground/20 px-1 font-mono text-[10px]">R</kbd>
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden lg:flex rounded-xl border bg-card items-center justify-center text-sm text-muted-foreground">
              Select a request from the list
            </div>
          )}
        </div>
      )}

      <ConfirmDialog open={rejectOpen} onOpenChange={setRejectOpen}
        title="Reject Withdrawal" description="Provide a reason. The user will be notified."
        confirmLabel="Reject" variant="destructive"
        onConfirm={handleReject} loading={rejectMutation.isPending}>
        <div className="space-y-2">
          <Label>Admin Notes (required)</Label>
          <Input value={rejectNotes} onChange={(e) => setRejectNotes(e.target.value)} placeholder="Reason for rejection..." />
        </div>
      </ConfirmDialog>
    </div>
  );
}
