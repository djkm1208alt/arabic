# M28-B15 — B1 Unit 6 expansion: Writing Connected Texts, with linking words, model texts and exams

**Status:** ✅ merged via PR #100 (PR A, 2026-12-21) and PR #103 (PR B, 2026-12-21). Approved 2026-12-21 (all §10 recommendations; core verses only). The user said "Use recommendations": every §10 recommendation is approved, and the core 6 verse passages are proposed with no extras. The core 6 passages (57:3, 87:2–3, 80:21, 108:1–3, 94:5 and 106:1–3) were checked by the user on 2026-12-21; the extras are not used. PR A (the `order` option, the corrections, lessons 1–4) merged via #100 on 2026-12-21, after M28-B13 PR B (#101) was merged into it. PR B (lessons 5–8, §9) was built on branch `claude/m28b15-b1-u6-expansion-b`, from `main` after #100, and merged via #103 on 2026-12-21, after M28-B14's PR A (#102) and PR B (#104) were merged into it. M28-B15 is done: `b1-u6` has all 8 lessons. Still open: #103 noted that PR B's new Arabic and French were not yet checked by the user, and the French is a first draft until M29. Choices made at build:
- **Sūrat Quraysh** is added whole as `txt:quran-quraysh-1-4`, the text the user checked. M28-B14's PR B (#104) added the same record and merged first, so #103 keeps one copy, with this PR's prereq `gr:pointing-back`; 106:4 alone stays `txt:quran-quraysh-4-possessive`.
- **صَلَاة** was already added by M28-B13 (`lex:wor-23`), so no new entry. The five new words are `lex:lnk-04` to `lex:lnk-08` (عِنْدَمَا, جِدًّا, مَعًا, عَزِيز, جَزَاكَ اللَّهُ خَيْرًا), continuing PR A's `lnk-` ids.
- **112:1–4 and 2:2** were checked for M28-B13 and are in the app (`txt:quran-ikhlas-1-4`, `txt:quran-baqarah-2-opening`), so they join lesson 5's reading, as §5.3 allows.
- **The general model message** says فِي حَدِيقَتِهِ ("in his garden") instead of فِي الْحَدِيقَةِ, so its ـهِ points back to جَدِّي and the message's lines have one right order.
- **The unit test's ordering texts** (5 sentences each, no order words) are settled by pronouns: General and Both, a brother who studies Arabic (فِيهَا, هِيَ, لِذَلِكَ, مَعَهُ إِلَيْهَا); Quranic, a village mosque and its imam (إِمَامُهُ, هُوَ, يَقْرَؤُونَهُ مَعَهُ).
- **Gap questions in the unit test** speak the sentence with a pause at the gap, never the answer.
- **The pronoun after الَّذِي** is graded only after a preposition (فِيهِ). An object pronoun (قَرَأْتُهُ) may be left out in the Qur'an and in older writing, so leaving it out is never marked wrong; wrong options use the wrong gender instead.

**Parent:** [ROADMAP.md](ROADMAP.md) M28 · revisits `b1-u6`, which shipped in M28-B5 ([m28b5_b1_skills_dual_track_content_scope.md](m28b5_b1_skills_dual_track_content_scope.md)). It follows the pattern of [m28b9](m28b9_b1_u1_derived_forms_expansion_scope.md) (`b1-u1`), [m28b11](m28b11_b1_u2_relative_clauses_expansion_scope.md) (`b1-u2`), [m28b12](m28b12_b1_u3_verbal_nouns_participles_expansion_scope.md) (`b1-u3`) and [m28b13](m28b13_b1_u4_unvowelled_reading_expansion_scope.md) (`b1-u4`), and reuses their machinery: per-track `variants`, track-tagged reading items, `choice`/`match`/`cloze`/`build` with M28.3's `acceptedOrders`, the `quiz` step, and M28-B9/B10's audio options.

---

## 1. What this is

`b1-u6` (Writing Connected Texts) is one of the two thinnest units at B1; `b1-u5` is the other, and M28-B14 is scoping it.

- **1 lesson, and 2 graded answers in the whole unit.** The lesson has an explanation, two `build` steps and the end screen. There is no lesson check.
- **It joins nothing.** Both builds make a single sentence: a doer, a verb and an object in either order, then a nominal sentence. That is A2's skill (`a2-writing-sentences` asks "Verb or subject first?"; `a2-dual-verbal-sentence` grades both orders). The unit promises "description, narrative, and informal messages with conjunctions and relative clauses", and the lesson teaches none of them.
- **The linking words have never been practised.**
  - وَ, أَوْ, لَكِنْ and لِأَنَّ are objectives only of `a1-connectors`, a generated A1 vocabulary lesson.
  - ثُمَّ, أَوَّلًا and أَخِيرًا are in the lexicon and in the A2 reading paragraphs, but no lesson has them as an objective, so review never brings them back.
  - فَـ, the commonest link in written Arabic after وَ, is not in the course at all, and neither is لِذَلِكَ ("so, therefore").
- **No grammar object of its own.** Both builds are graded against `gr:verbal-sentence` (A2), one of them wrongly (§3).
- **No consolidation and no test.**
- **Four problems** in the current lesson (§3).

Already done: the dual-track layer (M28-B5) and the audio pass (M28-B10, #86).

Nothing lists `b1-u6` as a prerequisite. Its own prerequisite is `b1-u2`.

This batch makes the unit **bigger**: 1 lesson deepened and 7 new, about 8 new words, about 25 new sentences and 4 model texts, and up to 9 new verse passages. It adds **exams at three levels** (lesson check, checkpoint, unit test), **fixes four problems** (§3), and adds **one small engine option** (§6), so a text put in order can be heard once it is checked.

### What the learner already has, and what this unit adds

- **A1–A2:** single sentences from word tiles (`a1-writing-sentences`, `a2-writing-sentences`, `a2-dual-verbal-sentence`, both word orders). Not repeated here, except as a one-step warm-up (§10.5).
- **`a2-u5`:** reads connected paragraphs with أَوَّلًا, ثُمَّ, أَخِيرًا and بَيْنَمَا, for recognition only.
- **`b1-u1`:** derived verbs and their present tense, which a routine or a story needs (أَسْتَيْقِظُ, اشْتَرَيْتُ, سَافَرْتُ).
- **`b1-u2`, the prerequisite:**
  - ـنَا, ـكُمْ and ـهُمْ;
  - الَّذِي, الَّتِي and الَّذِينَ, with the pronoun that points back (`gr:relative-resumptive`);
  - لِأَنَّ and لٰكِنَّ as sisters of إنّ, with a fatḥa on the next noun, and لٰكِنَّ / لَكِنْ told apart;
  - a reading lesson of connected paragraphs.

  All of that is recognition or one-sentence production. This unit uses those words as joining tools in the learner's own text, and doesn't teach their grammar again.
- **`b1-u3`:** maṣdars and participles, which descriptions use (مُعَلِّمٌ, مَشْغُولٌ, مَفْتُوحٌ).
- **`b1-u4`:** unvowelled reading. Not needed here: every tile and text in this unit is fully vowelled.
- **Later, `b2-u1`:** عَطْف النَّسَق (`gr:atf-nasaq`), the case a وَ-joined noun takes. Not here (§2).

### The hook: both tracks read these links every day

- **General:** every message, post and paragraph is held together by a handful of small words, and Arabic uses them differently from English:
  - وَ comes before every item in a list, and often where English starts a new sentence;
  - وَ and فَـ are written on the next word, never alone;
  - فَـ ("and so", "and then, straight after") has no single English match.
- **Quranic:** the Qur'an's own sentences are joined by وَ, فَـ and ثُمَّ, and the choice carries meaning:
  - in ثُمَّ أَمَاتَهُ فَأَقْبَرَهُ (80:21), ثُمَّ puts a lifetime before death, and فَـ puts the burial straight after it;
  - in Sūrat Quraysh, one pronoun, ـهُمْ, points back to قُرَيْش across four verses.

  Reading the links is the first step. The learner then writes their own message about the Friday lesson with the same links.

## 2. Scope boundary

**In:** `b1-u6` only:
- the corrections in §3;
- the 1 lesson, deepened in place;
- 7 new lessons (what came next, why and but, a checkpoint, pointing back, a description, a message that tells what happened, and a unit test);
- the sentences, model texts, verses and words those lessons need;
- four grammar objects (§5.1);
- one opt-in option on the existing `order` exercise, with its validator and QA checks (§6);
- the new objects added to `content/search-terms.json` (additive).

**Out:**
- **Free writing graded by the app.** Nothing in this unit types or grades free text. The roadmap's rule 5 says the app never makes up a score for what it can't measure. Writing is checked through tiles, gaps, choices and putting sentences in order. A typed-answer step, using M20.5's `normalizeArabicInput()`, would be its own engine milestone.
- **The case side of joining** (`gr:atf-nasaq`, B2): which case a وَ-joined noun takes. No item here asks for a case ending.
- **Other clause types:** أَنْ / كَيْ / لِـ + the subjunctive ("in order to"), حَتَّى, the conditionals إِذَا and إِنْ (all B2), أَمَّا … فَـ, and بَلْ.
- **The future** (سَـ, سَوْفَ), which the course doesn't teach yet. Messages talk about the past and the present.
- **Formal letters**, their set phrases (أَمَّا بَعْدُ, تَحِيَّةٌ طَيِّبَةٌ) and register. Only informal messages are covered.
- **Handwriting and spelling.** Tracing and dictation already have their own lessons at A0–A2.
- **Weak roots** as drilled items, as in `b1-u3` and `b1-u4`. Verses that contain them are read with a note.
- **Re-spelling هَذَا, ذَلِكَ and لَكِنْ with a small alif** across the course (M28-B13 §2's follow-up), and rewording `gr:verbal-sentence`'s agreement rule (§3, loose wording).
- Anything past B1, and any runtime change beyond §6.

## 3. Corrections (fix first, whatever else is decided)

A check of the current lesson found four problems:

1. **The lesson joins nothing, and repeats A2.** Its title is "Writing a Connected Sentence", but neither build has a second clause or a joining word. Both are single sentences in the word orders `a2-writing-sentences` and `a2-dual-verbal-sentence` already grade. The fix: lesson 1 teaches joining with وَ and أَوْ. Today's first build stays as a one-step warm-up, corrected (§10.5).
   *Where it appears:* `b1-dual-writing` steps 0–3, its title, its blurb in `curriculum.json` and its end message.
2. **Two objectives the lesson never shows.** The lesson's objectives include `lex:sch-23` (كِتَابَة) and `lex:wor-5` (ذِكْر), but neither word appears in any step. Finishing the lesson still marks them as met and, since M14.3, adds them to Flashcards. Both are objectives of `b1-dual-verbal-nouns`, where they are taught, so they simply leave this lesson's objectives.
   *Where it appears:* `objectives` in the lesson file and in `curriculum.json`.
3. **A nominal sentence is graded as a verbal sentence.** Step 2 builds الدِّرَاسَةُ عَمَلٌ كَبِيرٌ, which has no verb (its own hint says so), but its `objectId` and `objectIds` are `gr:verbal-sentence`. Every answer to it is logged against the wrong grammar object. The step is replaced (§10.5), and any nominal build in the unit points at `gr:nominal-sentence`.
   *Where it appears:* step 2.
4. **The Quranic track is told about a describing word that isn't there.** The hint "The describing word stays right after the noun it describes" sits on the base exercise, so every track sees it. But the Quranic sentence, الْمُؤْمِنُ يَقْرَأُ الْقُرْآنَ, has no describing word. The fix gives it one: الْمُؤْمِنُ يَقْرَأُ الْقُرْآنَ الْكَرِيمَ ("the noble Qur'an"; كَرِيم is `lex:adj-16`, A1), so the hint holds on every track.
   *Where it appears:* step 1, `variants.quranic` and the base `hint`.

**Also loose wording, fixed in the same pass:**
- **الدِّرَاسَةُ عَمَلٌ كَبِيرٌ, "Studying is great work",** reads as a slogan, like the ones M28-B12 (الْعِلْمُ عَمَلٌ) and M28-B13 (القراءة علم والكتابة عمل) replaced. The gloss is loose too: كَبِير is "big", so the sentence says "Studying is a big job". It goes with step 2.
- **"Both [orders] are correct, so both are accepted"** holds here only because each doer is one person. With several, the words change: يَقْرَأُ الطُّلَّابُ, but الطُّلَّابُ يَقْرَؤُونَ, because a verb before its doer stays singular. The warm-up says so in one line, and lesson 5 drills what follows from it: once the doer is named, the next verbs carry the plural ending (دَخَلَ الطُّلَّابُ ثُمَّ جَلَسُوا). The A2 object `gr:verbal-sentence` says "the verb still agrees with a subject that comes after it", which is loose too; rewording it is a follow-up, outside this unit (§2).
- **"The believer reads the Quran"** becomes "Qur'an", the course's spelling (124 uses against 6).
- **The nudge's prompt,** "You can order an Arabic sentence now", is reworded for the new lesson 1. Its rule (`quranic-to-general`) and payload (`txt:everyday-write-msg`) stay.

**Nothing to fix in audio, transliteration or options.** Both builds play their sentence only once checked (`listenAfter`), the explanation has no preview words, and the lesson shows no transliteration. Each build accepts every order its prompt allows. A rarer order (verb, object, doer) is grammatical but marked, and the prompt asks for the doer or the verb first, so no right answer is rejected.

The M28-B5 scope doc keeps its historical wording; it is a record, not content.

## 4. Source & provenance (standing rule 1)

There is no pack for B1:
- Every string is authored from the app's leveled lexicon and **verified by the user** before merge.
- Every Qurʾānic quotation is **checked by the user**, and none is built until checked.
- English glosses of verses are **original literal working glosses**, never a published translation.
- Verses are shown **whole as cited**, in reading items and choice prompts only. They are never cut into `build` tiles or `cloze` gaps, and never used as `order` items (§10.8). Track-specific `build`, `cloze` and `order` items use devotional sentences that are not verse text (يَدْخُلُ الْمُسْلِمُ الْمَسْجِدَ).
- French stays provisional until M29.
- The `reference/` PDFs are not a source for this unit.

**The learner script** is the one used in M28-B9 to B13, from quran.com's simple (imlaei) text:
- a sukūn on every unvowelled letter (خَلَقَكُم مِّن → خَلَقَكُمْ مِنْ);
- عَلَى for عَلَىٰ, and the same for every final ىٰ (فَسَوَّىٰ → فَسَوَّى, 87:2);
- verse-stop marks dropped (57:3's ۖ);
- no assimilation shadda across words (مِن نُّطْفَةٍ → مِنْ نُطْفَةٍ, 40:67; كَعَصْفٍ مَّأْكُولٍ → كَعَصْفٍ مَأْكُولٍ, 105:5);
- the dagger alif kept in الرَّحْمٰن and لٰكِنَّ, as now.

The proposed verse texts in §5.3 were produced from the fetched imlaei text by applying these rules mechanically, not typed by hand. The same transform reproduces the already-checked 1:5, 15:9, 71:10, 103:1–3 and 106:4 exactly as they are in `texts.json`.

**One spelling question** is left to §10.9: هَذَا and ذَلِكَ, which this unit uses in لِذَلِكَ, بَعْدَ ذَلِكَ and 106:3. The course writes them without the small alif (`lex:pro-07` ذَلِكَ), and only `b1-u4` writes هٰذَا and ذٰلِكَ (M28-B13 §10.9). quran.com writes هَٰذَا in 106:3.

## 5. Content deliverables

### 5.1 Grammar objects

New, each B1 and dual-labelled (`Term (العربية) → English functional meaning`, the M28-B4 convention):

- **`gr:joining-sequence`** (حُرُوفُ الرَّبْطِ: وَ، أَوْ، فَـ، ثُمَّ → joining, and what came next):
  - وَ adds, and says nothing about order. It is written on the next word (وَيَكْتُبُ), comes before every item in a list (خُبْزًا وَحَلِيبًا وَشَايًا), and a shared doer is said once.
  - أَوْ is "or".
  - فَـ is "and then, straight after", or "and so". It is written on the next word too.
  - ثُمَّ is "then, after a while".
  - The order words are أَوَّلًا, ثُمَّ, بَعْدَ ذَلِكَ and أَخِيرًا, and Arabic's own comma (،) and question mark (؟).
- **`gr:cause-contrast`** (السَّبَبُ وَالنَّتِيجَةُ وَالِاسْتِدْرَاكُ → because, so, but):
  - لِأَنَّ gives the cause. It is a sister of إنّ, so a noun after it takes a fatḥa (لِأَنَّ الطَّقْسَ), or it takes a pronoun (لِأَنَّهُ, and both لِأَنِّي and لِأَنَّنِي).
  - لِذَلِكَ gives the result, and comes after the cause.
  - فَـ can give the result too.
  - Light لَكِنْ goes before a verb, or any sentence. Heavy لٰكِنَّ goes before a noun, which takes a fatḥa, or a pronoun (لٰكِنَّهُ).
- **`gr:pointing-back`** (الْإِحَالَة → pointing back to what was said):
  - A pronoun points back to a noun already named, so the noun isn't repeated: هُوَ, هِيَ, هُمْ; ـهُ, ـهَا, ـهُمْ; and a verb's own ending (جَلَسُوا).
  - It agrees with that noun: ـهَا and هِيَ for a feminine noun, and for a plural of things too (الْكُتُبُ … اشْتَرَيْتُهَا).
  - ذَلِكَ points back to a whole idea (لِذَلِكَ, بَعْدَ ذَلِكَ).
  - الَّذِي, with the pronoun that points back, joins two sentences about one noun (`b1-u2`).
  - A verb before a plural doer is singular, and the verbs after it are plural (دَخَلَ الطُّلَّابُ ثُمَّ جَلَسُوا).
- **`gr:connected-text`** (النَّصُّ الْمُتَرَابِطُ → a paragraph, a description, a message):
  - A paragraph names its topic first, and the linking words carry the reader from there.
  - A description joins its facts with وَ, أَيْضًا and لٰكِنَّ.
  - A story moves with ثُمَّ, فَـ, بَعْدَ ذَلِكَ and عِنْدَمَا.
  - An informal message has an opening (صَدِيقِي الْعَزِيزُ, أَخِي الْعَزِيزُ), a greeting (السَّلَامُ عَلَيْكُمْ, كَيْفَ حَالُكَ؟), the body, and a closing (إِلَى اللِّقَاءِ, مَعَ السَّلَامَةِ, وَالسَّلَامُ عَلَيْكُمْ).

Each has `prereqs`, `examples` (text ids) and its own `commonErrors`, so exam answers and M19 review track which of these a learner keeps missing. The `prereqs`, all at or below B1:
- `gr:joining-sequence`: `gr:nominal-sentence` and `gr:verbal-sentence`;
- `gr:cause-contrast`: `gr:inna-sisters` and `gr:joining-sequence`;
- `gr:pointing-back`: `gr:attached-possessive` and `gr:relative-resumptive`;
- `gr:connected-text`: the other three.

The common errors include:
- وَ or فَـ written alone (وَ ذَهَبَ);
- an English-style list with commas;
- ثُمَّ where the second thing came straight after;
- لِأَنَّ and لِذَلِكَ swapped;
- لٰكِنَّ before a verb;
- ـهُمْ for a plural of things;
- the pointing-back pronoun dropped after الَّذِي.

### 5.2 Vocabulary

About **8 new lexemes**, all B1. Writing reuses words the learner has; what it lacks is the links and a few words for messages and descriptions.

| Word | Gloss | Why | Track |
|---|---|---|---|
| فَـ | and so; and then (straight after) | the commonest link after وَ (lessons 2–3) | both |
| لِذَلِكَ | so, therefore | the result (lesson 3) | both |
| بَعْدَ ذَلِكَ | after that | an order word (lesson 2) | both |
| عِنْدَمَا | when (with a past verb) | a story (lesson 7) | both |
| جِدًّا | very | descriptions; not in the course yet | both |
| مَعًا | together | descriptions and messages | both |
| عَزِيز | dear (opening a message) | messages (صَدِيقِي الْعَزِيزُ) | both |
| جَزَاكَ اللَّهُ خَيْرًا | may God reward you (a thank-you) | the Quranic message | quranic |
| صَلَاة | prayer | the Quranic texts. Only if M28-B13 PR B hasn't added it by then | quranic |

**Existing words become objectives** of this unit, with ids, glosses and levels unchanged: وَ (`lex:prt-14`), أَوْ (`lex:prt-15`), لَكِنْ (`lex:prt-16`), لِأَنَّ (`lex:prt-17`), ثُمَّ (`lex:prt-26`), لٰكِنَّ (`lex:prt-35`), أَيْضًا (`lex:exp-13`), أَخِيرًا (`lex:exp-14`), أَوَّلًا (`lex:exp-16`) and رِسَالَة (`lex:obj-10`). That gives ثُمَّ, أَوَّلًا and أَخِيرًا their first objective anywhere, so review can bring them back.

Two words are kept out on purpose. ثَانِيًا ("secondly", from ثَانِي, A2) and قَبْلَ ذَلِكَ ("before that", from قَبْلَ, A1) are the unit test's **transfer items**: the learner can work them out from parts they know (§5.5).

Glosses are checked against the lexicon for collisions, so a vocabulary quiz never offers two of them as answers to one question:
- فَـ ("and so") against وَ ("and"), لِذَلِكَ ("so, therefore") and ثُمَّ ("then / next");
- بَعْدَ ذَلِكَ ("after that") against ثُمَّ;
- عَزِيز ("dear") against الْعَزِيز, a name of God ("the Mighty"), which ends 59:24. The app's text of 59:24 stops before it and no lexeme has it, so the only care needed is that the word's note says "dear" is the message sense.

Since M14.3, finishing a lesson adds its words to Flashcards; Quranic-only words stay hidden on the General track.

### 5.3 Texts

**About 25 new sentences and 4 model texts.** Each is fully vowelled and stays within course vocabulary. Drafts, all to be checked at build:

| Lesson | Draft | English | Track |
|---|---|---|---|
| Joining | الطَّالِبُ يَقْرَأُ الدَّرْسَ وَيَكْتُبُ الْوَاجِبَ. | The student reads the lesson and writes the homework. (one doer, said once) | both |
| | ذَهَبْتُ إِلَى السُّوقِ وَاشْتَرَيْتُ خُبْزًا. | I went to the market and bought bread. | general |
| | اشْتَرَيْتُ خُبْزًا وَحَلِيبًا وَشَايًا. | I bought bread, milk and tea. (وَ before every item) | general |
| | أَقْرَأُ فِي الْمَكْتَبَةِ أَوْ فِي الْبَيْتِ. | I read in the library or at home. | both |
| | نَقْرَأُ الْقُرْآنَ وَنَذْكُرُ اللَّهَ فِي الْمَسْجِدِ. | We read the Qur'an and remember God in the mosque. | quranic |
| | الْمُؤْمِنُ يَقْرَأُ الْقُرْآنَ الْكَرِيمَ. | The believer reads the noble Qur'an. (the warm-up; correction 4) | quranic |
| What came next | دَخَلَ الْمُعَلِّمُ فَجَلَسَ الطُّلَّابُ. | The teacher came in, and the students sat down. (straight after) | both |
| | دَرَسَ أَخِي فِي الْمَدْرَسَةِ ثُمَّ فِي الْجَامِعَةِ. | My brother studied at school, then at university. (years apart) | general |
| | سَمِعَ الْأَذَانَ فَذَهَبَ إِلَى الْمَسْجِدِ. | He heard the call to prayer and went to the mosque. (straight after) | quranic |
| | أَوَّلًا، أَسْتَيْقِظُ فِي السَّاعَةِ السَّادِسَةِ. / ثُمَّ أَشْرَبُ الشَّايَ وَآكُلُ الْفُطُورَ فِي الْبَيْتِ. / بَعْدَ ذَلِكَ، أَذْهَبُ إِلَى الْعَمَلِ بِالْقِطَارِ. / أَخِيرًا، أَرْجِعُ إِلَى الْبَيْتِ فِي الْمَسَاءِ. | First, I wake up at six. Then I drink tea and eat breakfast at home. After that, I go to work by train. Finally, I come home in the evening. (an `order` set; "at home" keeps breakfast before work, so the middle two can't swap) | general |
| | أَوَّلًا، يَذْهَبُ الْمُسْلِمُ إِلَى الْمَسْجِدِ. / ثُمَّ يَدْخُلُهُ وَيَجْلِسُ. / بَعْدَ ذَلِكَ، يُصَلِّي مَعَ النَّاسِ. / أَخِيرًا، يَرْجِعُ إِلَى بَيْتِهِ. | First, the Muslim goes to the mosque. Then he goes in and sits down. After that, he prays with the people. Finally, he goes back home. (an `order` set; built in place of the first draft, whose prayer and lesson could come in either order: here ـهُ in يَدْخُلُهُ needs the mosque named first) | quranic |
| Why and but | أَنَا فِي الْبَيْتِ الْيَوْمَ لِأَنِّي مَرِيضٌ. | I'm at home today because I'm ill. (the cause) | general |
| | أَنَا مَرِيضٌ، لِذَلِكَ أَنَا فِي الْبَيْتِ الْيَوْمَ. | I'm ill, so I'm at home today. (the same facts, the result) | general |
| | كَانَ الطَّقْسُ حَارًّا فَشَرِبْنَا مَاءً كَثِيرًا. | The weather was hot, so we drank a lot of water. | both |
| | كَانَ الطَّقْسُ بَارِدًا، لَكِنْ ذَهَبْنَا إِلَى الْحَدِيقَةِ. | The weather was cold, but we went to the garden. (light لَكِنْ before a verb) | general |
| | الْبَيْتُ صَغِيرٌ لٰكِنَّهُ جَمِيلٌ. | The house is small, but it is beautiful. (heavy لٰكِنَّ with a pronoun) | both |
| | صَلَّيْتُ فِي الْمَسْجِدِ لِأَنَّهُ قَرِيبٌ مِنْ بَيْتِي. | I prayed in the mosque because it is near my house. | quranic |
| | الْمَسْجِدُ بَعِيدٌ، لَكِنْ نَذْهَبُ إِلَيْهِ كُلَّ جُمُعَةٍ. | The mosque is far, but we go to it every Friday. | quranic |
| Pointing back | عِنْدِي أُخْتٌ، وَهِيَ مُعَلِّمَةٌ فِي مَدْرَسَةٍ قَرِيبَةٍ. | I have a sister, and she is a teacher at a nearby school. | both |
| | اشْتَرَيْتُ كِتَابًا جَدِيدًا وَقَرَأْتُهُ فِي الْقِطَارِ. | I bought a new book and read it on the train. | general |
| | هَذِهِ الْكُتُبُ جَدِيدَةٌ، اشْتَرَيْتُهَا أَمْسِ. | These books are new; I bought them yesterday. (ـهَا for a plural of things) | general |
| | الْقُرْآنُ كِتَابٌ مُبَارَكٌ، نَقْرَؤُهُ كُلَّ يَوْمٍ. | The Qur'an is a blessed book; we read it every day. | quranic |
| | دَخَلَ الطُّلَّابُ ثُمَّ جَلَسُوا. | The students came in, then sat down. (a singular verb first, then the plural ending) | both |
| | الْكِتَابُ الَّذِي قَرَأْتُهُ أَمْسِ جَمِيلٌ. | The book I read yesterday is beautiful. (from الْكِتَابُ جَمِيلٌ. + قَرَأْتُ الْكِتَابَ أَمْسِ.) | general |
| | الْمَسْجِدُ الَّذِي نُصَلِّي فِيهِ قَرِيبٌ. | The mosque we pray in is near. (from الْمَسْجِدُ قَرِيبٌ. + نُصَلِّي فِي الْمَسْجِدِ.) | quranic |
| | الطَّقْسُ جَمِيلٌ الْيَوْمَ، لِذَلِكَ نَذْهَبُ إِلَى الْحَدِيقَةِ. | The weather is lovely today, so we're going to the garden. (ذَلِكَ points back to a whole sentence) | general |

**The 4 model texts** (`textType: "paragraph"`), drafts:

- **A description, General** (lesson 6): صَدِيقِي طَالِبٌ فِي الْجَامِعَةِ. هُوَ طَوِيلٌ وَسَعِيدٌ دَائِمًا، وَيَدْرُسُ الْعَرَبِيَّةَ. يَسْكُنُ فِي بَيْتٍ قَرِيبٍ مِنْ بَيْتِي، لِذَلِكَ نَذْهَبُ إِلَى الْجَامِعَةِ مَعًا.
  *My friend is a student at the university. He is tall and always happy, and he studies Arabic. He lives in a house near mine, so we go to the university together.*
- **A description, Quranic** (lesson 6): مَسْجِدُنَا قَرِيبٌ مِنْ بَيْتِنَا. هُوَ صَغِيرٌ لٰكِنَّهُ جَمِيلٌ جِدًّا، وَفِيهِ مَكْتَبَةٌ وَمِحْرَابٌ جَدِيدٌ. إِمَامُ الْمَسْجِدِ مُعَلِّمٌ فِي مَدْرَسَةٍ أَيْضًا.
  *Our mosque is near our house. It is small but very beautiful, and it has a library and a new prayer niche. The mosque's imam is also a teacher at a school.*
- **A message, General** (lesson 7): صَدِيقِي الْعَزِيزُ، السَّلَامُ عَلَيْكُمْ. كَيْفَ حَالُكَ؟ سَافَرْتُ إِلَى الْقَرْيَةِ يَوْمَ الْجُمُعَةِ مَعَ عَائِلَتِي. عِنْدَمَا وَصَلْنَا، ذَهَبْنَا إِلَى بَيْتِ جَدِّي، ثُمَّ أَكَلْنَا الْغَدَاءَ فِي الْحَدِيقَةِ. كَانَ الطَّقْسُ حَارًّا، لِذَلِكَ شَرِبْنَا مَاءً كَثِيرًا. إِلَى اللِّقَاءِ.
  *My dear friend, peace be upon you. How are you? I travelled to the village on Friday with my family. When we arrived, we went to my grandfather's house, then we ate lunch in the garden. The weather was hot, so we drank a lot of water. See you soon.*
- **A message, Quranic** (lesson 7): أَخِي الْعَزِيزُ، السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ. ذَهَبْتُ إِلَى الْمَسْجِدِ يَوْمَ الْجُمُعَةِ، فَصَلَّيْتُ مَعَ النَّاسِ، ثُمَّ جَلَسْتُ فِي دَرْسِ الْقُرْآنِ. كَانَ الدَّرْسُ جَمِيلًا، لِذَلِكَ أَذْهَبُ إِلَيْهِ كُلَّ جُمُعَةٍ. جَزَاكَ اللَّهُ خَيْرًا عَلَى الْكِتَابِ الَّذِي أَرْسَلْتَهُ. وَالسَّلَامُ عَلَيْكُمْ.
  *My dear brother, peace and God's mercy be upon you. I went to the mosque on Friday, prayed with the people, then sat in the Qur'an lesson. The lesson was beautiful, so I go to it every Friday. May God reward you for the book you sent. And peace be upon you.*

The rest (the remaining `cloze` and `build` sentences, the second `order` sets, and the quiz sentences) are drafted at build, in the same style.

**Every graded item has exactly one right answer.** Joining is where two answers hide:
- وَ, فَـ and ثُمَّ are often all grammatical in one gap, so a `cloze` never offers two of them unless the sentence settles it. Their difference is graded by meaning instead ("Which word says it happened straight after?").
- A `cloze`'s wrong options come from a different family (a cause against a contrast), never from a near-synonym.
- An `order` set is used only where the text allows one order: order words, a greeting first and a closing last, or a pronoun that needs its noun first. A description, whose middle sentences could come in any order, is never an `order` item.
- The English-style list (خُبْزًا، حَلِيبًا وَشَايًا) is now common in journalism. It is named in the explanation as something careful writers avoid, and never graded as wrong.

**Qurʾānic verses: 9 candidate passages. The core 6 were checked by the user on 2026-12-21; the 3 extras are not used.** The text below is quran.com's, fetched on 2026-12-20 (`api.quran.com/api/v4/quran/verses/imlaei?verse_key=…`) and put in learner script (§4). Each link opens the verse for checking. Each was chosen because its links *are* the point being taught. The **core 6** (11 verses) give every lesson its Quranic payload; the 3 **extras** (7 verses) make the unit richer if you want them.

| # | Ref | Text (learner script) | Draft gloss | Teaches | Lesson | |
|---|---|---|---|---|---|---|
| 1 | [57:3](https://quran.com/57/3) | هُوَ الْأَوَّلُ وَالْآخِرُ وَالظَّاهِرُ وَالْبَاطِنُ وَهُوَ بِكُلِّ شَيْءٍ عَلِيمٌ | He is the First and the Last, the Outward and the Inward, and He knows every thing. | وَ before every item; وَهُوَ points back. quran.com's ۖ is dropped | Joining; Description | core, checked by the user 2026-12-21 |
| 2 | [87:2–3](https://quran.com/87/2-3) | الَّذِي خَلَقَ فَسَوَّى ۝ وَالَّذِي قَدَّرَ فَهَدَى | who created, and then gave form, ۝ and who set the measure, and then guided | فَـ twice, one step straight after another; وَ joins the two الَّذِي clauses. quran.com writes فَسَوَّىٰ and فَهَدَىٰ. سَوَّى and هَدَى are weak roots: read, not drilled | What came next | core, checked by the user 2026-12-21 |
| 3 | [80:21](https://quran.com/80/21) | ثُمَّ أَمَاتَهُ فَأَقْبَرَهُ | Then He caused him to die, and had him buried. | ثُمَّ (after a lifetime) and فَـ (straight after) in one line; ـهُ points back to الْإِنْسَان (80:17). أَمَاتَ is a weak root: a note only | What came next; Unit test | core, checked by the user 2026-12-21 |
| 4 | [108:1–3](https://quran.com/108) (the whole sūra) | إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ ۝ فَصَلِّ لِرَبِّكَ وَانْحَرْ ۝ إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ | Truly, We have given you al-Kawthar, ۝ so pray to your Lord, and sacrifice. ۝ Truly, the one who hates you is the one cut off. | فَـ of the result: the gift, so the prayer. Commands, so reading only | Why and but | core, checked by the user 2026-12-21 |
| 5 | [94:5](https://quran.com/94/5-6) (with 94:6, already checked) | فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا | So truly, with hardship there is ease. ۝ Truly, with hardship there is ease. | the same sentence twice, the first time with فَـ tying it to what came before. **94:5 checked by the user 2026-12-21** | Why and but | core, checked by the user 2026-12-21 |
| 6 | [106:1–3](https://quran.com/106) (with 106:4, already checked: the whole sūra) | لِإِيلَافِ قُرَيْشٍ ۝ إِيلَافِهِمْ رِحْلَةَ الشِّتَاءِ وَالصَّيْفِ ۝ فَلْيَعْبُدُوا رَبَّ هَذَا الْبَيْتِ ۝ الَّذِي أَطْعَمَهُمْ مِنْ جُوعٍ وَآمَنَهُمْ مِنْ خَوْفٍ | For the security of Quraysh, ۝ their security on the journey of winter and summer, ۝ so let them worship the Lord of this House, ۝ who fed them when they were hungry and kept them safe from fear. | every ـهِمْ / ـهُمْ, and the ـوا of فَلْيَعْبُدُوا, point back to قُرَيْش; فَـ ties the blessing to the duty; وَ joins the last two verbs. quran.com writes هَٰذَا (§10.9). لِـ + the jussive is a command: read, not drilled. **106:1–3, and the whole as one text, checked by the user 2026-12-21** | Pointing back; A message | core, checked by the user 2026-12-21 |
| 7 | [40:67](https://quran.com/40/67) (opening) | هُوَ الَّذِي خَلَقَكُمْ مِنْ تُرَابٍ ثُمَّ مِنْ نُطْفَةٍ ثُمَّ مِنْ عَلَقَةٍ ثُمَّ يُخْرِجُكُمْ طِفْلًا | He is the One who created you from dust, then from a drop, then from a clinging clot, then brings you out as a child | ثُمَّ four times: stages with time between them. quran.com writes خَلَقَكُم مِّن and مِن نُّطْفَةٍ | What came next | extra, not used |
| 8 | [2:28](https://quran.com/2/28) | كَيْفَ تَكْفُرُونَ بِاللَّهِ وَكُنْتُمْ أَمْوَاتًا فَأَحْيَاكُمْ ثُمَّ يُمِيتُكُمْ ثُمَّ يُحْيِيكُمْ ثُمَّ إِلَيْهِ تُرْجَعُونَ | How can you disbelieve in God, when you were dead and He gave you life; then He will make you die, then give you life, then to Him you will be returned? | فَـ and ثُمَّ in one verse: a whole life, in order. Weak verbs and a passive (تُرْجَعُونَ): read only | Unit test | extra, not used |
| 9 | [105:1–5](https://quran.com/105) (the whole sūra) | أَلَمْ تَرَ كَيْفَ فَعَلَ رَبُّكَ بِأَصْحَابِ الْفِيلِ ۝ أَلَمْ يَجْعَلْ كَيْدَهُمْ فِي تَضْلِيلٍ ۝ وَأَرْسَلَ عَلَيْهِمْ طَيْرًا أَبَابِيلَ ۝ تَرْمِيهِمْ بِحِجَارَةٍ مِنْ سِجِّيلٍ ۝ فَجَعَلَهُمْ كَعَصْفٍ مَأْكُولٍ | Have you not seen what your Lord did with the people of the elephant? ۝ Did He not make their plan go astray, ۝ and send against them birds in flocks, ۝ striking them with stones of baked clay, ۝ so He made them like straw eaten up? | a story told with وَ and فَـ; ـهُمْ points back to أَصْحَاب الْفِيل all through. أَلَمْ (B2) and weak verbs: read only | A message (the story) | extra, not used |

**Decided 2026-12-21:** the core 6 passages only (#1–#6, 11 verses). The extras (#7–#9) are not built, so every "if chosen" below falls away. All 6 were checked by the user on 2026-12-21 ("verses checked"), against the texts in this table.

**106:1–3 is also proposed by M28-B14** (`b1-u5`). The user checks it once. Whichever unit is built first adds it to `content/texts.json`, and the other reuses that entry.

**Reused, already checked by the user** (no new check needed; each joins this unit's reading items under its existing id):
- 1:5 (`txt:quran-fatiha-5-form10`): وَإِيَّاكَ joins two sentences;
- 103:1–3 (`txt:quran-asr-1-3`): a chain of verbs joined by وَ;
- 112:3 (`txt:quran-ikhlas-3-mithal`): وَلَمْ;
- 41:30 (`txt:quran-fussilat-30-inna`): ثُمَّ اسْتَقَامُوا;
- 94:6 (`txt:quran-sharh-6-inna`): beside 94:5;
- 30:6 (`txt:quran-rum-6-lakinna`): وَلٰكِنَّ;
- 15:9 (`txt:quran-hijr-9-form2`): لَهُ points back to الذِّكْرَ;
- 38:29 (`txt:quran-sad-29-dpart`): the ـهُ of أَنْزَلْنَاهُ points back to كِتَابٌ;
- 106:4 (`txt:quran-quraysh-4-possessive`): ـهُمْ twice;
- 59:24 (`txt:quran-hashr-24-participle`): names listed without وَ, against 57:3's list with it;
- 71:10 (`txt:quran-nuh-10-form10`): فَقُلْتُ, a narrator's "so I said", and إِنَّهُ points back to رَبَّكُمْ.

112:3 is a B2 text, so it can be a reading item here but not a lesson objective. **If the user has checked them for M28-B13 by build time**, al-Ikhlāṣ whole (لَهُ in 112:4 points back) and 2:2 (فِيهِ points back to الْكِتَاب) join lesson 5 too; if not, they are left out.

**Not proposed:**
- 80:17–22 as one text: 80:17 opens with a curse formula in the passive (قُتِلَ), too much to explain for one link;
- 6:1: its ثُمَّ means "and yet", not "then", which would muddy lesson 2;
- 42:15 (فَلِذَلِكَ فَادْعُ): two links in one dense phrase;
- 102:3–4: ثُمَّ with سَوْفَ, the future, which the course doesn't teach.

### 5.4 Lessons: 1 deepened, 7 new, 8 in all

The existing lesson id stays, so progress and completions carry over. Every lesson stays `emphasisTag: "both"` (§7).

| Order | Lesson | Status |
|---|---|---|
| 1 | `b1-dual-writing`: joining with وَ and أَوْ; a one-step warm-up (corrections 1–4) | deepened |
| 2 | **`b1-writing-sequence`**: what came next: فَـ and ثُمَّ; أَوَّلًا … بَعْدَ ذَلِكَ … أَخِيرًا | **new** |
| 3 | **`b1-writing-cause-contrast`**: why and but: لِأَنَّ, لِذَلِكَ, فَـ, لَكِنْ / لٰكِنَّ | **new** |
| 4 | **`b1-writing-checkpoint`**: Checkpoint | **new** |
| 5 | **`b1-writing-pointing-back`**: pointing back: هُوَ, ـهُ, a verb's ending, ذَلِكَ, and two sentences joined with الَّذِي | **new** |
| 6 | **`b1-writing-description`**: writing a description (a person, a place) | **new** |
| 7 | **`b1-writing-message`**: writing a message that tells what happened | **new** |
| 8 | **`b1-writing-unit-test`**: Unit test | **new** |

**A teaching lesson** (1, 2, 3 and 5) has these steps:
1. `explain`: dual-labelled, opening on the hook, with `previewSymbols` (the lesson's linking words) and `previewAudio`.
2. `reading-practice`: authored items, each track-tagged, so every learner sees at least 3. The Quranic track's items include the lesson's verses.
3. `exercise` `choice` with `variants`: the track's sentence or verse. Either the meaning ("In 80:21, which word says the burial came straight after?") or the right written form (وَذَهَبَ, not وَ ذَهَبَ).
4. `exercise` `match` with `variants` and `speakTiles`: a linking word ↔ its meaning, or a first half ↔ the second half that fits it. Each pair tags its own linking word's lexeme (§7).
5. `exercise` `cloze` with `variants` and `listenAfter`, for **production**: the link or pronoun that fits.
   - أَنَا مَرِيضٌ، ___ أَنَا فِي الْبَيْتِ: لِذَلِكَ / لِأَنَّ / لٰكِنَّ;
   - كَانَ الطَّقْسُ بَارِدًا، ___ ذَهَبْنَا إِلَى الْحَدِيقَةِ: لَكِنْ / لٰكِنَّ (a verb follows);
   - هَذِهِ الْكُتُبُ جَدِيدَةٌ، ___ أَمْسِ: اشْتَرَيْتُهَا / اشْتَرَيْتُهُمْ / اشْتَرَيْتُهُ.

   Each gap has exactly one right answer (§5.3).
6. `exercise` `build` with `variants` and `listenAfter`: **two sentences shown, one sentence built.** The tiles carry وَ and فَـ on their word (وَيَكْتُبُ), as Arabic writes them. `acceptedOrders` is used where a second order is also right.
   - الطَّالِبُ يَقْرَأُ الدَّرْسَ. الطَّالِبُ يَكْتُبُ الْوَاجِبَ. → الطَّالِبُ يَقْرَأُ الدَّرْسَ وَيَكْتُبُ الْوَاجِبَ, also accepted verb first;
   - الْكِتَابُ جَمِيلٌ. قَرَأْتُ الْكِتَابَ أَمْسِ. → الْكِتَابُ الَّذِي قَرَأْتُهُ أَمْسِ جَمِيلٌ.

   Never verse tiles.
7. `exercise` `order` with `variants` and `listenAfter` (lesson 2): 4 sentences into a paragraph (§6).
8. `practice-choice`: the rule behind it, track-neutral.
9. `quiz`: the **lesson check** (§5.5).
10. `complete`.

`role-pattern` isn't used. Its four roles (topic, doer, receiver, description) name the parts of one sentence, not the links between sentences.

**The new lessons:**
- **What came next** (lesson 2): وَ adds, فَـ is straight after, and ثُمَّ is after a while. Then the order words, and Arabic's comma.
  - **General:** دَخَلَ الْمُعَلِّمُ فَجَلَسَ الطُّلَّابُ; دَرَسَ أَخِي فِي الْمَدْرَسَةِ ثُمَّ فِي الْجَامِعَةِ; a morning routine to put in order.
  - **Quranic:** 87:2–3, 80:21 and 41:30 (and 40:67, if chosen); a visit to the mosque to put in order.
- **Why and but** (lesson 3): لِأَنَّ and لِذَلِكَ as the same two facts told both ways round; فَـ of the result; لَكِنْ before a verb and لٰكِنَّ before a noun or pronoun.
  - **Quranic:** 108:1–3, 94:5–6 and 30:6.
- **Checkpoint** (after lesson 3): a short `explain` (one pair of facts joined five ways: وَ, فَـ, ثُمَّ, لِأَنَّ, لِذَلِكَ), then the checkpoint exam (§5.5).
- **Pointing back** (lesson 5): a pronoun instead of the noun again; agreement, with ـهَا for a plural of things; a verb's ending (دَخَلَ الطُّلَّابُ ثُمَّ جَلَسُوا); ذَلِكَ for a whole idea; and two sentences joined with الَّذِي, keeping the pronoun that points back.
  - **Quranic:** 15:9, 38:29 and 106:4 (and 112 and 2:2, if checked in M28-B13).
- **A description** (lesson 6), steps:
  - an `explain` on the parts of a description;
  - the model text as a reading item (§5.3; on the Quranic track, with 57:3 and 59:24 beside it);
  - a main-idea `choice` with `variants`;
  - 2 `cloze` (a link; a pronoun);
  - a `build` (one sentence about the friend or the mosque);
  - a `match` (a fact ↔ the sentence that adds to it);
  - a lesson check, and `complete`.

  No `order` step here (§5.3).
- **A message** (lesson 7), steps:
  - an `explain` on a message's parts, and on a story inside it (عِنْدَمَا, ثُمَّ, فَـ, لِذَلِكَ);
  - the model message as a reading item;
  - on the Quranic track, Sūrat Quraysh whole (#6), where every link of the unit shows at once (and al-Fīl, #9, if chosen), plus 71:10;
  - an `order` with `variants`: the message's 5 lines, opening first and closing last;
  - a "find it" `choice` with `variants` (Quranic: "In Sūrat Quraysh, who does ـهِمْ point back to?"; General: "Which word gives the result?");
  - a `cloze` and a `build`;
  - a lesson check, and `complete`.
  - **Both** sees both model texts.
- **Unit test** (§5.5).

### 5.5 Exams, at three levels

| Level | Where | What |
|---|---|---|
| **Lesson check** | The end of lessons 1, 2, 3, 5, 6 and 7 | A `quiz` of 3: the rule, a production item, and from lesson 2 on **one spaced-review question on an earlier lesson**. Shows "You got 2 / 3". |
| **Checkpoint** | Lesson 4 | A `quiz` of 8 on lessons 1–3; a `match` (a linking word → its meaning, per track); an `order` (4 sentences, per track); and a `cloze` (per track). |
| **Unit test** | Lesson 8 | A `quiz` of 12 built on the real traps (below), with **2 transfer items** on words the learner hasn't been taught but can work out from parts they know: ثَانِيًا ("secondly", like أَوَّلًا, from ثَانِي) and قَبْلَ ذَلِكَ ("before that", like بَعْدَ ذَلِكَ; "قَرَأْتُ الدَّرْسَ. قَبْلَ ذَلِكَ، كَتَبْتُ الْوَاجِبَ. What did I do first?"). Then, each per track: a "spot it in context" `choice` with `variants` (Quranic: 80:21, "which word says straight after?"; General: the model message, "which word points back to الْكِتَاب?"; Both: Sūrat Quraysh, "who does ـهُمْ point back to?"); an `order` of 5 sentences, where pronouns and not order words settle it; a `cloze`; and a `build` (two sentences joined, with الَّذِي or لِأَنَّ). |

The unit test's traps:
- وَ and فَـ written on the next word (وَذَهَبَ, not وَ ذَهَبَ);
- وَ before every item in a list;
- فَـ (straight after; so) or ثُمَّ (after a while);
- لِأَنَّ gives the cause and لِذَلِكَ the result: which way round;
- a noun after لِأَنَّ takes a fatḥa (لِأَنَّ الطَّقْسَ);
- لَكِنْ before a verb, لٰكِنَّ before a noun or pronoun;
- the pronoun agrees with the noun it points back to: ـهَا for a plural of things, هِيَ for a feminine noun;
- in writing, keep the pronoun after الَّذِي (قَرَأْتُهُ);
- a verb before a plural doer is singular, and the next verbs are plural;
- a message's opening and closing.

The rules are the same as in `b1-u1` to `b1-u4`. There is no pass mark and nothing locks. Every graded answer emits an `InteractionEvent`, so M19 review brings weak points back, to the specific grammar object or linking word. `quiz` questions are track-neutral, because `renderQuizStep` doesn't read `variants`. Every verse question is therefore a `choice` step with `variants`.

### 5.6 Nudges

The existing nudge on `b1-dual-writing` (Quranic → General, `txt:everyday-write-msg`, "I write a message to my friend") stays, with its prompt reworded (§3). No new nudges, matching the user's choice in m28b7, m28b9, m28b11, m28b12 and m28b13.

## 6. Schema & engine

**One small, additive engine option, on an exercise that already exists.** M18 built an `order` exercise (`exerciseTypes.order`: tap items into a numbered list, graded against one sequence). Today only `generateLessonSteps()` can produce it, and no current lesson does. It works in an authored lesson as it is, `variants` included. What it lacks is the audio rule every other step has:

- **`listenAfter: true`** (opt-in): once the learner taps Check, a Listen control plays the items in the right order, joined. Never before, because hearing the text first would give the order away. This is the same rule M28-B10 set for word-order `build`.
- Items without it render exactly as now. `buildAudioControl()` and `playArabicAudio()` are not touched; only the text passed to them is new.
- **Sentence tiles at 375 px.** A whole Arabic sentence as an `order` tile is new. A headless screenshot at build checks that it wraps and reads right to left. If a sentence's full stop or comma lands at the wrong end (the M14.2 problem: the tile has `lang="ar"` but no `dir`), Arabic `order` tiles get `dir="rtl"`. That is an attribute or CSS change only.
- **Grading stays strict: one right order, no `acceptedOrders` for `order`** (§10.4). The unit only authors sets that have one right order (§5.3).

**Checks:**
- **Validator:** an authored `order` step, and each of its variants, needs at least 3 items with unique labels. The self-check M28-B12 ran on `cloze` and `build` (no two-word run of a verse) covers `order` items too.
- **QA:**
  - The M28-B10 all-units audio check skips `order` today, so a silent ordering step would pass unnoticed. It learns one rule: an `order` with Arabic items needs `listenAfter`. No new allow-list entry is expected.
  - QA's emphasis walk gets a `b1-u6` check: 8 lessons in order, the checkpoint's 8 questions, the unit test's 12, at least 3 reading items per track, an `order` step graded and heard after Check, and no raw ids in learner text.
- **A build self-check** (not shipped):
  - exactly one correct option everywhere;
  - every `cloze` answer among its options;
  - audio on every Arabic prompt;
  - no object tagged on more than 4 graded answers in one lesson (§7).

Every other step type and option already exists in `index.html`: `variants`, `match` with `speakTiles`, `cloze` and word-order `build` with `listenAfter`, `acceptedOrders`, `practice-choice`, `quiz`, track-tagged reading items, `audioText` and `previewAudio`. M28-B13's `vowelled` option isn't needed: every text here is shown vowelled.

## 7. Invariants

As in every prior batch, plus five specific to this unit:

- **Every `b1-u6` lesson stays `emphasisTag: "both"`.** `unitDone()` counts every live lesson regardless of emphasis. Track differences live only in step payloads.
- **The existing lesson id, every existing lexeme id and gloss, `txt:everyday-write-msg` and the nudge are unchanged.** Completions and review history carry over. كِتَابَة and ذِكْر stay objectives of `b1-dual-verbal-nouns`.
- **No object is tagged on more than 4 graded answers in one lesson.** Several correct answers in one sitting each lengthen an object's review interval. That scheduler behaviour predates this batch and isn't changed here. So a `match` tags each pair with its own linking word, and a lesson spreads its answers over its grammar objects and words.
- **The app never grades writing it can't check.** Every graded item is a tile arrangement, a gap, a choice or an order with a known answer (§2).
- **Learners who already finished `b1-u6` will see it reopen**, with 7 new lessons. Nothing locks.
- Carried over:
  - verses are never cut into tiles or gaps, nor used as `order` items (§4), and commands are reading-only;
  - schema changes are additive (one opt-in field on `order`, new objects and lexemes);
  - the runtime stays buildless, and signed-out makes zero fetches;
  - `buildAudioControl()`/`playArabicAudio()` are untouched;
  - `content:check`, `qa` and `a11y` are clean;
  - every new string is verified, and every Qurʾānic quote is checked.

## 8. Acceptance criteria

1. The four problems in §3 and the loose wording are gone from every listed location, and the replacement wording is verified.
2. `b1-u6` has 8 lessons in the new order and is completable under general, Quranic and both (validator plus a QA walk under each seeded emphasis).
3. Each teaching lesson shows its track's payload in reading, `choice`, `match`, `cloze`, `build` and (lesson 2) `order`; `both` sees the shared variant.
4. Production is graded at three sizes: the link in a gap, two sentences built into one, and sentences put in order. Meaning is graded too: فَـ or ثُمَّ, cause or result, and what a pronoun points back to.
5. An `order` step with `listenAfter` plays nothing before Check, and plays the text in the right order after it. An `order` step without it behaves exactly as before.
6. The lesson checks, the checkpoint and the unit test show a score, emit `InteractionEvent`s against resolving object ids, and lock nothing.
7. The 4 new grammar objects resolve as objectives and read correctly in the Grammar reference. Search finds them under "conjunction" and the other terms added to `search-terms.json`.
8. Every Arabic prompt in the unit can be heard. QA's all-units audio check, with its new `order` rule, passes with no new allow-list entries.
9. `npm run content:check`, `npm run qa` and `node tools/a11y-audit.js` are clean, with a QA emphasis walk of all 8 lessons.
10. Every new string is verified by the user, and every included verse is checked.

## 9. Build order (after approval)

Two PRs, so the Arabic to verify comes in two halves, each built in QA-gated commits. This batch is built after M28-B13 and M28-B14 have merged, so it starts from their content (B13's `صَلَاة` and the review-interval cap, among others).

**PR A: corrections, the `order` option, joining, sequence, cause and contrast, and the checkpoint**
1. The `order` option (§6), with its validator and QA checks, first used on lesson 2's ordering step.
2. The corrections and loose wording (§3), `gr:joining-sequence` and `gr:cause-contrast`, and the words فَـ, لِذَلِكَ and بَعْدَ ذَلِكَ.
3. Deepened lesson 1, with #1 (57:3) and the reused 1:5, 103:1–3 and 112:3.
4. Lesson 2 (what came next), with #2–#3 and the reused 41:30 (and #7 if chosen).
5. Lesson 3 (why and but), with #4–#5 and the reused 94:6 and 30:6.
6. The checkpoint, and the QA check for lessons 1–4.

**PR B: pointing back, the description, the message and the unit test**
1. `gr:pointing-back` and `gr:connected-text`, and the words عِنْدَمَا, جِدًّا, مَعًا, عَزِيز and جَزَاكَ اللَّهُ خَيْرًا (and صَلَاة if still needed).
2. Lesson 5 (pointing back), with the reused 15:9, 38:29 and 106:4.
3. Lesson 6 (description), with 57:3 again and the reused 59:24.
4. Lesson 7 (a message), with #6 (Sūrat Quraysh whole) and the reused 71:10 (and #9 if chosen).
5. The unit test (and #8 if chosen), the QA check for all 8 lessons, the unit blurb, `search-terms.json`, and the ROADMAP status.

## 10. Decisions to confirm

**Decided 2026-12-21:** the user said "Use recommendations". All ten recommendations below are approved. Verses: the core 6 passages, no extras, each built once checked.

1. **Two PRs as in §9, or one?** *Recommendation: two.* About 25 sentences, 4 model texts, 8 words and up to 18 verses are a lot to verify at once.
2. **Grow the unit to 8 lessons** (§5.4)? *Recommendation: yes.* A smaller version (6 lessons) folds pointing back into lessons 1–3 and merges the description and the message into one lesson.
3. **Four grammar objects** (§5.1)? *Recommendation: yes*, so that exam results and review target the exact link: sequence, cause and contrast, pointing back, or the shape of a text.
4. **The `order` option** (§6), the only engine change? It means `listenAfter` on the existing `order` exercise, its validator and QA rule, `dir="rtl"` on Arabic tiles if the screenshot needs it, and strict single-order grading. *Recommendation: yes.* Without it, sentence ordering either stays silent, which breaks M28-B10's rule that every Arabic prompt can be heard, with QA not noticing, or it is left out, and the unit has no way to grade putting a text in order. Adding `acceptedOrders` to `order` as well isn't needed: the unit only authors sets with one right order.
5. **Lesson 1: keep today's first build as a warm-up, corrected, and replace the nominal build?** *Recommendation: yes.* It reminds the learner that both word orders work, says once that a verb before a plural doer stays singular, then moves on to joining. The alternative drops both builds, since the skill is A2's.
6. **Vocabulary:** the 8 words in §5.2? *Recommendation: yes.* عِنْدَمَا adds a "when" clause (past verb only). Drop it and lesson 7 uses ثُمَّ instead. Any other word you'd rather not add can go too; its text uses a known word instead.
7. **Verses:** which of §5.3's 9 passages to include. *Recommendation: the core 6, plus any extras you want.* You check each one, against a muṣḥaf or from the links. Any verse not checked is simply left out, and the lesson uses its General payload there.
8. **Keep verses out of `order` items** (no "put the verses of the sūra in order")? *Recommendation: yes.* The Quranic track orders devotional sentences, and verses appear whole, in reading and choice prompts only. The alternative orders a short sūra's verses, each whole, as a memorisation aid. But a wrong attempt would show verses out of their order on screen.
9. **Spell هَذَا and ذَلِكَ without the small alif in this unit** (لِذَلِكَ, بَعْدَ ذَلِكَ, and 106:3's هَذَا, where quran.com writes هَٰذَا)? *Recommendation: yes, the course spelling*, as `lex:pro-07` and the rest of the course outside `b1-u4`. When the course-wide change (M28-B13 §2's follow-up) happens, these change with everything else. The alternative is the small alif here too (لِذٰلِكَ), as in `b1-u4`. *Decided as recommended:* `b1-u6` writes هَذَا and ذَلِكَ without the small alif, 106:3 included. Note that `b1-u4` (M28-B13, already approved) writes هٰذَا and ذٰلِكَ, so the two units differ until the course-wide change settles it.
10. **Exams as in §5.5** (three levels, no pass mark, nothing locks), **provisional French** for every new and rewritten string, and **nudges**: keep the existing one, reworded, and add none? *Recommendation: yes to all three*, as in M28-B9 to B13.

## 11. Risks

- **Two right answers.** وَ, فَـ and ثُمَّ often all fit one gap. A gap only offers links from different families, and their difference is graded by meaning (§5.3). Every graded item is checked at build to have exactly one answer.
- **Usage that is shifting.** The English-style comma list and فَـ at the start of a reply are both common in modern writing. Neither is graded as wrong; the first is named as a style point, and the second isn't drilled.
- **Glosses that collide.** فَـ, وَ, لِذَلِكَ, ثُمَّ and بَعْدَ ذَلِكَ all translate as "and", "so" or "then". Their glosses are chosen to differ, and the M14.3 vocabulary quiz's same-meaning filter is checked against them at build. عَزِيز ("dear") is checked against the divine name الْعَزِيز.
- **Long tiles.** A whole sentence as an `order` tile, and a tile with Arabic punctuation (أَوَّلًا،), are new. They are checked in a headless screenshot at 375 px before the PR (§6).
- **Meaning and reverence.** Verses that name God (57:3) and command worship (108:2, 106:3) are worded carefully, and glosses are original. The Quranic message uses greetings and a duʿāʾ the learner already knows (السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ, جَزَاكَ اللَّهُ خَيْرًا).
- **The B1/B2 line.** Stories invite the future, أَنْ + the subjunctive and the conditionals. The model texts stay in the past and the present, and the verses that use B2 forms (2:28's passive, 105's أَلَمْ) are extras, read with a note.
- **Verification load.** This is the main reason for the two-PR split. Nothing Qurʾānic ships unchecked.
- **The QA lang/dir rule.** A title or feedback string that is 50% or more Arabic needs explicit `lang="ar" dir="rtl"` handling. Each string's Arabic ratio is checked before QA runs.
- **The unit reopens** for learners who finished it (§7). This is expected, as with `b1-u1` to `b1-u4`.
- **Scope creep.** Typed free writing, أَمَّا … فَـ, حَتَّى and كَيْ, the case side of joining, formal letters, the course-wide small-alif respelling, and rewording `gr:verbal-sentence` are the obvious next asks. They are named in §2.
