import { cn } from "@/lib/utils";
import { STATUS_COLOR_MAP } from "@/constants/enums";

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const colors = STATUS_COLOR_MAP[status] ?? {
    bg: "bg-gray-100",
    text: "text-gray-600",
  };

  const label = status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        colors.bg,
        colors.text,
        className
      )}
    >
      {label}
    </span>
  );
}
