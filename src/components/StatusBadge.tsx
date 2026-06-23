import { cn } from "@/lib/utils";
import { STATUS_COLOR_MAP } from "@/constants/enums";

interface StatusBadgeProps {
  status: string;
  className?: string;
}

const fallback = {
  bg: "bg-gray-100 dark:bg-gray-800/50",
  text: "text-gray-600 dark:text-gray-400",
  dot: "bg-gray-400",
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const colors = STATUS_COLOR_MAP[status] ?? fallback;
  const label = status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        colors.bg,
        colors.text,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", colors.dot)} />
      {label}
    </span>
  );
}
