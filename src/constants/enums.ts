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

export const STATUS_COLOR_MAP: Record<string, { bg: string; text: string }> = {
  // Task statuses
  open: { bg: "bg-blue-100", text: "text-blue-700" },
  assigned: { bg: "bg-indigo-100", text: "text-indigo-700" },
  in_progress: { bg: "bg-amber-100", text: "text-amber-700" },
  completed: { bg: "bg-green-100", text: "text-green-700" },
  cancelled: { bg: "bg-gray-100", text: "text-gray-600" },
  disputed: { bg: "bg-red-100", text: "text-red-700" },

  // Offer statuses
  pending: { bg: "bg-yellow-100", text: "text-yellow-700" },
  accepted: { bg: "bg-green-100", text: "text-green-700" },
  rejected: { bg: "bg-red-100", text: "text-red-700" },
  withdrawn: { bg: "bg-gray-100", text: "text-gray-600" },

  // Verification statuses
  not_submitted: { bg: "bg-gray-100", text: "text-gray-500" },
  approved: { bg: "bg-green-100", text: "text-green-700" },

  // Withdrawal statuses
  PENDING: { bg: "bg-yellow-100", text: "text-yellow-700" },
  APPROVED: { bg: "bg-green-100", text: "text-green-700" },
  REJECTED: { bg: "bg-red-100", text: "text-red-700" },

  // Account statuses
  active: { bg: "bg-green-100", text: "text-green-700" },
  suspended: { bg: "bg-orange-100", text: "text-orange-700" },
  banned: { bg: "bg-red-100", text: "text-red-700" },

  // Support ticket statuses
  resolved: { bg: "bg-green-100", text: "text-green-700" },
  closed: { bg: "bg-gray-100", text: "text-gray-600" },

  // Task report statuses
  reviewed: { bg: "bg-blue-100", text: "text-blue-700" },
  dismissed: { bg: "bg-gray-100", text: "text-gray-500" },

  // Admin roles
  super_admin: { bg: "bg-purple-100", text: "text-purple-700" },
  admin: { bg: "bg-blue-100", text: "text-blue-700" },
  support_agent: { bg: "bg-teal-100", text: "text-teal-700" },
  finance: { bg: "bg-emerald-100", text: "text-emerald-700" },
  viewer: { bg: "bg-gray-100", text: "text-gray-600" },
};
