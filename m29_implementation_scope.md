# M29.1 — Implementation plan (the learner's-language machinery)

**Status:** ✅ Approved 2026-12-30 with every §10 recommendation (P1–P10). It splits M29.1 into PRs and says how each is built and checked. M29.1a, the old `fr` data, is merged via PR #154 (§4.1). M29.1b, the core and the markup, is merged via PR #155 (§5.8). M29.1c, content by language, is merged via PR #156 (§6.7). M29.1d1, the lesson engine's strings, is merged via PR #157 (§7.1). M29.1d2, the rest of the script's strings, is merged via PR #158 (§7.2): the script writes no interface English of its own. M29.1e, right to left and longer text, is merged via PR #159 (§8.1). M29.1f, the language choice, is merged via PR #161 (§9.1). **M29.1 is done** (§13, 2027-01-02).

**Parent:** [m29_learners_language_scope.md](m29_learners_language_scope.md) (approved 2026-12-22) · [ROADMAP.md](ROADMAP.md) M29. The scope says *what* and *why*; this doc says in what order and how. Where the two disagree, the scope wins, and this doc gets fixed.

Line anchors are from `main` at `be599cf`. Treat them as starting points: any earlier edit moves them.

---

## 1. What this is

M29.1 builds the machinery for a second language and ships English only (scope §1.1 item 1, §4.1). Its parts:
- the interface table;
- content looked up by language;
- right-to-left readiness;
- pseudo-languages for QA;
- the language step;
- removing the old `fr` data.

A learner sees nothing new: every view renders the same English as today (scope §5).

It touches the build tool, every content file, most of `index.html`'s script and markup, the CSS, the service worker and QA. One PR for all of it would be too big to review. `main` deploys straight to the live site, so each PR must leave the app exactly as it is for an English learner. This plan cuts it into six PRs and a close-out.

## 2. Measured before planning (`main` @ `be599cf`)

- **`index.html`** is 4.2 MB and 17,393 lines. The scope's 3.07 MB was measured at `8918e92`, before B2 units 4–6, the general-Arabic word batches and the new A1 lessons.
  - Markup: lines 1817–2203.
  - Generated content tables: 2208–4418.
  - The two audio manifests: 10293–13899.
  - Everything else is hand-written script.
- **Interface English** (a rough count by script, to be made exact in M29.1b):
  - in the markup: about 150 text nodes and 23 `aria-label`, `title`, `placeholder` and `alt` attributes;
  - in the script: about 500 distinct string literals of two or more words.
  - Single words ("Next", "Back") and templates that span lines aren't in that count, so the real total is higher, perhaps 1,000–1,500.
- **Hand-written English tables in the script** carry learner-facing text that isn't in `content/*.json`:
  - `ARTICULATION_ZONES` and `ARTICULATION` (4555, 4628; M20.9, in the page by deliberate exception);
  - `VOCAB_CATEGORIES` (4861);
  - `EMPHASIS_META` (7010);
  - `REVIEW_QUEUE_META` (15162);
  - about 25 smaller ones.
- **The old French:**
  - 2,683 `fr` keys in the content files the build reads: 181 in `lexemes.json`, 81 in `curriculum.json`, 23 in `marks.json` and `minimal-pairs.json`, and 2,398 in 81 of the 134 lesson files. (The plan first said 2,833: that count took in `content/seed/m28/`, see §4.1.)
  - Their 2,683 copies in `index.html`'s generated tables.
  - The hand-written `fr` titles in `EMPHASIS_META` (7011–7015).
  - The build carries a lesson's `fr` through compile (`tools/build-content.js:1000–1004`), and `tools/register-lint.js:218` skips it.
- **Direction:**
  - `<html lang="en">` with no `dir` (line 2);
  - 17 CSS lines use left or right;
  - 149 lines carry → or ←.
  - Inline Arabic is already isolated by `isolateArabicRuns` (16021).
- **Learner state and sync:**
  - `loadProgress()` (6917) rebuilds `progress` field by field and drops any key it doesn't list.
  - Synced single values are listed in `SYNC_FIELDS` (7490).
  - The server accepts any field name of 1–200 characters (`supabase/sync.sql:31`), so a new synced field needs no migration.
- **Onboarding:** `showOnboarding()` (7196) is the goal step. Its comment already says the language pick comes before it with M29.
- **Service worker:** `sw.js` is `learn-arabic-v3`. It caches `index.html` and, on first use, the files under `assets/fonts/`.
- **QA** loads the page from `file://` (`tools/qa-harness.js:41`). So a language file must load without `fetch()`, which `file://` refuses (§10 P2).
- **QA guards on French:** two checks already fail if French comes back (`qa-harness.js:4698`, `4715`), and one fails on an `fr` field in `b2-u6` (1179).

## 3. Sequencing

| PR | Delivers | Needs | Visible to learners? |
| --- | --- | --- | --- |
| **M29.1a** | The old `fr` data removed from content, the build, the lint and `EMPHASIS_META`; a lint rule that keeps it out (scope §4.12) | — | No |
| **M29.1b** | The core: the language registry, `content/ui.json` and `t()`, the language-file loader, the pseudo-languages, the rendered-text diff tool, and every markup string | — | No |
| **M29.1c** | Content by language: the translation memory, the content overlay, the hand-written tables, draft and live languages in `content:check`, `tools/i18n-check.js` | M29.1b | No |
| **M29.1d** | Every interface string in the script moved into `ui.json`, with the unwrapped-English check reaching zero; the CLAUDE.md rule. Probably two PRs (§7) | M29.1b, M29.1c | No |
| **M29.1e** | Right to left and longer text: logical CSS, arrows, isolation of Latin text inside Arabic; `xx-rtl` and `xx` pass at 375 px and in the a11y audit | M29.1d | No |
| **M29.1f** | The language choice: `progress.lang`, the onboarding step and the Settings choice, hidden while English is alone; the service worker keeps language files | M29.1c, M29.1e | No (hidden) |
| **Close-out** | Scope status, ROADMAP, the "as built" notes | all | No |

**Why this order:**
- **M29.1a goes first.** It is small, mechanical and settles the schemas before anything else reads them.
- **The content layer comes before the script strings.** The unwrapped-English check in M29.1d can then count every unwrapped string on screen. If content were still raw English, the check couldn't tell a missed interface string from a lesson sentence.
- **Right to left comes after the extraction.** A mirrored layout is only worth checking once every string is wrapped.

**Parallel work.** M29.1a touches `content/*.json`, `build-content.js` and the generated tables. M29.1b touches `build-content.js`, the markup and new files. They would conflict in small ways, so build them one after the other.

---

## 4. M29.1a — the old `fr` data

**Goal:** scope §4.12 and acceptance "the `fr` fields are gone, and the build and schemas no longer mention them".

- **Content:** delete every `fr` key in `content/`, by script. The script reports, per file, how many it removed and that nothing else changed (the same parse-compare check #152 used).
- **The build:**
  - drop the `fr` carry-through (`build-content.js:1000–1004`);
  - add a lint error for an `fr` key anywhere in `content/`, so the data can't come back by copy and paste. Its fixture goes in `tools/lint-fixtures.js`.
- **The lint:** drop the `fr` skip in `register-lint.js:218`.
- **`EMPHASIS_META`:** drop the three `fr` objects (7011–7015). Nothing reads them.
- **Regenerate:** `npm run content:write`. The generated tables lose their 2,683 `fr` keys, and `index.html` shrinks.
- **Leave as history:** `tools/m14-migrate.js` is a one-off migration that ran in M14 and isn't part of the build. The review documents under `content/*.md` are records of past batches.
- **QA:** the existing French guards stay. No check needs relaxing: nothing ever showed `fr`.
- **Rendering:** English is unchanged. The rendered-text tool doesn't exist yet, so `signed-out-diff` and the full QA run stand in.

### 4.1 As built (M29.1a)
- **Merged** with the plan via PR #154 (2026-12-31, main `e972607`).
- **Branch:** `claude/m29-1a-fr-removal`, cut from the plan branch, so its first two commits are the plan's.
- **Content:** 2,683 `fr` keys removed from 85 files:
  - 181 in `lexemes.json` and 81 in `curriculum.json`;
  - 22 in `minimal-pairs.json` and 1 in `marks.json`;
  - 2,398 in 81 lesson files.

  A script removed each one as text, so the rest of each file keeps its layout. It then checked that every file parses to exactly its old content without `fr`.
- **The lint:** `tools/content-lint.js` has a new hard rule, `fr`. An `fr` key at any depth fails `content:check`, in lexemes, texts, lessons, the curriculum and minimal pairs alike. Its fixture is in `tools/lint-fixtures.js`. As for every rule, the fixture is flagged, its fixed version is clean, and `_lint-allow.json` can silence it.
- **The rest:**
  - `build-content.js` no longer carries `fr` through compile;
  - `register-lint.js` no longer skips it;
  - `EMPHASIS_META`'s three French objects are gone.
- **`index.html`:** 4,215,378 bytes before, 3,788,296 after (427 KB, about 10% less).
  - Every changed line is inside the generated block, except `EMPHASIS_META`.
  - The generated tables equal the old ones with the `fr` keys removed. This was checked by evaluating both blocks and comparing them.
- **Left as history:** none of these is read by the build.
  - `content/seed/m28/`, with 150 `fr` keys: the record of what the M28 generator wrote;
  - `tools/m28-seed-generator.py` and `tools/m14-migrate.js`.
- **Checks:**
  - `content:check` is clean, and the lint fixtures pass;
  - `node tools/a11y-audit.js` is clean;
  - `signed-out-diff` is byte-identical to `origin/main`;
  - `npm run qa` is 315 / 315.
- **CLAUDE.md:** the schema note now says the `fr` fields were removed and that the lint rejects them.

## 5. M29.1b — the core and the markup

### 5.1 The language registry
- `content/i18n/languages.json` lists each language: code, name in its own language, direction, status (`draft` or `live`) and verse source (scope §4.10).
- Today it lists only `en`, as the source.
- Pseudo-languages are never listed (§5.5).

### 5.2 The interface table
- **`content/ui.json`:** a flat map of stable keys to English, such as `nav.home` or `flashcards.next`.
  - Placeholders use `{name}`.
  - Plurals are an object of `Intl.PluralRules` categories: `{ "one": "{n} card", "other": "{n} cards" }`.
  - Direction-dependent symbols get their own keys (`sym.next` is "→"), so M29.1e can flip them.
- **`build-content.js`** validates it and embeds it as `UI_STRINGS`, inside the generated block.
  - It fails on an unknown placeholder, an empty string or a duplicate key.
  - It warns on a key that no code or markup uses.
- **`t(key, params)`:**
  - returns the current language's string, falling back to English;
  - fills placeholders;
  - picks the plural form with `Intl.PluralRules`, which is built into the browser.
  - A missing key is a QA failure, not a silent blank.

### 5.3 Markup strings
- **Markup text stays English in the HTML,** with a `data-i18n="key"` attribute, and `data-i18n-attr` for `aria-label`, `title`, `placeholder` and `alt`.
  - In English, nothing runs, so the first paint is exactly today's.
  - In another language, `applyUiStrings(root)` replaces the marked text.
- **`ui.json` is the source:** `npm run content:write` writes each marked element's English from it, and `content:check` fails when they differ. The markup's English is then generated text, like the content tables. CLAUDE.md's rule applies: edit `ui.json`, not the markup (§10 P1).
- **Coverage:** M29.1b moves every markup string: the nav, home, the view headings, Settings, the modals and the footer. Script strings wait for M29.1d.

### 5.4 Language files and the loader
- **`build-content.js` writes `lang/<code>.js`** for each live language. Today there are none.
- **The file is a script** that registers itself: `window.LANG_PACKS["fr"] = { ui: {…}, content: {…} }`.
  - A `<script src>` loads from `file://` (QA), from the site, and from the service worker's cache.
  - `fetch()` of a JSON file would fail under `file://` (§10 P2).
- **The loader** inserts the script when the chosen language isn't `en`, waits for it, then applies it.
  - **If the file is missing or fails, it falls back to English.** It logs no console error, because QA fails on console errors.
- **Same origin only.** It adds nothing to the no-other-origin check, which stays as it is (scope §4.4).

### 5.5 Pseudo-languages (scope §7)
- **`build-content.js --pseudo` generates `lang/xx.js` and `lang/xx-rtl.js`** from the English. `lang/xx*.js` goes in `.gitignore`. They are never committed, never in the registry and never shown (§10 P6).
- **The transform:**
  - `xx` wraps every string in `⟦…⟧` and lengthens it by about 40%, with accented copies of its vowels;
  - placeholders are kept, and Arabic inside a string is kept exactly;
  - `xx-rtl` is the same with `dir="rtl"`.
- **Turning one on:** the loader accepts a pseudo code only when `localStorage["learnArabic_langQA"]` names it. That is the same pattern as M22's sync-preview flag. `npm run qa` runs `--pseudo` first.

### 5.6 The rendered-text diff (scope §5's guard)
- **`tools/rendered-text-diff.js`** is built like `signed-out-diff.js`. It runs one deterministic session against `index.html` at a git ref and in the working tree, and compares what the learner reads.
- **What it compares:**
  - the `innerText` of every view, the Settings panel, onboarding (fresh profile) and each modal reachable from the nav;
  - every `aria-label`, `title`, `placeholder` and `alt`;
  - every step of every available lesson, for each track (General, Quranic, both), rendered by calling the step renderer into an off-screen container. Clicking through all of them would take too long.
- The ref's version runs twice first, as a control, as `signed-out-diff` does.
- It exits 0 only when the text is byte-identical. From M29.1b on, every M29.1 PR runs it against `origin/main`.

### 5.7 Acceptance (M29.1b)
- **Rendered text:** `rendered-text-diff` is byte-identical to `origin/main`.
- **Markup in `xx`:** in `xx`, every markup string shows `⟦…⟧`.
- **Generated markup:** `content:check` fails when a marked element's English differs from `ui.json`.
- **Fallback:** with the pseudo file deleted, the page falls back to English with no console error.
- **Clean checks:** `npm run qa`, the a11y audit, lint fixtures and `signed-out-diff` are clean.

### 5.8 As built (M29.1b)
- **Merged** via PR #155 (2026-12-31, main `5769755`).
- **Branch:** `claude/m29-1b-core`, from `main` at `e972607`.
- **The markup, measured:**
  - On `main`, the markup held 173 pieces of English with no key, text and attributes, in `<head>` and `<body>`.
  - Each now has a key: 155 marked strings under 146 keys in `content/ui.json`. A button's `aria-label` and `title` share one key.
  - Two strings with inline formatting use `data-i18n-html`: the flashcard tip and the quiz prompt.
  - Twelve placeholders carry `data-i18n-skip`. Ten are text the script overwrites at boot ("Card 1 of 20", "Category", "Show Answer"); their strings move with the script's in M29.1d. Two are transliteration.
- **`content/i18n/languages.json`:** English only, as the source, naming Sahih International for its verse meanings.
- **`tools/ui-strings.js`:** pure functions, Node built-ins only.
  - It validates `ui.json`: key form, empty strings, stray braces, plural categories, duplicate keys.
  - It scans the markup and keeps it in step with `ui.json`.
  - It lists unused keys and makes the pseudo-languages.
  - It validates `languages.json`.
- **The build:**
  - `build-content.js` embeds `UI_STRINGS` and `LANGUAGES` after `CONTENT`, inside the generated block.
  - Unkeyed English in the markup, or a key `ui.json` lacks, stops every run.
  - A marked string that differs from `ui.json` is STALE under `--check`, and `--write-app` rewrites it.
  - With an unchanged table, every byte of the markup is left alone.
  - `--pseudo` (also `npm run content:pseudo`) writes `lang/xx.js` and `lang/xx-rtl.js`, which are git-ignored.
  - `--lint` lists unused keys. There are none today.
- **The runtime**, by hand in `index.html`, after the generated block:
  - `t()` returns the language's string, falling back to English. It fills `{name}` placeholders and picks plural forms with `Intl.PluralRules`. A missing key logs an error and shows the key.
  - `applyUiStrings()` writes the marked strings. A `span.ar-run` made by `isolateArabicRuns()` counts as part of the text, so "الف" in the alphabet overview is handled, and Arabic in a new string is isolated again.
  - `requestedLanguage()` is English unless `learnArabic_langQA` names a pseudo-language. It only reads.
  - `loadLanguagePack()` loads the file with a `<script>`.
  - The old INIT block is now `bootApp()`, run by `whenLanguageReady()`. In English it runs at once, as before. In another language it runs once the file has loaded. The service worker's registration stays outside it.
- **The pseudo files are written by the QA check itself,** not by a separate step in `npm run qa`, so a `--grep` run sees the current table too.
- **One change from §5.4 and §5.7:**
  - When a language file can't load, the browser itself logs the missing file ("Failed to load resource").
  - The app adds no error of its own and throws nothing, and it carries on in English.
  - The QA check asserts exactly that: one failed request, `lang/xx.js`, and no script error.
- **QA**, three new checks:
  - the markup's strings equal `UI_STRINGS`, `t()` fills placeholders and plurals and reports a missing key, and English requests no language file;
  - in `xx` and `xx-rtl`, every marked string, attribute and the title show `⟦…⟧`, and every nav view opens with no error;
  - a language file that can't load leaves the app in English.
- **Lint fixtures:** 21 for `ui-strings.js`. They cover unkeyed text and attributes, an unknown key, a block tag inside `data-i18n-html`, two text runs, stale and rewritten markup with escaping, a run beside a child, every `ui.json` rule, the pseudo transform and `languages.json`.
- **`tools/rendered-text-diff.js`:**
  - It makes 515 dumps, about 2.7 million characters: onboarding, the six views, Settings, the letter detail, three vocabulary modes, Search, placement, and 4,362 lesson steps on three tracks.
  - The result is byte-identical to `main`, in 154 s for the control and the comparison.
  - With "Next →" changed to "Next ›" in `ui.json`, it failed and named every lesson step showing it.
- **`index.html`:** 3,788,296 bytes before, 3,807,667 after (19 KB more: the table, the attributes, the loader).
- **Found while building, for later:** `privacy.html` and `manifest.json` (the app's name and description) also carry English a learner sees, outside `index.html`. M29.2's scope should cover them.
- **Checks:**
  - `content:check` is clean, and the lint fixtures pass;
  - `node tools/a11y-audit.js` is clean;
  - `signed-out-diff` and `rendered-text-diff` are byte-identical to `origin/main`;
  - `npm run qa` is 318 / 318, with the three new checks. The first full run failed one guard: the M22.3 check that counts every `fetch(` in `index.html` found one in the new loader's comment. The comment was reworded, the guard was left as it is, and the full run was repeated.

## 6. M29.1c — content by language

### 6.1 The translation memory (scope §4.3, R1)
- **The files:**
  - `content/i18n/<lang>/tm.json` holds the entries;
  - `content/i18n/<lang>/glossary.json` holds the fixed renderings (scope §4.8).
  - M29.1 creates the format, the checks and empty files for no language. French starts in M29.2.
- **Each entry:**
  - `en`: the source, normalised;
  - `ctx`: optional, for one English string that needs two renderings;
  - `tr`: the translation;
  - `batch`;
  - `flags`: each with how it was resolved.
- **Normalising:** trim, collapse inner whitespace, use one form of each quote and dash. Arabic is never normalised: it is compared exactly.
- **Which fields are English:** `build-content.js` gets one list of the content fields that hold learner-facing English, by table and path. It is the same walk that counted about 17,300 strings for scope §3.2. Transliteration, ids, tags and Arabic are not on it. Both the translation check and the overlay read this list, so they can't disagree.

### 6.2 What the language file carries
- **Keys:** the build hashes each normalised English string (with its `ctx`) to a 32-bit key. The file maps key to translation, so the English isn't shipped twice (§10 P3).
- **Collisions:** the build fails if two different strings get the same key, and that check runs on every build.

### 6.3 The overlay (§10 P4)
- **On load in a language other than English,** `applyContentLanguage(pack)` walks the field list over the embedded tables and replaces each English value that has a translation. It records each value it replaced, so it can put the English back.
- **Renderers don't change:** they keep reading `l.en`, `step.prompt` and the rest.
- **Strings composed in code** ("What does {word} mean?") are interface strings, and go to `ui.json` in M29.1d.
- **Hand-written tables:** their labels go to `ui.json`, and their explanations go through the translation memory by the same field list. The tables are `ARTICULATION`, `ARTICULATION_ZONES`, `VOCAB_CATEGORIES`, `EMPHASIS_META`, `REVIEW_QUEUE_META` and the smaller ones (§2).
- **Code that reads English to decide something** breaks when the English changes. M29.1c lists every place where code compares or searches content English, and changes each to read an id or a flag.
  - The MCQ grading already reads `correct`, not the label (ROADMAP, 2026-12-23).
  - Search (M24.1) matches English terms, and stays English in M29.1 (§10 P9).

### 6.4 Draft and live in `content:check` (scope §4.9)
- **For each live language,** the check fails on any English string in scope with no current entry, and on any entry whose English no longer exists in the app, which means the English changed and the translation is stale. Today there is no live language, so nothing fails.
- **For a draft language,** the same counts are reported, not failed. That is how M29.2's batches show their progress.

### 6.5 `tools/i18n-check.js`: the automatic checks that don't need a browser (scope §4.8 step 2)
- **matching:** the counts from §6.4;
- **placeholders:** every `{name}` in the English survives in the translation, and nothing is added;
- **Arabic:** every Arabic run inside a string is exactly the source's;
- **glossary:** each fixed term is rendered as the glossary says.

The checks that need a browser run inside QA: overflow at 375 px, direction, and the a11y audit in the language. Verse meanings are checked against the named edition. It is tested on the pseudo-languages and on fixtures in `lint-fixtures.js` (a missing placeholder, changed Arabic, a stale entry).

### 6.6 Acceptance (M29.1c)
- **Content in `xx`:** every content string on screen shows `⟦…⟧`, for every step of every available lesson on each track. The rendered-text tool's walk is reused.
- **Overlay round trip:** after the overlay is applied and then undone, the tables equal English exactly. That is checked in the page.
- **Live and draft:** a fixture language marked live with one missing entry fails `content:check`. The same language marked draft passes, and reports the missing entry.
- **Unchanged English:** `rendered-text-diff` is byte-identical, and the other checks are clean.

### 6.7 As built (M29.1c)
- **Merged** via PR #156 (2026-12-31, main `48af2a6`).
- **Branch:** `claude/m29-1c-content`, from `main` at `5769755`.
- **What there is to translate, measured:** 9,947 distinct English strings in 13,514 places, 716,000 characters, with no two sharing a key. That covers the compiled content tables only. The scope's 17,300 (§3.2) also counted the lessons and tables written by hand in the script, which this PR doesn't reach (see "Two changes", below).
- **`tools/content-i18n.js`** (Node built-ins only):
  - `FIELDS`: the 54 field paths that hold English a learner reads, by table: lexemes, texts, grammar, marks, syllables, minimal pairs, skills, levels, descriptors, the search crosswalk's notes, the curriculum's units and lessons, and every text field of a data lesson's steps, exercises and variants. A value is translated only if it holds Latin letters, so a pure-Arabic option is left alone.
  - **Every other field is named**, with why it isn't translated: ids and references, tags the code reads, answer keys, audio, transliteration, Arabic shown as it is, authors' notes, and the search terms (§10 P9). The build fails on a field holding English that neither list names, so a new field can't slip past translation.
  - `i18nNormalize()`, `i18nKey()` (32-bit FNV-1a, in base 36) and `i18nWalk()` are written into the generated block with `Function.prototype.toString()`, so the page and the build key every string with the same code.
  - The translation memory's format (`content/i18n/<code>/tm.json`), the glossary's (`glossary.json`) and a language's interface strings (`ui.json`, with `content/ui.json`'s keys), with their validation.
  - Matching, and the checks on each entry: placeholders, Arabic runs and glossary terms.
- **The build:**
  - It keys the compiled content on every run and stops on a collision or an unnamed field.
  - For a draft or live language in `languages.json`, `--check` matches its translation memory. A live language fails on a missing string, a stale entry or a missing interface string; a draft's counts are reported.
  - `--write-app` writes `lang/<code>.js` for each live language, and `--check` fails when one is out of date. There is none today.
  - `--pseudo` now fills the pseudo-languages' content with every string, wrapped. The `xx` file is about 1.4 MB, git-ignored.
- **`tools/i18n-check.js`** (also `npm run i18n:check`): the same matching plus the per-entry checks, failing on a broken entry in any language. `--pseudo` runs it on the pseudo-languages as a self-test: 9,947 of 9,947 strings pass. With no draft or live language, it says so and exits 0.
- **The runtime:**
  - **A small script in `<head>`** reads the QA flag and, for a pseudo-language, writes `<script src="lang/<code>.js">` with `document.write`. The file loads before the app's script runs. English writes and loads nothing.
  - **`applyContentLanguage()`** runs right after the generated block, before any derived table (`vocabulary`, the starter deck, `arabicAlphabet`, the hand-written lessons' copies) is built. Each is built from translated content, with no renderer changed.
  - **Each English value replaced is kept.** `contentEnglish(holder, key)` reads it, and `undoContentLanguage()` puts it all back.
  - **Search matches English** (§10 P9): its index reads `contentEnglish()`, and its results show the learner's language.
  - `whenLanguageReady()` no longer waits: the file is already loaded, so it writes the markup's strings and boots. `loadLanguagePack()` stays for switching (M29.1f).
- **Code that read content English to decide something (§6.3):**
  - Three places marked an answer right by comparing English text: `buildReadChooseMeaningQuestion`, `buildListenChooseMeaningQuestion` with its renderer, and the vocabulary quiz's "show the right one" after a wrong answer. Each now reads a flag set when the options are built. The shuffle is unchanged, so English renders the same.
  - Every other comparison of content English drops a duplicate distractor or an equal option. It runs on what the learner sees, which is right in any language, so it is left as it is.
  - Grading by `correct` and by key, matching by index, and the label-target answers never read the English.
- **Two changes from §6.3:**
  1. **The hand-written lessons and tables move with M29.1d,** not here. These are the eleven catalog lessons in the script, `HARAKAT`, `ARTICULATION`, `VOCAB_CATEGORIES`, `PRACTICE_LESSONS`, `EMPHASIS_META`, `REVIEW_QUEUE_META` and the rest. Their English is string literals in the script, which the build can't read as data, and some of it is computed at load. M29.1d's sweep of the script's strings, with its allowlist, is the tool for them. Their copies of content (a hand-written lesson's word meanings) are already translated, because the overlay runs first.
  2. **The overlay runs before the derived tables are built,** not after load, so switching language in place (§10 P8) can't just undo and re-apply it: the copies the script made at load would stay in the old language. M29.1f has to rebuild those copies or reload the page. A reload that comes back to the same view and step is the simpler of the two, and nothing is lost, because progress is saved as the learner goes. That choice is for M29.1f's PR.
- **Composed strings:** strings the build writes into a lesson ("Spell “house” (bayt)", the build exercises' hint) are in the compiled tables, so they are translated as content. Strings the page composes at runtime ("What does this word mean?", the generated lessons' titles) are M29.1d's.
- **QA,** two new checks:
  - **In `xx`,** no content string is left in English on any screen. The rendered-text tool's session is reused: onboarding, every view, Settings, the letter detail, the vocabulary modes, Search, placement, and every step of every available lesson on three tracks. A line equal to a content string fails. The script's own strings that happen to equal one ("Finish", "School & Learning") are listed in the check, by source, for M29.1d to remove, and the check fails on an entry no screen shows any more.
  - **The overlay put back gives the English tables exactly,** byte for byte, and put on again gives the same translation; it replaces as many values as the build counts. Search for "house" finds the same results in `xx` as in English, shown in `xx`. The quiz and listen-choose-meaning find the right option by its flag.
- **Lint fixtures:** 18 for `content-i18n.js`. They cover normalising (with Arabic untouched), a pinned key, the walk, an unnamed field, a real 32-bit collision ("word 17035" and "word 172000"), `#ctx`, a dropped or added placeholder, changed or added Arabic, a glossary term, the memory's validation, live and draft matching, and the language file's content.
- **Live and draft, end to end,** on a scratch copy (not committed): a fixture language with every string but one translated. Marked live, `content:check` failed and named the missing string; marked draft, it passed and reported "9946 of 9947".
- **`index.html`:** 3,807,672 bytes on `main`, 3,814,922 after (7 KB more: the field list, the three functions, the loader and the overlay).
- **Load time in `xx`:** the overlay replaces 13,514 values in about 80 ms in headless Chromium. The page's load event comes at about 530 ms in `xx`, with the 1.4 MB pseudo file, against about 440 ms in English, which is unchanged.
- **Checks:**
  - `content:check` is clean, and the lint fixtures pass;
  - `node tools/a11y-audit.js` is clean;
  - `signed-out-diff` is byte-identical to `origin/main`;
  - `rendered-text-diff` is byte-identical to `origin/main` (515 dumps, 4,362 lesson steps, 158 s);
  - `npm run qa` is 320 / 320, with the two new checks.

## 7. M29.1d — interface strings in the script

- **Every interface string in the hand-written script moves into `ui.json`** and is called through `t()`. That covers headings, buttons, feedback, toasts, empty states, the account and sync panel, Search's interface, Insights, placement and the "What's built" list.
- **The unwrapped-English check** (a QA check) renders every view, modal and lesson step in `xx`. It fails on any visible text node, or interface attribute, with two or more Latin letters that isn't inside `⟦…⟧`.
  - Skipped are transliteration (marked `data-i18n-skip` by its renderer, scope §8) and the names the glossary keeps.
  - It starts with an allowlist of what's left, in `tools/i18n-unwrapped-allow.json`. That list only shrinks, like the register ratchet (§10 P7).
- **From M29.1c:** the hand-written lessons and tables (§6.7) come with the script's strings: their labels to `ui.json`, and the catalog lessons' text with them. The M29.1c QA check's list of script strings that equal a content string empties here.
- **Probably two PRs, by area,** each taking its share off the allowlist:
  - **d1:** the lesson engine, exercises, quizzes, flashcards, review and placement;
  - **d2:** the rest.
- **The last PR empties the allowlist.** It also adds the CLAUDE.md rule: no interface English is written inline in code or markup, and every interface string is a `ui.json` key (scope §4.2).
- **Acceptance:**
  - the allowlist is empty;
  - every view shows no unwrapped English in `xx`;
  - `rendered-text-diff` is byte-identical;
  - the other checks are clean.

### 7.1 As built (M29.1d1)
- **Branch:** `claude/m29-1d1-engine`, from `main` at `48af2a6`. Merged via PR #157 (`49a3492`, 2026-12-31).
- **What moved:** 554 interface strings into `content/ui.json`, from 146 to 700. Each is called through `t()`, with `{placeholders}` for what the code fills in, and a plural object where the English already chose between forms ("1 word", "2 words"). They cover:
  - the lesson engine: every step renderer, the step frame, answer feedback, tracing and stroke order, the generated lessons' steps, the exercise renderers and generators, the grammatical roles and cases, and the audio and recording controls (their labels only: `buildAudioControl()` and `playArabicAudio()` behave exactly as before);
  - the eleven hand-written catalog lessons (§6.7), 296 keys named `cat.<lesson>.<field>.<n>`. One lesson's identical English in one field shares a key, and "Quick check", "Short check" and "Finish" use the engine's;
  - placement's questions and screens, the review runner and its queues, the flashcards, the vocabulary quiz, the topics the vocabulary chips name, the learning emphasis (the lesson bar, and the same table onboarding and Settings show), the nudge card and `PRACTICE_LESSONS`.
- **The check, `tools/i18n-unwrapped.js`:**
  - **What it does:** it renders rendered-text-diff's session in `xx` and lists, by screen, every run of two or more Latin letters outside `⟦…⟧`, in text or in an interface attribute.
  - **Skipped:** Arabic, text marked `[data-i18n-skip]`, and a run that is, apart from its brackets and punctuation, one of the content's own transliterations (a word's, a sentence's, a letter's name).
  - **The list:** `tools/i18n-unwrapped-allow.json` lists what is left. A run not on it fails, and so does an entry no screen shows any more. `--write` only takes entries off, and refuses while anything new is left.
  - **In QA:** one `xx` session serves this check and M29.1c's content check, so QA renders the walk once.
- **The list:** 2,169 runs when first written, 1,927 of them in lessons. Now 128, all on d2's screens: onboarding, the views, Settings, the letter detail, the Word Bank, Search. Lessons, placement, the flashcards and the quiz have none.
- **Transliteration** is marked `[data-i18n-skip]` where d1's renderers write it: the example-set cards, a name that is itself transliteration, tracing titles, letter examples, reading cards, the audio exercise, the answer transcript, the letter picker and the generated "Good to know" notes. Elsewhere the content-transliteration rule covers it.
- **A part of speech** (`lexemes[].pos`, and the `sound` tag on a data lesson's word card) is a tag the code reads. It shows through `POS_LABEL`, one key per tag.
- **Kept as they are:**
  - **Placement's reasons** ("you set this yourself") are saved in the progress profile and synced, so they stay English, as data. No screen shows them (§7.2).
  - **The Learn view's placement suggestion** is d2's. It builds a sentence from lower-cased skill names and "is" or "are", so it has to be rewritten as whole sentences (done in §7.2).
- **Tables built at load** (the catalog lessons, the emphasis, the topics, the roles, the stroke phases, the part-of-speech labels) call `t()` when the page starts, as the content overlay does (§6.7, change 2). Switching language in place would have to rebuild them, which is one more reason for M29.1f's reload.
- **Local variables named `t`** (a text object, in `exGenCloze`, `exGenOrder`, `exGenLabel`, `buildPlacementItems`, `reviewItemFor` and two `TANWIN` maps) are renamed, so `t()` can be called there.
- **What the walk can't see:** the session renders each step as it first appears, so answer feedback, placement's later screens, a review run, the recorder's states and the nudge aren't on the list. Their strings were found by listing every English literal in d1's functions, and none is left.
- **M29.1c's list** of script strings that equal a content string is down from 29 to 2, both d2's: Settings' "Done" and the Learn view's "The Arabic Alphabet".
- **Lint fixtures:** 6 for the check: runs, nesting, Arabic and numbers, the transliteration rule, screens, and the list only shrinking.
- **`index.html`:** 3,814,922 bytes on `main`, 3,849,740 after.
- **Checks:**
  - `content:check` is clean, and the lint fixtures pass;
  - `i18n-check --pseudo`: 700 of 700 interface strings in `xx` and `xx-rtl`;
  - `node tools/a11y-audit.js` is clean;
  - `signed-out-diff` is byte-identical to `origin/main`;
  - `rendered-text-diff` is byte-identical to `origin/main` (515 dumps, 4,362 lesson steps);
  - `npm run qa` is 321 / 321, with the new check.

### 7.2 As built (M29.1d2)
- **Branch:** `claude/m29-1d2-rest`, from `claude/m29-1d1-engine` at `2c80f64` (PR #157), so its PR followed #157. Merged via PR #158 (`1d18c86`, 2026-12-31), after #157, with its base moved to `main`.
- **What moved:** 333 more interface strings into `content/ui.json`, from 700 to 1,033. With them the script writes no interface English of its own, and the allowlist is empty. They cover:
  - Settings and onboarding;
  - the account and sync panel: the Account group, the sign-in and create-account dialog, every sign-in error, the sync status, what hasn't synced, the sign-out warning and the deletion dialog;
  - Home, Learn (the level cards, units and lessons), the Word Bank, the letter detail and Progress, with its Insights and the skills panel;
  - Search: its intro, groups, results, reasons and status line;
  - the articulation diagrams (`ARTICULATION`, `ARTICULATION_ZONES`), 109 keys named `artic.<letter>.<field>`.
- **Sentences, not pieces:**
  - **The Learn view's placement line** had built "Your reading and grammar are around B1" from lower-cased skill names and "is" or "are". It is now one sentence for each set of core strands (`learn.suggest.level.<strands>`, seven), followed by one of three next-step sentences.
  - **The skills panel's "So far" line** has six, one for each set of one or two strands.
  - **Composed sentences:** sentences the code had joined ("…couldn't be synced." + " If you sign out now…") are one string each.
  - **Server text:** the server's own password-rule sentence stays as the server writes it, inside a translated sentence.
  - **English is unchanged:** a QA check rebuilds the old English for every set of strands and compares.
- **Values that need a label:**
  - **A lexeme's topic** is a tag ("home", "verbs") that Search showed raw. It now shows through `topic.<tag>`, and `content:check` fails on a topic without one. The card tag's fallback, which capitalised the raw tag, capitalises the label instead.
  - **The study date** is stored as `toDateString()` text ("Fri Dec 11 2026"). It is shown through `date.short`, with a key for each weekday and month. Stored progress is unchanged.
  - **The sync time** ("Synced at 14:05") still uses the device's own time format.
- **Kept as they are, and why:**
  - **Placement's reasons** are progress data. No screen shows them, so they stay English, unchanged in the profile and in sync (§7.1 said d2 would translate them on Progress; Progress doesn't show them).
  - **Search's example chips** ("past tense", "house") are English queries. Search matches English (§6.7), so they are marked `[data-i18n-skip]`, beside the intro that says so.
  - **Not interface text:** the date parser's month names, Search's stopwords, fonts and key names are data, not interface text.
- **`tAppend(el, key, nodes)`:**
  - **What it does:** it writes a string whose placeholder is a DOM node, so "Signed in as {email}." keeps the address as text, never parsed as HTML.
  - **Checked:** a QA check passes it a name with tags in it.
- **The walk** gains five dumps: placement's skill picker and first question, the sign-in and create-account dialogs, the sign-out warning and the deletion dialog. None sends a request. Both sides of the English diff run them, so it now has 520 dumps.
- **The checks after d2:**
  - **The allowlist:** `tools/i18n-unwrapped-allow.json` is empty. The M29.1d QA check now fails on any English outside `⟦…⟧` on a screen, and on any entry put back on the list.
  - **M29.1c's list** of script strings equal to content is gone. Any content English on a screen in `xx` now fails.
  - **The unused-key lint** counts a key the script names as a string, or builds from a prefix (`t("date.month." + m)`), as used. A lint fixture covers it.
- **The rule:** CLAUDE.md now says that no interface English is written inline in code or markup, and every interface string is a `ui.json` key (scope §4.2).
- **QA:**
  - **Found while building:** M29.1c's overlay check found Search's results by splitting the page on the English "results for". That text is now translated, so the check reads the results list instead.
  - **A new check** covers the strings built at runtime: every strand set, every day of a year, every topic, Search's group buttons, what hasn't synced, and `tAppend()`.
- **`index.html`:** 3,849,740 bytes after d1, 3,867,828 after d2.
- **Acceptance (§7):** the allowlist is empty, every screen the walk renders shows no unwrapped English in `xx`, and `rendered-text-diff` is byte-identical.
- **Checks:**
  - `content:check` is clean, and the lint fixtures pass;
  - `i18n-check --pseudo`: 1,033 of 1,033 interface strings in `xx` and `xx-rtl`;
  - `node tools/a11y-audit.js` is clean;
  - `signed-out-diff` is byte-identical to `origin/main`;
  - `rendered-text-diff` is byte-identical to `origin/main` (520 dumps, 4,362 lesson steps);
  - `npm run qa` is 322 / 322, with the new check.

## 8. M29.1e — right to left and longer text

- **Direction:** the language's `dir` is set on `<html>`, with `lang` set to its code. Arabic being taught keeps its own `dir="rtl"` and isn't affected.
- **CSS:** the 17 left/right lines become logical properties (`margin-inline-start`, `inset-inline-end`, `text-align: start`). Progress bars and sliders fill from the start side.
- **Arrows:** the 149 lines with → or ← use `sym.next`, `sym.back` and the like, or a CSS-mirrored icon.
- **Latin inside Arabic:** in a right-to-left language, Latin runs are isolated. That is the mirror of `isolateArabicRuns`, reusing its walker.
- **Longer text:** `xx` is about 40% longer. Every view is checked at 375 px in `xx` and `xx-rtl` for horizontal overflow and overlap, and the layouts that break are fixed (wrapping, not smaller text).
- **The a11y audit** gains `--lang <code>` and passes in `xx-rtl` (scope §6).
- **Acceptance:**
  - every view in `xx-rtl` is mirrored, with no overlap at 375 px;
  - the a11y audit passes in `xx` and `xx-rtl`;
  - English rendering and the English a11y audit are unchanged.
  - The CSS changes move nothing in English, which is left to right, so the rendered-text diff and the existing layout checks stay as they are.

### 8.1 As built (M29.1e)
- **Branch:** `claude/m29-1e-rtl`, from `main` at `1d18c86`; merged via PR #159 (`b63d776`, 2027-01-01).
- **Direction:**
  - **`<html>`:** a second script in `<head>` runs as soon as the language file has loaded. It puts the language's code in `lang` and its `dir` in `dir`, before the body is parsed, so a right-to-left language never paints left to right first. English changes nothing: `<html lang="en">`, no `dir`.
  - **The script:** it keeps the direction in `uiDir`.
  - **Arabic being taught** keeps its own `dir="rtl"`.
  - **The role-pattern legend** followed English (`lang="en" dir="ltr"`). It now takes the learner's language.
- **CSS:** of the 17 lines that named a side, 10 now use start and end (`margin-inline-start`, `inset-inline-end`, `text-align: start`). Flex rows turn round by themselves, and the progress fills grow from the start side. Seven lines stay physical:
  - **Three Arabic blocks** are right-aligned in every language: the listening transcript, the order tiles and the reading lines.
  - **Four Arabic and transliteration lines** sit at the page's start side while keeping their own direction: the brand and its tagline, the reading lines' transliteration, and Search's Arabic. A short `html[dir="rtl"]` block at the end of the stylesheet aligns them right.
  - **Also in that block:** the labels inside the right-to-left forms table read right to left, the fills' gradient turns round, and the card slides in from the other side.
- **Arrows** (a change from §8's `sym.*` keys):
  - **The rule:** arrows stay in the strings as the English writes them. In a right-to-left interface, `t()` and the content overlay turn them round (`mirrorArrows()`): "Next →" becomes "Next ←", and "letters → syllables" points the way the line reads.
  - **What stays:** a "←" between two Arabic words is Arabic's own order (M14.2's runs), so it stays. A value filled into a placeholder is never turned twice.
  - **Why the change:** no string changes, English stays byte-identical, and neither the translator nor the reviewer has an arrow to get right.
  - **The one arrow the script wrote** itself, on Search's lesson links, is now `search.lessonLink` (1,034 strings).
  - **The keyboard:** "next card" is the arrow the line reads toward, ← in a right-to-left interface.
  - **The translation check:** `i18n-check` checks that a translation keeps the English's arrows, as many of each. A turned or dropped arrow fails, and lint fixtures cover both.
- **Latin inside a right-to-left interface:**
  - **The mirror of M14.2:** each Latin run (a transliteration, a level code, an English word) is wrapped in `<span class="latin-run" dir="ltr">`.
  - **Where:** `isolateArabicRuns()` does it, wherever it is called, when the interface is right to left. It shares its walker with the Arabic isolation (`wrapTextRuns()`).
  - **Grouping:** the pieces of each text node go inside one `span.run-group`. In a flex container each piece would otherwise be an item of its own, in a row that can't wrap; that was found on the unit headings and the Vocabulary mode buttons.
  - **Protected from styling:** a guard keeps the run spans inline, whatever a `.x span` rule says.
  - **M14.2's skip list** had `[dir="rtl"]`, which `<html dir="rtl">` itself matched, so Arabic isolation would have stopped. It is now `[dir="rtl"]:not(html)`.
- **Longer text and the mirror image, at 375 px:**
  - **`tools/i18n-layout.js`** renders the rendered-text session at 375 px in `xx` and `xx-rtl`, through a new `layout` dump. At each of its screens and lesson steps it lists the page wider than the window, text that runs out of its block, and controls that overlap or leave the window.
  - **The mirror image:** `xx-rtl` has `xx`'s strings, so every box whose parent follows the page's direction must sit where `xx`'s sits, mirrored across the window. Arabic, transliteration and the text inside a line keep their own direction, so they aren't compared.
  - **Skipped:** a box outside the window, far along a horizontal scroller, isn't compared; the sub-pixel widths of the boxes before it add up.
  - **The result:** every one of the 8,776 screens and steps (4,388 in each language) fits, and 166,454 boxes sit at their mirror positions.
  - **A negative run** (a physical `margin-left` put on `.view-sub`) failed on the seven screens that show it.
- **Found and fixed:**
  - **The lesson's track picker** was a label and a `<select>` in a row that couldn't wrap. In `xx` it made every lesson step 23 px wider than the window, and it now wraps.
  - **The roadmap list's** `.roadmap-grid span { display: flex }` also caught the run spans, and pushed the page 374 px wide in `xx-rtl`. It is now `.roadmap-grid > span`.
  - **The run splitting** in flex containers is the grouping above.
- **The a11y audit** takes `--lang <code>` (`xx` or `xx-rtl`). It writes the pseudo-language files first, and fails if the app didn't start in that language.
- **QA:**
  - **A direction check:** `<html>`, arrows (inside Arabic, in a filled-in value, in a sequence), Latin isolation, the next-card key and the forms table's labels, in English, `xx` and `xx-rtl`. English is untouched.
  - **A layout check:** `tools/i18n-layout.js` over the whole session.
- **Acceptance (§8):** every screen in `xx-rtl` is mirrored, with nothing overlapping or out of its box at 375 px; the a11y audit passes in `xx` and `xx-rtl`; English rendering and the English a11y audit are unchanged.
- **Found by QA:** M29.1b's pseudo-language check read a marked element's own text, which in `xx-rtl` is now inside run spans. It counts them as text, as `applyUiStrings()` does.
- **`index.html`:** 3,867,828 bytes after d2, 3,873,699 after e.
- **Checks:**
  - `content:check` is clean, and the lint fixtures pass;
  - `i18n-check --pseudo`: 1,034 of 1,034 interface strings in `xx` and `xx-rtl`;
  - `node tools/i18n-layout.js`: clean, as above;
  - `node tools/a11y-audit.js` is clean in English, and with `--lang xx` and `--lang xx-rtl`;
  - `signed-out-diff` is byte-identical to `origin/main`;
  - `rendered-text-diff` is byte-identical to `origin/main` (520 dumps, 4,362 lesson steps);
  - `npm run qa`: 322 of 324 in the full run. The two that failed (M29.1b's reader above, and far-off scroller boxes in the new layout check) pass after fixes to the test tools alone, rerun with `--grep M29.1` (9 / 9). `index.html` didn't change between the runs.

## 9. M29.1f — the language choice

- **`progress.lang`:**
  - It is absent by default, and absent means English. It is written only when the learner picks, so a signed-out profile stores nothing new, and `signed-out-diff` stays byte-identical.
  - `loadProgress()` passes it through.
  - It is added to `SYNC_FIELDS`. The server needs no migration (§2). Its first-merge rule is in §10 P10.
- **Onboarding:**
  - The language step comes first, before the goal and emphasis steps, so everything after it is in the chosen language (scope §4.5).
  - Settings gets the same choice.
  - Both list only live languages, and both are hidden while English is the only one (R4).
  - QA shows them by putting a pseudo-language in the list while the QA flag is set. That checks the step, the switch and the hidden state.
- **Switching:**
  - The page sets `<html lang>` and `dir`, loads the file, applies the interface strings and the overlay (after undoing the old one), and re-renders the current view (§10 P8).
  - Progress isn't touched.
- **Service worker:** v4. It caches `lang/*.js` on first use, as it does the fonts, so a chosen language works offline. QA runs from `file://`, where service workers don't run, so this one is checked by hand over a local server and recorded in the PR.
- **New text:** the language step's heading and the Settings label are the only new learner text in M29.1. They go through the AI check in this PR, and they stay hidden.
- **Acceptance:**
  - The step and the choice work with a pseudo-language listed, and are hidden without one.
  - Switching keeps progress and re-renders in place.
  - A signed-in learner's choice syncs.
  - `signed-out-diff` and `rendered-text-diff` are byte-identical.
  - The other checks are clean.

### 9.1 As built (M29.1f)
- **Branch:** `claude/m29-1f-choice`, from `main` at `01805da`; merged via PR #161 (`0f551a3`, 2027-01-02), after its CI run passed 327 / 327.
- **`progress.lang`:**
  - **Stored:** `loadProgress()` passes a stored code through and otherwise leaves the key off, so a profile that never picks is saved exactly as before. A code that isn't live on this device is kept, since another device may have it; the page loads English.
  - **Synced:** `lang` is in `SYNC_FIELDS`, and in `SYNC_ACCOUNT_WINS` for the first merge (§10 P10). Nothing is sent until the learner picks. The server needed no change (§2).
  - **A value a sync brings in** is used from the page's next load. The page isn't reloaded under the learner.
- **The loader in `<head>`:**
  - **What it loads:** it reads `progress.lang` from the stored profile (`STORAGE_KEY`). It loads `lang/<code>.js` only for a live language, or for a pseudo-language while the QA flag is set. A code goes into the tag only if it is on one of those lists.
  - **The live list,** `LANG_LIVE`, is written by `content:write` from `languages.json`. `content:check` fails when it is stale; a negative run showed both.
  - **The QA flag** now also takes `"en"`: English, with the pseudo-languages listed. `"xx"` and `"xx-rtl"` still start in that language until the learner picks, so every tool that sets the flag works unchanged.
- **The choice:**
  - **What is listed:** English and the live languages, plus the pseudo-languages while the QA flag is set (`selectableLanguages()`). With only one, neither the onboarding step nor the Settings group is drawn (scope R4).
  - **Onboarding:** the language step comes first, and is skipped once `progress.lang` is set.
  - **Settings:** the same list, first, above the emphasis.
  - **Each language** is shown by its own name, with its `lang`, its `dir` and `data-i18n-skip`. The buttons reuse the emphasis cards' style.
- **Switching reloads the page (a change from §10 P8's re-render in place):**
  - **Why:** the content overlay runs before the derived tables are built (§6.7, change 2), and the tables built at load call `t()` (§7.1). A re-render in place would have to rebuild every one of them. A reload rebuilds them all, the way every page load builds them.
  - **What P8 guarded against,** dropping a lesson in progress, still holds. The view comes back from the URL. A lesson comes back at the same step, and Settings opens again, from a `sessionStorage` entry read once after the reload.
  - **Not kept:** a placement test or a review session in progress comes back to the home view, as after any reload. A review's answers are already logged; a placement test starts again.
  - **Picking the language already on screen** saves it, with no reload.
- **Service worker v4:**
  - **Language files** (`lang/*.js`) are cached network-first, like `index.html`: a language file is rebuilt with the content, so it must match the `index.html` it was built with. Fonts stay cache-first.
  - **Checked by hand** over a local server, in headless Chromium with a blank profile. Online, `lang/xx-rtl.js` is in the v4 cache. Offline, a reload comes up in `xx-rtl`, right to left. Nothing was requested from another origin.
- **The walk:** in a pseudo-language, the fresh-profile onboarding dump now has the language step and, after picking the language on screen, the goal step. English has no language step, so its dumps are unchanged.
- **New text (the AI check):** two strings, both hidden while English is alone.
  - `onboarding.language`, "Choose the app’s language": the step's heading and the dialog's name.
  - `settings.language`, "App Language": title case, like "Learning Emphasis".
  - **Flagged and resolved:**
    1. "Choose your language" would read as the language to learn, in an app that teaches one. "The app’s language" says it is the interface.
    2. The Settings label follows the other labels' title case.
    3. A language's name is never translated: it is data (`languages.json`'s `name`, in its own language).
- **QA,** three new checks:
  - **Hidden while English is alone:** onboarding starts at the goal step, Settings has no language, and nothing new is saved. `<head>`'s list matches the build's and it reads `STORAGE_KEY`. A stored language that isn't listed (`xx` without the flag, `fr`), or isn't a code, loads English, with no request.
  - **With the pseudo-languages listed:** onboarding's first step lists them by name. Picking `xx` reloads into it at the goal step. From a lesson's third step, Settings switches to `xx-rtl` and comes back to the lesson at that step, with Settings open and the saved progress unchanged but for `lang`. Back to English from the Vocabulary view, and picking the language on screen doesn't reload.
  - **Sync (P10):** nothing is sent before the learner picks. The account's language wins at the first merge and its row is untouched. A new choice is stamped and pushed.
- **`index.html`:** 3,873,699 bytes after e, 3,881,746 after f.
- **Checks:**
  - `content:check` is clean, and the lint fixtures pass;
  - `i18n-check --pseudo`: 1,036 of 1,036 interface strings in `xx` and `xx-rtl`;
  - `node tools/a11y-audit.js` is clean in English, and with `--lang xx` and `--lang xx-rtl`;
  - `signed-out-diff` is byte-identical to `origin/main`;
  - `rendered-text-diff` is byte-identical to `origin/main` (520 dumps, 4,362 lesson steps);
  - `npm run qa` is 327 / 327, with the three new checks and the layout walk over the new onboarding step.

---

## 10. Choices, with recommendations

All ten recommendations were approved by the user on 2026-12-30.

| # | Choice | Recommendation | Alternative |
|---|---|---|---|
| P1 | Markup strings | English stays in the HTML with a `data-i18n` key and is written from `ui.json` by `content:write`; in English nothing runs at load (§5.3) | build the markup from script at load: no generated text in the HTML, but the first paint waits for the script and every view changes how it is built |
| P2 | How a language file loads | A `<script src="lang/<code>.js">` that registers itself; it works under `file://`, which QA uses, and offline (§5.4) | a JSON file read with `fetch()`: cleaner, but it fails under `file://`, so QA would need a local server |
| P3 | Keys in the language file | A 32-bit hash of the normalised English and its context; the build fails on a collision (§6.2) | the English text as the key: simpler to read, but the file carries every string twice (about 1 MB more per language) |
| P4 | How content is translated on screen | An overlay applied once at load, with English kept to restore; renderers don't change (§6.3) | a lookup at every render site: hundreds of edits to renderers, and each new renderer must remember it |
| P5 | Order of the PRs | a → b → c → d → e → f, content before the script strings (§3) | the script strings before content: the unwrapped-English check then can't tell a missed interface string from a lesson sentence |
| P6 | The pseudo-languages | Generated by `--pseudo` into a git-ignored `lang/`, turned on only by a QA flag, never in the registry (§5.5) | committed files: every content PR would also change them |
| P7 | Moving the script strings | Two PRs by area, against an allowlist that only shrinks and reaches zero (§7) | one large PR |
| P8 | Switching language | Re-render in place, as scope §4.5 says, by undoing and re-applying the overlay | save and reload the page: simpler, but it drops any lesson in progress |
| P9 | Search in another language | Stays English in M29.1. Each language's batch carries its search terms, noted for M29.2's scope | translate the search terms with the content in M29.1c |
| P10 | `progress.lang` at the first merge after sign-in | The account's value wins, as for emphasis, the daily goal and placement (M22 D5) | the device's value wins |

## 11. Cross-cutting rules (every PR)

- **No change for an English learner:** `rendered-text-diff` (from M29.1b) and `signed-out-diff` are byte-identical against `origin/main`.
- **Clean checks:** `npm run content:check`, `npm run qa`, `node tools/a11y-audit.js` and `node tools/lint-fixtures.js` are clean. A new failure is fixed, never relaxed.
- **Protected code:** `buildAudioControl()`, `playArabicAudio()` and `speakText()` aren't touched. Audio stays Arabic in every language.
- **No other origin:** nothing is requested from another origin on the signed-out path. Language files are same-origin static files (CLAUDE.md, scope §4.11).
- **Generated text:** the generated tables and the markup's marked English are written by `npm run content:write`, never by hand.
- **The AI-check pipeline:** each PR lists its flags and how each was resolved. M29.1 moves English; it doesn't rewrite it. The only new learner text is in M29.1f (§9).
- **The record:** each PR adds an "as built" note to this doc, as M22's plan did.

## 12. Risks

- **Size of M29.1d:** the script strings are the largest part and touch nearly every view. The allowlist lets it land in pieces, and the rendered-text diff catches any English that changes on the way.
- **The overlay and code that reads English:** a renderer that compares content English would break only in another language. §6.3's audit lists them, and the `xx` walks over every step catch what it misses.
- **`index.html` size:** `ui.json`'s keys and the loader add a little; removing `fr` (M29.1a) takes off more. Each PR records the size.
- **The rendered-text walk's run time:** every step of every lesson on three tracks is a large walk. Rendering into an off-screen container keeps it to minutes; the PR records the time.

---

## 13. Close-out (M29.1 done, 2027-01-02)

**Merged:**

| Part | PR | Merge commit | Merged |
|---|---|---|---|
| The plan, and M29.1a: the old `fr` data removed | #154 | `e972607` | 2026-12-31 |
| M29.1b: the core and the markup | #155 | `5769755` | 2026-12-31 |
| M29.1c: content by language | #156 | `48af2a6` | 2026-12-31 |
| M29.1d1: the lesson engine's strings | #157 | `49a3492` | 2026-12-31 |
| M29.1d2: the rest of the script's strings | #158 | `1d18c86` | 2026-12-31 |
| M29.1e: right to left and longer text | #159 | `b63d776` | 2027-01-01 |
| M29.1f: the language choice | #161 | `0f551a3` | 2027-01-02 |

PR #160, between them, isn't part of M29.1: it added CI (`.github/workflows/ci.yml`), which runs `content:check` and the full QA battery on every push and pull request. #161 was the first M29.1 PR it checked.

**The scope's acceptance for M29.1** (`m29_learners_language_scope.md` §6), each met:
1. **Every interface string comes from `content/ui.json`, and `xx` renders every view with no unwrapped English** (§7.2). The allowlist is empty, and QA fails on any English outside `⟦…⟧`.
2. **The content layer looks up any string by language and falls back to English,** tested with the pseudo-languages (§6.7).
3. **`xx-rtl` renders every view mirrored, with no overlap at 375 px, and the a11y audit passes in it** (§8.1): `tools/i18n-layout.js` and `a11y-audit.js --lang xx-rtl`.
4. **The language step and the Settings choice work, and are hidden while English is the only live language** (§9.1).
5. **`content:check` knows draft and live languages,** and fails on a live language's missing or stale string. It was run end to end on a fixture language (§6.7).
6. **The `fr` fields are gone,** and the build and schemas no longer mention them (§4.1). `tools/content-lint.js` rejects them.
7. **`npm run qa`, the a11y audit and `content:check` are clean, and English rendering is unchanged.** Every PR's `signed-out-diff` was byte-identical to `main`, and so was `rendered-text-diff` from M29.1b on, which built it.

**Changes from the plan,** each recorded where it was made:
- **§6.7:** the hand-written lessons and tables moved to M29.1d, and the overlay runs before the derived tables are built.
- **§8.1:** arrows are turned round by the app, not held in `sym.*` keys.
- **§9.1:** switching language reloads the page instead of re-rendering in place (§10 P8).

**The numbers at the end:**
- **Strings:** 1,036 interface strings (155 in the markup), and 9,947 content strings to translate, in 13,514 places.
- **`index.html`:** 4,215,709 bytes at the plan's start (`be599cf`), 3,881,746 at the end. Removing `fr` took off more than the machinery added.
- **QA:** 327 checks.

**Left for later** (noted, not scoped):
- **Search in another language** stays English (§10 P9). Each language's batch carries its own search terms; M29.2's plan covers French's.
- **A placement test in progress** starts over when the learner switches language. The cheapest fix is to hide Settings' language group while a placement test or review session runs (§9.1).
- **A language that arrives by sync** is used from the page's next load (§9.1).
- **The a11y audit** starts from an onboarded profile, so onboarding (its language step and goal step) isn't in it. The layout walk checks both at 375 px in `xx` and `xx-rtl`.
- **The service worker** is checked by hand, since QA runs from `file://` (§9.1).

**Next: M29.2, French** (scope §4.1):
- **What:** French for the interface and for 100% of the built content, built in batches by level, each checked and merged as a draft, then released together (R8).
- **Verses:** meanings quoted from Hamidullah (R5).
- **Checking:** the user spot-checks French (R9).
- **First step:** M29.2 starts with its own plan.
