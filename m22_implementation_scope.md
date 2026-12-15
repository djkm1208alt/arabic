# M22 — Implementation plan (accounts and cross-device sync)

**Status:** ✅ Done (2026-12-15). It splits M22 into PRs and records how each is built and checked. M22.1 is done (PR #62). M22.2, the client sync core, is merged (§4.9; PR #65). M22.3, auth and the account panel behind the preview flag, is merged (§5.5; PR #66), and its live test is done. M22.4, the sync loop with sign-out and account deletion, is merged (§6.9; PR #68), and its live test is done. M22.5, events, snapshots and the review state, is merged (§7.6; PR #70); its migration is applied to the live project, and its live test is done (2026-12-15). M22.6, the launch, is merged (§8.1; PRs #72 and #73): accounts are live for everyone, and the final live test is done (2026-12-15). The four questions this plan raised were decided on 2026-12-12 (§11); the scope doc records them as D9, D10, §4.1 and §7.

**Parent:** [m22_student_accounts_scope.md](m22_student_accounts_scope.md) (scope decided 2026-12-07) · [ROADMAP.md](ROADMAP.md) M22. The scope says *what* and *why*; this doc says in what order and how. Where the two disagree, the scope wins, and this doc gets fixed.

Line anchors are from `main` at `e69a301`. Treat them as starting points: any earlier edit moves them.

---

## 1. What this is

M22 touches the server, learner state, the network, and the UI. One PR for all of it would be too big to review. Doing it in the wrong order would ship half a feature, because `main` deploys straight to the live site. This plan cuts it into six PRs. Each is reviewable alone, keeps `npm run qa` and the a11y audit clean, and leaves a signed-out learner's app exactly as it is today.

## 2. Sequencing

| PR | Delivers | Needs | Visible to learners? |
| --- | --- | --- | --- |
| **M22.1** | Server storage and `sync_push` (`supabase/sync.sql`) | — | No. ✅ Applied to the live project; PR #62 |
| **M22.2** | Client sync core: device ID, HLC, clock tables, the client merge rules, shared test cases. No network code. | M22.1 | No. ✅ Merged (§4.9); PR #65 |
| **M22.3** | Sign-up, sign-in, sign-out over plain `fetch`; the account panel in Settings, behind a preview flag | — | No (preview flag only). ✅ Merged (§5.5); PR #66 |
| **M22.4** | The sync loop for single values and sets, including the first upload (D5); sign-out (D9) and account deletion (D10) | M22.2, M22.3 | No (preview flag only). ✅ Merged (§6.9); PR #68 |
| **M22.5** | Events, snapshots, review-state re-fold, compaction | M22.4 | No (preview flag only). ✅ Merged (§7.6); PR #70 |
| **M22.6** | Launch: privacy policy, two-device and phone test, flag removed | all | **Yes**. ✅ Merged (§8.1); PRs #72, #73 |

**Dark launch.** GitHub Pages builds from `main`, so every merge is live. From M22.3 to M22.5 the account panel is shown only when the preview flag is set: `localStorage["learnArabic_syncPreview"] === "1"`, which visiting `#sync-preview` sets. Learners never see accounts that sync only part of their progress. M22.6 removes the flag.

**Parallel work.** M22.2 and M22.3 don't depend on each other and touch different code. They can be built at the same time.

---

## 3. M22.1 — server storage and `sync_push` ✅

Done. [supabase/sync.sql](supabase/sync.sql) adds four tables, all with RLS: `progress_fields`, `progress_set_items`, `progress_events` and `progress_snapshots`. It also adds `sync_push(jsonb)`, a `security invoker` function that applies §4.1's rules in one transaction and returns the merged state. [supabase/testing/sync_push_test.sql](supabase/testing/sync_push_test.sql) passes 9/9 on the live project and rolls itself back. [supabase/README.md](supabase/README.md) lists the formats the client must match.

**Reconciling the scope's §3 table.** §3 lists homes from M21.9: `lesson_attempts`, `exercise_responses`, `profiles.preferences`. §4.1, decided later, replaces them for sync. Lessons become set items, graded answers become events, and preferences become fields. M22 does not write `lesson_attempts`, `exercise_responses` or `profiles.preferences`; they stay for later reporting work. The one M21.9 table M22 writes is `enrollments`, and only for reporting (M22.4).

---

## 4. M22.2 — client sync core (no network)

**Goal:** everything that decides *what* to sync and *how to merge*, as plain functions with tests. Nothing in this PR makes a request, and nothing runs for a signed-out learner.

### 4.1 Device ID
- Stored in its own key, `learnArabic_deviceId_v1`. It is created at first sign-in, not at install, so a signed-out profile gains no new keys (D2).
- `crypto.randomUUID()`, lowercase. Fall back to a v4 UUID built from `crypto.getRandomValues()`: `randomUUID` exists only in secure contexts, and phone testing over `http://<LAN IP>` isn't one.
- Lowercase UUIDs matter: the database breaks HLC ties by comparing device IDs as text in its `en_US.UTF-8` collation. That order matches JavaScript's `<` only when every ID has the same format (see [supabase/README.md](supabase/README.md)).

### 4.2 Hybrid logical clock
- Format `<15-digit ms>.<6-digit counter>`, for example `001765500000000.000001`. The tables reject anything else.
- `hlcNow()` for local writes, `hlcReceive(remote)` for values that arrive from the server. Standard HLC: take the larger of the wall clock and the last HLC; if they're equal, increment the counter, otherwise reset it. If the counter would pass 999999, move the ms forward by 1.
- The last HLC lives in its own key, `learnArabic_hlc_v1`, and is read and written on every tick, so two tabs on one device share one clock.
- Clock skew: ignore a received HLC more than 24 hours ahead of the local wall clock when advancing the local clock. Otherwise one device with a wrong clock would win every later write.

### 4.3 `progress.sync` and stamping
- A new additive sub-object, `progress.sync`. It is `null` while signed out. `loadProgress()` (`index.html:5476`) rebuilds `progress` field by field and drops any key it doesn't list, so it must pass `sync` through.
- Clock tables in `progress.sync`:
  - `fields[name]`: `{ hlc, json, pending }`. `json` is the value as last stamped, and it is the baseline for spotting changes.
  - `items[set][id]`: `{ present, hlc, pending }`. Removes stay here as tombstones (`present: false`) after the id leaves the array.
- **One hook, not one call per write site.** `saveProgress()` (`index.html:5538`) calls `syncStampChanges()` when `progress.sync` exists. That function compares each synced field and set with its clock table. Any difference gets `hlcNow()` and `pending: true`. This covers every write site found today: `setEmphasis`, `showNudgeCard`, the onboarding handler, `recordPlacement`, `markCard`, `answerQuiz`, `toggleLessonComplete`, `completeLessonRun`, `bumpStreak` and `bumpDailyGoal`. It also covers write sites added later.
- Merges from the server write the value and its clock together, so the next stamp doesn't mistake them for local edits.
- Cost: `emitInteraction()` saves after every answer, so the comparison runs often. It covers at most about 1,300 ids in a few sets. Measure it in the QA run. If it shows up, mark sets dirty at their write sites instead.

**What syncs, under which server name:**

| Local | Server | Rule (§4.1) |
| --- | --- | --- |
| `emphasis`, `dailyGoal`, `placementResult` | same names | Higher HLC wins, ties by device ID |
| `quizBest` / `onboarded` / `nudgeLastShown` | same names | Larger / `true` / later date wins |
| `streak` + `lastStudied` | `streak` = `{streak, lastStudied}` | Later date wins; same day, larger streak |
| `dailyProgress` | `dailyProgress/<deviceId>` | Per device; the shown count is today's sum |
| `lessonsCompleted`, `mastered` | set items | Per-item clock, tombstones |
| `practiceLessonsCompleted`, `objectsIntroduced`, `nudgesDismissed` | set items | Add-only |
| `skillLevels` | — (and `enrollments` for reporting, M22.4) | Not synced; recomputed by `refreshSkillLevels()` |
| `reviewState`, `reviewCursor`, `interactionLog` | events and snapshots | M22.5 |

### 4.4 Client merge rules
- `mergeField(name, local, incoming)` and `mergeItem(set, local, incoming)` are pure functions with the same rules as `sync_push`. The client uses them for two things: applying a sync response on top of edits made while the request was in flight, and the first upload (D5).

### 4.5 Dates
- `lastStudied` and `dailyProgress.date` stay `toDateString()` strings on the device, so signed-out storage doesn't change. They are converted only at the sync boundary: `toSyncDate()` gives `YYYY-MM-DD` and `fromSyncDate()` turns it back.
- Convert with the **local** calendar date, not `toISOString()`. `toISOString()` gives the UTC date, which would move a streak day for a learner far from UTC. Parse the `toDateString()` form with a fixed pattern rather than `new Date(string)`, whose handling of non-ISO strings varies between browsers.
- Not chosen: migrating local storage to ISO dates. It would be cleaner, but it changes signed-out data and needs its own migration and display changes, for no learner-visible gain.

### 4.6 Shared test cases (acceptance criterion 5)
- `supabase/testing/sync_cases.json`. Each case has a starting row, a list of pushes, and the expected row. M22.2 covers a single value, a set item with a remove, and a per-device counter. M22.5 adds the review-state re-fold.
- Client runner: a `tools/qa-harness.js` check that loads the cases and runs them through `mergeField`/`mergeItem` in the page.
- Server runner: `tools/sync-cases-to-sql.js` writes a DO block in the style of `sync_push_test.sql` (it always raises, so it rolls back), to run on the live project.

### 4.7 RLS smoke test (acceptance criterion 6)
- Extend `supabase/testing/rls_smoke_test.sql` to the four sync tables, run locally with `mock_auth.sql`, `schema.sql` and `sync.sql`. `sync_push_test.sql` already covers RLS on the live project; this is the local check the scope asks for.

### 4.8 Acceptance
- No visible change. A signed-out QA run ends with the same stored `learnArabic_progress_v1` JSON as before this PR, and no new `localStorage` keys.
- The shared cases pass on both runners.
- `npm run content:check`, `npm run qa` and `node tools/a11y-audit.js` are clean.

### 4.9 As built (M22.2)
The code is the "MILESTONE 22 — SYNC CORE" block in `index.html`, after the M19.5 IndexedDB block. These details were settled while building it:
- **`progress.sync` is absent, not `null`, while signed out.** A `"sync": null` would change every signed-out save. `loadProgress()` keeps the key only when it was stored, and code tests `if (progress.sync)`.
- **Clock entries also carry `device`**, the device that wrote the clock: `fields[name] = {hlc, device, json, pending}` and `items[set][id] = {present, hlc, device, pending}`. The local merge needs it for `sync_push`'s device-ID tie-break.
- **`json` is canonical JSON** (sorted keys). Postgres `jsonb` reorders object keys, so a value merged from the server must compare equal to the same value built on the device.
- **A missing value is never stamped or pushed.** `placementResult`, `nudgeLastShown`, `streak` (until `lastStudied` is set) and `dailyProgress` (until it has a date) stay out of the clock tables until they have a value. Two reasons:
  - For `quizBest`, `nudgeLastShown` and `streak`, `sync_push` compares values. A comparison with a stored JSON `null` is SQL `NULL`, which keeps the stored row, so a pushed `null` would never be replaced.
  - For the D4 fields, a fresh device's `null` would count as "the account's value" at another device's first merge (D5).
- **One HLC per save.** Everything one `saveProgress()` stamps shares one tick.
- **The shared HLC key is eventually consistent across tabs.** Chromium propagates `localStorage` writes between tabs asynchronously. Two tabs ticking within moments of each other can therefore issue the same HLC from the same device; the QA run caught this once. A tab that has seen the other tab's latest value always ticks past it, and the QA check tests exactly that.
  - Fields and set items: harmless. Two same-clock writes to one field from one device collapse to one, just as the single `progress` blob already does across tabs (§10).
  - M22.5: event IDs `<deviceId>:<hlc>` could collide, and `sync_push` would drop the second event as a re-send. M22.5 needs a per-tab part in the event ID, or HLC ticks under a lock.
- **`syncApplyField`/`syncApplyItem`** write a merged server row's value and clock together, not pending. This is §4.3's last bullet; M22.4 calls them.
- **`mergeField` mirrors `sync_push` exactly, asymmetries included.** For `quizBest`, `onboarded` and `nudgeLastShown`, the stored clock becomes the newer HLC with the device that sent it, even when the other value wins. For `streak`, the device follows the winning value. A comparison `sync_push` can't make keeps the stored value.
- **`syncDailyTotal(rows, date)`** sums the per-device counters for one day. It is for M22.4's `todaysGoalCount()`.
- **Stamping cost**, measured in the QA run: 0.45–1 ms per save across runs, with about 1,300 synced ids and nothing changed. The save's own `JSON.stringify(progress)` takes about 1.1–1.3 ms. No dirty-marking is needed.
- **Signed-out check:** `node tools/signed-out-diff.js [ref]` runs one seeded, fixed-clock signed-out session against `index.html` at a git ref and in the working tree, then byte-compares every `localStorage` key and the IndexedDB events. This is the before/after check §9 asks of every M22 PR. The QA run separately asserts that no sync function runs and no new key appears while signed out.
- **RLS smoke test (§4.7):** `rls_smoke_test.sql` gains a sync-tables block, and `mock_auth.sql` gains the `anon` role. The block covers isolation both ways in all four tables, append-only events and snapshots, and anon seeing nothing with `sync_push` refused. It uses explicit user IDs, so it also runs on a real project. On 2026-12-12 it was run on the live project with its final `notice` changed to an `exception`, and it passed, rolled back. It has not yet been run on a local Postgres: the build environment had none, and no network to install one.
- **Found while building, not fixed here:** the M19.5 IndexedDB mirror writes are fire-and-forget, so a reload right after an answer can drop the newest events from IndexedDB. They are still in `interactionLog`. This doesn't matter today. It does matter for M22.5, which pushes events from IndexedDB.

---

## 5. M22.3 — auth and the account panel (preview flag)

### 5.1 Auth over plain `fetch` (D8)
- Two constants: `SUPABASE_URL` and `SUPABASE_KEY`, the project's publishable key (`sb_publishable_…`). This is the key the scope calls the "anon key". It is public by design; RLS protects the data. It is never the `service_role` key.
- Endpoints:
  - `POST /auth/v1/signup` and `POST /auth/v1/token?grant_type=password`, each with `{email, password}`.
  - `POST /auth/v1/token?grant_type=refresh_token`.
  - `POST /auth/v1/logout`, best effort.
- Headers: `apikey` on every call, plus `Authorization: Bearer <access_token>` on REST calls.
- Email confirmation is off (verified 2026-12-12: `mailer_autoconfirm: true`), so sign-up returns a session straight away.
- The session lives in `learnArabic_session_v1`: `{access_token, refresh_token, expires_at, user: {id, email}}`.
- Refresh about 60 s before `expires_at`, or once after a 401. Refresh tokens rotate, so always store the new one. Run refreshes under `navigator.locks` where it exists, so two tabs don't both spend the same refresh token.

### 5.2 One network gate (D6)
- Every Supabase call goes through one function, `supabaseRequest()`, which refuses to run without a session. The one exception is the sign-up and sign-in call. It is made only from the account form's submit handler: the learner choosing to sign in is the first call of D6's signed-in exception.
- QA check: a signed-out run through the main views makes **zero** requests to `*.supabase.co`. A request listener on every page fails any check that wasn't set up to expect one. This check runs from M22.3 onward.
- No `sw.js` change is needed: the service worker handles only navigations and font files, and lets every other request through untouched. The QA run confirms it.

### 5.3 UI
- Settings (`openSettings()`, `index.html:5699`) gets an **Account** group.
  - Signed out: one line on what an account does, and a "Sign in or create an account" button. The button opens a dialog with email and password fields and two modes.
  - Signed in: the email address, a sync status line (M22.4), "Sync now" (M22.4), "Sign out", and "Delete my account" (M22.4).
- The sign-up mode says plainly that a forgotten password can't be recovered yet (scope §7).
- Errors in plain words: wrong email or password, email already registered, password too short, offline, too many attempts.
- Accessibility:
  - Real `<label>`s, plus `autocomplete="email"`, `current-password` and `new-password`.
  - Errors in an `aria-live` region.
  - 44 px targets, and both themes clean in `tools/a11y-audit.js`, which opens the dialog with the flag set.
- Sign-in stores the session and creates the device ID. It does **not** create `progress.sync`; that waits for the first merge in M22.4.
- Sign-out, in this PR, only clears the session. Clearing the device's learner data (D9) waits for M22.4, where a last sync runs first. Clearing it here, before anything syncs, would destroy a preview tester's only copy.

### 5.4 Acceptance
- QA runs sign-up, sign-in, wrong password, token refresh and sign-out against a Playwright route mock of the auth endpoints.
- The zero-request check passes.
- One manual sign-up and sign-in against the live project, with the test account noted for deletion before launch.
- `content:check`, `qa` and the a11y audit are clean.

### 5.5 As built (M22.3)
The code is the "MILESTONE 22.3 — ACCOUNTS" block in `index.html`, right after the sync core. These details were settled while building it:
- **The key travels only as `apikey`.** Publishable keys aren't JWTs: Supabase rejects one sent as `Authorization: Bearer` ("Invalid JWT"). `Authorization` carries only the learner's access token. `SUPABASE_KEY` is the project's `default` publishable key.
- **One `fetch()` in the whole app.** `supabaseFetch()` holds the only `fetch(` call in `index.html`. Its four callers are `authWithPassword()`, `refreshSession()`, `supabaseRequest()` and `authSignOut()`. Only the first runs without a stored session, and only the account form's submit handler calls it. A static QA check holds all of this: exactly one `fetch(`, inside `supabaseFetch()`; no `XMLHttpRequest`, `sendBeacon`, `WebSocket` or `EventSource`; `authWithPassword()` called only from `submitAccountForm()`; the key is `sb_publishable_…`.
- **The preview flag.** `#sync-preview` sets `learnArabic_syncPreview`, and `#sync-preview-off` removes it. Either way the hash is dropped (keeping the current view's own hash), and Settings opens if the learner is past onboarding. Both work on first load and on a hash change.
- **Refresh.** About 60 s before `expires_at`, or once after a 401, then one retry. One refresh at a time: in a tab, callers share one promise; across tabs, the refresh runs under `navigator.locks` (`learnArabic-auth-refresh`). Under the lock the stored session is read again, and used as it is if another tab has already refreshed it.
  - Cross-tab `localStorage` is eventually consistent (§4.9), so the second tab can still read the old token and spend it. Supabase's refresh-token reuse interval (10 s by default) answers a just-rotated token with the current session, so both tabs end on the same live session. The QA mock models this.
  - A 4xx answer to a refresh (other than 429) ends the session, unless another tab has rotated it meanwhile. A 429 or a 5xx keeps the session and reports an error.
  - A 401 on the retry is reported as `unauthorized` and keeps the session; M22.4 decides what to do with it.
- **Errors in plain words**, from Supabase Auth's `error_code`: `invalid_credentials` → "Wrong email or password."; `user_already_exists`/`email_exists` → already registered; `weak_password` → the server's own message ("Password should be at least 6 characters."); `email_address_invalid` → the address can't be used; `signup_disabled`/`email_provider_disabled` → new accounts can't be created right now; any `*rate_limit*` or 429 → too many attempts; a failed `fetch` → offline (when `navigator.onLine` is false) or can't reach the server; anything else → a server error. Live Auth also answers `email_address_invalid` for example and test domains, so that message says the address can't be used, not that it isn't an email address.
- **The UI.**
  - The Account group sits at the end of Settings, above "Done", and only with the flag.
  - Signed out: one sentence on what an account does, and the "Sign in or create an account" button.
  - Signed in: "Signed in as" the email (set as text, never as HTML), a note that the preview doesn't sync yet and nothing has been uploaded, and "Sign out". The status line, "Sync now" and "Delete my account" arrive with M22.4.
  - The dialog has a "Sign in" / "Create account" toggle (`aria-pressed`). Switching keeps the typed email and drops the password. "Back" returns to Settings.
  - Focus goes to the email field when the dialog opens, to "Sign out" after signing in, and back to the sign-in button after signing out.
- **Sign-out** forgets the session on the device first, then calls `/auth/v1/logout` best effort. The device ID and all learner data stay; D9's clearing waits for M22.4's last sync.
- **Signed in, M22.3 makes no request on its own.** Nothing syncs until M22.4. The QA run reloads a signed-in page and checks that no request goes out.
- **`sw.js` is unchanged.** Its `fetch` handler returns at once for anything that isn't a navigation, `index.html` or a font host, so Supabase calls go straight to the network. The QA harness loads the app from `file://`, where no service worker registers.
- **QA.**
  - Every browser context the battery creates gets a route on `*.supabase.co` that records and aborts. A request it catches fails whichever check was running. Checks that expect requests install their own mock, which takes precedence.
  - The mock answers the four Auth endpoints the way GoTrue does: rotating refresh tokens, the reuse interval, and `{error_code, msg}` errors. It also serves one fake RPC, `whoami`, to drive `supabaseRequest()`.
  - Seven checks cover the static gate and the preview flag, plus zero requests signed out with the flag on. They also run sign-up, sign-in, nine failure cases, refresh (ahead of expiry, after a 401, three calls at once, two tabs, 429, a refused token) and sign-out (with the server reachable or not).
  - Breaking the code on purpose, 11 ways, made a check fail each time: no preview gate, no early refresh, no 401 retry, no in-tab single flight (caught by a variant without `navigator.locks`, since the lock alone also serialises one tab), refresh token not rotated, a refused refresh keeping the session, sign-out keeping the session, `progress.sync` created at sign-in, no device ID at sign-in, the email set as HTML, and a signed-out `fetch` in Settings.
- **Live test (§5.4), 2026-12-12.** Run from the local preview (`http://localhost:8000/#sync-preview`), with the service worker active, so it also confirms `sw.js` lets Supabase calls through.
  - Sign-up returned a session at once, with the email confirmed automatically. The device ID was created; `progress.sync` and the HLC key were not.
  - On the server: one user, one session, one live refresh token, and no rows in the four sync tables.
  - Sign-out removed that session on the server too. A password sign-in then created a new session and moved the account's last sign-in time. The device ID stayed the same across both.
  - The test account (created 2026-12-12 22:44 UTC, the project's only user at the time) is to be deleted before launch (§8). It was deleted from a phone, on purpose, during M22.5's live test (2026-12-15).
- **a11y audit.** `tools/a11y-audit.js` now also audits four account surfaces in both themes at all six widths: the Account group signed out and signed in, and the dialog in each mode, one of them with an error showing. Its context fails the run on any Supabase request.

---

## 6. M22.4 — the sync loop: single values and sets; sign-out and deletion

### 6.1 `syncNow()`
- Single flight: run under `navigator.locks.request("learnArabic-sync")` where available, otherwise an in-tab flag. A change made during a sync schedules one more sync.
- Push every pending field and item: `POST /rest/v1/rpc/sync_push` with the body `{"p": {fields, set_items, since_hlc}}`.
- Apply the response with `mergeField`/`mergeItem`, writing values and clocks together. Then call `refreshSkillLevels()` and re-render the current view.
- An entry's `pending` flag clears only if its HLC hasn't changed since the push began. An edit made during the request stays pending.
- After each successful sync, upsert `enrollments` (`course_slug` `arabic-core`, `skill_levels`, `placement_result`) for reporting only. The app never reads it back.

### 6.2 When it runs
- Right after sign-in (the first merge, §6.3).
- On load, when signed in.
- 30 s after the last `saveProgress()`.
- On the `online` event.
- On `visibilitychange` to hidden, with `keepalive: true`. Keepalive limits the body to 64 KB, so send at most that and leave the rest pending.
- Every 5 minutes while the page is visible.

Never awaited by UI code. A failure records `sync.lastError` and retries with backoff, from 30 s up to a 5-minute cap. If the server is down or the project is paused, sync behaves as if the device were offline.

### 6.3 The first merge (D5)
- It is pull-first. Call `sync_push` with an empty payload to read the account, then:
  - **Single values** (`emphasis`, `dailyGoal`, `placementResult`): the account's value wins where it has one. Where it has none, stamp the device's value with `hlcNow()` and push it. This stops a new phone's defaults from overwriting real settings.
  - **Set items** from the device count as added now: stamp them all with `hlcNow()`, as §4.1 says.
  - **`quizBest`, `onboarded`, `nudgeLastShown`, `streak` and `dailyProgress/<deviceId>`**: push them stamped. Their rules depend on the values, not the clocks, so no study work is lost on either side.
- Then `progress.sync` is created, and stamping runs from then on.

### 6.4 Today's goal count
- `todaysGoalCount()` (`index.html:8638`), when signed in, adds today's entries from other devices (`dailyProgress/<otherDeviceId>` rows whose date is today) to this device's count. Signed out, it is unchanged.

### 6.5 Settings status line
- "Synced just now", "Syncing…", "Offline: changes will sync when you're back online" or "Couldn't sync, will retry", next to "Sync now".

### 6.6 Sign-out (D9)
- Run `syncNow()`. If it succeeds, clear this device's learner data and the session: the `learnArabic_progress_v1` key, the IndexedDB `learnArabicLocalState` database, `learnArabic_idbBackfillDone_v1` and `learnArabic_session_v1`. The device ID and the HLC key stay; they identify the install, not the learner. Then reload into the fresh signed-out state, which includes onboarding.
- If the sync fails, say which changes haven't synced, then offer "Cancel" or "Sign out anyway".

### 6.7 Delete my account (D10)
- Server: a new migration file in `supabase/` adds `public.delete_my_account()`, a `security definer` function with `set search_path = ''`. It deletes from `auth.users` where `id = auth.uid()`, and raises `42501` when there is no signed-in user. Execute is revoked from `public` and `anon` and granted to `authenticated`. The Supabase advisor will flag a security-definer function callable by signed-in users (lint 0029); that is the intent, and the migration's comment says so.
- Test: extend `sync_push_test.sql` or add a sibling that also rolls back. Deleting learner A must remove A's rows in every table and leave learner B's untouched, and anon must be refused.
- Client: "Delete my account" in the Account group opens a confirmation dialog. It names what will be deleted and needs a deliberate second action. Then call `POST /rest/v1/rpc/delete_my_account` and clear the device as in §6.6, without the sync step.

### 6.8 Acceptance
- QA, against an in-memory mock of `sync_push` written from §4.1 (not from the client code), which must itself pass the shared cases:
  - First merge: the account wins single values, and the device's sets are added.
  - Two browser contexts sharing the mock converge.
  - Offline, then online: study in `context.setOffline(true)`, reconnect, and the changes push (criterion 3).
  - Sign-out: one last sync, then no learner data left on the device. A failed last sync shows the warning and keeps the data on "Cancel".
  - Account deletion calls the function and clears the device (criterion 9).
- The shared cases still pass on both runners.
- A manual two-browser test against the live project.
- `content:check`, `qa` and the a11y audit are clean.

### 6.9 As built (M22.4)
The code is the "MILESTONE 22.4 — SYNC LOOP" block in `index.html`, right after M22.3's. These details were settled while building it:
- **`syncNow()`** runs one sync at a time: under `navigator.locks` (`learnArabic-sync`) where it exists, and through one shared promise within a tab. A call made during a sync gets one more sync after it, and so does a change still pending when a sync succeeds.
  - The push is `{"p": {fields, set_items, since_hlc}}` with every pending entry. `since_hlc` is `999999999999999.999999`, so `sync_push` returns no events; events are M22.5's. A null value is never pushed (§4.9).
  - The response is applied with `syncApplyField`/`syncApplyItem`, not `mergeField`/`mergeItem`: `sync_push` has already merged, and §4.3's last bullet says a merged server row is written as it is. An entry that is pending with a clock other than the one pushed is skipped: it was edited during the request, and it goes out on the next sync.
  - When the account changed something here, `refreshSkillLevels()` runs and Home, Learn or Progress re-renders in place. It doesn't go through `setView()`, which would scroll to the top. Views with work in progress (a lesson, flashcards, placement) pick the change up the next time they open. Settings re-renders if its Account group is showing.
  - The `enrollments` upsert is `POST /rest/v1/enrollments?on_conflict=user_id,course_slug` with `Prefer: resolution=merge-duplicates,return=minimal`. It is sent only when its body changed since the last one (`progress.sync.enrollmentJson`), and a failure is ignored. `supabaseFetch()` and `supabaseRequest()` gained a `prefer` option for it; the app still has one `fetch(` and `supabaseFetch()` still has four callers.
- **When it runs.** `syncStart()` is called at boot and after sign-in, and returns at once without a session. So signed out, no listener or timer is installed and no sync code runs; the M22.2 signed-out check now wraps the M22.4 entry points too and fires `online` and `visibilitychange` to prove it.
  - 30 s after a save that stamped a change, restarting the wait on each such save. A save that changed nothing schedules nothing.
  - On `online`; on `visibilitychange` to hidden, with `keepalive` and the body cut off at about 60 KB (what doesn't fit stays pending); every 5 minutes while visible.
  - A failure records `progress.sync.lastError` (`{kind, status, at}`) and retries after 30 s, doubling to 5 minutes; a success resets it. A refused refresh token ends the session (M22.3) and stops syncing; the device keeps its data.
  - UI code doesn't wait for a sync, except sign-out (D9 needs the result) and "Sync now", which stays disabled until its sync ends.
- **The first merge (D5)** runs when `progress.sync` is missing or belongs to another account (`progress.sync.userId`). It pulls with an empty push and calls `hlcReceive()` with the newest clock it saw. Then:
  - `emphasis`, `dailyGoal` and `placementResult`: the account's row is applied where there is one; otherwise the device's value is stamped and pushed. Other devices' `dailyProgress` rows are applied as they are.
  - Set items: the account's are applied, removals included. Each device item the account doesn't have as present is added back, stamped with one `hlcNow()`, and pushed, so it beats an older removal. Items the account already has aren't pushed again; §6.3 says "stamp them all", and this gives the same sets with a smaller push.
  - `quizBest`, `onboarded`, `nudgeLastShown`, `streak` and this device's `dailyProgress` are stamped and pushed, and the server merges them by value. One exception: when the account already has a `dailyProgress` row for this device dated today (it signed in here before, and D9 cleared it), the larger count is kept, so signing back in the same day loses none of today's goal.
  - A device whose session expired (so it wasn't cleared) and then signs in to a different account merges its data into that account, as any signed-out device's progress does under D5.
- **Today's goal** (§6.4): `todaysGoalCount()` adds `syncOtherDevicesToday()`, the sum of other devices' `dailyProgress` rows dated today in `progress.sync`. Signed out it returns what it did before.
- **Status line** (§6.5): `#syncStatus` (`role="status"`) under the email reads "Syncing…", "Offline: changes will sync when you’re back online", "Couldn’t sync, will retry", "Synced just now", "Synced N min ago", "Synced at HH:MM" or "Not synced yet". It says "Offline" only when the browser reports it. A server that is down or paused gets "Couldn’t sync, will retry": the retries and the pending data are the same as offline (§6.2), only the words differ, because "offline" would be wrong there. "Sync now" and "Delete my account" sit beside "Sign out".
- **Sign-out (D9).** The Account buttons are disabled and the status reads "Syncing your last changes…". The last sync runs, and once more if a change landed during it. When it succeeds with nothing left pending, the device is cleared. Otherwise a dialog, "Sign out without syncing?", says the changes couldn't be synced (or that the browser is offline) and lists what would be lost, grouped as settings and stats, lessons, mastered words and other items. It has "Cancel" (focused) and "Sign out anyway". Escape and the backdrop don't close it. "Cancel" returns to Settings with everything kept and focus on "Sign out".
- **Clearing the device.** `syncDeviceCleared` is set first, so `saveProgress()` writes nothing more and no sync starts. Then the session ends (sign-out: locally, then `/auth/v1/logout?scope=local` best effort; deletion: locally only, since the server's sessions went with the user). The progress key and the backfill flag are removed, the app's IndexedDB connection is closed and kept from reopening, and `learnArabicLocalState` is deleted. If another tab holds it open, the delete finishes when that tab reloads, and the wait gives up after 3 s. Then the page reloads into onboarding. The device ID and the HLC key stay.
  - **`scope=local` (fixed during the live test).** M22.3 called `/auth/v1/logout` with no scope, and Supabase's default scope is global: signing out on one device would end the learner's sessions on every device. Each other device would carry on until its access token expired (up to an hour), then have its refresh refused and be signed out. Sign-out now ends this device's session only. The QA mock models GoTrue's three scopes, and the sign-out check holds a second session for the same learner that must survive; sending no scope fails it.
  - Other signed-in tabs see the progress key removed (a `storage` event), stop writing, and reload, so none of them writes the learner's data back.
- **Delete my account (D10).** The dialog lists what goes: the account and its email address, the progress saved to it, and this device's progress. The deliberate second action is a 44 px checkbox, "I understand this can’t be undone.", which enables "Delete my account". A failure says nothing was deleted and keeps the dialog open. Success clears the device without a sync or a logout call.
  - Other devices still signed in keep working until their access token expires (at most an hour). Their writes then fail on the foreign key to `auth.users`, and the next refresh is refused, which signs them out with their copy kept. The dialog says this in one line.
  - Server: [supabase/delete_my_account.sql](supabase/delete_my_account.sql) and [supabase/testing/delete_my_account_test.sql](supabase/testing/delete_my_account_test.sql), described in [supabase/README.md](supabase/README.md).
- **QA.** [tools/sync-push-mock.js](tools/sync-push-mock.js) is an in-memory `sync_push` written from `sync.sql`, not from the client: SQL's null rules in the value-ordered fields, the higher-HLC rule with device-ID ties, add-only sets, tombstones, and a push applied whole or not at all. The Auth mock serves it, plus `delete_my_account` and the `enrollments` upsert.
  - New checks: the mock passes the shared cases (and rejects a whole push with one bad row); the first merge; two contexts converging; an edit during a sync; offline study, then reconnecting (criterion 3), with the debounce, the status texts, "Sync now" and the hide trigger; sign-out's warning with Cancel, offline wording, and "Sign out anyway"; account deletion, including a failure; and another tab signing out.
  - M22.3's checks changed where M22.4 changed the behaviour they pinned. Sign-up and sign-in now compare the learner's progress without `progress.sync` and expect the first merge; the reload after sign-up expects exactly one `sync_push`. The refresh check stores its session after boot, so the boot-time sync doesn't refresh first. The sign-out check is D9's now.
  - Breaking the code on purpose, 23 ways, made a check fail 22 times. Caught: no in-flight guard (for fields, and for set items), no account-wins in the first merge, device items not re-added, the same-day daily count ignored, other devices left out of today's goal, a save landing mid-clear written back, the IndexedDB database kept, sign-out without its last sync, no follow-up sync, no `online` trigger, no `storage` listener, the delete button enabled without the box, "Cancel" signing out, deletion syncing first, a failed sync dropping pending changes, no sync scheduled after a save, no offline status, no sync on hiding the page, and three merge rules broken in the mock. The 23rd, a `null` pushed, can't happen: stamping never produces one (§4.9). The guard stays as a second line of defence.
- **a11y audit.** Two more surfaces, in both themes at all six widths: the sign-out warning and the deletion dialog (box ticked, error showing). The signed-in Account group surface now includes the status line and the three buttons.
- **Migration.** `delete_my_account.sql` is applied to the live project as migration `m22_4_delete_my_account` (2026-12-13). The rolled-back test passed 5/5 there and left nothing behind. The security advisor flags the function as callable by signed-in users (lint 0029), as intended.
- **Live test (§6.8), 2026-12-14.** Run against the live project from the branch, served locally: device A was the desktop app's browser pane (`localhost:8000`), and two Android phones loaded the page over the LAN (Firefox on one, UC Browser on the other). Supabase's API and auth logs confirmed each step.
  - **Converge.** Device A had completed one lesson and synced it. Phone 1 signed in to the same account, and its first merge pushed four lessons, three practice lessons, the streak, `quizBest`, an emphasis change, today's count and the enrollment row. Device A then signed in again and pulled all of it: five lessons, three practice lessons, the phone's newer emphasis, `quizBest` 19, the streak, and today's goal showing the phone's 55. Nothing was left pending on device A.
  - **Sign-out (D9).** Phone 1 signed out twice. Each time Supabase's logs show a `sync_push` first, then `logout?scope=local`, and the local server's log shows the page reloading. Only that phone's session ended; the account's other sessions were untouched. The data stayed on the server, and the phone signed in again afterwards.
  - **Sign-up and deletion (D10).** Phone 2 created a second account, and its first merge pushed that phone's progress. Then "Delete my account" called `delete_my_account` (204), and the phone's page reloaded. The user and every row of theirs are gone: `auth.users`, identities, sessions, refresh tokens, and all eight `public` tables keyed by `user_id`. The first account was unchanged.
  - **What turned up.** Device A had been signed out before the test: its refresh was refused (`refresh_token_not_found`), so its server session had been deleted. Supabase keeps about a day of logs, so what deleted it can't be confirmed. A global sign-out from another browser, with M22.3's code, is the likeliest cause. Looking into it found the missing `scope` above; the fix (f57a9ab) was in place for the whole test.
  - Not covered live: the warning shown when the last sync fails, and offline study followed by a sync. QA covers both.

---

## 7. M22.5 — events, snapshots, review state

### 7.0 Revised before building (2026-12-14)

Working through §7.1–7.4 against `sync.sql` turned up four problems. Fixing them needs a small, additive server change, `supabase/sync_events.sql` (migration `m22_5_event_cursor`). M22.4 clients, which send only `since_hlc`, get exactly the old behaviour. Sections 7.1–7.4 below stand except where this section changes them.

**Problems.**
1. **`since_hlc` loses events in ordinary use.** An event's HLC is set when the learner answers, not when it reaches the server. Device A answers at 10:00:00 and B at 10:00:30. B syncs first. Then A syncs, gets both events back, and its cursor moves to 10:00:30. A's 10:00:00 event now sits below every cursor that has passed it, so B never receives it. The same happens whenever a device syncs late, which the 30-second debounce makes routine.
2. **Events alone can't rebuild a device's review state.** The IndexedDB mirror only started at M19.5, and `interactionLog` keeps 400 events, so most learners' `reviewState` was folded from events that no longer exist. The `mastered` seed has no events at all. A re-fold that starts from no snapshot and replays the stored events would drop all of that. So a device's first merge has to carry its review state as a snapshot.
3. **Two snapshots at once overwrite each other.** The newest snapshot wins. Two devices signing in at the same time would each push one, and the loser's content would be lost.
4. **Concurrent `sync_push` calls lose updates (found in passing).** The field merge reads a row, computes the merged value, then updates it. Two calls for one learner at the same moment can both read the old row, and the second update then overwrites the first. For example, `quizBest` could go from 15 back to 12.

**Server change (`sync_events.sql`).**
- `sync_push` takes a per-learner transaction lock (`pg_advisory_xact_lock`) first, so one learner's calls run one at a time. This fixes problem 4 and makes the next item safe.
- `progress_events` gets `seq`, an identity column, with an index on `(user_id, seq)`. Under the lock, a learner's events get their `seq` in commit order. A client that sends `since_seq` (the largest `seq` it has received) gets back events with `seq > since_seq` in `seq` order, at most `events_limit` of them (default 1,000), with `events_more` when more are waiting. Each returned event carries its `seq`. This fixes problem 1: an event reaches every device however old its HLC is.
- `progress_snapshots` gets `covers_seq`: every event with `seq <= covers_seq` is folded into the snapshot. When the latest snapshot has it, trimming deletes events older than 30 days with `seq <= covers_seq`; the HLC rule stays for snapshots without it.
- A snapshot sent with `base_hlc` is stored only if the latest stored snapshot's `as_of_hlc` equals it (or both are null) and its own `as_of_hlc` is later. The response says whether it was stored (`snapshot_stored`). This compare-and-set fixes problem 3: a device whose snapshot was refused re-folds onto the newer one and tries again.
- With `since_seq`, the response's snapshot has no `body` unless its `as_of_hlc` is later than the `snapshot_hlc` sent, so an unchanged snapshot isn't downloaded every 5 minutes.

**Client rules.**
- **Snapshot body:** `{v: 1, by, devices, cursor, state}`. `by` is the device that made it, `state` is `reviewState`, and `cursor` is `reviewCursor`. `devices` maps a device ID to the largest HLC of that device's events folded in, carried forward from the snapshot it was built on. An event is **covered** by a snapshot if its `seq` is at most `covers_seq`, or if its HLC is at most `devices[its device]`. The second rule covers a device's own events that aren't on the server, or weren't yet when the snapshot was made.
- **First merge (D5 for events).** Every local event gets an HLC and `gid` (§7.1). Pull the latest snapshot and every stored event (`since_seq = 0`, page by page), and fold the account's review state: the snapshot plus the events it doesn't cover. Without local review state, that is the result, and no snapshot is pushed. With local review state, an object the account doesn't have keeps the device's state as it is. For an object both have, the device's stored events for it are replayed on top of the account's. The result is pushed as a snapshot built on the account's latest one. If that snapshot is refused, merge again onto the newer one. Local events from the last 30 days are pushed as events. Older ones stay local only (the export keeps them), covered through `devices`.
- **Event order** for every fold is `(ts, gid)`, not HLC. It's the order `foldReviewState()` already uses, so a device that re-folds and one that folds incrementally reach the same state. The `gid` breaks ties between devices.
- **Re-fold:** start from the base snapshot's `state` (or `{}` without one), replay every known event it doesn't cover in `(ts, gid)` order, and set `reviewCursor`. If that included this device's own events that aren't on the server, push a new snapshot.
- **IndexedDB v2** adds a unique `gid` index, a `pending` index (an own event not yet acknowledged by the server; rows without the property aren't in the index), and a `syncMeta` store for the base snapshot's body. It's too large for the progress key.

The shared re-fold case (§7.3) checks the server half of this, through the mock and `sync_push`. The live migration needs the user's approval, like M22.4's.

### 7.1 Global event IDs
- `emitInteraction()` (`index.html:5805`), when signed in, adds `hlc` and `gid = <deviceId>:<hlc>` to the event, in both `interactionLog` and the IndexedDB mirror.
- IndexedDB goes from version 1 to 2 (`safeIdbOpen()`, `index.html:5857`), adding a unique `gid` index. The change is additive: old rows without a `gid` just aren't in the index.
- At first sign-in, backfill `hlc` and `gid` on every stored event: the HLC comes from `ts`, with the counter separating events in the same millisecond.

### 7.2 Push and pull
- Push own events not yet pushed, in chunks of about 500.
- First upload (D7): if the device has more than 30 days of history, push a snapshot of the review state folded from the events older than 30 days, plus the last 30 days of events. Otherwise push all events.
- Union the pulled events into IndexedDB by `gid`, and into `interactionLog`, sorted by `ts` and kept to 400. `since_hlc` becomes the largest HLC received.

### 7.3 Re-fold
- Split the per-event step out of `foldReviewState()` (`index.html:6037`) into a pure `foldEvents(state, events)`. The signed-out path calls it exactly as today. Verify with a before/after byte-compare of `reviewState` on a seeded log, as M14 did for `migrateMastered`.
- A re-fold is needed when:
  - a merge brings in an event with `ts` at or before `reviewCursor`, or
  - the server returns a snapshot newer than the one this device last folded from.
- To re-fold, start from the latest snapshot's state and replay every known later event in HLC order. Then set `reviewCursor`. If the re-fold included this device's own late events, push a new snapshot, so the other devices get the result. §4.1 accepts that this is close to, not exactly, a full replay.
- Add the re-fold case to `sync_cases.json`. Its server half, events after the snapshot and trimming, is already covered by `sync_push_test.sql` check 6.

### 7.4 Compaction and storage pressure (D7 as narrowed by §4.1)
- At idle (`requestIdleCallback`), when the events since the last snapshot span more than 90 days or number more than 10,000: fold and push a snapshot. Local events are kept, and the server trims its own copy.
- Under storage pressure (an IndexedDB write fails, or `navigator.storage.estimate()` reports over 90% of quota): delete local events covered by a durable snapshot, oldest first. Record `sync.historyStartsAt`.
- `exportLearnerDataAsJson()` (`index.html:9610`) adds `historyStartsAt` when it is set, so the export says where its history begins (scope §5).

### 7.5 Acceptance
- Two browser contexts against the mock end with the same `reviewState`, both for objects only one device studied and for objects both studied.
- The signed-out byte-compare passes.
- The export still contains the full local history.
- `content:check`, `qa` and the a11y audit are clean.

### 7.6 As built (M22.5)
The client is the "MILESTONE 22.5 — EVENTS, SNAPSHOTS, REVIEW STATE" block in `index.html`, right after M22.4's response handling; the server is [supabase/sync_events.sql](supabase/sync_events.sql). §7.0 stands, with these details settled while building it:
- **Answers get ids only when signed in.** `emitInteraction()` adds `hlc` and `gid` after `ts` when `progress.sync` exists, and moves `ts` past `reviewCursor` if a re-fold took the cursor beyond the last logged answer; otherwise `foldReviewState()` would skip the answer. Signed out the event, its IndexedDB copy and the log are exactly as before, and no key is written.
- **`foldEvents(rs, events)`** is the per-answer step, split out of `foldReviewState()`. Every fold sorts with `reviewEventOrder` (ts, then gid). Signed out no answer has a gid, so the order is the old one; QA byte-compares the review state and cursor against main's `foldReviewState()` on a seeded log, with a fixed clock for the `mastered` seed.
- **IndexedDB v2** adds the unique `gid` index and the `syncMeta` store (the base snapshot's body, tagged with the account). A v2 connection closes itself on `versionchange`, so a later upgrade, or a sign-out in another tab, isn't blocked by it. §7.0's `pending` index wasn't needed: an own answer is unsent when its HLC is above `progress.sync.events.pushed`. Own answers get HLCs in the order they're answered, so the unsent ones are one range of the gid index, read in HLC order, 500 at a time. The same watermark works when IndexedDB missed a write: `interactionLog` answers it lacks are added before each push.
- **`progress.sync.events`** is `{merged, since, pushed, base, refold}`: whether the first merge is done, the `seq` cursor, the push watermark, the base snapshot's `{as_of_hlc, covers_seq}`, and a re-fold waiting for the last page of a pull. `historyStartsAt` sits beside it in `progress.sync` once storage pressure has dropped answers.
- **The first merge for answers** runs once per account, after M22.4's (so a device already signed in under M22.4 runs it on its next sync). M19.5's one-time copy of the log into IndexedDB now runs once a page load, and the merge waits for it, so the two never copy at the same time.
  - Backfill: every local answer without a gid gets one, its HLC made from its `ts`. The same answer in IndexedDB and in the log gets the same gid, matched by content; a duplicate IndexedDB row is deleted.
  - It pulls from seq 0, 5,000 answers a page, and stores what it pulled before anything goes up, so once a snapshot is stored nothing else can fail. "The device's answers" are those the pull didn't return. Coverage through `devices` isn't used to decide that, because a device cleared and signed in again keeps its ID.
  - A refused snapshot pulls again and merges again, up to 5 times a sync. If the snapshot's body can't be saved locally afterwards, the next sync asks the server for it.
  - The merged state is re-folded at the end from the base plus what it doesn't cover. That folds in any answer given during the merge, which has an HLC above the snapshot's `devices` entry.
  - A re-fold that leaves `reviewState` and `reviewCursor` as they were isn't a change: skill levels and views aren't refreshed. So an empty account's first merge leaves the learner's data exactly as it was, as M22.3's checks require.
- **Every later sync** sends up to 500 unsent answers with the fields and set items (within the keepalive budget when the page is hiding), `since_seq`, `events_limit` 1,000, and `snapshot_hlc` when the base's body is stored here. A successful response raises the watermark to the last answer sent. Returned answers are added to IndexedDB by gid (an own answer coming back just gets its `seq`) and to `interactionLog`, kept to the latest 400 by `(ts, gid)`; the log keeps `seq` too.
  - A newer snapshot, or an answer the base doesn't cover with `ts` at or before the cursor, means a re-fold. It waits until the last page has arrived, so it sees every answer's `seq`. Otherwise new answers are folded on.
  - `syncNow()` runs again while `events_more` is set or own answers are still unsent.
- **Two tabs (§4.9's open question).** Two tabs can still tick the shared clock to the same HLC, and so give two answers one gid. Neither a per-tab part in the gid nor a lock was needed. IndexedDB runs the two writes one after the other, and the second fails on the unique `gid` index. That answer takes a fresh HLC, in `interactionLog` too, and is written again; a clash isn't taken for storage pressure. A related race comes from the watermark: another tab's answer, made with a clock that hadn't caught up, can land below a watermark this tab already raised. So each push also sends own answers up to 60 s below the watermark that have no `seq` yet; the server ignores a re-send, and once an answer's `seq` comes back it stops going.
- **No snapshot after a re-fold.** §7.0 (after §7.3) said to push one when a re-fold included this device's unsent answers. With the `seq` cursor every answer reaches every device, and each device's state is the base plus every answer it doesn't cover, in one order, so the devices agree without it. Snapshots come only from the first merge and from compaction, which keeps compare-and-set races rare.
- **Compaction and storage pressure (§7.4)** run at idle (`requestIdleCallback`, else 5 s later) after the first successful sync of a page load, and after a failed IndexedDB write while signed in. Compaction snapshots the current review state with `covers_seq = since` when the uncovered answers number over 10,000 or the oldest is over 90 days old. Storage pressure (a failed write, or `navigator.storage.estimate()` above 90%) deletes the oldest half of the local answers the base covers and sets `historyStartsAt` to the oldest one left. The review state doesn't change: the base already has them.
- **Without `sync_events.sql`** (a response without `events_more`), the answers' first merge doesn't finish, answers stay on the device, and fields and sets sync as in M22.4. M22.4's calls that want no answers now also send `since_seq` past the end and `snapshot_hlc` at the maximum, so the snapshot's body isn't downloaded on every sync.
- **Sign-out.** Unsent answers count as not synced: sign-out runs one more sync while any are left, and the warning lists "N answers" when the last sync fails.
- **Export.** It still writes every local answer, other devices' included, and adds `historyStartsAt` when storage pressure has dropped some.
- **Known limits.** Without IndexedDB (or with it blocked by a tab still running the v1 code), answers don't sync until it opens. An own answer whose `seq` this device never received, because it went offline mid-pull and the answer was trimmed 30 days later, would be folded twice once a snapshot covering it arrives. A clashing answer re-stamped in one tab keeps its old gid in another tab's copy of `interactionLog` until that copy is replaced; IndexedDB, which is what syncs, has the right one.
- **QA.** `npm run qa` adds 12 M22.5 checks, all against the mock: the signed-out byte-compare of the fold split, the shared re-fold case (and same-`ts` answers folded in either order), two devices converging (criterion 1) and a third joining with only a seed, the first merge with history and a racing snapshot, paging, the cursor bump, the IndexedDB upgrade, compaction / storage pressure / export (criterion 3), the sign-out warning, a server without `sync_events.sql`, and two tabs. Breaking the code on purpose, 28 ways, made a check fail each time. The first pass missed three (sign-out ignoring unsent answers, a newer snapshot not re-folded, the fold order ignoring `gid`), and a check was added or extended for each. `node tools/signed-out-diff.js origin/main` passes: signed out, the stored data is byte-identical to `main`.
- **Migration.** `sync_events.sql` was applied to the live project as `m22_5_event_cursor` on 2026-12-15, with the user's OK. Before that, on 2026-12-14, it ran there inside a rolled-back block, ahead of `sync_push_test.sql` (14/14) and the shared cases (12/12). That run found two bugs, both fixed: a call without `since_seq` was answered in seq mode (`jsonb_typeof(null) = 'number'` is null, and `if not null` doesn't run), and sync.sql's delete policy, which `sync_push` runs under because it runs as the caller, only knew the HLC, so trimming by `covers_seq` deleted nothing. The migration now replaces that policy with the `covers_seq` rule.
- **Live test, 2026-12-15.** Run against the live project from the branch, served locally to Android phones over the LAN; Supabase's API and auth logs and the tables confirmed each step.
  - A phone signed in under M22.4 synced, and its first merge for answers ran. Then the original test account was deleted from a phone, on purpose (D10), taking those answers with it. A phone still holding that account's session had its syncs refused (409: the foreign key to `auth.users`), and "Sign out anyway" still cleared it (the logout call got 403, since the user no longer existed).
  - On a new test account, a phone answered one question signed out, then signed up. Its first merge stored the account's first snapshot (`covers_seq` 0), and the answer got `seq` 1.
  - **The pull.** The phone signed out (so the device was cleared), answered two questions, and signed in again. Its first merge pulled answer 1, which by then existed only on the server, folded it in with the two new answers, and stored a snapshot built on the first (compare-and-set) holding all three objects, with `covers_seq` 1. The two answers went up as `seq` 5 and 6. It was the same phone, so this also ran the case of a cleared device signing in again with the same device ID, where the device's answers are those the pull didn't return.
  - Gaps in `seq` (2–4 here) are expected: an insert skipped by `on conflict do nothing` still uses up an identity value, most likely an answer sent again. The cursor only needs the order.
  - Not covered live: two phones with different device IDs studying the same word and ending with the same review state. QA covers it (criterion 1).
  - Two test accounts were left (created 2026-12-15 19:57 and 20:08 UTC), to delete before launch (§8).

---

## 8. M22.6 — launch

- Remove the preview flag. The Account group shows for everyone.
- **Rewrite `privacy.html`.** Today it says there are no accounts and no server. The new text covers:
  - Accounts are optional, and signed-out use is unchanged.
  - What is stored when signed in: email, progress, events for up to 30 days, and snapshots.
  - Where it is stored: Supabase, EU (Paris).
  - Who can read it: only the learner (RLS).
  - How to delete it: Settings → Account → Delete my account (D10).
  - Update the "Last updated" date.
- Supabase dashboard check:
  - Email confirmation still off.
  - Minimum password length.
  - Auth rate limits.
  - Site URL set to `https://djkm1208alt.github.io/arabic/`.
- Delete the test accounts made during M22.3–M22.5.
- **Two-device test (criterion 8)** on the live site: desktop and a phone. Cover sign-up, sign-in on the second device, progress showing up both ways, and offline study on the phone then sync.
- Close the M22 row in ROADMAP, and set the scope's status to done.

### 8.1 As built (M22.6)
- **The flag is gone.** Settings always shows the Account group. Showing it calls nothing: signed out, no Supabase request is made until the learner submits the account form, and QA's D6 check (every view, Settings and the account dialog, zero Supabase requests) now runs with no flag at all, on top of the guard on every QA browser context. `isSyncPreview()` and the key are removed; the old key, `learnArabic_syncPreview`, is deleted on load, and an old `#sync-preview` or `#sync-preview-off` link opens Settings and drops the hash. M22.3's flag check is replaced by an M22.6 one (the group shows without a flag; an old link opens Settings, keeping the view's hash; a load with the old key deletes it; showing the group creates no account keys). QA's `authPage()` and the a11y audit's account surfaces no longer set the flag. Signed out, the stored data is still byte-identical to `main` (`tools/signed-out-diff.js`).
- **`privacy.html`** is rewritten (last updated December 15, 2026): without an account nothing leaves the device; with one, what is stored (email and hashed password, progress, answers, snapshots, a random device ID), where (Supabase, `eu-west-3`, Paris), who can see it, signing out and Delete my account; Supabase joins GitHub Pages under third-party services, and the children's paragraph now says an account needs an email address. Two points differ from the list above, because the list wasn't accurate:
  - **Retention.** Answers aren't kept "up to 30 days". `sync_push` deletes an answer only when it is older than 30 days *and* covered by the latest snapshot, and a device builds a snapshot in idle work only past 10,000 uncovered answers or once the oldest is 90 days old (`SYNC_COMPACT_EVENTS`, `SYNC_COMPACT_SPAN_MS`; §7.6). The page says answers are summarized while the learner uses the app, at the latest at about 90 days, and that covered answers older than 30 days are then removed. Snapshots are never deleted except with the account, and the page says so.
  - **Who can read it.** RLS keeps every other user out, but the project's owner has administrator access (the dashboard, the service role). The page says both.
  - It also says Supabase records request information (IP address, browser) in its logs and with sign-in sessions, as the live tests' auth logs show.
- **Show password** (asked for by the owner while testing). The password field has a Show / Hide button, 44 px tall, whose name ("Show password" / "Hide password") says what the next press does; it keeps focus. Submitting hides the password again first, so password managers still see a password field.
- **Checks.** QA 172/172, with two new M22.6 checks (the flag's removal; Show / Hide in both dialogs, including the hide on submit). The a11y audit is clean in both themes at all six widths, the button included. `content:check` is in sync.
- **Dashboard check** (the owner, 2026-12-15, after the merge): sign-ups on, Confirm email off, minimum password length and Site URL set. Rate limits stay at Supabase's defaults: sign-ups and sign-ins 30 per 5 minutes per IP, token refreshes 150 per 5 minutes per IP. A class signing in together on one network would share the first.
- **Test accounts deleted** (2026-12-15, with the owner's OK): the two made that day, by deleting their `auth.users` rows, as `delete_my_account` does. Afterwards every `auth` and `public` table was empty.
- **Enter in the email field** (found in the live test; PR #73): it moves to the password while that is empty; with a password already filled in (a password manager), it submits.
- **Live test (criterion 8), 2026-12-15**, on the live site: the desktop (the app's browser pane) and an Android phone.
  - The owner's account was created on the desktop; the phone signed in to it.
  - Today's goal: each device counted its own reviews (9 and 17), and both Progress screens showed 26; at the end, 55 on both (9 + 46).
  - Offline: in airplane mode the phone rated flashcards, and the status said it was offline. With the network back it synced without a tap. All 26 of the phone's answers reached the server (`seq` 7–32), and the desktop pulled them: its review state (6 words) matched a fresh fold of every answer.
  - Not covered live: answers going from the desktop to the phone (the desktop rated no flashcards). QA covers it, and §7.6's test covered a pull on a phone.
  - Found, older than M22: the vocabulary quiz (`answerQuiz()`) counts toward today's goal but records no review answer; a flashcard counts when it is flipped but records an answer only when rated.

---

## 9. Cross-cutting rules (every PR)

- **D2 / D6:** nothing new runs for a signed-out learner. The zero-request check (§5.2) is part of `npm run qa` from M22.3 on.
- **No dependencies:** plain `fetch`, no Supabase library, no build step (D8).
- **Audio untouched:** no change to `buildAudioControl()` or `playArabicAudio()`.
- **Additive learner state:** the only changes are `progress.sync`, three new `localStorage` keys created at sign-in, and the IndexedDB `gid` index. Each ships with a before/after check that signed-out data is byte-identical.
- **Baseline:** `npm run content:check`, `npm run qa` and `node tools/a11y-audit.js` are clean before each PR is marked ready.

**Pre-existing, fixed separately:** `index.html` loaded Google Fonts on every visit, a runtime fetch on the signed-out path older than D6's wording. PR #64 ([chore_self_host_fonts_scope.md](chore_self_host_fonts_scope.md)) moves the fonts into `assets/fonts/` and adds a QA check that no request leaves the app. Once #64 is merged, §5.2's Supabase check is the only exception left to guard, and it can become stricter: no request to any other host at all while signed out.

## 10. Risks and known costs

- **Response size.** `sync_push` returns every field and set item on every call; only events are filtered by `since_hlc`. With about 1,300 ids that is roughly 100 KB of JSON per sync, much less compressed. That's acceptable at a 5-minute cadence. If not, an additive `sync_push` change can filter set items by `hlc > since_hlc`.
- **Several tabs.** `progress` is one `localStorage` blob that each tab overwrites, which is already the case today. Sync adds clock and refresh-token races, handled by the shared HLC key (§4.2) and `navigator.locks` (§5.1, §6.1).
- **Shared live project.** Development tests run against the production Supabase project. QA uses mocks; manual tests create accounts that §8 deletes.
- **Forgotten passwords.** Password reset is out of scope (§7 of the scope). A learner who forgets their password keeps their local copy but loses the server copy. The sign-up dialog says so plainly (decided 2026-12-12).

## 11. Decisions (2026-12-12)

The draft raised four questions, each with a recommendation. All four were accepted, and the scope doc records them.

1. **Sign-out** syncs one last time, then clears the device's learner data, with a warning if that last sync fails (scope D9; §5.3, §6.6). Keeping the data would let the next account to sign in on a shared device absorb it through D5.
2. **Account deletion** is in scope: "Delete my account" in M22.4, backed by one `security definer` function and the existing cascades (scope D10; §6.7). The data is in the EU, and the privacy policy has to say how to delete it.
3. **Password reset** stays out of scope. The sign-up dialog says a forgotten password can't be recovered yet (scope §7). Revisit with M23.
4. **`lastStudied`** is converted at the sync boundary, not migrated on the device (scope §4.1; §4.5).

## 12. What to build first

M22.2. It makes no requests and has no UI, and it holds the rules every later PR depends on: device ID, HLC, stamping, merge functions and shared cases. M22.3 can go at the same time, since it touches different code. No decision is outstanding.
