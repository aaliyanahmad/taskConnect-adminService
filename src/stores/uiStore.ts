import { create } from "zustand";

export type Theme = "light" | "dark" | "system";

interface UIState {
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  theme: Theme;
  toggleSidebar: () => void;
  setMobileSidebarOpen: (open: boolean) => void;
  setTheme: (theme: Theme) => void;
}

export function applyTheme(theme: Theme) {
  const isDark = theme === "dark"
    || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", isDark);
  document.documentElement.style.colorScheme = isDark ? "dark" : "light";
}

const storedTheme = localStorage.getItem("tc-theme");
const initialTheme: Theme = storedTheme === "light" || storedTheme === "dark" || storedTheme === "system"
  ? storedTheme
  : "system";

applyTheme(initialTheme);

export const useUIStore = create<UIState>((set) => ({
  sidebarCollapsed: false,
  mobileSidebarOpen: false,
  theme: initialTheme,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),
  setTheme: (theme) => {
    localStorage.setItem("tc-theme", theme);
    applyTheme(theme);
    set({ theme });
  },
}));
