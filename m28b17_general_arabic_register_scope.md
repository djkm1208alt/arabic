# M28-B17 — General Arabic register and domains: the policy, its lint, the audit and the first rewrite

**Status:** ✅ done. The batch merged via PR #123, 2026-12-24 (main d303a86); the ten rewrite phases of the audit plan followed, the last merged via PR #147, 2026-12-29 (main ce07d2c). The user asked for this batch and its four deliverables in one request, so this scope is written up with the build, not before it.
**Parent:** [ROADMAP.md](ROADMAP.md) M28. It runs before M29, so M29's translations key on the rewritten English.
**Policy:** [general_arabic_register_and_domains.md](general_arabic_register_and_domains.md). **Audit and plan:** [docs/general-arabic-register-audit.md](docs/general-arabic-register-audit.md).

---

## 1. What this is

The grammar progression from A0 to B2 works. The sentences it is taught through do not.

On `main` at `fe0fe11`, about two in five A1 and A2 General sentences were set in a school, a house or a library. The B1 and B2 share was about one in three. The two rows below sum up the A1 and A2 sentences; audit §2 has the detail.
- **Sentences that are not natural MSA:** "the car is easy in the rain", "the girl is big", and "the woman was big" glossed as "old".
- **Children's-book sentences:** "the boy drinks the milk", "the girl is happy".

The learner is an adult with general interests. The app is not on the Play Store yet, so no learner has progress to migrate. This is the cheapest moment to fix the sentences: before launch, and before M29 multiplies every English string into other languages.

This batch does four things:

1. **The policy** (`general_arabic_register_and_domains.md`):
   - CEFR grammar level kept apart from adult register;
   - ten domains in rotation;
   - a seed lexicon of adult MSA lemmas and collocations;
   - the cluster denylist with caps (10%, aiming at 5%);
   - collocation rules C1–C16, each with a bad and a natural example;
   - frequency-list guidance;
   - rules for the English text that M29 will key on.
2. **The lint.** `tools/register-lint.js` reads its machine-readable half from `tools/register-policy.json`. It runs in `npm run content:check`, `content:write`, `content:lint` and `npm run qa`.
   - It flags topic concentration, repeated textbook nouns and three-word frames, childish register, and unnatural collocations.
   - `--review` prints a level's or lesson's sentences with their flags, for the AI check.
3. **The audit.** A0–B2 measured unit by unit, with a prioritized plan for the units still over the cap.
4. **The first rewrite**, keeping every unit's grammar target:
   - A0–A2 in full;
   - B1's `b1-u7` anchors, which later units quote;
   - B2's `b2-u6` General track.

## 2. Scope boundary

**In:** every General Arabic string a learner meets. That means texts, lexeme examples, data lessons, the inline catalog lessons in `index.html`, and the `general` and `both` variants of every exercise.

**Out:**
- **The Quranic track:** `emphasisTag: "quranic"`, `variants.quranic`, `txt:quran-*` and every verse.
- **Verse meanings**, which stay quoted word for word from quran.com (CLAUDE.md "Content provenance").
- **The dead French `fr` fields.**
- **M29.**
- **B1 and B2 units other than `b1-u7` and `b2-u6`:** they are planned as phases 3–8 in the audit (§5 there).

## 3. Architectural decisions

1. **The policy has a prose half and a machine half.** The doc explains each rule and the JSON holds the lists and the numbers. The doc's seed table is generated from the JSON (`--write-seed-table`), and a QA check fails if the two differ.
2. **A ratchet, not a hard cap at once.** Each level has a ceiling in `ratchet.levels`, and going over it is a hard error. A rewritten level sits under the cap. A level not yet rewritten sits at its measured share and may only go down. This lets the lint land before B1 and B2 are rewritten, without letting them get worse.
3. **Qur'an text is never measured.** A General or "both" lesson that quotes a verse is not penalized for the verse's words:
   - a verse quoted whole, and the exercise built on it, is left out;
   - in a mixed sentence, any run of three or more words from a `txt:quran-*` text is taken out before the rest is counted.

   A fixture covers both cases.
4. **A storage-key bump instead of a migration.** 36 text ids were renamed, so a dev device's profile and its IndexedDB events would name objects that are gone. There is no learner data to keep, so there is no migration:
   - `STORAGE_KEY` becomes `learnArabic_progress_v2`;
   - `retireOldProgress()` runs once before `loadProgress()`;
   - if a v1 profile is there, it removes the profile, the backfill flag and the session, and deletes the IndexedDB database;
   - the device ID and the HLC key stay, because they identify the install;
   - it is local only: no request, so the signed-out path still makes no fetch.
5. **`tools/signed-out-diff.js` compares the profile under one name.** It reads each build's own `STORAGE_KEY`, so it still compares this branch's stored data with `main`'s byte for byte.

## 4. Invariants

- `buildAudioControl()` and `playArabicAudio()` are unchanged.
- No runtime fetch on the signed-out path. `retireOldProgress()` only touches local storage.
- `content/*.json` schemas are additive only. The rewrites change values and ids, not fields. The texts that were rewritten gain a `notes` line saying so.
- The Quranic track and every verse are unchanged.
- Each rewritten sentence keeps:
  - its exercise kind and its answer position;
  - its case endings;
  - the word count of any tiled build;
  - exactly one correct option.
- One English per Arabic. Where a rewritten sentence is quoted in several lessons, its `english` is identical in all of them.

## 5. Acceptance criteria

- [x] `general_arabic_register_and_domains.md` covers all six required parts.
- [x] `register-lint.js` and `register-policy.json`, wired into `content:check`, `content:write` and `content:lint`. Fixtures in `tools/lint-fixtures.js` cover the cluster ratchet, childish markers, hard collocations and their allow-list, a lexeme's own word, the Quranic tag and quoted verses.
- [x] A QA check that the register lint is clean and that the doc's seed table matches the JSON.
- [x] The audit, with a baseline, the findings and a prioritized plan.
- [x] A0, A1 and A2 under the 10% cap (now 0.0%, 0.0% and 6.1%), with no childish markers and no hard collocations at any level.
- [x] `b1-u7`: from 54% to 16%. `b2-u6`: from 37% to 24%. B2's 5 hard collocations: now 0.
- [x] Ratchets lowered to the measured shares.
- [x] The storage key bumped, with a QA check that a v1 profile is cleared on load.
- [x] `npm run content:check` and `node tools/build-audio-manifest.js --check` clean; `node tools/lint-fixtures.js` passes.
- [x] `npm run qa`: 311/311 (2026-12-24, with 2 new checks). The register checks and the walk of the one lesson edited after the full run passed again on the final tree.
- [x] `node tools/a11y-audit.js`: clean.
- [x] `node tools/signed-out-diff.js`: byte-identical to `origin/main`, with the progress profile compared under each build's own key.
- [x] The AI check of the batch's new Arabic and English (policy §8, step 5).
  - **Fixed:**
    - the two-right-answers distractor in `a2-dual-daily-verbs`;
    - a raw grammar id shown to learners in `b2-hal-tamyiz-first-look`;
    - 20 stale transliterations;
    - three false-positive C12 warnings: the linter now matches within each Arabic run, and one cloze fragment is allow-listed with its reason.
  - **Reported and left as is:**
    - the Quranic distractor in `a2-dual-daily-verbs`;
    - five `b1-u2` gloss mismatches that were already on `main`, which go to audit phase 6.

## 6. Follow-ups

- **Phases 3–10 of the audit plan** (§5 there), all done: `b2-u4` first, then `b1-u6`, `b1-u4`, `b2-u5` with `b1-u2`, `b1-u5` with `b1-u1` and `b1-u3`, a polish of `b2-u1`–`b2-u3`, then `b2-u6` and `b1-u7`. Each phase is one batch that lowers its ratchet.
  - **Phase 3 (`b2-u4`) is done:** merged via PR #126 (2026-12-25, main b922415). B2 went from 25.8% to 17.4%, and its ratchet from 25.9% to 17.5%.
  - **Phase 4 (`b1-u6`) is done:** merged via PR #137 (2026-12-27, main a077f72). B1 went from 24.6% to 17.8%.
  - **Phase 5 (`b1-u4`) is done:** merged via PR #140 (2026-12-27, main e1c7144). B1 went from 17.8% to 15.3%, and its ratchet to 15.3%.
  - **Phase 6 (`b2-u5` with `b1-u2`) is done:** merged via PR #141 (2026-12-28, main 03a4cf4). B1 went from 15.3% to 10.5% and B2 from 17.1% to 11.8%, and their ratchets to 10.5% and 11.8%. It also aligned the five `b1-u2` gloss mismatches listed in §5.
  - **Phase 7, first unit (`b1-u1`), is done:** merged via PR #142 (2026-12-28, main e149f32). B1 went from 10.5% to 8.2% (childish 1.0% → 0.6%), and its ratchet to 8.2% / 0.7%.
  - **Phase 7, second unit (`b1-u5`), is done:** merged via PR #143 (2026-12-28, main 79f0935). B1 went from 8.2% to 4.9% (childish 0.6% → 0.3%), under the 5% aim, and its ratchet to 4.9% / 0.3%.
  - **Phase 7, third unit (`b1-u3`), is done:** merged via PR #144 (2026-12-28, main 27b6c55). B1 went from 4.9% to 3.5% (childish stays at 0.3%), and its ratchet to 3.5% / 0.3%. `b1-u3` keeps a 7% floor from the ع-ل-م and ك-ت-ب families it teaches. Phase 7 is complete.
  - **Phase 8 (`b2-u1`–`b2-u3`) is done:** merged via PR #145 (2026-12-28, main 747e023). B2 went from 11.8% to 7.9% (childish 0.5% → 0.2%), under the 10% cap, and its ratchet to 7.9% / 0.2%. The three units are at 0%. B1 is marked `rewritten: true`.
  - **Phase 9 (`b2-u6`) is done:** merged via PR #146 (2026-12-28, main 9e655b9), audit §5. The city library is now the city clinic, and the incidental school and book lines changed. The paper-book debate and "the office is close to home" stay, by the user's choice. `b2-u6` went from 26% to 11%, and B2 from 7.9% to 4.2%, under the 5% aim. B2's ratchet is 4.2% / 0.2%, and B2 is marked `rewritten: true`.
  - **Phase 10 (`b1-u7`) is done:** merged via PR #147 (2026-12-29, main ce07d2c), audit §5. The unit's six role example sentences and its single questions are rewritten, with every word keeping its kind and role, and two stale mentions of الطُّلَّابُ are fixed. هُوَ فِي الْبَيْتِ is now هُوَ فِي الْعَمَلِ, by the user's choice. `b1-u7` went from 16.5% to 1%, and B1 from 3.5% to 1.7%, with its childish share from 0.3% to 0.0%. B1's ratchet is 1.7% / 0.0%. Only `b2-u6` (11%, the paper-book debate, kept) stays above 10%.
  - **The plan is complete** (2026-12-29). Every level is under the 10% cap and the 5% aim: A0 0.0%, A1 0.0%, A2 4.6%, B1 1.7%, B2 4.2%. A0–A2 were measured again that day; the 6.1% first written here for A2 was its 2026-12-24 share (audit §4). B1's and B2's ratchets sit at their measured shares. A0–A2's stay at the caps that phases 1–2 set (5%, 5%, 6.5%).
- **`a2-dual-daily-verbs`, Quranic variant:** its distractor يَسْمَعُ may also be a correct answer. It is reported and left alone here, because this batch does not touch the Quranic track.
- **A2's word warnings** (audit §4): "book" and "library" are each in 3.6% of A2 sentences, against a 3% cap per word. Both come from the ك-ت-ب family in `a2-u3`, which stays as the grammar target. A2 itself is at 4.6%, under the 5% aim.
- **A1 adjective warning** (audit §4): جَدِيد is in 5.2% of A1 sentences, against a 5% watch level (كَبِير is down to 4.0%). It is advisory; the next A1 batch should vary its adjectives.
