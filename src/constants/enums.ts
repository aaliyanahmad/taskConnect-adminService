export const TASK_STATUS = [
  "open",
  "assigned",
  "in_progress",
  "completed",
  "cancelled",
  "disputed",
] as const;
export type TaskStatus = (typeof TASK_STATUS)[number];

export const OFFER_STATUS = [
  "pending",
  "accepted",
  "rejected",
  "withdrawn",
  "completed",
] as const;
export type OfferStatus = (typeof OFFER_STATUS)[number];

export const VERIFICATION_STATUS = [
  "not_submitted",
  "pending",
  "approved",
  "rejected",
] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUS)[number];

export const WITHDRAWAL_STATUS = [
  "PENDING",
  "APPROVED",
  "REJECTED",
] as const;
export type WithdrawalStatus = (typeof WITHDRAWAL_STATUS)[number];

export const TRANSACTION_TYPE = [
  "deposit",
  "withdrawal",
  "escrow_hold",
  "escrow_release",
  "refund",
  "platform_fee",
  "referral_bonus",
  "adjustment",
] as const;
export type TransactionType = (typeof TRANSACTION_TYPE)[number];

export const ACCOUNT_STATUS = [
  "active",
  "suspended",
  "banned",
] as const;
export type AccountStatus = (typeof ACCOUNT_STATUS)[number];

export const SUPPORT_TICKET_STATUS = [
  "open",
  "in_progress",
  "resolved",
  "closed",
] as const;
export type SupportTicketStatus = (typeof SUPPORT_TICKET_STATUS)[number];

export const TASK_REPORT_STATUS = [
  "open",
  "reviewed",
  "dismissed",
] as const;
export type TaskReportStatus = (typeof TASK_REPORT_STATUS)[number];

export const ADMIN_ROLES = [
  "super_admin",
  "admin",
  "support_agent",
  "finance",
  "viewer",
] as const;

export const STATUS_COLOR_MAP: Record<string, { bg: string; text: string; dot: string }> = {
  // Green = good / completed / approved / active
  completed: { bg: "bg-emerald-100 dark:bg-emerald-950/50", text: "text-emerald-700 dark:text-emerald-400", dot: "bg-emerald-500" },
  accepted: { bg: "bg-emerald-100 dark:bg-emerald-950/50", text: "text-emerald-700 dark:text-emerald-400", dot: "bg-emerald-500" },
  approved: { bg: "bg-emerald-100 dark:bg-emerald-950/50", text: "text-emerald-700 dark:text-emerald-400", dot: "bg-emerald-500" },
  APPROVED: { bg: "bg-emerald-100 dark:bg-emerald-950/50", text: "text-emerald-700 dark:text-emerald-400", dot: "bg-emerald-500" },
  active: { bg: "bg-emerald-100 dark:bg-emerald-950/50", text: "text-emerald-700 dark:text-emerald-400", dot: "bg-emerald-500" },
  resolved: { bg: "bg-emerald-100 dark:bg-emerald-950/50", text: "text-emerald-700 dark:text-emerald-400", dot: "bg-emerald-500" },

  // Blue = in-progress / pending-review / open
  open: { bg: "bg-blue-100 dark:bg-blue-950/50", text: "text-blue-700 dark:text-blue-400", dot: "bg-blue-500" },
  in_progress: { bg: "bg-blue-100 dark:bg-blue-950/50", text: "text-blue-700 dark:text-blue-400", dot: "bg-blue-500" },
  assigned: { bg: "bg-indigo-100 dark:bg-indigo-950/50", text: "text-indigo-700 dark:text-indigo-400", dot: "bg-indigo-500" },
  reviewed: { bg: "bg-blue-100 dark:bg-blue-950/50", text: "text-blue-700 dark:text-blue-400", dot: "bg-blue-500" },

  // Orange = urgent / action-needed / pending
  pending: { bg: "bg-orange-100 dark:bg-orange-950/50", text: "text-orange-700 dark:text-orange-400", dot: "bg-orange-500" },
  PENDING: { bg: "bg-orange-100 dark:bg-orange-950/50", text: "text-orange-700 dark:text-orange-400", dot: "bg-orange-500" },
  suspended: { bg: "bg-orange-100 dark:bg-orange-950/50", text: "text-orange-700 dark:text-orange-400", dot: "bg-orange-500" },

  // Red = cancelled / rejected / banned / disputed
  cancelled: { bg: "bg-red-100 dark:bg-red-950/50", text: "text-red-700 dark:text-red-400", dot: "bg-red-500" },
  rejected: { bg: "bg-red-100 dark:bg-red-950/50", text: "text-red-700 dark:text-red-400", dot: "bg-red-500" },
  REJECTED: { bg: "bg-red-100 dark:bg-red-950/50", text: "text-red-700 dark:text-red-400", dot: "bg-red-500" },
  banned: { bg: "bg-red-100 dark:bg-red-950/50", text: "text-red-700 dark:text-red-400", dot: "bg-red-500" },
  disputed: { bg: "bg-red-100 dark:bg-red-950/50", text: "text-red-700 dark:text-red-400", dot: "bg-red-500" },

  // Gray = inactive / closed / withdrawn / not submitted
  withdrawn: { bg: "bg-gray-100 dark:bg-gray-800/50", text: "text-gray-600 dark:text-gray-400", dot: "bg-gray-400" },
  closed: { bg: "bg-gray-100 dark:bg-gray-800/50", text: "text-gray-600 dark:text-gray-400", dot: "bg-gray-400" },
  dismissed: { bg: "bg-gray-100 dark:bg-gray-800/50", text: "text-gray-500 dark:text-gray-400", dot: "bg-gray-400" },
  not_submitted: { bg: "bg-gray-100 dark:bg-gray-800/50", text: "text-gray-500 dark:text-gray-400", dot: "bg-gray-400" },

  // Admin roles
  super_admin: { bg: "bg-purple-100 dark:bg-purple-950/50", text: "text-purple-700 dark:text-purple-400", dot: "bg-purple-500" },
  admin: { bg: "bg-blue-100 dark:bg-blue-950/50", text: "text-blue-700 dark:text-blue-400", dot: "bg-blue-500" },
  support_agent: { bg: "bg-teal-100 dark:bg-teal-950/50", text: "text-teal-700 dark:text-teal-400", dot: "bg-teal-500" },
  finance: { bg: "bg-emerald-100 dark:bg-emerald-950/50", text: "text-emerald-700 dark:text-emerald-400", dot: "bg-emerald-500" },
  viewer: { bg: "bg-gray-100 dark:bg-gray-800/50", text: "text-gray-600 dark:text-gray-400", dot: "bg-gray-400" },
};
