import { format, parseISO } from "date-fns";
import { Star, Flag, FlagOff, ArrowUpRight, ArrowDownLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { useUserReviews, useToggleReviewFlag, type UserReviewRow } from "../useUsers";

export function UserReviewsTab({ userId }: { userId: string }) {
  const { data, isLoading } = useUserReviews(userId);
  const flagMutation = useToggleReviewFlag();

  if (isLoading) return <LoadingSkeleton rows={4} />;
  if (!data || data.length === 0) return <EmptyState title="No reviews" description="This user has no reviews yet." />;

  return (
    <div className="space-y-3 pt-2">
      {data.map((r: UserReviewRow) => (
        <div key={r.id} className={`rounded-xl border bg-card p-4 ${r.is_flagged ? "border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30" : ""}`}>
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                {r.direction === "given" ? (
                  <span className="flex items-center gap-1 text-xs font-medium text-blue-600"><ArrowUpRight className="h-3 w-3" />Given</span>
                ) : (
                  <span className="flex items-center gap-1 text-xs font-medium text-green-600 dark:text-green-400"><ArrowDownLeft className="h-3 w-3" />Received</span>
                )}
                <span className="flex items-center gap-0.5 text-amber-500">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className={`h-3 w-3 ${i < r.rating ? "fill-amber-400" : "fill-muted stroke-muted-foreground/30"}`} />
                  ))}
                </span>
                <span className="text-xs text-muted-foreground">{r.reviewer_role}</span>
                {r.is_flagged && <span className="text-xs font-medium text-red-600 dark:text-red-400">Flagged</span>}
              </div>
              <p className="text-sm">{r.comment || <span className="text-muted-foreground italic">No comment</span>}</p>
              <div className="flex gap-3 text-xs text-muted-foreground">
                <span>Task: {r.task_title}</span>
                <span>{r.direction === "given" ? `To: ${r.reviewee_name}` : `By: ${r.reviewer_name}`}</span>
                <span>{format(parseISO(r.created_at), "MMM d, yyyy")}</span>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0"
              onClick={() => flagMutation.mutate({ reviewId: r.id, flagged: !r.is_flagged, reason: r.is_flagged ? undefined : "Flagged by admin" })}
              disabled={flagMutation.isPending}
            >
              {r.is_flagged ? <FlagOff className="h-4 w-4 text-muted-foreground" /> : <Flag className="h-4 w-4 text-red-500" />}
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
