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

- **`gotoApp()`** (used by most checks) still seeds from an init script on every load. Single-tab checks don't care which storage area a document gets, and some may rely on a reload re-seeding the profile. Changing it would widen this fix for no observed failure. New checks that open a second tab, or need data to survive a reload, should use `seedThenGoto()`. The helper's comment says so.
- **No assertion, timeout or retry** was relaxed or added. Longer timeouts couldn't help: the data was in the wrong storage area, not late.
- **Serving the harness over `http://127.0.0.1`** avoided the split in a quick trial, but it was rejected. Over localhost the app registers its service worker (`index.html`, "serviceWorker" block), whose fetches bypass Playwright's Supabase route mocks. Every "no request leaves the app" assertion also keys on `file:`. That is a much larger change than the bug needs.

## Behaviour change in two checks (intended)

The two-tab checks (M22.3 refresh `(g)` and "another tab signing out…") used to re-seed `DEFAULT_SEED` when their second tab opened, clobbering the first tab's saved progress. Now the second tab opens onto the first tab's real state. That is the situation those checks describe, so they model it more faithfully. Their assertions are unchanged, and both pass.

## Proof

- `node tools/qa-harness.js --grep M22`: 14 consecutive runs, 37/37 each (518 check runs, 0 failures). Eight of them ran as parallel pairs to add CPU load. `main`: 7 failures in 3 runs.
- `npm run qa`: 190/190, twice.
- `npm run content:check`: in sync. `node tools/lint-fixtures.js`: all behave. `node tools/a11y-audit.js`: clean.
