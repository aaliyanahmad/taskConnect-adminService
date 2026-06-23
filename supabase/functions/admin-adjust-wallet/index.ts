// supabase/functions/admin-adjust-wallet/index.ts
//
// Manual wallet balance correction (goodwill credit, fixing a reconciliation
// error, manual refund not tied to a task, etc.). This is the most
// sensitive financial action in the whole admin panel — restricted to
// super_admin only per the plan (Phase 6.1).
//
// Never edits wallets.balance directly from this function's own code —
// delegates to the same `admin_adjust_wallet_balance` Postgres function
// the rest of the finance functions use, so every balance mutation in the
// system goes through one single, auditable, race-condition-safe code path.
//
// Request body:
//   {
//     "userId": "<uuid>",
//     "amount": <number>,       // positive = credit, negative = debit
//     "reason": "<string>"      // required, mandatory justification
//   }
//
// Response:
//   200 { "success": true, "userId": "<uuid>", "newBalance": <number> }

import { handleOptions, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { requireAdmin, AdminAuthError } from "../_shared/auth.ts";
import { getAdminClient } from "../_shared/admin-client.ts";
import { writeAuditLog, extractIp } from "../_shared/audit.ts";
import { sendNotification } from "../_shared/notify.ts";

Deno.serve(async (req: Request) => {
  const preflight = handleOptions(req);
  if (preflight) return preflight;

  if (req.method !== "POST") {
    return errorResponse("Method not allowed.", 405);
  }

  try {
    const admin = await requireAdmin(req, ["super_admin"]);

    const body = await req.json().catch(() => null);
    const userId = body?.userId as string | undefined;
    const amount = body?.amount as number | undefined;
    const reason = body?.reason as string | undefined;

    if (!userId || typeof userId !== "string") {
      return errorResponse("userId is required.", 400);
    }
    if (typeof amount !== "number" || amount === 0 || !Number.isFinite(amount)) {
      return errorResponse("amount must be a non-zero finite number.", 400);
    }
    if (!reason || typeof reason !== "string" || reason.trim().length === 0) {
      return errorResponse("A reason is required for any manual wallet adjustment.", 400);
    }

    const adminClient = getAdminClient();

    const { data: wallet, error: walletFetchError } = await adminClient
      .from("wallets")
      .select("id, balance, is_frozen")
      .eq("user_id", userId)
      .maybeSingle();

    if (walletFetchError) {
      return errorResponse(`Failed to load wallet: ${walletFetchError.message}`, 500);
    }
    if (!wallet) {
      return errorResponse("No wallet found for this userId.", 404);
    }

    const { data: rpcResult, error: rpcError } = await adminClient.rpc(
      "admin_adjust_wallet_balance",
      {
        p_user_id: userId,
        p_amount: amount,
        p_reason: reason,
        p_admin_id: admin.id,
      },
    );

    if (rpcError) {
      const status = rpcError.message?.includes("insufficient") ? 409 : 500;
      return errorResponse(`Failed to adjust wallet: ${rpcError.message}`, status);
    }

    const newBalance = (rpcResult as { new_balance?: number } | null)?.new_balance ?? null;

    await writeAuditLog({
      adminId: admin.id,
      action: amount > 0 ? "wallet_credit_adjustment" : "wallet_debit_adjustment",
      targetTable: "wallets",
      targetId: wallet.id,
      beforeData: { balance: wallet.balance },
      afterData: { balance: newBalance, adjustment: amount },
      notes: reason,
      ipAddress: extractIp(req),
    });

    await sendNotification({
      userId,
      type: "payment",
      title: amount > 0 ? "Wallet credited" : "Wallet adjusted",
      body:
        amount > 0
          ? `${amount} PKR was credited to your wallet. Reason: ${reason}`
          : `${Math.abs(amount)} PKR was deducted from your wallet. Reason: ${reason}`,
      data: { adjustment: amount, reason },
      actorId: null,
    });

    return jsonResponse({ success: true, userId, newBalance });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return errorResponse(err.message, err.status);
    }
    console.error("admin-adjust-wallet error:", err);
    return errorResponse("Internal server error.", 500);
  }
});
