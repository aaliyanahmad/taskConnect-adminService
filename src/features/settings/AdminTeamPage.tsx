import { useState } from "react";
import { format, parseISO, formatDistanceToNow } from "date-fns";
import { Plus, Pencil, ShieldCheck, UserPlus } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/StatusBadge";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { useAdminTeam, useUpsertAdminUser, type AdminUserRow } from "./useSettings";

const ROLES = ["super_admin", "admin", "support_agent", "finance", "viewer"];

interface AdminForm { id?: string; full_name: string; email: string; role: string; is_active: boolean }
const EMPTY: AdminForm = { full_name: "", email: "", role: "viewer", is_active: true };

function safe(d: string | null | undefined, f: string) { if (!d) return "Never"; try { return format(parseISO(d), f); } catch { return "—"; } }

export function AdminTeamPage() {
  const { data, isLoading } = useAdminTeam();
  const upsert = useUpsertAdminUser();
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<AdminForm>(EMPTY);

  const openCreate = () => { setForm(EMPTY); setFormOpen(true); };
  const openEdit = (u: AdminUserRow) => { setForm({ id: u.id, full_name: u.full_name, email: u.email, role: u.role, is_active: u.is_active }); setFormOpen(true); };
  const handleSave = async () => { await upsert.mutateAsync(form); setFormOpen(false); };

  if (isLoading) return <LoadingSkeleton rows={4} />;

  const active = (data ?? []).filter((u) => u.is_active);
  const inactive = (data ?? []).filter((u) => !u.is_active);

  return (
    <div className="space-y-6">
      <PageHeader title="Admin Team & Roles" description={`${active.length} active admins`}
        action={<Button onClick={openCreate} className="gap-2"><Plus className="h-4 w-4" /> Add Admin</Button>} />

      {!data || data.length === 0 ? <EmptyState title="No admin users" description="Add admin team members." /> : (
        <div className="space-y-6">
          {/* Active */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {active.map((admin) => (
              <div key={admin.id} className="rounded-xl border bg-card p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <ShieldCheck className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm">{admin.full_name}</p>
                      <p className="text-xs text-muted-foreground">{admin.email}</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(admin)}><Pencil className="h-3.5 w-3.5" /></Button>
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <StatusBadge status={admin.role} />
                  {admin.is_active ? <span className="text-xs text-green-600 font-medium">Active</span> : <span className="text-xs text-red-600 font-medium">Deactivated</span>}
                </div>
                <div className="text-xs text-muted-foreground space-y-0.5">
                  <p>Last login: {admin.last_login_at ? formatDistanceToNow(parseISO(admin.last_login_at), { addSuffix: true }) : "Never"}</p>
                  <p>Added: {safe(admin.created_at, "MMM d, yyyy")}</p>
                </div>
                {admin.last_login_at && (() => {
                  const daysSince = Math.floor((Date.now() - new Date(admin.last_login_at).getTime()) / 86400000);
                  return daysSince > 30 ? (
                    <p className="text-xs text-amber-600 font-medium mt-2">Inactive for {daysSince} days — consider deactivating</p>
                  ) : null;
                })()}
              </div>
            ))}
          </div>

          {/* Inactive */}
          {inactive.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-3">Deactivated ({inactive.length})</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {inactive.map((admin) => (
                  <div key={admin.id} className="rounded-xl border bg-card p-5 opacity-60">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-semibold text-sm">{admin.full_name}</p>
                        <p className="text-xs text-muted-foreground">{admin.email}</p>
                      </div>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(admin)}><Pencil className="h-3.5 w-3.5" /></Button>
                    </div>
                    <StatusBadge status={admin.role} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><UserPlus className="h-5 w-5" /> {form.id ? "Edit Admin" : "Add Admin"}</DialogTitle>
            <DialogDescription>
              {form.id ? "Update this admin's role and status." : "Enter the email of an existing app user to grant them admin access."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label>Full Name</Label><Input value={form.full_name} onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))} placeholder="John Doe" /></div>
            <div className="space-y-2"><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="admin@taskconnect.com" disabled={!!form.id} /></div>
            <div className="space-y-2"><Label>Role</Label>
              <select className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
                {ROLES.map((r) => <option key={r} value={r}>{r.replace("_", " ")}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-3">
              <input type="checkbox" id="admin_active" checked={form.is_active} onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} className="h-4 w-4 rounded border" />
              <Label htmlFor="admin_active">Active</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={!form.full_name || !form.email || upsert.isPending}>{upsert.isPending ? "Saving..." : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
