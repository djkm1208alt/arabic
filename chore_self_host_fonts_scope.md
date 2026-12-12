# Chore Scope: Self-host the fonts (no third-party request on a signed-out visit)

**Status:** Implemented, QA passed (2026-12-12). Branch `chore/self-host-fonts`.

## The problem

CLAUDE.md says the signed-out path makes zero runtime fetches and loads nothing from a CDN. The app breaks that on every visit. `index.html` lines 19–21 link Google Fonts:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400&family=Cairo:wght@400;600;700&family=Inter:wght@400;500;600;700;800&family=Fraunces:opsz,wght@9..144,500;9..144,600&display=swap" rel="stylesheet">
```

So each visit sends the learner's IP address to Google. `privacy.html` discloses this, and `sw.js` caches the two Google hosts. The link predates the D6 wording ([m22_student_accounts_scope.md](m22_student_accounts_scope.md)), and the M22 implementation plan (§9) names it as not M22's to fix. This chore fixes it.

It also matters for reliability. Where Google is blocked (some networks and countries, and privacy extensions), the app currently falls back to system fonts, and Arabic is then set in whatever font the device has. Same-origin fonts load wherever the app itself loads.

## The fix

**Font files: `assets/fonts/<family>/`.** These are the exact `.woff2` files Google serves for the link above, read from Google's stylesheet on 2026-12-12 with a current Chrome user agent:

| Family | Files | Notes |
| --- | --- | --- |
| Amiri | 9 (400, 400 italic, 700 × arabic, latin, latin-ext) | Static weights |
| Cairo | 3 (arabic, latin, latin-ext) | Variable `wght`; one file covers 400–700 |
| Fraunces | 2 (latin, latin-ext) | Variable `opsz` 9–144 and `wght` |
| Inter | 2 (latin, latin-ext) | Variable `wght`; one file covers 400–800 |

There are 16 files, 753 KB in the repo. A browser still downloads only the files whose `unicode-range` covers characters on the page, as it does from Google today.

**Subsets dropped:** Fraunces Vietnamese, and Inter Cyrillic, Cyrillic Extended, Greek, Greek Extended and Vietnamese. A scan of every character in `index.html` found **zero** characters in those ranges. Arabic, Latin and Latin Extended (which covers the transliteration's ā ī ū ḥ ṣ ʿ ʾ) each have hits. If content ever adds Greek, Cyrillic or Vietnamese text, add that subset back from the same source.

**Licences.** All four families are SIL Open Font License 1.1. Each folder carries its `OFL.txt` from the [google/fonts](https://github.com/google/fonts) repo. None declares a Reserved Font Name, so Google's subset files can be redistributed under their original names.

**`index.html`.** Remove the three `<link>`s. Add `@font-face` rules to the inline `<style>`, copied from Google's stylesheet with only the `url()`s changed to the relative paths. That keeps the same `unicode-range`s, weights and `font-display: swap`. The `--font-*` variables don't change.

**`sw.js`.** Drop `FONT_HOSTS`. Cache same-origin `assets/fonts/` files cache-first instead, the way the Google hosts were cached, and bump `CACHE_NAME` to `learn-arabic-v3` so the old cache, with Google's files, is deleted on activate.

**`privacy.html`.** The "Third-party services" section now says no third-party service is contacted, and the fonts ship with the app. Update the "Last updated" date.

**QA.** `tools/qa-harness.js` and `tools/a11y-audit.js` stop aborting the Google requests, and the harness drops the console-error reconciliation that existed only for them. A new harness check loads the app, visits each main view and opens a lesson. It fails if any request goes anywhere other than the app's own files (`file:`, `data:`, `blob:`).

**Docs.** `CURRICULUM_ARCHITECTURE.md` says "no runtime dependencies except Google Fonts", so fix that line. Older milestone docs that mention Google Fonts are history and stay as they are.

## Invariants

- The same faces render. Compare before and after screenshots of Home, an Arabic lesson step and the Alphabet view, in light and dark themes.
- Audio code untouched.
- `npm run content:check`, `npm run qa` and `node tools/a11y-audit.js` clean.

## Out of scope

- Re-subsetting the fonts below Google's subsets. The browser already fetches only the subsets a page needs, so a smaller cut would save little and would mean modifying the font files ourselves.
- Preloading fonts. Google's setup didn't preload either. Same-origin files over the existing connection already remove the third-party DNS and TLS round trips.
- The M22 Supabase exception. It is the planned, signed-in-only exception, and this chore doesn't touch it.

## QA pass

- **Same faces, same rendering.** Screenshots of Home, Alphabet, Vocabulary and a lesson step: light and dark, 1280×900 and 390×844, before (Google Fonts) and after (self-hosted).
  - The same six faces loaded in both runs: Amiri 400/700, Fraunces 600, Inter 400/600/700.
  - Home, Alphabet and lesson pairs differ by at most 0.07% of pixels, which matches the noise between two runs of the same code.
  - Vocabulary differs by up to 24% between *any* two runs, before or after, because its content varies from run to run, so it isn't a font difference.
- **No request leaves the app.** Before: 8 requests to Google per page (1 stylesheet, 7 font files). After: 0, on `file://` and over http.
- **Service worker** (over http, preview server). v3 takes control, `learn-arabic-v3` is the only cache left, and the fonts the page used are cached. The page fetched 6 of the 16 files, which shows the `unicode-range` split still works.
- `npm run content:check` clean. `npm run qa`: 135/135, including the new "no request leaves the app, and the self-hosted fonts load" check. `node tools/a11y-audit.js` clean in 2 themes × 6 breakpoints × 6 views. This is the first audit run measured with the real fonts; before, it blocked Google and measured with fallbacks.

