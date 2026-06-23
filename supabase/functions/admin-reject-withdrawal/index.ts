// supabase/functions/admin-reject-withdrawal/index.ts
//
// Rejects a pending withdrawal request. No wallet balance change happens
// here — the funds were never debited for a PENDING request (per the
// documented flow: `withdrawal_requests` is created with status PENDING
// before any ledger movement), so rejecting simply closes out the request.
//
// Allowed roles: finance, admin, super_admin.
//
// Request body:
//   { "withdrawalRequestId": "<uuid>", "adminNotes": "<string>" }  // required
//
// Response:
//   200 { "success": true, "withdrawalRequestId": "<uuid>", "status": "REJECTED" }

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
    const admin = await requireAdmin(req, ["finance", "admin", "super_admin"]);

    const body = await req.json().catch(() => null);
    const withdrawalRequestId = body?.withdrawalRequestId as string | undefined;
    const adminNotes = body?.adminNotes as string | undefined;

    if (!withdrawalRequestId || typeof withdrawalRequestId !== "string") {
      return errorResponse("withdrawalRequestId is required.", 400);
    }
    if (!adminNotes || typeof adminNotes !== "string" || adminNotes.trim().length === 0) {
      return errorResponse("adminNotes explaining the rejection is required.", 400);
    }

    const adminClient = getAdminClient();

    const { data: beforeRequest, error: fetchError } = await adminClient
      .from("withdrawal_requests")
      .select("id, user_id, amount, status")
      .eq("id", withdrawalRequestId)
      .maybeSingle();

    if (fetchError) {
      return errorResponse(`Failed to load withdrawal request: ${fetchError.message}`, 500);
    }
    if (!beforeRequest) {
      return errorResponse("Withdrawal request not found.", 404);
    }
    if (beforeRequest.status !== "PENDING") {
      return errorResponse(
        `Withdrawal request is already '${beforeRequest.status}' — cannot reject.`,
        409,
      );
    }

    const { error: updateError } = await adminClient
      .from("withdrawal_requests")
      .update({
        status: "REJECTED",
        admin_notes: adminNotes,
        processed_at: new Date().toISOString(),
      })
      .eq("id", withdrawalRequestId);

    if (updateError) {
      return errorResponse(`Failed to reject withdrawal: ${updateError.message}`, 500);
    }

    await writeAuditLog({
      adminId: admin.id,
      action: "reject_withdrawal",
      targetTable: "withdrawal_requests",
      targetId: withdrawalRequestId,
      beforeData: { status: beforeRequest.status },
      afterData: { status: "REJECTED", admin_notes: adminNotes },
      notes: adminNotes,
      ipAddress: extractIp(req),
    });

    await sendNotification({
      userId: beforeRequest.user_id,
      type: "payment",
      title: "Withdrawal rejected",
      body: `Your withdrawal request for ${beforeRequest.amount} PKR was rejected: ${adminNotes}`,
      data: { withdrawal_request_id: withdrawalRequestId, status: "REJECTED" },
      actorId: null,
    });

    return jsonResponse({ success: true, withdrawalRequestId, status: "REJECTED" });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return errorResponse(err.message, err.status);
    }
    console.error("admin-reject-withdrawal error:", err);
    return errorResponse("Internal server error.", 500);
  }
});
