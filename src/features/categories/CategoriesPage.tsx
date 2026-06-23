import { useState } from "react";
import { format, parseISO } from "date-fns";
import { Plus, Pencil, AlertTriangle } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/StatusBadge";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { useCategories, useUpsertCategory, type CategoryRow } from "@/features/tasks/useTasks";

interface FormState {
  id?: string;
  name: string;
  icon_name: string;
  color_hex: string;
  is_active: boolean;
  sort_order: number;
}

const EMPTY_FORM: FormState = { name: "", icon_name: "", color_hex: "#6366f1", is_active: true, sort_order: 0 };

export function CategoriesPage() {
  const { data, isLoading } = useCategories();
  const upsert = useUpsertCategory();
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [deactivateWarning, setDeactivateWarning] = useState<CategoryRow | null>(null);

  const openCreate = () => { setForm(EMPTY_FORM); setFormOpen(true); };
  const openEdit = (cat: CategoryRow) => {
    setForm({
      id: cat.id, name: cat.name, icon_name: cat.icon_name || "",
      color_hex: cat.color_hex || "#6366f1", is_active: cat.is_active, sort_order: cat.sort_order,
    });
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!form.is_active && form.id) {
      const cat = data?.find((c) => c.id === form.id);
      if (cat && cat.active_task_count > 0) {
        setFormOpen(false);
        setDeactivateWarning(cat);
        return;
      }
    }
    await upsert.mutateAsync(form);
    setFormOpen(false);
  };

  const confirmDeactivate = async () => {
    await upsert.mutateAsync(form);
    setDeactivateWarning(null);
  };

  if (isLoading) return <LoadingSkeleton rows={6} />;

  return (
    <div className="space-y-4">
      <PageHeader title="Categories" description={`${data?.length ?? 0} categories`}
        action={<Button onClick={openCreate} className="gap-2"><Plus className="h-4 w-4" /> New Category</Button>}
      />

      {!data || data.length === 0 ? (
        <EmptyState title="No categories" description="Create your first category." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {data.map((cat) => (
            <div key={cat.id} className={`rounded-xl border bg-card p-4 transition-shadow hover:shadow-md ${!cat.is_active ? "opacity-60" : ""}`}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg flex items-center justify-center text-white text-lg font-bold shrink-0"
                    style={{ backgroundColor: cat.color_hex || "#6366f1" }}>
                    {cat.icon_name ? cat.icon_name.charAt(0).toUpperCase() : cat.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{cat.name}</p>
                    <p className="text-xs text-muted-foreground">{cat.icon_name || "no icon"}</p>
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(cat)}>
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
              </div>
              <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground">
                <span>{cat.task_count} tasks</span>
                <span>{cat.active_task_count} active</span>
                {!cat.is_active && <StatusBadge status="inactive" />}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Sort: {cat.sort_order} · Created {format(parseISO(cat.created_at), "MMM d, yyyy")}</p>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{form.id ? "Edit Category" : "New Category"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Plumbing" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Icon Name</Label>
                <Input value={form.icon_name} onChange={(e) => setForm((f) => ({ ...f, icon_name: e.target.value }))} placeholder="e.g. plumbing" />
              </div>
              <div className="space-y-2">
                <Label>Color</Label>
                <div className="flex items-center gap-2">
                  <input type="color" value={form.color_hex} onChange={(e) => setForm((f) => ({ ...f, color_hex: e.target.value }))} className="h-9 w-12 rounded border cursor-pointer" />
                  <Input value={form.color_hex} onChange={(e) => setForm((f) => ({ ...f, color_hex: e.target.value }))} className="flex-1" />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Sort Order</Label>
                <Input type="number" value={form.sort_order} onChange={(e) => setForm((f) => ({ ...f, sort_order: Number(e.target.value) }))} />
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <select className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={String(form.is_active)}
                  onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.value === "true" }))}>
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={!form.name || upsert.isPending}>
              {upsert.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deactivation warning */}
      <ConfirmDialog
        open={!!deactivateWarning}
        onOpenChange={() => setDeactivateWarning(null)}
        title="Deactivate Category?"
        description={`"${deactivateWarning?.name}" has ${deactivateWarning?.active_task_count} active tasks. Deactivating will hide it from the Create Task dropdown in the mobile app. Existing tasks won't be affected.`}
        confirmLabel="Deactivate Anyway"
        variant="destructive"
        onConfirm={confirmDeactivate}
        loading={upsert.isPending}
      >
        <div className="flex items-start gap-2 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 p-3 text-sm text-amber-700 dark:text-amber-400">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          <p>This category is still in use. Users with open tasks in this category won't be affected, but new tasks cannot use it.</p>
        </div>
      </ConfirmDialog>
    </div>
  );
}
