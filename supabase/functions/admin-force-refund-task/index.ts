// supabase/functions/admin-force-refund-task/index.ts
//
// Refunds a task's held escrow back to the client's wallet — used for
// dispute resolution when a task can't reasonably be completed (per the
// plan's Phase 4.1 task detail actions). Only operates on tasks whose
// payment_status is currently 'HELD'; refunding an already-released or
// already-refunded task is rejected outright.
//
// Delegates the actual balance/ledger mutation to the
// `admin_refund_task_escrow` Postgres function for the same atomicity
// reasons as the withdrawal/adjustment functions above.
//
// Allowed roles: finance, super_admin (money movement on a disputed task
// is high-stakes — kept tighter than general admin actions).
//
// Request body:
//   { "taskId": "<uuid>", "reason": "<string>" }   // reason required
//
// Response:
//   200 { "success": true, "taskId": "<uuid>", "paymentStatus": "REFUNDED", "refundedAmount": <number> }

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
    const admin = await requireAdmin(req, ["finance", "super_admin"]);

    const body = await req.json().catch(() => null);
    const taskId = body?.taskId as string | undefined;
    const reason = body?.reason as string | undefined;

    if (!taskId || typeof taskId !== "string") {
      return errorResponse("taskId is required.", 400);
    }
    if (!reason || typeof reason !== "string" || reason.trim().length === 0) {
      return errorResponse("A reason is required to force-refund a task.", 400);
    }

    const adminClient = getAdminClient();

    const { data: task, error: taskFetchError } = await adminClient
      .from("tasks")
      .select("id, client_id, status, payment_status, escrow_amount, title")
      .eq("id", taskId)
      .maybeSingle();

    if (taskFetchError) {
      return errorResponse(`Failed to load task: ${taskFetchError.message}`, 500);
    }
    if (!task) {
      return errorResponse("Task not found.", 404);
    }
    if (task.payment_status !== "HELD") {
      return errorResponse(
        `Task payment_status is '${task.payment_status}', not 'HELD' — nothing to refund.`,
        409,
      );
    }
    if (!task.escrow_amount || task.escrow_amount <= 0) {
      return errorResponse("Task has no escrowed amount to refund.", 409);
    }

    const { data: rpcResult, error: rpcError } = await adminClient.rpc(
      "admin_refund_task_escrow",
      {
        p_task_id: taskId,
        p_admin_id: admin.id,
        p_reason: reason,
      },
    );

    if (rpcError) {
      return errorResponse(`Failed to refund task: ${rpcError.message}`, 500);
    }

    await writeAuditLog({
      adminId: admin.id,
      action: "force_refund_task",
      targetTable: "tasks",
      targetId: taskId,
      beforeData: { payment_status: task.payment_status, escrow_amount: task.escrow_amount },
      afterData: { payment_status: "REFUNDED", refunded_amount: task.escrow_amount },
      notes: reason,
      ipAddress: extractIp(req),
    });

    await sendNotification({
      userId: task.client_id,
      type: "payment",
      title: "Task payment refunded",
      body: `${task.escrow_amount} PKR held for "${task.title}" has been refunded to your wallet. Reason: ${reason}`,
      data: { task_id: taskId, payment_status: "REFUNDED" },
      actorId: null,
    });

    return jsonResponse({
      success: true,
      taskId,
      paymentStatus: "REFUNDED",
      refundedAmount: task.escrow_amount,
      result: rpcResult,
    });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return errorResponse(err.message, err.status);
    }
    console.error("admin-force-refund-task error:", err);
    return errorResponse("Internal server error.", 500);
  }
});
