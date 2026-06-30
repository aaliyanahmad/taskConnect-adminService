import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { MobileSidebar } from "./MobileSidebar";
import { Topbar } from "./Topbar";
import { Breadcrumbs } from "./Breadcrumbs";
import { useUIStore } from "@/stores/uiStore";
import { useSessionTimeout } from "@/hooks/useSessionTimeout";
import { cn } from "@/lib/utils";

export function Layout() {
  const { sidebarCollapsed } = useUIStore();
  useSessionTimeout();

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <MobileSidebar />

      <div className={cn("flex flex-col flex-1 min-w-0 transition-all duration-200", sidebarCollapsed ? "lg:ml-0" : "lg:ml-0")}>
        <Topbar />
        <Breadcrumbs />
        <main className="flex-1 overflow-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
