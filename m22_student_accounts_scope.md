# M22 — Student accounts / personal state

**Status:** 📝 Draft for review. No code yet. D4–D7 are decided in principle; the items in §8 must be specified before implementation starts.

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

**D4. Conflict rule — DECIDED: merge by event, with per-field resolution.** Store append-only events on the server and derive progress from them, as M19 already does. Where two events touch the same field, resolve per field rather than per record. *The exact per-field rule (ordering and tie-break) is not yet specified; it must be written into this doc before implementation.*

**D5. Sign-up — DECIDED: upload local progress into the new account.** Nobody loses work when they create an account.

**D6. Runtime dependency and network calls — DECIDED in principle: narrower amendment.** The "zero runtime fetches" invariant is amended, but only for signed-in learners, and only for Supabase calls. The signed-out app stays dependency-free and makes no network calls. *The exact wording of the amended invariant is not yet written; it must be drafted and reviewed before implementation.*

**D7. Event log size — DECIDED: compacted snapshot plus a recent window.** The server holds a compacted snapshot of derived progress plus a window of recent raw events. The full unbounded log stays on-device. *The window size and compaction schedule are not yet set.*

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

## 8. Open items

Decided (see §4): D4 merge by event with per-field resolution, D5 upload on sign-up, D6 narrower invariant amendment for signed-in learners only, D7 compacted snapshot plus recent window.

Still to specify before implementation:
1. **D4:** the per-field resolution rule (ordering and tie-break).
2. **D6:** the wording of the amended invariant.
3. **D7:** the recent-window size and the compaction schedule.
4. Is email confirmation required before sign-in?
