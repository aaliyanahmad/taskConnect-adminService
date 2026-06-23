import { useState } from "react";
import { format, parseISO, isBefore } from "date-fns";
import { ShieldCheck, ShieldX, AlertTriangle, Calendar, CreditCard, ZoomIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/StatusBadge";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { StorageImage } from "@/components/StorageImage";
import { useApproveKyc, useRejectKyc } from "@/features/verification/useVerification";
import type { UserDetail } from "../useUsers";

export function UserKycTab({ user }: { user: UserDetail }) {
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [zoomUrl, setZoomUrl] = useState<string | null>(null);

  const approveMutation = useApproveKyc();
  const rejectMutation = useRejectKyc();

  if (!user.kyc) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <CreditCard className="h-10 w-10 text-muted-foreground/40 mb-3" />
        <p className="text-sm font-medium">No KYC document submitted</p>
        <p className="text-xs text-muted-foreground mt-1">This user has not submitted identity verification.</p>
      </div>
    );
  }

  const kyc = user.kyc;
  const isExpired = isBefore(parseISO(kyc.expiry_date), new Date());

  const docImages = [
    { label: "CNIC Front", url: kyc.cnic_front_url },
    { label: "CNIC Back", url: kyc.cnic_back_url },
    { label: "Face Selfie", url: kyc.face_selfie_url },
  ];

  return (
    <div className="space-y-6 pt-2">
      {/* Info card */}
      <div className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <h4 className="font-semibold">KYC Document</h4>
          <StatusBadge status={user.v_status} />
          {isExpired && (
            <span className="flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400">
              <AlertTriangle className="h-3 w-3" /> CNIC Expired
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div><p className="text-muted-foreground">Name on CNIC</p><p className="font-medium">{kyc.full_name_cnic}</p></div>
          <div><p className="text-muted-foreground">CNIC Number</p><p className="font-mono">{kyc.cnic_number}</p></div>
          <div>
            <p className="text-muted-foreground">Issue Date</p>
            <p className="flex items-center gap-1"><Calendar className="h-3 w-3" />{format(parseISO(kyc.issue_date), "MMM d, yyyy")}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Expiry Date</p>
            <p className={`flex items-center gap-1 ${isExpired ? "text-red-600 dark:text-red-400 font-medium" : ""}`}>
              <Calendar className="h-3 w-3" />{format(parseISO(kyc.expiry_date), "MMM d, yyyy")}
            </p>
          </div>
        </div>
        {kyc.rejection_reason && (
          <div className="mt-3 rounded-md bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 p-3 text-sm text-red-700 dark:text-red-400">
            <p className="font-medium">Rejection Reason:</p>
            <p>{kyc.rejection_reason}</p>
          </div>
        )}
        <p className="text-xs text-muted-foreground mt-3">Submitted {format(parseISO(kyc.submitted_at), "MMM d, yyyy h:mm a")}</p>
      </div>

      {/* Document images */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {docImages.map(({ label, url }) => (
          <div key={label} className="rounded-xl border bg-card overflow-hidden">
            <p className="text-xs font-medium text-muted-foreground p-3 pb-0">{label}</p>
            {url ? (
              <div className="relative group cursor-pointer" onClick={() => setZoomUrl(url)}>
                <StorageImage src={url} alt={label} className="w-full h-48 object-cover p-3" />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                  <ZoomIn className="h-6 w-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-xs text-muted-foreground">Not uploaded</div>
            )}
          </div>
        ))}
      </div>

      {/* Actions */}
      {user.v_status === "pending" && (
        <div className="flex gap-3">
          <Button onClick={() => approveMutation.mutate(user.id)} disabled={approveMutation.isPending} className="gap-2">
            <ShieldCheck className="h-4 w-4" /> Approve
          </Button>
          <Button variant="destructive" onClick={() => setRejectOpen(true)} disabled={rejectMutation.isPending} className="gap-2">
            <ShieldX className="h-4 w-4" /> Reject
          </Button>
        </div>
      )}

      {/* Reject dialog */}
      <ConfirmDialog
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        title="Reject KYC"
        description="Provide a reason for rejection. The user will see this in the app."
        confirmLabel="Reject"
        variant="destructive"
        onConfirm={() => rejectMutation.mutateAsync({ userId: user.id, reason: rejectReason })}
        loading={rejectMutation.isPending}
      >
        <div className="space-y-2">
          <Label>Rejection Reason</Label>
          <Input placeholder="e.g. CNIC image is blurry..." value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
        </div>
      </ConfirmDialog>

      {/* Zoom dialog */}
      <Dialog open={!!zoomUrl} onOpenChange={() => setZoomUrl(null)}>
        <DialogContent className="max-w-3xl p-2">
          {zoomUrl && <StorageImage src={zoomUrl} alt="Document" className="w-full h-auto rounded" />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
