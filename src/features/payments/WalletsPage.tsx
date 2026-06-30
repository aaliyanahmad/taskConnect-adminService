import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { type ColumnDef } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import { Search, Snowflake, DollarSign, ArrowUpDown } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { DataTable } from "@/components/DataTable";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState } from "@/components/EmptyState";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { formatCurrency } from "@/lib/utils";
import {
  useWalletsList, useWalletTransactions, useToggleWalletFrozen, useAdjustWallet,
  type WalletRow, type WalletsFilters, type TxnRow,
} from "./useFinance";

function safe(d: string | null | undefined, fmt: string) { if (!d) return "—"; try { return format(parseISO(d), fmt); } catch { return "—"; } }

export function WalletsPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<WalletsFilters>({ search: "", is_frozen: "", page: 0, pageSize: 20 });
  const [searchInput, setSearchInput] = useState("");
  const { data, isLoading, error } = useWalletsList(filters);
  const totalCount = data?.[0]?.total_count ?? 0;

  const [selected, setSelected] = useState<WalletRow | null>(null);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustReason, setAdjustReason] = useState("");
  const [freezeConfirm, setFreezeConfirm] = useState<WalletRow | null>(null);

  const walletTxns = useWalletTransactions(selected?.wallet_id ?? null);
  const toggleFrozen = useToggleWalletFrozen();
  const adjustWallet = useAdjustWallet();

  const columns = useMemo<ColumnDef<WalletRow, unknown>[]>(() => [
    { accessorKey: "user_name", header: "User", cell: ({ row }) => (
      <button className="text-sm font-medium text-primary hover:underline" onClick={(e) => { e.stopPropagation(); navigate(`/users/${row.original.user_id}`); }}>{row.original.user_name}</button>
    )},
    { accessorKey: "balance", header: "Balance", cell: ({ getValue }) => <span className="text-sm font-bold">{formatCurrency(getValue() as number)}</span> },
    { accessorKey: "total_earned", header: "Earned", cell: ({ getValue }) => <span className="text-sm">{formatCurrency(getValue() as number)}</span> },
    { accessorKey: "total_spent", header: "Spent", cell: ({ getValue }) => <span className="text-sm">{formatCurrency(getValue() as number)}</span> },
    { accessorKey: "total_withdrawn", header: "Withdrawn", cell: ({ getValue }) => <span className="text-sm">{formatCurrency(getValue() as number)}</span> },
    { accessorKey: "total_topped_up", header: "Topped Up", cell: ({ getValue }) => <span className="text-sm">{formatCurrency(getValue() as number)}</span> },
    { accessorKey: "is_frozen", header: "Frozen", cell: ({ getValue }) => getValue() ? <span className="text-xs font-medium text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">Frozen</span> : <span className="text-xs text-muted-foreground">—</span> },
    { accessorKey: "updated_at", header: "Updated", cell: ({ getValue }) => <span className="text-sm">{safe(getValue() as string, "MMM d, yyyy")}</span> },
  ], [navigate]);

  const set = (key: keyof WalletsFilters, val: string) => setFilters((f) => ({ ...f, [key]: val, page: 0 }));

  return (
    <div className="space-y-4">
      <PageHeader title="Wallets" description={`${totalCount} wallets`} />
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search user..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && set("search", searchInput)} className="pl-8" />
        </div>
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={filters.is_frozen} onChange={(e) => set("is_frozen", e.target.value)}>
          <option value="">All</option><option value="true">Frozen</option><option value="false">Active</option>
        </select>
      </div>

      <DataTable columns={columns} data={data ?? []} loading={isLoading} error={error?.message}
        pageSize={filters.pageSize} onRowClick={(row) => setSelected(row)}
        serverPagination={{ pageIndex: filters.page, pageSize: filters.pageSize, totalCount,
          onPageChange: (page) => setFilters((f) => ({ ...f, page })),
          onPageSizeChange: (pageSize) => setFilters((f) => ({ ...f, page: 0, pageSize })) }} />

      {/* Wallet Detail Drawer */}
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-auto">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {selected.user_name}'s Wallet
                  {selected.is_frozen && <span className="text-xs font-medium text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">Frozen</span>}
                </DialogTitle>
              </DialogHeader>

              <div className="grid grid-cols-3 gap-3 text-sm">
                <div className="rounded-lg border p-3"><p className="text-muted-foreground">Balance</p><p className="text-lg font-bold">{formatCurrency(selected.balance)}</p></div>
                <div className="rounded-lg border p-3"><p className="text-muted-foreground">Earned</p><p className="font-medium">{formatCurrency(selected.total_earned)}</p></div>
                <div className="rounded-lg border p-3"><p className="text-muted-foreground">Spent</p><p className="font-medium">{formatCurrency(selected.total_spent)}</p></div>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="gap-1" onClick={() => setFreezeConfirm(selected)}>
                  <Snowflake className="h-3.5 w-3.5" /> {selected.is_frozen ? "Unfreeze" : "Freeze"}
                </Button>
                <Button variant="outline" size="sm" className="gap-1" onClick={() => setAdjustOpen(true)}>
                  <DollarSign className="h-3.5 w-3.5" /> Adjust Balance
                </Button>
              </div>

              <div>
                <h4 className="font-semibold text-sm mb-2 flex items-center gap-1"><ArrowUpDown className="h-3.5 w-3.5" /> Transactions</h4>
                {walletTxns.isLoading ? <LoadingSkeleton rows={3} /> :
                 !walletTxns.data?.length ? <EmptyState title="No transactions" /> : (
                  <div className="max-h-[300px] overflow-auto rounded-md border">
                    <table className="w-full text-sm">
                      <thead className="sticky top-0 bg-muted"><tr>
                        <th className="p-2 text-left text-xs font-medium">Type</th>
                        <th className="p-2 text-right text-xs font-medium">Amount</th>
                        <th className="p-2 text-right text-xs font-medium">After</th>
                        <th className="p-2 text-left text-xs font-medium">Status</th>
                        <th className="p-2 text-left text-xs font-medium">Date</th>
                      </tr></thead>
                      <tbody>{walletTxns.data.map((t: TxnRow) => {
                        const isCredit = t.amount > 0;
                        return (
                          <tr key={t.id} className="border-t">
                            <td className="p-2"><StatusBadge status={t.type} /></td>
                            <td className={`p-2 text-right font-medium ${isCredit ? "text-green-600" : "text-red-600"}`}>{isCredit ? "+" : ""}{formatCurrency(t.amount)}</td>
                            <td className="p-2 text-right">{formatCurrency(t.balance_after)}</td>
                            <td className="p-2"><StatusBadge status={t.status} /></td>
                            <td className="p-2 text-muted-foreground">{safe(t.created_at, "MMM d, h:mm a")}</td>
                          </tr>
                        );
                      })}</tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Freeze confirm */}
      <ConfirmDialog
        open={!!freezeConfirm} onOpenChange={() => setFreezeConfirm(null)}
        title={freezeConfirm?.is_frozen ? "Unfreeze Wallet" : "Freeze Wallet"}
        description={freezeConfirm?.is_frozen
          ? "This will allow the user to make withdrawals and transactions again."
          : "Freezing prevents all withdrawals and spending. Use during fraud investigations."}
        confirmLabel={freezeConfirm?.is_frozen ? "Unfreeze" : "Freeze"}
        variant={freezeConfirm?.is_frozen ? "default" : "destructive"}
        onConfirm={async () => {
          if (!freezeConfirm) return;
          await toggleFrozen.mutateAsync({ walletId: freezeConfirm.wallet_id, frozen: !freezeConfirm.is_frozen });
          setFreezeConfirm(null); setSelected(null);
        }}
        loading={toggleFrozen.isPending}
      />

      {/* Adjust Balance dialog */}
      <Dialog open={adjustOpen} onOpenChange={setAdjustOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Manual Balance Adjustment</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Positive = credit, Negative = debit. A wallet_transactions row will be created automatically.</p>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Amount (PKR)</Label><Input type="number" value={adjustAmount} onChange={(e) => setAdjustAmount(e.target.value)} placeholder="e.g. 500 or -200" /></div>
            <div className="space-y-1"><Label>Reason (required)</Label><Input value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} placeholder="Goodwill credit for..." /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAdjustOpen(false)}>Cancel</Button>
            <Button disabled={!adjustAmount || !adjustReason || adjustWallet.isPending}
              onClick={async () => {
                if (!selected) return;
                await adjustWallet.mutateAsync({ userId: selected.user_id, amount: Number(adjustAmount), reason: adjustReason });
                setAdjustOpen(false); setAdjustAmount(""); setAdjustReason(""); setSelected(null);
              }}>
              {adjustWallet.isPending ? "Processing..." : "Submit"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
