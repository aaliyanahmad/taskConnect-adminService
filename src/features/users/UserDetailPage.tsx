import { useParams, useNavigate } from "react-router-dom";
import { format, parseISO } from "date-fns";
import {
  ArrowLeft, Star, MapPin, Phone, Mail, Shield, Calendar,
  Wallet, Ban, UserCheck, AlertTriangle, Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/StatusBadge";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { ErrorState } from "@/components/ErrorState";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { getInitials, formatCurrency } from "@/lib/utils";
import { useUserDetail, useSuspendUser, useDeleteUser } from "./useUsers";
import { useAuth } from "@/features/auth/AuthContext";
import { OverviewTab } from "./tabs/OverviewTab";
import { UserTasksTab } from "./tabs/UserTasksTab";
import { UserOffersTab } from "./tabs/UserOffersTab";
import { UserWalletTab } from "./tabs/UserWalletTab";
import { UserKycTab } from "./tabs/UserKycTab";
import { UserReviewsTab } from "./tabs/UserReviewsTab";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { admin } = useAuth();
  const { data: user, isLoading, error } = useUserDetail(id);
  const suspendMutation = useSuspendUser();
  const deleteMutation = useDeleteUser();

  const [suspendDialog, setSuspendDialog] = useState<{ open: boolean; action: "suspend" | "ban" | "reactivate" }>({ open: false, action: "suspend" });
  const [suspendReason, setSuspendReason] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  if (isLoading) return <LoadingSkeleton rows={8} />;
  if (error || !user) return <ErrorState message={error?.message || "User not found"} onRetry={() => navigate("/users")} />;

  const handleSuspendAction = async () => {
    await suspendMutation.mutateAsync({ userId: user.id, reason: suspendReason, action: suspendDialog.action });
    setSuspendDialog({ open: false, action: "suspend" });
    setSuspendReason("");
  };

  const handleDelete = async () => {
    await deleteMutation.mutateAsync({ userId: user.id });
    navigate("/users", { replace: true });
  };

  return (
    <div className="space-y-6">
      {/* Back button */}
      <Button variant="ghost" size="sm" onClick={() => navigate("/users")} className="gap-2">
        <ArrowLeft className="h-4 w-4" /> Back to Users
      </Button>

      {/* Header card */}
      <div className="rounded-xl border bg-card p-6">
        <div className="flex flex-col sm:flex-row items-start gap-6">
          <Avatar className="h-16 w-16">
            {user.profile_image && <AvatarImage src={user.profile_image} />}
            <AvatarFallback className="text-lg">{getInitials(user.full_name || "?")}</AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold">{user.full_name || "Unnamed User"}</h2>
              <StatusBadge status={user.role} />
              <StatusBadge status={user.v_status} />
              <StatusBadge status={user.account_status} />
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
              {user.email && <span className="flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{user.email}</span>}
              {user.phone && <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{user.phone}</span>}
              {user.city && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{user.city}{user.state ? `, ${user.state}` : ""}</span>}
              <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />Joined {format(parseISO(user.created_at), "MMM d, yyyy")}</span>
              {user.avg_rating > 0 && (
                <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{Number(user.avg_rating).toFixed(1)} ({user.total_reviews} reviews)</span>
              )}
              {user.wallet && (
                <span className="flex items-center gap-1"><Wallet className="h-3.5 w-3.5" />{formatCurrency(user.wallet.balance)}</span>
              )}
            </div>
            {user.account_status === "suspended" && user.suspended_reason && (
              <div className="flex items-start gap-2 mt-2 rounded-md bg-orange-50 border border-orange-200 p-3 text-sm">
                <AlertTriangle className="h-4 w-4 text-orange-600 mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium text-orange-800">Suspended</p>
                  <p className="text-orange-700">{user.suspended_reason}</p>
                </div>
              </div>
            )}
          </div>
          {/* Actions */}
          <div className="flex gap-2 shrink-0">
            {admin?.role === "super_admin" && (
              <Button variant="destructive" size="sm" onClick={() => setDeleteDialogOpen(true)}>
                <Trash2 className="h-4 w-4 mr-1" /> Delete
              </Button>
            )}
            {user.account_status === "active" && (
              <>
                <Button variant="outline" size="sm" onClick={() => setSuspendDialog({ open: true, action: "suspend" })}>
                  <Shield className="h-4 w-4 mr-1" /> Suspend
                </Button>
                <Button variant="destructive" size="sm" onClick={() => setSuspendDialog({ open: true, action: "ban" })}>
                  <Ban className="h-4 w-4 mr-1" /> Ban
                </Button>
              </>
            )}
            {(user.account_status === "suspended" || user.account_status === "banned") && (
              <Button variant="outline" size="sm" onClick={() => setSuspendDialog({ open: true, action: "reactivate" })}>
                <UserCheck className="h-4 w-4 mr-1" /> Reactivate
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
          <TabsTrigger value="offers">Offers</TabsTrigger>
          <TabsTrigger value="wallet">Wallet</TabsTrigger>
          <TabsTrigger value="kyc">KYC Document</TabsTrigger>
          <TabsTrigger value="reviews">Reviews</TabsTrigger>
        </TabsList>
        <TabsContent value="overview"><OverviewTab user={user} /></TabsContent>
        <TabsContent value="tasks"><UserTasksTab userId={user.id} /></TabsContent>
        <TabsContent value="offers"><UserOffersTab userId={user.id} /></TabsContent>
        <TabsContent value="wallet"><UserWalletTab user={user} /></TabsContent>
        <TabsContent value="kyc"><UserKycTab user={user} /></TabsContent>
        <TabsContent value="reviews"><UserReviewsTab userId={user.id} /></TabsContent>
      </Tabs>

      {/* Suspend/Ban/Reactivate dialog */}
      <ConfirmDialog
        open={suspendDialog.open}
        onOpenChange={(o) => { setSuspendDialog((d) => ({ ...d, open: o })); setSuspendReason(""); }}
        title={suspendDialog.action === "ban" ? "Ban User" : suspendDialog.action === "suspend" ? "Suspend User" : "Reactivate User"}
        description={
          suspendDialog.action === "ban"
            ? "This will permanently ban the user. This action requires confirmation."
            : suspendDialog.action === "suspend"
            ? "This will temporarily suspend the user's account."
            : "This will reactivate the user's account."
        }
        confirmLabel={suspendDialog.action === "ban" ? "Ban User" : suspendDialog.action === "suspend" ? "Suspend" : "Reactivate"}
        variant={suspendDialog.action === "ban" ? "destructive" : "default"}
        typeToConfirm={suspendDialog.action === "ban" ? "BAN" : undefined}
        onConfirm={handleSuspendAction}
        loading={suspendMutation.isPending}
      >
        {suspendDialog.action !== "reactivate" && (
          <div className="space-y-2">
            <Label>Reason</Label>
            <Input
              placeholder="Enter reason..."
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
            />
          </div>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete User"
        description="This permanently revokes the user's access and anonymizes their personal profile data. Tasks, reviews, messages, and financial history are retained for operational and audit integrity. This action cannot be undone."
        confirmLabel="Delete User"
        variant="destructive"
        typeToConfirm="DELETE"
        onConfirm={handleDelete}
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
