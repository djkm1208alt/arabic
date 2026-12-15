# M22 — Student accounts / personal state

**Status:** ✅ Done (2026-12-15): built as M22.1–M22.6, see [m22_implementation_scope.md](m22_implementation_scope.md). 📝 Scope decided (2026-12-07). D1–D8, the email-confirmation question, and §4.1's per-field details are all decided. D9 (sign-out) and D10 (account deletion) were added on 2026-12-12. The implementation plan is [m22_implementation_scope.md](m22_implementation_scope.md) (2026-12-12); M22.1, the server side, is applied to the live project (PR #62).

**Parent:** [ROADMAP.md](ROADMAP.md) M22. Builds on the infrastructure in [m22_backend_foundation_scope.md](m22_backend_foundation_scope.md) (M21.9): Supabase schema, row-level security, and the `profiles` signup trigger are already on `main`.

---

## 1. What this is (and isn't)

M22 lets a learner sign in with email and password, so their progress follows them across devices. A learner who is signed out keeps the full app, working offline from local storage.

It is **not**:
- Subscriptions or a paywall (M23).
- A redesign of the progress screens (M24).
- Any change to lesson content (M21).

## 2. Why this is its own milestone

Accounts change where learner data lives. Before this milestone, all progress is on-device. After it, some of that data is on a server and can conflict between devices. That needs a deliberate design, so it gets its own scope doc.

## 3. Current state (what exists on `main`)

**On-device progress:**
- A single `localStorage` key holds the progress data. The app treats `localStorage` access as fallible, since private browsing can disable it.
- An IndexedDB database, `learnArabicLocalState`, holds the unbounded interaction log from M19.5. It has one object store, for events.

**Server schema (M21.9, `supabase/schema.sql`):**

| Local data | Server home | Status |
| --- | --- | --- |
| Per-strand level | `enrollments.skill_levels` (jsonb) | Exists |
| Placement result | `enrollments.placement_result` (jsonb) | Exists |
| Completed lessons | `lesson_attempts.completed_at` | Exists |
| Lesson step results | `lesson_attempts` + `exercise_responses` | Exists |
| Preferences | `profiles.preferences` (jsonb) | Exists |
| Mistake log and review state (M19) | — | **Missing** — needs an additive migration |
| Vocabulary exposure | — | **Missing** — needs an additive migration |
| Assessment history (M18) | — | **Missing** — needs an additive migration |
| Interaction event log (M19.5, IndexedDB) | — | **Missing** — retention decided in D7; details in §4.1 |

Every table already has RLS (users can only read and write their own rows). The missing tables follow the same pattern.

## 4. Architectural decisions

**D1. Auth provider: Supabase Auth, email and password only.** Locked by the roadmap. Social login is out of scope unless you add it.

**D2. The offline fallback stays `localStorage`.** A signed-out learner gets exactly today's behaviour. Nothing about M22 may break it.

**D3. Sync model: local-first, then push.** Writes always go to local storage first. Sync then sends them to the server in the background. The UI never waits on the network.

**D4. Conflict rule — DECIDED.** Per-field resolution. Each event carries a Hybrid Logical Clock (HLC). For fields edited by both events, the higher HLC wins. Ties break by the lexicographically larger device ID. Fields edited by only one event survive. *Refined in §4.1:* single values use this rule as written, set items carry their own clock, and add-only sets, counters and caches follow §4.1's table.

**D5. Sign-up — DECIDED.** Signed-out local progress is uploaded to the new account. If the account already has progress, the local events are treated as a batch and merged via D4. *Refined in §4.1:* the account's single values win; study work from both sides merges.

**D6. Invariant — DECIDED.** The CLAUDE.md "zero runtime fetches" rule is replaced by this text:

> The signed-out learner path has zero runtime dependencies and performs zero runtime fetches. Core learning and review work fully offline. The only exception is cross-device sync for signed-in learners, which calls Supabase. No signed-out code path may trigger a runtime fetch; any such call violates this invariant.

*Done:* CLAUDE.md carries this wording on `main` (PR #60), ahead of any sync code.

**D7. Event log — DECIDED.** Sync a snapshot of derived review state plus the last 30 days of events. If a device has been offline for more than 30 days, it downloads the snapshot and reconciles its unsynced local events via D4. The client compacts at idle when the log since the last snapshot exceeds 90 days or about 10,000 events. Events not yet covered by a durable snapshot are never deleted. *Refined in §4.1:* compaction writes a snapshot and keeps events; events are deleted only under storage pressure.

**Email confirmation — DECIDED.** Disabled at launch. The sign-up call (`POST /auth/v1/signup`, see D8) returns the user and session immediately, so the D5 upload flow is not interrupted. It can be re-enabled later for account recovery or sensitive operations.

**D8. Supabase client — DECIDED: plain `fetch`.** CLAUDE.md's rule is "no build step / no third-party dependency", and D6 doesn't change that, so the app uses no Supabase library.
- **Chosen — plain `fetch`, no library.** Call Supabase Auth (`/auth/v1/signup`, `/auth/v1/token`) and the REST API (`/rest/v1/rpc/...`) directly. The app stores the session and refreshes the token itself. No third-party code, and the CLAUDE.md rule stands unchanged. With email confirmation disabled, the sign-up response already includes the session that D5 needs.
- **Not chosen — bundled supabase-js** as a same-origin file under `assets/`. Less code to write, but it is a third-party dependency and would have needed its own CLAUDE.md amendment.
- Loading supabase-js from a CDN is ruled out by D6.

The project URL and anon key are embedded in `index.html`. That key is public by Supabase's design; RLS is what protects the data.

**D9. Sign-out — DECIDED (2026-12-12).** Sign-out syncs one last time, then clears this device's learner data and the session. The learner data is the progress key and the IndexedDB event store. The device returns to a fresh signed-out state, and the account's data stays on the server. If the last sync fails, the learner is told which changes haven't synced and can cancel or sign out anyway. Why: if signed-out data were kept, D5 would upload it into whichever account signs in next on that device, and on a shared device that is someone else's account. A learner who never signs in never meets this.

**D10. Account deletion — DECIDED (2026-12-12), added to scope.** A signed-in learner can delete their account from Settings, after a confirmation step. One `security definer` function, `delete_my_account()`, deletes the caller's own `auth.users` row. Every table that holds learner data references `auth.users` with `on delete cascade`, so the cascade removes the rest. Execute is granted to `authenticated` only. Afterwards the device is cleared as in D9. Why: the data is stored in the EU (Paris region), and the privacy policy has to say how a learner deletes it. M23 must revisit this, so that an active Stripe subscription is cancelled before deletion.

### 4.1 How D4, D5 and D7 apply to the stored data — DECIDED (2026-12-07)

The progress object (`learnArabic_progress_v1`, built by `loadProgress()`) is not a log of field edits. Some fields are single values, some are sets that gain and lose items, some are counters, and some are caches recomputed from other data. One "higher HLC wins" rule per whole field would lose study work: if device A completes lesson 3 and device B completes lesson 4, a whole-field rule keeps only one of the two `lessonsCompleted` lists. This section applies D4 at the right level for each field.

**Clocks and IDs.**
- Each install gets a random device ID (`crypto.randomUUID()`) in its own `localStorage` key. Clearing storage just makes a new device.
- Each write gets an HLC from that device, stored next to the value it covers (per item for sets, per field for single values) in an additive `progress.sync` sub-object. Signed-out learners record nothing extra (D2); D5 below covers their first upload.
- Interaction events get a global ID, `<deviceId>:<HLC>`. Today's IndexedDB events are keyed by a local auto-increment number (`safeIdbOpen()`), which two devices will reuse. Existing events are backfilled on first sign-in, with the HLC taken from their `ts`. The IndexedDB version bump that adds an index on the global ID is additive.

**Merge rule per field.**

| Field(s) | How it changes today | Merge rule |
| --- | --- | --- |
| `emphasis`, `dailyGoal`, `placementResult` | Replaced as one value | D4 as written: higher HLC wins, ties by device ID. `placementResult` is one value, not merged key by key. |
| `lessonsCompleted`, `mastered` | Items added **and removed** (`toggleLessonComplete()` un-checks a lesson; `markCard(false)` un-marks a card) | D4 per item: each ID carries the HLC of its last add or remove. A remove is kept as a tombstone so it can beat an older add. |
| `practiceLessonsCompleted`, `objectsIntroduced`, `nudgesDismissed` | Items only added (`objectsIntroduced` is monotonic by design) | Union. No clock needed. |
| `quizBest` | Only rises | Larger value wins. |
| `onboarded` | Only goes from false to true | `true` wins. |
| `nudgeLastShown` | ISO date | Later date wins. |
| `dailyProgress` (`{date, count}`) | Counter that resets each day | Count kept per device for the current date; the shown count is the sum. A later `date` replaces an earlier one. |
| `streak` + `lastStudied` | Updated together by `bumpStreak()` | Treated as one value: the later `lastStudied` wins, with its `streak`; on the same day, the larger `streak`. Compare as dates — `lastStudied` is a `toDateString()` string, which doesn't sort. *Decided 2026-12-12:* the device keeps storing `toDateString()`, and the value is converted to the local `YYYY-MM-DD` date only at the sync boundary, so signed-out storage doesn't change. Two devices studying on alternate days only extend each other's streak if they sync in between. |
| `skillLevels` | Cache, recomputed on load and after lessons | Not merged. Recomputed after every merge; the server copy (`enrollments.skill_levels`) is written for reporting only. |
| `reviewState` + `reviewCursor` | Cache folded from events by `foldReviewState()` | Not merged field by field — see "Review state" below. |
| `interactionLog` (400-event ring) and IndexedDB events | Append only | Union by global event ID. |

**Review state.** `foldReviewState()` only folds events newer than `reviewCursor`, so an event that arrives from another device with an older timestamp would be skipped silently. After a merge brings in any event older than the cursor, the client re-folds from the latest snapshot (D7): it starts from the snapshot's per-object state and replays every later event in HLC order. Each object's review state is one unit; its fields (`reps`, `ease`, `intervalD`, `dueDate`, …) are never mixed from two devices. When a device returns after more than 30 days offline, its late events are replayed on top of the newer snapshot. The scheduler depends on order, so for objects both devices studied the result is close to, not exactly, a full replay. This is accepted.

**Where the merge runs.** If each client pulled, merged and then overwrote server rows, two devices syncing at the same moment could overwrite each other's changes. So the client sends its changes (values and set items with their clocks, plus new events) to one Postgres function, `sync_push`, which applies the rules above in a single transaction and returns the merged state. It runs as the calling user (`security invoker`), so RLS still applies. The client applies the same rules locally; both are checked against one shared set of test cases.

**Sign-up into an account that already has progress (D5).** Values changed while signed out have no clock. For single values (`emphasis`, `dailyGoal`, `placementResult`), the account's value wins, and the device's value fills in only where the account has none. That stops a new phone's default settings from overwriting a learner's real ones. Set items from the device count as added at upload time. Counters and events merge with the rules above, so no study work on either side is lost.

**Compaction (D7).**
- Signed-out devices never compact. Their IndexedDB log stays unbounded, as today (D2).
- A snapshot is durable once `sync_push` has stored it and returned.
- Compaction writes a new snapshot so that replays start from it. **It does not delete events by default.** M21.5's "export your data" (`exportLearnerDataAsJson()`) promises the full interaction history, and the server only keeps 30 days, so deleting local events would silently shrink that export. The 90-day / 10,000-event thresholds then bound replay cost, not storage. This narrows D7's "compacts", as decided.
- Under storage pressure (an IndexedDB write fails, or `navigator.storage.estimate()` reports the quota nearly used), events covered by a durable snapshot may be deleted oldest first. The export then states the date its history starts from.
- The server trims events older than 30 days inside `sync_push`, once a stored snapshot covers them. No scheduled job is needed.

## 5. Invariants that must not break

- `buildAudioControl()` and `playArabicAudio()` behaviour (M13 / M15.5). Audio must still work signed-out and signed-in.
- A signed-out learner must have the full app working offline. Nothing new is required to use the app.
- `content/*.json` schemas stay additive.
- The QA and a11y baseline (`npm run qa`, `node tools/a11y-audit.js`). A new failure is a regression to fix, not a check to relax.
- Row-level security stays on every table. The client only ever writes its own `user_id`.
- Learner data never leaves the device before sign-in.
- M21.5's data export keeps working. It contains the full local interaction history, or states the date it starts from if storage pressure forced a trim (§4.1).

## 6. Acceptance criteria

1. A learner can create an account, sign in, and sign out. After sign-out the device holds no learner data from that account (D9).
2. Progress made on device A appears on device B after both sign in.
3. With the network off, a signed-in learner can still study. Their changes sync when the network returns.
4. A signed-out learner's experience is unchanged from today.
5. Under D4 and §4.1's rules, concurrent edits from two devices produce the result the rules predict. Tests cover at least one case per merge kind (single value, set item with a remove, per-device counter, review-state re-fold), and the same cases run against the client merge and `sync_push`.
6. Every table added in this milestone has RLS, with a test that one user can't read another's rows (extend `supabase/testing/rls_smoke_test.sql`).
7. `npm run content:check`, `npm run qa`, and `node tools/a11y-audit.js` all pass.
8. Sign-up, sign-in, and sync are tested in a browser, on at least one phone.
9. A signed-in learner can delete their account, which removes every server row the account owns (D10).

## 7. Out of scope

- Subscriptions and payment (M23).
- Progress or dashboard redesign (M24).
- Password reset flows beyond Supabase Auth's defaults, unless added to this scope later. Confirmed 2026-12-12: the sign-up dialog says plainly that a forgotten password can't be recovered yet. Revisit with M23.
- Teacher or family accounts.

## 8. Open items

None. Decided on 2026-12-07:

1. Each field merges by §4.1's table, with per-item tombstones for `lessonsCompleted` and `mastered`.
2. On sign-in to an account with progress, the account's single values win; study work merges (§4.1).
3. Compaction writes snapshots and keeps events; events are deleted only under storage pressure (§4.1).
4. Merges run server-side in one `sync_push` function, with the same rules on the client for offline merges (§4.1).
5. D8: plain `fetch`, no Supabase library.

Decided on 2026-12-12, from the implementation plan's open questions:

6. Sign-out syncs once more, then clears the device (D9).
7. Account deletion is in scope (D10).
8. Password reset stays out of scope; the sign-up dialog says so (§7).
9. `lastStudied` is converted at the sync boundary, not migrated on the device (§4.1).

Next: build the implementation plan, [m22_implementation_scope.md](m22_implementation_scope.md), PR by PR (M22.1–M22.6).
