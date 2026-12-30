# M28-B18 — `a1-u3` Everyday Words: the last two lessons, "He, She, They" and "Describing Things"

**Status:** ✅ Done: merged via PR #149, 2026-12-29 (main 19ddd86). Approved 2026-12-29: the user said "Use recommendations", so every §10 recommendation is approved (the four adjectives; هُوَ, هِيَ, هُمْ as planned; the five sentences of §5.2; a transliteration on each; the fixture lesson in the M24.1 check). **Built** the same day on `claude/m28b18-a1-u3`, as §5–§6 describe, with one change that §12 records: the AI check found a quiz option that could also be right, and the user chose to filter generated quiz options by level. Both lessons are `available`, and 166 lessons are built. The register lint keeps A1 at 0.0% (248 → 252 sentences) with no new warning. The M24.1 check uses its fixture lesson, and the new M28-B18 check passes. `npm run qa` passed 314 of 314 before the merge.

**Parent:** [ROADMAP.md](ROADMAP.md) M28. `a1-u3` was laid out in the M16 curriculum review ([content/m16-curriculum-review.md](content/m16-curriculum-review.md) §3), where these two lessons were already `planned`. Its sentences follow M28-B17's register policy ([general_arabic_register_and_domains.md](general_arabic_register_and_domains.md)).

---

## 1. What this is

`a1-u3` (Everyday Words) has 17 lessons, and 15 are built. These two are still `planned`:

| Lesson | Order | Words now | The gap |
|---|---|---|---|
| `a1-pronouns`, He, She, They | 3 | هُوَ, هِيَ, هُمْ (`lex:pro-01`–`03`) | A1 teaches أَنَا, أَنْتَ, أَنْتِ and نَحْنُ (`a1-connectors`), but not these three. A learner first meets them as lesson words at B1 (`b1-parts-of-speech`, `b1-writing-pointing-back`). None of the three has an example sentence. |
| `a1-describing`, Describing Things | 4 | سَهْل, صَعْب (`lex:adj-10`, `11`) | No lesson teaches either word. Two words are too few for the generated quiz, which needs three, so the lesson would have no graded check. صَعْب's example, هَذَا الدَّرْسُ صَعْب, is set in a classroom. |

Two more A1 adjectives are also taught nowhere: كَرِيم (`lex:adj-16`, "generous / noble") and صَادِق (`lex:adj-17`, "truthful"). Both already have an example sentence.

This batch builds both lessons as generated lessons (`source: "generate"`), like the unit's other vocabulary lessons. After it, no lesson from A0 to B2 is `planned`, and 166 lessons are built.

## 2. Why it is its own batch

It is small, but:
- it puts two lessons in front of learners;
- it adds new Arabic and English, which goes through the AI check;
- it changes one QA check.

## 3. Scope boundary

**In:**
- the two lessons;
- five example sentences;
- `a1-describing`'s objectives and blurb;
- one QA check changed and one added;
- the lesson count in `CLAUDE.md` and `ROADMAP.md`.

**Out:**
- **Engine:** no change was planned. `generateLessonSteps()` builds both lessons as it is. The build added one filter to its quiz, by the user's choice (§12).
- **New objects:** no new lexemes, grammar points or texts.
- **A0's `l2` lesson:** it stays `preview`.
- **C1–C2:** not touched.
- **The transliteration fallback:** the other A1 examples without a transliteration are not touched (§11).
- **M29:** the two lessons are in English only, like every lesson today. M29 adds their strings in its later batches (`m29_learners_language_scope.md` §1.2).

## 4. Source and provenance

- Every word in the new sentences is a lexeme at A0 or A1:
  - هُوَ, هِيَ, هُمْ;
  - مُوَظَّف, بَنْك, طَبِيب (feminine طَبِيبَة, with `gr:gender-agreement` at A1);
  - مُسْتَشْفَى, سُوق, الْآن, عَمَل, الْيَوْم, مَطَار, فِي, سَهْل, صَعْب.
- The sentences are written for this batch in the adult register. They were measured with `tools/register-lint.js` before this plan was written (§7).
- There are no verses and no Quranic text.
- The batch goes through the AI check before merge (CLAUDE.md, "Content provenance").

## 5. Content

### 5.1 The lessons

**`a1-pronouns`**
- **Status and words:** `planned` becomes `available`. The objectives and the blurb stay as they are.
- **Steps:**
  - the intro;
  - the word cards, each with its example;
  - read aloud;
  - a 3-question quiz;
  - match the pairs (3).
- **The quiz's wrong options** come from the lesson, then from the pronouns topic: I, you, we, this, these, that.
- **No "spell it out" step:** each word is two letters, and the generator needs 3–6.

**`a1-describing`**
- **Status:** `planned` becomes `available`.
- **Words:** `lex:adj-16` كَرِيم and `lex:adj-17` صَادِق join the objectives, for four words in all.
- **Blurb:** "Easy, difficult, generous and truthful: four adjectives for describing a task or a person." It loses "In development."
- **Steps:**
  - the intro, the word cards and read aloud;
  - a 4-question quiz;
  - match the pairs (4);
  - spell سَهْل.

**Grading:** each word is graded at most three times in its lesson (quiz, match, spelling), under the limit of four.

### 5.2 The example sentences (`content/lexemes.json`)

| Word | Example now | New Arabic | Transliteration | English | Lint's domain |
|---|---|---|---|---|---|
| `lex:pro-01` هُوَ | none | هُوَ مُوَظَّفٌ فِي بَنْك. | huwa muwaẓẓafun fī bank | He is an employee at a bank. | work, services |
| `lex:pro-02` هِيَ | none | هِيَ طَبِيبَةٌ فِي الْمُسْتَشْفَى. | hiya ṭabībatun fī l-mustashfā | She is a doctor at the hospital. | services |
| `lex:pro-03` هُمْ | none | هُمْ فِي السُّوقِ الْآن. | hum fī s-sūqi l-ān | They are at the market now. | none |
| `lex:adj-10` سَهْل | none | الْعَمَلُ الْيَوْمَ سَهْل. | al-ʿamalu l-yawma sahl | Work is easy today. | work |
| `lex:adj-11` صَعْب | هَذَا الدَّرْسُ صَعْب. (This lesson is difficult.) | الْعَمَلُ فِي الْمَطَارِ صَعْب. | al-ʿamalu fī l-maṭāri ṣaʿb | Working at the airport is difficult. | work, travel |

كَرِيم and صَادِق keep their examples: رَجُلٌ كَرِيمٌ. ("A generous man.") and صَدِيقٌ صَادِقٌ. ("A truthful friend.").

**Why these sentences:**
- **Tasks, not places:** سَهْل and صَعْب describe a task, not a place or a vehicle (policy C2), so both subjects are work. The first draft for صَعْب, هَذَا الطَّرِيقُ صَعْب ("This road is difficult"), failed C2 in the trial run.
- **No repeats:**
  - "The road to the airport is …" was avoided, because `lex:trn-01`'s example already uses it.
  - هُوَ مُهَنْدِسٌ is already an A1 sentence, so هُوَ goes with a bank employee.
- **No watch words:** no school words, no كَبِير, and no جَدِيد, which is on the lint's A1 watch list at 5.2%.
- **A1 words only:** الْأَطْفَال was avoided, because it is not an A1 form.
- **The final word in pause:** the last word drops its ending vowel (waqf), as in the unit's other examples (أَنَا مِنْ مَدِينَةٍ جَمِيلَة.).
- **Their own transliteration:** each new example has its own `translit`. Only 2 of A1's example sentences have one today. Without it, the word card shows the word's own transliteration after the sentence (§11).

### 5.3 Where the old sentence appears

- `lex:adj-11`.
- `index.html`'s audio manifest, as `sentences/adj-11-ex`. The manifest is regenerated by `npm run audio:manifest` before AI audio is generated (M15.6). `AI_VOICE_ENABLED` is `false`, so the device voice reads the new sentence. As in M28-B17's phases, the manifest is left for that step.

## 6. Tests

**The changed check.** "M24.1: planned content shows 'In development' with no Start button (Editorials & Essays, He, She, They)" uses `a1-pronouns` as its planned lesson. Once it is built, no lesson in the curriculum is `planned`: only C1–C2 units are, plus A0's preview lesson. The check will:
- add one planned lesson to the page's own copy of the curriculum, in that page only, in `a1-u3`, with a title no real lesson has;
- clear the search index so it is rebuilt;
- assert the same three things as now: "In development", no buttons, and ranked below openable results.

The planned-unit half (`c1-u2`) stays as it is. The check keeps its strength and no longer depends on real content staying unbuilt.

**The new check.** It confirms that:
- both lessons are `available`;
- `a1-describing` has four objectives, a 4-question quiz and a spelling step;
- `a1-pronouns` has a 3-question quiz;
- each of the five new examples shows its own transliteration on its word card.

The existing full walk already takes every available lesson to completion.

**No change needed:**
- `tools/lint-fixtures.js` names `a1-describing` in its own list of known ids, so it is unaffected.
- In `content/search-terms.json`, "pronoun" and "adjective" already point at these lessons. After the build, those search results open them.

## 7. What learners notice

- **A finished unit reopens.** A learner who finished `a1-u3` will see 15 / 17. The unit is no longer "done", and the Learn tab's "A good place to pick up" can point back to Everyday Words. Nothing locks: a prerequisite only adds a "builds on:" note.
- **Stored data doesn't change:**
  - a planned lesson has no Start or Mark complete button, so no one can have started or completed these two;
  - the ids stay the same;
  - the storage key isn't bumped.
- **Flashcards:** a learner placed above A1 gets A0–A1 lesson words added to their deck. The seven words now join it, because the deck is worked out from the curriculum.
- **Signed in:** completing a lesson syncs as before.

**Trial run** (the five sentences put into `content/lexemes.json`, measured, then reverted):

| | A1 sentences | Cluster | Childish | Hard collocations | Warnings |
|---|---|---|---|---|---|
| Now | 248 | 0.0% | 0.0% | 0 | — |
| After | 252 | 0.0% | 0.0% | 0 | none new; جَدِيد stays at 13 sentences (5.2%) |

## 8. Invariants

- `buildAudioControl()`, `playArabicAudio()` and `speakText()` are not touched.
- The signed-out path makes no runtime fetch.
- Schemas: additive only. `example.translit` already exists in the lexeme schema.
- The Quranic track: there are no verses. كَرِيم and صَادِق, tagged `both`, keep their examples.
- The register ratchets: A1 stays under its cap, at 0.0%.
- Generated tables in `index.html` are never hand-edited. Edit `content/*.json`, then run `npm run content:write`.

## 9. Acceptance criteria

- [x] `a1-pronouns` and `a1-describing` are `available`. `a1-describing` has four objectives and the new blurb.
- [x] The five examples are as in §5.2, after the AI check.
- [x] The QA check is changed as in §6, and the new check is added.
- [x] `npm run content:check` is clean, with the register lint at A1 0.0% / 0.0% / 0.
- [x] `npm run qa`: every check passes (314 / 314).
- [x] `node tools/a11y-audit.js` is clean.
- [x] `node tools/lint-fixtures.js` passes.
- [x] `node tools/signed-out-diff.js` is byte-identical to `origin/main`.
- [x] The AI check of the new Arabic and English is done (two flags, both resolved: §12 and the C2 trial run in §5.2), and the PR lists each flag and how it was resolved.
- [x] `CLAUDE.md` says 164 → 166 lessons, `ROADMAP.md` has the row, and this doc has its status.

## 10. Decisions to confirm

| # | Question | Recommended | Not recommended |
|---|---|---|---|
| 1 | Which words "Describing Things" teaches | سَهْل, صَعْب, كَرِيم, صَادِق: the four A1 adjectives no lesson teaches. Four words give the lesson a quiz. | Keep two words, and the lesson has no graded check. Or add A0 adjectives such as كَبِير and صَغِير. They are A0, and كَبِير was a watch word until recently. |
| 2 | Which words "He, She, They" teaches | هُوَ, هِيَ, هُمْ, as planned | Add هُنَّ (they, feminine) as a new A1 lexeme. A1 has no feminine-plural forms anywhere else. |
| 3 | The five example sentences | As in §5.2 | Other wording, if it passes the lint and uses A0–A1 words |
| 4 | A transliteration for each new example | Yes, so each card shows the sentence's own transliteration | Leave it out, like most A1 examples, so the card shows the word's transliteration |
| 5 | The changed QA check | A planned fixture lesson inside the check's own page | Test only the planned unit. That drops the lesson half of the check, which is weaker. |

## 11. Follow-ups found while planning

- **Word cards show the word's transliteration after a sentence.** When an example has no `translit` of its own, `generateLessonSteps()` passes the word's (`l.example.translit || l.translit`). The card then shows, for example, "أَنَا مِنْ مَدِينَةٍ جَمِيلَة. (anā) — I am from a beautiful city." 216 of the 573 lexeme examples have no `translit`. There are two ways to fix it:
  - a content batch that adds a transliteration to each of them;
  - a one-line change that shows none when the example has none.

  Neither is in this batch.

  **Fixed after the merge, by the one-line change** (branch `claude/example-translit-fix`): a sentence now shows its own `translit` or none, and the word's transliteration stays on the card beside the word. Measured on 2026-12-29, 139 of the 144 sentences on generated word cards had no `translit` of their own. All of them are A1, in 17 lessons, and before the fix they showed the word's transliteration. A QA check ("Word cards: an example sentence shows its own transliteration or none…") covers every generated lesson, plus the أَحْمَر card in "Colours" on screen. Merged via PR #151 (2026-12-30).

  **Then the content batch** (branch `claude/a1-example-translit`): every sentence a learner sees on a word card now has its own `translit`. That is 140 sentences: the 139 on generated cards (133 A1 lexemes, 6 A0) and the فَهِمَ card in "Verbs: Speaking, Hearing & Understanding". They follow the existing examples' style:
  - the article is elided after a vowel ("fī l-madīnah", "s-sūqi");
  - the case ending is written as the Arabic shows it;
  - "?" and "," are kept, and the final full stop is dropped;
  - "wa-" and "bi-" take a hyphen;
  - a word form matches its card ("bikam", "liʾanna", "burtuqāliyy", "ṣaḥḥī");
  - a sentence-final ة is "-ah", as on the word cards;
  - a waṣl alif after a vowel is elided, as in the existing "tadhakkartu smahu".

  The QA check now also requires every generated card's sentence to have a transliteration of its own. The other 75 examples without one aren't shown on any card.
- **M28-B17's leftovers stay as they are:**
  - the A1 watch on جَدِيد (5.2%);
  - A2's "book" and "library" word warnings, from `a2-u3`'s root families;
  - the `a2-dual-daily-verbs` Quranic distractor;
  - the soft C12 warning on `lex:peo-22`'s أَخِي صَغِير ("a person who is 'big' or 'small'").

## 12. Built differently: quiz options filtered by level (2026-12-29)

**The flag.** The AI check of the batch found one quiz that could have two right answers. A generated quiz takes its wrong options from the lesson's own words, then from the target word's topic at any level. For صَادِق ("truthful"), the topic offers صَحِيح (`lex:nws-34`, B2, "true, correct"). Dictionaries list "true" among صَادِق's meanings, so the learner could defend either answer. It would have come up in about 1 quiz in 14.

**The choice.** The user chose to filter by level (2026-12-29). The other option was to leave it and note the flag.

**The change.** In `generateLessonSteps()`, a topic word above the lesson's level is no longer a wrong option. The lesson's own words are unchanged. It is a single condition in the quiz's topic filter, and the protected audio code is not touched.

**Its reach.**
- It changes the wrong-option pools of 155 words across all 20 generated lessons. Each loses only the words above its lesson's level.
- Before, an A1 quiz could offer a B2 gloss such as "programme (on the radio or TV)" or "problem".
- Every question keeps three wrong options: the smallest filtered pool has 7 words (`a1-weather`, حَارّ).

**The test.** The M28-B18 QA check now also:
- generates every generated lesson's quiz four times, and asserts that each wrong option is a word at or below the lesson's level and that each question has four options;
- generates "Describing Things" 40 times, and asserts that "true, correct" is never offered for صَادِق.

With the filter taken out, the check fails, naming A1 quizzes that offered B2 glosses.

