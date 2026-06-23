// supabase/functions/_shared/audit.ts
//
// Every admin Edge Function writes exactly one audit_log row per successful
// mutation (see admin_audit_log table in the foundation migration). This is
// the accountability backbone the whole plan depends on — never skip this
// call in a function that mutates anything.

import { getAdminClient } from "./admin-client.ts";

export interface AuditLogEntry {
  adminId: string;
  action: string;
  targetTable: string;
  targetId?: string | null;
  beforeData?: unknown;
  afterData?: unknown;
  notes?: string | null;
  ipAddress?: string | null;
}

export async function writeAuditLog(entry: AuditLogEntry): Promise<void> {
  const adminClient = getAdminClient();

  const { error } = await adminClient.from("admin_audit_log").insert({
    admin_id: entry.adminId,
    action: entry.action,
    target_table: entry.targetTable,
    target_id: entry.targetId ?? null,
    before_data: entry.beforeData ?? null,
    after_data: entry.afterData ?? null,
    notes: entry.notes ?? null,
    ip_address: entry.ipAddress ?? null,
  });

  if (error) {
    // Deliberately surfaced as a thrown error rather than swallowed:
    // an admin action that can't be audited should not silently "succeed"
    // from the caller's perspective. The calling function should treat
    // this as a hard failure of the overall request.
    throw new Error(`Failed to write audit log: ${error.message}`);
  }
}

/** Best-effort extraction of the caller's IP for the audit log, from common proxy headers. */
export function extractIp(req: Request): string | null {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("cf-connecting-ip") ??
    null
  );
}
