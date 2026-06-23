import { useNavigate } from "react-router-dom";
import { Download } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { formatCurrency, getInitials } from "@/lib/utils";
import type { DateRange } from "@/components/DateRangePicker";
import { useReferralAnalytics, exportCsv } from "../useReports";

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return <div className="rounded-lg border bg-card p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="text-xl font-bold mt-1">{value}</p>{sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}</div>;
}

export function ReferralReports({ dateRange }: { dateRange: DateRange }) {
  const navigate = useNavigate();
  const { data, isLoading } = useReferralAnalytics(dateRange);
  if (isLoading) return <LoadingSkeleton variant="cards" />;
  if (!data) return null;
  const o = data.overview;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Stat label="Total Referrals" value={o.total_referrals} />
        <Stat label="Completed" value={o.completed} />
        <Stat label="Pending" value={o.pending} />
        <Stat label="Conversion" value={`${o.conversion_rate}%`} />
        <Stat label="Rewards Paid" value={formatCurrency(o.total_rewards)} />
      </div>

      <div className="rounded-xl border bg-card p-4">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-sm font-semibold">Top Referrers</h3>
          {data.top_referrers.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => exportCsv("top-referrers", ["Name","Referrals","Rewards"],
              data.top_referrers.map((r) => [r.full_name, r.referrals, r.rewards]))} className="gap-1"><Download className="h-3 w-3" /></Button>
          )}
        </div>
        {data.top_referrers.length === 0 ? <EmptyState title="No referrals" /> : (
          <div className="space-y-1">
            {data.top_referrers.map((r, i) => (
              <div key={r.id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-muted/50 cursor-pointer" onClick={() => navigate(`/users/${r.id}`)}>
                <span className="text-lg font-black w-8 text-center text-muted-foreground">#{i + 1}</span>
                <Avatar className="h-8 w-8">{r.profile_image && <AvatarImage src={r.profile_image} />}<AvatarFallback className="text-xs">{getInitials(r.full_name)}</AvatarFallback></Avatar>
                <div className="flex-1"><p className="text-sm font-medium">{r.full_name}</p></div>
                <div className="text-right"><p className="text-sm font-bold">{r.referrals} referrals</p><p className="text-xs text-muted-foreground">{formatCurrency(r.rewards)} earned</p></div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
