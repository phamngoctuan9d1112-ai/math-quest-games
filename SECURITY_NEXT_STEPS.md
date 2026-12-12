# Math Quest security upgrade - next steps

## Files added/updated in this package

- `app/admin/page.tsx`: redesigned admin dashboard with overview, player search, economy ledger, activity feed, CSV export, and audited XP/Coin adjustment UI.
- `supabase/migrations/20261213_admin_economy.sql`: creates `economy_ledger`, `admin_audit_log`, and the `admin_adjust_balance(...)` RPC. The RPC checks `auth.uid()` against `public.is_admin()`, validates amount/reason, prevents negative balances, updates the profile and writes both ledger and audit records in one transaction.

## Required deployment order

1. Back up the Supabase database.
2. In Supabase SQL Editor, run `supabase/migrations/20261213_admin_economy.sql` after the existing `20261212_security_hardening.sql`.
3. Deploy the updated application.
4. Sign in with an account already present in `public.admin_users` and open `/admin`.
5. Test an adjustment on a test account first. Confirm the resulting row appears in `economy_ledger` and `admin_audit_log`.

## Important remaining security work

This update does **not** yet revoke player UPDATE access to `profiles.xp` or `profiles.coins`. The current game still contains client-side reward paths (correct answers, world completion, daily rewards, streak rewards and other flows). Revoking those columns before migrating every legitimate reward path to server-side validation would break gameplay.

Do not treat XP/Coin as fully protected until all reward paths have been moved to server-validated endpoints/RPCs, then revoke direct client writes to those columns and test every reward path. The existing mini-game reward function is separate and should also be consolidated into the ledger before claiming complete audit coverage.

The admin dashboard loads at most 1,000 player profiles, 500 events and 300 ledger entries per refresh. Totals are over the loaded profile set, not an unbounded database aggregate.
