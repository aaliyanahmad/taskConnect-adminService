import { type LucideIcon, TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  delta?: number;
  deltaLabel?: string;
  className?: string;
  glass?: boolean;
}

export function StatCard({ label, value, icon: Icon, delta, deltaLabel, className, glass }: StatCardProps) {
  const isPositive = delta !== undefined && delta >= 0;

  return (
    <div
      className={cn(
        "rounded-xl border p-4 shadow-sm transition-shadow",
        glass ? "glass-card" : "bg-card",
        className
      )}
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <div className={cn(
          "flex h-8 w-8 items-center justify-center rounded-lg",
          glass ? "bg-primary/10" : "bg-muted"
        )}>
          <Icon className={cn("h-4 w-4", glass ? "text-primary" : "text-muted-foreground")} />
        </div>
      </div>
      <div className="mt-2">
        <p className="text-2xl font-bold tracking-tight">{value}</p>
        {delta !== undefined && (
          <div className="flex items-center gap-1 mt-1">
            {isPositive ? (
              <TrendingUp className="h-3 w-3 text-emerald-500" />
            ) : (
              <TrendingDown className="h-3 w-3 text-red-500" />
            )}
            <span
              className={cn(
                "text-xs font-medium",
                isPositive ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
              )}
            >
              {isPositive ? "+" : ""}
              {delta}%
            </span>
            {deltaLabel && (
              <span className="text-xs text-muted-foreground">{deltaLabel}</span>
            )}
          </div>
        )}
        {delta === undefined && deltaLabel && (
          <p className="text-xs text-muted-foreground mt-1">{deltaLabel}</p>
        )}
      </div>
    </div>
  );
}
