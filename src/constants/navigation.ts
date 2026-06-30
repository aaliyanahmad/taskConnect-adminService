import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  AlertTriangle,
  ClipboardList,
  Map,
  Grid3X3,
  HandCoins,
  Wallet,
  ArrowLeftRight,
  ArrowDownToLine,
  CreditCard,
  Star,
  MessageSquare,
  Bell,
  Gift,
  UserPlus,
  Headphones,
  BarChart3,
  ScrollText,
  ListTree,
  Wrench,
  HelpCircle,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import type { AdminRole } from "@/types/admin";

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  roles?: AdminRole[];
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const navigation: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", path: "/", icon: LayoutDashboard },
    ],
  },
  {
    label: "Users",
    items: [
      { label: "All Users", path: "/users", icon: Users },
      { label: "Verification Queue", path: "/users/verification", icon: ShieldCheck },
      { label: "Blocked / Reports", path: "/users/reports", icon: AlertTriangle },
    ],
  },
  {
    label: "Tasks",
    items: [
      { label: "All Tasks", path: "/tasks", icon: ClipboardList },
      { label: "Live Map", path: "/tasks/map", icon: Map },
      { label: "Categories", path: "/tasks/categories", icon: Grid3X3 },
    ],
  },
  {
    label: "Offers",
    items: [
      { label: "Offers & Bidding", path: "/offers", icon: HandCoins },
    ],
  },
  {
    label: "Finance",
    items: [
      { label: "Wallets", path: "/finance/wallets", icon: Wallet, roles: ["super_admin", "admin", "finance"] },
      { label: "Transactions", path: "/finance/transactions", icon: ArrowLeftRight, roles: ["super_admin", "admin", "finance"] },
      { label: "Withdrawals", path: "/finance/withdrawals", icon: ArrowDownToLine, roles: ["super_admin", "admin", "finance"] },
      { label: "Payment Methods", path: "/finance/payment-methods", icon: CreditCard, roles: ["super_admin", "admin", "finance"] },
    ],
  },
  {
    label: "Engagement",
    items: [
      { label: "Reviews & Ratings", path: "/reviews", icon: Star },
      { label: "Messaging Oversight", path: "/messaging", icon: MessageSquare },
      { label: "Notifications", path: "/notifications", icon: Bell },
      { label: "Promotions", path: "/promotions", icon: Gift },
      { label: "Referrals", path: "/referrals", icon: UserPlus },
    ],
  },
  {
    label: "Support",
    items: [
      { label: "Support Tickets", path: "/support", icon: Headphones },
    ],
  },
  {
    label: "Intelligence",
    items: [
      { label: "Reports & Analytics", path: "/reports", icon: BarChart3 },
      { label: "App Logs", path: "/app-logs", icon: ListTree },
      { label: "Audit Log", path: "/audit-log", icon: ScrollText, roles: ["super_admin", "admin"] },
    ],
  },
  {
    label: "Settings",
    items: [
      { label: "App Config", path: "/settings/config", icon: Wrench, roles: ["super_admin", "admin"] },
      { label: "FAQs", path: "/settings/faqs", icon: HelpCircle },
      { label: "Admin Team", path: "/settings/team", icon: UsersRound, roles: ["super_admin"] },
    ],
  },
];
