import { useState, useMemo } from "react";
import { type ColumnDef } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import { Search, Plus, Pencil, AlertTriangle } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { DataTable } from "@/components/DataTable";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { usePromotions, useUpsertPromotion, EMPTY_FORM, type PromotionRow, type PromoForm } from "./usePromotions";

function safe(d: string | null | undefined, f: string) { if (!d) return "—"; try { return format(parseISO(d), f); } catch { return "—"; } }

function BannerPreview({ form }: { form: PromoForm }) {
  return (
    <div className="rounded-xl overflow-hidden shadow-lg" style={{
      background: `linear-gradient(135deg, ${form.gradient_start || "#6366f1"}, ${form.gradient_end || "#ec4899"})`,
      minHeight: 140,
    }}>
      <div className="p-5 text-white">
        {form.tag && <span className="inline-block text-xs font-bold uppercase tracking-wider bg-white/20 backdrop-blur-sm rounded-full px-3 py-1 mb-2">{form.tag}</span>}
        <h3 className="text-xl font-bold leading-tight">{form.title || "Promotion Title"}</h3>
        {form.subtitle && <p className="text-sm mt-1 opacity-90">{form.subtitle}</p>}
        {form.discount_percentage && (
          <p className="text-3xl font-black mt-2">{form.discount_percentage}% OFF</p>
        )}
      </div>
    </div>
  );
}

export function PromotionsPage() {
  const [search, setSearch] = useState("");
  const [isActive, setIsActive] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const { data, isLoading, error } = usePromotions(search, isActive, page, pageSize);
  const upsert = useUpsertPromotion();

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<PromoForm>(EMPTY_FORM);
  const totalCount = data?.[0]?.total_count ?? 0;
  const expiredActive = data?.filter((p) => p.is_expired) ?? [];

  const openCreate = () => { setForm(EMPTY_FORM); setFormOpen(true); };
  const openEdit = (p: PromotionRow) => {
    setForm({
      id: p.id, title: p.title, subtitle: p.subtitle || "", tag: p.tag || "",
      category: p.category || "", promo_type: p.promo_type,
      discount_percentage: p.discount_percentage?.toString() || "",
      gradient_start: p.gradient_start || "#6366f1", gradient_end: p.gradient_end || "#ec4899",
      is_active: p.is_active,
      starts_at: p.starts_at ? p.starts_at.slice(0, 16) : "",
      expires_at: p.expires_at ? p.expires_at.slice(0, 16) : "",
    });
    setFormOpen(true);
  };

  const handleSave = async () => {
    await upsert.mutateAsync(form);
    setFormOpen(false);
  };

  const upd = <K extends keyof PromoForm>(k: K, v: PromoForm[K]) => setForm((f) => ({ ...f, [k]: v }));

  const columns = useMemo<ColumnDef<PromotionRow, unknown>[]>(() => [
    { accessorKey: "title", header: "Title", cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <div className="h-8 w-8 rounded-md shrink-0" style={{ background: `linear-gradient(135deg, ${row.original.gradient_start || "#6366f1"}, ${row.original.gradient_end || "#ec4899"})` }} />
        <span className="text-sm font-medium max-w-[180px] truncate block">{row.original.title}</span>
      </div>
    )},
    { accessorKey: "promo_type", header: "Type", cell: ({ getValue }) => <StatusBadge status={getValue() as string} /> },
    { accessorKey: "discount_percentage", header: "Discount", cell: ({ getValue }) => { const v = getValue() as number | null; return v ? <span className="text-sm font-medium">{v}%</span> : <span className="text-xs text-muted-foreground">—</span>; } },
    { accessorKey: "tag", header: "Tag", cell: ({ getValue }) => <span className="text-sm">{(getValue() as string) || "—"}</span> },
    { accessorKey: "is_active", header: "Active", cell: ({ row }) => (
      <div className="flex items-center gap-1">
        {row.original.is_active ? <span className="text-xs font-medium text-green-700 bg-green-100 px-2 py-0.5 rounded-full">Active</span> : <span className="text-xs text-muted-foreground">Inactive</span>}
        {row.original.is_expired && <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />}
      </div>
    )},
    { accessorKey: "starts_at", header: "Starts", cell: ({ getValue }) => <span className="text-sm">{safe(getValue() as string, "MMM d, yyyy")}</span> },
    { accessorKey: "expires_at", header: "Expires", cell: ({ getValue }) => <span className="text-sm">{safe(getValue() as string, "MMM d, yyyy")}</span> },
    { accessorKey: "created_at", header: "Created", cell: ({ getValue }) => <span className="text-sm">{safe(getValue() as string, "MMM d, yyyy")}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); openEdit(row.original); }}>
        <Pencil className="h-3.5 w-3.5" />
      </Button>
    )},
  ], []);

  return (
    <div className="space-y-4">
      <PageHeader title="Promotions" description={`${totalCount} promotions`}
        action={<Button onClick={openCreate} className="gap-2"><Plus className="h-4 w-4" /> New Promotion</Button>} />

      {expiredActive.length > 0 && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          <span><strong>{expiredActive.length} active promotion(s) past expiry date</strong> — consider deactivating them.</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search title or tag..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} className="pl-8" />
        </div>
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={isActive} onChange={(e) => { setIsActive(e.target.value); setPage(0); }}>
          <option value="">All</option><option value="true">Active</option><option value="false">Inactive</option>
        </select>
      </div>

      <DataTable columns={columns} data={data ?? []} loading={isLoading} error={error?.message} pageSize={pageSize}
        serverPagination={{ pageIndex: page, pageSize, totalCount, onPageChange: setPage,
          onPageSizeChange: (size) => { setPageSize(size); setPage(0); } }} />

      {/* Create/Edit Dialog with Live Preview */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-auto">
          <DialogHeader><DialogTitle>{form.id ? "Edit Promotion" : "New Promotion"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6">
            {/* Form */}
            <div className="space-y-4">
              <div className="space-y-1"><Label>Title</Label><Input value={form.title} onChange={(e) => upd("title", e.target.value)} placeholder="Summer Sale" /></div>
              <div className="space-y-1"><Label>Subtitle</Label><Input value={form.subtitle} onChange={(e) => upd("subtitle", e.target.value)} placeholder="Limited time offer" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label>Tag</Label><Input value={form.tag} onChange={(e) => upd("tag", e.target.value)} placeholder="HOT DEAL" /></div>
                <div className="space-y-1"><Label>Category</Label><Input value={form.category} onChange={(e) => upd("category", e.target.value)} placeholder="cleaning" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label>Type</Label>
                  <select className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={form.promo_type} onChange={(e) => upd("promo_type", e.target.value)}>
                    <option value="trending">Trending</option><option value="seasonal">Seasonal</option><option value="flash_sale">Flash Sale</option><option value="new_user">New User</option>
                  </select>
                </div>
                <div className="space-y-1"><Label>Discount %</Label><Input type="number" value={form.discount_percentage} onChange={(e) => upd("discount_percentage", e.target.value)} placeholder="20" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Gradient Start</Label>
                  <div className="flex items-center gap-2">
                    <input type="color" value={form.gradient_start} onChange={(e) => upd("gradient_start", e.target.value)} className="h-9 w-12 rounded border cursor-pointer" />
                    <Input value={form.gradient_start} onChange={(e) => upd("gradient_start", e.target.value)} className="flex-1" />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>Gradient End</Label>
                  <div className="flex items-center gap-2">
                    <input type="color" value={form.gradient_end} onChange={(e) => upd("gradient_end", e.target.value)} className="h-9 w-12 rounded border cursor-pointer" />
                    <Input value={form.gradient_end} onChange={(e) => upd("gradient_end", e.target.value)} className="flex-1" />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label>Starts At</Label><Input type="datetime-local" value={form.starts_at} onChange={(e) => upd("starts_at", e.target.value)} /></div>
                <div className="space-y-1"><Label>Expires At</Label><Input type="datetime-local" value={form.expires_at} onChange={(e) => upd("expires_at", e.target.value)} /></div>
              </div>
              <div className="space-y-1">
                <Label>Status</Label>
                <select className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={String(form.is_active)} onChange={(e) => upd("is_active", e.target.value === "true")}>
                  <option value="true">Active</option><option value="false">Inactive</option>
                </select>
              </div>
            </div>

            {/* Live Preview */}
            <div className="space-y-3">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Live Preview</p>
              <BannerPreview form={form} />
              <p className="text-xs text-muted-foreground">This is how the banner appears on the mobile app's home carousel.</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={!form.title || upsert.isPending}>
              {upsert.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
