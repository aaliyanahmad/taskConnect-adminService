// supabase/functions/_shared/auth.ts
//
// Every admin Edge Function starts by calling requireAdmin(req, [...roles])
// before touching the database. This is the single trust boundary: it
// resolves the caller's Supabase Auth identity from their JWT, looks them
// up in admin_users (NOT profiles — admins are a separate identity space),
// confirms they're active, and confirms their role is in the allowed set
// for this specific action.
//
// Throws an AdminAuthError on any failure so the calling function can
// catch it and return a clean 401/403 without duplicating this logic.

import { getAdminClient, getCallerClient } from "./admin-client.ts";

export type AdminRole = "super_admin" | "admin" | "support_agent" | "finance" | "viewer";

export interface AdminIdentity {
  id: string; // admin_users.id
  authUserId: string;
  fullName: string;
  email: string;
  role: AdminRole;
}

export class AdminAuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

/**
 * Validates the request's bearer token belongs to an active admin with one
 * of the allowed roles, and returns that admin's identity row.
 *
 * @param req incoming Request
 * @param allowedRoles roles permitted to perform this action. Pass an empty
 *   array only if "any active admin" is sufficient (rare — most actions in
 *   this plan are at least 'admin').
 */
export async function requireAdmin(
  req: Request,
  allowedRoles: AdminRole[],
): Promise<AdminIdentity> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    throw new AdminAuthError("Missing Authorization header.", 401);
  }

  // Resolve the calling user's identity from their own JWT (subject to RLS,
  // but auth.getUser() only reads the token itself, not a table).
  const callerClient = getCallerClient(authHeader);
  const { data: userData, error: userError } = await callerClient.auth.getUser();

  if (userError || !userData?.user) {
    throw new AdminAuthError("Invalid or expired session.", 401);
  }

  const authUserId = userData.user.id;

  // Look up admin_users using the SERVICE ROLE client, deliberately
  // bypassing RLS here — this is the one place that's safe and necessary,
  // since we're the ones deciding whether this person counts as an admin
  // at all, before any RLS policy referencing admin_users would even apply.
  const adminClient = getAdminClient();
  const { data: adminRow, error: adminError } = await adminClient
    .from("admin_users")
    .select("id, auth_user_id, full_name, email, role, is_active")
    .eq("auth_user_id", authUserId)
    .maybeSingle();

  if (adminError) {
    throw new AdminAuthError(`Failed to verify admin status: ${adminError.message}`, 500);
  }

  if (!adminRow || !adminRow.is_active) {
    throw new AdminAuthError("Not an active admin.", 403);
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(adminRow.role as AdminRole)) {
    throw new AdminAuthError(
      `Role '${adminRow.role}' is not permitted to perform this action.`,
      403,
    );
  }

  return {
    id: adminRow.id,
    authUserId: adminRow.auth_user_id,
    fullName: adminRow.full_name,
    email: adminRow.email,
    role: adminRow.role as AdminRole,
  };
}
