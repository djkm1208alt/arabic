# M28-B10 — Audio on every Arabic prompt, in every unit (A0–B2)

**Status:** ✅ merged via PR #86 (2026-12-20), after M28-B9 PR B (#87). Built 2026-12-19 on branch `claude/audio-all-units`, cut from PR B's tip (`b257c6f`). Verified: `content:check` clean, `npm run qa` 205/205 with PR B and M14.3 merged in (201/201 before), `tools/a11y-audit.js` clean, and the §7.4 walk (12 lessons) found no mismatches, no page errors and no external requests.
**Depends on:** M28-B9 PR B (`claude/m28b9-b1-u1-expansion-b`, commit `d073717`), which added the opt-in engine flags this pass uses. See [m28b9_b1_u1_derived_forms_expansion_scope.md](m28b9_b1_u1_derived_forms_expansion_scope.md) §12.

## 1. What this is, and why

On 2026-12-19 the user wrote: "in this stage the students are beginners so lessons and exercises and quiz and flashcards be with Audios not read only". M28-B9 PR B did that for `b1-u1` alone. This milestone does the same for every other lesson, from A0 to B2:

- the 73 lessons in `content/lessons/*.json`, of which 55 needed changes;
- the inline catalog lessons in `index.html`;
- the 18 A1 vocabulary lessons that `generateLessonSteps()` builds from objectives.

It gets its own milestone because it touches every level's content, decides which steps stay silent on purpose, and adds one engine option of its own (§3.2).

## 2. Scope boundary

**In:** the audio fields on lesson steps; one new opt-in engine option; the generator; the QA check, which now covers all units.
**Out:**
- The Flashcards deck. M14.3 (#88) grows it with the learner, and every card already speaks with 🔊.
- Placement and review. Placement must stay silent (§4). Review cards were made audible app-wide in PR B.
- Recorded audio. Every control here uses the same synthesized voice and shows its 🔈 tag.
- The `order` exercise. Only the generator can make one, no current lesson does, and its sentence would give the order away. When one appears, it needs the same after-answer treatment as §3.2.

## 3. What changes

### 3.1 Content (`content/lessons/*.json`, outside `b1-u1`)

| Step | Field added | Count |
|---|---|---|
| MCQ with an Arabic prompt or Arabic choices (`choice` and its variants, `practice-choice`, `quiz`) | `audioText` | 126 |
| `explain` with `previewSymbols` | `previewAudio: true` | 52 |
| `cloze` | `listenAfter: true` | 5 |
| `build`, word order (`unit: "word"`) | `listenAfter: true` (§3.2) | 7 |
| `build`, spelling (`unit: "grapheme"`, from objectives) | `audio: true` (the compiler fills in the word) | 1 |
| `match` | `speakTiles: true` | 0: every `match` is already in `b1-u1` |

Seven steps stay silent by design (§4). The edits are additive keys only, and each file was checked to parse to exactly its old object plus the new keys.

### 3.2 Engine (additive, opt-in)

- **`build` with `listenAfter: true` (new).** The instruction for this pass was "add `audio` to every `build`". That is right for spelling, where hearing the word and then spelling it is dictation (M20-B5). It is wrong for a word-order build ("Build: 'This is a big house.'"). Each tile there is a whole word the learner already knows, so hearing the sentence first gives the order away, which is the thing being tested. So a word-order build gets the cloze treatment instead. Once **Check** is pressed, a Listen control plays the finished sentence: the learner's own order if it was accepted (`acceptedOrders`), otherwise the target. It never appears before Check. A build without the flag renders exactly as before.
- **Preview speech.** A preview symbol that pairs forms with "/", "·" or "←" ("أَنْ / لَنْ") is spoken with a pause ("أَنْ، لَنْ"). A hyphenated root ("ك-ت-ب") is spoken letter by letter. Either way the device voice never reads the separator aloud. Plain words are spoken unchanged, which includes every `b1-u1` preview.
- **`generateLessonSteps()`.** The concept step's preview gets `previewAudio`, each quiz question `audioText`, the match `speakTiles` and the spelling step `audio`. A gap step, if a lesson ever produces one, gets `listenAfter`. This supersedes M28-B9 §12's "lessons that `fromObjectives` generates are unchanged". That line held for PR B, but these are A1 vocabulary lessons, exactly where beginners need the sound.
- **Inline catalog lessons.** `reading-foundations`, `sentence-reading` and `grammar-intro` take the same fields by hand. The quiz in `grammar-intro` that shuffles its letter choices reads them in the order they are shown.

`buildAudioControl()` and `playArabicAudio()` are only called, never changed.

### 3.3 Tools

- `tools/build-content.js` passes `listenAfter` through to every item a `fromObjectives` build expands into, as it already did for `audio`.
- `tools/qa-harness.js` changes in two ways. M28-B9's check, "every Arabic prompt in b1-u1 can be heard", becomes "every Arabic prompt in every unit can be heard, bar the listed exceptions". A second check renders the new surfaces (§7).

## 4. The silence rule, and the audited exceptions

**Rule.** A step stays silent when its audio would answer it. That covers a question that is "How is this read?" and an item that tests reading or listening itself: placement, the listening drills' answer choices, letter recognition. Audio that only repeats a fully vowelled prompt the learner can already see answers nothing, so it is added. That covers questions about meaning, grammar, roles and case.

Each candidate was read by hand. These stay silent, and the QA check names each one in its allow-list. An allow-list entry that no longer silences anything also fails the check, so the list can't go stale.

| Lesson | Step | Why it stays silent |
|---|---|---|
| `harakat-intro` (inline) | whole lesson | Every question names a vowel mark's sound. |
| `syllables-1` (inline) | whole lesson | Every question names a syllable's sound. |
| `syllables-intro` (inline) | whole lesson | Every question names a syllable's sound or its transliteration. |
| `unvowelled-reading` (inline) | whole lesson | Every question shows a sentence with its marks stripped, and reading it is the test. |
| `b1-dual-unvowelled-reading` | 0 (explain) | The preview words are unvowelled, and hearing them is the reading the lesson asks for. One of them, يقرأ, is step 2's answer. |
| `b1-dual-unvowelled-reading` | 2 (all three variants) | "How should يقرأ be read?" The audio is the answer. |
| `grammar-intro` (inline) | 11 | "What happens to ل before a sun letter?" Hearing *ash-shams* answers it. |
| `a2-dates` | 0 (explain) | A device voice reads ١ as the cardinal *wāḥid*, not the date ordinal the lesson teaches. |
| `a2-telling-time` | 0 (explain) | A voice reads clock digits, not السَّاعَةُ الثَّانِيَةُ… as taught. |
| `a2-prices` | 0 (explain) | Currency signs ($, ﷼) are read unpredictably. |

**Deliberately voiced, after a look:**
- The A0 listening lessons' explain previews (ح ه ع ء, بَ بِ بُ بْ…). Those steps are a model before the drill, not a question. The drills already play their own stimulus.
- `a1-listening-dialogues`. A listening lesson whose dialogues had no audio at all.
- Reading-comprehension questions. Hearing the sentence doesn't tell you what it means.
- `b2-dual-ajwaf` قُلْ and `b2-dual-naqis` لَمْ يَدْعُ. The short vowel is already written, so the audio adds nothing a reader can't see.

## 5. How `audioText` is written

- **An Arabic prompt is spoken as written.** "←", "·", "/", "+" and " — " between items become "، ". A dialogue turn after a question mark gets just a space. A gap ("___") becomes a pause. A trailing "← ؟" placeholder and an excerpt's "…" are dropped. A root "ك-ت-ب" becomes "ك، ت، ب".
- **Arabic choices but no Arabic prompt:** the choices are read in the order shown. Single-run choices are joined by "، ". Choices with more than one Arabic run are joined by ". ", with "، " inside each choice. Tapping a choice answers it, so a choice can't double as a play button (same as M28-B9).
- **Arabic prompt and Arabic choices:** the prompt only (same as M28-B9).

## 6. Invariants

- `buildAudioControl()` / `playArabicAudio()` are unchanged (M13/M15.5).
- Signed out, nothing is fetched. Every control speaks through the existing synthesized-voice path.
- `content/*.json` schemas only gain keys.
- A lesson step without the new flags renders exactly as before.
- The QA/a11y baseline holds. The new Listen control reuses the audited `.audio-control`, and preview buttons reuse PR B's 44 px `.lesson-symbol-btn`.

## 7. Acceptance criteria

1. `npm run content:check` is clean.
2. `npm run qa` is clean. It includes:
   - **"every Arabic prompt in every unit can be heard, bar the listed exceptions".** It covers every `content/lessons` lesson (at least 73), every inline lesson and every generated one (at least 18), under every emphasis, with an allow-list that must not go stale. It still renders M28-B9's `b1-u1` walk.
   - **"a word-order build speaks only once checked; previews and generated lessons can be heard".** The build is silent before Check and plays the built sentence after it. "أَنْ / لَنْ" is spoken "أَنْ، لَنْ". A generated lesson's preview, quiz, match and spelling steps all speak.
3. `node tools/a11y-audit.js` is clean.
4. A headless walk on a blank profile of one sample lesson per level (A0, A1, A2, B1, B2, plus a generated A1 lesson), with `playArabicAudio` stubbed, finds a Listen control on every voiced step and none on the allow-listed ones.
