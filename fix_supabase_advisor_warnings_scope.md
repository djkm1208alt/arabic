# Fix Scope: Clear the Supabase Security Advisor's Function Warnings

**Status:** Done. Merged in PR #113 and applied to the live project on 2026-12-22 as migration `m22_advisor_hardening`. The test and the advisor were re-run afterwards (see Acceptance).

Backend-only. No change to `index.html`, `content/` or the QA harness.

## What the advisor flags

The live project's security advisor (2026-12-22) has five warnings. This fix deals with three, all on `schema.sql`'s two trigger functions:

| Lint | Function | What it means here |
|---|---|---|
| 0028: security definer function executable by `anon` | `handle_new_user()` | It is the sign-up trigger on `auth.users` that creates the learner's `profiles` row. It runs as its owner (`postgres`), so it could write past RLS. Postgres grants `EXECUTE` on a new function to `PUBLIC`, and Supabase grants it to `anon` and `authenticated`, so on paper anyone with the public key could ask to call it at `/rest/v1/rpc/handle_new_user`. |
| 0029: the same for `authenticated` | `handle_new_user()` | As above, for signed-in users. |
| 0011: function search_path mutable | `set_updated_at()` | The `updated_at` trigger on `profiles`, `enrollments` and `subscriptions` resolves names through the caller's search path. |

**None of them is exploitable today.** Calling `handle_new_user()` directly on the live project fails: Postgres answers *"trigger functions can only be called as triggers"* before any of its code runs. `set_updated_at()` runs as the caller and calls only `now()`, which Postgres finds in `pg_catalog` first. The fix is hygiene: it makes the safe state explicit, so a later edit to either function can't quietly open it up, and it clears the warnings so real ones stand out.

Not in this fix:

- **`delete_my_account()` (lint 0029)** is intended. It is the account-deletion feature (D10), signed-in learners must be able to call it, and it only ever deletes the caller's own account. `delete_my_account.sql` documents this warning as accepted. It stays on the advisor.
- **Leaked password protection** needs Supabase's Pro plan, and the project is on Free. The app's message for it is ready (`fix_leaked_password_message_scope.md`).

## Fix

`supabase/advisor_hardening.sql`, applied as migration `m22_advisor_hardening`:

```sql
revoke execute on function public.handle_new_user() from public, anon, authenticated;
alter function public.set_updated_at() set search_path = '';
```

- **Sign-up keeps working.** Postgres checks `EXECUTE` on a trigger function only when the trigger is created, not each time it fires. The test proves this on the live project: it inserts an `auth.users` row while no role involved may execute `handle_new_user()`, and the profile is still created.
- **`updated_at` keeps working.** An empty search path still finds `now()` in `pg_catalog`.
- **`service_role` keeps `EXECUTE`.** It is the server's admin key, and the advisor doesn't flag it.

**Why a new file instead of editing `schema.sql`.** Every backend change since the foundation has been its own file, applied in order as a named migration (`sync.sql`, `sync_events.sql`, `delete_my_account.sql`), and `schema.sql` hasn't been edited since. A fresh project applies the files in order, so it ends up with the same settings.

## Invariants

- No function's code changes, and no trigger or table changes; only these two functions' grants and settings.
- `delete_my_account()`, `sync_push()` and every RLS policy are untouched.
- The app is untouched: the signed-out path still makes no request, and the signed-in app never calls either function directly.

## Acceptance

`supabase/testing/advisor_hardening_test.sql`: one DO block that always raises, so everything rolls back, like the other live tests. 6 checks:

1. `handle_new_user()` is still security definer with `search_path=public`, and no `PUBLIC`, `anon` or `authenticated` `EXECUTE` remains.
2. `anon` calling it is refused with `42501`.
3. A signed-in user calling it is refused with `42501`.
4. A new `auth.users` row still gets its `profiles` row, with `EXECUTE` also revoked from `postgres` and `service_role`.
5. `set_updated_at()` is security invoker with `search_path=""`.
6. `updated_at` is still stamped on update.

Results on the live project:

- **Before the fix (as it is today):** `FAIL 1/6`. Checks 1, 2, 3 and 5 fail on the warnings, and check 4 is inconclusive because `PUBLIC` still has `EXECUTE`. Only check 6 passes.
- **Dry run, with the migration's statements inside the test's transaction:** `PASS 6/6`. Afterwards the live grants and settings were unchanged and no test user remained.
- **After the migration was applied:** the test read `PASS 6/6`. The advisor no longer lists lints 0028/0029 for `handle_new_user()` or 0011 for `set_updated_at()`. It lists only the two expected warnings: `delete_my_account()` (0029) and leaked password protection.
