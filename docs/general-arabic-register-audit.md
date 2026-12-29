# General Arabic register audit, A0–B2, and the rewrite plan

**Milestone:** M28-B17 ([m28b17_general_arabic_register_scope.md](../m28b17_general_arabic_register_scope.md)).
**Policy it measures against:** [general_arabic_register_and_domains.md](../general_arabic_register_and_domains.md), with `tools/register-policy.json`.
**Measured:** 2026-12-24, with `node tools/register-lint.js --report`. The baseline is `main` at `fe0fe11`, measured with the same linter as the "now" columns, so the two compare like for like.

---

## 1. What is measured

Every General Arabic string a learner meets: texts, lexeme examples, data lessons (`content/lessons/*.json`), the inline catalog lessons in `index.html`, and the `general` and `both` variants of every exercise. A sentence counts once per level, however many lessons quote it. Single words don't count toward the shares.

Four things are left out:
- the Quranic track: `emphasisTag: "quranic"`, `variants.quranic` and `txt:quran-*`;
- Qur'an text quoted in a General or "both" lesson, and the exercises built on it;
- the dead French `fr` fields;
- a lexeme's example sentence when the only listed word in it is the lexeme's own.

Each sentence gets four flags:

| Flag | What it marks |
|---|---|
| Cluster | A word from the school/home/football list: مَدْرَسَة, طَالِب, مُعَلِّم, وَاجِب, اِمْتِحَان, كِتَاب, قَلَم, دَفْتَر, بَيْت/مَنْزِل, مَكْتَبَة, كُرَة, مَلْعَب, مُبَارَاة, لَاعِب. |
| Childish | A children's-book marker: the boy/the girl as the narrator, toys, sweets, playing. |
| Domain | Which of the ten adult domains the sentence touches. |
| Collocation | Breaks one of rules C1–C16 (policy §6). |

## 2. Baseline: `main` at fe0fe11

| Level | General sentences | Cluster | Childish | No adult domain | Hard collocations |
|---|---|---|---|---|---|
| A0 | 22 | 13.6% | 0.0% | 68.2% | 0 |
| A1 | 138 | **38.4%** | 2.2% | 52.2% | 0 |
| A2 | 149 | **43.0%** | 4.0% | 42.3% | 0 |
| B1 | 1346 | **30.8%** | 1.9% | 52.5% | 0 |
| B2 | 915 | **31.3%** | 0.9% | 44.6% | **5** |

The A1 and A2 sentences that did touch an adult domain clustered in two or three domains. A1 had 3 work sentences and none in tech, civic or culture. A2 had 2 in work and none in health or culture.

### Findings

1. **One cluster carries the early levels.** At A1 and A2 about two sentences in five are set in a school, a house or a library. Among A1 cluster words, كِتَاب ("book") was in 21 sentences and بَيْت ("house") in 17. The first grammar of the course was taught almost entirely through them:
   - "this is a book";
   - "my house is big";
   - "the student's pen";
   - "the girl is happy".
2. **Sentences that are not natural MSA.** Collocation rule C12 says a person is not "big" or "small"; age takes كَبِير فِي السِّنِّ or مُسِنّ. It flagged seven places. Four of them were real:
   - `txt:gram-gender-bint`: الْبِنْتُ كَبِيرَةٌ, glossed "the girl is big";
   - `txt:gram-kana-fem`: كَانَتِ الْمَرْأَةُ كَبِيرَةً, glossed "the woman was old";
   - the inline `grammar-intro` lesson, twice.

   The other three were false positives:
   - **b1-role-recognition and b2-case-system-first-look:** each prompt names الرَّجُلِ and كَبِيرٌ with English between them. The linter now matches collocations inside each Arabic run, not across English text, and a fixture covers it.
   - **b1-relative-clauses-checkpoint:** a cloze fragment, "… أَبِي كَبِيرَةٌ", where كَبِيرَةٌ describes the car. It is allow-listed in `content/_lint-allow.json`, with the reason.

   The five hard collocations at B2 were all in `b2-argument-other-side`. Its concession sentence was "صَحِيحٌ أَنَّ السَّيَّارَةَ سَهْلَةٌ فِي الْمَطَرِ" ("the car is easy in the rain"), and the lesson quoted it in five places.
3. **The B1 anchor sentences.** `b1-u7` (Grammatical Roles) had 54% cluster sentences and 14 childish ones, more than any other unit: "the boy drinks the milk", "the student read the teacher's book", "the boy opened the house door". These are anchors: later lessons quote them ("From b1-u7: …"), and `b2-u1` reuses them with the cases added. Every one of their mistakes appeared again further on.
4. **Repeated frames.** B1 has the same three-word openings in many sentences:
   - ذَهَبْنَا إِلَى الْحَدِيقَةِ in 9;
   - كَانَ الطَّقْسُ بَارِدًا in 8;
   - قَالَ الْمُعَلِّمُ إِنَّ and إِنَّ الدَّرْسَ سَهْلٌ in 6 each.

   B2 news repeats إِنَّ الدُّخُولَ مَجَّانِيٌّ (12) and وَفِي أَخْبَارِ الطَّقْسِ (11).
5. **A bug found in passing.** In `a2-dual-daily-verbs`, the general variant's distractor يَكْتُبُ was also a correct answer. It is fixed in this batch (it is now كَتَبَ).

   The Quranic variant of the same step offers يَسْمَعُ as a distractor in a way that may also be correct. It is reported here and left alone, because this batch does not touch the Quranic track.

## 3. What M28-B17 rewrote

Every rewrite keeps the unit's grammar target, so the exercise kinds, the answer positions, the cases and the word counts of tiled builds all stay as they were. Each one changes the sentence everywhere it is quoted:
- the text and its `parse` words;
- every lesson copy (`sentenceHtml` with its `<mark>`, `audioText`, options);
- each copy's `translit` and `english`;
- any explanation or grammar rule that names the old words.

36 text ids were renamed because their names described the old sentence (`txt:role-i-am-student` → `txt:role-i-am-engineer`). Another 52 texts were reworded under their old ids, and 14 lexeme examples were rewritten.

**Phase 1: A0–A2.** Each change below replaces school/home sentences with ones set in an office, a station, a bank, a hotel, a pharmacy, a phone or a train:
- the A1 and A2 grammar texts: gender, the nominal sentence, demonstratives, possessives, negation, كَانَ, iḍāfa, numbers and prices;
- the dual-track drill lessons;
- the reading paragraphs and greetings dialogues;
- the inline catalog lessons in `index.html` (`grammar-intro`, `a1-grammar-*`, `a1-daily-verbs`, `a2-*`);
- the curriculum objective `sch-01` → `wrk-02`.

The C12 sentences became natural ones:
- الشَّرِكَةُ كَبِيرَةٌ for الْبِنْتُ كَبِيرَةٌ;
- كَانَتِ الْقَهْوَةُ لَذِيذَةً for كَانَتِ الْمَرْأَةُ كَبِيرَةً.

**Phase 2a: B2 `b2-u6` (Argumentative Writing), General track.**
- The position is now walking to work.
- The concession is now صَحِيحٌ أَنَّ السَّيَّارَةَ أَفْضَلُ فِي الْمَطَرِ، لٰكِنَّ الْمَكْتَبَ قَرِيبٌ مِنَ الْبَيْتِ, which also removes the five hard collocations.
- The formal letter is now to the city library's director, about Saturday opening for people who work until the evening.
- The summary lesson now argues about "people", not "students".
- The paper-book debate stays. It is an adult culture/media topic.

**Phase 2b: B1 `b1-u7` (Grammatical Roles), the anchors.** The 13 anchor sentences now read:

| Was | Now |
|---|---|
| فِي الْبَيْتِ رَجُلٌ | فِي الْمَكْتَبِ رَجُلٌ |
| الطَّالِبُ فِي الْمَكْتَبَةِ | الطَّبِيبُ فِي الْمُسْتَشْفَى |
| الْمُعَلِّمُ يَكْتُبُ الدَّرْسَ | الْمُوَظَّفُ يَكْتُبُ الرِّسَالَةَ |
| أَنَا طَالِبٌ | أَنَا مُهَنْدِسٌ |
| كِتَابُهُ جَدِيدٌ | هَاتِفُهُ جَدِيدٌ |
| الْكِتَابُ الَّذِي قَرَأْتُهُ أَمْسِ جَمِيلٌ | الْمَقَالُ الَّذِي قَرَأْتُهُ أَمْسِ مُفِيدٌ |
| بَابُ بَيْتِ جَدِّي جَدِيدٌ | بَابُ سَيَّارَةِ جَدِّي جَدِيدٌ |
| فَتَحَ الْوَلَدُ بَابَ الْبَيْتِ | فَتَحَ الرَّجُلُ بَابَ الْمَكْتَبِ |
| كَتَبَ الطُّلَّابُ الدَّرْسَ / الطُّلَّابُ كَتَبُوا الدَّرْسَ | كَتَبَ الزُّمَلَاءُ الرِّسَالَةَ / الزُّمَلَاءُ كَتَبُوا الرِّسَالَةَ |
| يَشْرَبُ الْوَلَدُ الْحَلِيبَ | يَشْرَبُ الرَّجُلُ الْقَهْوَةَ |
| يُعَلِّمُ الْمُعَلِّمُ الطُّلَّابَ الْعَرَبِيَّةَ | تُعَلِّمُ الْأُمُّ الْأَطْفَالَ الْعَرَبِيَّةَ |
| قَرَأَ الطَّالِبُ كِتَابَ الْمُعَلِّمِ | قَرَأَ الرَّجُلُ رِسَالَةَ الطَّبِيبِ |

The new nouns take the same endings as the old ones. الزُّمَلَاءُ is a definite broken plural, as الطُّلَّابُ was, so كَتَبُوا still agrees and the case labels are unchanged. Two things were kept on purpose:
- the verse "…أَنْزَلَ عَلَى عَبْدِهِ الْكِتَابَ";
- دَخَلَ الطُّلَّابُ ثُمَّ جَلَسُوا, a sequence sentence where the students are the natural subject.

**Engine and tools**

| Area | Change |
|---|---|
| Linter | `tools/register-lint.js` runs inside `content:check`, `content:write` and `npm run qa`, from `tools/register-policy.json`. |
| Ratchets | Lowered: A0 and A1 to 5%, A2 to 6.5%, B1 to 24.7%, B2 to 25.9%. |
| Storage | The progress key moves to `learnArabic_progress_v2`, because the text ids changed. A device still holding a v1 profile clears it once on load, with its IndexedDB events and its session, and starts fresh. No request is made. |
| QA | Two new checks: the register lint, and the v1 reset. |

## 4. Now

| Level | General sentences | Cluster | Childish | No adult domain | Hard collocations |
|---|---|---|---|---|---|
| A0 | 28 | 0.0% | 0.0% | 82.1% | 0 |
| A1 | 248 | **0.0%** | 0.0% | 65.3% | 0 |
| A2 | 195 | **4.6%** | 0.0% | 35.9% | 0 |
| B1 | 1431 | **1.7%** | 0.0% | 51.9% | 0 |
| B2 | 930 | **4.2%** | 0.2% | 45.8% | 0 |

Domain coverage changed as follows:
- A1 went from 3 work sentences and none in tech to 18 in work, 5 in tech, 9 in transport and 7 in health.
- A2 went from 2 in work to 37, and from none in health to 7.
- B1 went from 49 to 84 in work, and from 23 to 51 in tech.
- B2, after phase 3, went from 3 to 14 in transport, from 79 to 117 in health, from 10 to 19 in money and from 87 to 99 in civic.
- B1, after phase 4, went from 84 to 148 in work and from 51 to 74 in tech, and now also carries health (70), travel (65), civic (58), environment (56) and culture (50).
- B1, after phase 5, went from 148 to 159 in work, from 74 to 78 in tech and from 65 to 71 in travel.
- After phase 6, B1 went from 159 to 192 in work, from 71 to 94 in travel and from 51 to 59 in transport. B2 went from 118 to 136 in work, from 120 to 129 in health and from 14 to 23 in travel.
- B1, after phase 7's `b1-u1`, went from 192 to 207 in work, from 78 to 85 in tech and from 60 to 65 in civic; its childish share fell from 1.0% to 0.6%.
- B1, after phase 7's `b1-u5`, went from 207 to 225 in work, from 94 to 103 in travel, from 85 to 90 in tech and from 79 to 83 in health; its childish share fell from 0.6% to 0.3%.
- B1, after phase 7's `b1-u3`, went from 225 to 233 in work, from 103 to 106 in travel and from 65 to 67 in civic; its childish share stays at 0.3%.
- B2, after phase 8, went from 136 to 162 in work and from 129 to 131 in health; its childish share fell from 0.5% to 0.2%. It has 931 unique sentences, not 934: the lint counts unique sentences, and three rewritten ones now match sentences that were already there.
- B2, after phase 9, went from 131 to 155 in health, from 24 to 31 in tech and from 73 to 76 in services. It has 930 unique sentences, not 931: the position drill and the summary drill now share أَرَى أَنَّ الْعِيَادَةَ مُفِيدَةٌ لِلْحَيِّ.
- B1, after phase 10, went from 233 to 250 in work, from 83 to 90 in health and from 90 to 94 in tech; its childish share fell from 0.3% to 0.0%. It has 1431 unique sentences, not 1433: two rewritten sentences now match sentences that were already there.

A0's "no domain" share is high because A0 teaches sounds and first words, not situations (policy §4).

A0–A2 were measured again on 2026-12-29, with the same linter. The rows above used to show the 2026-12-24 numbers (A0 22 sentences, A1 137, A2 148 at 6.1%). A2's 9 flagged sentences are the same as on 2026-12-24. Only the total grew, as the lexeme batches merged since then added example sentences, so A2's share fell from 6.1% to 4.6%. This section used to name two library sentences in `a2-u6` as a source; that was wrong. `a2-u6`'s one flagged line is the pen dialogue below.

A2's remaining 4.6% is 9 of its 195 sentences:
- 8 explain the root families that `a2-u3` (Root & Pattern) teaches, in its lessons and its grammar rule. The unit teaches the root ك-ت-ب through كِتَاب, مَكْتَبَة and مَكْتَب, and the root د-ر-س through دَرْس and مَدْرَسَة. The root family is the grammar target, and later units build on that root (`b1-u3`'s مَكْتُوب / مَكْتَب, the 2:282 nudge).
- 1 is the dialogue line هَلْ عِنْدَكَ قَلَمٌ؟ ("Do you have a pen?") in `a2-shopping-routine` (`txt:read-dlg-permission`), an adult exchange.

The lint also warns that "book" and "library" are each in 7 of A2's 195 sentences (3.6%), against a 3% cap per word. Both come from the `a2-u3` root family.

Warning left at A1: جَدِيد is in 13 of 248 sentences (5.2%), against a 5% watch level. كَبِير is down to 4.0%. The warning is advisory, and the next A1 touch should vary its adjectives (قَرِيب, بَعِيد, مَشْغُول, رَخِيص, مُتَأَخِّر).

### Per unit, B1 and B2 (cluster share of the unit's unique sentences)

| Unit | Baseline | Now | Unit | Baseline | Now |
|---|---|---|---|---|---|
| b1-u1 Derived Forms | 19% | 2% (phase 7) | b2-u1 Case System | 26% | 0% (phase 8) |
| b1-u2 Relative Clauses | 30% | 1% (phase 6) | b2-u2 Passive & Conditionals | 14% | 0% (phase 8) |
| b1-u3 Verbal Nouns | 18% | 7% (phase 7) | b2-u3 Weak Verbs | 9% | 0% (phase 8) |
| b1-u4 Unvowelled Reading | 34% | 1% (phase 5) | b2-u4 Reading the News | **43%** | 6% (phase 3) |
| b1-u5 Standard Speech | 24% | 1% (phase 7) | b2-u5 Broadcast | 25% | 1% (phase 6) |
| b1-u6 Connected Writing | **41%** | 1% (phase 4) | b2-u6 Argumentative Writing | 37% | 11% (phase 9) |
| b1-u7 Grammatical Roles | **54%** | 1% (phase 10) | | | |

Some units moved without being rewritten (b2-u1, b2-u2). They quote the rewritten anchors and grammar texts.

## 5. The rewrite plan for what is left

The order is by how much a unit's sentences are reused and how far they are over the cap. The cap is 10%, with 5% as the aim from B1 up. Each phase is one batch with its own AI check (policy §8), and each lowers its level's ratchet in the same PR.

| Phase | Unit | Why this order | Worst lessons (cluster share now, from `--report`) | What changes |
|---|---|---|---|---|
| **3** ✅ | `b2-u4` Reading the News | The highest share left (43%). The news register is the most adult one in the course, and it is the furthest from it. | b2-news-whole-texts 65%, b2-news-unit-test 54%, b2-news-headlines 50%, b2-news-fact-comment 50%, b2-news-lead 48% | **Done:** merged via PR #126 (2026-12-25, main b922415). The children's library became a children's clinic with opening hours (health); the school reading competition became the city newspaper's writing competition, won by a doctor (culture, health); the rain now closes the train stations, not the schools (environment, transport); the old-book market became a fruit and vegetable market (money); the university contest became a company's running race (work); the new-school headline became a new pharmacy (services). The park story stays. One library item stays: the headline اِفْتِتَاحُ مَكْتَبَةٍ جَدِيدَةٍ فِي الْجَامِعَةِ. The إِنَّ الدُّخُولَ مَجَّانِيٌّ frame is left once, in the park story; the short reported-speech example is now أَكَّدَ الْمُدِيرُ أَنَّ الْخُضَارَ رَخِيصَةٌ. The وَفِي أَخْبَارِ الطَّقْسِ frame is not in `b2-u4` but in `b2-u5`'s bulletins, so it moves to phase 6. Every text id is kept, so the storage key is unchanged. One new word: عِيَادَة (`lex:nws-38`). `b2-u4` went from 48% to 6% by the lint's own unit count (43% in the table above), and B2 from 25.8% to 17.4%; the ratchet is lowered to 17.5%. |
| **4** ✅ | `b1-u6` Connected Writing | 37%, and its paragraphs are the model texts learners copy. | b1-writing-sequence 59%, b1-dual-writing 58%, b1-writing-pointing-back 45%, b1-writing-cause-contrast 43%, b1-writing-message 41%, b1-writing-checkpoint 36% | **Done:** the sequence, description, message, checkpoint and unit-test texts moved to adult settings — a message and the reply to it (قَرَأْتُ الرِّسَالَةَ … أَكْتُبُ الرَّدَّ), a friend who is an engineer at a company, a cold office, a lunch break (bank, restaurant), an employee's errands (bank, train ticket), a delayed train, a bag of groceries, old buildings, visitors arriving. The sister becomes a doctor, the new device a phone, and the general pronoun drill thanks someone for a parcel, not a book. Breaks ذَهَبْنَا إِلَى الْحَدِيقَةِ (now رَجَعْنَا إِلَى الْمَكْتَبِ / نَمْشِي إِلَى الْعَمَلِ) and كَانَ الطَّقْسُ بَارِدًا (now كَانَ الْمَكْتَبُ بَارِدًا). Every linker (فَـ, ثُمَّ, أَوَّلًا…أَخِيرًا, لِأَنَّ, لِذَلِكَ, لَكِنْ, لٰكِنَّ), every grammar target, tile count and answer key is kept, and the whole Quranic/mosque track is left as it is — the mosque message and its description, the قريش and verse passages, the جَزَاكَ اللَّهُ … الْكِتَابِ thank-you on the Quranic track. One sentence is kept on purpose: دَخَلَ الطُّلَّابُ ثُمَّ جَلَسُوا, the canonical plural-verb example (so pointing-back reads 9.1%). Every other b1-u6 writing lesson is now 0.0% cluster. B1 went from 24.6% to 17.8% (childish 1.2% to 1.1%); the ratchet is lowered to 17.8% / 1.1%. No new words; English kept as an M29 key. |
| **5** ✅ | `b1-u4` Unvowelled Reading | 34%. Its real texts should be signs and notices an adult reads. | b1-unvowelled-aloud 83%, b1-dual-unvowelled-reading 50%, b1-unvowelled-one-spelling 45%, b1-unvowelled-patterns 42%, b1-unvowelled-unit-test 38% | **Done:** the student reading a book in the library became an employee reading a report at the office (الْمُوَظَّفُ يَقْرَأُ تَقْرِيرًا جَدِيدًا); the open library a pharmacy; the teacher in the office a nurse; the student busy with an exam a manager busy with a meeting (still مَفْعُول and اِفْتِعَال); the hospital is near the airport, not the school; هٰذَا كِتَابٌ وَذٰلِكَ دَفْتَرٌ became هٰذَا بَنْكٌ وَذٰلِكَ فُنْدُقٌ; the library notice a station closed on Friday; the newspaper item a new museum. The model words for reading at a stop are now مَوْعِدًا → mawʿidā and مَدِينَةٌ → madīnah (were كِتَابًا and مَدْرَسَةٌ), and for the joined article وَالْحَاسُوبُ. درس, علم, عالم, عمل and ذكر stay: they are the grammar target. مُعَلِّم / مُعَلَّم as the doer and done-to pair became مُوَظِّف / مُوَظَّف. دَرَسْتُ الْعَرَبِيَّةَ … وَأَنَا طَالِبٌ became دَرَسْتُ الْعَرَبِيَّةَ لِفَهْمِ الْأَخْبَارِ, which still allows only "studied". Two anchors change outside the unit too: the pharmacy sentence in `b1-dual-participles` and four lexeme examples (`lex:adj-28`, `lex:sch-29`, `lex:sch-30`, `lex:exp-29`). Every item tagged `quranic`, every verse, every text id, every answer position and every one-correct-option are kept. Of the 18 rewritten texts, 12 are tagged `both`, so learners on the Quranic track see the new sentences too. No new lexemes; تَقْرِير and مُدِير have their lexeme entries at B2 (`lex:nws-02`, `lex:nws-07`) and are always glossed here. `b1-u4` went from 34% to 1% (what is left is أَبِي مُدَرِّسٌ فِي جَامِعَةٍ كَبِيرَةٍ: the lint reads bare مدرس, the unit test's new word, as "school"). B1 went from 17.8% to 15.3%, and its ratchet is lowered to 15.3%. **Fixed on the way:** `gr:unvowelled-reading` showed a bare sentence next to the vowels of a different one (left by phase 4); a line in `b1-unvowelled-one-spelling` read طَالِبٌ as "muhandisun"; and "طالب only طَالِب" was not true (طَالَبَ, he demanded, is spelled the same), so the فَاعِل example is now شَارِع. |
| **6** ✅ | `b2-u5` Broadcast, `b1-u2` Relative Clauses | 25% each. The broadcast interview (52%) and report (41%) are set at a school. | b2-broadcast-interview 52%, b2-broadcast-report 41%, b1-longer-sentences-unit-test 60%, b1-relative-clauses-2 50%, b1-inna-sisters 35% | **Done:** relative clauses now describe a patient, a hotel and some cars that were booked, nurses at a hospital and colleagues back from a trip (الْفُنْدُقُ الَّذِي حَجَزْتُهُ رَخِيصٌ). إِنَّ and its sisters run on a manager and a short meeting (قَالَ الْمُدِيرُ إِنَّ الِاجْتِمَاعَ قَصِيرٌ), a holiday, a restaurant kitchen, a hotel room and passengers. The look-alike set is about work (إِنَّ الْعَمَلَ سَهْلٌ / كَانَ الْعَمَلُ سَهْلًا), and the paragraph is an engineer's trip to a museum. In the broadcasts, the new library is a new museum, the rain closes roads instead of schools, a doctor from the clinic speaks instead of a teacher, the interview is with the museum's director, the discussion is about a meeting at the weekend (it was homework), and an engineer wins the short-story competition. So قَالَ الْمُعَلِّمُ إِنَّ and إِنَّ الدَّرْسَ سَهْلٌ are broken, and so is الْبَيْتُ قَدِيمٌ لٰكِنَّ. The interview's guest is a museum director, not one of the three planned jobs, because the questions (opening hours, why, how many, is it free) needed a public place. Every case ending, tile count, answer position, one-correct-option, text id, verse and item tagged `quranic` is kept. Of the 38 rewritten texts, 10 are tagged `both` in the lessons, and the shared bulletin, interview and discussion steps are heard by both. Quoted outside the two units, and changed there too: `b1-roles-kana-inna`, `b2-case-system-second-look`, nine grammar entries, three blurbs and 13 lexeme examples. No new lexemes. Irregular plurals that no lesson has shown (سُيَّاح, مَرْضَى, فَنَادِق, شَوَارِع) were tried and taken out. `b1-u2` went from 28% to 1% and `b2-u5` from 26% to 1% by the lint's unit count (25% each above). B1 went from 15.3% to 10.5% and B2 from 17.1% to 11.8%; the ratchets are lowered to 10.5% and 11.8%. **Kept on purpose:** the مَسْجِد sentences, كَأَنَّكَ فِي بَيْتِكَ (an idiom), the park stories with children in them, the old-book market, and the وَفِي أَخْبَارِ الطَّقْسِ frame, which is the signpost the lesson teaches. Two lessons, the bulletin and the whole programme, stay at 56% civic, because city news is their subject. **Fixed on the way:** rule 5 below (five sentences with two English versions), and three internal notes from an earlier batch that still quoted old wording. |
| **7** (`b1-u1` ✅, `b1-u5` ✅, `b1-u3` ✅) | `b1-u5` Standard Speech, `b1-u1` Derived Forms, `b1-u3` Verbal Nouns | 18–24%. Spread thinly over many lessons. | b1-listening-connected 69% (also 31% childish), b1-derived-forms-vii 67% (also 42% childish), b1-derived-forms-vi 63%, b1-verbal-nouns-reading 56% | Derived-form examples move to adult verbs: تَعَاوَنَ الزُّمَلَاءُ, اِنْقَطَعَ الْإِنْتِرْنِتُ, اِسْتَأْجَرَ شَقَّةً. Each form's pattern stays. **`b1-u1` done**, merged via PR #142 (2026-12-28, main e149f32): the school, homework, pen and boy examples became a brother who teaches Arabic, colleagues who help and cooperate at work, a doctor telling a patient the news, Arabic learned at university, news exchanged between friends, a phone that broke, employees leaving after work, a doctor who bought a car, a friend met in front of the station, the news listened to, and a father up at dawn. Every form's pattern and verb, case-ending class, cloze word count, answer key, objective and the Quranic track are kept. The ع-ل-م family in `b1-derived-forms-root-families` (عِلْم, عَلَّمَ, تَعَلَّمَ, مُعَلِّم) stays: that family is the target, like `a2-u3`'s ك-ت-ب. `b1-u1` went from 25% to 2% by the lint's unit count, and B1 from 10.5% to 8.2% (childish 1.0% → 0.6%); the ratchet is lowered to 8.2% / 0.7%. It also fixes a `gr:fail-maful` pitfall that M28-B17 left half-changed. **`b1-u5` done**, merged via PR #143 (2026-12-28, main 79f0935): going to school became going to work; the library became an office, a station, a hospital or a pharmacy; the book became a message or a car. The article drills now hear the l in ذَهَبَ الْمُهَنْدِسُ and فِي الْفُنْدُقِ (a moon letter each, so the l is still heard), and the possessives are سَيَّارَتُهُمْ, رِسَالَتَهَا and مَكْتَبُنَا. The interview is a journalist with a new employee (مَاذَا تَعْمَلُ؟ — أَعْمَلُ مُهَنْدِسًا), and the report is أَعْلَنَ الْمَتْحَفُ أَمْسِ أَنَّ الْمَعْرِضَ سَيَبْدَأُ الْأُسْبُوعَ الْقَادِمَ; the dictation keeps its four words. Every answer key, option count, word count, objective, text id and the Quranic/mosque track are kept; the one graded change is the "in a hotel" match pair, which now grades فُنْدُق (`lex:pla-09`) instead of بَيْت. The عَالِم / مُعَلِّم contrast in `b1-dual-listening` stays, since the ع-ل-م family is its point. `b1-u5` went from 23% to under 1%, and B1 from 8.2% to 4.9% (childish 0.6% → 0.3%); the ratchet is lowered to 4.9% / 0.3%. **`b1-u3` done**, merged via PR #144 (2026-12-28, main 27b6c55): the students, school, exam and house became colleagues going to work, a trip, a street and a brother tired after work. In the reading, the library text is now a traveller at a hotel whose reception desk is closed, the mosque lesson is given by the imam, and the new student is a new employee at a company. The maṣdar example اِمْتِحَان became اِجْتِمَاع (meeting). The unit's own targets stay: the مُعَلِّم / مُعَلَّم / تَعْلِيم kasra–fatḥa contrast, the مَكْتَب / مَكْتُوب / مَكْتَبَة look-alikes and طَالِب as "one who seeks", which leave `b1-u3` a 7% floor. Every answer key, option count, word and tile count, objective, text id and the Quranic track are kept; the participle drills now pair the participle with words that are not participles (الْعَرَبِيَّةَ, أَخِي), so each keeps one right option. `b1-u3` went from 19% to 7%, and B1 from 4.9% to 3.5% (childish 0.3%); the ratchet is lowered to 3.5% / 0.3%. Phase 7 is complete. |
| **8** ✅ | `b2-u1` Case System, `b2-u2`, `b2-u3` | Already 9–18%. A polish to the 10% cap. | b2-case-system-second-look 50%, b2-naat-atf-nasaq 41%, b2-dual-passive 25% (also 25% childish) | The case-ending tables stay. The example nouns change. **Done**, merged via PR #145 (2026-12-28, main 747e023): the five nouns now go with a manager (أَخُو الْمُدِيرِ طَبِيبٌ, رَأَيْتُ أَبَا الْمُدِيرِ, مَكْتَبُ أَخِي الْمُدِيرِ جَدِيدٌ), and the diptote is مَشْرُوعُ أَصْدِقَاءَ / مَشْرُوعُ الْأَصْدِقَاءِ. The ḥāl, ẓarf and mafʿūl muṭlaq examples are an employee who came sad, an engineer who worked at night and a doctor who did important work. The naʿt example is الْمَكْتَبُ الْكَبِيرُ, the A1 phrase that `gr:naat` points back to, and the ʿaṭf example is قَرَأْتُ التَّقْرِيرَ وَالْعَقْدَ. The mood examples go to work, the passive's doers are a manager and a man (not a boy), and the weak-verb examples are a key, a walk to work and a doctor who says اِجْلِسْ. Each text's word-by-word gloss and parse follow the new nouns. Every case ending, role, answer key, option and word count, objective, text id and the Quranic track are kept. `b2-u1`, `b2-u2` and `b2-u3` went to 0%, and B2 from 11.8% to 7.9% (childish 0.5% → 0.2%); the ratchet is lowered to 7.9% / 0.2%. |
| **9** ✅ | `b2-u6` Argumentative Writing | 26% by the lint's unit count, the last B2 unit after phase 8. | b2-argument-summary-revise 44%, b2-argument-paragraph 43%, b2-argument-other-side 31%, b2-argument-position 30%, b2-argument-checkpoint 22% | **Done**, merged via PR #146 (2026-12-28, main 9e655b9): the city library is now the city clinic, and the incidental school, student, teacher and book lines changed. The paper-book debate and "the office is close to home" stay (decisions 1 and 3 below). `b2-u6` went from 26% to 11%, and B2 from 7.9% to 4.2%. The ratchet is lowered to 4.2% / 0.2%, and B2 is marked `rewritten: true`. |
| **10** ✅ | `b1-u7` Grammatical Roles | 16.5% by the lint's unit count, the last unit above the cap after phase 9. Phase 2b rewrote its anchors, but not its single questions or its unit's own example sentences. | b1-roles-unit-test 34.5%, b1-parts-of-speech 33.3%, b1-roles-checkpoint 23.5%, b1-roles-kana-inna 12.5% (and 12.5% childish), b1-fail-maful 8.3% | Six role example sentences and the single questions move to adult situations, every word keeping its kind and its role. Two stale الطُّلَّابُ mentions are fixed (decision 3 below). **Done**, merged via PR #147 (2026-12-29, main ce07d2c): `b1-u7` went from 16.5% to 1%, and B1 from 3.5% to 1.7%, with its childish share from 0.3% to 0.0%. The ratchet is lowered to 1.7% / 0.0%. |

After phase 6, B1 is at 10.5% and B2 at 11.8%. After phase 8, both should be under the 10% cap, with the ratchet at the cap and `rewritten: true`. One gap: `b2-u6` Argumentative Writing (24% above, 26% by the lint's unit count) is in no phase yet, and B2 cannot reach the cap without it. **After phase 8** (2026-12-28), B1 is at 3.5% and B2 at 7.9%: both are under the cap, B2 even with `b2-u6` left as it is. The ratchets sit at those measured shares, not at the cap, because a ratchet is never raised. B1 is marked `rewritten: true`; B2 stayed `rewritten: false` until `b2-u6` was done. **After phase 9** (2026-12-28), B2 is at 4.2% and is marked `rewritten: true`. With it every audit phase is done. Two units stay above 10%: `b2-u6` (11%, the paper-book debate, kept on purpose) and `b1-u7` (16%: mostly the single questions in §6, which no phase took, and two الْوَلَد lines in `b1-roles-kana-inna`). **After phase 10** (2026-12-28), B1 is at 1.7%, its childish share at 0.0%, and `b1-u7` at 1%. Only `b2-u6` (11%, the paper-book debate, kept on purpose) stays above 10%.

**The plan is complete** (2026-12-29). All ten phases are merged, the last via PR #147 (main ce07d2c). Every level is under the 10% cap and the 5% aim: A0 0.0%, A1 0.0%, A2 4.6%, B1 1.7% and B2 4.2% (A0–A2 measured again on 2026-12-29, §4). No level has a childish share above 0.2% or a hard collocation. In `tools/register-policy.json`, B1's and B2's ratchets sit at their measured shares. A0–A2's stay at the caps that phases 1–2 set (5%, 5% and 6.5%), above what they measure now. A ratchet only goes down, so a later batch may lower them.

### Phase 9: `b2-u6` Argumentative Writing

Before phase 9, `b2-u6` was at 25.7%: 58 of its 226 unique sentences. No line was childish. Its flagged lines (63, counting explanations) came from four places:

1. **The paper-book debate** (24 lines). The model article الْكِتَابُ الْوَرَقِيُّ أَمِ الشَّاشَةُ؟ is written once, in `b2-u4`'s `b2-news-argument` (`txt:news-paper-*`). `b2-u6` reuses it as its model paragraph and summary (`txt:arg-par-g*`, `txt:arg-sum-g*`, `lex:arg-24`), and the position, topic and fact examples in `b2-argument-position` come from it.
2. **The city library** (23 lines). These were the formal letter asking مَكْتَبَةُ الْمَدِينَةِ to open on Saturday (`txt:arg-msg-g3`, `g4`, `g6`) and the library sentences in the drills: open on Saturday, near the mosque, useful for children or students, far but useful, free, the new one is open, the manager said it is open.
3. **"The office is close to home"** (الْمَكْتَبُ قَرِيبٌ مِنَ الْبَيْتِ, 5 lines). This is the premise of the walk-to-work argument (`txt:arg-fact-1`, `txt:arg-con-1`).
4. **Incidental lines** (11). These were the lexeme examples of مُفِيد, عَلَى الرَّغْمِ مِنْ, غَيْرَ أَنَّ, مَرَّة, سَيِّد, رَفّ, شَجَّعَ and احْتَاجَ إِلَى (`lex:arg-06` to `lex:arg-30`), and the concession drills built on "the book is expensive, but it is useful".

**Decisions.** The user chose the recommendations (2026-12-28).

| # | Question | Chosen | Not chosen |
|---|---|---|---|
| 1 | The paper-book debate | **Keep it**, as §6 decided in phase 3. Reading on paper or on a screen is an adult debate, and both units are built on this article. | Make it about the newspaper (الْجَرِيدَةُ الْوَرَقِيَّةُ أَمِ الشَّاشَةُ؟, جَرِيدَة is B1). The reasons would carry over, but every agreement would turn feminine (تُتْعِبُ, تَحْتَاجُ, ـهَا), and `b2-u4`'s article would change with it. |
| 2 | The city library | **Move it to the city clinic** (عِيَادَةُ الْمَدِينَةِ, `lex:nws-38`, B2). عِيَادَة is feminine like مَكْتَبَة, so every agreement, pronoun and case drill keeps its answer: تَفْتَحُوا الْعِيَادَةَ يَوْمَ السَّبْتِ, سَارَةُ خَالِد، مِنْ مَرْضَى الْعِيَادَةِ, الْعِيَادَةُ الْجَدِيدَةُ مَفْتُوحَةٌ. The "useful for children" and "useful for students" positions became one: أَرَى أَنَّ الْعِيَادَةَ مُفِيدَةٌ لِلْحَيِّ, "I think the clinic is useful for the neighbourhood" (حَيّ is B2), with the reason "People see a doctor close to home." | Keep the library as a civic service, like `b2-u4`'s library headline. |
| 3 | "Close to home" | **Keep it.** Here بَيْت is an adult's home, and the course has no other word for it: شَقَّة is not in the lexicon. | Add شَقَّة as a lexeme and write الْمَكْتَبُ قَرِيبٌ مِنْ شَقَّتِي. |
| 4 | The incidental lines | **Rewrite them all.** The concession drills take a masculine noun, so لٰكِنَّهُ and غَيْرَ أَنَّهُ keep their ـهُ: الْهَاتِفُ غَالٍ، لٰكِنَّهُ مُفِيدٌ, and the gap drill is now صَحِيحٌ أَنَّ الْهَاتِفَ غَالٍ، لٰكِنَّ الْخِدْمَةَ مَجَّانِيَّةٌ. The lexeme examples are now الْهَاتِفُ مُفِيدٌ لِلْمُسَافِرِينَ, مَشَيْنَا إِلَى الْعَمَلِ, أَذْهَبُ إِلَى السُّوقِ مَرَّةً فِي الْأُسْبُوعِ, مُدِيرُ الْعِيَادَةِ, الْأَدْوِيَةُ عَلَى الرَّفِّ, تُشَجِّعُ الطَّبِيبَةُ الْمَرْضَى عَلَى الْمَشْيِ and يَحْتَاجُ الْمَرِيضُ إِلَى طَبِيبٍ. | — |
| 5 | The grammar rules | **Align them.** `gr:argument-paragraph` and `gr:concession` quoted الْمَدْرَسَةُ قَرِيبَةٌ مِنَ الْبَيْتِ, الْمَشْيُ إِلَى الْمَدْرَسَةِ and لٰكِنَّ الْمَدْرَسَةَ قَرِيبَةٌ, which the lessons no longer used. They now use the lessons' wording: الْمَكْتَبُ قَرِيبٌ مِنَ الْبَيْتِ, الْمَشْيُ إِلَى الْعَمَلِ, لٰكِنَّ الْمَكْتَبَ قَرِيبٌ. | — |
| 6 | The ratchet | **Lower B2 to its measured share** and mark B2 `rewritten: true`, since every B2 unit is done. | — |

**Result** (measured by the lint):

| | Before | After |
|---|---|---|
| `b2-u6` | 25.7% (58 of 226) | 11.1% (25 of 225) |
| B2 | 7.9% | 4.2%, under the 5% aim |
| B2 childish share | 0.2% | 0.2% |

Per lesson, what is left is the debate and "close to home":

| Lesson | Share |
|---|---|
| `b2-argument-paragraph` | 37% |
| `b2-argument-position` | 23% |
| `b2-argument-summary-revise` | 22% |
| `b2-argument-other-side` | 4% |
| `b2-argument-checkpoint` | 3% |
| `b2-argument-reasons`, `b2-argument-formal`, `b2-argument-unit-test` | 0% |

**Kept:**
- every answer key, option count, word and tile count, objective and text id (no storage change);
- the Quranic track (`txt:arg-*-q*`);
- `lex:lnk-08`'s جَزَاكَ اللَّهُ خَيْرًا عَلَى الْكِتَابِ, which phase 4 left for the Quranic build variant;
- `b2-u4`'s library headline.

### Phase 10: `b1-u7` Grammatical Roles

Before phase 10, `b1-u7` was at 16.5%: 19 of its 115 unique sentences. It had three childish lines by the unit count, all الْوَلَد: 2.6% of the unit. Phase 2b rewrote the anchor sentences that later units quote (the الزُّمَلَاءُ, الرَّجُلُ and الْمُوَظَّفُ sentences). What was left came from three places:

1. **Six example sentences of the unit's own** (`txt:role-*`). Each is labelled word by word (noun, verb or particle, then its role), so a rewrite keeps every word's kind and role, and the `parse` entries follow it. Three are on both tracks.

   | Text | Before | After | Words, kinds and roles |
   |---|---|---|---|
   | `txt:role-student-went-school` | ذَهَبَ الطَّالِبُ إِلَى الْمَدْرَسَةِ | ذَهَبَ الطَّبِيبُ إِلَى الْمُسْتَشْفَى, "The doctor went to the hospital." | verb, doer, particle, noun |
   | `txt:role-he-at-home` | هُوَ فِي الْبَيْتِ | هُوَ فِي الْعَمَلِ, "He is at work." (decision 1) | pronoun subject, phrase predicate |
   | `txt:role-boy-will-write` | سَيَكْتُبُ الْوَلَدُ الدَّرْسَ | سَيَشْرَبُ الْمَرِيضُ الدَّوَاءَ, "The patient will take the medicine." | verb with سَـ, doer, object |
   | `txt:role-this-book-i-read` | هَذَا الْكِتَابُ الَّذِي قَرَأْتُهُ | هَذَا الْعَقْدُ الَّذِي قَرَأْتُهُ, "This is the contract I read." | هَذَا, a masculine noun, الَّذِي, verb with ـهُ |
   | `txt:role-library-in-school` | إِنَّ فِي الْمَدْرَسَةِ مَكْتَبَةً | إِنَّ فِي الْفُنْدُقِ مَطْعَمًا, "The hotel truly has a restaurant." | the phrase first, then اسْم إِنَّ in the accusative |
   | `txt:role-boy-was-happy` | كَانَ الْوَلَدُ سَعِيدًا | كَانَ الْمُسَافِرُ مُتْعَبًا, "The traveller was tired." | اسْم كَانَ, then خَبَر كَانَ in the accusative |

   Every new word is in the lexicon at A0–B1: طَبِيب, مُسْتَشْفَى, عَمَل, مَرِيض, دَوَاء, شَرِبَ, عَقْد (B1), فُنْدُق, مَطْعَم, مُسَافِر (B1), مُتْعَب. The text ids stay, so there is no storage change. The checkpoint's two-sentence drill follows the first sentence: ذَهَبَ الطَّبِيبُ إِلَى الْمُسْتَشْفَى، ثُمَّ قَرَأَ الرِّسَالَةَ. Its hidden doer is now "he, the doctor", and its object is الرِّسَالَةَ.

2. **Single questions in the checkpoint, the unit test and the parts-of-speech review** (§6). Each keeps its kind of word and its answer:
   - قَلَمُ الطَّالِبِ becomes هَاتِفُ الْمُوَظَّفِ;
   - كِتَابُ الْمُعَلِّمِ، الْكِتَابُ الْجَدِيدُ، فِي الْكِتَابِ becomes مَكْتَبُ الطَّبِيبِ، الْمَكْتَبُ الْجَدِيدُ، فِي الْمَكْتَبِ;
   - إِنَّ الْمُعَلِّمَ فِي الْمَدْرَسَةِ becomes إِنَّ الْمُهَنْدِسَ فِي الشَّرِكَةِ. The plan had إِنَّ الطَّبِيبَ فِي الْمُسْتَشْفَى, but the lint already warns that the frame الطَّبِيبُ فِي الْمُسْتَشْفَى is used in six B1 sentences;
   - قَلَمُ الْمُعَلِّمِ جَدِيدٌ becomes هَاتِفُ الطَّبِيبِ جَدِيدٌ;
   - the مُعْرَب question's الطَّالِبُ becomes الْمُوَظَّفُ.

3. **Grammar rules and a lesson body that quote the old sentences:**
   - `gr:parts-of-speech` and the `b1-parts-of-speech` body: الْكِتَابُ, كِتَابٌ and فِي الْبَيْتِ become الْمَكْتَبُ, مَكْتَبٌ and فِي الْعَمَلِ;
   - `gr:kana-inna-roles`: the كَانَ and إِنَّ examples follow the texts;
   - `gr:mabni-murab`: الْكِتَابُ, الْكِتَابَ, الْكِتَابِ become الْمُوَظَّفُ, الْمُوَظَّفَ, الْمُوَظَّفِ;
   - `gr:mubtada-khabar`: الطَّالِبُ سَعِيدٌ becomes الطَّبِيبُ مَشْغُولٌ, which the lesson body already uses.

**Decisions.** The user chose the recommendations (2026-12-28).

| # | Question | Chosen | Not chosen |
|---|---|---|---|
| 1 | هُوَ فِي الْبَيْتِ | **Change it** to هُوَ فِي الْعَمَلِ, "He is at work". Phase 9 kept "close to home" because the walk-to-work argument needs a home and the course has no other word for it. Here any place will do, and "at work" keeps the shape: a pronoun, then a phrase. | Keep it, as phase 9 kept "close to home": بَيْت here is an adult's home. |
| 2 | The six texts and the single questions | **Rewrite them** as listed above. They spread over health, work, travel and services, so the unit does not lean further on the office: it already has فِي الْمَكْتَبِ رَجُلٌ, الْمُوَظَّفُ يَكْتُبُ الرِّسَالَةَ and فَتَحَ الرَّجُلُ بَابَ الْمَكْتَبِ. | — |
| 3 | Two stale mentions of الطُّلَّابُ | **Fix them.** Phase 2b changed the sentence to الزُّمَلَاءُ كَتَبُوا الرِّسَالَةَ, but some of the words around it still name the old one. In the unit test, q5's options and explanation and q11's question, option and explanation still name الطُّلَّابُ, and q5's third option is الدَّرْسَ. `gr:fail-maful` says "in الزُّمَلَاءُ كَتَبُوا الرِّسَالَةَ, الطُّلَّابُ is the subject". The fix uses الزُّمَلَاءُ, with الرِّسَالَةَ as q5's third option. This is a correction, so it needs no choice. | — |
| 4 | The ratchet | **Lower B1 to its measured share.** B1 stays `rewritten: true`. | — |

**Result** (measured by the lint):

| | Before | After |
|---|---|---|
| `b1-u7` | 16.5% (19 of 115) | 0.9% (1 of 114) |
| B1 | 3.5% | **1.7%** |
| B1 childish share | 0.3% | 0.0% |

The one line left in `b1-u7` is `b1-fail-maful`'s pointer to دَخَلَ الطُّلَّابُ ثُمَّ جَلَسُوا in `b1-u6`. All four of B1's childish warnings were in this unit (two texts, and a prompt and an explanation in `b1-roles-kana-inna`), and all four are gone. Lint warnings went from 59 to 52.

**Kept:**
- every answer key and position, option count, word count, objective and text id;
- the Quranic track: 56:77–78 فِي كِتَابٍ مَكْنُونٍ, 18:1 الْكِتَابَ;
- `b1-fail-maful`'s pointer to دَخَلَ الطُّلَّابُ ثُمَّ جَلَسُوا, the plural-verb example phase 4 kept in `b1-u6`;
- the word-sort pair الْكِتَابُ in `b1-parts-of-speech`, a single word that grades `lex:sch-06` and is not a sentence;
- the A1–A2 rules `gr:nominal-sentence`, `gr:verbal-sentence`, `gr:kana` and `gr:idafa`, which also quote الْبَيْت or الْوَلَد. They belong to A1–A2, outside this unit.

### Rules for every remaining phase (learned in this batch)

1. **Find every quote first.** An anchor sentence may be quoted in up to eight lessons and in `grammar.json`. `node tools/register-lint.js --review --lesson <id>` shows a lesson's sentences, but only a search for the old Arabic across `content/` and `index.html` finds every copy.
2. **Keep the shape.** Keep the same number of words in a tiled build. Keep the same case endings: replace a definite broken plural with another one, not with a sound plural. Keep the same answer position in a choice. Keep one correct option: check that every distractor is still wrong.
3. **English as a key** (policy §9). The new `en` is one clean sentence, and it is identical wherever the same Arabic appears.
4. **The Quranic track is not touched.** A `both` step that quotes a verse keeps it.
5. **Align the English that is already out of step.** Five lesson items glossed a text differently from the text's own `en`, all in `b1-u2`. ✅ Phase 6 aligned them on the first wording of each pair, in the text, the lexeme example and the grammar rule (the last pair is now "The women nurses…"):
   - "Truly he is happy." / "Indeed he is happy.";
   - "If only…" / "Would that…";
   - "The weather is truly beautiful today." / "Indeed the weather is…";
   - "The woman I saw…" / "The woman that I saw…";
   - "The (women) teachers…" / "The [female] teachers…".

   Seven more items differ from their text only in transliteration style (al- written out or elided).

## 6. Left as it is, on purpose

- **The paper-book debate in `b2-u6` and `b2-u4`, and one library headline in `b2-u4`.** They are adult topics (culture and media, civic services) that happen to use the word كِتَاب or مَكْتَبَة. They still count toward the share. Phase 9 (§5, decision 1) kept it. Phase 3 kept the headline اِفْتِتَاحُ مَكْتَبَةٍ جَدِيدَةٍ فِي الْجَامِعَةِ and turned the city-library story into a clinic.
- **The mosque stories in `b2-u4`'s `both` steps** (the Qur'an competition, the tajwīd circle and its teacher, the Maghrib class article). They are religious-practice content on the shared track, so phase 3 leaves them, like the Quranic track.
- **The ك-ت-ب root family in `a2-u3`.** That family is the grammar target there (see §4).
- **Some single questions in `b1-roles-checkpoint` and `b1-roles-unit-test`** (q3, q4, q6, q8, step 6). Each is a stand-alone sentence, internally consistent, not an anchor. Phase 7 did not reach them. Phase 10 (§5) rewrote them.
- **The French `fr` fields.** They are dead data (French was dropped on 2026-12-22). They are not rewritten, and they are not measured.
