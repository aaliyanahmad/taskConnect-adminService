import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { format, parseISO } from "date-fns";
import {
  ArrowLeft, MapPin, Clock, Wrench, Eye, MessageSquare,
  DollarSign, Star, AlertTriangle, XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/StatusBadge";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { ErrorState } from "@/components/ErrorState";
import { EmptyState } from "@/components/EmptyState";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { StorageImage } from "@/components/StorageImage";
import { formatCurrency, getInitials } from "@/lib/utils";
import { useTaskDetail, useForceCancelTask, type TaskOffer } from "./useTasks";

function safe(d: string | null | undefined, fmt: string) {
  if (!d) return "—";
  try { return format(parseISO(d), fmt); } catch { return "—"; }
}

export function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: task, isLoading, error } = useTaskDetail(id);
  const cancelMutation = useForceCancelTask();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  if (isLoading) return <LoadingSkeleton rows={10} />;
  if (error || !task) return <ErrorState message={error?.message || "Task not found"} onRetry={() => navigate("/tasks")} />;

  const timeline = [
    { label: "Posted", date: task.created_at },
    { label: "Started", date: task.started_at },
    { label: "Completed", date: task.completed_at },
    { label: "Cancelled", date: task.cancelled_at },
  ].filter((t) => t.date);

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={() => navigate("/tasks")} className="gap-2">
        <ArrowLeft className="h-4 w-4" /> Back to Tasks
      </Button>

      {/* Header */}
      <div className="rounded-xl border bg-card p-6">
        <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold">{task.title}</h2>
              <StatusBadge status={task.status} />
              <StatusBadge status={task.urgency} />
              <StatusBadge status={task.payment_status} />
              {!task.is_active && <span className="text-xs font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 px-2 py-0.5 rounded-full">Inactive</span>}
            </div>
            {task.description && <p className="text-sm text-muted-foreground max-w-2xl">{task.description}</p>}
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
              {task.category_name && <span>{task.category_name}</span>}
              {task.city && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{task.address || task.city}</span>}
              <span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5" />{task.view_count} views</span>
              <span>{task.offer_count} offers</span>
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            {task.conversation_id && (
              <Button variant="outline" size="sm" onClick={() => navigate(`/messaging`)} className="gap-1">
                <MessageSquare className="h-4 w-4" /> Chat
              </Button>
            )}
            {!["completed","cancelled"].includes(task.status) && (
              <Button variant="destructive" size="sm" onClick={() => setCancelOpen(true)} className="gap-1">
                <XCircle className="h-4 w-4" /> Force Cancel
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: details */}
        <div className="lg:col-span-2 space-y-4">
          {/* Payment breakdown */}
          <div className="rounded-xl border bg-card p-4">
            <h3 className="font-semibold mb-3 flex items-center gap-2"><DollarSign className="h-4 w-4" /> Payment</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <div><p className="text-muted-foreground">Budget</p><p className="font-bold">{formatCurrency(task.budget_amount)}</p></div>
              <div><p className="text-muted-foreground">Escrow Held</p><p className="font-medium">{formatCurrency(task.escrow_amount)}</p></div>
              <div><p className="text-muted-foreground">Final Amount</p><p className="font-medium">{task.final_amount ? formatCurrency(task.final_amount) : "—"}</p></div>
              <div><p className="text-muted-foreground">Payment Status</p><StatusBadge status={task.payment_status} /></div>
            </div>
          </div>

          {/* Timeline */}
          {timeline.length > 0 && (
            <div className="rounded-xl border bg-card p-4">
              <h3 className="font-semibold mb-3 flex items-center gap-2"><Clock className="h-4 w-4" /> Timeline</h3>
              <div className="flex flex-wrap gap-6 text-sm">
                {timeline.map((t) => (
                  <div key={t.label}>
                    <p className="text-muted-foreground">{t.label}</p>
                    <p className="font-medium">{safe(t.date, "MMM d, yyyy h:mm a")}</p>
                  </div>
                ))}
              </div>
              {task.cancellation_reason && (
                <p className="text-sm text-red-600 dark:text-red-400 mt-2">Reason: {task.cancellation_reason}</p>
              )}
            </div>
          )}

          {/* Task details */}
          <div className="rounded-xl border bg-card p-4">
            <h3 className="font-semibold mb-3">Details</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              <div><p className="text-muted-foreground">Schedule</p><p>{task.is_flexible_schedule ? "Flexible" : safe(task.scheduled_at, "MMM d, yyyy h:mm a")}</p></div>
              {task.estimated_duration && <div><p className="text-muted-foreground">Duration</p><p>{task.estimated_duration}</p></div>}
              <div><p className="text-muted-foreground">Requires Tools</p><p className="flex items-center gap-1">{task.requires_tools ? <><Wrench className="h-3 w-3" /> Yes</> : "No"}</p></div>
              {task.tools_needed && <div className="col-span-2"><p className="text-muted-foreground">Tools Needed</p><p>{task.tools_needed}</p></div>}
              <div><p className="text-muted-foreground">Visibility</p><p className="capitalize">{task.visibility}</p></div>
            </div>
          </div>

          {/* Media */}
          {task.media.length > 0 && (
            <div className="rounded-xl border bg-card p-4">
              <h3 className="font-semibold mb-3">Media ({task.media.length})</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {task.media.map((m) => (
                  <StorageImage key={m.id} src={m.url} alt={m.media_type} className="w-full h-32 object-cover rounded-lg" />
                ))}
              </div>
            </div>
          )}

          {/* Offers */}
          <div className="rounded-xl border bg-card p-4">
            <h3 className="font-semibold mb-3">Offers ({task.offers.length})</h3>
            {task.offers.length === 0 ? <EmptyState title="No offers" description="No one has made an offer yet." /> : (
              <div className="space-y-2">
                {task.offers.map((o: TaskOffer) => (
                  <div key={o.id} className="flex items-center gap-3 p-3 rounded-lg border">
                    <Avatar className="h-8 w-8">
                      {o.tasker_image && <AvatarImage src={o.tasker_image} />}
                      <AvatarFallback className="text-xs">{getInitials(o.tasker_name)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <button className="text-sm font-medium text-primary hover:underline" onClick={() => navigate(`/users/${o.tasker_id}`)}>{o.tasker_name}</button>
                        {o.tasker_rating > 0 && <span className="flex items-center gap-0.5 text-xs text-amber-600"><Star className="h-3 w-3 fill-amber-400" />{Number(o.tasker_rating).toFixed(1)}</span>}
                        <StatusBadge status={o.status} />
                      </div>
                      {o.message && <p className="text-xs text-muted-foreground truncate">{o.message}</p>}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold">{formatCurrency(o.offer_amount)}</p>
                      <p className="text-xs text-muted-foreground">{safe(o.created_at, "MMM d")}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Reports */}
          {task.reports.length > 0 && (
            <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-4">
              <h3 className="font-semibold mb-3 flex items-center gap-2 text-red-700 dark:text-red-400"><AlertTriangle className="h-4 w-4" /> Reports ({task.reports.length})</h3>
              <div className="space-y-2">
                {task.reports.map((r) => (
                  <div key={r.id} className="p-3 rounded-lg border border-red-200 dark:border-red-900 bg-white text-sm">
                    <div className="flex justify-between"><span className="font-medium">{r.reporter_name}</span><StatusBadge status={r.status} /></div>
                    <p className="text-muted-foreground mt-1">{r.reason}</p>
                    {r.details && <p className="text-xs text-muted-foreground mt-1">{r.details}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right sidebar: client + tasker cards */}
        <div className="space-y-4">
          <UserCard label="Client" user={task.client} onView={() => navigate(`/users/${task.client.id}`)} />
          {task.tasker && <UserCard label="Assigned Tasker" user={task.tasker} onView={() => navigate(`/users/${task.tasker!.id}`)} />}
        </div>
      </div>

      {/* Cancel dialog */}
      <ConfirmDialog open={cancelOpen} onOpenChange={setCancelOpen}
        title="Force Cancel Task" description="This will cancel the task. If escrow is held, use the refund edge function separately."
        confirmLabel="Cancel Task" variant="destructive" typeToConfirm="CANCEL"
        onConfirm={() => cancelMutation.mutateAsync({ taskId: task.id, reason: cancelReason })}
        loading={cancelMutation.isPending}
      >
        <div className="space-y-2"><Label>Reason</Label><Input value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Why is this task being cancelled?" /></div>
      </ConfirmDialog>
    </div>
  );
}

function UserCard({ label, user, onView }: { label: string; user: { id: string; full_name: string; profile_image: string | null; avg_rating: number; role: string }; onView: () => void }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="text-xs font-medium text-muted-foreground mb-3">{label}</p>
      <div className="flex items-center gap-3">
        <Avatar className="h-10 w-10">
          {user.profile_image && <AvatarImage src={user.profile_image} />}
          <AvatarFallback>{getInitials(user.full_name || "?")}</AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm">{user.full_name}</p>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <StatusBadge status={user.role} />
            {user.avg_rating > 0 && <span className="flex items-center gap-0.5"><Star className="h-3 w-3 fill-amber-400 text-amber-400" />{Number(user.avg_rating).toFixed(1)}</span>}
          </div>
        </div>
      </div>
      <Button variant="outline" size="sm" onClick={onView} className="w-full mt-3">View Profile</Button>
    </div>
  );
}
