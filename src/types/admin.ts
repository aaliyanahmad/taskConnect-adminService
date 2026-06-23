export type AdminRole =
  | "super_admin"
  | "admin"
  | "support_agent"
  | "finance"
  | "viewer";

export interface AdminUser {
  id: string;
  auth_user_id: string;
  full_name: string;
  email: string;
  role: AdminRole;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLogEntry {
  id: string;
  admin_id: string;
  action: string;
  target_table: string;
  target_id: string | null;
  before_data: unknown;
  after_data: unknown;
  notes: string | null;
  ip_address: string | null;
  created_at: string;
}
