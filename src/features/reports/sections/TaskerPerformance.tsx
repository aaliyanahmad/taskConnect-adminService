import { useNavigate } from "react-router-dom";
import { Star, AlertTriangle, Trophy, Download } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/StatusBadge";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { formatCurrency, getInitials, cn } from "@/lib/utils";
import type { DateRange } from "@/components/DateRangePicker";
import { useTaskerAnalytics, exportCsv } from "../useReports";

function Stat({ label, value }: { label: string; value: string | number }) {
  return <div className="rounded-lg border bg-card p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="text-xl font-bold mt-1">{value}</p></div>;
}

const BADGES = [
  { min: 0, label: "Top Performer", color: "bg-amber-100 text-amber-800" },
  { min: 3, label: "Reliable", color: "bg-green-100 text-green-800" },
  { min: 6, label: "Active", color: "bg-blue-100 text-blue-800" },
];

export function TaskerPerformance({ dateRange }: { dateRange: DateRange }) {
  const navigate = useNavigate();
  const { data, isLoading } = useTaskerAnalytics(dateRange);
  if (isLoading) return <LoadingSkeleton rows={8} />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Active Taskers" value={data.summary.total_active_taskers} />
        <Stat label="Avg Tasks/Tasker" value={data.summary.avg_tasks_per_tasker} />
        <Stat label="Platform Avg Rating" value={Number(data.summary.avg_rating).toFixed(2)} />
      </div>

      {/* Leaderboard */}
      <div className="rounded-xl border bg-card p-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-sm font-semibold flex items-center gap-2"><Trophy className="h-4 w-4 text-amber-500" /> Tasker Leaderboard</h3>
          <Button variant="ghost" size="sm" onClick={() => exportCsv("tasker-leaderboard", ["Rank","Name","Tasks","Rating","Earned","Completion%","Offer Accept%","Avg Hrs"],
            data.leaderboard.map((t, i) => [i+1, t.full_name, t.tasks_completed, Number(t.avg_rating).toFixed(1), t.total_earned, t.completion_rate, t.offer_acceptance_rate, t.avg_completion_hrs])
          )} className="gap-1"><Download className="h-3 w-3" /></Button>
        </div>
        {data.leaderboard.length === 0 ? <EmptyState title="No data" /> : (
          <div className="space-y-1">
            {data.leaderboard.map((t, i) => (
              <div key={t.id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer" onClick={() => navigate(`/users/${t.id}`)}>
                <span className={cn("text-lg font-black w-8 text-center", i < 3 ? "text-amber-500" : "text-muted-foreground")}>#{i + 1}</span>
                <Avatar className="h-9 w-9">{t.profile_image && <AvatarImage src={t.profile_image} />}<AvatarFallback className="text-xs">{getInitials(t.full_name)}</AvatarFallback></Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold truncate">{t.full_name}</p>
                    {i < 3 && <span className={cn("text-[10px] font-bold px-1.5 py-0.5 rounded-full", BADGES[i]?.color)}>{BADGES[i]?.label}</span>}
                  </div>
                  <div className="flex gap-3 text-xs text-muted-foreground mt-0.5">
                    <span className="flex items-center gap-0.5"><Star className="h-3 w-3 fill-amber-400 text-amber-400" />{Number(t.avg_rating).toFixed(1)}</span>
                    <span>Accept: {t.offer_acceptance_rate}%</span>
                    <span>Complete: {t.completion_rate}%</span>
                    <span>Avg: {t.avg_completion_hrs}h</span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold">{t.tasks_completed} tasks</p>
                  <p className="text-xs text-muted-foreground">{formatCurrency(t.total_earned)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Risk Indicators */}
      {data.risk_indicators.length > 0 && (
        <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30/30 p-4">
          <h3 className="text-sm font-semibold flex items-center gap-2 mb-3"><AlertTriangle className="h-4 w-4 text-red-500" /> Risk Indicators</h3>
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b"><th className="text-left p-2">Tasker</th><th className="text-right p-2">Rating</th><th className="text-right p-2">Reviews</th><th className="text-right p-2">Cancellations</th><th className="text-right p-2">Rejections</th><th className="p-2">Status</th></tr></thead>
              <tbody>{data.risk_indicators.map((t) => (
                <tr key={t.id} className="border-b last:border-0 cursor-pointer hover:bg-red-50 dark:bg-red-950/30" onClick={() => navigate(`/users/${t.id}`)}>
                  <td className="p-2 flex items-center gap-2"><Avatar className="h-6 w-6">{t.profile_image && <AvatarImage src={t.profile_image} />}<AvatarFallback className="text-[10px]">{getInitials(t.full_name)}</AvatarFallback></Avatar>{t.full_name}</td>
                  <td className="p-2 text-right"><span className="flex items-center justify-end gap-0.5"><Star className="h-3 w-3 fill-amber-400 text-amber-400" />{Number(t.avg_rating).toFixed(1)}</span></td>
                  <td className="p-2 text-right">{t.total_reviews}</td>
                  <td className="p-2 text-right text-red-600 dark:text-red-400 font-medium">{t.cancellations}</td>
                  <td className="p-2 text-right text-red-600 dark:text-red-400">{t.rejections}</td>
                  <td className="p-2"><StatusBadge status={t.account_status} /></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
