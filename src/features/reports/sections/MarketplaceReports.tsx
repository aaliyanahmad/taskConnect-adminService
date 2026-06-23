import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import type { DateRange } from "@/components/DateRangePicker";
import { useMarketplaceAnalytics } from "../useReports";

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return <div className="rounded-lg border bg-card p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="text-xl font-bold mt-1">{value}</p>{sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}</div>;
}

function FunnelBar({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="flex items-center gap-3"><span className="text-sm w-32 shrink-0 truncate">{label}</span>
      <div className="flex-1 h-6 bg-muted rounded-full overflow-hidden"><div className="h-full bg-primary/80 rounded-full transition-all flex items-center justify-end pr-2" style={{ width: `${Math.max(pct, 8)}%` }}><span className="text-[10px] font-bold text-white">{value}</span></div></div>
      <span className="text-xs text-muted-foreground w-12 text-right">{pct > 0 ? `${pct.toFixed(0)}%` : "—"}</span>
    </div>
  );
}

export function MarketplaceReports({ dateRange }: { dateRange: DateRange }) {
  const { data, isLoading } = useMarketplaceAnalytics(dateRange);
  if (isLoading) return <LoadingSkeleton variant="cards" />;
  if (!data) return null;
  const { task_funnel: tf, offer_health: oh, kpis } = data;

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label="Success Rate" value={`${kpis.task_success_rate}%`} />
        <Stat label="Assignment Rate" value={`${kpis.assignment_rate}%`} />
        <Stat label="Cancellation Rate" value={`${kpis.cancellation_rate}%`} />
        <Stat label="Avg Completion Time" value={`${kpis.avg_completion_time_hrs}h`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Task Funnel */}
        <div className="rounded-xl border bg-card p-4">
          <h3 className="text-sm font-semibold mb-4">Marketplace Funnel</h3>
          <div className="space-y-2">
            <FunnelBar label="Task Posted" value={tf.posted} max={tf.posted} />
            <FunnelBar label="Received Offer" value={tf.received_offer} max={tf.posted} />
            <FunnelBar label="Offer Accepted" value={tf.offer_accepted} max={tf.posted} />
            <FunnelBar label="Assigned" value={tf.assigned} max={tf.posted} />
            <FunnelBar label="Started" value={tf.started} max={tf.posted} />
            <FunnelBar label="Completed" value={tf.completed} max={tf.posted} />
            <FunnelBar label="Reviewed" value={tf.reviewed} max={tf.posted} />
          </div>
        </div>

        {/* Offer Health */}
        <div className="rounded-xl border bg-card p-4">
          <h3 className="text-sm font-semibold mb-4">Offer Health</h3>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Total Offers" value={oh.total_offers.toLocaleString()} />
            <Stat label="Acceptance Rate" value={`${oh.acceptance_rate}%`} />
            <Stat label="Avg Offers/Task" value={oh.avg_offers_per_task} />
            <Stat label="Avg Offer/Budget" value={`${oh.avg_offer_to_budget}%`} sub={Number(oh.avg_offer_to_budget) > 100 ? "overbidding" : Number(oh.avg_offer_to_budget) < 80 ? "lowballing" : "healthy"} />
            <Stat label="Time to 1st Offer" value={`${oh.avg_time_to_first_offer_hrs}h`} />
          </div>
        </div>
      </div>
    </div>
  );
}
