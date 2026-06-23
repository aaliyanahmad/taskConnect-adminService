import { useState } from "react";
import { Plus, Pencil, Trash2, GripVertical } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/StatusBadge";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useFaqs, useUpsertFaq, useDeleteFaq, type FaqRow } from "./useSettings";

const CATEGORIES = ["General", "Contact", "Payment", "Account"];

interface FaqForm { id?: string; question: string; answer: string; category: string; sort_order: number; is_active: boolean }
const EMPTY: FaqForm = { question: "", answer: "", category: "General", sort_order: 0, is_active: true };

export function FAQsPage() {
  const { data, isLoading } = useFaqs();
  const upsert = useUpsertFaq();
  const deleteFaq = useDeleteFaq();

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FaqForm>(EMPTY);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const openCreate = () => { setForm(EMPTY); setFormOpen(true); };
  const openEdit = (f: FaqRow) => {
    setForm({ id: f.id, question: f.question, answer: f.answer, category: f.category || "General", sort_order: f.sort_order, is_active: f.is_active });
    setFormOpen(true);
  };

  const handleSave = async () => { await upsert.mutateAsync(form); setFormOpen(false); };

  if (isLoading) return <LoadingSkeleton rows={6} />;

  const grouped = CATEGORIES.map((cat) => ({
    category: cat,
    items: (data ?? []).filter((f) => (f.category || "General") === cat),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="space-y-6">
      <PageHeader title="FAQs" description={`${data?.length ?? 0} questions`}
        action={<Button onClick={openCreate} className="gap-2"><Plus className="h-4 w-4" /> Add FAQ</Button>} />

      {!data || data.length === 0 ? <EmptyState title="No FAQs" description="Add your first FAQ." /> : (
        <div className="space-y-6">
          {grouped.map((g) => (
            <div key={g.category}>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">{g.category}</h3>
              <div className="space-y-2">
                {g.items.map((faq) => (
                  <div key={faq.id} className={`rounded-xl border bg-card p-4 ${!faq.is_active ? "opacity-50" : ""}`}>
                    <div className="flex items-start gap-3">
                      <GripVertical className="h-4 w-4 text-muted-foreground mt-1 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-semibold text-sm">{faq.question}</p>
                          {!faq.is_active && <StatusBadge status="inactive" />}
                          <span className="text-xs text-muted-foreground ml-auto">#{faq.sort_order}</span>
                        </div>
                        <p className="text-sm text-muted-foreground">{faq.answer}</p>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(faq)}><Pencil className="h-3.5 w-3.5" /></Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDeleteTarget(faq.id)}><Trash2 className="h-3.5 w-3.5 text-red-500" /></Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{form.id ? "Edit FAQ" : "New FAQ"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label>Question</Label><Input value={form.question} onChange={(e) => setForm((f) => ({ ...f, question: e.target.value }))} placeholder="How do I...?" /></div>
            <div className="space-y-2"><Label>Answer</Label>
              <textarea className="flex w-full rounded-md border bg-transparent px-3 py-2 text-sm min-h-[100px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={form.answer} onChange={(e) => setForm((f) => ({ ...f, answer: e.target.value }))} placeholder="The answer is..." />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Category</Label>
                <select className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="space-y-2"><Label>Sort Order</Label><Input type="number" value={form.sort_order} onChange={(e) => setForm((f) => ({ ...f, sort_order: Number(e.target.value) }))} /></div>
            </div>
            <div className="flex items-center gap-3">
              <input type="checkbox" id="faq_active" checked={form.is_active} onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} className="h-4 w-4 rounded border" />
              <Label htmlFor="faq_active">Active</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={!form.question || !form.answer || upsert.isPending}>{upsert.isPending ? "Saving..." : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <ConfirmDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}
        title="Delete FAQ" description="This will permanently remove this FAQ from the mobile app."
        confirmLabel="Delete" variant="destructive"
        onConfirm={async () => { if (deleteTarget) await deleteFaq.mutateAsync(deleteTarget); setDeleteTarget(null); }}
        loading={deleteFaq.isPending} />
    </div>
  );
}
