# M29 — The learner's language

**Status:** ✅ Approved 2026-12-22 with every §10 recommendation, and with the user's changes to the checking rules (§1.1 item 8, §4.11). CLAUDE.md is updated to match in the same commit. Before merge the user settled two more points the same day: verses go through the AI-check pass too, and no learner-facing text may claim French (§1.1 item 9). Scope notes added 2026-12-22 (§1.2): the gate covers the lessons built at release, and Arabic immersion covers B1 to B2 unit 4 today. M29.1, planned in [m29_implementation_scope.md](m29_implementation_scope.md) (approved 2026-12-30), is done: merged via PRs #154–#159 and #161, 2026-12-31 to 2027-01-02, and closed out in its §13. Next: M29.2, French (§4.1), planned in [m29.2_french_scope.md](m29.2_french_scope.md) (approved 2027-01-02 with every recommendation, F1–F11).
**Parent:** [ROADMAP.md](ROADMAP.md) M29. This replaces the M29 of 2026-09-22 ("French UI localization").
**Base:** `main` @ `8918e92` (post #108).
**Branch:** `claude/m29-learners-language`. Its first commit (`31c7401`) already removes the French line from the flashcards (§3.1).

---

## 1. What this is

The learner picks the language the app speaks to them in. Everything that isn't the Arabic being learned comes in that language:
- buttons, headings and messages;
- lesson explanations, questions, answer options and feedback;
- word meanings, verse meanings and notes.

English is the source language and the fallback. The Arabic itself never changes with the learner's language.

### 1.1 Decided by the user, 2026-12-22

1. **Build the machinery first, and ship English only.** The machinery is:
   - one table of interface text;
   - a language step in onboarding and in Settings;
   - lesson text looked up by language;
   - a layout that flips to right-to-left.
2. **Order:** English first, then **French as the first full language**, then **Arabic as an immersion mode from B1 up**, then more languages in batches.
3. **Partial French is removed or hidden until French is complete.**
4. **Checking:**
   - AI batch checks: matching strings, placeholders, overflow, back-translation, glossary, right-to-left and mixed text, and verse meanings checked against quran.com;
   - **a human spot-check only on the items those checks flag.**
5. **Complete means Option A:** the interface plus 100% of every lesson, word meaning and verse explanation, before a language appears in the picker.
6. **Scale:** languages and lessons are added in versioned batches. A language that is live is updated in each batch before that batch is released.
7. **Arabic is an immersion mode for B1 and up.** It is not a beginner course or a course for native speakers.
8. **At approval, the checking rule was widened to English** (the user's words, 2026-12-22):
   - "Do not keep the strict manual QA rule for English."
   - "Both English and translated languages use the AI-check pipeline for QA."
   - "I will only intervene when the AI check flags something or something is wrong."
   - Verse meanings are never AI-translated or AI-generated. They come directly from quran.com's published translations: Sahih International for English, al-Tafsīr al-Muyassar for Arabic, Hamidullah for French. AI checking only verifies the app, lesson and gloss text around them, and never produces or replaces a verse meaning.
9. **Before merge, two more points** (2026-12-22):
   - **Verses:** the AI-check pass replaces the user's sign-off before a verse is built. There is no separate approval gate; the user still sees the verses as they are built. The strict rule stays: verse meanings always come from the named published translation (Sahih International, al-Tafsīr al-Muyassar, Hamidullah) and are never AI-generated or paraphrased. The AI check confirms an exact match with the source, the reference and the formatting, and flags any issue.
   - **French in the interface:** no learner-facing text may say French is built or supported. French stays hidden until M29.2 is 100% complete and live.

### 1.2 Scope notes, decided by the user, 2026-12-22

These notes set scope only. They build no lesson and start no later milestone.

1. **What is built, and what the gate covers.**
   - Built today (lessons with `status: "available"` in `content/curriculum.json`, `main` @ `5bb0b05`):

     | Level | Units | Lessons |
     |---|---|---|
     | A0 | 4 | 15 |
     | A1 | 5 | 32 |
     | A2 | 6 | 17 |
     | B1 | 7 | 62 |
     | B2 | units 1–4 | 22 (14 in units 1–3, 8 in unit 4) |
     | **All** | **26** | **148** |

   - The user's note gave 25 units and 140 lessons, A0 to B2 unit 3. That was the count before B8.1 merged (`b2-u4` Reading the News, 8 lessons, #110 and #111, 2026-12-22). The user then confirmed, the same day, that `b2-u4` is inside the gate.
   - Planned, with no lessons: `b2-u5`, `b2-u6` and all ten C1–C2 units. They stay outside the gate until they are built.
   - **"Complete" (§1.1 item 5) means the interface plus every lesson built when the language is released.** Lessons built later, planned units and the M25+ tutor's text are new batches (§4.9). They don't hold back the first French release or the first Arabic immersion release.
2. **Changes queued for built lessons.** These are noted here, not built. Each goes through the normal scope-doc process.
   - **Number gender polarity:** `a2-u4` (Numbers, Counting & Time) calls back to it and practises it (`ثلاثة كتب` against `ثلاث بنات`), so it isn't left to the one `a1-u5` lesson.
   - **Everyday words in sentences:** `a1-u3` (Everyday Words, 15 lessons) uses its words again in whole sentences across the unit, not only as word lists.
   - **The vowel gradient:** `a2-u5` (Reading Short Paragraphs) carries on the vowel removal that `a1-u2` begins, and doesn't go back to fully vowelled text.
   - Each changes the English of built lessons. If it lands before French goes live, it is translated with the rest. If it lands after, it is a batch that carries French too (§4.9).
3. **Left to the M25+ tutor layer.** Three things belong to the AI tutor, which is built on M15's learner model, M16's spine and M18/M19's assessment and mistake history:
   - early adaptive speaking and listening loops;
   - conversation;
   - sentence-level writing feedback at A1–A2.

   The static spine doesn't take them on now. When M25+ ships, its prompts and feedback text are a later M29 translation batch, outside the first gate.
4. **Audio (M15.6).** The machinery for AI-generated audio is on `main`: the labelled third tier, the manifest and `tools/generate-ai-audio.py`. But no audio files have been generated yet, and `AI_VOICE_ENABLED` is `false`.
   - Lessons that depend on listening are wired but still wait for those files: A0 listening and pronunciation, `b1-u5`, and the planned `b2-u5`. Until then they use the device's own voice. Don't assume the generated audio is live.
   - M29's text doesn't wait for it. Audio stays Arabic in every language (§8).
5. **Arabic immersion today (M29.3).** C1–C2 aren't built, so "Arabic immersion from B1 up" covers today:
   - the interface;
   - B1 (7 units, 62 lessons) and B2 units 1–4 (22 lessons), 84 lessons in all;
   - a short Arabic definition (`defAr`) for every word used from B1 up;
   - verse meanings from al-Muyassar.

   The user's note said B2 units 1–3 and 76 lessons, written before `b2-u4` merged. The user confirmed `b2-u4` is in (item 1), so the count is 84. B2 units 5–6 and C1–C2 join the mode as they are built.

## 2. Why it needs its own milestone

The old M29 was a French interface only: an English/French string table and a switch. Three things changed:
- French was dropped as a first draft and comes back only as a complete language.
- The machinery must take any number of languages, including one written right to left.
- Every content batch after a language goes live has to carry that language too. That changes how every later content PR is built and checked (§4.9).

This touches the build tool, the content files, the interface, the layout, QA and the content rules in CLAUDE.md, so it can't ride along with a content batch.

## 3. Checked before scoping

### 3.1 French today
- A learner saw French in three places:
  - the back of each flashcard, which for words with no French was an empty "French" label;
  - the "What's built & what's next" list, which said "French support";
  - Settings, which showed a disabled Français button and said lesson content already included French where available.
- The page's description also promised "English and French translations".
- All of it is removed in this branch:
  - the flashcard line in its first commit, `31c7401`, which also centres the answer box;
  - the other three in a later commit (§1.1 item 9). Settings has no language choice until M29.1 brings one, hidden while English is the only language.
- Two QA checks fail if French comes back: one on the flashcards; one on What's built, Settings, the page description and the home page.
- No other French was ever shown. The `fr` fields in `content/lexemes.json`, `curriculum.json`, `minimal-pairs.json`, `marks.json` and `content/lessons/*.json` were written for a French rendering that was put off to the old M29 and never built.

### 3.2 How much text there is
- **Content:** about **17,300 English strings, about 1.0 million characters**, across `content/*.json` and the 110 lesson files on `main`. This counts every learner-facing English string, not ids, tags or transliteration. B8.1 (#110, #111) adds 8 lessons more.
- **Interface:** the English hard-coded in `index.html`'s markup and script: navigation, buttons, headings, onboarding, Settings, account and sync, Search, feedback. M29.1 extracts and counts it.
- `index.html` is 3.07 MB today, and English is about a third of it. So a second language embedded in the page would add roughly 1 MB, and Arabic, at two bytes a letter, more.

### 3.3 Layout and text direction
- The page is `<html lang="en">`, with no `dir`.
- About 17 CSS lines use left and right directly (margins, padding, alignment, positions). They need to become start and end.
- There are 138 arrows (→ / ←) in markup and script, such as "Next Card →". In a right-to-left layout they must point the other way.
- Inline Arabic inside English is already isolated (M14.2, `isolateArabicRuns`). Arabic mode needs the reverse too: English and Latin text isolated inside Arabic.

### 3.4 Verse meanings available through quran.ai
- **French:**
  - Muhammad Hamidullah, *Le Saint Coran : traduction du sens de ses versets* (`fr-hamidullah`);
  - Montada Islamic Foundation, *Le Noble Coran* (`fr-montada-islamic-foundation`);
  - Rachid Maach, *Le Coran : traduction du sens de ses versets* (`fr-rashid-maash`).
- **Arabic (for the immersion mode):** *at-Tafsīr al-Muyassar* (`ar-muyassar`), the short plain-Arabic explanation from the King Fahd Complex that comes with the Madinah muṣḥaf.

## 4. Design

### 4.1 The parts, in order

| Part | What ships | What the learner sees |
|---|---|---|
| **M29.1** Machinery | interface table, content layer by language, language step, right-to-left readiness, pseudo-languages for QA, the old `fr` data removed | nothing new: English only, as today |
| **M29.2** French | French for the interface and 100% of the content, built in batches by level and released together | French appears in the picker |
| **M29.3** Arabic immersion | Arabic interface and the built B1–C2 content (today B1 to B2 unit 4, §1.2), Arabic word definitions, verse meanings from al-Muyassar | an "Arabic immersion" switch from B1 up |
| **M29.4+** More languages | one language per milestone, in batches | each language appears when complete |

Each part gets its own PRs. M29.2 and later are content batches that follow the pipeline in §4.8.

### 4.2 Interface text: one table
- Every interface string moves out of the markup and script into `content/ui.json`, with stable keys such as `nav.home` or `flashcards.next`. `build-content.js` embeds it, like the other tables.
- Numbers and names go in as placeholders (`"Card {n} of {total}"`). Plurals use the browser's own `Intl.PluralRules`, which is built in, not a dependency.
- Arrows and other direction-dependent symbols become their own keys, or CSS, so they flip with the layout.
- One rule for code from then on: no interface English is written inline. A pseudo-language check enforces it (§4.10).

### 4.3 Content text: looked up by language
- English stays where it is, inline in `content/*.json`. It is the source.
- Each other language lives in its own folder, `content/i18n/<lang>/`, as a **translation memory**: each entry is keyed by the English string itself (normalised), with an optional context key where one English string needs two renderings ("Back" as a button and "back" as a body part).
- One English string is translated once, wherever it appears. Reordering steps or moving a sentence between lessons breaks nothing.
- When the English changes, its key changes, so the old translation no longer matches. The check reports it as missing. That is how live languages are kept current (§4.9).
- Each entry records how it was checked: its batch, its flags and how each flag was resolved.

### 4.4 At runtime: one file per language
- English stays embedded in `index.html`, exactly as now. An English learner downloads nothing new.
- `build-content.js` writes each live language to one static file next to the page, `lang/<code>.js`. It is loaded only when the learner picks that language, and the service worker keeps it for offline use.
- This is the same kind of file as the self-hosted fonts in `assets/fonts` (#64): same origin, shipped with the app, no third party. The QA check that the app requests nothing from another origin stays as it is.
- CLAUDE.md's line "no signed-out code path may trigger a runtime fetch" needs one clarifying clause so it doesn't read as forbidding this (§4.11, R2).

### 4.5 Choosing the language
- **Onboarding:** the language step comes first, before the emphasis step, so everything after it is in the chosen language.
- **Settings** gets the same choice.
- Only live languages are listed (§4.9). While English is the only one, the step is hidden: a picker with one option is noise.
- The choice is stored as `progress.lang` and synced for signed-in learners. That is an additive field, like `progress.emphasis`.
- On a change, the page sets `<html lang>` and `dir`, reloads the interface strings and re-renders the current view. Progress isn't touched.

### 4.6 Right to left
- With a right-to-left language (Arabic now; Urdu or Persian later), the whole page has `dir="rtl"`.
- The CSS moves from left and right to start and end (`margin-inline-start` and so on), arrows flip, and progress bars fill from the right.
- Arabic being taught is already marked `dir="rtl"` and isn't affected. Latin text inside an Arabic interface is isolated, the mirror of M14.2.

### 4.7 Arabic immersion, B1 and up
Arabic is not a language in the picker. It is a mode laid over the learner's language:
- **Offered when the learner reaches B1,** by finishing A2 or by placement. From then on it is in Settings.
- **With it on, B1–C2 lessons and the interface are in Arabic.** A0–A2 lessons stay in the learner's language.
- **Word meanings become Arabic definitions:** a short explanation or a synonym, not a translation. This is a new kind of string, `defAr`, written for every word that any B1–C2 lesson shows or grades. Such a word can be first taught at A1 and still appear in a B1 quiz.
- **Verse meanings come from al-Muyassar,** fetched through quran.ai, quoted word for word and credited.
- **"Complete" (Option A) means everything the mode covers:** the interface, 100% of B1–C2 lessons, a `defAr` for every word those lessons use, and al-Muyassar for every verse they show.
- **"B1–C2" means the lessons built so far.** Today that is B1 and B2 units 1–4, 84 lessons. Later units join the mode as they are built (§1.2 item 5).

### 4.8 Making and checking a batch
This pipeline checks **every** content batch, English included (§1.1 item 8). For an English batch, step 1 is the writing itself and step 3 reviews the English directly instead of a back-translation. For every batch:
1. **Translation.** A session translates the batch's English through the translation memory, following the language's glossary, `content/i18n/<lang>/glossary.json`. The glossary fixes the renderings of grammar terms, interface terms and names ("Sheba (Sabaʾ)", "iḍāfa").
2. **Automatic checks** (`tools/i18n-check.js`), which give the same result every run:
   - **matching:** every English string in scope has a current translation;
   - **placeholders:** every `{n}` survives;
   - **Arabic:** any Arabic inside a string is exactly the source's;
   - **glossary:** the fixed terms are used;
   - **overflow:** every view rendered at 375 px in the language, plus the a11y audit run in it;
   - **direction:** right-to-left and mixed text isolated correctly;
   - **verses:** every verse meaning matches the named published edition word for word and carries its credit.
3. **AI review.** A second pass checks the batch's text: for a translation, it translates each string back into English and compares meanings; for English, it checks glosses, grammar explanations, level and consistency with the lexicon. It flags drift, wrong register and doubtful explanations. This is a judgement, not a test, so it produces flags, not passes.
4. **The user steps in only on a flag, or when something is found wrong.** The batch report lists every flag and what was done about it, and goes in the PR. There is no manual review of every string.
5. **Verse meanings are never written, translated, paraphrased or reworded by AI.** They are quoted from the named published translation (§4.10).
   - **Verses go through the same pass.** It checks each verse's Arabic and meaning against its source word for word, and its reference, credit and formatting, and it flags any issue.
   - **This replaces the user's sign-off before a verse is built** (§1.1 item 9). The pass never produces or replaces a verse meaning.

### 4.9 Keeping live languages current
- A language is a **draft** until it is complete. A draft is never listed in the picker and never loaded.
- Once a language is **live**, `npm run content:check` fails if any English string in the app has no current translation in it.
- So **a content PR can't merge until every live language is translated and checked in it.** The translations ship in the same PR, as one versioned batch.
- **The cost:** after French goes live, every content batch also carries French and its checks. M28-B8's later parts (`b2-u5`, `b2-u6`) are planned before then, so they aren't affected unless French goes live first.

### 4.10 Verse meanings in each language
- Each language names one published translation, fetched through quran.ai and quoted word for word, as English quotes Sahih International. The credit names it ("(Qur'an 49:6, al-Ḥujurāt, Hamidullah)").
- **Each source's terms of use are checked before its language goes live.**
- For French the choice is in R5. For Arabic immersion it is al-Muyassar (§4.7).

### 4.11 CLAUDE.md changes (applied with the approval, 2026-12-22)
- **Content provenance**, as the user set it at approval:
  - Every string is still written from the app's leveled lexicon or a licensed source.
  - **Every batch, English and every other language, goes through the AI-check pipeline in §4.8.** The user steps in only when a check flags something or something is found wrong. The old rule that the user verifies every batch and checks every English gloss is gone.
  - **Verse meanings are never written, translated, paraphrased or reworded by AI.** They are quoted word for word from the named published translation on quran.com, fetched through quran.ai and credited: Sahih International (translation 20) for English, Hamidullah for French, al-Tafsīr al-Muyassar for Arabic.
  - Canonical Qur'an text is still fetched through quran.ai, not written from memory.
  - **Verses go through the same AI-check pass,** which replaces the user's sign-off before a verse is built; there is no separate approval gate (added before merge, §1.1 item 9).
- **Runtime fetches:** the rule stays, with a clause: "Same-origin static files shipped with the app (fonts, icons, language files) are not runtime fetches; nothing may be requested from another origin on the signed-out path."
- **Content schemas:** the note that M29 removes the `fr` fields (§4.12).

### 4.12 The old French data
- **M29.1 deletes every `fr` field from the content files.** Per CLAUDE.md, a removal needs a scope doc, and this is it.
- The French batch (M29.2) translates from the English source through the pipeline, with its glossary.
- Why delete: the old strings cover a small part of the course, were never checked or shown, and were written without a glossary, so importing them would only add work to the checks. The alternative is in R3.
- From now on new content is written in English only.

## 5. Invariants: what must not change
- **An English learner sees no change in M29.1:** every view renders the same English text. QA compares the rendered text of each view before and after the extraction.
- `buildAudioControl()` / `playArabicAudio()` and all audio behaviour. Audio stays Arabic in every language.
- **No request to another origin on the signed-out path.** Core learning works offline, including in a chosen language once its file is cached.
- **The Arabic being taught is never translated, reworded or re-vowelled** by any language.
- Content schemas only grow, except for the `fr` removal named in §4.12.
- Emphasis tracks, variants, review scheduling and sync behave as they do now. `progress.lang` is additive.
- The QA and a11y baselines. Each live language adds its own runs; nothing is relaxed.

## 6. Acceptance criteria

**M29.1 (machinery):**
- Every interface string comes from `content/ui.json`. A pseudo-language (§7) renders every view with no unwrapped English left.
- The content layer looks up any string by language and falls back to English. It is tested with the pseudo-languages.
- A right-to-left pseudo-language renders every view mirrored, with no overlap at 375 px, and the a11y audit passes in it.
- The language step and the Settings choice work, but are hidden while English is the only live language.
- `content:check` knows draft and live languages and fails on a missing or stale translation in a live one.
- The `fr` fields are gone, and the build and schemas no longer mention them.
- `npm run qa`, the a11y audit and `content:check` are clean. English rendering is unchanged (§5).

**M29.2 (French):**
- French covers 100% of the interface, every built lesson (§1.2 item 1), every word meaning and every verse meaning.
- The batch reports list every flag and its resolution, and the user has spot-checked the flagged items.
- French appears in the picker. A French learner can finish any lesson with no English on screen except names that stay English by the glossary.
- QA and the a11y audit pass in French.

**M29.3 (Arabic immersion):**
- The switch is offered from B1.
- The built B1–C2 lessons (today 84, B1 to B2 unit 4), the interface, `defAr` for every word those lessons use, and al-Muyassar for every verse they show are complete.
- Right-to-left layout passes QA and the a11y audit.

## 7. How QA covers this
- **Pseudo-languages:** two invented languages built from English, used by QA only and never shown to learners.
  - `xx` wraps every string in markers and makes it about 40% longer, so it catches hard-coded English and text that overflows.
  - `xx-rtl` does the same, right to left, so it catches layout that doesn't mirror.
- Each live language gets the per-track walks that each unit already has (general, Quranic, both), run in that language.
- The no-other-origin request check runs with every live language loaded.

## 8. Out of scope
- Translating at runtime, or any machine translation on the learner's device.
- Translations contributed by learners.
- Audio in languages other than Arabic: speech stays Arabic only.
- Changing transliteration per language. ḥāsūb is written the same way in every language.
- A course for native Arabic speakers (decided, §1.1).

## 9. Risks
- **Size and effort:** about 17,300 strings per language, and every later content batch carries every live language. French going live roughly doubles the work in each content PR.
- **Grammar explanations are the hardest text to translate well.** The AI review and the glossary are there for that, and its flags go to a human.
- **Back-translation can miss errors** when both passes make the same mistake. Spot-checks on flagged items only won't catch what isn't flagged. The batch report says so.
- **Verse translation licences** must be checked before each language goes live.
- **Arabic immersion needs new writing, not only translation.** `defAr` definitions are authored for many words.

## 10. Choices, with recommendations

All ten recommendations were approved by the user on 2026-12-22.

| # | Choice | Recommendation | Alternative |
|---|---|---|---|
| R1 | Where translations live | A translation memory keyed by the English text, in `content/i18n/<lang>/` (§4.3) | an `xx` field beside every `en` in the content files, as `fr` was: simpler to read, but every file grows with every language and reordering breaks nothing only by luck |
| R2 | How a language reaches the page | One same-origin file per live language, cached offline (§4.4), with the CLAUDE.md clause in §4.11 | every language embedded in `index.html`: about 1 MB more for every learner per language |
| R3 | The old `fr` data | Delete it in M29.1 (§4.12) | keep it as French drafts for M29.2 to start from |
| R4 | The language step while English is alone | Hidden until a second language is live | shown with English as the only option |
| R5 | French verse meanings | Hamidullah (`fr-hamidullah`), the most widely known French rendering | Montada Islamic Foundation or Rachid Maach |
| R6 | When Arabic immersion is offered | From B1 (finishing A2 or by placement), then always in Settings | in Settings from the start, with a note that it is meant for B1 and up |
| R7 | Arabic word meanings | `defAr`, a short Arabic definition or synonym written per word (§4.7) | the Arabic word with no meaning shown |
| R8 | How French is built | In batches by level (A0–A1, A2, B1, B2, C1–C2, then the interface), each checked and merged as a draft, then released together | one large batch |
| R9 | Who spot-checks French | The user | another reader of French |
| R10 | Who spot-checks later languages | Decided per language, in its own milestone | — |
