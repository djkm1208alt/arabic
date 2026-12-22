# M28-B16 — B1 Unit 7 expansion: Grammatical Roles & Iʿrāb Readiness, with the word classes, the roles after كَانَ and إِنَّ, and exams

**Status:** ✅ merged via PR #106 (PR A) and PR #107 (PR B), 2026-12-22. Approved 2026-12-21 (all §10 recommendations). The user said "Use recommendations", so every §10 recommendation is approved: the eight lessons of §5.4; the three kinds of word at B1; مُعْرَب / مَبْنِيّ named at B1 with no case names (lesson 7, `gr:mabni-murab`); the tiles kept as they are, with the explanations aligned to them; `label` audio in every unit, `b2-u1` included; only كَانَ, إِنَّ and أَنَّ labelled; new labels graded against their role's grammar object; verses as in §5.3; whole verses in labels; and the two transfer items. The verse parses in §5.3 and the one new passage (4:17's closing, وَكَانَ اللَّهُ عَلِيمًا حَكِيمًا) were **checked by the user on 2026-12-21** ("Parses checked"). Each marked word had been matched against quran.com's imlaei text the same day. PR A (§3's four fixes; §6's `label` audio in every unit, `b2-u1`'s 29 labels included, the four role tiles, the validator rule and the QA checks; lessons 1–4; `gr:parts-of-speech`, `gr:mubtada-khabar`, `gr:fail-maful`; 15 new sentences) merged via #106, and PR B (lessons 5–8; `gr:kana-inna-roles` and `gr:mabni-murab`; the 4:17 passage; 8 new sentences; the unit blurb; the search entries; the QA walk over all eight lessons) via #107, both on 2026-12-22. What PR B built differently from the draft is under §9. The new Arabic and the French were **checked by the user on 2026-12-22** ("checked"); the French stays a first draft until M29. M28-B16 is done: `b1-u7` has all 8 lessons, and every B1 unit has been expanded.

**Parent:** [ROADMAP.md](ROADMAP.md) M28 · revisits `b1-u7`, which shipped in M21.7 ([m21.7_b1_role_recognition_scope.md](m21.7_b1_role_recognition_scope.md)) on the `label` engine from M21.6 ([m21.6_parse_label_exercise_type_scope.md](m21.6_parse_label_exercise_type_scope.md)), whose role set M21.8 extended for B2 ([m21.8_label_roles_b2_scope.md](m21.8_label_roles_b2_scope.md)). It follows the pattern of M28-B9 to M28-B15 (`b1-u1` to `b1-u6`), most recently [m28b15](m28b15_b1_u6_connected_writing_expansion_scope.md). With it, every B1 unit has been expanded.

---

## 1. What this is

`b1-u7` (Grammatical Roles & Iʿrāb Readiness) is the last thin unit at B1.

- **1 lesson, and 5 graded answers in the whole unit.** The lesson has an explanation, a reading step, five `label` steps (one per role), two "two roles in one sentence" choices and the end screen. There is no lesson check.
- **The two choices grade nothing.** Neither has an `_objectId`, so every answer is logged against no object (§3).
- **No dual track and no French.** The lesson has no `emphasisTag`, no track-tagged item and no verse, so a Quranic learner reads the same seven everyday sentences. It has no `fr` text anywhere, unlike every other M28 lesson.
- **No audio on its five labels.** M28-B10 put audio on every Arabic prompt, but `label` was left out, and its QA rule doesn't cover `label` (§3, §6).
- **It names five roles, then stops.** The learner is never asked about:
  - the three kinds of word (اسْم, فِعْل, حَرْف), which every iʿrāb opens with;
  - a predicate that is a phrase or a whole sentence, or one that comes first;
  - a doer hidden in the verb or written as its ending;
  - an object that is a pronoun or comes first;
  - the two halves after كَانَ and إِنَّ, which the learner has used since A2 and `b1-u2`;
  - a whole sentence, word by word, which is the shape of every iʿrāb in B2.
- **No consolidation and no test.**

`b2-u1` (The Full Case System) lists `b1-u7` as a prerequisite, and its first three lessons reuse `b1-u7`'s seven sentences with the case added. So the readiness this unit gives is what B2 builds on.

This batch makes the unit **bigger**: 1 lesson deepened and 7 new, about 20 new sentences, no new vocabulary, verses the user has already checked plus **one** new verse passage. It adds **exams at three levels** (lesson check, checkpoint, unit test), **fixes four problems** (§3), and makes **two small engine changes** (§6): `label` gets its audio, and the roles after كَانَ and إِنَّ get role tiles.

### What the learner already has, and what this unit adds

- **A1–A2:** the nominal sentence (`gr:nominal-sentence`), the verbal sentence in both orders (`gr:verbal-sentence`), iḍāfa (`gr:idafa`), كَانَ in the past (`gr:kana`), attached pronouns. All functional, with no role names, by design (M28.3's metalanguage rule bars role labels at A1).
- **`b1-u2`:** إِنَّ and its sisters, with "the next noun takes a fatḥa" (`gr:inna-sisters`, `gr:inna-pronouns`), and relative clauses with the pointing-back pronoun.
- **`b1-u6`:** a verb before a plural doer stays singular, and the next verbs take the plural ending (دَخَلَ الطُّلَّابُ ثُمَّ جَلَسُوا), plus pointing back with pronouns (`gr:pointing-back`).
- **`b1-u7` today:** the five role names, on one word per sentence.
- **Later, `b2-u1`:** the case names (رَفْع, نَصْب, جَرّ), their signs, and the B2 roles (ḥāl, tamyīz, the five objects, naʿt, ʿaṭf). Not here (§2).

This unit adds the **names and the reasoning**, never a case. It asks "which role, and how can you tell?", not "which ending?". The fatḥa after إِنَّ and كَانَ is already known from `b1-u2` and A2. It is named here as a role, not as a case.

### The hook: both tracks meet these names

- **General:** every Arabic grammar book, dictionary note and teacher's correction uses these words, and Arabic sentences are often clearest when you know them. In فِي الْبَيْتِ رَجُلٌ ("there's a man in the house"), the predicate comes first because the subject is indefinite. English has no equivalent, and the role names explain it.
- **Quranic:** the classical tafsīr and iʿrāb books explain verses role by role.
  - In إِيَّاكَ نَعْبُدُ (1:5), the object comes first.
  - In لَكُمْ دِينُكُمْ (109:6), the predicate comes first.
  - In إِنَّ مَعَ الْعُسْرِ يُسْرًا (94:6), the subject of إِنَّ comes last.

  Naming the roles is the first step to reading those books, and to hearing why the word order carries meaning.

## 2. Scope boundary

**In:** `b1-u7` only:
- the corrections in §3;
- the 1 lesson, deepened in place;
- 7 new lessons (the three kinds of word, subject and predicate, doer and object, a checkpoint, after كَانَ and إِنَّ, a whole sentence word by word, a unit test);
- the sentences and verse passages those lessons need;
- four or five grammar objects (§5.1, §10.3);
- the `label` audio and validator changes, four additive role tiles, and their QA checks (§6);
- the new objects added to `content/search-terms.json` (additive).

**Out:**
- **Case names and case endings as graded items** (رَفْع, نَصْب, جَرّ, مَرْفُوع …, عَلَامَة): `b2-u1`. No item here asks which case a word is in, or which ending it should take. The fatḥa after إِنَّ and كَانَ is mentioned only as something already known.
- **The B2 roles:** ḥāl, tamyīz, the five objects other than the مَفْعُول بِهِ, naʿt, ʿaṭf, ism lā (`b2-u1`), and nāʾib al-fāʿil (the passive, `b2-u2`).
- **Sentences with a place in the iʿrāb** (جُمْلَة لَهَا مَحَلّ), **the phrase and what it attaches to** (شِبْه الْجُمْلَة, مُتَعَلِّق) and **unseen vowels** (التَّقْدِير): C1, as `reference/iraab-audit.md` (local only) maps them. A predicate that is a phrase is *recognised* here (فِي الْبَيْتِ is the predicate), but the attachment isn't analysed.
- **The other sisters of كَانَ** (صَارَ, أَصْبَحَ, لَيْسَ …) as labelled items, and the sisters of إِنَّ other than إِنَّ and أَنَّ. They are read, but not labelled (§10.6).
- **Wiring `content/metalang.json`** (the draft term list) or a term tooltip. That is still M27.0's open plan, and it stays separate.
- **Rewording `b2-u1`'s own role tiles and explanations** to match §10.4, beyond adding audio (§10.5). That is a follow-up.
- **New vocabulary.** Every sentence uses course words; the two transfer items in the unit test use a word on purpose that hasn't been taught (§5.5).
- Anything past B1, and any runtime change beyond §6.

## 3. Corrections (fix first, whatever else is decided)

A check of the current lesson, `b1-role-recognition`, found four problems:

1. **Two graded steps log nothing.** The two "Two roles in one sentence" `practice-choice` steps have no `_objectId`, so `emitInteraction` records every answer against `null`. Their sentences, `txt:gram-idafa-sentence` and `txt:gram-idafa-pen-student`, are objectives of the lesson but graded nowhere else, so finishing the lesson marks them met, and review never sees an answer on them. The fix: each step's `_objectId` is its own sentence.
   *Where it appears:* steps 7 and 8.
2. **No audio on the five labels.** M28-B10 promised audio on every Arabic prompt in every unit, but `label` has no audio option and the QA audio rule skips it. The fix is §6.1, and the five labels get it.
   *Where it appears:* steps 2–6.
3. **The explanation and the tiles use different names.** The explanation calls the مُبْتَدَأ the "topic" and the خَبَر the "comment"; the tiles the learner taps say "subject (mubtadaʾ)" and "predicate (khabar)". A learner who has just read "topic" has to guess that it means "subject". The fix aligns the explanation with the tiles (§10.4), and adds one line: the فَاعِل, the doer of a verb, is also called a subject in English, which is why the tiles give the Arabic name too.
   *Where it appears:* step 0 and the end message.
4. **No French, and no Quranic track.** The lesson has no `fr` field anywhere (title, steps, end), and nothing track-tagged. The fix: provisional French for every learner-facing string, as in every M28 lesson, and verse items on the Quranic track (§5.4).
   *Where it appears:* the whole lesson file, and the lesson's `fr` in `curriculum.json`.

**Nothing to fix in the labels' answers.** All five are standard and unambiguous: الْأَبُ is a مُبْتَدَأ, سَعِيدَةٌ a خَبَر, الرَّجُلُ in ذَهَبَ الرَّجُلُ a فَاعِل, الْكِتَابَ in أَنَا قَرَأْتُ الْكِتَابَ a مَفْعُول بِهِ, and الْبَيْتِ in بَابُ الْبَيْتِ a مُضَاف إِلَيْهِ. The two choices' right answers are right too.

The M21.7 scope doc keeps its historical wording; it is a record, not content.

## 4. Source & provenance (standing rule 1)

There is no pack for B1:
- Every string is authored from the app's leveled lexicon and **verified by the user** before merge.
- Every Qurʾānic quotation is **checked by the user**, and none is built until checked. This unit reuses verse texts the user has already checked (§5.3), so what's new is **the parse**: which word is given which role. Every parse is listed in §5.3 for the user's check, and only textbook parses are used. Any verse whose parse the iʿrāb books dispute is left out of graded items (§5.3, "Not used").
- English glosses of verses are **original literal working glosses**, never a published translation.
- Verses are shown **whole as cited**, in reading items, choice prompts and `label` prompts (one word marked, nothing cut or moved). They are never cut into `build` tiles or `cloze` gaps, and never used as `order` items (§10.9).
- French stays provisional until M29.
- `reference/iraab-audit.md` (local only, gitignored) informed which concepts belong at B1 and which wait. Nothing from it, or from the books it audits, is copied.

**The learner script** is the one used in M28-B9 to B15 (a sukūn on every unvowelled letter, ىٰ written ى, no stop marks, no assimilation shadda across words). The one new passage (§5.3) needs none of those changes: it was checked against the imlaei text, which has it exactly as proposed.

## 5. Content deliverables

### 5.1 Grammar objects

New, each B1 and dual-labelled (`Term (العربية) → English functional meaning`, the M28-B4 convention):

- **`gr:parts-of-speech`: The three kinds of word (اسْم، فِعْل، حَرْف).**
  - Every word is a noun, a verb or a particle.
  - A noun (اسْم) can take ال or tanwīn, can come after a preposition, and can be described. Pronouns (هُوَ, أَنَا), هَذَا, الَّذِي and names are nouns too.
  - A verb (فِعْل) carries a time: past, present or command. It takes قَدْ or سَـ before it, and endings like ـتُ and ـوا.
  - A particle (حَرْف) has its meaning only with other words: فِي, مِنْ, إِلَى, عَلَى, وَ, فَـ, ثُمَّ, إِنَّ.
  - Prereqs: `gr:nominal-sentence`, `gr:verbal-sentence`.
- **`gr:mubtada-khabar`: Subject and predicate, deeper (الْمُبْتَدَأ وَالْخَبَر).**
  - The subject is usually definite: a name, a word with ال, a pronoun, or an iḍāfa.
  - The predicate is a word (الطَّالِبُ مُجْتَهِدٌ), a phrase (الطَّالِبُ فِي الْمَكْتَبَةِ) or a sentence (الْمُعَلِّمُ يَكْتُبُ الدَّرْسَ).
  - The predicate comes first when the subject is indefinite and the predicate is a phrase (فِي الْبَيْتِ رَجُلٌ, عِنْدِي سُؤَالٌ). It can also come first for emphasis (لَكُمْ دِينُكُمْ).
  - Prereqs: `gr:nominal-sentence`, `gr:parts-of-speech`.
- **`gr:fail-maful`: Doer and object, deeper (الْفَاعِل وَالْمَفْعُول بِهِ).**
  - The doer comes after its verb. It can be a noun (كَتَبَ الطُّلَّابُ), the verb's own ending (كَتَبْتُ, كَتَبُوا), or hidden in the verb (كَتَبَ, "he wrote").
  - A noun before the verb is the subject of a nominal sentence, and the doer is the verb's ending: الطُّلَّابُ كَتَبُوا. This is why the verb then agrees in number.
  - The object can be a pronoun on the verb (قَرَأْتُهُ), can come first (إِيَّاكَ نَعْبُدُ), and some verbs take two (يُعَلِّمُ الْمُعَلِّمُ الطُّلَّابَ الْعَرَبِيَّةَ).
  - Prereqs: `gr:verbal-sentence`, `gr:parts-of-speech`.
- **`gr:kana-inna-roles`: The subject and predicate after كَانَ and إِنَّ (اسْمُ كَانَ وَخَبَرُهَا، اسْمُ إِنَّ وَخَبَرُهَا).**
  - كَانَ and إِنَّ come before a nominal sentence and rename its two halves: the subject becomes اسْم كَانَ / اسْم إِنَّ, and the predicate becomes خَبَر كَانَ / خَبَر إِنَّ. Which half takes the fatḥa is already known: after كَانَ the predicate, after إِنَّ the subject.
  - The subject of كَانَ can be the verb's ending (كُنْتُ مَرِيضًا) or hidden in it.
  - The subject of إِنَّ can be a pronoun on it (إِنَّهُ, إِنَّا), and comes after the predicate when the predicate is a phrase (إِنَّ فِي الْبَيْتِ حَدِيقَةً).
  - Prereqs: `gr:kana`, `gr:inna-sisters`, `gr:mubtada-khabar`.
- **`gr:mabni-murab`: Words whose ending moves, and words that never change (الْمُعْرَب وَالْمَبْنِيّ).** Only if §10.3 approves it.
  - A noun's last vowel moves with its role: الْكِتَابُ, الْكِتَابَ, الْكِتَابِ. Such a word is مُعْرَب.
  - Some words never change, whatever their role. These are مَبْنِيّ: pronouns, هَذَا, الَّذِي, the past verb, and every particle.
  - B2 names the endings; B1 only sorts the words.
  - Prereqs: `gr:parts-of-speech`, `gr:fail-maful`.

The deepened lesson 1 keeps its existing objects (`gr:nominal-sentence`, `gr:verbal-sentence`, `gr:idafa` and the seven texts). The new lessons grade against the new objects (§10.7).

### 5.2 Vocabulary

**None new.** Every sentence uses course words at or below B1; a build-time lint confirms it. The role names (مُبْتَدَأ, خَبَر …) are metalanguage shown on tiles, as in M21.7, not lexemes.

Two words appear untaught on purpose, as transfer items in the unit test only (§5.5): مَجَلَّة ("magazine") and عَصَافِير ("sparrows"). Each is glossed in the answer's explanation, and neither becomes an objective.

### 5.3 Texts

**New sentences (about 20, General and Both tracks).** These are original, course vocabulary only, `textType: "sentence"`, `source: "m20"`, and each carries a role-only `parse` for its labelled words (the M21.6 field, with no `case`). This is a draft, finalised at build:

| Lesson | Sentence | Labelled |
|---|---|---|
| 2 | ذَهَبَ الطَّالِبُ إِلَى الْمَدْرَسَةِ | ذَهَبَ فِعْل · الطَّالِبُ اسْم · إِلَى حَرْف |
| 2 | هُوَ فِي الْبَيْتِ | هُوَ اسْم · فِي حَرْف |
| 2 | هَذَا الْكِتَابُ الَّذِي قَرَأْتُهُ | هَذَا اسْم · الَّذِي اسْم · قَرَأْتُهُ فِعْل |
| 3 | فِي الْبَيْتِ رَجُلٌ | رَجُلٌ مُبْتَدَأ · فِي الْبَيْتِ خَبَر |
| 3 | عِنْدِي سُؤَالٌ | سُؤَالٌ مُبْتَدَأ |
| 3 | الطَّالِبُ فِي الْمَكْتَبَةِ | الطَّالِبُ مُبْتَدَأ · فِي الْمَكْتَبَةِ خَبَر |
| 3 | الْمُعَلِّمُ يَكْتُبُ الدَّرْسَ | الْمُعَلِّمُ مُبْتَدَأ · the predicate is the sentence after it (a choice, not a label) |
| 3 | أَنَا طَالِبٌ | أَنَا مُبْتَدَأ · طَالِبٌ خَبَر |
| 4 | كَتَبَ الطُّلَّابُ الدَّرْسَ | الطُّلَّابُ فَاعِل · الدَّرْسَ مَفْعُول بِهِ |
| 4 | الطُّلَّابُ كَتَبُوا الدَّرْسَ | الطُّلَّابُ مُبْتَدَأ · the doer is ـوا (a choice) |
| 4 | يَشْرَبُ الْوَلَدُ الْحَلِيبَ | الْوَلَدُ فَاعِل · الْحَلِيبَ مَفْعُول بِهِ |
| 4 | قَرَأْتُهُ أَمْسِ | the doer is ـتُ and the object is ـهُ (a choice) |
| 4 | يُعَلِّمُ الْمُعَلِّمُ الطُّلَّابَ الْعَرَبِيَّةَ | الْمُعَلِّمُ فَاعِل · الطُّلَّابَ and الْعَرَبِيَّةَ, two objects |
| 6 | كَانَ الطَّقْسُ جَمِيلًا | الطَّقْسُ اسْم كَانَ · جَمِيلًا خَبَر كَانَ |
| 6 | كُنْتُ مَرِيضًا | مَرِيضًا خَبَر كَانَ · the subject is ـتُ (a choice) |
| 6 | إِنَّ الدَّرْسَ سَهْلٌ | الدَّرْسَ اسْم إِنَّ · سَهْلٌ خَبَر إِنَّ (reuses `txt:gram-lookalike-inna-lesson` if the text matches) |
| 6 | إِنَّ فِي الْمَدْرَسَةِ مَكْتَبَةً (built in place of إِنَّ فِي الْبَيْتِ حَدِيقَةً) | مَكْتَبَةً اسْم إِنَّ · فِي الْمَدْرَسَةِ خَبَر إِنَّ |
| 7 | قَرَأَ الطَّالِبُ كِتَابَ الْمُعَلِّمِ | every word: فِعْل · فَاعِل · مَفْعُول بِهِ · مُضَاف إِلَيْهِ |
| 7 | بَابُ بَيْتِ جَدِّي جَدِيدٌ | بَابُ مُبْتَدَأ · بَيْتِ, جَدِّ and ـي, each the مُضَاف إِلَيْهِ of the word before (a chain of three; the draft missed جَدِّ) · جَدِيدٌ خَبَر |
| 7 | الْكِتَابُ الَّذِي قَرَأْتُهُ أَمْسِ جَمِيلٌ | reuses `txt:link-book-i-read` (b1-u6): الْكِتَابُ مُبْتَدَأ · جَمِيلٌ خَبَر |

**Verse passages, all already in the app and checked by the user.** The parses are new and listed for the user's check. Each marked word was matched against quran.com's imlaei text on 2026-12-21:

| Verse | Text id | Word → role | Lesson |
|---|---|---|---|
| 112:2 | `txt:quran-ikhlas-1-4` | اللَّهُ → مُبْتَدَأ · الصَّمَدُ → خَبَر | 1, 3 |
| 85:21 | `txt:quran-buruj-21-22` | قُرْآنٌ → خَبَر (هُوَ is its مُبْتَدَأ) | 1, 3 |
| 13:28 (closing) | `txt:quran-raad-28-masdar` | الْقُلُوبُ → فَاعِل · اللَّهِ → مُضَاف إِلَيْهِ | 1, 4 |
| 2:286 (opening) | `txt:quran-baqarah-286-opening` | اللَّهُ → فَاعِل · نَفْسًا → مَفْعُول بِهِ | 1, 4 |
| 114:1–3 | `txt:quran-nas-1-3` | النَّاسِ → مُضَاف إِلَيْهِ | 1 |
| 1:5 | `txt:quran-fatiha-5-form10` | إِيَّاكَ → اسْم (lesson 2), مَفْعُول بِهِ, fronted (lesson 4) · نَعْبُدُ → فِعْل; its doer is hidden (نَحْنُ) | 2, 4 |
| 96:1 | `txt:quran-alaq-1-relative` | اقْرَأْ → فِعْل · بِـ → حَرْف · رَبِّ → مُضَاف إِلَيْهِ, and ـكَ on it → مُضَاف إِلَيْهِ | 2, 7 |
| 109:6 | `txt:quran-kafirun-6-possessive` | لَكُمْ → خَبَر, fronted · دِينُكُمْ → مُبْتَدَأ, delayed | 3 |
| 59:24 (opening) | `txt:quran-hashr-24-participle` | هُوَ → مُبْتَدَأ · اللَّهُ → خَبَر | 3 |
| 55:1–4 | `txt:quran-rahman-1-4` | الْقُرْآنَ, الْإِنْسَانَ → مَفْعُول بِهِ · the doer of عَلَّمَ and خَلَقَ is hidden; in عَلَّمَهُ الْبَيَانَ, ـهُ and الْبَيَانَ are both objects | 4 |
| 2:282 (part) | `txt:quran-baqarah-282-scribe` | كَاتِبٌ → فَاعِل, after a phrase | 4 |
| 2:173 (closing) | `txt:quran-baqarah-173-inna` | اللَّهَ → اسْم إِنَّ · غَفُورٌ → خَبَر إِنَّ | 6 |
| 3:19 (opening) | `txt:quran-imran-19-dmasdar` | الدِّينَ → اسْم إِنَّ · الْإِسْلَامُ → خَبَر إِنَّ | 6 |
| 94:6 | `txt:quran-sharh-6-inna` | يُسْرًا → اسْم إِنَّ, delayed · مَعَ الْعُسْرِ → خَبَر إِنَّ, fronted | 6 |
| 78:40 (closing) | `txt:quran-naba-40-layta` | كُنْتُ: ـتُ → اسْم كَانَ · تُرَابًا → خَبَر كَانَ | 6 |
| 56:77 | `txt:quran-waqiah-77-78-participle` | ـهُ in إِنَّهُ → اسْم إِنَّ · قُرْآنٌ → خَبَر إِنَّ | 6 |
| 71:10 | `txt:quran-nuh-10-form10` | إِنَّهُ كَانَ غَفَّارًا: ـهُ → اسْم إِنَّ · غَفَّارًا → خَبَر كَانَ; كَانَ's subject is hidden | 6 (read), 8 |
| 18:1 (opening) | `txt:quran-kahf-1-relative` | الْكِتَابَ → مَفْعُول بِهِ, after a phrase · ـهِ in عَبْدِهِ → مُضَاف إِلَيْهِ | 7 |
| 97:1 | `txt:quran-qadr-1-form4` | نَا in إِنَّا → اسْم إِنَّ · ـهُ in أَنْزَلْنَاهُ → مَفْعُول بِهِ · الْقَدْرِ → مُضَاف إِلَيْهِ | 7, 8 |

**One new passage, proposed for the user's check:**

| # | Verse | Learner script | Gloss | Use |
|---|---|---|---|---|
| 1 | 4:17 (closing; the same words close 4:104 and 48:4) | وَكَانَ اللَّهُ عَلِيمًا حَكِيمًا | "And God is ever Knowing, Wise." | Lesson 6. The clearest كَانَ example in the Qur'an: اللَّهُ → اسْم كَانَ, عَلِيمًا → خَبَر كَانَ. The note says that كَانَ here describes what God always is, not a past that has ended. |

It is checked against quran.com's imlaei text, which has it exactly as proposed. It would be stored as `txt:quran-nisa-17-kana`, quranic, B1.

**Not used, because the parse is disputed or past B1.** These verses are in the app, but none of them gets a graded role:
- 112:1 (هُوَ as the "pronoun of the matter", C1);
- 2:2 (ذَلِكَ الْكِتَابُ: predicate or apposition);
- 82:1 (إِذَا السَّمَاءُ: the doer of an implied verb);
- 2:255's opening (لَا النافية للجنس, B2);
- 1:2's رَبِّ (apposition or adjective, B2). Its الْحَمْدُ لِلَّهِ may be *read* as subject and predicate-phrase.

### 5.4 Lessons: 1 deepened, 7 new, 8 in all

Every lesson has the M28 shape:
- an explanation with `previewAudio`;
- a track-tagged reading step (at least 3 items for every learner);
- `label`, `choice`, `match` and `cloze` steps with per-track `variants`;
- one `practice-choice`;
- a **lesson check**: a quiz of 3, with one spaced-review question from lesson 2 on;
- the end screen.

The rule from M28-B13 on holds: at most 4 graded answers per object per lesson per track.

1. **`b1-role-recognition`, deepened: "Naming the Five Roles".**
   - §3's fixes.
   - The five labels get per-track `variants`. General keeps today's seven sentences; Quranic marks one word in 112:2, 85:21, 13:28, 2:286 and 114:1; Both mixes them.
   - A match round (role ↔ a sentence that shows it).
   - A lesson check.
2. **`b1-parts-of-speech`: "Noun, Verb, Particle (اسْم، فِعْل، حَرْف)".**
   - The signs of each kind of word.
   - Labels with three tiles, اسْم / فِعْل / حَرْف, on whole sentences.
   - A choice: "Which of these is a noun?" The trap is هُوَ or الَّذِي, which are nouns.
   - On the Quranic track, 1:5 and 96:1.
3. **`b1-mubtada-khabar`: "Subject and Predicate, Deeper".**
   - A predicate that is a word, a phrase or a sentence.
   - The predicate first (فِي الْبَيْتِ رَجُلٌ, عِنْدِي سُؤَالٌ; 109:6).
   - The subject as a pronoun (أَنَا طَالِبٌ; 59:24).
4. **`b1-fail-maful`: "Doer and Object, Deeper".**
   - A hidden doer, and a doer that is the verb's ending.
   - The two orders, and why the subject before the verb isn't its doer (ties to `b1-u6`'s جَلَسُوا).
   - An object pronoun, an object first (1:5), and two objects (55:4's عَلَّمَهُ الْبَيَانَ; يُعَلِّمُ الْمُعَلِّمُ الطُّلَّابَ الْعَرَبِيَّةَ).
5. **`b1-roles-checkpoint`: "Checkpoint: the Roles So Far".**
   - A quiz of 8 over lessons 1–4.
   - A label round of 3 per track.
   - A match round.
   - A choice on a verse (Quranic) or a short text (General).
6. **`b1-roles-kana-inna`: "After كَانَ and إِنَّ".**
   - The renamed halves, with four new role tiles (§6.2).
   - The subject of كَانَ as a verb's ending (كُنْتُ; 78:40).
   - The subject of إِنَّ as a pronoun (إِنَّهُ; 56:77), and delayed after a phrase (إِنَّ فِي الْبَيْتِ حَدِيقَةً; 94:6).
   - The new 4:17 passage on the Quranic track.
   - 71:10 is read as the layered example: إِنَّهُ كَانَ غَفَّارًا.
7. **`b1-roles-whole-sentence`: "Every Word Has a Role".**
   - A short sentence labelled word by word, one `label` step per word, the shape of a B2 iʿrāb without the case.
   - An iḍāfa chain (بَابُ بَيْتِ جَدِّي).
   - One pronoun in three roles by position: كِتَابُهُ (مُضَاف إِلَيْهِ), قَرَأْتُهُ (مَفْعُول بِهِ), the ـتُ of قَرَأْتُ (فَاعِل).
   - Roles in a الَّذِي sentence.
   - If §10.3 approves it: مُعْرَب / مَبْنِيّ, sorting words by whether their ending moves.
   - On the Quranic track, 18:1, 97:1 and 96:1.
8. **`b1-roles-unit-test`: "Unit Test: Grammatical Roles".** §5.5.

### 5.5 Exams, at three levels

- **Lesson check** (every lesson): a quiz of 3. From lesson 2 on, one question reviews an earlier lesson's object.
- **Checkpoint** (lesson 5): a quiz of 8, a label round of 3 per track, a match and a choice on a text.
- **Unit test** (lesson 8):
  - a quiz of 12, one object per question, including **2 transfer items**:
    - the kind of word for an untaught noun, from its signs: الْمَجَلَّةُ has ال, so it is an اسْم;
    - the role of an untaught noun, from its place: in تَطِيرُ الْعَصَافِيرُ, the noun after the verb is its فَاعِل;
  - then, per track:
    - a label round of 4;
    - a choice on a verse or a text;
    - a match;
    - a whole sentence labelled word by word (Quranic: 97:1, General: قَرَأَ الطَّالِبُ كِتَابَ الْمُعَلِّمِ).

Nothing is locked; answers go to review.

### 5.6 Nudges

None new.

## 6. Schema & engine

All changes are additive and opt-in.

1. **`label` gets its audio, through `audioText`, like `choice`.** A `label` item with `audioText` shows the Listen control under the sentence, from the start. Hearing the sentence doesn't give away its role, unlike a `build` or a gap, so it isn't held back until the answer.
   - The QA audio rule (M28-B10) adds: an Arabic `label` needs `audioText`.
   - The validator checks that `audioText` equals the sentence with its `<mark>` removed, so the two can't drift apart.
   - Per §10.5, `b2-u1`'s 29 authored labels get `audioText` in the same pass (one key each), so the rule holds in every unit.
2. **Four role tiles, added to `LABEL_ROLES`:** `isminna` (اسْم إِنَّ), `khabarinna` (خَبَر إِنَّ), `ismkana` (اسْم كَانَ), `khabarkana` (خَبَر كَانَ). Authored items carry their own tiles, so this matters for the generator (`exGenLabel`), and for the validator's list of known keys. The existing keys are unchanged.
3. **A validator rule for authored `label`**, on the exercise and each variant:
   - 3 or more options, with unique, non-empty keys;
   - every option has `ar` and `en`;
   - `answer` is one of the keys;
   - `sentenceHtml` has exactly one `<mark class="label-target">…</mark>`, non-empty, and no other markup;
   - an option key must be a `LABEL_ROLES` key, a role and a case joined by `+` as `b2-u1` uses them (`mubtada+raf`, both parts known), or one of the three word classes (`ism`, `fil`, `harf`). The known keys are kept as a list in `tools/build-content.js`, and a QA check confirms that the list matches `index.html`'s `LABEL_ROLES` and `LABEL_CASES`.
4. **QA:**
   - a `b1-u7` walk per track (all 8 lessons in order, the checkpoint's 8 questions and the unit test's 12, at least 3 reading steps, no thin reading step, no raw id in learner-facing text, every Arabic `label` with audio);
   - a `label` audio check: the control speaks the sentence without the mark, and one tile click resolves the step.

No change to `exerciseTypes.label`'s answer logic, to `buildAudioControl()` or `playArabicAudio()`, or to stored learner state. `exGenLabel` changes in two small ways, both found at build: its items now carry `audioText` (the text's own sentence), and its wrong tiles are drawn from the larger `LABEL_ROLES`, so a generated item may offer one of the four new tiles as a wrong answer. Its right answers are unchanged.

## 7. Invariants

- The signed-out path makes no runtime fetch; nothing here adds one.
- `buildAudioControl()` and `playArabicAudio()` are untouched; `label` only calls the former, as `choice` does.
- `content/*.json` schema changes are additive: `audioText` on `label`, role-only `parse` entries on new texts, new objects.
- `b2-u1`'s labels answer exactly as today; only `audioText` is added (§10.5).
- No item grades a case or a case ending.
- `npm run content:check`, `npm run qa` and `node tools/a11y-audit.js` stay clean.

## 8. Acceptance criteria

1. `b1-u7` has 8 available lessons in the order of §5.4, and each walks to completion on all three tracks.
2. §3's four problems are fixed: both choices log against their sentence, all labels have audio, the explanation's names match the tiles, and the lesson has French and a Quranic track.
3. Every Arabic `label` in every unit has `audioText`, equal to its sentence without the mark.
4. Every reading step shows each learner at least 3 items.
5. The checkpoint has 8 questions and the unit test 12, including 2 transfer items.
6. No graded item asks for a case or an ending, and none uses a §5.3 "Not used" verse.
7. Verse text appears only whole as cited, never in tiles, gaps or `order` items.
8. Every verse parse in §5.3, and the new passage, is checked by the user before it is built.
9. At most 4 graded answers per object per lesson per track.
10. The new objects are reachable from search (subject, predicate, object, parts of speech, noun/verb/particle, parsing).
11. `npm run content:check`, `npm run qa` and `node tools/a11y-audit.js` are clean.
12. The new Arabic and the provisional French are checked by the user.

## 9. Build order (after approval)

Two PRs, as in M28-B9 to B15:

- **PR A:**
  - §3's corrections;
  - §6 (`label` audio, the four tiles, the validator rule, the audio QA rule), with `b2-u1`'s `audioText`;
  - lessons 1–4;
  - `gr:parts-of-speech`, `gr:mubtada-khabar`, `gr:fail-maful`;
  - the per-track QA walk for lessons 1–4;
  - built: the search entries for its three objects (a new "parts of speech" entry, and the two objects added to "sentence parts"), moved up from PR B so the new objects are findable at once. "noun" and "verb" are not search terms: they pushed "Verbal Nouns" off the top result for "verbal noun".
- **PR B:**
  - lessons 5–8;
  - `gr:kana-inna-roles`, and `gr:mabni-murab` if approved;
  - the new 4:17 passage;
  - the unit blurb;
  - `search-terms.json` for `gr:kana-inna-roles` and `gr:mabni-murab`;
  - the QA walk extended to all 8 lessons;
  - the ROADMAP status.
  - built (2026-12-22), with these differences from the draft:
    - **The word-by-word walks.** A pronoun joined to a word can't be marked, and a step has one kind on every track, so each walk mixes `label` and `choice` steps. Lesson 7: General and Both label فَتَحَ الْوَلَدُ بَابَ الْبَيْتِ word by word (so the unit test's قَرَأَ الطَّالِبُ كِتَابَ الْمُعَلِّمِ is new to the learner); Quranic labels 1:5 نَعْبُدُ, 18:1 الْكِتَابَ, 97:1 الْقَدْرِ and 13:28 اللَّهِ, and asks 55:4's ـهُ and 18:1's ـهِ by choice. Unit test: 97:1's الْقَدْرِ by label, then نَا and ـهُ by choice. Every graded verse word is one of §5.3's checked parses.
    - **The iḍāfa chain** has three possessors, بَيْتِ, جَدِّ and ـي; the draft's table missed جَدِّ. Only بَيْتِ is marked; the count is a quiz question.
    - **Transfer item 2** is تَشْرَبُ الْعَصَافِيرُ الْمَاءَ: تَطِيرُ isn't a course word, so only عَصَافِير is untaught.
    - **No cloze**, as in PR A: a gap tests a word, not its role, and verses are never gapped. The checkpoint and the unit test have no reading step, like `b1-u2`'s; the QA walk asks for one in the other six.
    - **Search:** a new "declinable / indeclinable" entry for `gr:mabni-murab`, and `gr:kana-inna-roles` added to "sentence parts".

Content comes from a scratch generator, idempotent, as in B15, with a self-check:
- one right answer everywhere;
- labels: exactly one mark, and the answer among the tiles;
- the per-object answer cap;
- no two-word verse run in any gap, tile or order.

## 10. Decisions to confirm

1. **The eight lessons of §5.4.** *Recommended.*
2. **Teach the three kinds of word (lesson 2) at B1.** The local iʿrāb audit lists this as the missing first layer of every iʿrāb, and the course never names it. *Recommended.*
3. **Name مُعْرَب / مَبْنِيّ at B1, with no case names** (lesson 7 and `gr:mabni-murab`): the learner sorts words by whether their ending moves, and B2 names the endings. The alternative leaves it all to `b2-u1`, which doesn't teach it either. *Recommended: name it here.*
4. **The English names.** Keep the tiles as they are ("subject (mubtadaʾ)", "predicate (khabar)", "doer (fāʿil)"), and align `b1-u7`'s explanations to them, with one line on why the doer is also a "subject" in English. The alternative changes the tiles to "topic" / "comment" in `b1-u7` only, which would leave `b2-u1` saying the opposite. *Recommended: keep the tiles, align the prose.*
5. **Audio on `label`, in every unit.** Add `audioText` to `b2-u1`'s 29 labels too, so the QA rule covers every unit as M28-B10 intended. The alternative covers `b1-u7` only and leaves `b2-u1` silent. *Recommended: every unit.*
6. **Which words after كَانَ and إِنَّ are labelled.** Only كَانَ, إِنَّ and أَنَّ get labelled items; the other sisters are read but not labelled, since their tiles would need names the course doesn't use (اسْم لَعَلَّ …). *Recommended.*
7. **What a new label is graded against.** New lessons' labels log the grammar object for their role (`gr:mubtada-khabar`, `gr:fail-maful`, `gr:kana-inna-roles`, `gr:idafa`, `gr:parts-of-speech`). Lesson 1 keeps its text ids, so learners' existing review history carries on. *Recommended.*
8. **Verses.** Reuse only already-checked texts, plus the one new 4:17 passage, with every parse listed in §5.3 for the user's check, and the "Not used" verses kept out of graded items. *Recommended.*
9. **A verse in a `label`** is shown whole as cited, with one word marked; it is never cut or moved. *Recommended.*
10. **The two transfer items** in the unit test (§5.5), with مَجَلَّة and عَصَافِير untaught on purpose. *Recommended.*

## 11. Risks

- **A wrong parse of a verse.** *Mitigation:* textbook parses only, each listed for the user's check (§5.3); disputed ones are kept out of graded items; no case is asked.
- **Overlap with `b2-u1`.** `b2-u1`'s first three lessons reuse `b1-u7`'s seven sentences with the case. *Mitigation:* nothing here names a case, and the seven sentences keep their ids and answers.
- **Too much metalanguage at once.** *Mitigation:* at most two new terms per lesson, always with English beside them, and each lesson labels only roles it has already taught.
- **The predicate as a phrase or a sentence.** A learner may tap only one word. *Mitigation:* a phrase predicate is always marked whole (`<mark>` around فِي الْبَيْتِ), and a sentence predicate is asked by choice, never as a label.
- **Review load.** Many labels on one sentence would tag one object over and over. *Mitigation:* the 4-answer cap, and labels log the role's object, not the sentence (§10.7).
- **Concurrent milestones.** None is open on `b1-u7`. New ids use the prefixes `role-` (texts) and the five `gr:` ids above, and no lexemes are added, so a collision is unlikely.
