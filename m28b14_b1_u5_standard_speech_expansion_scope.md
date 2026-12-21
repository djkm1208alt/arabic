# M28-B14 — B1 Unit 5 expansion: Understanding Standard Speech, deeper, with dialogues, reports and exams

**Status:** ✅ merged via PR #102 (PR A, 2026-12-21) and PR #104 (PR B, 2026-12-21). Approved 2026-12-21 (all §10 recommendations; core verses only). The user said "Use recommendations", so the core 7 verses are proposed and no extras. The user checked all 7 on 2026-12-21 ("verses checked"), so every core verse may be built; the extras (19:47, 72:1, 87:6) are not used. M28-B13 merged on 2026-12-21 (#99, #101). PR A (the `transcript` option, the corrections, `gr:future` and `gr:verb-negation`, lessons 1–3 and the checkpoint, with verses 39:18, 109:2, 102:3–4, 78:4–5 and 2:286) merged via PR #102 on 2026-12-21 (§9, "Built in PR A"). PR B (the `dictation` flag, `gr:listening-main-points`, 16 words, lessons 5–8, with 18:19, 78:1–5 and 106:1–4) merged via PR #104 on 2026-12-21 (§9, "Built in PR B"). M28-B14 is done: `b1-u5` has all 8 lessons.

**Parent:** [ROADMAP.md](ROADMAP.md) M28 · revisits `b1-u5`, which shipped in M28-B5 ([m28b5_b1_skills_dual_track_content_scope.md](m28b5_b1_skills_dual_track_content_scope.md)). It follows the pattern of [m28b9](m28b9_b1_u1_derived_forms_expansion_scope.md) (`b1-u1`), [m28b11](m28b11_b1_u2_relative_clauses_expansion_scope.md) (`b1-u2`), [m28b12](m28b12_b1_u3_verbal_nouns_participles_expansion_scope.md) (`b1-u3`) and [m28b13](m28b13_b1_u4_unvowelled_reading_expansion_scope.md) (`b1-u4`), and reuses their machinery: per-track `variants`, track-tagged reading items, `choice`/`match`/`build`, the `quiz` step, the `listen-repeat` step, and M28-B9/B10's audio options.

**Builds after M28-B13.** It reuses B13's `gr:pause-form`, its mosque-notice words (صَلَاة, عَصْر, حَلْقَة, تَحْفِيظ, تَجْوِيد, خُطْبَة) and its texts, and the scheduler cap that B13 PR A adds (§11). PR A here is cut from `main` once B13's PR B has merged.

---

## 1. What this is

`b1-u5` (Understanding Standard Speech) is now the thinnest unit at B1:

- **1 lesson, and 2 graded questions in the whole unit.** The lesson has an explanation, two "listen and choose the meaning" questions, a listen-and-repeat and the end screen. `b1-u1` has 12 lessons, `b1-u2` 10, `b1-u3` 8, and `b1-u4` will have 8 after M28-B13.
- **Single sentences only.** The B1 listening can-do in `content/descriptors.json` is "follows the main points of clear standard-Arabic speech on familiar topics: a short narrative, an interview, a simple dialogue, and understands a straightforward factual report". The unit's own blurb says these "are not covered yet".
- **The learner never sees what was said.** A listening question plays its sentence and takes an answer, and `renderMCQ()` never shows the Arabic, even afterwards. A learner who got it wrong can't find out which word they missed.
- **Its listening cues are wrong or incomplete** (§3): the ـة ending doesn't mark an action-noun, the long ا doesn't mark a doer, and يـ is only one of four present-tense prefixes.
- **The two cues that most change what a sentence means are taught nowhere in the course.** No lesson teaches the future (سَـ / سَوْفَ): the word سَوْفَ appears in no text, lesson or lexeme. Nothing teaches "not" with a verb (لَا أَفْهَمُ, مَا فَهِمْتُ): `gr:negation-a1` covers only sentences without a verb, and لَمْ and لَنْ arrive at B2 (`b2-u2`).
- **No grammar object of its own**, and answers are logged against the wrong objects (§3).
- **No consolidation and no test.**

Already done: the dual-track layer (M28-B5) and the audio pass (M28-B10, #86). Every prompt here can be heard, and nothing in this unit is on M28-B10's silence allow-list.

`b2-u5` (Broadcast & Extended Audio) lists `b1-u5` as its prerequisite, so this unit is the step before news bulletins. Its own prerequisite is `a2-u6` (Everyday Exchanges), whose lessons show the text with the audio. `b1-u5` is the first place the learner listens with no text on screen.

This batch makes the unit **bigger**: 1 lesson deepened and 7 new, about 20 new words, about 35 new sentences, exchanges and short texts, and up to 10 new verses. It adds **exams at three levels** (lesson check, checkpoint, unit test), **fixes six problems** (§3), and adds **one small engine option** (§6), so the learner sees what they heard once they have answered.

### The hook: both tracks hear far more Arabic than they read

- **General:** most of the Arabic a learner meets in a day is heard: an announcement at the station, a friend's voice message, the weather on the radio, a teacher's instructions. It moves on and can't be reread. The learner already knows most of the words. What they lack is catching **who** and **when** from the verb, hearing a short **لَا** that flips the meaning, and following a story or a report to its main points.
- **Quranic:** 7:204, already in the app (`txt:quran-araf-204-form8`), tells the believer to listen when the Qur'an is recited (فَاسْتَمِعُوا لَهُ), and 39:18 praises "those who listen to what is said and follow the best of it". A Muslim learner hears Arabic every week in the Friday sermon, a lesson in the mosque, an announcement after the prayer. The verses heard in this unit are read by the device voice, not recited. The lessons say so, and point to a reciter for recitation.

## 2. Scope boundary

**In:** `b1-u5` only:
- the corrections in §3;
- the 1 lesson, deepened in place;
- 7 new lessons (the future, saying "not", a checkpoint, words that run together, a conversation and an interview, a story and a report, and a unit test);
- the sentences, exchanges, short texts, verses and words those lessons need;
- three grammar objects (§5.1), and an additive fix to `gr:present-tense`'s name and rule (§3.3);
- one optional field on listening questions that the app reads (`transcript`), and one on builds that only QA and the validator read (`dictation`) (§6).

**Out:**
- **Two voices.** Every line is spoken by the one device voice, so speakers can't be told apart by ear. Dialogues are built around that (§5.4); a second voice would mean changing `speakText()` or recorded audio, which belongs to M13/M15.6.
- **Scoring the learner's speech.** `listen-repeat` stays self-assessed, as now.
- **Long broadcasts, documentaries and discussions.** These are `b2-u5`. Here every audio is at most about 25 words, and a longer story or report is heard in parts (§6).
- **The verb forms after لَمْ and لَنْ** (the jussive and the subjunctive). They are B2 (`b2-u2`'s `b2-mudari-mood-first-look`). This unit teaches the learner to **hear** لَمْ ("didn't") and لَنْ ("won't") and know what they mean, in reading items only, never graded and never produced.
- **The passive**, as in `b1-u4`. It is B2. 7:204's قُرِئَ is heard with a note.
- **Weak roots**, as in `b1-u3` and `b1-u4`: examples stay on sound roots, apart from words the course already has (صَلَّى). Weak verbs in verses (تَنْسَى, قَائِل) get a note.
- **Tajwīd and recitation.** The device voice reads; it doesn't recite. Nothing here asks the learner to judge a recitation.
- **Dialect, fast natural speech and background noise.**
- **Bare (unvowelled) text.** That is `b1-u4`. Transcripts here are always fully vowelled.
- **Numbers and times beyond A2.** They are heard as words (أَرْبَعُونَ), never as digits, since a voice reads digits unpredictably (M28-B10's `a2-telling-time` entry).
- Writing (`b1-u6`), any runtime change beyond §6, and anything past B1.

## 3. Corrections (fix first, whatever else is decided)

A check of the current lesson, its blurbs and its objectives found six problems:

1. **"Listen for … the ـة ending of an action-noun (قِرَاءَة)."** ـة doesn't mark a maṣdar. It mostly marks a feminine noun or adjective (مَدْرَسَة, طَالِبَة, مَكْتَبَة, جَدِيدَة). And many maṣdars have no ـة: ذَهَاب, عِلْم, عَمَل, دُخُول. M28-B12 taught that a Form I maṣdar is learned with its verb, not guessed. A learner who follows this cue hears مَدْرَسَة as "an action". The fix drops the cue. Telling the action from the doer moves to one spaced-review question in lesson 1's check, using `b1-u3`'s rule.
   *Where it appears:* `b1-dual-listening` explain body[1] (and French); the `b1-u5` unit blurb; the lesson blurb ("tell an action-noun from a doer"); the end screen's message.
2. **"The long ا of a doer (عَالِم)"** and step 2's explanation, "عَالِم (with the long ا) is the doer". This is the false rule M28-B13 fixes in `b1-u4` (correction 1 there): عَالَم ("world", `lex:pla-23`) has the same alif. By ear, the vowel after ل is what separates ʿālim from ʿālam, and the sentence decides. And many participles have no long ا at all (مُعَلِّم, مُسْتَمِع). Step 2 is also tagged `gr:root-pattern` (A2), though `gr:active-participle` exists since M28-B12. The fix: the explanation teaches the real cue, the sentence becomes هُوَ عَالِمٌ كَبِيرٌ فِي اللُّغَةِ الْعَرَبِيَّةِ (as in B13), and the item is tagged `gr:active-participle`.
   *Where it appears:* explain body[1]; step 2's explanation (and French); the unit blurb.
3. **"The يـ prefix of the present tense."** يَـ is only "he" (and "they", with ـونَ). The present also starts with أَـ ("I"), تَـ ("you", "she") and نَـ ("we"), and `gr:present-tense`'s own examples already use them (أَنَا أَذْهَبُ, نَحْنُ نَذْهَبُ). Yet its name is "Present-tense verb prefixes (he / she / they)", and its rule lists only يَـ, تَـ and يَـ…ونَ. Many words that aren't verbs also start with ي (يَوْم, يَد). The fix teaches all four prefixes, and, additively, `gr:present-tense`'s name and rule list them too (id and examples unchanged).
   *Where it appears:* explain body[1]; the unit and lesson blurbs; the end screen; `gr:present-tense` in `content/grammar.json`.
4. **The General and Quranic questions don't test what their explanation says.** The General explanation says "he enters and reads, not entered and wrote", but no option says "entered". The wrong options are "The student **left** the library and wrote a book" and "The **teacher** enters the **school** and asks a question". They differ in the subject and the verbs, so a learner who catches الطَّالِب or الْمَكْتَبَة answers without hearing the tense at all. The Quranic wrong options ("left the mosque after the prayer", "seeks forgiveness and supplicates") have the same problem. The fix uses wrong options that differ **only** in the cue being taught: "The student entered the library and read a new book" (§7, "only the audio decides").
   *Where it appears:* step 1, `variants.general` and `variants.quranic`.
5. **Answers are logged against the wrong object.** Step 1 is tagged `gr:present-tense` for all three variants, but the "both" variant asks about the maṣdar and the participle (قِرَاءَة / قَارِئ), so a "both" learner's answer is logged as present-tense evidence and M19 review brings back the wrong thing. The fix tags each variant with its own `objectIds`.
   *Where it appears:* step 1; step 2 (see 2).
6. **An objective the lesson never uses.** `lex:wor-3` (عِبَادَة) is one of the lesson's three objectives, but عِبَادَة appears nowhere in its Arabic; the Quranic option "The worshipper seeks forgiveness" mentions worship only in English. The fix keeps it as an objective only if the lesson uses it (lesson 1's review question can: قِرَاءَةُ الْقُرْآنِ عِبَادَةٌ, M28-B12's sentence). Otherwise it is dropped from the objectives.
   *Where it appears:* `b1-dual-listening` objectives in `curriculum.json` and the lesson file.

**Also loose wording, fixed in the same pass:**
- **"الْقِرَاءَةُ عِلْمٌ وَالْكِتَابَةُ عَمَلٌ" ("Reading is knowledge and writing is work")** is the slogan M28-B13 removes from `b1-u4` (as M28-B12 removed "الْعِلْمُ عَمَلٌ"). Here it is the "both" question, the listen-and-repeat sentence (الْقِرَاءَةُ عِلْمٌ), and `lex:sch-24`'s example. Each becomes a plain sentence: الطَّالِبُ يَقْرَأُ كِتَابًا جَدِيدًا (B13's replacement) in the question, a sentence from lesson 1 in the listen-and-repeat, and الْقِرَاءَةُ قَبْلَ النَّوْمِ جَمِيلَةٌ ("Reading before sleep is nice") as `lex:sch-24`'s example.
- **"Quran"** becomes **"Qur'an"**, the course's spelling (124 uses to 6).
- **French:** the doer is « l'auteur » here, but « celui qui fait l'action » in `b1-u3`. It follows `b1-u3`.

**Checked and fine:** every graded step already carries `audioText`, so no audio is missing. The one transliteration (al-qirāʾatu ʿilmun) is right. No question has two right answers. The disclaimer "the voice here is synthesized by your device" is true today (`RECORDED_AUDIO_ENABLED` and `AI_VOICE_ENABLED` are both false) and stays.

The M28-B5 scope doc keeps its historical wording; it is a record, not content.

## 4. Source & provenance (standing rule 1)

There is no pack for B1:
- Every string is authored from the app's leveled lexicon and **verified by the user** before merge.
- Every Qurʾānic quotation is **checked by the user**, and none is built until checked.
- English glosses of verses are **original literal working glosses**, never a published translation.
- Verses are shown **whole as cited**, in reading items, choice prompts and transcripts only. They are never cut into `build` tiles, gaps or dictations.
- French stays provisional until M29.
- The `reference/` PDFs are not a source for this unit.

**The learner script** is the one used in M28-B9, B11, B12 and B13, from quran.com's simple (imlaei) text:
- a sukūn on every unvowelled letter (تَنسَىٰ → تَنْسَى);
- عَلَى for عَلَىٰ, and final ىٰ as ى (تَنْسَى, as مُوسَى);
- verse-stop marks dropped (18:19's ۖ and ۚ, 19:47's ۖ);
- no assimilation shadda across words (قَائِلٌ مِّنْهُمْ → قَائِلٌ مِنْهُمْ; أَطْعَمَهُم مِّن → أَطْعَمَهُمْ مِنْ, as 106:4 is already written);
- the dagger alif kept in الرَّحْمٰن. Outside `b1-u4`, هَذَا keeps the course spelling without the small alif (M28-B13 §10.9 confined هٰذَا to its own unit), so 106:3's هَٰذَا is written هَذَا.

**Audio of a verse.** A verse's `audioText` is its learner-script text, as for every verse since M28-B10.

## 5. Content deliverables

### 5.1 Grammar objects

New, each B1 and dual-labelled (`Term (العربية) → English functional meaning`, the M28-B4 convention):

- **`gr:future`** (الْمُسْتَقْبَل → the future): سَـ or سَوْفَ before a present verb (سَأَذْهَبُ, سَوْفَ تَعْلَمُونَ). The verb keeps its prefix, so you still hear who: سَـ + أَ is "I will", سَـ + نَـ "we will". سَـ is joined to the verb, and سَوْفَ stands alone. The time words that go with it are غَدًا and الْأُسْبُوعَ الْقَادِمَ. The present alone can also point ahead (أُسَافِرُ غَدًا), and "won't" (لَنْ) is B2. Common errors: سَـ on a past verb ("سَذَهَبْتُ"); taking سَـ for part of the root.
- **`gr:verb-negation`** (نَفْيُ الْفِعْلِ → saying "not" with a verb): لَا before a present verb (لَا أَفْهَمُ) and مَا before a past verb (مَا فَهِمْتُ). لَيْسَ stays for sentences without a verb (`gr:negation-a1`). You will also hear لَمْ + verb ("didn't") and لَنْ + verb ("won't"), whose verb forms are B2. By ear, the negative word is one short syllable before the verb; miss it and the meaning flips. Common errors: لَا before a past verb ("لَا ذَهَبْتُ"); لَيْسَ before a verb; hearing مَا "not" as مَا "what".
- **`gr:listening-main-points`** (فَهْمُ الْمَسْمُوعِ → following what you hear): listen once for the gist, then for details, and don't wait for every word. The verb gives who and when. An interviewer's question word says what the answer will be (أَيْنَ → a place, مَتَى → a time, هَلْ → yes or no). A report gives who, what, where and when early. Signposts mark order (أَوَّلًا, ثُمَّ, بَعْدَ ذَلِكَ, أَخِيرًا), cause (لِأَنَّ, لِذَلِكَ) and contrast (لَكِنْ, لٰكِنَّ).

Each has `prereqs` (`gr:present-tense` for the first; `gr:present-tense`, `gr:verbal-sentence` and `gr:negation-a1` for the second; `gr:verbal-sentence` for the third), `examples` (text ids) and its own `commonErrors`, so exam answers and M19 review can track which cue a learner keeps missing.

**Reused, not duplicated:** `gr:present-tense` and `gr:verbal-sentence` (A2: the prefix and the past ending, lesson 1); `gr:negation-a1` (لَيْسَ, lesson 3); M28-B13's `gr:pause-form`, `gr:sun-moon` and `gr:definiteness` (words that run together, lesson 5); `gr:inna-or-anna` (`b1-u2`: قَالَ إِنَّ, أَعْلَنَ أَنَّ in reports); `gr:masdar` and `gr:active-participle` (`b1-u3`, one review question). Lesson 5 adds 7:204 (fa-stamiʿū) to `gr:pause-form`'s examples, additively.

### 5.2 Vocabulary

About **20 new lexemes**, all B1. A report, an interview and a story need a handful of words the course doesn't have yet; the rest come from verses.

| Word | Gloss | Why | Track |
|---|---|---|---|
| سَوْفَ | will (before a present verb) | lesson 2; 102:3–4 | both |
| قَادِم | next, coming (الْأُسْبُوعَ الْقَادِمَ) | lesson 2; an active participle (`b1-u3`) | both |
| هَلْ | (asks a yes-or-no question) | lesson 6; already in 4 texts, but not in the lexicon | both |
| مَاذَا | what? (before a verb) | lesson 6 | both |
| لِذَلِكَ | so, that's why | lesson 7's signposts | both |
| سَأَلَ | to ask | interviews; سُؤَال is A1 | both |
| بَدَأَ | to begin | times and notices (يَبْدَأُ الدَّرْسُ) | both |
| حِوَار | conversation | lesson 6 | both |
| صَيْف | summer | the story; 106:2 | both |
| شِتَاء | winter | 106:2; the weather report | both |
| أَعْلَنَ | to announce | the news item; Form IV (`b1-u1`); B13 adds إِعْلَان | general |
| خَبَر (pl. أَخْبَار) | a piece of news; (pl.) the news | the report lesson | general |
| نَشْرَة | bulletin (نَشْرَةُ الطَّقْسِ) | the report lesson | general |
| مُقَابَلَة | interview | lesson 6; a Form III maṣdar (`b1-u3`) | general |
| حَرَارَة | heat; temperature (دَرَجَةُ الْحَرَارَةِ) | the weather report | general |
| دَرَجَة | degree | the weather report | general |
| شَمَال | north | the weather report | general |
| جَنُوب | south | the weather report | general |
| نَبَأ | tidings, news | 78:2 (النَّبَإِ الْعَظِيمِ) | quranic |
| لَبِثَ | to stay, remain | 18:19 | quranic |

Glosses are checked against the lexicon for collisions:
- خَبَر against نَبَأ (both "news"), so a vocabulary quiz never offers both;
- خَبَر against the grammar term خَبَر ("predicate"), which `b1-u7` and the label exercise use, so its note says so;
- حِوَار against مُقَابَلَة;
- قَادِم against قَدِيم ("old"), which sound alike. Lesson 2 uses that pair on purpose.

From M28-B13 (approved, in its PR B): صَلَاة, عَصْر, حَلْقَة, تَحْفِيظ, تَجْوِيد and خُطْبَة, used here in mosque exchanges and announcements. If any of them is dropped from B13, the sentence that uses it is rewritten.

A Quranic word whose only example is a verse lands with that verse, as in earlier batches. Since M14.3, finishing a lesson adds its words to Flashcards; Quranic-only words stay hidden on the General track.

### 5.3 Texts

**About 35 new sentences, exchanges and short texts.** Each is fully vowelled and stays within course vocabulary. Drafts, all to be checked at build:

| Lesson | Draft | English | The cue | Track |
|---|---|---|---|---|
| Who and when | ذَهَبْتُ إِلَى السُّوقِ أَمْسِ. | I went to the market yesterday. | ـْتُ: I | both |
| | ذَهَبَتْ أُخْتِي إِلَى السُّوقِ. | My sister went to the market. | ـَتْ: she | general |
| | ذَهَبُوا إِلَى السُّوقِ صَبَاحًا. | They went to the market in the morning. | ـُوا: they | general |
| | نَذْهَبُ إِلَى الْمَدْرَسَةِ كُلَّ يَوْمٍ. | We go to school every day. | نَـ: we | both |
| | تَدْرُسُ أُخْتِي فِي الْجَامِعَةِ. | My sister studies at the university. | تَـ: she | general |
| | الطَّالِبُ يَدْخُلُ الْمَكْتَبَةَ وَيَقْرَأُ كِتَابًا جَدِيدًا. | The student enters the library and reads a new book. (kept; correction 4) | يَـ: he, now | general |
| | الْمُؤْمِنُ يَدْخُلُ الْمَسْجِدَ وَيَقْرَأُ الْقُرْآنَ. | The believer enters the mosque and reads the Qur'an. (kept) | يَـ: he, now | quranic |
| | نُصَلِّي الْفَجْرَ فِي الْمَسْجِدِ. | We pray Fajr in the mosque. | نُـ: we | quranic |
| The future | ذَهَبْتُ … أَمْسِ / أَذْهَبُ … الْآنَ / سَأَذْهَبُ إِلَى السُّوقِ غَدًا | I went / I'm going / I will go to the market | when | both |
| | سَنُسَافِرُ إِلَى الْقَرْيَةِ الْأُسْبُوعَ الْقَادِمَ. | We will travel to the village next week. | سَـ + نَـ | general |
| | سَوْفَ تَدْرُسُ أُخْتِي فِي الْجَامِعَةِ. | My sister will study at the university. | سَوْفَ + تَـ | general |
| | سَأَنْتَظِرُكَ أَمَامَ الْمَكْتَبَةِ. | I will wait for you in front of the library. | سَـ + أَ | general |
| | سَيَبْدَأُ الدَّرْسُ بَعْدَ صَلَاةِ الْعَصْرِ. | The lesson will begin after the ʿAṣr prayer. | سَـ + يَـ | quranic |
| | سَنَقْرَأُ الْقُرْآنَ فِي الْمَسْجِدِ غَدًا. | We will read the Qur'an in the mosque tomorrow. | سَـ + نَـ | quranic |
| Not | لَا أَفْهَمُ السُّؤَالَ. | I don't understand the question. | لَا + present | both |
| | مَا فَهِمْتُ الدَّرْسَ. | I didn't understand the lesson. | مَا + past | both |
| | لَا يَعْمَلُ أَبِي يَوْمَ الْجُمُعَةِ. | My father doesn't work on Friday. | لَا + present | general |
| | مَا ذَهَبْتُ إِلَى الْمَدْرَسَةِ أَمْسِ لِأَنِّي كُنْتُ مَرِيضًا. | I didn't go to school yesterday because I was ill. | مَا + past | general |
| | لَا نَعْبُدُ إِلَّا اللَّهَ. | We worship none but God. | لَا + present | quranic |
| | هُوَ لَمْ يَذْهَبْ … / هُوَ لَنْ يَذْهَبَ إِلَى الْمَدْرَسَةِ. | He didn't go / He won't go to school. (the lexicon's own B2 examples, heard only) | لَمْ, لَنْ | both |
| Running together | فِي الْبَيْتِ / فِي بَيْتٍ | in the house / in a house (fi l-bayti / fī baytin) | the article, heard as one l | both |
| | ذَهَبَ الْوَلَدُ إِلَى الْمَدْرَسَةِ. | The boy went to school. (dhahaba l-waladu ila l-madrasati) | the joined article | general |
| | الشَّمْسُ حَارَّةٌ الْيَوْمَ. | The sun is hot today. (ash-shamsu: no l) | a sun letter | general |
| | كِتَابُهُمْ جَدِيدٌ. | Their book is new. (kitābuhum: one word) | an attached pronoun | general |
| | دَخَلْنَا الْمَسْجِدَ بَعْدَ الْأَذَانِ. | We entered the mosque after the call to prayer. | the joined article | quranic |
| Conversation | مَاذَا تُدَرِّسُ؟ — أُدَرِّسُ اللُّغَةَ الْعَرَبِيَّةَ. | What do you teach? — I teach Arabic. | مَاذَا → a thing | general |
| | أَيْنَ تَسْكُنُ؟ — أَسْكُنُ قَرِيبًا مِنَ الْمَدْرَسَةِ. | Where do you live? — I live near the school. | أَيْنَ → a place | general |
| | هَلْ عَمَلُكَ صَعْبٌ؟ — لَا، عَمَلِي سَهْلٌ، لٰكِنَّهُ كَثِيرٌ. | Is your work hard? — No, my work is easy, but there is a lot of it. | هَلْ → yes or no | general |
| | مَتَى تَبْدَأُ الْحَلْقَةُ؟ — تَبْدَأُ بَعْدَ صَلَاةِ الْعَصْرِ. | When does the circle begin? — It begins after the ʿAṣr prayer. | مَتَى → a time | quranic |
| | هَلْ تَدْرُسُ فِي الْحَلْقَةِ؟ — نَعَمْ، أَدْرُسُ فِيهَا كُلَّ يَوْمٍ. | Do you study in the circle? — Yes, I study in it every day. | هَلْ → yes or no | quranic |
| Story and report | فِي الصَّيْفِ سَافَرْتُ مَعَ عَائِلَتِي إِلَى الْقَرْيَةِ. أَوَّلًا ذَهَبْنَا بِالْقِطَارِ، ثُمَّ بِالْحَافِلَةِ. بَعْدَ ذَلِكَ وَصَلْنَا إِلَى بَيْتِ جَدِّي. كَانَ الطَّقْسُ حَارًّا، لِذَلِكَ جَلَسْنَا فِي الْحَدِيقَةِ. أَخِيرًا رَجَعْنَا إِلَى الْمَدِينَةِ بَعْدَ أُسْبُوعٍ. | In the summer I travelled with my family to the village. First we went by train, then by bus. After that we arrived at my grandfather's house. The weather was hot, so we sat in the garden. Finally we returned to the city after a week. (heard in 3 parts) | order and cause | general |
| | نَشْرَةُ الطَّقْسِ: الطَّقْسُ الْيَوْمَ حَارٌّ فِي الْجَنُوبِ، وَدَرَجَةُ الْحَرَارَةِ أَرْبَعُونَ. وَفِي الشَّمَالِ الطَّقْسُ بَارِدٌ. وَغَدًا مَطَرٌ فِي الشَّمَالِ. | The weather report: today it is hot in the south, and the temperature is forty. In the north it is cold. Tomorrow, rain in the north. (heard in 2 parts) | where and when | general |
| | أَعْلَنَتِ الْمَدْرَسَةُ أَمْسِ أَنَّ الِامْتِحَانَ سَيَبْدَأُ الْأُسْبُوعَ الْقَادِمَ. | The school announced yesterday that the exam will begin next week. | a report: who, what, when | general |
| | ذَهَبَ أَخِي إِلَى الْمَسْجِدِ قَبْلَ الْفَجْرِ. أَوَّلًا صَلَّى، ثُمَّ جَلَسَ فِي الْحَلْقَةِ وَقَرَأَ الْقُرْآنَ. بَعْدَ ذَلِكَ رَجَعَ إِلَى الْبَيْتِ. | My brother went to the mosque before dawn. First he prayed, then he sat in the circle and read the Qur'an. After that he went back home. (heard in 2 parts) | order | quranic |
| | سَيَبْدَأُ دَرْسُ التَّجْوِيدِ يَوْمَ الْجُمُعَةِ بَعْدَ الصَّلَاةِ. | The tajwīd lesson will begin on Friday after the prayer. (an announcement) | a report: what, when | quranic |

M28-B13's mosque notices (حَلْقَةُ تَحْفِيظِ الْقُرْآنِ بَعْدَ صَلَاةِ الْعَصْرِ and the rest) are reused here as announcements **heard**, under their existing ids. B13 teaches them as bare text to read; here the learner hears them.

The rest (the remaining exchanges of the interview, the gap items, the dictation sentences and the quiz sentences) are drafted at build, in the same style. Every graded listening item is checked to have **only one option that matches what is heard, and every wrong option fits the sentence as well as the right one** (§7). Where a pair can't be told apart reliably by a device voice, it is used to explain, never to test (§11).

**Qurʾānic verses: 10 candidates, all to be checked by the user.** The text below is quran.com's, fetched on 2026-12-20 (`api.quran.com/api/v4/quran/verses/imlaei?verse_key=…`) and put in learner script (§4). Each link opens the verse for checking. All 10 are **new** to the app (none of this text is in `content/texts.json` or `index.html` today), except 106:4, which is already there and checked. The **core 7** give every lesson its Quranic payload; the 3 **extras** make the unit richer if you want them.

**Checked 2026-12-21:** the user checked the core 7 (#1–#7) as written below, replying "verses checked" to this list. For #7 that covers 106:1–3 and the whole sūra as one text; 106:4 was already checked. The extras (#8–#10) are not used (§10.8).

| # | Ref | Text (learner script) | Working gloss | Teaches | Lesson | |
|---|---|---|---|---|---|---|
| 1 | [39:18](https://quran.com/39/18) (opening clause) | الَّذِينَ يَسْتَمِعُونَ الْقَوْلَ فَيَتَّبِعُونَ أَحْسَنَهُ | those who listen to what is said and follow the best of it | the hook. يَسْتَمِعُونَ: يَـ…ونَ "they", present; Form VIII اِسْتَمَعَ (`b1-u1`, `lex:ver-63`); الَّذِينَ (`b1-u2`). الْقَوْل is a weak-root maṣdar and أَحْسَن an elative: note only | Who and when | core · ✓ checked 2026-12-21 |
| 2 | [109:2](https://quran.com/109/2) | لَا أَعْبُدُ مَا تَعْبُدُونَ | I do not worship what you worship. | أَعْبُدُ "I" against تَعْبُدُونَ "you all": the prefix tells who; and لَا before a present verb. Paired with 109:3 (reused) | Who and when; Not | core · ✓ checked 2026-12-21 |
| 3 | [102:3–4](https://quran.com/102/3-4) | كَلَّا سَوْفَ تَعْلَمُونَ ۝ ثُمَّ كَلَّا سَوْفَ تَعْلَمُونَ | No indeed! You will come to know. Then, no indeed! You will come to know. | سَوْفَ + تَـ "you will", next to #4's سَـ + يَـ "they will" on the same verb | The future | core · ✓ checked 2026-12-21 |
| 4 | [78:1–5](https://quran.com/78/1-5) | عَمَّ يَتَسَاءَلُونَ ۝ عَنِ النَّبَإِ الْعَظِيمِ ۝ الَّذِي هُمْ فِيهِ مُخْتَلِفُونَ ۝ كَلَّا سَيَعْلَمُونَ ۝ ثُمَّ كَلَّا سَيَعْلَمُونَ | What are they asking one another about? About the great news, the one they differ over. No indeed! They will come to know. Then, no indeed! They will come to know. | 78:4–5 on their own: سَـ + يَـ "they will" (lesson 2). The whole: a question and its answer about "the great news"; يَتَسَاءَلُونَ is Form VI "ask one another" (`b1-u1`); الَّذِي … فِيهِ (`b1-u2`); مُخْتَلِفُونَ a Form VIII participle (`b1-u3`); عَمَّ is عَنْ + مَا heard as one word | The future; Running together; Story and report; Unit test | core · ✓ checked 2026-12-21 |
| 5 | [2:286](https://quran.com/2/286) (opening phrase) | لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا | God does not burden a soul beyond what it can bear. | لَا before a present verb (Form II يُكَلِّفُ); إِلَّا "except" | Not | core · ✓ checked 2026-12-21 |
| 6 | [18:19](https://quran.com/18/19) (phrase) | قَالَ قَائِلٌ مِنْهُمْ كَمْ لَبِثْتُمْ قَالُوا لَبِثْنَا يَوْمًا أَوْ بَعْضَ يَوْمٍ | One of them said: How long have you stayed? They said: We have stayed a day, or part of a day. | a question and its answer: كَمْ (A1) asks for an amount; لَبِثْتُمْ "you all stayed" against لَبِثْنَا "we stayed", the ending tells who. قَائِل is a weak-root participle: note only | Conversation | core · ✓ checked 2026-12-21 |
| 7 | [106:1–4](https://quran.com/106) (the whole sūra) | لِإِيلَافِ قُرَيْشٍ ۝ إِيلَافِهِمْ رِحْلَةَ الشِّتَاءِ وَالصَّيْفِ ۝ فَلْيَعْبُدُوا رَبَّ هَذَا الْبَيْتِ ۝ الَّذِي أَطْعَمَهُمْ مِنْ جُوعٍ وَآمَنَهُمْ مِنْ خَوْفٍ | For the familiar safety of Quraysh, their familiar safety on the journey of winter and summer: let them worship the Lord of this House, who fed them when they were hungry and kept them safe from fear. | main points by ear: which journeys, what they are told to do, what they were given. رِحْلَة is A1. فَلْيَعْبُدُوا is a command, like 3:160's فَلْيَتَوَكَّلِ: reading only. 106:4 is already in the app and checked; 106:1–3 and the whole as one text were checked on 2026-12-21, once for M28-B14 and M28-B15 | Story and report | core · ✓ checked 2026-12-21 |
| 8 | [19:47](https://quran.com/19/47) (opening) | قَالَ سَلَامٌ عَلَيْكَ سَأَسْتَغْفِرُ لَكَ رَبِّي | He said: Peace be upon you. I will ask my Lord to forgive you. | سَـ + أَ "I will" on a Form X verb (`b1-u1`); سَلَامٌ عَلَيْكَ is a greeting the learner knows | The future | extra · not used |
| 9 | [72:1](https://quran.com/72/1) (closing phrase) | فَقَالُوا إِنَّا سَمِعْنَا قُرْآنًا عَجَبًا | and they said: We have heard a wondrous Qur'an. | سَمِعْنَا "we heard": the past ending tells who; after قَالَ, إِنَّ (`b1-u2`); a verse about listening | Who and when | extra · not used |
| 10 | [87:6](https://quran.com/87/6) | سَنُقْرِئُكَ فَلَا تَنْسَى | We will make you recite, and you will not forget. | سَـ + نُـ "we will" and لَا before a present verb in one short verse. تَنْسَى is a weak verb: note only | Checkpoint | extra · not used |

**106:1–3 is shared with M28-B15.** M28-B15 (`b1-u6`, [m28b15_b1_u6_connected_writing_expansion_scope.md](m28b15_b1_u6_connected_writing_expansion_scope.md), on its own scope branch) proposes the same 106:1–4 text in the same learner script. The user checked it once, on 2026-12-21, for both units. Whichever unit is built first adds the text to `content/texts.json`, and the other reuses that id and its gloss.

**Reused, already checked by the user** (no new check needed):

| Ref | Id | Used for |
|---|---|---|
| 7:204 | `txt:quran-araf-204-form8` | the hook (فَاسْتَمِعُوا: listen!), and lesson 5: fa-stamiʿū, whose first alif isn't heard. قُرِئَ is a passive: note only |
| 30:6 (closing) | `txt:quran-rum-6-lakinna` | لَا يَعْلَمُونَ: لَا before a present verb |
| 109:3 | `txt:quran-kafirun-3-participle` | with #2: لَا before a verb, then before a participle |
| 106:4 | `txt:quran-quraysh-4-possessive` | inside #7 |
| 2:30 | `txt:quran-baqarah-30-inna` | reported speech: قَالَ … إِنِّي |
| 41:30 | `txt:quran-fussilat-30-inna` | قَالُوا … ثُمَّ: the signpost ثُمَّ |
| 103:1–3 | `txt:quran-asr-1-3` | wa-l-ʿaṣr, inna l-insāna: words that run together |
| 1:1–7 | `txt:quran-fatiha-1-7` | bismi llāh, rabbi l-ʿālamīn, heard whole |
| 97:1 | `txt:quran-qadr-1-form4` | إِنَّا أَنْزَلْنَاهُ: ـنَا "we" |

If M28-B13 builds al-Ikhlāṣ (112:1–4), lesson 5 can reuse it too: its stops are a model for hearing where a verse ends.

**Not proposed:**
- **105 (al-Fīl).** It is the obvious Qurʾānic story, but أَلَمْ تَرَ, تَرْمِيهِمْ, أَبَابِيلَ and سِجِّيلٍ put too much weak-verb and rare vocabulary into one listening text.
- **78:40** (`txt:quran-naba-40-layta`, وَيَقُولُ الْكَافِرُ). Its present verb points to the future, which would muddy lesson 2's "سَـ means will".
- **The rest of 2:286 and 18:19.** Both are long and lean on B2 forms (jussive commands, the passive).

### 5.4 Lessons: 1 deepened, 7 new, 8 in all

The existing lesson id stays, so progress and completions carry over. Every lesson stays `emphasisTag: "both"` (§7).

| Order | Lesson | Status |
|---|---|---|
| 1 | `b1-dual-listening`: who and when, from the verb: the four present prefixes and the past endings, by ear (corrections 1–6) | deepened |
| 2 | **`b1-listening-future`**: "will": سَـ and سَوْفَ, and the time words that go with them | **new** |
| 3 | **`b1-listening-negation`**: "not": لَا, مَا and لَيْسَ; لَمْ and لَنْ heard | **new** |
| 4 | **`b1-listening-checkpoint`**: Checkpoint | **new** |
| 5 | **`b1-listening-connected`**: words that run together: the joined article, sun letters, attached pronouns, the stop | **new** |
| 6 | **`b1-listening-conversation`**: a conversation and an interview; the question word tells you what to listen for | **new** |
| 7 | **`b1-listening-story-report`**: a short story and a factual report; main points and signposts | **new** |
| 8 | **`b1-listening-unit-test`**: Unit test | **new** |

**A teaching lesson** (1, 2, 3, 5, 6 and 7) has these steps:
1. `explain`: dual-labelled, opening on the hook, with `previewSymbols` and `previewAudio` (the cue forms: ذَهَبْتُ / ذَهَبَتْ / نَذْهَبُ).
2. `exercise` `choice` with `variants` and `transcript` (§6): the track's sentence or verse heard, with no text on screen. "Who went?", "When?", "Does he work on Friday?". English options; every wrong option fits equally (I went / she went / they went).
3. A second `choice` with `variants` and `transcript` on the next cue.
4. `exercise` `choice`, **"which did you hear?"**: an `arabicPrompt` with a gap (___ إِلَى السُّوقِ) and Arabic options that all fit it (ذَهَبْتُ / ذَهَبَتْ / أَذْهَبُ / سَأَذْهَبُ), so only the audio decides. With `variants`. This is the unit's production step: the learner commits to the exact form they heard.
5. `exercise` `match` with `variants` and `speakTiles`: tap a form to hear it, then match it to who or when (سَأَذْهَبُ ↔ "I will go"). Pairs are tagged to different objects (§7).
6. `reading-practice`, **read along**: the step's sentences and verses, track-tagged, with their audio. Now the learner reads what they heard. Every track sees at least 3.
7. `exercise` `build` with `dictation` (§6), in lessons 5 and 7: listen, then put the words in order. Never verse text.
8. `listen-repeat`: one sentence to say aloud, self-assessed, as now.
9. `practice-choice`: the rule behind it, track-neutral.
10. `quiz`: the **lesson check** (§5.5), audio-only questions with `transcript`.
11. `complete`.

**The new lessons:**
- **The future** (lesson 2): the past / present / future triplet (ذَهَبْتُ أَمْسِ / أَذْهَبُ الْآنَ / سَأَذْهَبُ غَدًا), "who will?" (سَأَ, سَنَـ, سَيَـ, سَتَـ), and سَوْفَ standing alone. Quranic: 78:4–5 against 102:3–4, the same verb with سَـ / سَوْفَ and يَـ / تَـ (and 19:47, if chosen). قَادِم and قَدِيم are heard side by side once.
- **Not** (lesson 3): "Yes or no?" questions built on a short لَا or مَا (لَا أَفْهَمُ / أَفْهَمُ; مَا فَهِمْتُ / فَهِمْتُ); مَا "not" against مَا "what" (مَا فَهِمْتُ / مَا اسْمُكَ؟); لَيْسَ reviewed. لَمْ and لَنْ appear in one read-along item, heard and glossed, never graded. Quranic: 109:2 (with 109:3), 2:286, 30:6.
- **Checkpoint** (after lesson 3): a short `explain` (one verb, every cue: ذَهَبْتُ / سَأَذْهَبُ / لَا أَذْهَبُ / مَا ذَهَبْتُ), then the checkpoint exam (§5.5).
- **Running together** (lesson 5): what B13 taught the learner to **say** (the joined article, the stop), now **caught** in someone else's speech. The article heard as a single l (fi l-bayti / fī baytin: "the" or "a"?); a sun letter heard as a doubled consonant (ash-shams); an attached pronoun heard as part of its word (kitābuhum); "How many words did you hear?"; and a dictation. Quranic: 7:204 (fa-stamiʿū), 103:1–3, 1:1–7, and 78:1's عَمَّ.
- **Conversation** (lesson 6), one exchange per audio:
  - **General:** an interview with a new teacher (مُقَابَلَة: name, subject, where he lives, whether the work is hard, when the lesson starts);
  - **Quranic:** a conversation with the imam about the memorisation circle, and 18:19;
  - **Both:** sees both.

  Each question names who speaks first ("A student asks the imam…"), since one voice reads both parts. Questions: "What does the first speaker want to know?" (tagged to the question word's lexeme) and "What is the answer?".
- **Story and report** (lesson 7):
  - **General:** the trip to the village (a story, in 3 parts), the weather report (2 parts) and the school's announcement (one report);
  - **Quranic:** the brother's morning at the mosque (a story, 2 parts), the tajwīd announcement and B13's notices heard, Sūrat Quraysh (#7) and 78:1–5 (#4);
  - **Both:** sees both.

  Steps: each part heard with one question on it (order: "What did they do after the train?"; cause: "Why did they sit in the garden?"; where and when: "Where will it rain tomorrow?"), a main-idea `choice` with `variants` after the read-along, a dictation, and a lesson check.
- **Unit test** (§5.5).

### 5.5 Exams, at three levels

| Level | Where | What |
|---|---|---|
| **Lesson check** | The end of lessons 1, 2, 3, 5, 6 and 7 | A `quiz` of 3, audio-only, each with `transcript`: two on the lesson's cue, and **one spaced-review question on an earlier lesson**. Lesson 1's review question goes back to `b1-u3` (قِرَاءَة or قَارِئ: the action or the doer?). Shows "You got 2 / 3". |
| **Checkpoint** | Lesson 4 | A `quiz` of 8 on lessons 1–3 (who, when, not), a `match` (form → who and when, per track), and a "who will, who won't?" `choice` with `variants` (Quranic: 87:6 if chosen, otherwise 109:2; General: a new sentence; Both: 78:4–5 against 102:3–4, "who will know?"). |
| **Unit test** | Lesson 8 | A `quiz` of 12, audio-only, built on the real traps (below), with **2 transfer items**: forms the learner hasn't heard, on verbs they know: سَنَنْتَظِرُ ("we will wait", Form VIII with سَـ + نَـ) and لَا يَسْتَمِعُ ("he doesn't listen"). Then a "spot it" `choice` with `variants` (Quranic: 78:1–5, "What are they asking about?"; General: the school's announcement, "When will the exam begin?"; Both: 109:2–3, "Who does not worship?"), a `match`, a dictation, and a two-part report with one question per part, each per track. |

The unit test's traps:
- ذَهَبْتُ or ذَهَبَتْ ("I went" or "she went"): where one vowel falls;
- يَدْرُسُ / تَدْرُسُ / نَدْرُسُ / أَدْرُسُ: the prefix;
- سَـ and سَوْفَ: "will"; أَمْسِ and غَدًا with the matching verb;
- لَا أَفْهَمُ or أَفْهَمُ: the short لَا; مَا "not" or مَا "what";
- فِي الْبَيْتِ or فِي بَيْتٍ: "the" by ear;
- ثُمَّ, لِذَلِكَ, لٰكِنَّ: order, cause, contrast.

The rules are the same as in `b1-u1` to `b1-u4`. There is no pass mark and nothing locks. Every graded answer emits an `InteractionEvent`, so M19 review brings weak points back, to the specific grammar object or word. `quiz` questions are track-neutral, because `renderQuizStep` doesn't read `variants`. Every verse question is therefore a `choice` step with `variants`.

**Spread across objects** (the scheduler note in §11): no object is tagged on more than 4 graded answers in one lesson, its check included, and the unit test's 12 questions are spread over at least 6 objects, with no more than 3 on any one.

### 5.6 Nudges

`b1-u5` has no nudge today, and none is added, matching the user's choice in m28b7, m28b9, m28b11, m28b12 and m28b13.

## 6. Schema & engine

**One small, additive engine option.** A listening question may carry `transcript: true`, with an optional `translit`. It works on a `choice` exercise (and its `variants`), a `practice-choice` step and a `quiz` question, since all three render through `renderMCQ()`. When it is present:
- before the answer, nothing changes: the learner has only the 🔊 control, as now;
- once the learner has answered, `renderMCQ()` adds a block under the feedback: the sentence they heard (its `audioText`, `lang="ar" dir="rtl"`, in the existing `.reading-card-ar` style), then `translit` if given. The 🔊 control above it stays, so they can hear it again while reading it.

Questions without `transcript` render exactly as they do now, so every other lesson is unchanged. `buildAudioControl()`, `playArabicAudio()` and `speakText()` are not touched. The transcript sits in its own element, outside the feedback text, and carries its own `lang` and `dir`, so it meets the QA lang/dir rule.

**One flag that only QA and the validator read.** A word-order `build` may carry `dictation: true` with its `audio`. The app already plays `audio` above a build (M20-B5's dictation); today QA's M28-B10 rule fails a word-order build with `audio`, because hearing the sentence first would give the order away. In a dictation, hearing it is the task, so with `dictation: true` QA accepts it. The one app change is a label: the Listen control's accessible name says "Hear the sentence" for a word-order build, not "Hear the word to spell".

**Audio length.** Every `audioText` in the unit is at most about 25 words (two short sentences). Some desktop voices stop a long utterance after about 15 seconds (§11), so a longer story or report is heard in parts, one question per part, then read along whole.

**Checks:**
- **Validator:**
  - a `transcript` question needs `audioText`, and its `arabicPrompt` (if any) must not be the whole `audioText`, or it would show the answer before it is heard;
  - a `dictation` build needs `unit: "word"` and `audio` equal to its target words joined by spaces, and its target may not be verse text;
  - a lint warning for any `audioText` over 30 words, anywhere in the course.
- **QA:**
  - the M28-B10 all-units audio check learns `dictation`;
  - the unit adds **no** entry to `SILENT_BY_DESIGN`;
  - QA's emphasis walk gets a `b1-u5` check: 8 lessons in order, the checkpoint's 8 questions, the unit test's 12, at least 3 read-along items per track, no raw ids in learner text, every `transcript` question showing no Arabic before it is answered and its sentence after, and a Listen control on the dictation before it is checked.

Every other step type and option already exists in `index.html`: `variants`, `match` with `speakTiles`, `practice-choice`, `quiz`, `listen-repeat`, track-tagged reading items, `audioText`, `previewAudio`, the 🐢 Slower control.

## 7. Invariants

As in every prior batch, plus six specific to this unit:

- **Every `b1-u5` lesson stays `emphasisTag: "both"`.** `unitDone()` counts every live lesson regardless of emphasis. Track differences live only in step payloads.
- **The existing lesson id, every existing lexeme id and gloss, and every existing text id are unchanged.** Completions and review history carry over. `gr:present-tense` keeps its id and examples; only its name and rule gain the missing prefixes.
- **Only the audio decides.** Every graded listening item's wrong options fit the sentence as well as the right one. It can't be answered from one word that only the right option shares (correction 4), from grammar alone (a gap after غَدًا that only a future verb fits), or from world knowledge.
- **The Arabic of a listening question is never on screen before the learner answers.** The transcript comes after.
- **No object is tagged on more than 4 graded answers in one lesson** (§5.5, §11).
- **Learners who already finished `b1-u5` will see it reopen**, with 7 new lessons. Nothing locks.
- Carried over:
  - verses are never cut into tiles, gaps or dictations (§4), and commands are reading-only;
  - schema changes are additive (one optional field the app reads, one that only QA and the validator read, new objects and lexemes);
  - the runtime stays buildless, and signed-out makes zero fetches;
  - `buildAudioControl()`/`playArabicAudio()` are untouched;
  - `content:check`, `qa` and `a11y` are clean;
  - every new string is verified, and every Qurʾānic quote is checked.

## 8. Acceptance criteria

1. The six problems in §3 and the loose wording are gone from every listed location, and the replacement wording is verified.
2. `b1-u5` has 8 lessons in the new order and is completable under general, Quranic and both (validator plus a QA walk under each seeded emphasis).
3. Each teaching lesson shows its track's payload in the listening `choice`, the gap `choice`, the `match` and the read-along; `both` sees the shared variant.
4. A `transcript` question shows no Arabic before it is answered, and its sentence (and transliteration) after. A question without it behaves exactly as before.
5. Each cue is graded by ear: who (prefix and ending), when (past, present, سَـ / سَوْفَ), not (لَا, مَا), "the" (the joined article), and the main points of an exchange, a story and a report.
6. The lesson checks, the checkpoint and the unit test show a score, emit `InteractionEvent`s against resolving object ids, spread across objects as §5.5 says, and lock nothing.
7. The 3 new grammar objects resolve as objectives and read correctly in the Grammar reference; `gr:present-tense` lists all four prefixes.
8. Every Arabic prompt in the unit can be heard, the dictations included, and QA's all-units audio check passes with no new allow-list entries. No `audioText` is over 30 words.
9. `npm run content:check`, `npm run qa` and `node tools/a11y-audit.js` are clean, with a QA emphasis walk of all 8 lessons.
10. Every new string is verified by the user, and every included verse is checked.

## 9. Build order (after approval)

Two PRs, so the Arabic to verify comes in two halves, each built in QA-gated commits. **PR A is cut from `main` after M28-B13's PR B has merged** (front matter).

**PR A: corrections, `transcript`, who / when / not, and the checkpoint**
1. The `transcript` option (§6), with its validator and QA checks, on the existing lesson first.
2. The corrections and loose wording (§3), including `gr:present-tense` and `lex:sch-24`; `gr:future` and `gr:verb-negation`; and the words those lessons need.
3. Deepened lesson 1, with verses #1 and #2 (and #9 if chosen); lesson 2 (the future), with #3 and #4's 78:4–5 (and #8 if chosen); lesson 3 (not), with #2 and #5.
4. The checkpoint (with #10 if chosen), and the QA check for lessons 1–4.

**PR B: running together, conversation, story and report, and the unit test**
1. The `dictation` flag (§6), with its QA and validator checks; `gr:listening-main-points`; the interview, report and story words.
2. Lesson 5 (running together), with 78:1 and the reused verses; lesson 6 (conversation), with #6.
3. Lesson 7 (story and report), with #4 whole and #7.
4. The unit test, the QA check for all 8 lessons, and the ROADMAP status.

**Built in PR A** (2026-12-21). Every PR A step above is done, with these choices made at build:
- **`transcript`** works on a `choice` exercise (and each of its variants), a `practice-choice` step and a quiz question. Once the learner answers, right or wrong, `renderMCQ` adds a "What you heard" box under the feedback: the `audioText` (`lang="ar" dir="rtl"`) and its optional `translit`. The Listen control stays. A question without it renders as before. The validator rejects a `transcript` that isn't `true`, one with no `audioText`, an `arabicPrompt` that is the whole `audioText` and an empty `translit`. Under `--lint`, any `audioText` over 30 Arabic words is flagged (none is, course-wide).
- **Every listening question in lessons 1–4 carries `transcript`** and a transliteration: 11 choice steps (10 with a variant per track, one shared by all) and 17 quiz questions. Only the gap `choice` steps show part of the sentence beforehand (the words around the gap); the validator and QA check that none shows all of it.
- **3 words:** سَوْفَ (`lex:prt-45`), قَادِم (`lex:adj-34`) and بَدَأَ (`lex:ver-68`). The other 17 of §5.2 come with the lessons that use them, in PR B. لِذَلِكَ reuses the existing `lex:lnk-02` there rather than being added again.
- **Two grammar objects,** `gr:future` and `gr:verb-negation`, placed after `gr:pause-form`. `gr:verb-negation` notes that مَا can mean "what" (مَا اسْمُكَ؟, 109:2's مَا تَعْبُدُونَ).
- **Search:** the M24.1 crosswalk entry for "future", "future tense", "will" and "shall" (`st:future`) said the future isn't taught yet. It now points to `gr:future` and lesson 2, with a note that Arabic puts sa- or sawfa before a present verb. `gr:future` is named "The future tense" so that lesson 2, not the checkpoint, comes first in those results. QA's known-gap check now uses comparatives, the one gap left.
- **22 sentences and the 5 checked verses** as text records, so each is in a lesson objective or a grammar example. 109:2 and 2:286 are read in lesson 3 and 39:18 in lesson 1; 102:3–4 and 78:4–5 in lesson 2. The verse texts are parsed from §5.3's table by the generator, never retyped.
- **Lesson 1's "One more"** uses the existing text هُوَ عَالِمٌ كَبِيرٌ فِي اللُّغَةِ الْعَرَبِيَّةِ, graded against `gr:active-participle`. Its options are scholar / knowledge / teacher, so the sentence, not a vowel, decides.
- **لَمْ and لَنْ** are heard once, in lesson 3's read-along (one item with no text record), and named in `gr:verb-negation`'s rule. Nothing grades them.
- **No object is on more than 4 graded answers in one lesson,** for any track; the generator asserts it.
- **Verse glosses** are the original literal working glosses of §5.3.

**Built in PR B** (2026-12-21). Every PR B step above is done, with these choices made at build:
- **`dictation`** is a flag on a word-order `build`: the learner hears the sentence first (its `audio`), then puts its words in order. The one app change is the Listen control's accessible name, "Hear the sentence" for a word-order build. The validator rejects a `dictation` that isn't `true`, one whose `unit` isn't `"word"`, one whose `audio` isn't its target words joined by spaces, one that also has `listenAfter`, and one whose words are verse text; a negative test confirmed all five. QA's all-units audio rule accepts a word-order build with `audio` only when it is a dictation, and now fails a dictation with no `audio`. There are three dictations, in lessons 5, 7 and 8, one per track in each.
- **16 words,** all B1: هَلْ (`lex:prt-46`), مَاذَا (`lex:prt-47`), سَأَلَ (`lex:ver-69`), حِوَار (`lex:sch-31`), صَيْف and شِتَاء (`lex:wea-09`, `lex:wea-10`, next to فَصْل) for both tracks; أَعْلَنَ (`lex:ver-70`), خَبَر (`lex:exp-30`), نَشْرَة (`lex:exp-31`), مُقَابَلَة (`lex:wrk-12`), حَرَارَة and دَرَجَة (`lex:wea-11`, `lex:wea-12`), شَمَال and جَنُوب (`lex:dir-05`, `lex:dir-06`) for General; نَبَأ (`lex:wor-30`) and لَبِثَ (`lex:ver-71`) for Quranic. لِذَلِكَ reuses `lex:lnk-02`. خَبَر and نَبَأ share the English gloss "news": the vocabulary quiz never offers a distractor with the same English as the answer, so the two are never offered side by side. خَبَر's note separates it from the grammar term خَبَر (the predicate).
- **`gr:listening-main-points`** ("Following what you hear (فَهْمُ الْمَسْمُوعِ)"), placed after `gr:verb-negation`, with 10 example texts. 7:204 is added to `gr:pause-form`'s examples.
- **24 sentences and short texts, and 3 verse texts.** 78:1–5 (`txt:quran-naba-1-5`) and 18:19 (`txt:quran-kahf-19-labith`) are parsed from §5.3's table, and the generator checks that 78:1–5 ends with PR A's 78:4–5. **106:1–4 is M28-B15's record:** B15's PR B, built first but not merged yet, adds it as `txt:quran-quraysh-1-4`. This PR adds the same record (same id, text, transliteration and gloss), so whichever merges second keeps one copy. The only difference is its prereq: B15's `gr:pointing-back` isn't on `main` yet, so here it is `gr:attached-possessive`; B15's version should win the merge. **At merge:** this PR merged first (#104), and M28-B15's PR B (#103) then kept the one copy with B15's `gr:pointing-back`.
- **Lesson 5** (words that run together): "the, or a?" (the joined article), "whose?" (an attached pronoun; the Quranic track hears 97:1's أَنْزَلْنَاهُ), a sun-letter gap, the stop in the rule step (103:1, wa-l-ʿaṣr), and a "How many words did you hear?" question in the lesson check. 7:204, 103:1–3, 1:1–7 and 78:1–5 are read along.
- **Lesson 6** (conversation): each question says who speaks first ("A parent asks the new teacher", "A student asks the imam"), and asks what the first speaker wants to know, then what the answer is; the gap step blanks the question word. 18:19 asks "how long?" on the Quranic track; 2:30 is read along.
- **Lesson 7** (story and report): the village story in 3 parts and the weather report in 2 parts (General), the brother's morning in 2 parts and the tajwīd announcement (Quranic), each part with one question; the school announcement (who and when) and B13's memorisation-circle notice, now heard; Sūrat Quraysh (which journeys; then, as the main-point question, what they were given). فَلْيَعْبُدُوا is read only. Each part is read along separately, so no read-along item is longer than the voice can say.
- **Lesson 8** (unit test): 12 audio-only questions over 11 objects (no more than 2 on any one), with the 2 transfer forms سَنَنْتَظِرُ and لَا يَسْتَمِعُ; "spot it" (78:1–5, the school announcement, 109:2–3 heard together); a match; a dictation; and a two-part report per track (a news item about a new train; a mosque notice about the summer circle and a Fajr tajwīd lesson).
- **Every listening question carries `transcript`** and a transliteration: 66 per track across the unit. No prompt or option shows its whole sentence, and no audio is over 25 words; the generator asserts both.
- **No object is on more than 4 graded answers in one lesson,** dictations included, for any track; the generator asserts it, and the unit test's spread.
- **QA:** the `b1-u5` walk now checks all 8 lessons in order under each track, the checkpoint's 8 questions, the unit test's 12, at least 60 listening questions with `transcript`, and 3 dictations whose audio is their words. A new check opens lesson 5's dictation: one Listen control, labelled "Hear the sentence", above the tiles; the prompt and hint don't show the sentence; built in order it is accepted, and no second Listen control appears.

## 10. Decisions to confirm

**Decided 2026-12-21:** the user said "Use recommendations". All ten recommendations below are approved. Verses: the core 7, no extras. The user checked all 7 on 2026-12-21.

1. **Two PRs as in §9, or one?** *Recommendation: two.* About 35 sentences and short texts, 20 words and up to 10 verses are a lot to verify at once.
2. **Grow the unit to 8 lessons** (§5.4)? *Recommendation: yes.* A smaller version (6 lessons) drops lesson 5 (running together, the closest to `b1-u4`'s reading-aloud lesson) and merges lessons 6 and 7 into one lesson on longer speech.
3. **Teach the future (سَـ / سَوْفَ) and "not" with a verb (لَا, مَا) here?** The course teaches neither yet (§1), and both change what a heard sentence means more than any other cue. *Recommendation: yes,* as listening cues, with the gap `choice` as their production step; لَمْ and لَنْ are heard and glossed only, never graded, since their verb forms are B2. The alternative is to leave both to a later grammar milestone and keep lessons 2–3 on the prefixes and endings alone. That makes the story and report lessons harder to write, since reports are full of سَـ and لَا.
4. **Three grammar objects** (§5.1), reusing the existing ones for everything else? *Recommendation: yes*, so that exam results and review target the exact cue.
5. **The `transcript` option** (§6), the only engine change? *Recommendation: yes.* Without it, a learner who answers wrong never finds out what was said. The fallback is to quote the sentence inside each explanation; that reads poorly, and an explanation that is mostly Arabic falls under the QA lang/dir rule.
6. **Sentence dictation** (`dictation: true` on a word-order build that is heard first, §6)? *Recommendation: yes.* It is the one step where the learner rebuilds what they heard word by word, which trains hearing where one word ends and the next begins. The app already supports it; only QA, the validator and one accessible label change. Without it, lessons 5 and 7 use gap `choice` items only.
7. **Vocabulary:** the 20 words in §5.2? *Recommendation: yes.* Any you'd rather not add can go; the sentence that uses it changes to a known word.
8. **Verses:** which of §5.3's 10 to include. *Recommendation: the core 7, plus any extras you want.* You check each one, against a muṣḥaf or from the links. Any verse not checked is simply left out, and the lesson uses its General payload there.
9. **Two fixes outside the unit's own files:** `gr:present-tense`'s name and rule list all four prefixes, and `lex:sch-24`'s example drops the slogan (§3)? *Recommendation: yes.* Both are additive (ids, examples and glosses unchanged), and this unit is where the gap shows.
10. **Exams as in §5.5** (three levels, no pass mark, nothing locks), **provisional French** for every new and rewritten string, and **no new nudges**? *Recommendation: yes to all three*, as in M28-B9, B11, B12 and B13.

## 11. Risks

- **One device voice.** Two speakers sound the same. Each exchange is short, one per audio, and the question says who speaks first. No question depends on telling the voices apart.
- **Short vowels by ear.** ذَهَبْتُ and ذَهَبَتْ differ in where one vowel falls, and some device voices blur it or drop final vowels. Each graded pair is played on the build machine's voices (Chrome on Android and desktop) with the 🐢 Slower control. A pair a voice doesn't keep apart is used to explain, never to test, and no answer depends on a final case vowel.
- **Long audio.** Some desktop voices (Chrome with the Google voices) stop speaking after about 15 seconds. Hence the 25-word limit and the stories in parts (§6).
- **Verses read, not recited.** The device voice reads a verse without tajwīd. Lesson 1's explanation says so and points to a reciter; M28-B10 already voices every verse in the app.
- **The review scheduler.** Several correct answers in one sitting each lengthen an object's review interval. M28-B13's PR A caps the interval, which predates this unit and isn't fixed here; this unit still spreads its answers across objects (§5.5, §7).
- **The B1/B2 line.** Speech is full of لَمْ, لَنْ, the passive and weak verbs. لَمْ and لَنْ are heard only; the passive (7:204) and weak verbs (تَنْسَى, قَائِل, صَلَّى) get notes.
- **Dependence on M28-B13.** The unit reuses B13's `gr:pause-form`, its mosque words and its notices. If B13 changes, the affected sentences are rewritten before PR A.
- **Meaning and reverence.** 39:18, 109:2 and 72:1 are about listening and worship, and are glossed plainly. إِيلَاف (106:1–2) has no neat English equivalent, so its gloss is literal and the note says so. Glosses are original.
- **Verification load.** This is the main reason for the two-PR split. Nothing Qurʾānic ships unchecked.
- **The QA lang/dir rule.** A title or feedback string that is 50% or more Arabic needs explicit `lang="ar" dir="rtl"` handling. Each string's Arabic ratio is checked before QA runs.
- **The unit reopens** for learners who finished it (§7). This is expected, as with `b1-u1` to `b1-u4`.
- **Scope creep.** Two voices, recorded audio, scoring speech, the jussive after لَمْ, long broadcasts (`b2-u5`) and dialect are the obvious next asks. They are named in §2.
