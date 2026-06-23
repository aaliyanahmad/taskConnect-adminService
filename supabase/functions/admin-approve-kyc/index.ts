// supabase/functions/admin-approve-kyc/index.ts
//
// Approves a user's identity verification (KYC) submission.
//   - Sets profiles.v_status = 'approved'
//   - Writes an audit log entry
//   - Notifies the user in-app
//
// Allowed roles: admin, super_admin (per the plan's Verification Queue,
// Phase 3.2 — KYC review is an everyday admin task, not finance-only).
//
// Request body:
//   { "userId": "<uuid>", "notes"?: "<string>" }
//
// Response:
//   200 { "success": true, "userId": "<uuid>", "vStatus": "approved" }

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
    const notes = (body?.notes as string | undefined) ?? null;

    if (!userId || typeof userId !== "string") {
      return errorResponse("userId is required.", 400);
    }

    const adminClient = getAdminClient();

    // Fetch current state for the audit log's before/after snapshot, and to
    // confirm there's actually a profile + KYC submission to approve.
    const { data: beforeProfile, error: profileFetchError } = await adminClient
      .from("profiles")
      .select("id, full_name, v_status")
      .eq("id", userId)
      .maybeSingle();

    if (profileFetchError) {
      return errorResponse(`Failed to load profile: ${profileFetchError.message}`, 500);
    }
    if (!beforeProfile) {
      return errorResponse("No profile found for this userId.", 404);
    }

    const { data: kycDoc } = await adminClient
      .from("user_documents")
      .select("id, full_name_cnic, cnic_number")
      .eq("user_id", userId)
      .maybeSingle();

    if (!kycDoc) {
      return errorResponse(
        "No KYC document submission found for this user — nothing to approve.",
        404,
      );
    }

    // Guard against duplicate-CNIC fraud: if another approved profile
    // already holds this exact CNIC number, surface that as a warning
    // rather than silently approving a second identity on the same CNIC.
    if (kycDoc.cnic_number) {
      const { data: duplicateCnic } = await adminClient
        .from("user_documents")
        .select("user_id")
        .eq("cnic_number", kycDoc.cnic_number)
        .neq("user_id", userId);

      if (duplicateCnic && duplicateCnic.length > 0) {
        const { data: dupeProfiles } = await adminClient
          .from("profiles")
          .select("id, v_status")
          .in(
            "id",
            duplicateCnic.map((d: { user_id: string }) => d.user_id),
          )
          .eq("v_status", "approved");

        if (dupeProfiles && dupeProfiles.length > 0) {
          return errorResponse(
            "This CNIC number is already approved on a different profile. Resolve the duplicate before approving.",
            409,
          );
        }
      }
    }

    const { error: updateError } = await adminClient
      .from("profiles")
      .update({ v_status: "approved", updated_at: new Date().toISOString() })
      .eq("id", userId);

    if (updateError) {
      return errorResponse(`Failed to approve KYC: ${updateError.message}`, 500);
    }

    await writeAuditLog({
      adminId: admin.id,
      action: "approve_kyc",
      targetTable: "profiles",
      targetId: userId,
      beforeData: { v_status: beforeProfile.v_status },
      afterData: { v_status: "approved" },
      notes,
      ipAddress: extractIp(req),
    });

    await sendNotification({
      userId,
      type: "system",
      title: "Identity verified",
      body: "Your identity verification has been approved. You can now post and accept tasks.",
      data: { v_status: "approved" },
      actorId: null,
    });

    return jsonResponse({ success: true, userId, vStatus: "approved" });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return errorResponse(err.message, err.status);
    }
    console.error("admin-approve-kyc error:", err);
    return errorResponse("Internal server error.", 500);
  }
});
