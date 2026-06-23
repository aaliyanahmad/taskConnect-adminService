// supabase/functions/admin-reject-kyc/index.ts
//
// Rejects a user's identity verification (KYC) submission.
//   - Sets profiles.v_status = 'rejected'
//   - Stores the rejection reason on user_documents.rejection_reason
//     (shown to the user in-app per the mobile app's documented behavior)
//   - Writes an audit log entry
//   - Notifies the user in-app
//
// Allowed roles: admin, super_admin.
//
// Request body:
//   { "userId": "<uuid>", "reason": "<string>" }   // reason is required
//
// Response:
//   200 { "success": true, "userId": "<uuid>", "vStatus": "rejected" }

import { handleOptions, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { requireAdmin, AdminAuthError } from "../_shared/auth.ts";
import { getAdminClient } from "../_shared/admin-client.ts";
import { writeAuditLog, extractIp } from "../_shared/audit.ts";
import { sendNotification } from "../_shared/notify.ts";

Deno.serve(async (req: Request) => {
  const preflight = handleOptions(req);
  if (preflight) return preflight;

  if (req.method !== "POST") {
    return errorResponse("Method not allowed.", 405);
  }

  try {
    const admin = await requireAdmin(req, ["admin", "super_admin"]);

    const body = await req.json().catch(() => null);
    const userId = body?.userId as string | undefined;
    const reason = body?.reason as string | undefined;

    if (!userId || typeof userId !== "string") {
      return errorResponse("userId is required.", 400);
    }
    if (!reason || typeof reason !== "string" || reason.trim().length === 0) {
      return errorResponse("A rejection reason is required.", 400);
    }

    const adminClient = getAdminClient();

    const { data: beforeProfile, error: profileFetchError } = await adminClient
      .from("profiles")
      .select("id, v_status")
      .eq("id", userId)
      .maybeSingle();

    if (profileFetchError) {
      return errorResponse(`Failed to load profile: ${profileFetchError.message}`, 500);
    }
    if (!beforeProfile) {
      return errorResponse("No profile found for this userId.", 404);
    }

    const { data: kycDoc, error: docFetchError } = await adminClient
      .from("user_documents")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    if (docFetchError) {
      return errorResponse(`Failed to load KYC document: ${docFetchError.message}`, 500);
    }
    if (!kycDoc) {
      return errorResponse(
        "No KYC document submission found for this user — nothing to reject.",
        404,
      );
    }

    const { error: profileUpdateError } = await adminClient
      .from("profiles")
      .update({ v_status: "rejected", updated_at: new Date().toISOString() })
      .eq("id", userId);

    if (profileUpdateError) {
      return errorResponse(`Failed to reject KYC: ${profileUpdateError.message}`, 500);
    }

    const { error: docUpdateError } = await adminClient
      .from("user_documents")
      .update({ rejection_reason: reason, updated_at: new Date().toISOString() })
      .eq("user_id", userId);

    if (docUpdateError) {
      // Profile status already flipped; surface the partial-failure clearly
      // rather than pretending everything succeeded.
      return errorResponse(
        `KYC marked rejected, but failed to store rejection reason: ${docUpdateError.message}`,
        500,
      );
    }

    await writeAuditLog({
      adminId: admin.id,
      action: "reject_kyc",
      targetTable: "profiles",
      targetId: userId,
      beforeData: { v_status: beforeProfile.v_status },
      afterData: { v_status: "rejected", rejection_reason: reason },
      notes: reason,
      ipAddress: extractIp(req),
    });

    await sendNotification({
      userId,
      type: "system",
      title: "Identity verification rejected",
      body: `Your verification was rejected: ${reason}. You can re-submit your documents from your profile.`,
      data: { v_status: "rejected", rejection_reason: reason },
      actorId: null,
    });

    return jsonResponse({ success: true, userId, vStatus: "rejected" });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return errorResponse(err.message, err.status);
    }
    console.error("admin-reject-kyc error:", err);
    return errorResponse("Internal server error.", 500);
  }
});
