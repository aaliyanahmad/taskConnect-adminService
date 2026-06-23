// supabase/functions/admin-approve-withdrawal/index.ts
//
// Approves a pending withdrawal request:
//   - Verifies the request is still PENDING and the wallet has sufficient
//     balance and is not frozen
//   - Debits the wallet and writes a `wallet_transactions` row atomically,
//     via the `admin_process_withdrawal_approval` Postgres function (see
//     companion SQL migration) — this avoids a read-then-write race
//     condition between two admins approving the same request, or between
//     this action and a concurrent user-initiated wallet change.
//   - Sets withdrawal_requests.status = 'APPROVED', processed_at = now()
//   - Writes an audit log entry
//   - Notifies the user in-app
//
// IMPORTANT: this function marks the request approved and adjusts the
// ledger, but does NOT itself move real money out of any bank/payout
// rail — per Open Question #2 in the admin panel plan, the actual payout
// mechanism (bank transfer, JazzCash/Easypaisa payout, manual disbursement)
// is a separate operational step outside Supabase. Wire that integration
// in here once the payout rail is decided, or treat "approved" as "cleared
// for manual payout" in the interim.
//
// Allowed roles: finance, admin, super_admin.
//
// Request body:
//   { "withdrawalRequestId": "<uuid>", "notes"?: "<string>" }
//
// Response:
//   200 { "success": true, "withdrawalRequestId": "<uuid>", "status": "APPROVED" }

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
    const notes = (body?.notes as string | undefined) ?? null;

    if (!withdrawalRequestId || typeof withdrawalRequestId !== "string") {
      return errorResponse("withdrawalRequestId is required.", 400);
    }

    const adminClient = getAdminClient();

    const { data: beforeRequest, error: fetchError } = await adminClient
      .from("withdrawal_requests")
      .select("id, user_id, wallet_id, amount, status")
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
        `Withdrawal request is already '${beforeRequest.status}' — cannot approve.`,
        409,
      );
    }

    // Atomic balance debit + ledger entry + status flip, all inside one
    // Postgres function so concurrent approvals can't double-spend.
    const { data: rpcResult, error: rpcError } = await adminClient.rpc(
      "admin_process_withdrawal_approval",
      {
        p_withdrawal_request_id: withdrawalRequestId,
        p_admin_id: admin.id,
      },
    );

    if (rpcError) {
      // Map the most common expected failure (insufficient/frozen) to a
      // clean 409 rather than a generic 500, since these are normal
      // operational outcomes an admin needs to see clearly.
      const message = rpcError.message ?? "Unknown error";
      const status =
        message.includes("frozen") || message.includes("insufficient") ? 409 : 500;
      return errorResponse(`Failed to approve withdrawal: ${message}`, status);
    }

    await writeAuditLog({
      adminId: admin.id,
      action: "approve_withdrawal",
      targetTable: "withdrawal_requests",
      targetId: withdrawalRequestId,
      beforeData: { status: beforeRequest.status },
      afterData: { status: "APPROVED", amount: beforeRequest.amount },
      notes,
      ipAddress: extractIp(req),
    });

    await sendNotification({
      userId: beforeRequest.user_id,
      type: "payment",
      title: "Withdrawal approved",
      body: `Your withdrawal request for ${beforeRequest.amount} PKR has been approved.`,
      data: { withdrawal_request_id: withdrawalRequestId, status: "APPROVED" },
      actorId: null,
    });

    return jsonResponse({
      success: true,
      withdrawalRequestId,
      status: "APPROVED",
      result: rpcResult,
    });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return errorResponse(err.message, err.status);
    }
    console.error("admin-approve-withdrawal error:", err);
    return errorResponse("Internal server error.", 500);
  }
});
