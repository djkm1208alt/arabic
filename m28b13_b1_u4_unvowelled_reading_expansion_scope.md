# M28-B13 — B1 Unit 4 expansion: Reading Unvowelled MSA, deeper, with real texts and exams

**Status:** ✅ merged via PR #99 (PR A, 2026-12-21) and PR #101 (PR B, 2026-12-21). Approved 2026-12-20: the user took every §10 recommendation ("Use recommendations"). So the core 7 verses are proposed and no extras; each is built only once the user has checked it. PR A (the `vowelled` option, the corrections, lessons 1–4 and the review-interval cap) merged via #99 on 2026-12-21, with core verses 1–3 (55:1–4, 2:32, 114:1–3), which the user checked that day ("verses checked"). Core verses 4–7 (2:2, 2:255, 112:1–4, 101:1–3) were checked by the user on 2026-12-21 ("Verses checked"), so all 7 are checked; the extras (8–10) are not used. PR B (lessons 5–8: print habits, reading aloud, real texts and the unit test; §9, "Built in PR B") merged via #101 on 2026-12-21. M28-B13 is done: `b1-u4` has all 8 lessons.

**Parent:** [ROADMAP.md](ROADMAP.md) M28 · revisits `b1-u4`, which shipped in M28-B4 ([m28b4_b1_dual_track_content_scope.md](m28b4_b1_dual_track_content_scope.md)). It follows the pattern of [m28b9](m28b9_b1_u1_derived_forms_expansion_scope.md) (`b1-u1`), [m28b11](m28b11_b1_u2_relative_clauses_expansion_scope.md) (`b1-u2`) and [m28b12](m28b12_b1_u3_verbal_nouns_participles_expansion_scope.md) (`b1-u3`), and reuses their machinery: per-track `variants`, track-tagged reading items, `choice`/`match`, the `quiz` step, and M28-B9/B10's audio options.

---

## 1. What this is

`b1-u4` (Reading Unvowelled MSA) is now the thinnest unit at B1:

- **1 lesson, and 2 graded questions in the whole unit.** The lesson has an explanation, one reading text per track, one "which reading is right?" question, one comprehension question and the end screen. `b1-u1` has 12 lessons, `b1-u2` 10 and `b1-u3` 8.
- **It tells the learner to supply the vowels, but never shows how.** The explanation says "from the word's shape and its place in the sentence", and nothing more. The A1 lesson `unvowelled-reading` (`a1-u2`) only strips the marks from three sentences the learner already knows, so nothing in the course teaches what a reader actually does with bare text:
  - the **pattern** gives the vowels (تعليم can only be taʿlīm, مستشفى only mustashfā);
  - **one spelling can be several words**, and the sentence decides (درس is dars, darasa or darrasa);
  - **print has habits** of its own (the long ā never written in هذا and الله; امام for أمام or إمام; فى for في);
  - **reading aloud** works without case endings: you read each word as at a stop (كتابا → kitābā, مدرسة → madrasah) and join the article (wa-l-kitāb).
- **No grammar object of its own.** The lesson's objectives are its two text ids, so review can't tell which skill a learner is missing.
- **No consolidation and no test.**
- **Three problems** in the current lesson (§3), one of which teaches a false rule.

Already done: the dual-track layer (M28-B4) and the audio pass (M28-B10, #86). M28-B10 deliberately left this lesson's questions silent, because hearing them would give the answer away.

Nothing lists `b1-u4` as a prerequisite. Its own prerequisite is `a2-u5` (fully vowelled paragraphs), and it is the first place the learner is asked to read Arabic as it is really printed.

This batch makes the unit **bigger**: 1 lesson deepened and 7 new, about 20 new words, about 30 new sentences and short notices, and up to 10 new verses. It adds **exams at three levels** (lesson check, checkpoint, unit test), **fixes three problems** (§3), and adds **one small engine option** (§6), so the audio stops giving the vowels away.

### The hook: both tracks meet bare Arabic every day

- **General:** every sign, notice, menu, message and headline is bare: مغلق, مدخل, ممنوع التدخين. The learner already knows most of the words; `b1-u3` has just taught مغلق, مفتوح and استقبال. What they lack is the habit of reading them without marks.
- **Quranic:** the muṣḥaf is fully marked, but almost everything around it is not: mosque notices (حلقة تحفيظ القرآن بعد صلاة العصر), books of tafsīr and duʿāʾ, and verses quoted in Arabic books. And the learner knows many verses by heart, so a familiar verse shown bare is the gentlest possible first unvowelled text. Reading aloud at a stop follows the same rules as stopping at the end of a verse in recitation: الْعَالَمِينَ is read al-ʿālamīn.

## 2. Scope boundary

**In:** `b1-u4` only:
- the corrections in §3;
- the 1 lesson, deepened in place;
- 7 new lessons (the pattern, one spelling with several readings, a checkpoint, print habits, reading aloud, real texts and a unit test);
- the sentences, notices, verses and words those lessons need;
- four grammar objects (§5.1);
- one optional field on reading items that the app reads, and one that only the validator reads (§6).

**Out:**
- **Case endings (iʿrāb).** Reading aloud here uses the stop form, which needs no endings. Naming roles waits for `b1-u7`, and full case marking for `b2-u1`.
- **The passive** (كُتِبَ, يُقْرَأُ). It is B2 (`b2-u2`). It appears only where a verse already in the app uses it (2:183), named in a reading note and never drilled.
- **The muṣḥaf's own spelling (rasm) and the canonical readings (qirāʾāt).** For example, ملك in 1:4 is read both mālik and malik. That belongs to qirāʾāt study, not to B1 reading. The app's verses use modern (imlaei) spelling, as they do now; the print lesson says once that a muṣḥaf may spell some words differently (2:43, if chosen).
- **Tajwīd** beyond the stop: assimilation, lengthening, nasalisation.
- **Handwriting, calligraphy, dialect spelling and Arabic in Latin letters.**
- **Arabic-Indic digits** (٣، ١٥). They are already taught in `a1-numbers`, `a2-numbers-11-99`, `a2-telling-time`, `a2-dates` and `a2-prices`. Notices may use them.
- **Weak roots**, as in `b1-u3`: examples stay on sound roots, apart from words the course already has.
- **Re-spelling هَذَا, ذَلِكَ and لَكِنْ with a small alif across the whole course.** This unit teaches the hidden long ā, and §10.9 asks whether its own vowelled forms should show it. Changing every A1 lesson is a separate follow-up.
- Timed or speed reading, any runtime change beyond §6, and anything past B1.

## 3. Corrections (fix first, whatever else is decided)

A check of the current lesson found three problems:

1. **"The long ا after the first letter marks the active participle عَالِم … عِلْم has no such alif."** This is the explanation of the "both" question, which asks how to read عالم in هو عالم كبير. But عَالَم ("world", `lex:pla-23`, taught in `b1-u3`'s look-alikes lesson) has the same alif, and هو عالم كبير can just as well mean "It is a big world." So the alif can't decide, and the sentence chosen to show that context decides is one where it doesn't. The fix teaches the real rule: the alif tells you the word is فاعِل or فاعَل, and the rest of the sentence tells you which. The sentence becomes one that settles it, such as هو عالم كبير في اللغة العربية ("He is a great scholar of the Arabic language").
   *Where it appears:* `b1-dual-unvowelled-reading`, step 2, `variants.both`.
2. **"Unvowelled, this word could be read more than one way."** The General and Quranic versions of the same question ask how to read يقرأ, but their wrong options, qaraʾa ("he read") and qirāʾah ("reading"), can't be spelled يقرأ at all: one has no يـ and the other needs an ا and a ة. So the letters answer the question, not the sentence, and the premise is false for these options. (يقرأ does have other readings, yuqraʾu "it is read" and yuqriʾu "he teaches to recite", but those are B2 forms.) The fix uses words with real B1 readings, all already in the lexicon: درس (dars / darasa / darrasa), عمل (ʿamal / ʿamila), ذكر (dhikr / dhakara), علم (ʿilm / ʿallama).
   *Where it appears:* the same step, `variants.general` and `variants.quranic`.
3. **The audio gives the vowels away, and can say them wrong.** Each reading card's 🔊 speaks the bare text. Listening first gives the vowels away before the learner has tried. And the device voice has to guess the vowels too, so on a word with two readings it can say the other one. (QA's audio allow-list already keeps the lesson's question steps silent for the first reason.) The fix is §6's `vowelled` option: the card speaks the vowelled text, and only after the learner reveals it.
   *Where it appears:* step 1's reading cards.

**Also loose wording, fixed in the same pass:**
- **"القراءة علم والكتابة عمل" ("Reading is knowledge and writing is work")** reads as a slogan, like "الْعِلْمُ عَمَلٌ", which M28-B12 replaced. It is the example in the explanation, the opening of the General passage and the example in the unit blurb. It becomes a plain sentence, such as الطالب يقرأ كتابا جديدا / الطَّالِبُ يَقْرَأُ كِتَابًا جَدِيدًا.
- **The transliteration keeps the article's a after a vowel:** "wa-l-kitābatu", but "yadkhulu al-maktabata" and "yaqraʾu al-qurʾāna". Read aloud, these are yadkhulu l-maktabata and yaqraʾu l-qurʾāna. Lesson 6 teaches this, so the whole unit has to model it.
- **"هو دارس جديد" is glossed "He is a new student".** دارس means "one who studies"; the course's word for a student is طالب, which is already in the same passage. The sentence is rewritten.

The M28-B4 scope doc keeps its historical wording; it is a record, not content.

## 4. Source & provenance (standing rule 1)

There is no pack for B1:
- Every string is authored from the app's leveled lexicon and **verified by the user** before merge.
- Every Qurʾānic quotation is **checked by the user**, and none is built until checked.
- English glosses of verses: the built texts keep the app's **original literal working glosses**, as every earlier batch does (PR A and PR B alike). Each was checked for meaning against the **quran.com translation (Sahih International, translation 20)**, retrieved through quran.ai on 2026-12-21, which is quoted only in the verse table below, in short phrases.
- Verses are shown **whole as cited**, in reading and in choice prompts only. They are never cut into `build` tiles or `cloze` gaps.
- French stays provisional until M29.
- The `reference/` PDFs are not a source for this unit.

**The learner script** is the one used in M28-B9, B11 and B12, from quran.com's simple (imlaei) text:
- a sukūn on every unvowelled letter (الْإِنسَانَ → الْإِنْسَانَ, أَنتَ → أَنْتَ);
- عَلَى for عَلَىٰ;
- verse-stop marks dropped (2:2's ۛ, 2:32's ۖ);
- no assimilation shadda across words (يَكُن لَّهُ → يَكُنْ لَهُ, 112:4);
- the dagger alif kept in الرَّحْمٰن, as M28-B12 decided, and proposed here for إِلٰه and ذٰلِكَ too (§10.9).

**What "bare" means.** The bare form of a text removes fatḥa, kasra, ḍamma, sukūn, shadda, the three tanwīns and the dagger alif. It keeps every letter, including the hamza letters (أ إ ؤ ئ ء), ة, ى, the tanwīn alif (كتابا) and the verse separator ۝. Each bare form is **derived from the checked vowelled text** by removing the marks, never typed fresh, and a lint check (§6) confirms it. The print lesson then shows, as something the learner will meet, that much print also leaves off the hamza on alif (اسلام, الى) and writes final ي as ى (فى). Those few items are marked as print habits (§6); verses never are.

## 5. Content deliverables

### 5.1 Grammar objects

New, each B1 and dual-labelled (`Term (العربية) → English functional meaning`, the M28-B4 convention):

- **`gr:unvowelled-reading`** (الْقِرَاءَةُ بِلَا تَشْكِيلٍ → reading without marks): what print writes and what it leaves out; the three cues (the word's pattern, its place in the sentence, the meaning); and how to check a guess.
- **`gr:one-spelling`** (one spelling, several words): a noun or a verb (درس: dars or darasa); Form I or Form II, because the shadda isn't written (درس: darasa or darrasa; علم: ʿilm or ʿallama); the doer or the done-to (معلم: muʿallim or muʿallam; مستعمل); two nouns (عالم: ʿālim or ʿālam). The cues that settle it are ال (a noun), a verb's prefix or ending, a printed mark, and the meaning of the sentence.
- **`gr:print-habits`** (how Arabic is printed): the long ā that is never written (هذا, ذلك, لكن, الله, الرحمن, إله); the tanwīn alif (كتابا); the hamza on alif that print often leaves off (اسلام, الى, and امام, which can then be أمام "in front of" or إمام "imam"); final ى for ي in some print (فى for في); and the one helpful mark, a shadda or vowel printed only where a word would otherwise be misread (درّس, كُتب).
- **`gr:pause-form`** (الْوَقْف → reading aloud at a stop): at a stop the final short vowel and tanwīn drop (كَبِيرٌ → kabīr), -an becomes -ā (كِتَابًا → kitābā), and ة is read -ah (مَدْرَسَةٌ → madrasah). Inside a phrase, the article's hamza drops after a vowel (وَالْكِتَابُ → wa-l-kitāb; بِسْمِ اللَّهِ → bismi llāh). These are the rules for stopping at the end of a verse.

Each has `prereqs` (`gr:root-pattern` for the first two; `gr:derived-verb-forms`, `gr:active-participle` and `gr:passive-participle` for `gr:one-spelling`; `gr:sun-moon` and `gr:definiteness` for `gr:pause-form`), `examples` (text ids) and its own `commonErrors`, so exam answers and M19 review can track which of these a learner keeps missing.

### 5.2 Vocabulary

About **20 new lexemes**, all B1. Real notices need a handful of words the course doesn't have yet; the rest come from verses or from the one-spelling lesson.

| Word | Gloss | Why | Track |
|---|---|---|---|
| مَدْخَل | entrance | signs | general |
| مَخْرَج | exit | signs | general |
| مَمْنُوع | not allowed | signs; a passive participle (`b1-u3`) | general |
| تَدْخِين | smoking | signs; a Form II maṣdar (`b1-u3`) | general |
| دُخُول | entry, going in | notices; the maṣdar of دَخَلَ (A1) | both |
| صَيْدَلِيَّة | pharmacy | notices | general |
| إِعْلَان | notice, announcement | notices; a Form IV maṣdar | both |
| جَرِيدَة | newspaper | the short article | general |
| عُنْوَان | title, headline; address | the short article | general |
| مُدَرِّس | teacher | the transfer item in the unit test (`دَرَّسَ` → مُدَرِّس) | both |
| صَلَاة | prayer | mosque notices; not in the lexicon yet | quranic |
| عَصْر | afternoon; the ʿAṣr prayer | mosque notices; al-ʿAṣr (103) is already in the app | quranic |
| حَلْقَة | circle, study circle | mosque notices | quranic |
| تَحْفِيظ | teaching to memorise | mosque notices; a Form II maṣdar | quranic |
| تَجْوِيد | tajwīd, the rules of recitation | mosque notices; a Form II maṣdar | quranic |
| خُطْبَة | sermon | mosque notices | quranic |
| وُضُوء | ablution | mosque notices | quranic |
| إِمَام | imam | the امام example in print habits; not in the lexicon yet | both |
| مَلِك | king | 114:2, next to مُلْك | quranic |
| مُلْك | dominion, kingship | 67:1, already in the app | quranic |

Glosses are checked against the lexicon for collisions: مُدَرِّس against مُعَلِّم (both "teacher"), so a vocabulary quiz never offers both; عُنْوَان's two senses; إِمَام against أَمَامَ (`lex:prt-08`).

A Quranic word whose only example is a verse lands with that verse, as in earlier batches. Since M14.3, finishing a lesson adds its words to Flashcards; Quranic-only words stay hidden on the General track.

### 5.3 Texts

**About 30 new sentences and notices.** Each is stored fully vowelled with its bare form and transliteration, as the A1 texts already are (`vowelled`, `unvowelled`, `translit`), and stays within course vocabulary. Drafts, all to be checked at build:

| Lesson | Bare | Vowelled | English | Track |
|---|---|---|---|---|
| What's written | الطالب يقرأ كتابا جديدا | الطَّالِبُ يَقْرَأُ كِتَابًا جَدِيدًا | The student is reading a new book. | both |
| | المكتبة مفتوحة اليوم | (reused, `b1-u3`) | The library is open today. | both |
| | المؤمن يدخل المسجد ويقرأ القرآن | (kept from the Quranic passage) | The believer enters the mosque and reads the Qur'an. | quranic |
| Patterns | المعلم في المكتب | الْمُعَلِّمُ فِي الْمَكْتَبِ | The teacher is in the office. | both |
| | المستشفى قريب من المدرسة | الْمُسْتَشْفَى قَرِيبٌ مِنَ الْمَدْرَسَةِ | The hospital is near the school. | general |
| | تعليم القرآن عبادة | (reused, `b1-u3`) | Teaching the Qur'an is worship. | quranic |
| One spelling | الدرس طويل اليوم | الدَّرْسُ طَوِيلٌ الْيَوْمَ | The lesson is long today. (ال: a noun) | both |
| | درست العربية في الجامعة | دَرَسْتُ الْعَرَبِيَّةَ فِي الْجَامِعَةِ | I studied Arabic at university. (ـت: a verb) | general |
| | درّس المعلم العربية | دَرَّسَ الْمُعَلِّمُ الْعَرَبِيَّةَ | The teacher taught Arabic. (the printed shadda; without it, "studied" would fit too) | both |
| | العمل كثير اليوم / عمل أبي في المستشفى | الْعَمَلُ كَثِيرٌ الْيَوْمَ / عَمِلَ أَبِي فِي الْمُسْتَشْفَى | There is a lot of work today. / My father worked at the hospital. | general |
| | ذكر الله عبادة / ذكر المعلم اسمك | ذِكْرُ اللَّهِ عِبَادَةٌ / ذَكَرَ الْمُعَلِّمُ اسْمَكَ | Remembering God is worship. / The teacher mentioned your name. | quranic / general |
| | هو عالم كبير في اللغة العربية | هُوَ عَالِمٌ كَبِيرٌ فِي اللُّغَةِ الْعَرَبِيَّةِ | He is a great scholar of the Arabic language. (correction 1) | both |
| Print | هذا كتاب وذلك دفتر | هٰذَا كِتَابٌ وَذٰلِكَ دَفْتَرٌ | This is a book and that is a notebook. (the hidden ā) | both |
| | ذهبت الى السوق | ذَهَبْتُ إِلَى السُّوقِ | I went to the market. (الى for إلى) | general |
| | الامام امام المسجد | الْإِمَامُ أَمَامَ الْمَسْجِدِ | The imam is in front of the mosque. (امام twice, two words) | both |
| Aloud | ذهبت إلى المدرسة | ذَهَبْتُ إِلَى الْمَدْرَسَةِ | I went to school. (at a stop: madrasah) | general |
| | اشتريت كتابا | اشْتَرَيْتُ كِتَابًا | I bought a book. (at a stop: kitābā) | general |
| Real texts | ممنوع التدخين | مَمْنُوعٌ التَّدْخِينُ | No smoking. | general |
| | الدخول من الباب الثاني | الدُّخُولُ مِنَ الْبَابِ الثَّانِي | Entry is through the second door. | general |
| | الصيدلية مفتوحة من الساعة الثامنة صباحا | الصَّيْدَلِيَّةُ مَفْتُوحَةٌ مِنَ السَّاعَةِ الثَّامِنَةِ صَبَاحًا | The pharmacy is open from eight in the morning. | general |
| | المكتبة مغلقة يوم الجمعة | الْمَكْتَبَةُ مُغْلَقَةٌ يَوْمَ الْجُمُعَةِ | The library is closed on Friday. | general |
| | حلقة تحفيظ القرآن بعد صلاة العصر | حَلْقَةُ تَحْفِيظِ الْقُرْآنِ بَعْدَ صَلَاةِ الْعَصْرِ | Qur'an memorisation circle after the ʿAṣr prayer. | quranic |
| | درس التجويد في المسجد يوم الجمعة | دَرْسُ التَّجْوِيدِ فِي الْمَسْجِدِ يَوْمَ الْجُمُعَةِ | The tajwīd lesson is in the mosque on Friday. | quranic |
| | خطبة الجمعة بالعربية | خُطْبَةُ الْجُمُعَةِ بِالْعَرَبِيَّةِ | The Friday sermon is in Arabic. | quranic |

Signs are read in the stop form (mamnūʿ at-tadkhīn), as lesson 6 teaches. The fully vowelled form of ممنوع التدخين, with the predicate before the subject, is checked at build, and that word order isn't drilled.

The rest (a short General article with a headline, a second mosque notice, the remaining one-spelling pairs and the quiz sentences) are drafted at build, in the same style. Every graded item is checked to have **exactly one** right reading in its sentence: some bare sentences honestly allow two (درس المعلم الدرس is "the teacher taught the lesson" or "the teacher studied the lesson"), and those are used only in explanations, never as questions.

**Qurʾānic verses: 10 candidates, all to be checked by the user.** The text below is quran.com's, fetched on 2026-12-20 (`api.quran.com/api/v4/quran/verses/imlaei?verse_key=…`) and put in learner script (§4). The bare form is derived from it. Each link opens the verse for checking. The **core 7** give every lesson its Quranic payload; the 3 **extras** make the unit richer if you want them.

| # | Ref | Text (learner script) | Bare | Teaches | Lesson | |
|---|---|---|---|---|---|---|
| 1 | [55:1–4](https://quran.com/55/1-4) | الرَّحْمٰنُ ۝ عَلَّمَ الْقُرْآنَ ۝ خَلَقَ الْإِنْسَانَ ۝ عَلَّمَهُ الْبَيَانَ | الرحمن ۝ علم القرآن ۝ خلق الإنسان ۝ علمه البيان | علم is ʿallama (the shadda isn't written); الرحمن's hidden ā; four stops (ar-raḥmān, al-qurʾān, al-insān, al-bayān) | One spelling; Aloud | core |
| 2 | [2:32](https://quran.com/2/32) | قَالُوا سُبْحَانَكَ لَا عِلْمَ لَنَا إِلَّا مَا عَلَّمْتَنَا إِنَّكَ أَنْتَ الْعَلِيمُ الْحَكِيمُ | قالوا سبحانك لا علم لنا إلا ما علمتنا إنك أنت العليم الحكيم | علم twice in one verse: ʿilma, then ʿallamtanā, with العليم from the same root. لَا of a whole category is B2: read, not explained | One spelling | core |
| 3 | [114:1–3](https://quran.com/114/1-3) | قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلٰهِ النَّاسِ | قل أعوذ برب الناس ۝ ملك الناس ۝ إله الناس | ملك is malik here and mulk in 67:1; إله's hidden ā. A command, so reading only | One spelling; Print | core |
| 4 | [2:2](https://quran.com/2/2) (opening phrase) | ذٰلِكَ الْكِتَابُ لَا رَيْبَ فِيهِ | ذلك الكتاب لا ريب فيه | ذلك's hidden ā | Print | core |
| 5 | [2:255](https://quran.com/2/255) (opening phrase) | اللَّهُ لَا إِلٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ | الله لا إله إلا هو الحي القيوم | two hidden long ā (الله, إله) and four unwritten shaddas (الله, إلا, الحي, القيوم) | Print | core |
| 6 | [112:1–4](https://quran.com/112) (the whole sūra) | قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ | قل هو الله أحد ۝ الله الصمد ۝ لم يلد ولم يولد ۝ ولم يكن له كفوا أحد | four stops: aḥad, aṣ-ṣamad, yūlad, aḥad. 112:1 and 112:3 are already in the app as B2 items; **to check: 112:2, 112:4, and the whole as one text** | Aloud; Real texts | core |
| 7 | [101:1–3](https://quran.com/101/1-3) | الْقَارِعَةُ ۝ مَا الْقَارِعَةُ ۝ وَمَا أَدْرَاكَ مَا الْقَارِعَةُ | القارعة ۝ ما القارعة ۝ وما أدراك ما القارعة | ة at a stop is -ah (al-qāriʿah); a participle from `b1-u3`. أَدْرَاكَ is a weak root: note only | Aloud | core |
| 8 | [96:4–5](https://quran.com/96/4-5) | الَّذِي عَلَّمَ بِالْقَلَمِ ۝ عَلَّمَ الْإِنْسَانَ مَا لَمْ يَعْلَمْ | الذي علم بالقلم ۝ علم الإنسان ما لم يعلم | علم (ʿallama) next to يعلم (yaʿlam, Form I): the unwritten shadda and the prefix. 96:1 is already in the app | One spelling | extra |
| 9 | [108:1](https://quran.com/108/1) | إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ | إنا أعطيناك الكوثر | a stop (al-kawthar); a bare Form IV verb with a pronoun | Aloud | extra |
| 10 | [2:43](https://quran.com/2/43) | وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ وَارْكَعُوا مَعَ الرَّاكِعِينَ | وأقيموا الصلاة وآتوا الزكاة واركعوا مع الراكعين | modern print writes الصلاة and الزكاة; the muṣḥaf writes them with a wāw (الصلوٰة): why a verse quoted in a book can look different from your muṣḥaf. Commands, so reading only | Print | extra |

**Checked:** all 7 core rows, by the user on 2026-12-21. Rows 1–3 are built in PR A (`txt:quran-rahman-1-4`, `txt:quran-baqarah-32`, `txt:quran-nas-1-3`; lesson 3's reading step and its Quranic match). Rows 4–7 ("Verses checked") are built in PR B: `txt:quran-baqarah-2-opening` and `txt:quran-baqarah-255-opening` in lesson 5, `txt:quran-ikhlas-1-4` and `txt:quran-qariah-1-3` in lesson 6 (al-Ikhlāṣ again, bare, in lesson 7), and their verses in the unit test. Each built text matches its row here letter for letter, and its bare form matches the Bare column. The extras (8–10) are not used.

**Verse check, 2026-12-21.** All ten Arabic texts above were compared with quran.com's imlaei text through quran.ai (`fetch_quran`, `ar-imlaei`), and all ten match. The English for each is the quran.com translation (Sahih International, `fetch_translation`, `en-sahih-international`), not an original gloss:

| # | Verse | English (Sahih International) |
|---|---|---|
| 1 | 55:1–4 | The Most Merciful / Taught the Qur'ān / Created man / [And] taught him eloquence. |
| 2 | 2:32 | "…we have no knowledge except what You have taught us." |
| 3 | 114:1–3 | "I seek refuge in the Lord of mankind" / The Sovereign of mankind / The God of mankind. |
| 4 | 2:2 (opening) | "This is the Book about which there is no doubt…" |
| 5 | 2:255 (opening) | "Allāh - there is no deity except Him, the Ever-Living, the Self-Sustaining." |
| 6 | 112:1–4 | "He is Allāh, [who is] One" / "Allāh, the Eternal Refuge." / "He neither begets nor is born" / "Nor is there to Him any equivalent." |
| 7 | 101:1–3 | The Striking Calamity / What is the Striking Calamity? / And what can make you know what is the Striking Calamity? |
| 8 | 96:4–5 | "Who taught by the pen" / "Taught man that which he knew not." |
| 9 | 108:1 | "Indeed, We have granted you, [O Muḥammad], al-Kawthar." |
| 10 | 2:43 | "And establish prayer and give zakāh and bow with those who bow…" |

The bare forms are still to be derived from the vowelled text (§4). The claim in #10 about the muṣḥaf's spelling (الصلوٰة) is a rasm point and has not been checked.

**Reused, already checked by the user** (only the derived bare form needs a glance): al-Fātiḥa whole, 1:1–7 (`txt:quran-fatiha-1-7`, M28-B12: read bare, with its stops and joined articles: bismi llāh, rabbi l-ʿālamīn); 20:114 (علما: ʿilmā at a stop); 67:1 (الملك: al-mulk, next to 114:2's malik); 97:1 (al-qadr at a stop; أنزلناه bare); 103:1–3 (wa-l-ʿaṣr); 2:153 (الله); 20:14 (لا إله إلا أنا: the hidden ā); and 2:183 (كُتب: the one helpful mark; a B2 text, so a reading item only, never an objective).

**Not proposed:** 1:4 مالك / ملك, because the two canonical readings belong to qirāʾāt (§2); the rest of Āyat al-Kursī (2:255), which is long and leans on B2 grammar; and 96:1–5 as one text, because 96:1 is a command and 96:5 uses the jussive.

### 5.4 Lessons: 1 deepened, 7 new, 8 in all

The existing lesson id stays, so progress and completions carry over. Every lesson stays `emphasisTag: "both"` (§7).

| Order | Lesson | Status |
|---|---|---|
| 1 | `b1-dual-unvowelled-reading`: what print writes and what it leaves out; the three cues (corrections 1–3) | deepened |
| 2 | **`b1-unvowelled-patterns`**: the pattern gives the vowels (maṣdar, participle, verb form, place noun, plural) | **new** |
| 3 | **`b1-unvowelled-one-spelling`**: one spelling, several words; the sentence decides | **new** |
| 4 | **`b1-unvowelled-checkpoint`**: Checkpoint | **new** |
| 5 | **`b1-unvowelled-print`**: the hidden long ā, the left-off hamza, ى for ي, the one helpful mark | **new** |
| 6 | **`b1-unvowelled-aloud`**: reading aloud: the stop form and the joined article | **new** |
| 7 | **`b1-unvowelled-real-texts`**: signs, notices and a short article; mosque notices and familiar verses | **new** |
| 8 | **`b1-unvowelled-unit-test`**: Unit test | **new** |

**A teaching lesson** (1, 2, 3, 5 and 6) has these steps:
1. `explain`: dual-labelled, opening on the hook. Its preview words are bare and stay silent, as now (M28-B10's allow-list).
2. `reading-practice`: authored items, each track-tagged, so every learner sees at least 3. Each item is bare, with `vowelled` (§6), so the learner reads first, then reveals the vowelled text, the transliteration and the meaning, and only then can hear it.
3. `exercise` `choice` with `variants`: the track's sentence or verse, "How is درس read here?", with the options as vowelled Arabic or as transliteration with a gloss. Silent before the answer.
4. A second `choice` with `variants` on the next cue (lessons 2, 3 and 5).
5. `exercise` `match` with `variants`: bare word ↔ its reading (lessons 1–3 and 5); in lesson 6, a phrase ↔ how it sounds at a stop.
6. `practice-choice`: the rule behind it, track-neutral. Lesson 1 keeps today's comprehension question, rewritten.
7. `quiz`: the **lesson check** (§5.5).
8. `complete`.

`cloze` and `build` aren't used in this unit: the skill is supplying vowels, and choosing the right reading is how it is graded. That is the unit's production step.

**The new lessons:**
- **Checkpoint** (after lesson 3): a short `explain` (one word, three cues: الدرس / درست / درّس), then the checkpoint exam (§5.5).
- **Print habits**, one step per habit:
  - the hidden long ā: هذا, ذلك, لكن, الله, الرحمن, إله (2:2, 2:255, 114:3);
  - the left-off hamza: اسلام, الى, and امام, which can then be two words (الامام امام المسجد);
  - ى for ي: فى is في;
  - the one helpful mark: درّس, كُتب (2:183, reading only);
  - (if #10 is chosen) the muṣḥaf's spelling of الصلاة.
- **Reading aloud:** the stop form (kabīr, kitābā, madrasah) and the joined article (wa-l-kitāb, fi l-bayt, bismi llāh). On the Quranic track, the stops are verse ends (112, 101:1–3, 55:1–4); on General, sentence ends and the ends of notices. Its `choice` items ask "How does it sound if you stop here?".
- **Real texts:**
  - **General:** signs and notices (No smoking; entry through the second door; the pharmacy's hours; the library closed on Friday), and a short article with a headline, about a new library in the city.
  - **Quranic:** mosque notices (the memorisation circle, the tajwīd lesson, the Friday sermon), al-Ikhlāṣ bare (#6), and al-Fātiḥa bare (reused).
  - **Both:** sees both.

  Steps: the texts, a main-idea `choice` with `variants` ("When is the circle?" / "When is the library closed?"), a "find it" `choice` (the maṣdar, the participle, the word with a hidden ā), and a lesson check.
- **Unit test** (§5.5).

### 5.5 Exams, at three levels

| Level | Where | What |
|---|---|---|
| **Lesson check** | The end of lessons 1, 2, 3, 5, 6 and 7 | A `quiz` of 3: the rule, a reading in context, and from lesson 2 on **one spaced-review question on an earlier lesson**. Shows "You got 2 / 3". |
| **Checkpoint** | Lesson 4 | A `quiz` of 8 on lessons 1–3, a `match` (bare word → its reading, per track), and a "which reading?" `choice` with `variants`. |
| **Unit test** | Lesson 8 | A `quiz` of 12 built on the real traps (below), with **2 transfer items**: words the learner hasn't been taught but can read from their pattern, مدرس (mudarris) and تدريس (tadrīs), both from درّس. Then a "spot it in context" `choice` with `variants` (Quranic: 2:32, "which علم is a verb?"; General: a notice; Both: 55:1–4, "how is علم read?"), a `match`, and a "how does it sound at a stop?" `choice`, each per track. |

The unit test's traps:
- عالم: ʿālim or ʿālam (the sentence decides, not the alif);
- درس: dars, darasa or darrasa (ال, an ending, a printed shadda);
- معلم, مستعمل: the doer or the done-to;
- هذا, ذلك, الله, إله: the long ā you don't see;
- امام: أمام or إمام; الى is إلى; فى is في;
- at a stop: كتابا is kitābā, مدرسة is madrasah, كبير is kabīr.

The rules are the same as in `b1-u1` to `b1-u3`. There is no pass mark and nothing locks. Every graded answer emits an `InteractionEvent`, so M19 review brings weak points back, to the specific grammar object. `quiz` questions are track-neutral, because `renderQuizStep` doesn't read `variants`. Every verse question is therefore a `choice` step with `variants`.

### 5.6 Nudges

`b1-u4` has no nudge today, and none is added, matching the user's choice in m28b7, m28b9, m28b11 and m28b12.

## 6. Schema & engine

**One small, additive engine option.** Reading items gain an optional `vowelled` field: the fully vowelled form of the item's bare `arabic`. When it is present, `renderReadingPracticeStep()`:
- shows the bare text, with no audio on the card;
- puts a "Show vowels & meaning" button where "Show meaning" is now;
- on reveal, shows the vowelled text (`lang="ar" dir="rtl"`), then the English (transliteration and meaning), and the 🔊 control, built from `vowelled`.

Items without `vowelled` render exactly as they do now, so every other lesson is unchanged. `buildAudioControl()` and `playArabicAudio()` are not touched; only the text passed to them changes. The full-width layout from PR #97 still applies (it counts words, which the bare text has).

**Found while building PR A: a cap on the review interval.** The review scheduler (`scheduler.next`, M19) multiplies an object's interval with each correct answer and had no ceiling. b1-u4 tags `gr:unvowelled-reading` on most of its answers, so about 15 fast correct answers in one sitting pushed the due date past what a JavaScript `Date` can hold. `toISOString()` then threw, and the step never unlocked. QA's walk of lessons 1–4 caught it on all three tracks. PR A adds `REVIEW_MAX_INTERVAL_D = 36500` (100 years, as in Anki): every interval a learner can reach in practice is unchanged, and a QA check folds 60 answers on one object. The deeper issue is that several answers in one sitting each lengthen the interval. That predates this unit, and it is left for its own milestone.

**Checks:**
- **Validator:** an item's `vowelled` and its `arabic`, both with their marks removed, must have the same letters. That catches a typo in either one, and still lets a bare item keep the one mark print would add (درّس). The same check covers the new texts' `vowelled` and `unvowelled` fields in `texts.json`. The print-habit items in lesson 5 (الى, امام, فى) carry a second optional field, `printHabit: true`, and for them the check first folds أ, إ and آ to ا and final ي to ى. A verse may not carry it. The app never reads `printHabit`; it is for the validator only.
- **QA:** the M28-B10 all-units audio check learns that a reading item with `vowelled` is heard after reveal. The unit's lessons go on the audio allow-list whole, with the reason "bare text: hearing it would give the vowels away": every prompt in them is bare text. (A whole-lesson entry also covers the reading steps, so a separate QA check proves that their items stay silent until revealed.) QA's emphasis walk gets a `b1-u4` check: 8 lessons in order, the checkpoint's 8 questions, the unit test's 12, at least 3 reading items per track, a reveal that plays audio, and no raw ids in learner text.

Every other step type and option already exists in `index.html`: `variants`, `match`, `practice-choice`, `quiz`, track-tagged reading items, `audioText`.

## 7. Invariants

As in every prior batch, plus five specific to this unit:

- **Every `b1-u4` lesson stays `emphasisTag: "both"`.** `unitDone()` counts every live lesson regardless of emphasis. Track differences live only in step payloads.
- **The existing lesson id, every existing lexeme id and gloss, and every existing text id are unchanged.** Completions and review history carry over.
- **The audio never gives the vowels away before the learner has tried.** Bare text is silent until it is revealed or answered.
- **A bare form is always derived from its checked vowelled text**, never typed fresh, and the validator confirms it (§6).
- **Learners who already finished `b1-u4` will see it reopen**, with 7 new lessons. Nothing locks.
- Carried over:
  - verses are never cut into tiles or gaps (§4), and commands are reading-only;
  - schema changes are additive (two optional fields on reading items, new objects and lexemes);
  - the runtime stays buildless, and signed-out makes zero fetches;
  - `buildAudioControl()`/`playArabicAudio()` are untouched;
  - `content:check`, `qa` and `a11y` are clean;
  - every new string is verified, and every Qurʾānic quote is checked.

## 8. Acceptance criteria

1. The three problems in §3 and the loose wording are gone from every listed location, and the replacement wording is verified.
2. `b1-u4` has 8 lessons in the new order and is completable under general, Quranic and both (validator plus a QA walk under each seeded emphasis).
3. Each teaching lesson shows its track's payload in reading, `choice` and `match`; `both` sees the shared variant.
4. A reading item with `vowelled` is silent until revealed, then shows the vowelled text and plays it. A reading item without it behaves exactly as before.
5. Each of the four cues is graded: the pattern, the sentence (one spelling, several words), print habits and the stop form.
6. The lesson checks, the checkpoint and the unit test show a score, emit `InteractionEvent`s against resolving object ids, and lock nothing.
7. The 4 new grammar objects resolve as objectives and read correctly in the Grammar reference.
8. `npm run content:check`, `npm run qa` and `node tools/a11y-audit.js` are clean, with a QA emphasis walk of all 8 lessons.
9. Every new string is verified by the user, and every included verse, and every bare form of a verse, is checked.

## 9. Build order (after approval)

Two PRs, so the Arabic to verify comes in two halves, each built in QA-gated commits.

**PR A: corrections, the `vowelled` option, the cues and the checkpoint**
1. The `vowelled` option (§6), with its validator and QA checks, on the existing lesson first.
2. The corrections and loose wording (§3), `gr:unvowelled-reading` and `gr:one-spelling`, and the words those lessons need.
3. Deepened lesson 1; lesson 2 (patterns); lesson 3 (one spelling), with verses #1–#3 (and #8 if chosen).
4. The checkpoint, and the QA check for lessons 1–4.

**PR B: print, reading aloud, real texts and the unit test**
1. `gr:print-habits` and `gr:pause-form`, and the notice words.
2. Lesson 5 (print), with #4 and #5 (and #10 if chosen); lesson 6 (aloud), with #6 and #7 (and #9 if chosen).
3. Lesson 7 (real texts), with al-Ikhlāṣ and al-Fātiḥa bare.
4. The unit test, the QA check for all 8 lessons, and the ROADMAP status.

**Built in PR B** (2026-12-21). Every step above is done, with these choices made at build:
- **Two grammar objects:** `gr:print-habits` and `gr:pause-form`. Both are placed after `gr:one-spelling`, and M28-B14 reuses `gr:pause-form`.
- **18 words:** the notice and mosque words of §5.2. مَلِك and مُلْك were already added in PR A. The words are `lex:pla-24`–`26`, `lex:adj-33`, `lex:exp-27`–`29`, `lex:obj-12`, `lex:sch-29`–`30`, `lex:wor-23`–`29` and `lex:tim-66`. مُدَرِّس is glossed "teacher (of a subject)" so it never collides with مُعَلِّم, "teacher (male)".
- **25 sentences and notices, and the 4 checked verses.** Every bare form is derived from its vowelled text by the generator.
- **No smoking:** the sign reads التدخين ممنوع rather than §5.3's ممنوع التدخين. That way its vowelled form is a plain subject and predicate (التَّدْخِينُ مَمْنُوعٌ), and no fronted predicate needs explaining.
- **Lesson 6 has a second `choice`,** on the joined article (wa-l-kitābu, bismi llāhi, wa-l-ʿaṣr), so both halves of `gr:pause-form` are graded in a choice and not only in the quiz.
- **Lesson 6 and `gr:pause-form` do not teach that a long vowel shortens before the article** (fi l-bayt). Transliterations keep the app's fī l-, mā l-.
- **Print-habit items** (الى, امام, فى) appear in lesson 5's reading step only. The validator now also rejects `printHabit` on any item whose vowelled form is a verse.
- **Verse glosses** stay the app's original literal working glosses, as in PR A's built texts. The Sahih International table above was used to check their meaning, not copied (see §4).

## 10. Decisions to confirm

**Decided 2026-12-20:** the user said "Use recommendations". All ten recommendations below are approved. Verses: the core 7, no extras, each built once checked.

1. **Two PRs as in §9, or one?** *Recommendation: two.* About 30 sentences, 20 words and up to 10 verses (plus 8 bare forms) are a lot to verify at once.
2. **Grow the unit to 8 lessons** (§5.4)? *Recommendation: yes.* A smaller version folds print habits into lesson 1 and drops the reading-aloud lesson (6 lessons).
3. **Four grammar objects** (§5.1)? *Recommendation: yes*, so that exam results and review target the exact cue.
4. **The `vowelled` option** (§6), the only engine change? *Recommendation: yes.* Without it, the reading cards keep speaking bare text before the learner has tried, and the device voice may say the wrong reading.
5. **Teach reading aloud with the stop form** (lesson 6), before case endings? *Recommendation: yes.* It is how bare text is read aloud when the endings aren't known yet, and Quranic learners already do it at every verse end.
6. **Vocabulary:** the 20 words in §5.2? *Recommendation: yes.* Any you'd rather not add can go; their notice uses a known word instead.
7. **Verses:** which of §5.3's 10 to include. *Recommendation: the core 7, plus any extras you want.* You check each one, against a muṣḥaf or from the links. Any verse not checked is simply left out, and the lesson uses its General payload there.
8. **Familiar verses shown bare on the Quranic track** (al-Fātiḥa, al-Ikhlāṣ, 55:1–4 and the rest)? *Recommendation: yes*, in reading items and `choice` prompts only, always with the vowelled verse one tap away, and with a line saying that the muṣḥaf itself is always fully marked. If you'd rather never show a verse without its marks, the Quranic track's bare texts are mosque notices and devotional sentences only, and the verses are used vowelled, in the reading-aloud lesson.
9. **The small alif in this unit's vowelled forms** (هٰذَا, ذٰلِكَ, إِلٰه, لٰكِنْ, as already in الرَّحْمٰن and لٰكِنَّ)? *Recommendation: yes, in this unit only*, since the hidden ā is what lesson 5 teaches. The rest of the course (for example 20:14's إِلَهَ and the A1 words هَذَا, ذَلِكَ, لَكِنْ) is a separate follow-up (§2).
10. **Exams as in §5.5** (three levels, no pass mark, nothing locks), **provisional French** for every new and rewritten string, and **no new nudges**? *Recommendation: yes to all three*, as in M28-B9, B11 and B12.

## 11. Risks

- **Real ambiguity.** Some bare sentences have two good readings. Every graded item is checked at build to have exactly one in its sentence; the ambiguous ones are used to explain, never to test (§5.3).
- **The device voice.** Even with `vowelled`, a voice can blur a shadda or a long vowel. No question asks the learner to tell two readings apart by ear alone.
- **The B1/B2 line.** Bare text invites the passive (كُتب) and case endings. The passive appears only in 2:183, as a reading item; endings are avoided by the stop form.
- **Meaning and reverence.** Showing verses without their marks is a choice the user makes (§10.8). The muṣḥaf-spelling note (#10) says only that print and the muṣḥaf spell some words differently; it does not go into the history of the rasm. Glosses are original.
- **Verification load.** This is the main reason for the two-PR split. Nothing Qurʾānic ships unchecked, bare forms included.
- **The QA lang/dir rule.** A title or feedback string that is 50% or more Arabic needs explicit `lang="ar" dir="rtl"` handling. Each string's Arabic ratio is checked before QA runs.
- **The unit reopens** for learners who finished it (§7). This is expected, as with `b1-u1` to `b1-u3`.
- **Scope creep.** The rasm and the qirāʾāt, tajwīd, the passive, full iʿrāb and re-spelling the whole course are the obvious next asks. They are named in §2.
