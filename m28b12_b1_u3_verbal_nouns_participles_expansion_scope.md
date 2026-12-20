# M28-B12 — B1 Unit 3 expansion: Verbal Nouns & Participles, deeper, with Forms II–X and exams

**Status:** ◐ Approved 2026-12-20: all ten §10 recommendations, and all 20 verses in §5.3 checked by the user, so all 20 are included. PR A (corrections, Form I and the checkpoint) merged via PR #94 (2026-12-20). PR B (Forms II–X, look-alikes, reading with al-Fātiḥa, the unit test) is built on branch `claude/m28b12-b1-u3-expansion-b` and checked (§9); it is not yet in review.

**Parent:** [ROADMAP.md](ROADMAP.md) M28 · revisits `b1-u3`, which shipped in M28-B4 ([m28b4_b1_dual_track_content_scope.md](m28b4_b1_dual_track_content_scope.md)). It follows the pattern of [m28b9](m28b9_b1_u1_derived_forms_expansion_scope.md) (`b1-u1`) and [m28b11](m28b11_b1_u2_relative_clauses_expansion_scope.md) (`b1-u2`), and reuses their machinery: per-track `variants`, track-tagged reading items, `choice`/`match`/`cloze`/`build`, the `quiz` step, the `role-pattern` step, and M28-B9/B10's audio options.

---

## 1. What this is

`b1-u3` (Verbal Nouns & Participles) is the thinnest unit at B1:

- **2 lessons, and 2 graded questions in the whole unit.** Each lesson has an explanation, 5–6 example sentences, one multiple-choice question and the end screen. Lesson 2 also has a doer/done-to colour display. `b1-u1` now has 12 lessons and `b1-u2` has 10.
- **Form I only.** The unit teaches فَاعِل (كَاتِب) and مَفْعُول (مَكْتُوب) and a handful of Form I maṣdars. But its prerequisite is `b1-u1`, which teaches Forms II–X, and the maṣdars and participles of those forms are **regular and the most useful part**: تَعْلِيم, إِسْلَام, اِسْتِغْفَار; مُعَلِّم, مُسْلِم, مُبَارَك. None of them is taught.
- **Recognition only.** Nothing asks the learner to choose the right shape for a sentence (___ الْعَرَبِيَّةِ جَمِيلَةٌ: دِرَاسَةُ / دَارِسُ / دَرَسَ), to tell مُعَلِّم from مُعَلَّم, or to build a phrase.
- **No grammar object of its own.** Both lessons point only at `gr:root-pattern`, an A2 object. Review can't tell a maṣdar mistake from a participle mistake.
- **No consolidation and no test.** There is no lesson check, checkpoint or unit test.
- **Two claims that mislead** (§3).

Already done: the dual-track layer (M28-B4 built it for this unit) and audio on every prompt (M28-B10, #86).

Nothing lists `b1-u3` as a prerequisite, but its words are reused: the B1 listening lesson (`b1-u5`) uses قِرَاءَة and عِبَادَة, the writing lesson (`b1-u6`) uses كِتَابَة and ذِكْر, the unvowelled-reading lesson (`b1-u4`) explains عَالِم, and `b1-u1`'s root-families lesson uses عِلْم.

This batch makes the unit **bigger**: 2 lessons deepened and 6 new, about 28 new words, about 30 new everyday sentences and up to 20 new verses. It adds **exams at three levels** (lesson check, checkpoint, unit test) and **fixes two errors** (§3).

### The hook: both tracks already use these words

- **General:** the learner has said طَالِب ("student", the one who seeks), مُعَلِّم, مَشْغُول, مُتْعَب and اِمْتِحَان since A0–A1. Every one is a participle or a maṣdar. مُعَلِّم is the participle of عَلَّمَ, a Form II verb from `b1-u1`; مُتْعَب is the passive participle of the Form IV أَتْعَبَ ("made tired"); اِمْتِحَان is a Form VIII maṣdar.
- **Quranic:** al-Fātiḥa, recited at least 17 times a day in the five prayers, is full of this unit's grammar. الْحَمْدُ is a maṣdar; مَالِكِ, الْمُسْتَقِيمَ, الْمَغْضُوبِ and الضَّالِّينَ are participles. And verses the user has already checked use them too: لَحَافِظُونَ (15:9), جَاعِلٌ (2:30), رَاجِعُونَ (2:156), الصَّابِرِينَ (2:153), مَحْفُوظٍ (85:22), مَرْصُوصٌ (61:4), كَاتِبٌ (2:282).

## 2. Scope boundary

**In:** `b1-u3` only:
- the corrections in §3;
- the 2 lessons, deepened in place;
- 6 new lessons (a checkpoint, the maṣdars of Forms II–X, the participles of Forms II–X, a look-alikes lesson, a reading lesson and a unit test);
- the sentences, verses and words those lessons need;
- four grammar objects (§5.1).

**Out:**
- **Weak roots.** The maṣdars and participles of hollow, defective and doubled verbs (قَوْل / قَائِل, دُعَاء / دَاعٍ, ضَالّ) belong with the weak verbs at B2 (`b2-u3`). The words already in the course (دُعَاء) stay, and verses that contain such forms (الْمُسْتَقِيمَ, الضَّالِّينَ) are read with a note, never drilled.
- **Form IX**, as in `b1-u1`.
- **Nouns of place and instrument** (مَكْتَب, مَدْرَسَة, مِفْتَاح). `gr:root-pattern` covers them at A2; here they appear only as look-alikes (مَكْتُوب is not مَكْتَب).
- **Intensive adjectives** (رَحِيم, غَفُور, تَوَّاب, عَلِيم). They look like participles but are a different family. They are named once in the look-alikes lesson, so a learner doesn't call رَحِيم a participle.
- **A maṣdar or participle that works like a verb**, taking its own object (قِرَاءَةُ الطَّالِبِ الْكِتَابَ, أَنَا فَاهِمٌ الدَّرْسَ). B1 teaches the maṣdar with an iḍāfa (قِرَاءَةُ الْكِتَابِ). 2:30's جَاعِلٌ … خَلِيفَةً is read, not explained.
- **The cognate accusative** (وَكَلَّمَ اللَّهُ مُوسَى تَكْلِيمًا, 4:164). It is shown because it puts a Form II verb next to its own maṣdar; the construction is named in a reading note, never drilled.
- **The case endings of sound plurals** (ـِينَ, ـَاتٍ). Verses such as 2:195 and 33:35 are read with a note; production stays with ـُونَ in sentences the learner writes.
- **The maṣdar with مَـ** (مَرْجِع), **أَنْ + verb** (B2), **imperatives** (reading only), full iʿrāb, any runtime engine change, and anything past B1.

## 3. Corrections (fix first, whatever else is decided)

A check of the current content found two claims that would mislead a learner:

1. **"From a verb's root you get two … words … Same three letters, opposite roles."** Not every verb has a passive participle. A verb that takes no object has only the active one: ذَهَبَ → ذَاهِب, جَلَسَ → جَالِس, رَجَعَ → رَاجِع (رَاجِعُونَ, 2:156), and there is no "مَذْهُوب". If such a verb works through a preposition, its passive participle keeps the preposition: غَضِبَ عَلَى → الْمَغْضُوبِ عَلَيْهِمْ (1:7). The fix teaches the rule and drills it, since inventing a passive participle is a common learner error.
   *Where it appears:* `b1-dual-participles` explain body[0] and body[2].
2. **The maṣdar is taught as something you make from the verb, with no warning that a Form I maṣdar can't be worked out.** Four of the lesson's six examples share one pattern (كِتَابَة, قِرَاءَة, دِرَاسَة, عِبَادَة), so it looks like a rule, and its question asks for "the maṣdar of this verb" as if it could be derived. But ذَهَبَ gives ذَهَاب, جَلَسَ gives جُلُوس and عَمِلَ gives عَمَل. A learner who follows the pattern invents "ذِهَابَة". The fix: a Form I maṣdar is learned with its verb, like a broken plural with its noun; the maṣdars of Forms II–X follow one pattern per form (§5.4).
   *Where it appears:* `b1-dual-verbal-nouns` explain body[0]–[1] and its blurb in `curriculum.json`; the `b1-u3` unit blurb.

**Also loose wording, fixed in the same pass:**
- **God is called "the done-to".** The participles lesson reads اللهُ مَعْبُودٌ as "God is worshipped (the done-to)", and `lex:wor-9`'s example is the same sentence. The grammar label is right; the wording is wrong for the Quranic track. It becomes "God is the One worshipped", and the label goes on the pattern, not on God.
- **The spelling اللهُ** in this unit's sentences (ذِكْرُ اللهِ in the maṣdar lesson and in `lex:wor-5`'s example; اللهُ مَعْبُودٌ) becomes اللَّهُ, as in the unit's verses.
- **"الْعِلْمُ عَمَلٌ" ("Knowledge is action")** reads as a slogan, not a plain sentence. It is replaced.
- **French:** the maṣdar lesson calls the done-to "le complément" (the object). The passive participle names what undergoes the action; it becomes « ce qui subit l'action ».

The M28-B4 scope doc keeps its historical wording; it is a record, not content.

## 4. Source & provenance (standing rule 1)

There is no pack for B1:
- Every string is authored from the app's leveled lexicon and **verified by the user** before merge.
- Every Qurʾānic quotation is **checked by the user**, and none is built until checked.
- English glosses of verses are **original literal working glosses**, never a published translation.
- Verses are shown **whole as cited**, in reading and in choice prompts only. They are never cut into `build` tiles or `cloze` gaps. Track-specific `cloze` and `build` items use devotional sentences that are not verse text (قِرَاءَةُ الْقُرْآنِ عِبَادَةٌ).
- French stays provisional until M29.
- The `reference/` PDFs are not a source for this unit.

**The learner script** is the one used in M28-B9 and M28-B11, from quran.com's simple (imlaei) text:
- a sukūn on every unvowelled letter (تَنزِيلٌ → تَنْزِيلٌ, عِندَ → عِنْدَ);
- عَلَى for عَلَىٰ, and مُوسَى for مُوسَىٰ;
- verse-stop marks dropped;
- no assimilation shadda across words (مِّن رَّبِّ → مِنْ رَبِّ, وَقُل رَّبِّ → وَقُلْ رَبِّ).

**One new spelling:** الرَّحْمٰنِ keeps its dagger alif, as لٰكِنَّ does (and as the note on رَحِيم, from M28-B11, already writes it). Without it, a learner would read raḥman with a short a.

## 5. Content deliverables

### 5.1 Grammar objects

- **`gr:root-pattern`** (A2) stays as the prerequisite, since the existing lessons point at it.
- **New**, each B1 and dual-labelled (`Term (العربية) → English functional meaning`, the M28-B4 convention):
  - **`gr:masdar`** (الْمَصْدَر → the action as a noun): what a maṣdar is; Form I maṣdars learned one by one (§3.2); the maṣdar as subject or object, and in an iḍāfa with what it acts on (قِرَاءَةُ الْكِتَابِ, ذِكْرُ اللَّهِ);
  - **`gr:derived-masdar`**: one maṣdar pattern per form, II تَفْعِيل, III مُفَاعَلَة (sometimes فِعَال), IV إِفْعَال, V تَفَعُّل, VI تَفَاعُل, VII اِنْفِعَال, VIII اِفْتِعَال, X اِسْتِفْعَال;
  - **`gr:active-participle`** (اِسْم الْفَاعِل → the doer): فَاعِل for Form I; for Forms II–X, مُـ with a kasra before the last root letter (مُعَلِّم, مُسَافِر, مُسْلِم, مُتَعَلِّم, مُسْتَمِع); used as a noun ("a writer") or as an adjective ("going, sitting");
  - **`gr:passive-participle`** (اِسْم الْمَفْعُول → the done-to): مَفْعُول for Form I; for Forms II–X, مُـ with a fatḥa before the last root letter (مُعَلَّم, مُبَارَك, مُغْلَق, مُرْسَل); only from a verb that takes an object, or with its preposition (§3.1).

  Each has `prereqs` on `gr:root-pattern` (and the derived ones on `gr:derived-verb-forms`), `examples` (text ids) and its own `commonErrors`, so exam answers and M19 review track **which** of these a learner keeps missing.

### 5.2 Vocabulary

About **28 new lexemes**, all B1. The unit is about word-building, so the words are its content; each one is a maṣdar or participle of a verb the learner already knows, or a word the verses need.

| Word | Gloss | Kind | Track |
|---|---|---|---|
| حَمْد | praise | maṣdar, Form I | both |
| شُكْر | gratitude | maṣdar, Form I | both |
| نَوْم | sleep | maṣdar, Form I | general |
| ذَهَاب | going | maṣdar, Form I (ذَهَبَ) | both |
| جَالِس | sitting | active participle, Form I | both |
| مَفْتُوح | open | passive participle, Form I | both |
| مَعْرُوف | well known; what is right | passive participle, Form I | both |
| قَارِئ | reader, reciter | active participle, Form I | both |
| صَابِر | patient | active participle, Form I | both |
| سَاكِن | resident, inhabitant | active participle, Form I | general |
| حَافِظ | guardian; one who knows the Qur'an by heart | active participle, Form I | quranic |
| خَالِق | Creator | active participle, Form I | quranic |
| تَعْلِيم | teaching, education | maṣdar, Form II (عَلَّمَ) | both |
| تَنْزِيل | sending down, revelation | maṣdar, Form II (نَزَّلَ) | quranic |
| إِسْلَام | Islam, submission | maṣdar, Form IV (أَسْلَمَ) | both |
| إِيمَان | faith | maṣdar, Form IV (آمَنَ) | quranic |
| تَعَاوُن | cooperation | maṣdar, Form VI (تَعَاوَنَ) | both |
| اِنْتِظَار | waiting | maṣdar, Form VIII (اِنْتَظَرَ) | general |
| اِسْتِقْبَال | reception, welcome | maṣdar, Form X (اِسْتَقْبَلَ) | general |
| اِسْتِغْفَار | asking forgiveness | maṣdar, Form X (اِسْتَغْفَرَ) | quranic |
| مُسْلِم | Muslim | active participle, Form IV | both |
| مُسَافِر | traveller | active participle, Form III (سَافَرَ) | general |
| مُغْلَق | closed | passive participle, Form IV (أَغْلَقَ) | general |
| مُتَعَلِّم | learner | active participle, Form V (تَعَلَّمَ) | general |
| مُسْتَمِع | listener | active participle, Form VIII (اِسْتَمَعَ) | general |
| مُسْتَعْمَل | used, second-hand | passive participle, Form X (اِسْتَعْمَلَ) | general |
| مُحْسِن | one who does good | active participle, Form IV (أَحْسَنَ) | quranic |
| مُرْسَل | one sent, a messenger | passive participle, Form IV (أَرْسَلَ) | quranic |

**Existing words get a note** (additive), so the hook shows in the word list: طَالِب, مُعَلِّم, مُؤْمِن, عَامِل, مَشْغُول, مُتْعَب and مُبَارَك (`lex:adj-18`, A1: the passive participle of بَارَكَ) get "participle of …", and اِمْتِحَان and مُسَاعَدَة get "maṣdar of Form VIII / III". Their ids, glosses and levels don't change. مُبَارَك becomes an objective of lesson 5.

A Quranic word whose only example is a verse lands with that verse, as اِنْفَطَرَ did in M28-B9. Since M14.3, finishing a lesson adds its words to Flashcards; Quranic-only words stay hidden on the General track.

### 5.3 Texts

**About 30 new everyday sentences.** Each is fully vowelled and stays within course vocabulary. Drafts, all to be checked at build:

| Lesson | Draft | English | Track |
|---|---|---|---|
| Maṣdar | دِرَاسَةُ الْعَرَبِيَّةِ جَمِيلَةٌ. | Studying Arabic is beautiful. | both |
| | أُرِيدُ الذَّهَابَ إِلَى الْقَرْيَةِ. | I want to go to the village. (the maṣdar as an object) | general |
| | النَّوْمُ قَبْلَ الِامْتِحَانِ مُهِمٌّ. | Sleep before the exam is important. | general |
| | قِرَاءَةُ الْقُرْآنِ عِبَادَةٌ. | Reading the Qur'an is worship. | quranic |
| | الْحَمْدُ وَالشُّكْرُ لِلَّهِ. | Praise and thanks belong to God. | both |
| Participles | الْمَكْتَبَةُ مَفْتُوحَةٌ الْيَوْمَ. | The library is open today. | both |
| | هَذَا الْكَاتِبُ مَعْرُوفٌ. | This writer is well known. | general |
| | الطُّلَّابُ ذَاهِبُونَ إِلَى الْمَدْرَسَةِ. | The students are going to school. (no "مَذْهُوب") | general |
| | الرِّسَالَةُ مَكْتُوبَةٌ بِالْعَرَبِيَّةِ. | The letter is written in Arabic. | both |
| | الْقَارِئُ جَالِسٌ فِي الْمَسْجِدِ. | The reciter is sitting in the mosque. | quranic |
| | أَخِي حَافِظٌ لِلْقُرْآنِ. | My brother knows the Qur'an by heart. | quranic |
| Derived maṣdar | التَّعَاوُنُ بَيْنَ الطُّلَّابِ جَمِيلٌ. | Cooperation between the students is beautiful. | both |
| | الِانْتِظَارُ فِي الْمَطَارِ طَوِيلٌ. | The wait at the airport is long. | general |
| | مَكْتَبُ الِاسْتِقْبَالِ قَرِيبٌ مِنَ الْبَابِ. | The reception desk is near the door. | general |
| | شُكْرًا عَلَى الْمُسَاعَدَةِ. | Thanks for the help. | general |
| | تَعْلِيمُ الْقُرْآنِ عَمَلُ الْإِمَامِ. | Teaching the Qur'an is the imam's work. | quranic |
| Derived participles | الْمُسَافِرُونَ فِي الْمَطَارِ. | The travellers are at the airport. | general |
| | الْبَابُ مُغْلَقٌ لٰكِنَّ النَّافِذَةَ مَفْتُوحَةٌ. | The door is closed, but the window is open. | general |
| | هَذِهِ سَيَّارَةٌ مُسْتَعْمَلَةٌ. | This is a used car. | general |
| | عِيدٌ مُبَارَكٌ! | Blessed Eid! | both |
| | رَمَضَانُ شَهْرٌ مُبَارَكٌ. | Ramadan is a blessed month. | quranic |
| | الْمُسْلِمُونَ فِي الْمَسْجِدِ. | The Muslims are in the mosque. | quranic |

The rest (the look-alike pairs, the General reading text, and the `cloze` and `build` sentences) are drafted at build, in the same style.

**Qurʾānic verses: 20 candidates, all to be checked by the user.** The text below is quran.com's, fetched on 2026-12-20 and put in learner script (§4). Each link opens the verse for checking. Each was chosen because the verse *is* the point being taught. Fragments are marked, and each is shown whole as cited. The **core 14** give every lesson its Quranic payload; the 6 **extras** make the unit richer if you want them.

| # | Ref | Text (learner script) | Teaches | Lesson | |
|---|---|---|---|---|---|
| 1 | [13:28](https://quran.com/13/28) (closing sentence) | أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ | ذِكْر in an iḍāfa: "the remembrance of God" | Maṣdar | core |
| 2 | [20:114](https://quran.com/20/114) (closing phrase) | وَقُلْ رَبِّ زِدْنِي عِلْمًا | عِلْم; a well-known duʿāʾ. A command, so reading only | Maṣdar | core |
| 3 | [59:24](https://quran.com/59/24) (opening phrase) | هُوَ اللَّهُ الْخَالِقُ الْبَارِئُ الْمُصَوِّرُ | two Form I active participles and one Form II (مُصَوِّر) side by side | Participles; Derived participles | core |
| 4 | [35:1](https://quran.com/35/1) (opening phrase) | الْحَمْدُ لِلَّهِ فَاطِرِ السَّمَاوَاتِ وَالْأَرْضِ | فَاطِر; فَطَرَ (30:30) and اِنْفَطَرَ (82:1) are already in the app | Participles | core |
| 5 | [7:157](https://quran.com/7/157) (phrase) | الَّذِي يَجِدُونَهُ مَكْتُوبًا عِنْدَهُمْ فِي التَّوْرَاةِ وَالْإِنْجِيلِ | مَكْتُوب, the lesson's own word; الَّذِي + ـهُ from `b1-u2` | Participles | core |
| 6 | [52:1–2](https://quran.com/52/1-2) | وَالطُّورِ ۝ وَكِتَابٍ مَسْطُورٍ | مَسْطُور, a passive participle on a new root | Participles | core |
| 7 | [56:80](https://quran.com/56/80) | تَنْزِيلٌ مِنْ رَبِّ الْعَالَمِينَ | تَنْزِيل, the Form II maṣdar of نَزَّلَ (`b1-u1`) | Derived maṣdar | core |
| 8 | [4:164](https://quran.com/4/164) (closing phrase) | وَكَلَّمَ اللَّهُ مُوسَى تَكْلِيمًا | a Form II verb next to its own maṣdar | Derived maṣdar | core |
| 9 | [3:19](https://quran.com/3/19) (opening phrase) | إِنَّ الدِّينَ عِنْدَ اللَّهِ الْإِسْلَامُ | إِسْلَام, a Form IV maṣdar; إِنَّ from `b1-u2` | Derived maṣdar | core |
| 10 | [38:29](https://quran.com/38/29) (opening phrase) | كِتَابٌ أَنْزَلْنَاهُ إِلَيْكَ مُبَارَكٌ | مُبَارَك, a passive participle (fatḥa) of بَارَكَ | Derived participles | core |
| 11 | [2:195](https://quran.com/2/195) (closing phrase) | إِنَّ اللَّهَ يُحِبُّ الْمُحْسِنِينَ | مُحْسِن, a Form IV active participle (kasra) | Derived participles | core |
| 12 | [3:159](https://quran.com/3/159) (closing phrase) | إِنَّ اللَّهَ يُحِبُّ الْمُتَوَكِّلِينَ | مُتَوَكِّل, Form V; 3:160's يَتَوَكَّلِ is already in the app | Derived participles | core |
| 13 | [36:3](https://quran.com/36/3) | إِنَّكَ لَمِنَ الْمُرْسَلِينَ | مُرْسَل "one sent": the fatḥa that makes it passive | Look-alikes | core |
| 14 | [1:1–7](https://quran.com/1) (the whole sūra) | بِسْمِ اللَّهِ الرَّحْمٰنِ الرَّحِيمِ ۝ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ۝ الرَّحْمٰنِ الرَّحِيمِ ۝ مَالِكِ يَوْمِ الدِّينِ ۝ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۝ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۝ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ | the maṣdar الْحَمْدُ and the participles مَالِكِ, الْمُسْتَقِيمَ, الْمَغْضُوبِ (with its preposition, §3.1) and الضَّالِّينَ. 1:2, 1:5, 1:6 and 1:7's opening are already checked; **to check: 1:1, 1:3, 1:4 and the rest of 1:7** | Reading | core |
| 15 | [33:35](https://quran.com/33/35) (opening of a long list) | إِنَّ الْمُسْلِمِينَ وَالْمُسْلِمَاتِ وَالْمُؤْمِنِينَ وَالْمُؤْمِنَاتِ | Form IV participles, men and women | Derived participles | extra |
| 16 | [75:17](https://quran.com/75/17) | إِنَّ عَلَيْنَا جَمْعَهُ وَقُرْآنَهُ | قُرْآن used as a maṣdar, "its recitation", next to جَمْع | Maṣdar | extra |
| 17 | [109:3](https://quran.com/109/3) | وَلَا أَنْتُمْ عَابِدُونَ مَا أَعْبُدُ | عَابِد, the lesson's own word, in the plural | Participles | extra |
| 18 | [56:77–78](https://quran.com/56/77-78) | إِنَّهُ لَقُرْآنٌ كَرِيمٌ ۝ فِي كِتَابٍ مَكْنُونٍ | مَكْنُون "well guarded" | Participles | extra |
| 19 | [2:184](https://quran.com/2/184) (opening phrase) | أَيَّامًا مَعْدُودَاتٍ | مَعْدُود "counted": a passive participle in the plural | Unit test | extra |
| 20 | [3:17](https://quran.com/3/17) (closing phrase) | وَالْمُسْتَغْفِرِينَ بِالْأَسْحَارِ | مُسْتَغْفِر, Form X, from اِسْتَغْفَرَ (`b1-u1`) | Derived participles | extra |

**Reused, already checked by the user** (no new check needed): 15:9 (الذِّكْرَ, لَحَافِظُونَ), 85:21–22 (مَحْفُوظٍ), 61:4 (مَرْصُوصٌ), 2:30 (جَاعِلٌ), 2:153 (الصَّابِرِينَ), 2:156 (رَاجِعُونَ), 103:1–3 (الصَّبْرِ, الصَّالِحَاتِ), 2:282 (كَاتِبٌ), 3:160 (الْمُؤْمِنُونَ), 41:30 (اسْتَقَامُوا, the verb behind الْمُسْتَقِيمَ) and 2:173 (غَفُورٌ رَحِيمٌ, the look-alikes lesson's intensive adjectives). They join this unit's reading items and grammar examples under their existing ids. 1:6 and 2:183 (الصِّيَامُ) are B2 texts, so they can be reading items here but not lesson objectives; al-Fātiḥa whole (#14) is a new B1 text.

**Not proposed:** 35:28 and 3:7 (عُلَمَاء, الرَّاسِخُونَ فِي الْعِلْمِ) use إِنَّمَا or a long context; 4:103 (كِتَابًا مَوْقُوتًا) puts كَانَ inside إِنَّ, which is too much for one item.

### 5.4 Lessons: 2 deepened, 6 new, 8 in all

The existing lesson ids stay, so progress and completions carry over. Every lesson stays `emphasisTag: "both"` (§7).

| Order | Lesson | Status |
|---|---|---|
| 1 | `b1-dual-verbal-nouns`: the Form I maṣdar, learned with its verb (correction 2), and the maṣdar in an iḍāfa | deepened |
| 2 | `b1-dual-participles`: فَاعِل and مَفْعُول; no passive participle without an object (correction 1) | deepened |
| 3 | **`b1-verbal-nouns-checkpoint`**: Checkpoint, one root and its three shapes | **new** |
| 4 | **`b1-derived-masdar`**: the maṣdars of Forms II–X, one pattern per form | **new** |
| 5 | **`b1-derived-participles`**: مُـ, a kasra for the doer and a fatḥa for the done-to | **new** |
| 6 | **`b1-verbal-nouns-look-alikes`**: words that look alike and are different | **new** |
| 7 | **`b1-verbal-nouns-reading`**: connected texts; al-Fātiḥa whole on the Quranic track | **new** |
| 8 | **`b1-verbal-nouns-unit-test`**: Unit test | **new** |

**A grammar lesson** (1, 2, 4 and 5) has the same steps as `b1-u1` and `b1-u2`:
1. `explain`: dual-labelled, opening on the hook, with `previewAudio`.
2. `reading-practice`: authored items, each track-tagged, so every learner sees at least 3.
3. `exercise` `choice` with `variants`: the track's sentence or verse ("In 38:29, which word is the passive participle?").
4. `exercise` `match` with `variants` and `speakTiles`: verb ↔ maṣdar, verb ↔ participle, form ↔ pattern.
5. `exercise` `cloze` with `variants` and `listenAfter`, for **production**: the right shape in a sentence.
   - ___ الْعَرَبِيَّةِ جَمِيلَةٌ: دِرَاسَةُ / دَارِسُ / دَرَسَ;
   - الْبَابُ ___: مُغْلَقٌ / مُغْلِقٌ / إِغْلَاقٌ;
   - هَذِهِ سَيَّارَةٌ ___: مُسْتَعْمَلَةٌ / مُسْتَعْمِلَةٌ / اِسْتِعْمَالٌ.

   Each gap has exactly one right answer; a distractor that would also make sense is not used.
6. `role-pattern` (lessons 2 and 5): the doer and done-to shown in colour, as today, now also for مُعَلِّم / مُعَلَّم.
7. `exercise` `build` (lessons 1 and 2) with `variants` and `listenAfter`, where word order is the point: a maṣdar with its iḍāfa (دِرَاسَةُ / الْعَرَبِيَّةِ / جَمِيلَةٌ), a noun with its participle (الرِّسَالَةُ / مَكْتُوبَةٌ / بِالْعَرَبِيَّةِ). `acceptedOrders` where a second order is also right. Never verse tiles.
8. `practice-choice`: the rule behind it, track-neutral. Today's question is kept, rewritten.
9. `quiz`: the **lesson check** (§5.5).
10. `complete`.

**The new lessons:**
- **Checkpoint** (after lesson 2): a short `explain` table (one root, three shapes: كِتَابَة / كَاتِب / مَكْتُوب), then the checkpoint exam (§5.5).
- **Look-alikes**, one step per group:
  - عِلْم / عَالِم / عَالَم / مَعْلُوم: knowledge, scholar, world, known (رَبِّ الْعَالَمِينَ, 1:2, is "the worlds", not "the scholars");
  - مَكْتُوب / مَكْتَب / مَكْتَبَة: written, desk, library (a participle against nouns of place);
  - مُعَلِّم / مُعَلَّم, مُرْسِل / مُرْسَل: one vowel decides who does what (36:3);
  - رَحِيم, غَفُور: they look like participles and are not (2:173), named once.

  Steps: `explain`, track-tagged `reading-practice`, `choice` ×2 with `variants`, `cloze` ×2, `match`, a `quiz` of 4, and `complete`.
- **Reading:**
  - **General:** a new short text that uses the unit (a library that is open, a student who is learning, a teacher who is well known, waiting for the reception);
  - **Quranic:** **al-Fātiḥa, whole** (§5.3, #14);
  - **Both:** sees both.

  Steps: comprehension `choice` with `variants` ("Whose path do we ask for?"), a "find it" `choice` (the maṣdar, or the passive participle), a `cloze`, and a lesson check.
- **Unit test** (§5.5).

### 5.5 Exams, at three levels

| Level | Where | What |
|---|---|---|
| **Lesson check** | The end of lessons 1, 2, 4 and 5 (4 questions in the look-alikes lesson) | A `quiz` of 3: the rule, a production item, and from lesson 2 on **one spaced-review question on an earlier lesson**. Shows "You got 2 / 3". |
| **Checkpoint** | Lesson 3 | A `quiz` of 8 on lessons 1–2, a `match` (root → its three shapes, per track), and 2 `cloze` items (the maṣdar; the participle, per track). |
| **Unit test** | Lesson 8 | A `quiz` of 12 built on the real traps (below), with **2 transfer items**: a known verb whose maṣdar or participle the learner hasn't seen (تَذَكَّرَ → تَذَكُّر; اِنْتَظَرَ → مُنْتَظِر). Then a "spot it in context" `choice` with `variants` (Quranic 59:24, "which is the Form II participle?"; General a long new sentence; Both 1:7, "which is the passive participle?"), a `match`, 2 `cloze` items and 1 `build`, each per track. |

The unit test's traps:
- the maṣdar, the doer and the done-to from one root;
- a Form I maṣdar can't be guessed (ذَهَاب, not "ذِهَابَة");
- no passive participle from a verb with no object ("مَذْهُوب"), but الْمَغْضُوبِ عَلَيْهِمْ with its preposition;
- a kasra or a fatḥa: مُعَلِّم / مُعَلَّم, مُرْسِل / مُرْسَل;
- the right maṣdar pattern for the form (اِسْتِفْعَال for X; إِفْعَال for IV);
- عَالِم or عَالَم; مَكْتُوب or مَكْتَب.

The rules are the same as in `b1-u1` and `b1-u2`. There is no pass mark and nothing locks. Every graded answer emits an `InteractionEvent`, so M19 review brings weak points back, to the specific grammar object. `quiz` questions are track-neutral, because `renderQuizStep` doesn't read `variants`. Every verse question is therefore a `choice` step with `variants`.

### 5.6 Nudges

The existing nudge on `b1-dual-participles` (General → Quranic, 2:282 كَاتِبٌ) stays as it is. No new nudges, matching the user's choice in m28b7, m28b9 and m28b11.

## 6. Schema & engine

**No runtime change.** Every step type and option already exists in `index.html`:
- `variants`, `match`, `cloze`, `build`, `role-pattern`, `practice-choice`, `quiz`, and track-tagged reading items;
- the audio options from M28-B9 and M28-B10: `audioText`, `previewAudio`, `speakTiles`, `listenAfter` on `cloze` and on word-order `build`.

Every new step carries its audio field, or QA's all-units audio check (M28-B10) fails. No validator change is needed. QA's emphasis walk (M28-B9/B11) gets a `b1-u3` check: 8 lessons in order, the checkpoint's 8 questions, the unit test's 12, enough reading items per track, and no raw ids in learner text.

## 7. Invariants

As in every prior batch, plus four specific to this unit:

- **Every `b1-u3` lesson stays `emphasisTag: "both"`.** `unitDone()` counts every live lesson regardless of emphasis. Track differences live only in step payloads.
- **The 2 existing lesson ids, every existing lexeme id and gloss, and the 2:282 text are unchanged.** Completions and review history carry over. The `b1-u4`, `b1-u5` and `b1-u6` lessons that use its words keep working as they do now.
- **Learners who already finished `b1-u3` will see it reopen**, with 6 new lessons. Nothing locks.
- **Verses are never cut into tiles or gaps** (§4), and commands are reading-only.
- Carried over:
  - schema changes are additive (new objects and lexemes; notes added, none removed);
  - the runtime stays buildless, and signed-out makes zero fetches;
  - `buildAudioControl()`/`playArabicAudio()` are untouched;
  - `content:check`, `qa` and `a11y` are clean;
  - every new string is verified, and every Qurʾānic quote is checked.

## 8. Acceptance criteria

1. Both corrections in §3 and the loose wording are gone from every listed location, and the replacement wording is verified.
2. `b1-u3` has 8 lessons in the new order and is completable under general, Quranic and both (validator plus a QA walk under each seeded emphasis).
3. Each grammar lesson shows its track's payload in reading, `choice`, `match` and `cloze`; `both` sees the shared variant.
4. Recognition **and** production are graded: the right shape for a sentence, kasra or fatḥa, the derived maṣdar pattern, and word order.
5. The lesson checks, the checkpoint and the unit test show a score, emit `InteractionEvent`s against resolving object ids, and lock nothing.
6. The 4 new grammar objects resolve as objectives and read correctly in the Grammar reference.
7. Every Arabic prompt in the unit can be heard; QA's all-units audio check passes with no new allow-list entries.
8. `npm run content:check`, `npm run qa` and `node tools/a11y-audit.js` are clean, with a QA emphasis walk of all 8 lessons.
9. Every new string is verified by the user, and every included verse is checked.

## 9. Build order (after approval)

Two PRs, so the Arabic to verify comes in two halves, each built in QA-gated commits.

**PR A: corrections, Form I and the checkpoint**
1. The corrections and loose wording (§3), the 4 grammar objects, and the Form I words.
2. Deepened lesson 1, with its verses (#1, #2, and #16 if chosen).
3. Deepened lesson 2, with its verses (#3–#6, and #17–#18 if chosen).
4. The checkpoint, and the QA check for lessons 1–3.

**PR A as built (2026-12-20).** On branch `claude/m28b12-b1-u3-expansion-a`, cut from the scope branch:
- **Corrections (§3):** both errors and all the loose wording are fixed in the lessons, the lesson and unit blurbs, and the examples of `lex:wor-5` and `lex:wor-9`. The old "الْعِلْمُ عَمَلٌ" item is replaced by طَلَبُ الْعِلْمِ مُهِمٌّ ("Seeking knowledge is important"), whose طَلَب links to طَالِب.
- **Grammar:** `gr:masdar`, `gr:active-participle` and `gr:passive-participle`. `gr:derived-masdar` moves to PR B, with the lesson that teaches it, so it never ships without examples.
- **Words:** the 12 Form I words, with two changes from the draft:
  - ذَهَاب ("going") replaces سَفَر. Dictionaries treat سَفَر as a noun linked to سَافَرَ (Form III), not clearly as a Form I maṣdar, while ذَهَاب is the exact word the lesson's warning is about.
  - شُكْر is glossed "gratitude", so it can't collide with شُكْرًا ("thank you", A0) in a vocabulary quiz.
- **Notes:** طَالِب, مَشْغُول and عَامِل get their Form I notes. The derived-form notes come in PR B.
- **Texts:** 15 everyday sentences and the 9 PR A verses (#1–#6 and the extras #16–#18), with the verse text taken exactly from the table above.
- **Lessons:**
  - Lesson 1 is deepened: explain, 13 track-tagged reading items, `choice`, `match`, `cloze`, `build`, `practice-choice`, a lesson check of 3, and complete.
  - Lesson 2 is deepened: explain, role-pattern, two reading steps (the doer, then the done-to; 12 and 10 items), `choice`, `match`, `cloze`, `build`, `practice-choice`, a lesson check of 3 with one review question, and complete. The reading steps reuse 15:9 (لَحَافِظُونَ) and 85:21–22 (مَحْفُوظٍ), both checked earlier.
  - The new `b1-verbal-nouns-checkpoint` has an explain, a quiz of 8, a `match` and 2 `cloze` items.
- **QA:** an `M28-B12` emphasis walk checks the three lessons in order, the checkpoint's 8 questions, at least 3 reading items per track and no raw ids.

**PR B: Forms II–X, look-alikes, reading and the unit test**
1. The derived words, and lessons 4 and 5 with their verses (#7–#12, and #15, #20 if chosen).
2. The look-alikes lesson (#13).
3. The reading lesson, with al-Fātiḥa (#14).
4. The unit test (and #19 if chosen), the QA check for all 8 lessons, and the ROADMAP status.

**PR B as built (2026-12-20).** On branch `claude/m28b12-b1-u3-expansion-b`, cut from `main` after PR #94:
- **Grammar:** `gr:derived-masdar` (B1), placed after `gr:masdar`. It gives the one pattern per form (II تَفْعِيل to X اِسْتِفْعَال), the two shortcuts (V and VI put a ḍamma before the last root letter; VII, VIII and X put a kasra on the second letter and a long ā before the last), and the الِـ spelling. It has 11 examples and 4 common errors. `gr:active-participle` and `gr:passive-participle` gain the derived examples.
- **Words:** the 16 derived words of §5.2, plus عَالَم ("world"), which the look-alikes lesson needs next to عِلْم and عَالِم. That makes 29 words for the unit, not 28. Two words changed from the draft:
  - The note on مُسَافِر does not say that سَافَرَ "has no passive participle". It can form one with a preposition (مُسَافَرٌ إِلَيْهِ), so the note only says that the doer is the participle a learner will meet.
  - عِيد, رَمَضَان and إِمَام are not in the lexicon, so the draft sentences that used them are replaced: يَوْمُ الْجُمُعَةِ يَوْمٌ مُبَارَكٌ, الْقُرْآنُ كِتَابٌ مُبَارَكٌ and تَعْلِيمُ الْقُرْآنِ عِبَادَةٌ.
- **Notes:** مُعَلِّم, مُؤْمِن, مُتْعَب (passive participle of أَتْعَبَ), مُبَارَك (passive participle of بَارَكَ, Form III), اِمْتِحَان (Form VIII maṣdar) and مُسَاعَدَة (Form III, مُفَاعَلَة) get their derived-form notes.
- **Texts:** 39 in all:
  - 25 sentences: 8 for the derived maṣdar, 12 for the derived participles, 5 for the look-alikes.
  - 3 connected paragraphs (`textType: "paragraph"`): the library (general), the lesson in the mosque (both), and a new student (both). The third is not in the draft; it gives every track at least 3 texts in the reading lesson.
  - The 11 PR B verses (#7–#15, #19, #20), with the text exactly as in the table above. Al-Fātiḥa (#14) is whole, with " ۝ " between verses; its gloss matches the existing glosses of 1:2, 1:5, 1:6 and 1:7.
- **Lessons** (orders 4–8):
  - `b1-derived-masdar`: explain, 12 track-tagged reading items, `choice`, `match`, `cloze`, `practice-choice`, a lesson check of 3, and complete.
  - `b1-derived-participles`: explain, role-pattern (مُعَلِّم / مُعَلَّم), two reading steps (the doer, then the done-to; 12 and 7 items), `choice`, `match`, `cloze`, `practice-choice`, a lesson check of 3, and complete.
  - `b1-verbal-nouns-look-alikes`: explain, 10 reading items side by side, 2 `choice`, 2 `cloze`, `match`, a lesson check of 4, and complete.
  - `b1-verbal-nouns-reading`: explain, the 3 paragraphs and al-Fātiḥa, a main-idea question, a comprehension question and a find-it question (on al-Fātiḥa for the Quranic track), `cloze`, a lesson check of 3, and complete.
  - `b1-verbal-nouns-unit-test`: explain, a quiz of 12 (2 of them transfer items on words not taught: تَذَكُّر and مُنْتَظِر), "spot it in context" and "who did what?" choices, `match`, 2 `cloze`, `build`, and complete.
  - Verses appear only in reading items and in per-track `choice` variants, never in quiz prompts, `build` tiles or `cloze` gaps.
  - The first explain step of each lesson shows 3 words to tap and hear. At 375 px, four long words overlap each other, so each preview row has 3.
- **A fix to PR A:** question 3 of lesson 1's check had English options with no French options. They are added.
- **QA:** the `M28-B12` walk now checks all 8 lessons in order, the checkpoint's 8 questions, the unit test's 12, at least 3 reading items per track and no raw ids.
- **Checks before commit:**
  - `node tools/build-content.js` passes. `--lint` gives no warning on a b1-u3 id.
  - `npm run content:check` is in sync (999 objects).
  - A self-check finds exactly one correct option everywhere, unique labels, audio on every Arabic prompt, every `cloze` answer among its options, and no two-word run of a verse in a `cloze` or `build`.
  - Headless walks of the 8 lessons under all three tracks, on a blank profile, finish with no page errors, no wrong answers and no unresolved ids.
  - `npm run qa`: 220 checks. The full run passed 217. The other 3 (the M22.3/M22.4 offline checks, which read `navigator.onLine`) failed during a brief network drop and pass when re-run alone.
  - `node tools/a11y-audit.js`: clean.

## 10. Decisions to confirm

**Decided 2026-12-20:** the user said "verses checked, go with recommendations". All ten recommendations below are approved, and all 20 verses in §5.3 are checked and included.

1. **Two PRs as in §9, or one?** *Recommendation: two.* About 30 sentences, 28 words and up to 20 verses are a lot to verify at once.
2. **Grow the unit to 8 lessons** (§5.4)? *Recommendation: yes.* A smaller version drops the reading lesson and the look-alikes lesson (6 lessons).
3. **Four grammar objects** (§5.1)? *Recommendation: yes*, so that exam results and review target the exact point.
4. **Teach the maṣdars and participles of Forms II–X here** (lessons 4–5)? *Recommendation: yes.* `b1-u1` is this unit's prerequisite, the derived patterns are regular, and the learner already uses words like مُعَلِّم and اِمْتِحَان without knowing why they look that way.
5. **Vocabulary:** the 28 words in §5.2? *Recommendation: yes.* Any you'd rather not add can go; their lesson uses a known word instead.
6. **Verses:** which of §5.3's 20 to include. *Recommendation: the core 14, plus any extras you want.* You check each one, against a muṣḥaf or from the links. Any verse not checked is simply left out, and the lesson uses its General payload there.
7. **Al-Fātiḥa, whole, as the Quranic connected text** in lesson 7? *Recommendation: yes.* Every Muslim learner knows it by heart, and the unit is in most of its verses. Four of its verses still need your check (§5.3, #14).
8. **Exams as in §5.5:** three levels, no pass mark, nothing locks.
9. **Provisional French** for every new and rewritten string? *Recommendation: yes*, as in M28-B9 and M28-B11.
10. **Smart Nudges:** keep the existing 2:282 nudge and add none (*recommended*).

## 11. Risks

- **One vowel.** مُعَلِّم and مُعَلَّم differ only by a kasra or a fatḥa, and a device voice may not make that clear. Every vowel is checked at build, and no question asks the learner to tell the two apart by ear alone.
- **Weak roots slip in.** Many everyday participles come from weak roots (قَائِل, نَائِم, مُرِيح). Examples stay on sound roots, except the reading notes in §2.
- **Glosses that collide.** A vocabulary quiz can offer two words with the same English as answers to one question (the نَزَّلَ / أَنْزَلَ problem in M28-B9). Each new gloss is checked against the lexicon: مُرْسَل against رَسُول, مَعْرُوف against مَعْلُوم, حَافِظ against مَحْفُوظ.
- **Meaning and reverence.** Verses that name God (59:24, 1:1–7) and the note that قُرْآن is used as a maṣdar (75:17) are worded carefully. The note says the verse uses the word that way; it doesn't settle the scholarly debate over the name's origin. Glosses are original.
- **Sound plurals in verses** (2:195, 3:159, 33:35) end in ـِينَ / ـَاتِ, which the learner hasn't been drilled on. Each gets a reading note.
- **Verification load.** This is the main reason for the two-PR split. Nothing Qurʾānic ships unchecked.
- **The QA lang/dir rule.** A title or feedback string that is 50% or more Arabic needs explicit `lang="ar" dir="rtl"` handling. Each string's Arabic ratio is checked before QA runs.
- **The unit reopens** for learners who finished it (§7). This is expected, as with `b1-u1` and `b1-u2`.
- **Scope creep.** Weak-root participles, nouns of place and instrument, intensive adjectives and the participle that works like a verb are the obvious next asks. They are named in §2.
