import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./AuthContext";
import type { AdminRole } from "@/types/admin";

interface RoleGuardProps {
  allowed: AdminRole[];
}

export function RoleGuard({ allowed }: RoleGuardProps) {
  const { admin } = useAuth();

  if (!admin || !allowed.includes(admin.role)) {
    return <Navigate to="/403" replace />;
  }

  return <Outlet />;
}
