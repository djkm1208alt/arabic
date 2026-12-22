# Supabase backend

Infrastructure for M22 (student accounts) and M23 (subscriptions). See
[../m22_backend_foundation_scope.md](../m22_backend_foundation_scope.md) for
the design rationale and
[../content/m22-backend-foundation-review.md](../content/m22-backend-foundation-review.md)
for how it was verified. `index.html` reaches this backend only for a
signed-in learner, behind the `#sync-preview` flag until M22.6: Supabase
Auth (M22.3), `sync_push`, `delete_my_account` and the `enrollments`
upsert (M22.4). Signed out, it makes no request at all.

## Layout

- `schema.sql` — tables, triggers, and RLS policies. Apply to a real
  Supabase project.
- `sync.sql` — M22.1 sync storage (`progress_fields`, `progress_set_items`,
  `progress_events`, `progress_snapshots`, all with RLS) and the
  `sync_push(jsonb)` merge function. Apply after `schema.sql`. See "Sync
  (M22.1)" below.
- `sync_events.sql` — M22.5: an event cursor for `sync_push` (a `seq`
  column on `progress_events`, `covers_seq` on `progress_snapshots`), paged
  events, compare-and-set snapshots, and a per-learner lock. Apply after
  `sync.sql`. See "Events and snapshots (M22.5)" below.
- `delete_my_account.sql` — M22.4 / D10: `delete_my_account()`, which
  deletes the caller's `auth.users` row and so all of their data. Apply
  after `sync.sql`. See "Account deletion (M22.4)" below.
- `advisor_hardening.sql`: the security advisor clean-up for `schema.sql`'s
  two trigger functions. It closes direct calls to `handle_new_user()` and
  pins `set_updated_at()`'s search path. Apply after `schema.sql`. See
  "Security advisor clean-up" below.
- `functions/create-checkout-session/` — client-invoked Edge Function that
  starts a Stripe Checkout session.
- `functions/stripe-webhook/` — Stripe-invoked Edge Function; the only
  writer of `public.subscriptions`.
- `testing/` — **local verification scaffolding only.** Mocks just enough
  of Supabase's `auth` schema to prove `schema.sql`'s RLS policies against
  a plain local Postgres install. Never apply `testing/mock_auth.sql` to a
  real Supabase project — it already provides `auth.users`/`auth.uid()`.
  `testing/sync_push_test.sql`, `testing/delete_my_account_test.sql` and
  `testing/advisor_hardening_test.sql` are the exceptions: they are written
  to run against the live project and roll themselves back.

## Applying the schema to a real project

```
supabase link --project-ref <your-project-ref>
supabase db push        # applies schema.sql
```

(or paste `schema.sql` into the Supabase SQL editor).

## Deploying the Edge Functions

```
supabase functions deploy create-checkout-session
supabase functions deploy stripe-webhook --no-verify-jwt
```

`stripe-webhook` needs `--no-verify-jwt` since Stripe calls it directly,
not with a Supabase JWT — the function verifies the Stripe signature
itself instead.

Secrets (`supabase secrets set KEY=value`):

| Secret | Used by |
|---|---|
| `STRIPE_SECRET_KEY` | both functions |
| `STRIPE_PRICE_ID` | `create-checkout-session` |
| `CHECKOUT_SUCCESS_URL`, `CHECKOUT_CANCEL_URL` | `create-checkout-session` |
| `STRIPE_WEBHOOK_SECRET` | `stripe-webhook` (from the Stripe dashboard, after registering the endpoint) |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | both functions (Supabase sets `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY` automatically for every project; `SUPABASE_ANON_KEY` still needs setting explicitly) |

Register the webhook endpoint's URL in the Stripe dashboard for at least:
`checkout.session.completed`, `customer.subscription.updated`,
`customer.subscription.deleted`.

## Running the Edge Function verification yourself

`testing/functions/` runs the **real** `functions/*/index.ts` code (bundled
with esbuild, Deno globals shimmed) against a local mock Stripe/Supabase
server, using the real `stripe` and `@supabase/supabase-js` npm packages —
no network egress needed, no live credentials needed:

```
cd testing/functions
npm install
npm test
```

A clean run ends with `N passed, 0 failed`. This is **not** a substitute for
a real deploy against live Supabase + Stripe test-mode projects (network
policy in the sandbox this was built in blocks `supabase.com`,
`api.stripe.com`, `esm.sh`, and `deno.land` outright — not a credentials
problem, an egress one) — but it does exercise every real code path: JWT
identity resolution, Stripe signature verification, customer reuse vs.
creation, and the exact upsert payload written to `subscriptions` for all
three webhook event types.

## Running the local RLS verification yourself

Requires a local Postgres server (no Supabase CLI or Docker needed):

```
createdb arabic_backend_test
psql -d arabic_backend_test -f testing/mock_auth.sql
psql -d arabic_backend_test -f schema.sql
psql -d arabic_backend_test -f sync.sql
psql -d arabic_backend_test -f sync_events.sql
psql -d arabic_backend_test -f testing/rls_smoke_test.sql
```

A clean run ends with `NOTICE: ALL RLS SMOKE TEST ASSERTIONS PASSED`,
`NOTICE: CASE_ERROR DERIVATION ASSERTIONS PASSED` and
`NOTICE: SYNC TABLES RLS ASSERTIONS PASSED`; any RLS regression raises a
`FAIL:` exception instead. The last block covers the four sync tables
(M22.2): isolation both ways, append-only events and snapshots, and anon
refused. It uses explicit user ids, so it can also be pasted on its own
into a real project, with its final `raise notice` changed to
`raise exception` so that everything rolls back.

## Sync (M22.1)

`sync.sql` is applied to the live project as migration
`m22_1_sync_storage_and_sync_push`. The client sends its changes to one
function, `POST /rest/v1/rpc/sync_push`, which merges them by the rules in
[../m22_student_accounts_scope.md](../m22_student_accounts_scope.md) §4.1
in a single transaction and returns the merged state. It runs as the
caller (`security invoker`), so RLS applies; with no signed-in user it
raises `42501`.

What the client must match:

- **HLCs** are text, `<15-digit ms>.<6-digit counter>`, for example
  `001765500000000.000001`. The fixed width is what makes string order
  equal clock order; the tables reject any other format.
- **Device IDs** are lowercase `crypto.randomUUID()` strings. Ties are
  broken by comparing device IDs as text in the database's `en_US.UTF-8`
  collation. For IDs of one fixed format that order is the same as
  JavaScript's `<`; for mixed formats it might not be.
- **`streak`** is one field, `{streak, lastStudied}`, and `lastStudied`
  must be an ISO date (`YYYY-MM-DD`). Today's app stores `toDateString()`,
  which doesn't sort, so the client converts it before pushing.
- **`dailyProgress`** is stored per device as the field
  `dailyProgress/<deviceId>`. The count shown is the sum of today's entries.

### Testing `sync_push`

`testing/sync_push_test.sql` runs 14 checks: higher HLC wins, HLC tie
broken by device ID, tombstones, add-only sets, event idempotence,
trimming, RLS in both directions (plus anon refused), and the special
single values (`quizBest`, `onboarded`, `nudgeLastShown`, `streak`,
per-device `dailyProgress`); then, for `sync_events.sql`, the `since_seq`
cursor (a late event still arrives; a call without it answers as before),
paging, snapshot compare-and-set, trimming by `covers_seq`, and the
per-learner lock. Checks 1–9 also pass on `sync.sql` alone. Run it as
`postgres` in the SQL editor or with `psql`. It is one DO block that
always ends by raising an exception, so everything it wrote, including its
`auth.users` rows, is rolled back. Read the result from the error message:

```
SYNC_PUSH_TEST PASS 14/14 (all changes rolled back)
```

To try a change to a migration before applying it, paste its statements
into the test as `execute` statements just after the DO block's `begin`:
they roll back with the rest. (Give the DO block a named dollar quote, such
as `$test$`, so the migration's own `$$` doesn't end it.)

### Shared sync cases (M22.2)

`testing/sync_cases.json` holds merge cases that both sides must pass:
the client's `mergeField`/`mergeItem` in `index.html` and the server's
`sync_push`. Each case gives some stored rows, a list of pushes, and every
row expected afterwards. They cover a single value, a set item with a
remove, the add-only sets, a per-device counter, and the value-ordered
fields (`quizBest`, `onboarded`, `nudgeLastShown`, `streak`).

- Client: `npm run qa` runs them in the page (the "M22.2 — shared sync
  cases" check).
- QA's stand-in server: `tools/sync-push-mock.js` is an in-memory port of
  `sync_push`, written from `sync.sql` and not from the client, that the
  M22.4 sync-loop checks run against. `npm run qa` runs the cases through
  it too (the "M22.4: the sync_push mock … passes the shared cases" check),
  so a change to a merge rule has to land in `sync.sql`, the client and the
  mock together.
- Server: `node tools/sync-cases-to-sql.js > /tmp/sync_cases_test.sql` writes
  one DO block in the style of `sync_push_test.sql`. Each case gets its own
  throwaway learner. Run it as `postgres`; it always raises, so it rolls
  back. A pass reads:

```
SYNC_CASES PASS 12/12 (all changes rolled back)
```

The review-state re-fold case (M22.5) also pushes events and snapshots, so
the server runner needs `sync_events.sql`, and the client runner also
checks the review state that the snapshot plus the pulled events fold to.

Add a case to the JSON file, not to either runner.

## Events and snapshots (M22.5)

`sync_events.sql` is applied after `sync.sql` as migration
`m22_5_event_cursor` (m22_implementation_scope.md §7.0). It replaces
`sync_push` with a version that a signed-in client calls with `since_seq`:

- **Cursor.** Every stored event gets a `seq` from an identity column, in
  the order the server stored it. The client keeps the highest `seq` it
  has seen and asks for `since_seq`. An event with an old HLC that arrives
  late still gets a new `seq`, so it still reaches every device (a cursor
  on the HLC would skip it).
- **Paging.** `events_limit` (default 1000, at most 5000) caps the events
  in one response; `events_more` says whether more are waiting.
- **Snapshots.** A snapshot carries `covers_seq`, the highest `seq` its
  state includes. A snapshot sent with `base_hlc` is stored only if the
  latest stored snapshot has exactly that `as_of_hlc` (null for none);
  `snapshot_stored` says whether it was. The response always carries the
  latest snapshot's `as_of_hlc` and `covers_seq`, and its body only when
  it is newer than the client's `snapshot_hlc`.
- **Trimming.** Events older than 30 days are deleted once the latest
  snapshot covers them: by `seq <= covers_seq` when it has one, else by HLC.
  `sync_push` runs as the caller, so its delete goes through RLS:
  `sync_events.sql` replaces the `progress_events_trim_covered` delete
  policy with this same rule (sync.sql's policy only knew the HLC, and
  would have kept every event a `covers_seq` snapshot covers but whose HLC
  is later than the snapshot's).
- **Lock.** `sync_push` takes a transaction-level advisory lock per
  learner, so two pushes for the same learner run one after the other.

A call without `since_seq` (an M22.4 client) gets the M22.1 response.

## Account deletion (M22.4)

`delete_my_account.sql` adds `public.delete_my_account()` (decision D10 in
[../m22_implementation_scope.md](../m22_implementation_scope.md) §6.7). The
app calls it as `POST /rest/v1/rpc/delete_my_account` after the learner
confirms. It deletes the caller's row in `auth.users`; every learner table
(`profiles`, `enrollments`, `lesson_attempts`, `exercise_responses`,
`subscriptions` and the four sync tables) references that row with
`on delete cascade`, so their rows go with it. With no signed-in user it
raises `42501` and deletes nothing.

It is `security definer` because a learner can't delete from `auth.users`
themselves. It only ever deletes `auth.uid()`, runs with
`search_path = ''`, and only `authenticated` may execute it. The Supabase
advisor flags a security-definer function that signed-in users can call
(lint 0029); here that is the intent, and the function's comment says so.
Apply it as migration `m22_4_delete_my_account`.

A deleted learner's other devices keep working until their access token
expires (at most an hour): a write fails on the foreign key to
`auth.users`, and the next token refresh is refused, which signs that
device out. Their own copy of the progress stays on them.

### Testing `delete_my_account`

`testing/delete_my_account_test.sql` runs 5 checks: the function's
settings and grants, anon refused, a call with no signed-in user refused
without deleting anything, learner A's rows gone from every table, and
learner B's rows untouched. Like `sync_push_test.sql` it is one DO block
that always raises, so everything rolls back. It expects the function to
exist; to try it before applying the migration, paste the migration's
statements in where the test's marker comment says, each as an
`execute`, and the function is rolled back with the rest. A pass reads:

```
DELETE_MY_ACCOUNT_TEST PASS 5/5 (all changes rolled back)
```

## Security advisor clean-up

`advisor_hardening.sql` clears three of the Supabase security advisor's
warnings without changing what any function does. Apply it as migration
`m22_advisor_hardening`. See
[../fix_supabase_advisor_warnings_scope.md](../fix_supabase_advisor_warnings_scope.md).

- `handle_new_user()` (lints 0028 and 0029): the sign-up trigger that
  creates a learner's `profiles` row. It runs as its owner (`security
  definer`), and by default anyone could ask to call it through
  `/rest/v1/rpc/handle_new_user`. Postgres already refused that call
  ("trigger functions can only be called as triggers"). Now `PUBLIC`,
  `anon` and `authenticated` lose `EXECUTE`, so it's a permission error
  too. Postgres checks `EXECUTE` only when a trigger is created, not each
  time it fires, so sign-up still creates the profile.
- `set_updated_at()` (lint 0011): its search path is now empty. It only
  calls `now()`, which is always found in `pg_catalog`.

The advisor still flags `delete_my_account()` (lint 0029). That is intended:
see "Account deletion (M22.4)" above.

### Testing the clean-up

`testing/advisor_hardening_test.sql` runs 6 checks:

1. `handle_new_user()`'s settings and grants.
2. `anon` is refused with `42501`.
3. A signed-in user is refused with `42501`.
4. A new `auth.users` row still gets its `profiles` row. For this check the
   test also revokes `EXECUTE` from `postgres` and `service_role`, so no role
   involved can execute the function.
5. `set_updated_at()`'s settings.
6. `updated_at` is still stamped on update.

Like the other live tests, it is one DO block that always raises, so
everything rolls back. To try it before applying the migration, paste the
migration's statements in where the test's marker comment says, each as an
`execute`. A pass reads:

```
ADVISOR_HARDENING_TEST PASS 6/6 (all changes rolled back)
```
