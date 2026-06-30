import { useState } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUpdateVerificationStatus, type VerificationStatus } from "./useVerification";

const STATUSES: { value: VerificationStatus; label: string }[] = [
  { value: "unverified", label: "Unverified" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

interface Props {
  userId: string;
  currentStatus: string;
  onUpdated?: (status: VerificationStatus) => void;
  compact?: boolean;
}

export function VerificationStatusControl({ userId, currentStatus, onUpdated, compact = false }: Props) {
  const mutation = useUpdateVerificationStatus();
  const [nextStatus, setNextStatus] = useState<VerificationStatus | null>(null);
  const [reason, setReason] = useState("");

  const confirmUpdate = async () => {
    if (!nextStatus) return;
    await mutation.mutateAsync({ userId, status: nextStatus, reason });
    onUpdated?.(nextStatus);
    setNextStatus(null);
    setReason("");
  };

  return (
    <div onClick={(event) => event.stopPropagation()}>
      <select
        className={compact
          ? "h-8 rounded-md border bg-background px-2 text-xs"
          : "h-9 rounded-md border bg-background px-3 text-sm"}
        value={currentStatus}
        aria-label="Change verification status"
        onChange={(event) => {
          const status = event.target.value as VerificationStatus;
          if (status !== currentStatus) setNextStatus(status);
        }}
      >
        {STATUSES.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
      </select>

      <ConfirmDialog
        open={!!nextStatus}
        onOpenChange={(open) => { if (!open) { setNextStatus(null); setReason(""); } }}
        title="Change Verification Status"
        description={`Change this user from ${currentStatus} to ${nextStatus ?? "the selected status"}? This is recorded in the audit log.`}
        confirmLabel="Update Status"
        variant={nextStatus === "rejected" ? "destructive" : "default"}
        onConfirm={confirmUpdate}
        loading={mutation.isPending}
      >
        {nextStatus === "rejected" && (
          <div className="space-y-2">
            <Label>Rejection reason</Label>
            <Input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Explain why verification was rejected..."
            />
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}

