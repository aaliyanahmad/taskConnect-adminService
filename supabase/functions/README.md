# TaskConnect Admin — Edge Functions

This folder contains the 8 admin-only Supabase Edge Functions specified in
Section 4 of the Admin Panel Rebuild Plan, plus a `_shared/` folder of
common helpers they all use.

```
supabase/functions/
├── _shared/
│   ├── cors.ts              # CORS headers + OPTIONS/JSON response helpers
│   ├── admin-client.ts      # service-role client + caller (anon+JWT) client
│   ├── auth.ts               # requireAdmin() — the trust boundary every function starts with
│   ├── audit.ts               # writeAuditLog() — every mutation logs here
│   └── notify.ts               # sendNotification() — insert into `notifications`
├── admin-approve-kyc/index.ts
├── admin-reject-kyc/index.ts
├── admin-approve-withdrawal/index.ts
├── admin-reject-withdrawal/index.ts
├── admin-adjust-wallet/index.ts
├── admin-suspend-user/index.ts        # handles suspend / ban / reactivate
├── admin-force-refund-task/index.ts
└── admin-send-notification/index.ts
```

## Companion SQL — run this first

These functions call three Postgres RPCs that do NOT exist until you run
**`002_admin_edge_function_rpcs.sql`** (provided alongside this package):

- `admin_process_withdrawal_approval(uuid, uuid)`
- `admin_adjust_wallet_balance(uuid, numeric, text, uuid)`
- `admin_refund_task_escrow(uuid, uuid, text)`

These RPCs exist (rather than plain UPDATEs inside the Edge Function) so
every wallet-balance change is a single atomic, row-locked transaction —
preventing race conditions between two admins acting at once, or an admin
action racing a live user top-up/withdrawal. They are locked down to
`service_role` only (revoked from `anon`/`authenticated`), so they cannot be
invoked directly from the browser even if someone tries to call
`.rpc(...)` from the React app — only the Edge Function's service-role
client can call them.

**Run order:**
1. `001_admin_panel_foundation.sql` (creates `admin_users`, `admin_audit_log`, etc.)
2. `002_admin_edge_function_rpcs.sql` (creates the 3 RPCs above)
3. Deploy these Edge Functions
4. Create your first `super_admin` row (see the foundation migration's Section 13)

## Every function follows the same shape

1. Handle CORS preflight (`handleOptions`)
2. Reject non-POST methods
3. `requireAdmin(req, [allowedRoles])` — resolves the caller's identity from
   their JWT, looks them up in `admin_users`, confirms `is_active` and role
4. Parse + validate the request body (manually — no Zod in Deno by default,
   kept dependency-free; swap in a schema validator if you prefer)
5. Fetch current state (for the audit log's before/after snapshot and to
   confirm the target actually exists / is in a valid state for the action)
6. Perform the mutation — either a direct table update, or via one of the
   three RPCs above for anything touching wallet balances
7. `writeAuditLog(...)` — always, on every successful mutation
8. `sendNotification(...)` where the plan calls for notifying the affected user
9. Return a JSON response

## Role gating per function

| Function | Allowed roles |
|---|---|
| `admin-approve-kyc` | admin, super_admin |
| `admin-reject-kyc` | admin, super_admin |
| `admin-approve-withdrawal` | finance, admin, super_admin |
| `admin-reject-withdrawal` | finance, admin, super_admin |
| `admin-adjust-wallet` | super_admin only |
| `admin-suspend-user` | admin, super_admin |
| `admin-force-refund-task` | finance, super_admin |
| `admin-send-notification` | admin, super_admin |

## Environment variables

These are auto-injected by the Supabase platform into every Edge Function —
you don't need to set them yourself in production:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

For local dev (`supabase functions serve`), they're loaded automatically
from `supabase start`'s local stack, or from `supabase/functions/.env` if
you create one (never commit this file).

## Deploying

```bash
# one at a time, or loop over all of them
supabase functions deploy admin-approve-kyc
supabase functions deploy admin-reject-kyc
supabase functions deploy admin-approve-withdrawal
supabase functions deploy admin-reject-withdrawal
supabase functions deploy admin-adjust-wallet
supabase functions deploy admin-suspend-user
supabase functions deploy admin-force-refund-task
supabase functions deploy admin-send-notification
```

All 8 functions should keep `verify_jwt = true` (the default) in
`supabase/config.toml` — they rely on receiving the caller's real JWT in
the `Authorization` header so `requireAdmin()` can resolve who's calling.
Do **not** set `verify_jwt = false` on any of these.

## Calling from the React admin panel

```ts
const { data, error } = await supabase.functions.invoke("admin-approve-kyc", {
  body: { userId: targetUserId, notes: "Docs verified against NADRA format" },
});
```

`supabase-js` automatically attaches the current session's JWT as the
`Authorization` header, which is what `requireAdmin()` reads — no manual
header wiring needed on the frontend.

## What's intentionally NOT in this package

- **Real payout disbursement** (`admin-approve-withdrawal` flips the request
  to `APPROVED` and debits the ledger, but does not itself wire money out
  via a bank/JazzCash/Easypaisa rail — see Open Question #2 in the plan).
  Add that integration inside `admin-approve-withdrawal/index.ts` once the
  payout rail is decided.
- **`admin-ban-user`** as a separate function — folded into
  `admin-suspend-user` with an `action: "suspend" | "ban" | "reactivate"`
  field, since all three are the same `profiles.account_status` mutation
  with different side effects. Update any earlier references to a
  standalone "admin-ban-user" function name accordingly.
