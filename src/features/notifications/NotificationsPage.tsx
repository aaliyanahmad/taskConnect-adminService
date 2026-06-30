import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { type ColumnDef } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import {
  Search, Bell, Send, Users, UserCheck, Radio,
  Mail, MailOpen, CalendarDays,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { DataTable } from "@/components/DataTable";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { getInitials } from "@/lib/utils";
import {
  useNotificationsLog, useNotificationStats, useUserSearch, useSendNotification,
  type NotificationRow, type NotifFilters, type UserSearchResult,
} from "./useNotifications";

function safe(d: string | null | undefined, f: string) { if (!d) return "—"; try { return format(parseISO(d), f); } catch { return "—"; } }

const NOTIF_TYPES = ["system", "task", "offer", "chat", "payment", "review", "referral"];

export function NotificationsPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<NotifFilters>({ search: "", type: "", is_read: "", page: 0, pageSize: 20 });
  const [searchInput, setSearchInput] = useState("");
  const { data, isLoading, error } = useNotificationsLog(filters);
  const stats = useNotificationStats();
  const totalCount = data?.[0]?.total_count ?? 0;

  // Send form state
  const [sendOpen, setSendOpen] = useState(false);
  const [target, setTarget] = useState<"single" | "segment" | "broadcast">("single");
  const [recipientSearch, setRecipientSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState<UserSearchResult | null>(null);
  const [segRole, setSegRole] = useState("");
  const [segVStatus, setSegVStatus] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [confirmBroadcast, setConfirmBroadcast] = useState(false);

  const userResults = useUserSearch(recipientSearch);
  const sendMutation = useSendNotification();

  const resetForm = () => {
    setTarget("single"); setRecipientSearch(""); setSelectedUser(null);
    setSegRole(""); setSegVStatus(""); setTitle(""); setBody("");
  };

  const buildPayload = () => {
    const base = { title, body: body || undefined, target };
    if (target === "single") return { ...base, userId: selectedUser?.id };
    if (target === "segment") {
      const segment: { role?: string; vStatus?: string } = {};
      if (segRole) segment.role = segRole;
      if (segVStatus) segment.vStatus = segVStatus;
      return { ...base, segment };
    }
    return base;
  };

  const canSend = title.trim() && (
    (target === "single" && selectedUser) ||
    (target === "segment" && (segRole || segVStatus)) ||
    target === "broadcast"
  );

  const handleSend = async () => {
    if (target === "broadcast" && !confirmBroadcast) {
      setConfirmBroadcast(true); return;
    }
    const payload = buildPayload() as Parameters<typeof sendMutation.mutateAsync>[0];
    await sendMutation.mutateAsync(payload);
    setSendOpen(false); resetForm(); setConfirmBroadcast(false);
  };

  const columns = useMemo<ColumnDef<NotificationRow, unknown>[]>(() => [
    { accessorKey: "user_name", header: "Recipient", cell: ({ row }) => (
      <button className="text-sm text-primary hover:underline" onClick={(e) => { e.stopPropagation(); navigate(`/users/${row.original.user_id}`); }}>{row.original.user_name}</button>
    )},
    { accessorKey: "type", header: "Type", cell: ({ getValue }) => <StatusBadge status={getValue() as string} /> },
    { accessorKey: "title", header: "Title", cell: ({ getValue }) => <span className="text-sm font-medium max-w-[200px] truncate block">{getValue() as string}</span> },
    { accessorKey: "body", header: "Body", cell: ({ getValue }) => <span className="text-sm text-muted-foreground max-w-[200px] truncate block">{(getValue() as string) || "—"}</span> },
    { accessorKey: "is_read", header: "Read", cell: ({ getValue }) => getValue() ? <MailOpen className="h-4 w-4 text-muted-foreground" /> : <Mail className="h-4 w-4 text-primary" /> },
    { accessorKey: "created_at", header: "Sent", cell: ({ getValue }) => <span className="text-sm">{safe(getValue() as string, "MMM d, h:mm a")}</span> },
  ], [navigate]);

  const set = (key: keyof NotifFilters, val: string) => setFilters((f) => ({ ...f, [key]: val, page: 0 }));

  return (
    <div className="space-y-6">
      <PageHeader title="Notifications" description={`${totalCount} notifications`}
        action={<Button onClick={() => setSendOpen(true)} className="gap-2"><Send className="h-4 w-4" /> Send Notification</Button>}
      />

      {/* Stat cards */}
      {stats.isLoading ? <LoadingSkeleton variant="cards" /> : stats.data && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard label="Total Sent" value={stats.data.total.toLocaleString()} icon={Bell} />
          <StatCard label="Unread" value={stats.data.unread.toLocaleString()} icon={Mail} />
          <StatCard label="System (Admin)" value={stats.data.system.toLocaleString()} icon={Radio} />
          <StatCard label="Sent Today" value={stats.data.today.toLocaleString()} icon={CalendarDays} />
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search title, body, user..." value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && set("search", searchInput)} className="pl-8" />
        </div>
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={filters.type} onChange={(e) => set("type", e.target.value)}>
          <option value="">All Types</option>
          {NOTIF_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={filters.is_read} onChange={(e) => set("is_read", e.target.value)}>
          <option value="">All</option><option value="false">Unread</option><option value="true">Read</option>
        </select>
      </div>

      <DataTable columns={columns} data={data ?? []} loading={isLoading} error={error?.message} pageSize={filters.pageSize}
        serverPagination={{ pageIndex: filters.page, pageSize: filters.pageSize, totalCount,
          onPageChange: (page) => setFilters((f) => ({ ...f, page })),
          onPageSizeChange: (pageSize) => setFilters((f) => ({ ...f, page: 0, pageSize })) }} />

      {/* Send Notification Dialog */}
      <Dialog open={sendOpen} onOpenChange={(o) => { setSendOpen(o); if (!o) resetForm(); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Send Notification</DialogTitle></DialogHeader>
          <div className="space-y-4">
            {/* Target */}
            <div className="space-y-2">
              <Label>Target</Label>
              <div className="flex gap-2">
                {([
                  { val: "single" as const, label: "Single User", icon: UserCheck },
                  { val: "segment" as const, label: "Segment", icon: Users },
                  { val: "broadcast" as const, label: "Broadcast", icon: Radio },
                ]).map(({ val, label, icon: Icon }) => (
                  <Button key={val} variant={target === val ? "default" : "outline"} size="sm" className="gap-1.5 flex-1"
                    onClick={() => { setTarget(val); setSelectedUser(null); }}>
                    <Icon className="h-3.5 w-3.5" /> {label}
                  </Button>
                ))}
              </div>
            </div>

            {/* Single user picker */}
            {target === "single" && (
              <div className="space-y-2">
                <Label>Recipient</Label>
                {selectedUser ? (
                  <div className="flex items-center gap-2 p-2 rounded-md border">
                    <Avatar className="h-7 w-7">
                      {selectedUser.profile_image && <AvatarImage src={selectedUser.profile_image} />}
                      <AvatarFallback className="text-xs">{getInitials(selectedUser.full_name)}</AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium flex-1">{selectedUser.full_name}</span>
                    <Button variant="ghost" size="sm" onClick={() => { setSelectedUser(null); setRecipientSearch(""); }}>Change</Button>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <Input placeholder="Search user by name..." value={recipientSearch} onChange={(e) => setRecipientSearch(e.target.value)} />
                    {userResults.data && userResults.data.length > 0 && (
                      <div className="rounded-md border max-h-[150px] overflow-auto">
                        {userResults.data.map((u: UserSearchResult) => (
                          <button key={u.id} className="w-full flex items-center gap-2 p-2 hover:bg-muted/50 text-left"
                            onClick={() => { setSelectedUser(u); setRecipientSearch(""); }}>
                            <Avatar className="h-6 w-6">
                              {u.profile_image && <AvatarImage src={u.profile_image} />}
                              <AvatarFallback className="text-[10px]">{getInitials(u.full_name)}</AvatarFallback>
                            </Avatar>
                            <span className="text-sm">{u.full_name}</span>
                            <StatusBadge status={u.role} />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Segment filters */}
            {target === "segment" && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Role</Label>
                  <select className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={segRole} onChange={(e) => setSegRole(e.target.value)}>
                    <option value="">Any</option><option value="client">Client</option><option value="tasker">Tasker</option><option value="both">Both</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>KYC Status</Label>
                  <select className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={segVStatus} onChange={(e) => setSegVStatus(e.target.value)}>
                    <option value="">Any</option><option value="unverified">Unverified</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>
            )}

            {/* Broadcast warning */}
            {target === "broadcast" && (
              <div className="flex items-start gap-2 rounded-md bg-amber-50 border border-amber-200 p-3 text-sm text-amber-700">
                <Radio className="h-4 w-4 mt-0.5 shrink-0" />
                <p>This will send to <strong>every user</strong> on the platform. Use carefully.</p>
              </div>
            )}

            {/* Message content */}
            <div className="space-y-1">
              <Label>Title</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Scheduled Maintenance" />
            </div>
            <div className="space-y-1">
              <Label>Body (optional)</Label>
              <textarea className="flex w-full rounded-md border bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring min-h-[80px]"
                value={body} onChange={(e) => setBody(e.target.value)} placeholder="Notification body text..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setSendOpen(false); resetForm(); }}>Cancel</Button>
            <Button onClick={handleSend} disabled={!canSend || sendMutation.isPending} className="gap-1">
              <Send className="h-3.5 w-3.5" /> {sendMutation.isPending ? "Sending..." : "Send"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Broadcast confirm */}
      <ConfirmDialog
        open={confirmBroadcast} onOpenChange={setConfirmBroadcast}
        title="Confirm Broadcast" description="This will send a notification to ALL users on the platform. Are you sure?"
        confirmLabel="Send to All" variant="destructive" typeToConfirm="BROADCAST"
        onConfirm={async () => {
          const payload = buildPayload() as Parameters<typeof sendMutation.mutateAsync>[0];
          await sendMutation.mutateAsync(payload);
          setSendOpen(false); resetForm(); setConfirmBroadcast(false);
        }}
        loading={sendMutation.isPending}
      />
    </div>
  );
}
