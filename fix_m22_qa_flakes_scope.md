# Fix Scope: Flaky M22 Sync Checks in the QA Harness

**Status:** Implemented, proof battery clean. Draft PR is held for merge approval, per the standing workflow.

Harness-only change. `index.html`, `content/*.json` and every assertion in `tools/qa-harness.js` are untouched.

## The problem

Some M22 (accounts and sync) checks in `npm run qa` failed now and then, on untouched `main` too. Each full run failed one to three of them, and the set changed from run to run. Three runs of `node tools/qa-harness.js --grep M22` on `main` @ 65ff61f failed 1, 3 and 3 checks:

- **D9 sign-out** (`M22.3 / M22.4 (D9): sign-out syncs first…`), **D9 "Sign out anyway"** and **D10 delete account**: `clearedState()` timed out waiting for the onboarding dialog after the app cleared the device and reloaded.
- **Another tab signing out**: "the other tab wrote learner data back: `{"lessons":1,…}`".
- **Sign-up** (once): "after a reload: [sync_push ×4, enrollments]".
- **HLC shared by two tabs**: the second tab never saw the first tab's `learnArabic_hlc_v1` write within 5 s.

## Root cause

It isn't timing. Both seeding helpers wrote storage from an init script, which runs as each document is being created: `authPage()`'s context init script and `gotoApp()`'s page init script. In this Chromium build, a document that touches storage that early is sometimes bound to a **private storage area** that nobody else shares. This is a property of the test browser, not of the app. The app never uses sessionStorage, and its own first storage access comes later, during script execution, where this was never seen.

Evidence (scratch experiments, Playwright 1.56.1, Chromium, `file://`):

| Setup | Result |
|---|---|
| Init script increments a sessionStorage counter, page reloads | Counter back to 1 after the first reload in 6/40 fresh contexts. A key written well after load was gone too: the whole sessionStorage was empty. localStorage survived every time. |
| Tab 1's init script writes localStorage, tab 2 opens | Tab 2 had separate localStorage in 7/120 runs. A third tab agreed with tab 2 every time, so tab 1 was the odd one out. |
| Same, with no init script on tab 1 | 0/260 separate. |
| Same, init script that only records `location.href` (no storage) | 0/60 separate. |
| `authPage()`-style seeding (sessionStorage guard), the app's own data changed, then reload | Re-seeded in 11/100 runs. |
| Seed written from an already-loaded `file://` document, then go to the app (this fix) | Re-seeded 0/200. Second tab on separate storage 0/200. |

How that produced each failure:

- `authPage()` guarded its seed with `sessionStorage.qaSeeded` so that only the first load seeds. When sessionStorage came up empty after the app's own `location.reload()` (sign-out, deletion, sign-up's reload), the seed ran again. The original session and `DEFAULT_SEED` were written back, the app booted signed in and onboarded, and `clearedState()` waited for an onboarding dialog that never came.
- A second tab opened in an `authPage()` context has its own, fresh sessionStorage. So it re-seeded localStorage when it opened, overwriting what the first tab had saved, and again whenever its reload lost the flag. That gives `lessons: 1`.
- `gotoApp()` writes `learnArabic_progress_v1` from an init script. When that left tab 1 on private localStorage, the HLC check's second tab could never see its writes.

## Fix

A new helper, `seedThenGoto(page, entries)`, next to `gotoApp()`. It navigates to a script-free `file://` document, writes the seed with `page.evaluate()` after that document has loaded, then navigates to the app. Every `file://` page shares the app's storage origin, which was checked: a write from `manifest.json` is visible to `index.html`. `manifest.json` serves as that document because it always exists and loads as plain text, with no scripts. No new files.

- **`authPage()`** seeds with `seedThenGoto()` instead of the sessionStorage-guarded init script. The seed now runs exactly once. Reloads and second tabs see the device as the app left it, as on a real device. `sessionAfterLoad` behaves as before.
- **The HLC check** loads its first tab with `seedThenGoto()` and the same returning profile `gotoApp()` seeds (`{ onboarded: true, emphasis: "both" }`), instead of calling `gotoApp()`.

Not changed, deliberately:

- **`gotoApp()`** (used by most checks) still seeds from an init script on every load. Single-tab checks don't care which storage area a document gets, and some may rely on a reload re-seeding the profile. Changing it would widen this fix for no observed failure. New checks that open a second tab, or need data to survive a reload, should use `seedThenGoto()`. The helper's comment says so. *(Since changed: see "Follow-up: `gotoApp()`" below.)*
- **No assertion, timeout or retry** was relaxed or added. Longer timeouts couldn't help: the data was in the wrong storage area, not late.
- **Serving the harness over `http://127.0.0.1`** avoided the split in a quick trial, but it was rejected. Over localhost the app registers its service worker (`index.html`, "serviceWorker" block), whose fetches bypass Playwright's Supabase route mocks. Every "no request leaves the app" assertion also keys on `file:`. That is a much larger change than the bug needs.

## Behaviour change in two checks (intended)

The two-tab checks (M22.3 refresh `(g)` and "another tab signing out…") used to re-seed `DEFAULT_SEED` when their second tab opened, clobbering the first tab's saved progress. Now the second tab opens onto the first tab's real state. That is the situation those checks describe, so they model it more faithfully. Their assertions are unchanged, and both pass.

## Proof

- `node tools/qa-harness.js --grep M22`: 14 consecutive runs, 37/37 each (518 check runs, 0 failures). Eight of them ran as parallel pairs to add CPU load. `main`: 7 failures in 3 runs.
- `npm run qa`: 190/190, twice.
- `npm run content:check`: in sync. `node tools/lint-fixtures.js`: all behave. `node tools/a11y-audit.js`: clean.

## Follow-up: `gotoApp()`

**Status:** Implemented. Harness-only: `index.html` and `content/*.json` are untouched, and no existing assertion, timeout or retry was relaxed.

### Why it needed changing after all

Leaving `gotoApp()` on its init script was safe for checks that stay in one document. It wasn't safe for a check that writes storage and then reloads or navigates. If the tab was cut off, the write stayed in that one document. The next load never had it, and an assertion about what the app did with it could pass without testing anything. The clearest case was **"M22.6: … the retired flag is deleted"**. It sets `learnArabic_syncPreview`, loads the app fresh, then asserts `flag === null`. From a cut-off tab the flag never reached the browser, so `null` held whether the app deleted it or not. The init script's re-seed on every load also hid this: the fresh load always came up onboarded, so the check couldn't fail the other way either.

This was shown, not just argued. Each scratch run gave the app document a private in-memory `localStorage`, as a cut-off tab has. The old M22.6 and "mid-lesson reload" checks still passed. The new ones fail and name the cause, e.g. "the preview flag, before the fresh load: the browser's storage holds {"learnArabic_syncPreview":null}, not {"learnArabic_syncPreview":"1"}".

### What changed

- **`gotoApp()`** seeds `{ onboarded: true, emphasis: "both" }` with `seedThenGoto()`, once, before the first load, the same way `authPage()` does. `seedThenGoto()` now does nothing when `localStorage` itself throws, as in a `freshPage({ blockStorage })` context. That keeps the two storage-blocked checks working as they did with the old init script's `try`/`catch`. A failed `setItem` still fails the check.
- **Reloads and same-tab `goto`s** now load storage as the app left it, as on a real device, instead of being re-seeded. Onboarding still never intercepts, because the app saves `onboarded: true` itself at boot. Every check that reloads or navigates after `gotoApp()` was reviewed:
  - "mid-lesson reload does not crash": confirms the reload is a returning learner's, see below.
  - "M22.6: … the retired flag is deleted": see below.
  - "M24.1: the 🔍 header button …" reloads on `#search`. It writes nothing first (search persists nothing), and it clicks through Settings afterwards, so a re-shown onboarding overlay would fail it, not pass it.
  - "stale #lesson hash …" doesn't use `gotoApp()`, runs no init script and writes no storage. It is unchanged.
  - The M22.6 `#sync-preview` step before the flag is a same-document hash change, not a load.
- **New `assertStored(context, expected, label)`** reads the browser's own copy of localStorage from a new blank tab in the context. It waits up to 5 s, as the other cross-tab waits do, because tabs share localStorage asynchronously. The writing document can't do this check itself: it reads its own writes back even when they never left it.
  - **M22.6** confirms the flag is in the browser's storage before the fresh load, and gone from it afterwards. So the deletion is now proven against storage the next load really reads.
  - **"mid-lesson reload"** confirms the profile the app saved is in the browser's storage before the reload. After the reload it asserts `progress.onboarded` and no onboarding dialog. So the reload is tested from the learner's saved state, which the old re-seed always overwrote.
- **The HLC check** uses `gotoApp()` again in place of its hand-rolled `seedThenGoto()` call. That call existed only to dodge `gotoApp()`'s init script.
- **`tools/signed-out-diff.js`** seeded its profile the way the old `authPage()` did: a context init script guarded by a sessionStorage flag, then a reload before the dump. djkm1208alt/arabic#81 moved it to seeding once from the loaded blank page. On top of that, the tool now fails if the app didn't boot from the seeded profile. Without that guard, a seed that never arrived would leave ref and tree agreeing on a fresh profile, and the comparison would pass. A scratch copy with the seed removed fails with "the app did not start from the seeded profile".
- **The "M28 — first-run onboarding" check** drops its page init script (as djkm1208alt/arabic#79 did). It removed `learnArabic_progress_v1` at document start, but a new context has nothing stored, so it did nothing except touch storage early.
- **`tools/a11y-audit.js`** seeded the returning profile from a context init script on each of its 12 loads (2 themes × 6 breakpoints). Its results couldn't change, because a cut-off document still reads back the seed it wrote itself. It now seeds once from the loaded blank page anyway, so no tool in the repo touches storage from an init script. Each later load starts from the profile the app saved, which keeps `onboarded: true`. The signed-in Settings surface writes and removes `learnArabic_session_v1` within one document, as before. A new guard fails the audit if any load comes up with onboarding showing, which would block its nav clicks and sit over what it measures. A scratch copy with the seed removed fails with "the app did not start from the seeded profile (light @ 320px): onboarding is showing".

### Left as is

Two init scripts remain, and neither touches storage. freshPage({ blockStorage }) replaces the `localStorage` getter. `signed-out-diff.js` seeds `Math.random` and fixes `performance.now()`.

### Proof

- `npm run qa`: 3 runs in a row, then 12 runs four at a time for CPU load, 190/190 each (2,850 check runs, 0 failures). `main` before the change: 190/190.
- The `signed-out-diff.js` guard and the M28 change, on `main` after #81: `npm run qa` 2 runs in a row and 4 runs at once, 190/190 each. `node tools/signed-out-diff.js origin/main`: 3 runs in a row and 2 alongside the parallel QA runs, each PASS with its ref-vs-ref control.
- The a11y audit seeded once: 2 runs in a row and 4 at once, all clean, each checking 4,764 interactive-control renders, as `main`'s audit does. Text-node renders varied between 20,916 and 20,922 from run to run, and `main`'s audit drifts the same way, run alongside (20,918) and before (20,916, 20,920). `npm run qa` 190/190; `content:check` in sync. *(Since fixed: the drift came from the Vocabulary view's shuffled flashcard deck. Only 3 of 46 cards have a note, so about 45% of runs never measured it. The audit now pins the first card with a note (`pinFlashcard()` in `tools/qa-harness.js`), and every run checks the same 4,764 controls and 20,940 text nodes. The QA harness's "no horizontal overflow" checks pin the same card, so they always lay out the note too.)*
- The touched checks on their own (`--grep`): mid-lesson reload, M22.6 Account group, HLC, localStorage-throwing resilience, stale `#lesson` hash, app loads, M24.1 search open, M28 Settings: all pass.
- The cut-off simulations above: the old checks pass, the new ones fail with the cause.
- `node tools/a11y-audit.js`: clean. `npm run content:check`: in sync.
- Run with the cloud sandbox's preinstalled Playwright 1.63.0 and its Chromium. `package.json` pins 1.56.1, which wasn't installed there.
