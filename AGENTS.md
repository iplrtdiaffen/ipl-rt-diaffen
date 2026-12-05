<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Specification lives in `docs/SPESIFIKASI.md`; stage progress in `roadmap.md`. Why: the app is built in ordered stages.
- Role-based menus and page access come from `src/lib/navigation.ts` (single source). Why: one place decides what admin, bendahara, warga can open.
- Signed-in app pages live under the pathless `src/routes/_app/` layout (shell + access check); `/` is the sign-in page. Why: shared shell; move pages under the managed `_authenticated` gate when real login lands.
- Signed-in user comes from `src/lib/auth.tsx`; profiles store identity/home data and protected `user_roles` supplies `current_app_role` (`resident` maps to warga). Why: user-editable profile data must never grant privileges; the existing RLS RPC contract stays intact.
- Server-side work (WhatsApp sending, Midtrans webhook, scheduled billing) uses TanStack server functions/routes with secrets read server-side, not Supabase Edge Functions. Why: the stack runs server code in the app itself.
- Use the user's existing Supabase tables (e.g. `notification_logs`) and never drop or rewrite existing tables, data, or RLS. Why: production data for 151 homes already exists.
- Billing rules (status, remaining balance, amount changes) are pure functions in `src/lib/billing/`; UI and future server code must reuse them. Why: one tested source for money rules.
- Billing screens read and write through `src/lib/billing/billing.functions.ts` (invoices; amount-change history as `invoice_amount_changed` rows in `activity_logs`); `src/lib/demo/` is legacy test data only. Why: one server path reuses the tested billing rules.
- Home/resident writes go through server functions in `src/lib/residents/residents.functions.ts` (admin check via `current_app_role`, writes as the user under RLS, audit row in `activity_logs` via admin client). Why: activity_logs is read-only for app users and history must never be deleted.
- Resident registration uses a public non-personal catalog and unconfirmed Auth credentials; slot claims, admin approvals, contact sync and releases use service-role-only transactional RPCs with slot locks. Why: prevent duplicate slots and household access before verified approval; passwords remain in Supabase Auth only.
- Account management authorizes the administrator through `current_app_role`; resident login removal soft-deletes Auth credentials and releases only roles/profiles/slot links, keeping domain records and historical actor IDs. Why: preserve household financial and resident history when a login is replaced.
- Resident pages read their own home via `getMyHome`/`listMyPayments` (scoped by `current_home_id()` under RLS); the RT cash report for residents is `getPublicCashReport`, which returns totals only. Why: residents must never get other homes' rows or cash-book details.
- RT bank account is the single-row `rt_bank_account` table, read via `src/lib/settings/bank-account.functions.ts` (all signed-in roles read, admin writes). Why: residents need the official account; only the RT head may change it.
- Resident transfer confirmations live in `payment_submissions` (writes via server functions only) with proof photos in private bucket `payment-proofs/<home_id>/`; approval reuses `applyManualPayment` in `billing.functions.ts`. Why: money is recorded only after staff verification, through the same tested allocation path.
