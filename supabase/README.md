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
- `delete_my_account.sql` — M22.4 / D10: `delete_my_account()`, which
  deletes the caller's `auth.users` row and so all of their data. Apply
  after `sync.sql`. See "Account deletion (M22.4)" below.
- `functions/create-checkout-session/` — client-invoked Edge Function that
  starts a Stripe Checkout session.
- `functions/stripe-webhook/` — Stripe-invoked Edge Function; the only
  writer of `public.subscriptions`.
- `testing/` — **local verification scaffolding only.** Mocks just enough
  of Supabase's `auth` schema to prove `schema.sql`'s RLS policies against
  a plain local Postgres install. Never apply `testing/mock_auth.sql` to a
  real Supabase project — it already provides `auth.users`/`auth.uid()`.
  `testing/sync_push_test.sql` and `testing/delete_my_account_test.sql`
  are the exceptions: they are written to run against the live project
  and roll themselves back.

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

`testing/sync_push_test.sql` runs 9 checks: higher HLC wins, HLC tie
broken by device ID, tombstones, add-only sets, event idempotence,
trimming, RLS in both directions (plus anon refused), and the special
single values (`quizBest`, `onboarded`, `nudgeLastShown`, `streak`,
per-device `dailyProgress`). Run it as `postgres` in the SQL editor or
with `psql`. It is one DO block that always ends by raising an
exception, so everything it wrote, including its two `auth.users` rows,
is rolled back. Read the result from the error message:

```
SYNC_PUSH_TEST PASS 9/9 (all changes rolled back)
```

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
SYNC_CASES PASS 11/11 (all changes rolled back)
```

Add a case to the JSON file, not to either runner.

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
