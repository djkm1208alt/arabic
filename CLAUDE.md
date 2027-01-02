# CLAUDE.md

Context for Claude Code when working in this repo.

## What this project is

A single-page Arabic-learning web app for `index.html` — alphabet, harakāt,
syllables, vocabulary, grammar, flashcards, quizzes, progress tracking, audio
pronunciation, dark mode. Deployed via GitHub Pages, auto-built from `main`.

## Architecture — read before making changes

- **The shipped app is `index.html` itself** (single file, ~5,000+ lines,
  zero runtime dependencies and zero runtime fetches on the signed-out
  path — nothing loads from a CDN or external API at runtime; the one
  exception is signed-in cross-device sync, see "Things that must never
  regress"). A handful of same-origin static files
  sit alongside it (`icons/`, `manifest.json`, `assets/`) — that's fine,
  "no build step / no third-party dependency" is the actual rule, not
  "must literally be one file."
- **Curriculum data lives in `content/*.json`** (letters, lexemes, grammar,
  curriculum spine, levels, skills, syllables, texts, roots, marks,
  wordlists). `tools/build-content.js` validates/lints/writes this data
  into `index.html`'s embedded lookup tables. Never hand-edit the
  generated tables in `index.html` when a `content/*.json` source exists
  for them — edit the JSON and run `npm run content:write`.
- **Interface strings live in `content/ui.json`** (M29.1b). Every English
  string in `index.html`'s markup is keyed to it (`data-i18n`,
  `data-i18n-html`, `data-i18n-attr`, or `data-i18n-skip` for text the
  script writes). `npm run content:write` writes the markup's English from
  it, and `content:check` fails on unkeyed English in the markup. Edit
  `ui.json`, not the markup's text. **No interface English is written inline
  in code or markup:** every interface string is a `ui.json` key, called
  through `t()` in the script (M29.1d). QA renders every screen in the
  pseudo-language xx and fails on English outside ⟦…⟧; `node
  tools/i18n-unwrapped.js` lists it, and its allowlist stays empty
  (`m29_implementation_scope.md` §5, §7). Transliteration a renderer
  writes is marked `data-i18n-skip`. M29.1 PRs also run
  `node tools/rendered-text-diff.js`, which must be byte-identical.
- **The layout works right to left** (M29.1e). CSS uses start and end
  (`margin-inline-start`, `text-align: start`), never left or right, except
  for Arabic and transliteration, which keep their own direction. Arrows
  are written as the English has them, and a right-to-left interface turns
  them round. `node tools/i18n-layout.js` checks every screen at 375 px in
  `xx` and `xx-rtl`, with `xx-rtl` the mirror image of `xx`. `npm run qa`
  runs it (`m29_implementation_scope.md` §8.1).
- **The learner's language** (M29.1f) is `progress.lang`, chosen in
  onboarding and Settings from the live languages; the choice is hidden
  while English is the only one. `<head>` loads the language's file before
  the script runs, and switching reloads the page, so nothing built at load
  is rebuilt in place. `<head>`'s `LANG_LIVE` and `LANG_DRAFT` lists are
  written by `content:write` (`m29_implementation_scope.md` §9.1). A draft
  language's file is git-ignored and loads only with the QA flag
  (`m29.2_french_scope.md` §4.2).
- **Content's English stays in `content/*.json`** (M29.1c). Another
  language's translations go in `content/i18n/<code>/` (`tm.json`,
  `glossary.json`, `ui.json`, `search-terms.json`, and `verses.json`, the
  verse inventory and cache that `tools/verse-quotes.js` keeps);
  `content:check` fails on a live language's missing or stale entry and on
  any language's broken entry, and `node tools/i18n-check.js` runs the
  per-entry checks. A new content field that holds English must be on
  `tools/content-i18n.js`'s `FIELDS`, or named there as not for learners;
  the build fails otherwise.
- Some large hand-authored lookup tables (e.g. the M20.9 articulation
  diagram data) live directly in `index.html` by deliberate exception —
  see the relevant `mXX_..._scope.md` doc's "Architectural decision"
  section before assuming everything must go through `content/`.

## Dev workflow

```bash
npm install
npx playwright install chromium   # first time only; needed by qa/a11y tools
npm run content:check             # confirms content/*.json <-> index.html in sync
npm run qa                        # tools/qa-harness.js — full regression suite
node tools/a11y-audit.js          # touch-target + contrast audit (WCAG AA)
```

All three should be clean before considering a change done. `npm run qa`
and the a11y audit drive a real headless Chromium via Playwright — they
need the browser binary installed once per machine.

## Milestone workflow (how work gets planned and tracked here)

Every non-trivial feature gets a `mXX[.Y]_<name>_scope.md` doc at the repo
root **before** implementation: what it is, why it needs its own milestone,
architectural decisions, invariants that must not break, acceptance
criteria. `ROADMAP.md` is the index — each milestone gets a row there with
its status. Don't start building a new feature without checking whether a
scope doc already exists or is expected first.

## What is built, and where scope stops (as of 2026-12-23)

- **Built:** A0, A1, A2, B1 and B2 in full: 28 units and 166 lessons.
  All of C1–C2 is planned, with no lessons. `content/curriculum.json` is the source of
  truth: count the lessons with `status: "available"`.
- **M29's completeness gate** is the interface plus the lessons built when
  a language is released. Lessons built later, planned units and the M25+
  tutor's text are later batches, which carry every live language
  (`m29_learners_language_scope.md` §1.2, §4.9). Arabic immersion today
  covers B1 and B2 (later lessons join as they are built, §1.2).
- **Not in the static spine:** early adaptive speaking and listening loops,
  conversation, and sentence-level writing feedback at A1–A2. They belong
  to the M25+ AI tutor layer.
- **Audio:** M15.6's AI-generated audio is wired, but no files have been
  generated (`AI_VOICE_ENABLED = false`). Don't assume it is live in
  listening lessons, which use the device's own voice for now. M29's text
  doesn't wait for it.
- **Changes queued for built lessons** (number polarity in `a2-u4`,
  sentences in `a1-u3`, the vowel gradient in `a2-u5`) are listed in
  `ROADMAP.md` under "Continuous". They are noted only, not scoped.

## Content provenance (applies to every milestone)

- Every string is written from the app's leveled lexicon or a licensed source.
- Every batch, in English and in every other language, goes through the
  AI-check pipeline before merge (`m29_learners_language_scope.md` §4.8):
  - the automatic checks: `npm run content:check`, `npm run qa`,
    `node tools/a11y-audit.js`, and the translation checks once M29.1
    builds them;
  - an AI review of the batch's text (glosses, explanations, level,
    consistency; for a translation, a back-translation compared with the
    English).
  The PR lists every flagged item and how it was resolved. The user steps
  in only when a check flags something or something is found wrong; there
  is no manual review of every string.
- Verse meanings are never written, translated, paraphrased or reworded by
  AI. Each is quoted word for word from the named published translation on
  quran.com, fetched through quran.ai and credited: Sahih International
  (translation 20) for English, Hamidullah for French, al-Tafsīr
  al-Muyassar for Arabic.
- Canonical Quran text is fetched through quran.ai, not written from memory.
- General Arabic examples follow `general_arabic_register_and_domains.md`
  (M28-B17): adult situations across ten domains, the school/home/football
  cluster capped per level, natural MSA collocations, and English written to
  be an M29 key. `tools/register-lint.js` enforces it inside
  `npm run content:check` and `npm run qa`; a level's ratchet in
  `tools/register-policy.json` only goes down.
- Verses go through the same AI-check pass, which replaces the user's
  sign-off before a verse is built; there is no separate approval gate.
  The pass checks that each verse's Arabic and meaning match their source
  exactly, that its reference and credit are right, and that it is
  formatted correctly, and flags any issue. It never produces or replaces
  a verse meaning.

## Things that must never regress

- `buildAudioControl()` / `playArabicAudio()` behavior — the audio system
  is explicitly protected across multiple milestones (M13/M15.5).
- The signed-out learner path has zero runtime dependencies and performs zero
  runtime fetches. Core learning and review work fully offline. The only
  exception is cross-device sync for signed-in learners, which calls Supabase.
  No signed-out code path may trigger a runtime fetch; any such call violates
  this invariant. Same-origin static files shipped with the app (fonts,
  icons, language files) are not runtime fetches; nothing may be requested
  from another origin on the signed-out path.
- `content/*.json` schemas — additive changes only unless a scope doc says
  otherwise. (M29.1a removed the `fr` fields, `m29_learners_language_scope.md`
  §4.12, and `tools/content-lint.js` rejects them.)
- The QA/a11y baseline (`npm run qa`, `node tools/a11y-audit.js`) — treat a
  new failure as a regression to fix, not a check to relax.

## `reference/` folder (gitignored, local only)

`reference/` may contain personal source material (textbooks, grammar
references, etc.) kept locally to consult while writing or verifying
curriculum content. It is **not** part of the app, is **not** committed
(see `.gitignore`), and its contents are never copied verbatim into
`content/*.json` or `index.html` — treat it the same as any other
reference source: read it, understand it, then write original curriculum
content, going through the normal scope-doc process for anything
non-trivial.

Known files currently there (present only on the user's local machine —
this repo's remote history never has them, so don't expect them to exist
in a fresh clone or a cloud sandbox checkout):

- `reference/iraablessons1.pdf` — iʿrāb (Arabic grammatical case-ending
  analysis) lessons, part 1.
- `reference/iraablessons2.pdf` — iʿrāb lessons, part 2.

There is no automatic full-text ingestion of these — Claude Code has no
persistent "project knowledge" store that pre-loads a PDF's whole content
into every session's context. The practical way to make a session actually
useful against them: ask it to read the specific PDF and the specific
`content/*.json` file(s) you're checking, in the same request (e.g. "check
`reference/iraablessons1.pdf` lesson 3 against the case-ending coverage in
`content/grammar.json`"). If you want durable, low-cost recall across many
future sessions, ask a session to distill what it reads into a short
`reference/iraab-notes.md` (also gitignored) — a session can then read
that notes file in a couple seconds instead of re-parsing the full PDFs
each time.
