import { handleOptions, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { requireAdmin, AdminAuthError } from "../_shared/auth.ts";
import { getAdminClient } from "../_shared/admin-client.ts";
import { writeAuditLog, extractIp } from "../_shared/audit.ts";

Deno.serve(async (req: Request) => {
  const preflight = handleOptions(req);
  if (preflight) return preflight;

  if (req.method !== "POST") return errorResponse("Method not allowed.", 405);

  try {
    const admin = await requireAdmin(req, ["super_admin"]);
    const body = await req.json().catch(() => null);
    const userId = body?.userId as string | undefined;

    if (!userId || typeof userId !== "string") {
      return errorResponse("userId is required.", 400);
    }
    if (userId === admin.authUserId) {
      return errorResponse("You cannot delete your own admin account here.", 400);
    }

    const adminClient = getAdminClient();
    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .select("id, full_name, phone, role, account_status")
      .eq("id", userId)
      .maybeSingle();

    if (profileError) return errorResponse(`Failed to load user: ${profileError.message}`, 500);
    if (!profile) return errorResponse("User not found.", 404);

    // Auth soft deletion permanently revokes access while allowing rows that
    // reference this identity (tasks, reviews, and financial history) to remain.
    const { error: authError } = await adminClient.auth.admin.deleteUser(userId, true);
    if (authError) return errorResponse(`Failed to delete Auth user: ${authError.message}`, 500);

    const deletedAt = new Date().toISOString();
    const { error: anonymizeError } = await adminClient
      .from("profiles")
      .update({
        full_name: "Deleted User",
        phone: null,
        profile_image: null,
        bio: null,
        address: null,
        city: null,
        state: null,
        zip_code: null,
        is_online: false,
        push_notifications: false,
        promo_notifications: false,
        referral_code: null,
        account_status: "banned",
        suspended_reason: "Account deleted by an administrator",
        suspended_at: deletedAt,
        suspended_by: admin.id,
        updated_at: deletedAt,
      })
      .eq("id", userId);

    if (anonymizeError) {
      return errorResponse(
        `Auth access was deleted, but profile anonymization failed: ${anonymizeError.message}`,
        500,
      );
    }

    await writeAuditLog({
      adminId: admin.id,
      action: "delete_user",
      targetTable: "profiles",
      targetId: userId,
      beforeData: profile,
      afterData: { deleted: true, anonymized: true, deleted_at: deletedAt },
      notes: "Auth account soft-deleted and profile PII anonymized; historical records retained.",
      ipAddress: extractIp(req),
    });

    return jsonResponse({ success: true, userId });
  } catch (err) {
    if (err instanceof AdminAuthError) return errorResponse(err.message, err.status);
    console.error("admin-delete-user error:", err);
    return errorResponse(err instanceof Error ? err.message : "Internal server error.", 500);
  }
});

