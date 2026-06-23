import { useNavigate } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Star, ArrowRight } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { formatCurrency, getInitials } from "@/lib/utils";
import type { DateRange } from "@/components/DateRangePicker";
import { useUserAnalytics, type PowerUser } from "../useReports";

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return <div className="rounded-lg border bg-card p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="text-xl font-bold mt-1">{value}</p>{sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}</div>;
}

function FunnelStep({ label, value, total }: { label: string; value: number; total: number }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1"><p className="text-sm font-medium">{label}</p><p className="text-xs text-muted-foreground">{value.toLocaleString()}</p></div>
      <div className="w-32 h-3 bg-muted rounded-full overflow-hidden"><div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} /></div>
      <span className="text-sm font-bold w-12 text-right">{pct}%</span>
    </div>
  );
}

function UserCard({ user, metric, metricLabel, onClick }: { user: PowerUser; metric: number; metricLabel: string; onClick: () => void }) {
  return (
    <button className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 w-full text-left" onClick={onClick}>
      <Avatar className="h-8 w-8"><AvatarFallback className="text-xs">{getInitials(user.full_name || "?")}</AvatarFallback>{user.profile_image && <AvatarImage src={user.profile_image} />}</Avatar>
      <div className="flex-1 min-w-0"><p className="text-sm font-medium truncate">{user.full_name}</p><p className="text-xs text-muted-foreground flex items-center gap-1"><Star className="h-3 w-3 fill-amber-400 text-amber-400" />{Number(user.avg_rating).toFixed(1)}</p></div>
      <div className="text-right"><p className="text-sm font-bold">{typeof metric === "number" && metric > 999 ? formatCurrency(metric) : metric}</p><p className="text-xs text-muted-foreground">{metricLabel}</p></div>
    </button>
  );
}

export function UserReports({ dateRange }: { dateRange: DateRange }) {
  const navigate = useNavigate();
  const { data, isLoading } = useUserAnalytics(dateRange);
  if (isLoading) return <LoadingSkeleton variant="cards" />;
  if (!data) return null;
  const { growth: g, funnel: f, retention: r, power_users: pu } = data;

  return (
    <div className="space-y-6">
      {/* Growth Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Stat label="Total Users" value={g.total.toLocaleString()} />
        <Stat label="New Signups" value={g.new_signups.toLocaleString()} sub={`${g.new_clients} clients · ${g.new_taskers} taskers`} />
        <Stat label="Verified" value={g.verified.toLocaleString()} />
        <Stat label="Active (7d)" value={r.active_7d.toLocaleString()} />
        <Stat label="Inactive (30d)" value={r.inactive_30d.toLocaleString()} />
      </div>

      {/* Signups Chart */}
      {g.daily_signups.length > 0 && (
        <div className="rounded-xl border bg-card p-4">
          <h3 className="text-sm font-semibold mb-3">Daily Signups</h3>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={g.daily_signups.map((d) => ({ ...d, label: format(parseISO(d.day), "MMM d") }))}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip /><Legend />
              <Area type="monotone" dataKey="clients" stackId="1" stroke="#3b82f6" fill="#3b82f680" name="Clients" />
              <Area type="monotone" dataKey="taskers" stackId="1" stroke="#22c55e" fill="#22c55e80" name="Taskers" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Funnel + Retention side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border bg-card p-4">
          <h3 className="text-sm font-semibold mb-4">User Funnel</h3>
          <div className="space-y-3">
            <FunnelStep label="Signed Up" value={f.total_signups} total={f.total_signups} />
            <ArrowRight className="h-4 w-4 mx-auto text-muted-foreground" />
            <FunnelStep label="Added Phone" value={f.profile_with_phone} total={f.total_signups} />
            <ArrowRight className="h-4 w-4 mx-auto text-muted-foreground" />
            <FunnelStep label="KYC Submitted" value={f.kyc_submitted} total={f.total_signups} />
            <ArrowRight className="h-4 w-4 mx-auto text-muted-foreground" />
            <FunnelStep label="KYC Approved" value={f.kyc_approved} total={f.total_signups} />
            <ArrowRight className="h-4 w-4 mx-auto text-muted-foreground" />
            <FunnelStep label="Posted a Task" value={f.posted_task} total={f.total_signups} />
            <ArrowRight className="h-4 w-4 mx-auto text-muted-foreground" />
            <FunnelStep label="Completed a Task" value={f.completed_task} total={f.total_signups} />
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <h3 className="text-sm font-semibold mb-4">Retention</h3>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Active (1 day)" value={r.active_1d.toLocaleString()} />
            <Stat label="Active (7 days)" value={r.active_7d.toLocaleString()} />
            <Stat label="Active (30 days)" value={r.active_30d.toLocaleString()} />
            <Stat label="Inactive (30d)" value={r.inactive_30d.toLocaleString()} />
            <Stat label="Inactive (60d)" value={r.inactive_60d.toLocaleString()} />
            <Stat label="Inactive (90d)" value={r.inactive_90d.toLocaleString()} />
          </div>
        </div>
      </div>

      {/* Power Users */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-xl border bg-card p-4">
          <h3 className="text-sm font-semibold mb-3">Top Clients</h3>
          {pu.top_clients.map((u) => <UserCard key={u.id} user={u} metric={u.total_tasks_posted ?? 0} metricLabel="posted" onClick={() => navigate(`/users/${u.id}`)} />)}
        </div>
        <div className="rounded-xl border bg-card p-4">
          <h3 className="text-sm font-semibold mb-3">Top Taskers</h3>
          {pu.top_taskers.map((u) => <UserCard key={u.id} user={u} metric={u.total_tasks_done ?? 0} metricLabel="completed" onClick={() => navigate(`/users/${u.id}`)} />)}
        </div>
        <div className="rounded-xl border bg-card p-4">
          <h3 className="text-sm font-semibold mb-3">Highest Earners</h3>
          {pu.highest_earners.map((u) => <UserCard key={u.id} user={u} metric={u.total_earned ?? 0} metricLabel="earned" onClick={() => navigate(`/users/${u.id}`)} />)}
        </div>
      </div>
    </div>
  );
}
