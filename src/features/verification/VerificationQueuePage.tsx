import { useState, useCallback } from "react";
import { format, parseISO, isBefore } from "date-fns";
import {
  ShieldCheck, ShieldX, AlertTriangle, Search, ZoomIn,
  ChevronRight, Clock, CreditCard, ArrowLeft,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/StatusBadge";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { StorageImage } from "@/components/StorageImage";
import { cn } from "@/lib/utils";
import { useQueueKeyboard } from "@/hooks/useQueueKeyboard";
import {
  useVerificationQueue,
  useApproveKyc,
  useRejectKyc,
  type KycSubmission,
} from "./useVerification";

function safeDateStr(dateStr: string | null | undefined, fmt: string): string {
  if (!dateStr) return "—";
  try { return format(parseISO(dateStr), fmt); } catch { return "—"; }
}

function isExpired(dateStr: string | null | undefined): boolean {
  if (!dateStr) return false;
  try { return isBefore(parseISO(dateStr), new Date()); } catch { return false; }
}

interface SubmissionDetailProps {
  selected: KycSubmission;
  tab: string;
  onApprove: () => void;
  approvePending: boolean;
  onReject: () => void;
  rejectPending: boolean;
  onZoom: (url: string) => void;
  onBack: () => void;
}

function SubmissionDetail({ selected, tab, onApprove, approvePending, onReject, rejectPending, onZoom, onBack }: SubmissionDetailProps) {
  const hasDocuments = !!(selected.cnic_number || selected.cnic_front_url || selected.cnic_back_url || selected.face_selfie_url);
  const expired = isExpired(selected.expiry_date);

  return (
    <div className="rounded-xl border bg-card p-4 sm:p-6 space-y-6 overflow-auto">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="lg:hidden h-8 w-8 shrink-0" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 flex items-center justify-between min-w-0">
          <div className="min-w-0">
            <h3 className="text-lg font-bold truncate">{selected.full_name_cnic || selected.full_name || "Unknown"}</h3>
            {selected.cnic_number && <p className="text-sm text-muted-foreground font-mono">{selected.cnic_number}</p>}
          </div>
          <StatusBadge status={selected.v_status} />
        </div>
      </div>

      {selected.cnic_duplicate && (
        <div className="flex items-start gap-2 rounded-md bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 p-3 text-sm text-red-700 dark:text-red-400">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          <div>
            <p className="font-medium">Duplicate CNIC Detected</p>
            <p>This CNIC number is already approved on another account.</p>
          </div>
        </div>
      )}
      {expired && (
        <div className="flex items-start gap-2 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 p-3 text-sm text-amber-700 dark:text-amber-400">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          <p><span className="font-medium">CNIC Expired</span> — Expiry: {safeDateStr(selected.expiry_date, "MMM d, yyyy")}</p>
        </div>
      )}

      {!hasDocuments ? (
        <div className="flex flex-col items-center justify-center py-12 text-center rounded-lg border border-dashed bg-muted/30">
          <CreditCard className="h-8 w-8 text-muted-foreground/40 mb-2" />
          <p className="text-sm font-medium text-muted-foreground">No documents submitted</p>
          <p className="text-xs text-muted-foreground mt-1">This user has not submitted KYC verification yet.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div><p className="text-muted-foreground">Profile Name</p><p className="font-medium">{selected.full_name || "—"}</p></div>
            <div><p className="text-muted-foreground">Issue Date</p><p>{safeDateStr(selected.issue_date, "MMM d, yyyy")}</p></div>
            <div>
              <p className="text-muted-foreground">Expiry Date</p>
              <p className={expired ? "text-red-600 dark:text-red-400 font-medium" : ""}>{safeDateStr(selected.expiry_date, "MMM d, yyyy")}</p>
            </div>
            <div><p className="text-muted-foreground">Submitted</p><p>{safeDateStr(selected.submitted_at, "MMM d, yyyy h:mm a")}</p></div>
          </div>

          {selected.rejection_reason && (
            <div className="rounded-md bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 p-3 text-sm text-red-700 dark:text-red-400">
              <p className="font-medium">Rejection Reason:</p><p>{selected.rejection_reason}</p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: "CNIC Front", url: selected.cnic_front_url },
              { label: "CNIC Back", url: selected.cnic_back_url },
              { label: "Face Selfie", url: selected.face_selfie_url },
            ].map(({ label, url }) => (
              <div key={label} className="rounded-lg border overflow-hidden">
                <p className="text-xs font-medium text-muted-foreground p-2 pb-0">{label}</p>
                {url ? (
                  <div className="relative group cursor-pointer" onClick={() => onZoom(url)}>
                    <StorageImage src={url} alt={label} className="w-full h-40 sm:h-52 object-cover p-2" />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                      <ZoomIn className="h-6 w-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </div>
                ) : (
                  <div className="h-40 sm:h-52 flex items-center justify-center text-xs text-muted-foreground">Not uploaded</div>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {(tab === "pending" || selected.v_status === "pending") && (
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Button onClick={onApprove} disabled={approvePending} className="gap-2 flex-1 sm:flex-initial">
            <ShieldCheck className="h-4 w-4" /> Approve
            <kbd className="hidden sm:inline-flex ml-1 h-5 items-center rounded border bg-primary-foreground/20 px-1 font-mono text-[10px]">A</kbd>
          </Button>
          <Button variant="destructive" onClick={onReject} disabled={rejectPending} className="gap-2 flex-1 sm:flex-initial">
            <ShieldX className="h-4 w-4" /> Reject
            <kbd className="hidden sm:inline-flex ml-1 h-5 items-center rounded border bg-destructive-foreground/20 px-1 font-mono text-[10px]">R</kbd>
          </Button>
        </div>
      )}
    </div>
  );
}

export function VerificationQueuePage() {
  const [tab, setTab] = useState("pending");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<KycSubmission | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [zoomUrl, setZoomUrl] = useState<string | null>(null);

  const { data, isLoading } = useVerificationQueue(tab, search);
  const approveMutation = useApproveKyc();
  const rejectMutation = useRejectKyc();

  const totalCount = data?.[0]?.total_count ?? 0;

  const handleApprove = useCallback(() => {
    if (!selected) return;
    approveMutation.mutate(selected.user_id, {
      onSuccess: () => setSelected(null),
    });
  }, [selected, approveMutation]);

  const handleReject = async () => {
    if (!selected) return;
    await rejectMutation.mutateAsync({ userId: selected.user_id, reason: rejectReason });
    setRejectOpen(false);
    setRejectReason("");
    setSelected(null);
  };

  const openReject = useCallback(() => {
    if (selected) setRejectOpen(true);
  }, [selected]);

  useQueueKeyboard({
    items: data,
    selected,
    onSelect: setSelected,
    getId: (item) => item.doc_id,
    onApprove: (tab === "pending" || selected?.v_status === "pending") ? handleApprove : undefined,
    onReject: (tab === "pending" || selected?.v_status === "pending") ? openReject : undefined,
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Verification Queue"
        description={tab === "all" ? `${totalCount} total submissions` : `${totalCount} ${tab} submissions`}
      />

      <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-3">
        <Tabs value={tab} onValueChange={(v) => { setTab(v); setSelected(null); }}>
          <TabsList className="w-full sm:w-auto">
            <TabsTrigger value="all" className="flex-1 sm:flex-initial">All</TabsTrigger>
            <TabsTrigger value="pending" className="flex-1 sm:flex-initial">Pending</TabsTrigger>
            <TabsTrigger value="unverified" className="flex-1 sm:flex-initial">Unverified</TabsTrigger>
            <TabsTrigger value="approved" className="flex-1 sm:flex-initial">Approved</TabsTrigger>
            <TabsTrigger value="rejected" className="flex-1 sm:flex-initial">Rejected</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative w-full sm:flex-1 sm:max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search name, CNIC..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8" />
        </div>
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={6} />
      ) : !data || data.length === 0 ? (
        <EmptyState title="Queue empty" description={`No ${tab} submissions found.`} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-4 min-h-[400px] lg:min-h-[500px]">
          {/* List - hidden on mobile when item selected */}
          <ScrollArea className={cn(
            "h-[500px] lg:h-[600px] rounded-xl border bg-card",
            selected && "hidden lg:block"
          )}>
            <div className="divide-y">
              {data.map((item) => (
                <button
                  key={item.doc_id}
                  onClick={() => setSelected(item)}
                  className={cn(
                    "w-full text-left p-4 hover:bg-muted/50 transition-colors flex items-center gap-3",
                    selected?.doc_id === item.doc_id && "bg-primary/5 border-l-2 border-l-primary"
                  )}
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{item.full_name_cnic || item.full_name}</p>
                    <p className="text-xs text-muted-foreground font-mono">{item.cnic_number}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Clock className="h-3 w-3 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">{format(parseISO(item.submitted_at), "MMM d, yyyy")}</span>
                      {item.cnic_duplicate && (
                        <span className="text-xs font-medium text-red-600 dark:text-red-400 flex items-center gap-0.5">
                          <AlertTriangle className="h-3 w-3" /> Duplicate
                        </span>
                      )}
                    </div>
                  </div>
                  <StatusBadge status={item.v_status} className="hidden sm:inline-flex" />
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </button>
              ))}
            </div>
          </ScrollArea>

          {/* Detail - full width on mobile when selected */}
          {selected ? (
            <SubmissionDetail
              selected={selected}
              tab={tab}
              onApprove={handleApprove}
              approvePending={approveMutation.isPending}
              onReject={() => setRejectOpen(true)}
              rejectPending={rejectMutation.isPending}
              onZoom={setZoomUrl}
              onBack={() => setSelected(null)}
            />
          ) : (
            <div className="hidden lg:flex rounded-xl border bg-card items-center justify-center text-sm text-muted-foreground">
              Select a submission from the list to review
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        title="Reject KYC"
        description="Provide a reason. The user will see this in the app."
        confirmLabel="Reject"
        variant="destructive"
        onConfirm={handleReject}
        loading={rejectMutation.isPending}
      >
        <div className="space-y-2">
          <Label>Rejection Reason</Label>
          <Input placeholder="e.g. CNIC image is blurry..." value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
        </div>
      </ConfirmDialog>

      <Dialog open={!!zoomUrl} onOpenChange={() => setZoomUrl(null)}>
        <DialogContent className="max-w-3xl p-2">
          {zoomUrl && <StorageImage src={zoomUrl} alt="Document" className="w-full h-auto rounded" />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
