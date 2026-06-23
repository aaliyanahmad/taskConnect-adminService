import { useNavigate } from "react-router-dom";
import {
  Users,
  ShieldCheck,
  ClipboardList,
  Banknote,
  ArrowDownToLine,
  Headphones,
} from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { formatCurrency } from "@/lib/utils";
import type { DashboardStats } from "./useDashboardData";
import { calcDelta } from "./useDashboardData";

interface KpiCardsProps {
  stats: DashboardStats | undefined;
  loading: boolean;
}

export function KpiCards({ stats, loading }: KpiCardsProps) {
  const navigate = useNavigate();

  if (loading || !stats) return <LoadingSkeleton variant="cards" />;

  const usersDelta = calcDelta(stats.new_users_period, stats.prev_new_users);
  const tasksDelta = calcDelta(stats.tasks_period, stats.prev_tasks);
  const gmvDelta = calcDelta(stats.gmv_period, stats.prev_gmv);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      <StatCard
        label="Total Users"
        value={stats.total_users.toLocaleString()}
        icon={Users}
        delta={usersDelta}
        deltaLabel={`${stats.new_users_today} today`}
        glass
      />
      <div
        className="cursor-pointer"
        onClick={() => navigate("/users/verification")}
      >
        <StatCard
          label="KYC Status"
          value={`${stats.verified_taskers} verified`}
          icon={ShieldCheck}
          deltaLabel={`${stats.pending_kyc} pending`}
          className="hover:ring-2 hover:ring-primary/20 transition-shadow"
          glass
        />
      </div>
      <StatCard
        label="Active Tasks"
        value={stats.active_tasks.toLocaleString()}
        icon={ClipboardList}
        delta={tasksDelta}
        deltaLabel="vs prev period"
        glass
      />
      <StatCard
        label="GMV"
        value={formatCurrency(stats.gmv_period)}
        icon={Banknote}
        delta={gmvDelta}
        deltaLabel={`${formatCurrency(stats.total_escrowed)} held`}
        glass
      />
      <div
        className="cursor-pointer"
        onClick={() => navigate("/finance/withdrawals")}
      >
        <StatCard
          label="Pending Withdrawals"
          value={stats.pending_withdrawals_count.toString()}
          icon={ArrowDownToLine}
          deltaLabel={formatCurrency(stats.pending_withdrawals_amount)}
          className="hover:ring-2 hover:ring-primary/20 transition-shadow"
          glass
        />
      </div>
      <StatCard
        label="Open Tickets"
        value={stats.open_tickets.toString()}
        icon={Headphones}
        deltaLabel={`${stats.tickets_high} high priority`}
        glass
      />
    </div>
  );
}
