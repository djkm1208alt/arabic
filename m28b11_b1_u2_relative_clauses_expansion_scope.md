# M28-B11 — B1 Unit 2 expansion: Relative Clauses & Longer Sentences, deeper, with exams and the dual-track layer

**Status:** ✅ merged via PR #91 (PR A, 2026-12-20) and PR #92 (PR B, 2026-12-20). Approved 2026-12-20: the user took every §10 recommendation ("Use recommendations"). Every verse was checked by the user before it was built: the six PR A verses, then the 14 PR B verses (the core 10 and the 4 extras), all on 2026-12-20. `b1-u2` now has its 10 lessons. §9 lists what changed while building each PR.

**Parent:** [ROADMAP.md](ROADMAP.md) M28 · revisits `b1-u2`, which shipped in M21 batches 13–19 ([m21b13](m21b13_b1_relative_clauses_scope.md), [m21b14](m21b14_b1_inna_wa_akhawatuha_scope.md), [m21b15](m21b15_b1_inna_sisters_complete_scope.md), [m21b16](m21b16_b1_inna_attached_pronouns_scope.md), [m21b17](m21b17_b1_relative_clauses_complete_scope.md), [m21b18](m21b18_b1_paragraphs_scope.md), [m21b19](m21b19_b1_attached_possessive_plural_scope.md)). It follows the pattern of [m28b9_b1_u1_derived_forms_expansion_scope.md](m28b9_b1_u1_derived_forms_expansion_scope.md), which did the same for `b1-u1`. It reuses all the m28 machinery: the payload selector, per-track `variants`, track-tagged reading items, the dual-label convention, `cloze`/`match`/`build`, the `quiz` step, and M28-B9/B10's audio options.

---

## 1. What this is

`b1-u2` (Relative Clauses & Longer Sentences) is live and complete, but thin:

- **7 lessons, all built from one template:** an explanation, 3–4 example sentences to read, three multiple-choice questions, then the end screen. That is **22 questions for the whole unit**; `b1-u1` now has about 92 question and exercise steps.
- **Recognition only.** Nothing asks the learner to choose the right relative word, put the right ending on the noun after إِنَّ, add the pointing-back pronoun, or build a sentence.
- **No dual-track layer.** M28's B1 batches covered `b1-u1` and `b1-u3`–`b1-u6` but skipped this unit, so none of its lessons, words or sentences is tagged. That is a real gap: الَّذِي, الَّذِينَ and إِنَّ are among the commonest words in the Qurʾān.
- **No consolidation and no test.** There is no checkpoint and no unit test.
- **Repetitive examples.** 6 of the 10 sentences that teach the sisters of إنّ are about the weather (الطَّقْسُ جَمِيلٌ، الطَّقْسُ بَارِدٌ، الطَّقْسُ دَافِئٌ…).
- **An order gap.** The plural endings ـنَا / ـكُمْ / ـهُمْ come in the last lesson, after the lesson on إِنَّهُ. So إِنَّا, إِنَّكُمْ and لَعَلَّكُمْ, which a Qurʾān reader meets constantly, are never taught.
- **Five factual errors** (§3).

Audio is already done: since M28-B10 (#86) every Arabic prompt in the unit can be heard.

This matters because two units name `b1-u2` as a prerequisite: `b1-u6` (Writing Connected Texts) and `b2-u1`. The iʿrāb programme also assumes the learner can find اِسْم إِنَّ on sight.

This batch makes the unit **bigger**: 7 lessons deepened and 3 new ones, about 35 new everyday sentences and up to 20 verses. It adds **exams at three levels** (lesson check, checkpoint, unit test) and **the dual-track layer** (general, Quranic and shared payloads in every lesson), and it **fixes five errors** (§3).

### The hook: both tracks already use these words

- **General:** لِأَنَّ ("because") has been a course word since A1, and it is built on the sister أَنَّ. The learner has also used possessive endings since A1 (بَيْتِي، اسْمُكَ).
- **Quranic:** a Muslim learner already says إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ (2:156) on hearing of a death: إِنَّ twice, each time with the ending ـنَا. And six verses the user has already checked, now in the app for `b1-u1`, are built on exactly this unit's grammar:
  - 67:1 تَبَارَكَ الَّذِي بِيَدِهِ الْمُلْكُ;
  - 17:1 الَّذِي بَارَكْنَا حَوْلَهُ, whose ـهُ points back to the mosque: lesson 3's rule;
  - 71:10 إِنَّهُ كَانَ غَفَّارًا;
  - 7:204 لَعَلَّكُمْ تُرْحَمُونَ;
  - 15:9 and 97:1, both opening with إِنَّا.

## 2. Scope boundary

**In:** `b1-u2` only:
- the corrections in §3;
- the 7 lessons, deepened in place;
- 3 new lessons (a checkpoint, a look-alikes lesson and a unit test);
- a new lesson order (§5.4);
- the sentences, verses and handful of words those lessons need;
- finer grammar objects (§10.3).

**Out:**
- **Dual relative pronouns** (اللَّذَانِ / اللَّتَانِ) and the **feminine-plural and dual endings** (ـكُنَّ، ـهُنَّ، ـكُمَا، ـهُمَا). They stay past B1 as before, so verses such as كَأَنَّهُنَّ are not used.
- **مَنْ and مَا as relative words** ("the one who", "what"), common as they are in the Qurʾān. They are their own topic, past B1.
- **إِنَّمَا** ("only"): إِنَّ plus مَا, which stops it working. No verse is cut to hide it; verses that contain it are simply not chosen.
- **لَا that denies a whole kind** (لَا إِلَهَ إِلَّا اللَّهُ), which grammar books say "works like إِنَّ". It is past B1; it is named in one sentence so the learner knows it exists.
- **The emphatic لَ on the predicate after إِنَّ** (لَفِي خُسْرٍ in 103:2, لَحَافِظُونَ in 15:9). It is named in a reading note, never drilled.
- **أَنْ + verb** (the subjunctive). That is a B2 lexeme (`lex:prt-40`) and a B2 lesson; the look-alikes lesson only points at it.
- **Imperatives.** A verse with a command (96:1 اقْرَأْ) is shown whole for reading, never drilled.
- **Full iʿrāb**, any runtime engine change, and anything past B1.

## 3. Corrections (fix first, whatever else is decided)

A check of the current content found five claims that are wrong and would mislead a learner:

1. **"All ten sisters of إنّ."** The traditional list has **six**: إِنَّ، أَنَّ، كَأَنَّ، لٰكِنَّ، لَيْتَ، لَعَلَّ. The unit teaches seven words because it counts لِأَنَّ, which is لِ + أَنَّ, not a sister of its own. The fix says "all six sisters", and calls لِأَنَّ "a word built on أَنَّ".
   *Where it appears:*
   - the `b1-u2` blurb, and the `b1-inna-sisters-2` blurb in `curriculum.json`;
   - `gr:inna-sisters`: its `rule` ("all ten traditionally-listed sisters") and `commonErrors[0]`;
   - `b1-inna-sisters`: explain body[2] ("a third sister") and its complete step ("three members");
   - `b1-inna-sisters-2`: explain body[2], the لٰكِنَّ question's explanation, and the complete step's title and message;
   - `b1-inna-attached-pronouns`: explain body[2], and the third question's correct option;
   - `b1-paragraphs`: explain body[0] and the complete message;
   - `lex:prt-17` (لِأَنَّ), whose note says it is "a member of إنّ وأخواتها".
2. **"أَنَّ comes after a verb of saying."** After قَالَ and its forms, Arabic uses **إِنَّ**, not أَنَّ: قَالَ إِنِّي (2:30), قَالُوا إِنَّا (2:156). أَنَّ follows verbs of knowing, hearing, seeing and thinking: سَمِعْتُ أَنَّ… and أَلَمْ تَعْلَمْ أَنَّ… (2:106). "قَالَ أَنَّ" is a well-known learner error, so the course must not teach it.
   *Where it appears:* `gr:inna-sisters` (`rule`), `lex:prt-33` (note), and `b1-inna-sisters` (explain body[1]).
3. **"إِنَّ + ي surfaces as إِنِّي, not إِنَّنِي."** Both forms are correct: إِنِّي (2:30) and إِنَّنِي (20:14). The same goes for إِنَّا / إِنَّنَا, لٰكِنِّي / لٰكِنَّنِي and لَعَلِّي / لَعَلَّنِي. With لَيْتَ the ن is almost always kept: لَيْتَنِي (78:40).
   *Where it appears:* `gr:inna-sisters` (`rule`, last sentence) and `b1-inna-attached-pronouns` (explain body[2]).
4. **"الَّذِي / الَّتِي only appear after a definite noun."** That holds only when a noun comes before them. They can also stand alone, meaning "the one who" or "those who", with no noun before them at all: تَبَارَكَ الَّذِي بِيَدِهِ الْمُلْكُ (67:1, already in the app), إِلَّا الَّذِينَ آمَنُوا (103:3). A Quranic learner meets this form at once, and the current rule makes 67:1 look wrong. The fix: when a noun comes first, it is definite; and the relative word can also stand alone.
   *Where it appears:* `gr:relative-clauses` (`rule`, "but only after a DEFINITE antecedent"), `lex:prt-30` (note), and `b1-relative-clauses` (explain body[1]).
5. **"Without the pointing-back pronoun the sentence is simply incomplete."** In MSA, and in what the learner writes, the pronoun stays: الْكِتَابُ الَّذِي قَرَأْتُهُ. But Classical and Qurʾānic Arabic often leaves out an object pronoun: أَهَذَا الَّذِي بَعَثَ اللَّهُ رَسُولًا (25:41), meaning بَعَثَهُ. The fix keeps the production rule and adds one sentence for reading. A learner should not call such a verse "incomplete".
   *Where it appears:* `gr:relative-clauses` (`rule` and `commonErrors[2]`) and `b1-relative-clauses-2` (explain body[0] "Arabic can't just say قَرَأْتُ", body[1] "simply incomplete").

**Also stale or loose wording, fixed in the same pass:**
- `b1-relative-clauses-2`'s complete step says dual relative pronouns are "still ahead for this unit". They are past B1.
- `b1-paragraphs` ends with "b1-u2 is complete", but a lesson comes after it.
- `b1-relative-clauses-2`'s question "A familiar suffix, a new host" says the ـهَا of أَنَّهَا does "a similar resuming job". There it is the subject of أَنَّ, not a pointing-back pronoun.
- Every complete step's "still ahead" line is rewritten for the new order.

The M21 scope docs keep their historical wording; they are a record, not content.

## 4. Source & provenance (standing rule 1)

There is no pack for B1:
- Every string is authored from the app's leveled lexicon and **verified by the user** before merge.
- Every Qurʾānic quotation is **checked by the user**, and none is built until checked.
- English glosses of verses are **original literal working glosses**, never a published translation.
- Verses are shown **whole as cited**, in reading and in choice prompts only. They are never cut into `build` tiles or `cloze` gaps. Track-specific `cloze` and `build` items use devotional sentences that are not verse text (for example, سَمِعْتُ أَنَّ الْمَسْجِدَ قَرِيبٌ).
- French stays provisional until M29.
- The `reference/` PDFs are not a source for this unit.

**The learner script**, as in M28-B9, follows quran.com's simple (imlaei) text:
- a sukūn goes on every unvowelled letter, including the ن and م that quran.com leaves bare before an assimilating letter (أَنزَلَ → أَنْزَلَ, أَطْعَمَهُم → أَطْعَمَهُمْ);
- عَلَى is written for عَلَىٰ, and إِلَهَ for إِلَٰهَ;
- لٰكِنَّ keeps the app's spelling;
- verse-stop marks (ۚ ۖ ۗ ۜ) are dropped.

**New in this batch:** no assimilation shadda across words, so each word keeps its own spelling (مِّن → مِنْ, لَّعَلَّكُمْ → لَعَلَّكُمْ, رَّحِيمٌ → رَحِيمٌ). Each verse's `notes` record the reference, the check, and that it is written in learner script.

## 5. Content deliverables

### 5.1 Grammar objects

- **`gr:relative-clauses`** and **`gr:inna-sisters`** stay as the two umbrellas, since existing lessons and texts point at them. Their `rule` and `commonErrors` carry the corrections in §3. The parts that move to the new objects below are shortened to a pointer. `gr:attached-possessive` keeps its rule, which already covers ـنَا / ـكُمْ / ـهُمْ.
- **New, if §10.3 is approved**, each B1 and dual-labelled:
  - **`gr:relative-resumptive`**: the pointing-back pronoun (الَّذِي قَرَأْتُهُ, الَّتِي فَطَرَ النَّاسَ عَلَيْهَا), and its omission in Classical reading (§3.5);
  - **`gr:relative-plural`**: الَّذِينَ / اللَّاتِي for people, and الَّتِي for a non-human plural;
  - **`gr:inna-pronouns`**: an attached pronoun as the subject of a sister (إِنَّهُ، إِنَّا، لَعَلَّكُمْ، لَيْتَنِي), with both إِنِّي and إِنَّنِي;
  - **`gr:inna-or-anna`**: choosing إِنَّ (sentence start, after قَالَ) or أَنَّ (after verbs of knowing, hearing and thinking).

  Each has `prereqs` on its umbrella, `examples` (text ids) and its own `commonErrors`, so exam answers and M19 review track **which** of these a learner keeps missing.

### 5.2 Vocabulary

This unit is about function words, so it needs few new content words. **About 7 new lexemes**, all B1, only the words that recur across the verses and drills:

| Word | Gloss | Track | Why |
|---|---|---|---|
| رَبّ | Lord | quranic | رَبُّنَا (41:30), رَبُّكَ (2:30), and the plural-endings drill رَبُّنَا / رَبُّكُمْ / رَبُّهُمْ |
| رَحِيم | merciful | quranic | إِنَّ اللَّهَ غَفُورٌ رَحِيمٌ; إِنَّهُ هُوَ التَّوَّابُ الرَّحِيمُ (2:37) |
| غَفُور | forgiving | quranic | the same phrase; pairs with the known مَغْفِرَة and اِسْتَغْفَرَ |
| قَدِير | all-powerful | quranic | 2:106 and 67:1 (already in the app) |
| نَاس | people | both | وَلٰكِنَّ أَكْثَرَ النَّاسِ (30:6, 30:30); everyday too |
| أَكْثَر | most, more | both | the same phrase; أَكْثَرُ الطُّلَّابِ in everyday sentences |
| صَبْر | patience | both | 103:3; its note gives صَابِر "patient" (2:153) |

A Quranic word whose only example is a verse lands with that verse, as اِنْفَطَرَ did in M28-B9. Since M14.3, finishing a lesson adds its words to Flashcards; Quranic-only words stay hidden on the General track.

**قَالَ is a B2 lexeme** (`lex:ver-41`, taught with the hollow verbs in `b2-u3`). The validator refuses a B2 objective in a B1 lesson. So the قَالَ إِنَّ rule uses قَالَ / قَالَتْ / قَالُوا inside sentences and verses only, never as a lesson objective (§10.7).

### 5.3 Texts

**About 35 new everyday sentences.** Each is fully vowelled, stays within course vocabulary, and moves off the weather onto school, family, travel, the city, work and the mosque. The existing sentences keep their ids and review history and stay as reading items; they are just no longer the only examples. Drafts, all to be checked at build:

| Lesson | Draft | English |
|---|---|---|
| Plural endings | سَيَّارَتُنَا جَدِيدَةٌ. | Our car is new. |
| | مُعَلِّمُهُمْ فِي الْمَكْتَبَةِ. | Their teacher is in the library. |
| | مَسْجِدُنَا قَرِيبٌ. | Our mosque is near. |
| الَّذِي / الَّتِي | الْقِطَارُ الَّذِي يَذْهَبُ إِلَى الْقَرْيَةِ قَدِيمٌ. | The train that goes to the village is old. |
| | الْمَطْعَمُ الَّذِي فِي شَارِعِنَا جَدِيدٌ. | The restaurant on our street is new. |
| | الْجَارَةُ الَّتِي تَسْكُنُ فِي شَارِعِنَا طَبِيبَةٌ. | The neighbour who lives on our street is a doctor. |
| | عِنْدِي صَدِيقٌ يَسْكُنُ فِي الْمَدِينَةِ. | I have a friend who lives in the city. (indefinite: no الَّذِي) |
| | الْمَسْجِدُ الَّذِي فِي قَرْيَتِنَا قَدِيمٌ. | The mosque in our village is old. |
| Pointing back, plurals | السَّيَّارَةُ الَّتِي اشْتَرَاهَا أَبِي كَبِيرَةٌ. | The car my father bought is big. |
| | الْكُتُبُ الَّتِي قَرَأْتُهَا جَمِيلَةٌ. | The books I read are beautiful. (non-human plural → الَّتِي + ـهَا) |
| | الطُّلَّابُ الَّذِينَ رَجَعُوا مِنَ الْمَدْرَسَةِ مُتْعَبُونَ. | The students who came back from school are tired. |
| | الْأُمَّهَاتُ اللَّاتِي فِي الْحَدِيقَةِ سَعِيدَاتٌ. | The mothers in the garden are happy. |
| إِنَّ / أَنَّ | إِنَّ الْعَرَبِيَّةَ لُغَةٌ جَمِيلَةٌ. | Arabic is truly a beautiful language. |
| | قَالَ الْمُعَلِّمُ إِنَّ الِامْتِحَانَ سَهْلٌ. | The teacher said that the exam is easy. (قَالَ → إِنَّ) |
| | سَمِعْتُ أَنَّ الْمَطَارَ بَعِيدٌ. | I heard that the airport is far. |
| | أَبِي سَعِيدٌ لِأَنَّ الْعَائِلَةَ فِي الْبَيْتِ. | My father is happy because the family is at home. |
| The other sisters | الْبَيْتُ قَدِيمٌ لٰكِنَّ الْمَطْبَخَ جَدِيدٌ. | The house is old, but the kitchen is new. |
| | كَأَنَّ الْمَدِينَةَ قَرْيَةٌ صَغِيرَةٌ. | It's as if the city were a small village. |
| | لَعَلَّ الْقِطَارَ قَرِيبٌ. | Perhaps the train is near. |
| | لَيْتَ الِامْتِحَانَ سَهْلٌ. | If only the exam were easy. |
| Pronouns on the sisters | إِنَّنَا فِي الْمَطَارِ. | We are at the airport. |
| | لَعَلَّكُمْ مُتْعَبُونَ. | Perhaps you (pl.) are tired. |
| | سَمِعْتُ أَنَّهُمْ فِي الْقِطَارِ. | I heard that they are on the train. |
| | قُلْتُ لِلطَّبِيبِ إِنِّي مُتْعَبٌ. | I told the doctor that I'm tired. |

The rest (the look-alike pairs, the new paragraph, and the devotional `cloze` and `build` sentences) are drafted at build, in the same style.

**Qurʾānic verses: 20 candidates, all to be checked by the user.** The text below is quran.com's, fetched on 2026-12-20, already in learner script (§4). Each link opens the verse for checking. Each was chosen because the verse *is* the point being taught. Fragments are marked, and each is shown whole as cited. The **core 14** give every lesson its Quranic payload; the 6 **extras** make the unit richer if you want them.

| # | Ref | Text (learner script) | Teaches | Lesson | |
|---|---|---|---|---|---|
| 1 | [1:7](https://quran.com/1/7) (fragment) | صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ | الَّذِينَ, and ـهِمْ pointing back | Pointing back | core |
| 2 | [18:1](https://quran.com/18/1) (fragment) | الْحَمْدُ لِلَّهِ الَّذِي أَنْزَلَ عَلَى عَبْدِهِ الْكِتَابَ | الَّذِي after a definite noun; أَنْزَلَ is from `b1-u1` | الَّذِي / الَّتِي | core |
| 3 | [106:4](https://quran.com/106/4) | الَّذِي أَطْعَمَهُمْ مِنْ جُوعٍ وَآمَنَهُمْ مِنْ خَوْفٍ | الَّذِي describing "the Lord of this House" in 106:3; ـهُمْ | Plural endings | core |
| 4 | [30:30](https://quran.com/30/30) (fragment) | فِطْرَتَ اللَّهِ الَّتِي فَطَرَ النَّاسَ عَلَيْهَا | الَّتِي, and ـهَا pointing back; فَطَرَ links to اِنْفَطَرَ | Pointing back | core |
| 5 | [103:1–3](https://quran.com/103/1-3) (whole sūra) | وَالْعَصْرِ ۝ إِنَّ الْإِنْسَانَ لَفِي خُسْرٍ ۝ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ | إِنَّ, الَّذِينَ standing alone, a whole connected text | Paragraphs | core |
| 6 | [2:153](https://quran.com/2/153) (fragment) | إِنَّ اللَّهَ مَعَ الصَّابِرِينَ | إِنَّ + accusative noun | إِنَّ / أَنَّ | core |
| 7 | [2:173](https://quran.com/2/173) (closing phrase; recurs) | إِنَّ اللَّهَ غَفُورٌ رَحِيمٌ | the case shift: اللَّهَ, while غَفُورٌ stays | إِنَّ / أَنَّ | core |
| 8 | [2:106](https://quran.com/2/106) (fragment) | أَلَمْ تَعْلَمْ أَنَّ اللَّهَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ | أَنَّ after a verb of knowing | إِنَّ / أَنَّ, Look-alikes | core |
| 9 | [30:6](https://quran.com/30/6) (fragment; recurs) | وَلٰكِنَّ أَكْثَرَ النَّاسِ لَا يَعْلَمُونَ | heavy لٰكِنَّ + accusative | The other sisters | core |
| 10 | [12:2](https://quran.com/12/2) | إِنَّا أَنْزَلْنَاهُ قُرْآنًا عَرَبِيًّا لَعَلَّكُمْ تَعْقِلُونَ | إِنَّا, لَعَلَّكُمْ; a verse about Arabic itself | Pronouns on the sisters | core |
| 11 | [78:40](https://quran.com/78/40) (fragment) | وَيَقُولُ الْكَافِرُ يَا لَيْتَنِي كُنْتُ تُرَابًا | لَيْتَنِي keeps its ن; كُنْتُ | Pronouns on the sisters | core |
| 12 | [2:156](https://quran.com/2/156) | الَّذِينَ إِذَا أَصَابَتْهُمْ مُصِيبَةٌ قَالُوا إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ | the hook; قَالُوا → إِنَّا; إِلَيْهِ pointing back | Hook; Look-alikes | core |
| 13 | [20:14](https://quran.com/20/14) (fragment) | إِنَّنِي أَنَا اللَّهُ لَا إِلَهَ إِلَّا أَنَا | إِنَّنِي (correction 3) | Pronouns on the sisters | core |
| 14 | [2:30](https://quran.com/2/30) (fragment) | وَإِذْ قَالَ رَبُّكَ لِلْمَلَائِكَةِ إِنِّي جَاعِلٌ فِي الْأَرْضِ خَلِيفَةً | قَالَ → إِنِّي (corrections 2 and 3) | Look-alikes | core |
| 15 | [94:6](https://quran.com/94/6) | إِنَّ مَعَ الْعُسْرِ يُسْرًا | the accusative noun can come *after* a fronted phrase: يُسْرًا is اِسْم إِنَّ | Unit test | extra |
| 16 | [2:37](https://quran.com/2/37) (closing phrase) | إِنَّهُ هُوَ التَّوَّابُ الرَّحِيمُ | إِنَّهُ | Pronouns on the sisters | extra |
| 17 | [109:6](https://quran.com/109/6) | لَكُمْ دِينُكُمْ وَلِيَ دِينِ | ـكُمْ; دِينِ is دِينِي with the ي dropped at the verse's end | Plural endings | extra |
| 18 | [41:30](https://quran.com/41/30) (fragment) | إِنَّ الَّذِينَ قَالُوا رَبُّنَا اللَّهُ ثُمَّ اسْتَقَامُوا | the whole unit in one line: إِنَّ + الَّذِينَ + ـنَا, plus Form X from `b1-u1` | Unit test | extra |
| 19 | [61:4](https://quran.com/61/4) (fragment) | كَأَنَّهُمْ بُنْيَانٌ مَرْصُوصٌ | كَأَنَّ + ـهُمْ | Pronouns on the sisters | extra |
| 20 | [96:1](https://quran.com/96/1) | اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ | الَّذِي; a command, so reading only | الَّذِي / الَّتِي | extra |

**Reused, already checked by the user** for `b1-u1` (no new check needed): 67:1, 17:1 (fragment), 15:9, 97:1, 71:10 and 7:204. They join this unit's reading items and grammar examples under their existing ids.

**Not proposed:** 25:41 is cited in §3.5 as evidence only, since its words are spoken by mockers. There is no Quranic اللَّاتِي: the word appears mostly in legal passages, so اللَّاتِي stays General-track.

### 5.4 Lessons: 7 deepened, 3 new, 10 in all

The existing lesson ids stay, so progress and completions carry over; only `order` changes. **The plural endings move to the front**, so that every lesson after them can use إِنَّا, لَعَلَّكُمْ, عَلَيْهِمْ and الَّذِينَ … ـهُمْ. Every lesson stays `emphasisTag: "both"` (§7).

| Order | Lesson | Status |
|---|---|---|
| 1 | `b1-attached-possessive-plural`: ـنَا / ـكُمْ / ـهُمْ (was 7th) | deepened |
| 2 | `b1-relative-clauses`: الَّذِي / الَّتِي, and the relative word standing alone (correction 4) | deepened |
| 3 | `b1-relative-clauses-2`: pointing back; الَّذِينَ / اللَّاتِي (correction 5) | deepened |
| 4 | **`b1-relative-clauses-checkpoint`**: Checkpoint, relative clauses and plural endings | **new** |
| 5 | `b1-inna-sisters`: إِنَّ / أَنَّ / لِأَنَّ, and قَالَ إِنَّ (correction 2) | deepened |
| 6 | `b1-inna-sisters-2`: كَأَنَّ / لٰكِنَّ / لَعَلَّ / لَيْتَ, all six named (correction 1) | deepened |
| 7 | `b1-inna-attached-pronouns`: إِنَّهُ … now with إِنَّا, لَعَلَّكُمْ, كَأَنَّهُمْ, and إِنِّي / إِنَّنِي (correction 3) | deepened |
| 8 | **`b1-inna-look-alikes`**: words that look alike and work differently | **new** |
| 9 | `b1-paragraphs`: connected texts, now with Sūrat al-ʿAṣr on the Quranic track | deepened |
| 10 | **`b1-longer-sentences-unit-test`**: Unit test | **new** |

**A deepened grammar lesson** (1, 2, 3, 5, 6, 7) has the same 8 steps as `b1-u1`, plus a `build` where word order is the point:
1. `explain`: dual-labelled and rewritten, opening on the hook, with `previewAudio`.
2. `reading-practice`: 4–6 authored items, each track-tagged, so every learner sees at least 3. This replaces the `fromObjectives` list; the existing sentences stay as items.
3. `exercise` `choice` with `variants`: the track's sentence or verse ("What does ـهِمْ in عَلَيْهِمْ point back to?"; "Which word is اِسْم إِنَّ?").
4. `exercise` `match` with `variants` and `speakTiles`: noun ↔ its relative word, sister ↔ meaning, ending ↔ owner.
5. `exercise` `cloze` with `variants` and `listenAfter`, for **production**:
   - the right relative word for a noun (الَّذِي / الَّتِي / الَّذِينَ / اللَّاتِي);
   - the right pointing-back pronoun (قَرَأْتُهُ / قَرَأْتُهَا);
   - **the right ending on the noun after a sister** (إِنَّ ___ كَبِيرٌ: الْبَيْتَ / الْبَيْتُ);
   - the right sister for a meaning (___ الِامْتِحَانَ سَهْلٌ, "if only": لَيْتَ / لَعَلَّ / كَأَنَّ).
6. `exercise` `build` (lessons 2, 3, 5 and 7) with `variants`, `acceptedOrders` and `listenAfter`: put a relative clause or a sister sentence in order (الْكِتَابُ / الَّذِي / قَرَأْتُهُ / جَمِيلٌ). Never verse tiles.
7. `practice-choice`: the rule behind it, track-neutral. One of today's questions is kept, rewritten.
8. `quiz`: the **lesson check** (§5.5).
9. `complete`.

**The new lessons:**
- **Checkpoint** (after lesson 3): a short `explain` table for choosing the relative word (definite or indefinite; masculine or feminine; one person, people, or a non-human plural), then the checkpoint exam (§5.5).
- **Look-alikes:** four pairs that learners mix up, one step each:
  - إِنَّ or أَنَّ: at the start or after قَالَ, against after a verb of knowing or hearing (2:30 and 2:156 against 2:106);
  - أَنَّ or أَنْ: a noun or pronoun follows أَنَّ; a verb follows أَنْ, which is taught at B2;
  - لٰكِنَّ or لَكِنْ: heavy shifts the case; light changes nothing;
  - إِنَّ or كَانَ: the mirror image, since each changes the other side of the sentence.

  Steps: `explain`, track-tagged `reading-practice`, `choice` ×2 with `variants`, `cloze` ×2 (قَالَ ___ / سَمِعْتُ ___), `match`, a `quiz` of 4, and `complete`.
- **Unit test** (§5.5).

**Paragraphs (lesson 9), deepened:**
- **General:** the current story, plus one new story that uses the whole unit (الَّذِينَ, ـنَا, لِأَنَّ, لٰكِنَّ, لَعَلَّ).
- **Quranic:** **Sūrat al-ʿAṣr, whole** (§5.3, #5). It has three verses, and the unit is in every one of them.
- **Both:** sees both.
- Comprehension `choice` with `variants`, asking only what the text says ("Who is not in loss?").
- A "find it" `choice`: the relative clause, or the sister of إنّ.
- A `cloze` and a lesson check.

### 5.5 Exams, at three levels

| Level | Where | What |
|---|---|---|
| **Lesson check** | The end of lessons 1, 2, 3, 5, 6 and 7 | A `quiz` of 3: the rule, a production item, and from lesson 3 on **one spaced-review question on an earlier lesson**. Shows "You got 2 / 3". |
| **Checkpoint** | Lesson 4 | A `quiz` of 8 on lessons 1–3, a `match` (noun → relative word, per track), and 2 `cloze` items (relative word; pointing-back pronoun, per track). |
| **Unit test** | Lesson 10 | A `quiz` of 12 built on the real traps (below), with **2 transfer items**: unseen sentences that use only known grammar. Then a "spot it in context" `choice` with `variants` (Quranic 41:30 if checked, otherwise 2:156; General a long new sentence; Both 94:6 if checked, "which word is اِسْم إِنَّ?", otherwise a new sentence with a fronted phrase), a `match`, 2 `cloze` items and 1 `build`, each per track. |

The unit test's traps:
- an indefinite noun takes no الَّذِي;
- a non-human plural takes الَّتِي;
- قَالَ إِنَّ against سَمِعْتُ أَنَّ;
- لٰكِنَّ against لَكِنْ;
- which side of the sentence changes after إِنَّ and after كَانَ;
- "which is correct, إِنِّي or إِنَّنِي?", where the answer is both.

The rules are the same as in `b1-u1`. There is no pass mark and nothing locks. Every graded answer emits an `InteractionEvent`, so M19 review brings weak points back; with §10.3's objects, the specific one. `quiz` questions are track-neutral, because `renderQuizStep` doesn't read `variants`. Every verse question is therefore a `choice` step with `variants`.

### 5.6 Nudges

None, matching the user's choice in m28b7 and m28b9.

## 6. Schema & engine

**No runtime change.** Every step type and option already exists in `index.html`:
- `variants`, `match`, `cloze`, `build` with `acceptedOrders`, `practice-choice`, `quiz`, and track-tagged reading items;
- the audio options from M28-B9 and M28-B10: `audioText`, `previewAudio`, `speakTiles`, `listenAfter` on `cloze` and on word-order `build`.

Every new step carries its audio field. QA's all-units audio check (M28-B10) fails otherwise. A preview such as "إِنَّ / أَنَّ" is spoken with a pause, not the slash. No validator change is needed; the `quiz` shape check landed in M28-B9.

## 7. Invariants

As in every prior batch, plus four specific to this unit:

- **Every `b1-u2` lesson stays `emphasisTag: "both"`.** `unitDone()` counts every live lesson regardless of emphasis. Track differences live only in step payloads.
- **The existing 7 lesson ids and every existing text id are unchanged.** Completions and review history carry over; only `order` is renumbered.
- **Learners who already finished `b1-u2` will see it reopen**, with 3 new lessons. `b1-u6` and `b2-u1` show their "builds on" note again until those are done. Nothing locks.
- **Verses are never cut into tiles or gaps** (§4), and commands are reading-only.
- Carried over:
  - schema changes are additive (new objects; the umbrellas kept);
  - the runtime stays buildless, and signed-out makes zero fetches;
  - `buildAudioControl()`/`playArabicAudio()` are untouched;
  - `content:check`, `qa` and `a11y` are clean;
  - every new string is verified, and every Qurʾānic quote is checked.

## 8. Acceptance criteria

1. All five corrections in §3 are gone from every listed location, and the replacement wording is verified.
2. `b1-u2` has 10 lessons in the new order and is completable under general, Quranic and both (validator plus a QA walk under each seeded emphasis).
3. Each deepened lesson shows its track's payload in reading, `choice`, `match`, `cloze` and `build`; `both` sees the shared variant.
4. Recognition **and** production are graded: the relative word, the pointing-back pronoun, the ending after a sister, the right sister, and word order.
5. The lesson checks, the checkpoint and the unit test show a score, emit `InteractionEvent`s against resolving object ids, and lock nothing.
6. With §10.3, the 4 new grammar objects resolve as objectives and read correctly in the Grammar reference.
7. Every Arabic prompt in the unit can be heard; QA's all-units audio check passes with no new allow-list entries.
8. `npm run content:check`, `npm run qa` and `node tools/a11y-audit.js` are clean, with a QA emphasis walk of all 10 lessons.
9. Every new string is verified by the user, and every included verse is checked.

## 9. Build order (after approval)

Two PRs, so the Arabic to verify comes in two halves, each built in QA-gated commits.

**PR A: corrections, the new order, the relative-clause half and the checkpoint**
1. All five §3 corrections and the stale wording, across every listed file, including the إنّ lessons, which are fixed in place now and deepened in PR B.
2. The new `order`, the unit blurb, `gr:relative-resumptive` and `gr:relative-plural`, and the relative-clause texts and checked verses (1:7, 18:1, 106:4, 30:30, 109:6, 96:1). It also adds the lexemes those need.
3. Deepened lessons 1 and 2.
4. Deepened lesson 3.
5. The checkpoint.

**PR A as built (2026-12-20).** Differences from the plan above:
- **The six PR A verses are in, once checked.** The user checked 1:7, 18:1, 106:4, 30:30, 109:6 and 96:1 on 2026-12-20, in learner script as listed in §5.3. Each is a Quranic-track text and grammar example and a reading item: 109:6 and 106:4 in lesson 1, 18:1 and 96:1 in lesson 2, 1:7 and 30:30 in lesson 3. 109:6 and 1:7 also carry the Quranic choice questions in lessons 1 and 3. No verse is cut into build tiles or a gap.
- **No new lexemes.** The verses' words (رَبّ, نَاس, …) are read in context. The §5.2 lexemes come with PR B, where the remaining verses use them as objectives.
- **19 new texts:** 6 possessive and 13 relative-clause sentences, each tagged general, quranic or both. Their `source` is `m20`, since the validator accepts only m8, m11 and m20.
- **One correct order per build.** A relative-clause sentence has a single natural order, so the builds carry no `acceptedOrders`.
- **Lesson 7 named a raw id in learner text.** "from gr:attached-possessive" appeared twice; both are fixed. A QA check now walks every `b1-u2` lesson on each track and fails if learner-facing text names an id.

**PR B: the إنّ half, look-alikes, paragraphs and the unit test**
1. `gr:inna-pronouns` and `gr:inna-or-anna`, plus the إنّ texts, checked verses and remaining lexemes.
2. Deepened lessons 5 and 6.
3. Deepened lesson 7 and the look-alikes lesson.
4. Deepened paragraphs, with al-ʿAṣr.
5. The unit test and the ROADMAP status.

**PR B as built (2026-12-20).** Differences from the plan above:
- **All 14 remaining verses are in**, checked by the user on 2026-12-20 in learner script as listed in §5.3: the core 10 and the 4 extras. Each is a Quranic-track text and a reading item:
  - lesson 5: 2:153, 2:173 and 2:106;
  - lesson 6: 30:6;
  - lesson 7: 12:2, 20:14, 2:37, 78:40 and 61:4;
  - the look-alikes lesson: 2:30, 2:156 and 2:106;
  - paragraphs: 103:1–3, whole, as one text with ۝ between the verses (the same form as 85:21–22);
  - the unit test: 41:30 and 94:6.

  Seven of them also carry choice questions: 2:173, 30:6 (twice), 12:2, 2:30, al-ʿAṣr (twice), 41:30 and 94:6. 2:156 opens lesson 5's explanation as the hook. No verse is cut into build tiles or a gap: a check found no two consecutive verse words in any build or cloze.
- **The 7 lexemes of §5.2** are `lex:wor-11` رَبّ, `lex:adj-23` رَحِيم, `lex:adj-24` غَفُور, `lex:adj-25` قَدِير (Quranic), and `lex:peo-33` نَاس, `lex:adj-26` أَكْثَر, `lex:exp-24` صَبْر (both). Each Quranic word's example is one of the checked verses. They are objectives in lessons 5 (رَحِيم, غَفُور, قَدِير), 6 (نَاس, أَكْثَر), 8 (رَبّ) and 9 (صَبْر). صَبْر is filed under `expressions`, as مُسَاعَدَة is, since `worship` holds only Quranic words.
- **49 new texts:** 33 everyday sentences (17 general, 8 Quranic devotional, 8 both), 2 paragraphs and the 14 verses, all with source `m20`. The weather sentences keep their ids and stay as reading items.
- **`gr:inna-sisters` is shortened**: its attached-pronoun paragraph and its قَالَ sentence now point to `gr:inna-pronouns` and `gr:inna-or-anna`. Both new objects have their own `commonErrors` and examples.
- **Paragraphs (lesson 9):** a second story for the General track (a village trip), and a Friday-at-the-mosque story tagged both, so every track reads three texts: General the two stories and the teacher's trip; Quranic the teacher's trip, the Friday story and al-ʿAṣr.
- **The unit test** is a quiz of 12 (two on unseen sentences), a "spot it in context" choice (General a long new sentence, Quranic 41:30, both 94:6), a match, two clozes and a build.
- **One correct order per build**, as in PR A, so no `acceptedOrders`.
- **QA:** the M28-B11 walk now expects 10 lessons in order (look-alikes eighth, unit test tenth), a 4-question look-alikes check and a 12-question unit test.

## 10. Decisions to confirm

1. **Two PRs as in §9, or one?** *Recommendation: two.* About 35 sentences and up to 20 verses are a lot to verify at once.
2. **Move the plural endings to the front** (§5.4)? *Recommendation: yes.* Without it, إِنَّا and لَعَلَّكُمْ can't be taught in this unit.
3. **Four finer grammar objects** (§5.1) alongside the two umbrellas? *Recommendation: yes*, so that exam results and review target the exact point.
4. **The look-alikes lesson** (§5.4)? *Recommendation: yes.* It is where correction 2 gets practised, and where the commonest learner errors live.
5. **Verses:** which of §5.3's 20 to include. *Recommendation: the core 14, plus any extras you want.* You check each one, against a muṣḥaf or from the links. Any verse not checked is simply left out, and the lesson uses its General payload there.
6. **Sūrat al-ʿAṣr as the Quranic connected text** in lesson 9? *Recommendation: yes.* It is short, whole, widely known, and built from this unit's grammar.
7. **قَالَ stays a B2 lexeme**, used only inside B1 sentences (§5.2)? *Recommendation: yes.* The alternative is to re-level `lex:ver-41` to B1, which changes a B2 lesson's word list.
8. **Exams as in §5.5:** three levels, no pass mark, nothing locks.
9. **Provisional French** for every new and rewritten string? *Recommendation: yes.* The current `b1-u2` lessons have none.
10. **Smart Nudges:** none (*recommended*).

## 11. Risks

- **Case endings.** The unit's core skill is the accusative after a sister, and mistakes creep in with tanwīn (يُسْرًا, كَبِيرًا) and with fronted phrases (94:6). Every ending is checked at build.
- **لَكِنْ before الـ.** Light لَكِنْ becomes لَكِنِ before a word with الـ. Example sentences either avoid that spot or spell it right.
- **Pausal and Qurʾānic spellings.** دِينِ (109:6) and the emphatic لَ (103:2) are explained in notes, so a learner doesn't copy them into everyday writing.
- **Verification load.** This is the main reason for the two-PR split. Nothing Qurʾānic ships unchecked.
- **The QA lang/dir rule.** A title or feedback string that is 50% or more Arabic needs explicit `lang="ar" dir="rtl"` handling. This unit's titles are Arabic-heavy (إِنَّ / أَنَّ…), so each string's Arabic ratio is checked before QA runs.
- **The unit reopens** for learners who finished it (§7). This is expected and honest, as with `b1-u1`.
- **Scope creep.** مَنْ / مَا as relatives, إِنَّمَا and لَا of denial are the obvious next asks. They are past B1 and named in §2.
