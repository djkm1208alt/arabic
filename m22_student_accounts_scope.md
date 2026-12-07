# M22 — Student accounts / personal state

**Status:** 📝 Draft for review. No code yet. Decisions marked **OPEN** need the user's answer before implementation starts.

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
| Interaction event log (M19.5, IndexedDB) | — | **Missing** — size and retention decision needed (see §5) |

Every table already has RLS (users can only read and write their own rows). The missing tables follow the same pattern.

## 4. Architectural decisions

**D1. Auth provider: Supabase Auth, email and password only.** Locked by the roadmap. Social login is out of scope unless you add it.

**D2. The offline fallback stays `localStorage`.** A signed-out learner gets exactly today's behaviour. Nothing about M22 may break it.

**D3. Sync model: local-first, then push.** Writes always go to local storage first. Sync then sends them to the server in the background. The UI never waits on the network.

**D4. Conflict rule** — **OPEN.** Two devices can edit the same learner's data while offline. Options:
- (a) Last write wins, per record. Simple, but can silently drop progress.
- (b) Merge by event. Store append-only events and derive progress from them, as M19 already does. This matches the existing design but needs the event log on the server.

*Recommendation:* (b), because the app already derives review state from events. It's more work, though.

**D5. What happens to local progress at sign-up** — **OPEN.** When a signed-out learner creates an account, do they:
- (a) Upload their local progress into the new account, or
- (b) Start the account empty?

*Recommendation:* (a), so nobody loses work when they sign up.

**D6. Runtime dependency and network calls — conflicts with CLAUDE.md** — **OPEN, needs your decision.** CLAUDE.md says "zero runtime dependencies, zero runtime fetches." Syncing needs both:
- Calls to the Supabase API at runtime.
- Either the `supabase-js` client (a runtime dependency) or hand-written `fetch` calls to Supabase's REST API.

Options:
- (a) Amend the invariant: allow Supabase sync calls, and only those, and only for signed-in learners. The offline app stays dependency-free.
- (b) Hand-write the REST calls with `fetch`, with no library. This still makes runtime fetches, so it still needs (a).
- (c) Drop server sync and keep local-only. This contradicts the roadmap.

*Recommendation:* (a), with the signed-out path unchanged. The invariant's purpose is an app that works offline and doesn't depend on third parties. Syncing for signed-in learners doesn't break that purpose.

**D7. Event log size** — **OPEN.** The M19.5 event log is unbounded. Syncing all of it may be too heavy for mobile. Options: sync a rolling window, or sync only derived state and keep the raw log local.

## 5. Invariants that must not break

- `buildAudioControl()` and `playArabicAudio()` behaviour (M13 / M15.5). Audio must still work signed-out and signed-in.
- A signed-out learner must have the full app working offline. Nothing new is required to use the app.
- `content/*.json` schemas stay additive.
- The QA and a11y baseline (`npm run qa`, `node tools/a11y-audit.js`). A new failure is a regression to fix, not a check to relax.
- Row-level security stays on every table. The client only ever writes its own `user_id`.
- Learner data never leaves the device before sign-in.

## 6. Acceptance criteria

1. A learner can create an account, sign in, and sign out.
2. Progress made on device A appears on device B after both sign in.
3. With the network off, a signed-in learner can still study. Their changes sync when the network returns.
4. A signed-out learner's experience is unchanged from today.
5. Under D4's chosen rule, a concurrent edit from two devices produces a result the rule predicts, and it's covered by a test.
6. Every table added in this milestone has RLS, with a test that one user can't read another's rows (extend `supabase/testing/rls_smoke_test.sql`).
7. `npm run content:check`, `npm run qa`, and `node tools/a11y-audit.js` all pass.
8. Sign-up, sign-in, and sync are tested in a browser, on at least one phone.

## 7. Out of scope

- Subscriptions and payment (M23).
- Progress or dashboard redesign (M24).
- Password reset flows beyond Supabase Auth's defaults, unless added to this scope later.
- Teacher or family accounts.

## 8. Open questions for you

1. **D4:** conflict rule (a) last-write-wins or (b) event merge?
2. **D5:** on sign-up, upload local progress or start empty?
3. **D6:** amend the "zero runtime fetches" invariant to allow Supabase sync for signed-in learners?
4. **D7:** sync the full event log, a rolling window, or only derived state?
5. Is email confirmation required before sign-in?
