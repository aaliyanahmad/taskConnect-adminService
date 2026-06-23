import { useState } from "react";
import { format, subDays } from "date-fns";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface DateRange {
  from: Date;
  to: Date;
  label: string;
}

const presets: { label: string; days: number }[] = [
  { label: "Last 7 days", days: 7 },
  { label: "Last 14 days", days: 14 },
  { label: "Last 30 days", days: 30 },
  { label: "Last 90 days", days: 90 },
];

interface DateRangePickerProps {
  value?: DateRange;
  onChange: (range: DateRange) => void;
}

export function DateRangePicker({ value, onChange }: DateRangePickerProps) {
  const [selected] = useState<DateRange>(
    value ?? {
      from: subDays(new Date(), 30),
      to: new Date(),
      label: "Last 30 days",
    }
  );

  const handlePreset = (preset: { label: string; days: number }) => {
    const range: DateRange = {
      from: subDays(new Date(), preset.days),
      to: new Date(),
      label: preset.label,
    };
    onChange(range);
  };

  const displayRange = value ?? selected;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <CalendarDays className="h-3.5 w-3.5" />
          <span>
            {displayRange.label ||
              `${format(displayRange.from, "MMM d")} - ${format(displayRange.to, "MMM d, yyyy")}`}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {presets.map((preset) => (
          <DropdownMenuItem key={preset.label} onClick={() => handlePreset(preset)}>
            {preset.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
