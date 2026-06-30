import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { type ColumnDef } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import {
  Search, Star, Flag, FlagOff, Eye, EyeOff, Trash2, AlertTriangle,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { DataTable } from "@/components/DataTable";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils";
import {
  useReviewsList, useLowRatedUsers, useToggleFlag, useTogglePublic, useSoftDeleteReview,
  type ReviewRow, type ReviewsFilters, type LowRatedUser,
} from "./useReviews";

function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={`h-3 w-3 ${i < rating ? "fill-amber-400 text-amber-400" : "fill-muted text-muted-foreground/30"}`} />
      ))}
    </span>
  );
}

export function ReviewsPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<ReviewsFilters>({
    search: "", is_flagged: "", reviewer_role: "", min_rating: "", max_rating: "",
    page: 0, pageSize: 20,
  });
  const [searchInput, setSearchInput] = useState("");
  const { data, isLoading, error } = useReviewsList(filters);
  const lowRated = useLowRatedUsers();
  const flagMutation = useToggleFlag();
  const publicMutation = useTogglePublic();
  const deleteMutation = useSoftDeleteReview();
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const totalCount = data?.[0]?.total_count ?? 0;

  const columns = useMemo<ColumnDef<ReviewRow, unknown>[]>(() => [
    { accessorKey: "task_title", header: "Task", cell: ({ row }) => (
      <button className="text-sm text-primary hover:underline max-w-[140px] truncate block text-left"
        onClick={(e) => { e.stopPropagation(); navigate(`/tasks/${row.original.task_id}`); }}>{row.original.task_title}</button>
    )},
    { accessorKey: "reviewer_name", header: "Reviewer", cell: ({ row }) => (
      <button className="text-sm text-primary hover:underline" onClick={(e) => { e.stopPropagation(); navigate(`/users/${row.original.reviewer_id}`); }}>{row.original.reviewer_name}</button>
    )},
    { accessorKey: "reviewee_name", header: "Reviewee", cell: ({ row }) => (
      <button className="text-sm text-primary hover:underline" onClick={(e) => { e.stopPropagation(); navigate(`/users/${row.original.reviewee_id}`); }}>{row.original.reviewee_name}</button>
    )},
    { accessorKey: "reviewer_role", header: "Role", cell: ({ getValue }) => <StatusBadge status={getValue() as string} /> },
    { accessorKey: "rating", header: "Rating", cell: ({ getValue }) => <Stars rating={getValue() as number} /> },
    { accessorKey: "comment", header: "Comment", cell: ({ getValue }) => <span className="text-sm text-muted-foreground max-w-[180px] truncate block">{(getValue() as string) || "—"}</span> },
    { accessorKey: "is_public", header: "Public", cell: ({ row }) => (
      <Button variant="ghost" size="icon" className="h-7 w-7"
        onClick={(e) => { e.stopPropagation(); publicMutation.mutate({ reviewId: row.original.id, isPublic: !row.original.is_public }); }}>
        {row.original.is_public ? <Eye className="h-3.5 w-3.5 text-green-600" /> : <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />}
      </Button>
    )},
    { accessorKey: "is_flagged", header: "Flagged", cell: ({ row }) => (
      <Button variant="ghost" size="icon" className="h-7 w-7"
        onClick={(e) => { e.stopPropagation(); flagMutation.mutate({ reviewId: row.original.id, flagged: !row.original.is_flagged, reason: "Flagged by admin" }); }}>
        {row.original.is_flagged ? <Flag className="h-3.5 w-3.5 text-red-500 fill-red-500" /> : <FlagOff className="h-3.5 w-3.5 text-muted-foreground" />}
      </Button>
    )},
    { accessorKey: "created_at", header: "Date", cell: ({ getValue }) => { try { return <span className="text-sm">{format(parseISO(getValue() as string), "MMM d, yyyy")}</span>; } catch { return <span>—</span>; } } },
    { id: "actions", header: "", cell: ({ row }) => (
      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); setDeleteTarget(row.original.id); }}>
        <Trash2 className="h-3.5 w-3.5 text-red-500" />
      </Button>
    )},
  ], [navigate, flagMutation, publicMutation]);

  const set = (key: keyof ReviewsFilters, val: string) => setFilters((f) => ({ ...f, [key]: val, page: 0 }));

  return (
    <div className="space-y-6">
      <PageHeader title="Reviews & Ratings" description={`${totalCount} reviews`} />

      {/* Low-rated users card */}
      {lowRated.data && lowRated.data.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
          <h3 className="font-semibold text-sm flex items-center gap-2 mb-3">
            <AlertTriangle className="h-4 w-4 text-amber-600" /> Users with consistently low ratings
          </h3>
          <div className="flex flex-wrap gap-3">
            {lowRated.data.map((u: LowRatedUser) => (
              <button key={u.user_id} className="flex items-center gap-2 rounded-lg border bg-white p-2 pr-4 hover:shadow-sm transition-shadow"
                onClick={() => navigate(`/users/${u.user_id}`)}>
                <Avatar className="h-7 w-7">
                  {u.profile_image && <AvatarImage src={u.profile_image} />}
                  <AvatarFallback className="text-xs">{getInitials(u.full_name || "?")}</AvatarFallback>
                </Avatar>
                <div className="text-left">
                  <p className="text-sm font-medium">{u.full_name}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    {Number(u.avg_rating).toFixed(1)} ({u.total_reviews} reviews)
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search comment or user..." value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && set("search", searchInput)} className="pl-8" />
        </div>
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={filters.is_flagged} onChange={(e) => set("is_flagged", e.target.value)}>
          <option value="">All</option><option value="true">Flagged</option><option value="false">Not flagged</option>
        </select>
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={filters.reviewer_role} onChange={(e) => set("reviewer_role", e.target.value)}>
          <option value="">All Roles</option><option value="client">Client</option><option value="tasker">Tasker</option>
        </select>
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={filters.min_rating} onChange={(e) => set("min_rating", e.target.value)}>
          <option value="">Min Rating</option>{[1,2,3,4,5].map((r) => <option key={r} value={r}>{r}+</option>)}
        </select>
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={filters.max_rating} onChange={(e) => set("max_rating", e.target.value)}>
          <option value="">Max Rating</option>{[1,2,3,4,5].map((r) => <option key={r} value={r}>{r} & below</option>)}
        </select>
      </div>

      <DataTable columns={columns} data={data ?? []} loading={isLoading} error={error?.message} pageSize={filters.pageSize}
        serverPagination={{ pageIndex: filters.page, pageSize: filters.pageSize, totalCount,
          onPageChange: (page) => setFilters((f) => ({ ...f, page })),
          onPageSizeChange: (pageSize) => setFilters((f) => ({ ...f, page: 0, pageSize })) }} />

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}
        title="Delete Review" description="This soft-deletes the review. It won't appear on the user's profile but is preserved in the database for audit."
        confirmLabel="Delete" variant="destructive"
        onConfirm={async () => { if (deleteTarget) await deleteMutation.mutateAsync(deleteTarget); setDeleteTarget(null); }}
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
