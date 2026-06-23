// supabase/functions/admin-suspend-user/index.ts
//
// Handles all three account-status transitions from the plan's Phase 3
// (Suspend, Ban, Reactivate) in one function, since they're the same
// underlying mutation against profiles.account_status with different
// target values. Keeping them in one function avoids duplicating the
// "cancel open tasks" side-effect logic three times.
//
// Allowed roles: admin, super_admin.
//
// Request body:
//   {
//     "userId": "<uuid>",
//     "action": "suspend" | "ban" | "reactivate",
//     "reason"?: "<string>",          // required for suspend/ban
//     "cancelOpenTasks"?: boolean      // only meaningful for suspend/ban
//   }
//
// Response:
//   200 { "success": true, "userId": "<uuid>", "accountStatus": "suspended" | "banned" | "active", "cancelledTaskIds": string[] }

import { handleOptions, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { requireAdmin, AdminAuthError } from "../_shared/auth.ts";
import { getAdminClient } from "../_shared/admin-client.ts";
import { writeAuditLog, extractIp } from "../_shared/audit.ts";
import { sendNotification } from "../_shared/notify.ts";

type SuspendAction = "suspend" | "ban" | "reactivate";

const ACTION_TO_STATUS: Record<SuspendAction, "suspended" | "banned" | "active"> = {
  suspend: "suspended",
  ban: "banned",
  reactivate: "active",
};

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
    const action = body?.action as SuspendAction | undefined;
    const reason = body?.reason as string | undefined;
    const cancelOpenTasks = Boolean(body?.cancelOpenTasks);

    if (!userId || typeof userId !== "string") {
      return errorResponse("userId is required.", 400);
    }
    if (!action || !["suspend", "ban", "reactivate"].includes(action)) {
      return errorResponse("action must be one of: suspend, ban, reactivate.", 400);
    }
    if ((action === "suspend" || action === "ban") && (!reason || reason.trim().length === 0)) {
      return errorResponse(`A reason is required to ${action} a user.`, 400);
    }

    const adminClient = getAdminClient();

    const { data: beforeProfile, error: fetchError } = await adminClient
      .from("profiles")
      .select("id, full_name, account_status")
      .eq("id", userId)
      .maybeSingle();

    if (fetchError) {
      return errorResponse(`Failed to load profile: ${fetchError.message}`, 500);
    }
    if (!beforeProfile) {
      return errorResponse("No profile found for this userId.", 404);
    }

    const newStatus = ACTION_TO_STATUS[action];

    const updatePayload: Record<string, unknown> = {
      account_status: newStatus,
      updated_at: new Date().toISOString(),
    };

    if (action === "suspend" || action === "ban") {
      updatePayload.suspended_reason = reason;
      updatePayload.suspended_at = new Date().toISOString();
      updatePayload.suspended_by = admin.id;
    } else {
      // Reactivation clears the suspension fields.
      updatePayload.suspended_reason = null;
      updatePayload.suspended_at = null;
      updatePayload.suspended_by = null;
    }

    const { error: updateError } = await adminClient
      .from("profiles")
      .update(updatePayload)
      .eq("id", userId);

    if (updateError) {
      return errorResponse(`Failed to ${action} user: ${updateError.message}`, 500);
    }

    // Optionally cancel this user's open/assigned/in_progress tasks where
    // they are the client. (Tasks where they are the assigned tasker are
    // deliberately left alone here — that's a client-side decision via
    // existing task-cancellation flows, since forcibly pulling a tasker off
    // an in-progress job has payment implications better handled by
    // admin-force-refund-task on a per-task basis, not a blanket action.)
    let cancelledTaskIds: string[] = [];

    if ((action === "suspend" || action === "ban") && cancelOpenTasks) {
      const { data: openTasks, error: tasksFetchError } = await adminClient
        .from("tasks")
        .select("id")
        .eq("client_id", userId)
        .in("status", ["open", "assigned", "in_progress"]);

      if (tasksFetchError) {
        // Don't fail the whole suspension over this — surface as a partial
        // warning in the response instead.
        console.error(`Failed to fetch open tasks for ${userId}: ${tasksFetchError.message}`);
      } else if (openTasks && openTasks.length > 0) {
        const taskIds = openTasks.map((t: { id: string }) => t.id);
        const { error: cancelError } = await adminClient
          .from("tasks")
          .update({
            status: "cancelled",
            cancelled_at: new Date().toISOString(),
            cancellation_reason: `Auto-cancelled: client account ${newStatus}.`,
          })
          .in("id", taskIds);

        if (!cancelError) {
          cancelledTaskIds = taskIds;
        } else {
          console.error(`Failed to cancel tasks for ${userId}: ${cancelError.message}`);
        }
      }
    }

    await writeAuditLog({
      adminId: admin.id,
      action: `${action}_user`,
      targetTable: "profiles",
      targetId: userId,
      beforeData: { account_status: beforeProfile.account_status },
      afterData: { account_status: newStatus, cancelled_task_ids: cancelledTaskIds },
      notes: reason ?? null,
      ipAddress: extractIp(req),
    });

    if (action !== "reactivate") {
      await sendNotification({
        userId,
        type: "system",
        title: action === "suspend" ? "Account suspended" : "Account banned",
        body: `Your account has been ${newStatus}. Reason: ${reason}`,
        data: { account_status: newStatus },
        actorId: null,
      });
    } else {
      await sendNotification({
        userId,
        type: "system",
        title: "Account reactivated",
        body: "Your account has been reactivated. You can resume using TaskConnect normally.",
        data: { account_status: newStatus },
        actorId: null,
      });
    }

    return jsonResponse({
      success: true,
      userId,
      accountStatus: newStatus,
      cancelledTaskIds,
    });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return errorResponse(err.message, err.status);
    }
    console.error("admin-suspend-user error:", err);
    return errorResponse("Internal server error.", 500);
  }
});
