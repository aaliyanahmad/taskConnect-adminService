import { format, parseISO } from "date-fns";
import {
  ClipboardList, CheckCircle2, Star, Wallet, Users, Link2, Copy,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import type { UserDetail } from "../useUsers";

interface Props { user: UserDetail }

function Stat({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string | number }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border p-3">
      <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="font-semibold text-sm">{value}</p>
      </div>
    </div>
  );
}

export function OverviewTab({ user }: Props) {
  return (
    <div className="space-y-6 pt-2">
      {/* Stats grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <Stat icon={ClipboardList} label="Tasks Posted" value={user.total_tasks_posted} />
        <Stat icon={CheckCircle2} label="Tasks Done" value={user.total_tasks_done} />
        <Stat icon={Star} label="Avg Rating" value={user.avg_rating > 0 ? Number(user.avg_rating).toFixed(1) : "—"} />
        <Stat icon={Star} label="Total Reviews" value={user.total_reviews} />
        <Stat icon={Wallet} label="Wallet Balance" value={user.wallet ? formatCurrency(user.wallet.balance) : "—"} />
      </div>

      {/* Wallet summary */}
      {user.wallet && (
        <div className="rounded-xl border bg-card p-4">
          <h4 className="font-semibold mb-3">Wallet Summary</h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div><p className="text-muted-foreground">Total Earned</p><p className="font-medium">{formatCurrency(user.wallet.total_earned)}</p></div>
            <div><p className="text-muted-foreground">Total Spent</p><p className="font-medium">{formatCurrency(user.wallet.total_spent)}</p></div>
            <div><p className="text-muted-foreground">Total Withdrawn</p><p className="font-medium">{formatCurrency(user.wallet.total_withdrawn)}</p></div>
            <div><p className="text-muted-foreground">Frozen</p><p className="font-medium">{user.wallet.is_frozen ? "Yes" : "No"}</p></div>
          </div>
        </div>
      )}

      {/* Bio & info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border bg-card p-4">
          <h4 className="font-semibold mb-3">Profile Info</h4>
          <div className="space-y-2 text-sm">
            {user.bio && <div><p className="text-muted-foreground">Bio</p><p>{user.bio}</p></div>}
            <div><p className="text-muted-foreground">Address</p><p>{[user.address, user.city, user.state].filter(Boolean).join(", ") || "—"}</p></div>
            <div><p className="text-muted-foreground">Online</p><p>{user.is_online ? "Yes" : `Last seen ${user.last_seen_at ? format(parseISO(user.last_seen_at), "MMM d, yyyy h:mm a") : "—"}`}</p></div>
          </div>
        </div>

        {/* Referral info */}
        <div className="rounded-xl border bg-card p-4">
          <h4 className="font-semibold mb-3">Referrals</h4>
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <Link2 className="h-4 w-4 text-muted-foreground" />
              <p className="text-muted-foreground">Referred by:</p>
              <p className="font-medium">{user.referrer_name || "—"}</p>
            </div>
            <div className="flex items-center gap-2">
              <Copy className="h-4 w-4 text-muted-foreground" />
              <p className="text-muted-foreground">Code:</p>
              <p className="font-mono text-xs bg-muted px-2 py-0.5 rounded">{user.referral_code || "—"}</p>
            </div>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <p className="text-muted-foreground">Referrals made:</p>
              <p className="font-medium">{user.referrals_made}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
