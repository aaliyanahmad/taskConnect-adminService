import { formatDistanceToNow, parseISO } from "date-fns";
import {
  UserPlus,
  ClipboardList,
  ShieldCheck,
  ArrowDownToLine,
  Headphones,
  AlertTriangle,
  type LucideIcon,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import type { ActivityEvent } from "./useDashboardData";

interface Props {
  data: ActivityEvent[] | undefined;
  loading: boolean;
}

const EVENT_CONFIG: Record<string, { icon: LucideIcon; color: string; label: string }> = {
  new_user:              { icon: UserPlus,        color: "text-blue-500",   label: "New user" },
  new_task:              { icon: ClipboardList,    color: "text-indigo-500", label: "Task posted" },
  kyc_submitted:         { icon: ShieldCheck,      color: "text-amber-500",  label: "KYC submitted" },
  withdrawal_requested:  { icon: ArrowDownToLine,  color: "text-orange-500", label: "Withdrawal" },
  support_ticket:        { icon: Headphones,       color: "text-teal-500",   label: "Support ticket" },
  task_reported:         { icon: AlertTriangle,    color: "text-red-500",    label: "Task reported" },
};

export function ActivityFeed({ data, loading }: Props) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-semibold">Recent Activity</h3>
        <Button variant="ghost" size="sm" asChild>
          <Link to="/app-logs">View all</Link>
        </Button>
      </div>
      <ScrollArea className="h-[400px]">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-start gap-3">
                <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                <div className="space-y-1 flex-1">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : !data || data.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No recent activity.</p>
        ) : (
          <div className="space-y-1">
            {data.map((event) => {
              const config = EVENT_CONFIG[event.event_type] ?? EVENT_CONFIG.new_task;
              const Icon = config.icon;
              return (
                <div
                  key={`${event.event_type}-${event.event_id}`}
                  className="flex items-start gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className={`mt-0.5 shrink-0 ${config.color}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      <span className="text-muted-foreground">{config.label}:</span>{" "}
                      {event.title ?? "—"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {event.subtitle && <span className="mr-2">{event.subtitle}</span>}
                      {formatDistanceToNow(parseISO(event.created_at), { addSuffix: true })}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
