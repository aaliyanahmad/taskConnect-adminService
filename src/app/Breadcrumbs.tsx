import { Link, useLocation } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";
import { cn } from "@/lib/utils";

const labelMap: Record<string, string> = {
  users: "Users",
  verification: "Verification Queue",
  reports: "Blocked / Reports",
  tasks: "Tasks",
  map: "Live Map",
  categories: "Categories",
  offers: "Offers & Bidding",
  finance: "Finance",
  wallets: "Wallets",
  transactions: "Transactions",
  withdrawals: "Withdrawals",
  "payment-methods": "Payment Methods",
  reviews: "Reviews & Ratings",
  messaging: "Messaging Oversight",
  notifications: "Notifications",
  promotions: "Promotions",
  referrals: "Referrals",
  support: "Support Tickets",
  "reports-analytics": "Reports & Analytics",
  "audit-log": "Audit Log",
  settings: "Settings",
  config: "App Config",
  faqs: "FAQs",
  team: "Admin Team",
};

export function Breadcrumbs() {
  const location = useLocation();
  const segments = location.pathname.split("/").filter(Boolean);

  if (segments.length === 0) return null;

  return (
    <nav className="flex items-center gap-1 text-sm text-muted-foreground px-4 lg:px-6 py-2">
      <Link to="/" className="hover:text-foreground transition-colors">
        <Home className="h-3.5 w-3.5" />
      </Link>
      {segments.map((segment, index) => {
        const path = "/" + segments.slice(0, index + 1).join("/");
        const isLast = index === segments.length - 1;
        const label = labelMap[segment] || segment.charAt(0).toUpperCase() + segment.slice(1);

        return (
          <span key={path} className="flex items-center gap-1">
            <ChevronRight className="h-3 w-3" />
            {isLast ? (
              <span className={cn("font-medium text-foreground")}>{label}</span>
            ) : (
              <Link to={path} className="hover:text-foreground transition-colors">
                {label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
