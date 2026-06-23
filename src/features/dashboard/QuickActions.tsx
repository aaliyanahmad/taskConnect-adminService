import { useNavigate } from "react-router-dom";
import { ShieldCheck, ArrowDownToLine, Headphones } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DashboardStats } from "./useDashboardData";

interface Props {
  stats: DashboardStats | undefined;
}

export function QuickActions({ stats }: Props) {
  const navigate = useNavigate();

  const actions = [
    {
      label: "Review KYC Queue",
      count: stats?.pending_kyc ?? 0,
      icon: ShieldCheck,
      path: "/users/verification",
      color: "text-amber-600",
    },
    {
      label: "Review Withdrawals",
      count: stats?.pending_withdrawals_count ?? 0,
      icon: ArrowDownToLine,
      path: "/finance/withdrawals",
      color: "text-orange-600",
    },
    {
      label: "Open Tickets",
      count: stats?.open_tickets ?? 0,
      icon: Headphones,
      path: "/support",
      color: "text-teal-600",
    },
  ];

  return (
    <div className="rounded-xl border bg-card p-4">
      <h3 className="font-semibold mb-4">Quick Actions</h3>
      <div className="space-y-2">
        {actions.map((action) => (
          <Button
            key={action.path}
            variant="outline"
            className="w-full justify-between h-auto py-3"
            onClick={() => navigate(action.path)}
          >
            <div className="flex items-center gap-3">
              <action.icon className={`h-4 w-4 ${action.color}`} />
              <span>{action.label}</span>
            </div>
            {action.count > 0 && (
              <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                {action.count}
              </span>
            )}
          </Button>
        ))}
      </div>
    </div>
  );
}
