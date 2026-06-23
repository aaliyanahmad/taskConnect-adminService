import { useState } from "react";
import { subDays } from "date-fns";
import {
  LayoutDashboard, DollarSign, Users, Store, ClipboardList,
  UserCheck, Grid3X3, MapPin, ShieldCheck, Headphones, UserPlus,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { DateRangePicker, type DateRange } from "@/components/DateRangePicker";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { ExecutiveOverview } from "./sections/ExecutiveOverview";
import { FinancialReports } from "./sections/FinancialReports";
import { UserReports } from "./sections/UserReports";
import { MarketplaceReports } from "./sections/MarketplaceReports";
import { TaskReports } from "./sections/TaskReports";
import { TaskerPerformance } from "./sections/TaskerPerformance";
import { CategoryIntelligence } from "./sections/CategoryIntelligence";
import { GeographicReports } from "./sections/GeographicReports";
import { VerificationReports } from "./sections/VerificationReports";
import { SupportReports } from "./sections/SupportReports";
import { ReferralReports } from "./sections/ReferralReports";

const DEFAULT_RANGE: DateRange = { from: subDays(new Date(), 30), to: new Date(), label: "Last 30 days" };

const SECTIONS = [
  { id: "executive", label: "Executive Overview", icon: LayoutDashboard },
  { id: "financial", label: "Financial", icon: DollarSign },
  { id: "users", label: "Users", icon: Users },
  { id: "marketplace", label: "Marketplace", icon: Store },
  { id: "tasks", label: "Tasks", icon: ClipboardList },
  { id: "taskers", label: "Tasker Performance", icon: UserCheck },
  { id: "categories", label: "Categories", icon: Grid3X3 },
  { id: "geographic", label: "Geographic", icon: MapPin },
  { id: "verification", label: "Verification", icon: ShieldCheck },
  { id: "support", label: "Support", icon: Headphones },
  { id: "referrals", label: "Referrals", icon: UserPlus },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

export function ReportsPage() {
  const [section, setSection] = useState<SectionId>("executive");
  const [dateRange, setDateRange] = useState<DateRange>(DEFAULT_RANGE);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports & Analytics"
        description="Production-grade platform intelligence"
        action={section !== "executive" ? <DateRangePicker value={dateRange} onChange={setDateRange} /> : undefined}
      />

      <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-4">
        {/* Section nav */}
        <ScrollArea className="lg:h-[calc(100vh-200px)]">
          <nav className="space-y-0.5 lg:pr-2">
            {SECTIONS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setSection(id)}
                className={cn(
                  "w-full flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors text-left",
                  section === id
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </button>
            ))}
          </nav>
        </ScrollArea>

        {/* Content */}
        <div className="min-w-0">
          {section === "executive" && <ExecutiveOverview />}
          {section === "financial" && <FinancialReports dateRange={dateRange} />}
          {section === "users" && <UserReports dateRange={dateRange} />}
          {section === "marketplace" && <MarketplaceReports dateRange={dateRange} />}
          {section === "tasks" && <TaskReports dateRange={dateRange} />}
          {section === "taskers" && <TaskerPerformance dateRange={dateRange} />}
          {section === "categories" && <CategoryIntelligence dateRange={dateRange} />}
          {section === "geographic" && <GeographicReports dateRange={dateRange} />}
          {section === "verification" && <VerificationReports dateRange={dateRange} />}
          {section === "support" && <SupportReports dateRange={dateRange} />}
          {section === "referrals" && <ReferralReports dateRange={dateRange} />}
        </div>
      </div>
    </div>
  );
}
