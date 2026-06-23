// supabase/functions/admin-send-notification/index.ts
//
// Sends a manual notification per the plan's Phase 9. Supports three
// targeting modes:
//   - "single"    → one specific userId
//   - "segment"   → a simple filter (currently: role and/or v_status)
//   - "broadcast" → every user in `profiles`
//
// Inserts one notifications row per recipient with type 'system' (manual
// admin messages are always 'system' type — task/offer/chat/payment types
// are reserved for the app's own automated flows).
//
// Allowed roles: admin, super_admin (broadcast is powerful enough that
// support_agent should not have it).
//
// Request body:
//   {
//     "target": "single" | "segment" | "broadcast",
//     "userId"?: "<uuid>",                     // required if target = single
//     "segment"?: { "role"?: "client"|"tasker"|"both", "vStatus"?: "unverified"|"pending"|"approved"|"rejected" },
//     "title": "<string>",                      // required
//     "body"?: "<string>",
//     "deepLink"?: "<string>"
//   }
//
// Response:
//   200 { "success": true, "recipientCount": <number> }
//
// Safety: broadcast/segment sends are capped (see MAX_RECIPIENTS below) to
// avoid an accidental mass-send hammering the notifications table — raise
// this deliberately if you have a genuinely large user base and have load
// tested it.

import { handleOptions, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { requireAdmin, AdminAuthError } from "../_shared/auth.ts";
import { getAdminClient } from "../_shared/admin-client.ts";
import { writeAuditLog, extractIp } from "../_shared/audit.ts";

const MAX_RECIPIENTS = 50_000;

type Target = "single" | "segment" | "broadcast";

interface Segment {
  role?: "client" | "tasker" | "both";
  vStatus?: "unverified" | "pending" | "approved" | "rejected";
}

Deno.serve(async (req: Request) => {
  const preflight = handleOptions(req);
  if (preflight) return preflight;

  if (req.method !== "POST") {
    return errorResponse("Method not allowed.", 405);
  }

  try {
    const admin = await requireAdmin(req, ["admin", "super_admin"]);

    const body = await req.json().catch(() => null);
    const target = body?.target as Target | undefined;
    const userId = body?.userId as string | undefined;
    const segment = body?.segment as Segment | undefined;
    const title = body?.title as string | undefined;
    const messageBody = body?.body as string | undefined;
    const deepLink = body?.deepLink as string | undefined;

    if (!title || typeof title !== "string" || title.trim().length === 0) {
      return errorResponse("title is required.", 400);
    }
    if (!target || !["single", "segment", "broadcast"].includes(target)) {
      return errorResponse("target must be one of: single, segment, broadcast.", 400);
    }
    if (target === "single" && (!userId || typeof userId !== "string")) {
      return errorResponse("userId is required when target = 'single'.", 400);
    }

    const adminClient = getAdminClient();

    let recipientIds: string[] = [];

    if (target === "single") {
      recipientIds = [userId as string];
    } else {
      let query = adminClient.from("profiles").select("id");

      if (target === "segment" && segment) {
        if (segment.role) query = query.eq("role", segment.role);
        if (segment.vStatus) query = query.eq("v_status", segment.vStatus);
      }

      const { data: recipients, error: recipientsError } = await query.limit(MAX_RECIPIENTS);

      if (recipientsError) {
        return errorResponse(`Failed to resolve recipients: ${recipientsError.message}`, 500);
      }

      recipientIds = (recipients ?? []).map((r: { id: string }) => r.id);
    }

    if (recipientIds.length === 0) {
      return errorResponse("No matching recipients found for this target/segment.", 404);
    }
    if (recipientIds.length > MAX_RECIPIENTS) {
      return errorResponse(
        `Recipient count (${recipientIds.length}) exceeds the safety cap of ${MAX_RECIPIENTS}. Narrow the segment.`,
        400,
      );
    }

    const rows = recipientIds.map((id) => ({
      user_id: id,
      actor_id: null,
      type: "system",
      title,
      body: messageBody ?? null,
      data: { sent_by_admin: admin.id, target },
      deep_link: deepLink ?? null,
    }));

    // Batch insert in chunks to stay well under any single-request payload
    // limits for large broadcasts.
    const CHUNK_SIZE = 1000;
    for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
      const chunk = rows.slice(i, i + CHUNK_SIZE);
      const { error: insertError } = await adminClient.from("notifications").insert(chunk);
      if (insertError) {
        return errorResponse(
          `Failed to send notifications (after ${i} of ${rows.length} sent): ${insertError.message}`,
          500,
        );
      }
    }

    await writeAuditLog({
      adminId: admin.id,
      action: "send_manual_notification",
      targetTable: "notifications",
      targetId: null,
      beforeData: null,
      afterData: { target, segment: segment ?? null, title, recipientCount: recipientIds.length },
      notes: messageBody ?? null,
      ipAddress: extractIp(req),
    });

    return jsonResponse({ success: true, recipientCount: recipientIds.length });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return errorResponse(err.message, err.status);
    }
    console.error("admin-send-notification error:", err);
    return errorResponse("Internal server error.", 500);
  }
});
