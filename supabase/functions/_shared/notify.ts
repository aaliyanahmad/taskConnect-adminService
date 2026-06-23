// supabase/functions/_shared/notify.ts
//
// Thin helper for inserting rows into the mobile app's existing
// `notifications` table from admin Edge Functions (KYC decisions,
// withdrawal decisions, suspensions, manual admin messages, etc.).
// Reuses the exact schema documented for the mobile app's notification
// system so these show up correctly in-app with no mobile-side changes.

import { getAdminClient } from "./admin-client.ts";

export type NotificationType =
  | "task"
  | "offer"
  | "chat"
  | "payment"
  | "system";

export interface NotifyParams {
  userId: string;
  type: NotificationType;
  title: string;
  body?: string;
  data?: Record<string, unknown>;
  deepLink?: string;
  actorId?: string | null;
}

export async function sendNotification(params: NotifyParams): Promise<void> {
  const adminClient = getAdminClient();

  const { error } = await adminClient.from("notifications").insert({
    user_id: params.userId,
    actor_id: params.actorId ?? null,
    type: params.type,
    title: params.title,
    body: params.body ?? null,
    data: params.data ?? null,
    deep_link: params.deepLink ?? null,
  });

  if (error) {
    // Notification delivery is important but should not block the core
    // admin action from being considered successful (the KYC approval /
    // withdrawal decision / etc. already happened). Log and continue.
    console.error(`Failed to send notification to ${params.userId}: ${error.message}`);
  }
}
