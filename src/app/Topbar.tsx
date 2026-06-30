import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Menu, Search, User, ClipboardList, Loader2, ArrowRight, Sun, Moon, Monitor, Check } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { applyTheme, useUIStore, type Theme } from "@/stores/uiStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { getInitials } from "@/lib/utils";
import { navigation } from "@/constants/navigation";
import { useGlobalSearch } from "./useGlobalSearch";

export function Topbar() {
  const { admin, signOut } = useAuth();
  const { setMobileSidebarOpen, theme, setTheme } = useUIStore();
  const navigate = useNavigate();
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!searchContainerRef.current?.contains(event.target as Node)) setSearchOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);

  useEffect(() => {
    if (theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const syncSystemTheme = () => applyTheme("system");
    media.addEventListener("change", syncSystemTheme);
    return () => media.removeEventListener("change", syncSystemTheme);
  }, [theme]);

  const results = useGlobalSearch(debouncedSearch);
  const pageMatches = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return [];
    return navigation
      .flatMap((group) => group.items.map((item) => ({ ...item, group: group.label })))
      .filter((item) => !item.roles || (admin && item.roles.includes(admin.role)))
      .filter((item) => `${item.label} ${item.group}`.toLowerCase().includes(query))
      .slice(0, 5);
  }, [admin, search]);

  const goTo = (path: string) => {
    navigate(path);
    setSearch("");
    setSearchOpen(false);
  };

  const firstPath = pageMatches[0]?.path ?? results.data?.[0]?.path;

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4 lg:px-6">
      {/* Mobile menu button */}
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={() => setMobileSidebarOpen(true)}
      >
        <Menu className="h-5 w-5" />
      </Button>

      {/* Search */}
      <div ref={searchContainerRef} className="relative flex-1 max-w-md">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search users, tasks, or pages..."
            className="pl-8 bg-muted/40 border-none"
            value={search}
            onFocus={() => setSearchOpen(true)}
            onChange={(event) => { setSearch(event.target.value); setSearchOpen(true); }}
            onKeyDown={(event) => {
              if (event.key === "Escape") setSearchOpen(false);
              if (event.key === "Enter" && firstPath) goTo(firstPath);
            }}
          />
        </div>

        {searchOpen && search.trim() && (
          <div className="absolute left-0 right-0 top-11 z-50 max-h-[420px] overflow-auto rounded-lg border bg-popover p-2 text-popover-foreground shadow-lg">
            {pageMatches.length > 0 && (
              <div className="mb-2">
                <p className="px-2 py-1 text-xs font-medium text-muted-foreground">Pages</p>
                {pageMatches.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button key={item.path} type="button" onClick={() => goTo(item.path)} className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-muted">
                      <Icon className="h-4 w-4 text-muted-foreground" />
                      <span className="flex-1 text-sm font-medium">{item.label}</span>
                      <span className="text-xs text-muted-foreground">{item.group}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {search.trim().length < 2 ? (
              <p className="px-2 py-4 text-center text-sm text-muted-foreground">Type at least 2 characters to search records.</p>
            ) : results.isLoading ? (
              <div className="flex items-center justify-center gap-2 px-2 py-5 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Searching...</div>
            ) : results.error ? (
              <p className="px-2 py-4 text-center text-sm text-destructive">Record search is unavailable.</p>
            ) : (
              <div>
                <p className="px-2 py-1 text-xs font-medium text-muted-foreground">Records</p>
                {(results.data ?? []).map((result) => {
                  const Icon = result.entity_type === "user" ? User : ClipboardList;
                  return (
                    <button key={`${result.entity_type}-${result.entity_id}`} type="button" onClick={() => goTo(result.path)} className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-muted">
                      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{result.title}</span>
                        <span className="block truncate text-xs text-muted-foreground">{result.subtitle}</span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                  );
                })}
                {results.data?.length === 0 && pageMatches.length === 0 && (
                  <p className="px-2 py-5 text-center text-sm text-muted-foreground">No matching users, tasks, or pages.</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 ml-auto">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Change theme" title="Change theme">
              {theme === "light" ? <Sun className="h-4 w-4" /> : theme === "dark" ? <Moon className="h-4 w-4" /> : <Monitor className="h-4 w-4" />}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            {([
              ["light", "Light", Sun],
              ["dark", "Dark", Moon],
              ["system", "System", Monitor],
            ] as const).map(([value, label, Icon]) => (
              <DropdownMenuItem key={value} onClick={() => setTheme(value as Theme)} className="gap-2">
                <Icon className="h-4 w-4" />
                <span className="flex-1">{label}</span>
                {theme === value && <Check className="h-4 w-4" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Admin profile dropdown */}
        {admin && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-9 gap-2 px-2">
                <Avatar className="h-7 w-7">
                  <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                    {getInitials(admin.full_name)}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden sm:inline text-sm font-medium">{admin.full_name}</span>
                <Badge variant="secondary" className="hidden sm:inline-flex text-[10px] px-1.5 py-0">
                  {admin.role.replace("_", " ")}
                </Badge>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium">{admin.full_name}</p>
                  <p className="text-xs text-muted-foreground">{admin.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={signOut}>Sign out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </header>
  );
}
