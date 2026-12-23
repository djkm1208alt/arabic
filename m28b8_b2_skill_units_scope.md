# M28-B8 — B2 skill units: Reading the News, Broadcast & Extended Audio, Argumentative Writing

**Status:** ✅ Done 2026-12-23: all three units are built and merged, and B2 is built in full. B8.1 (`b2-u4`) ✅ merged via PR #110 (PR A) and PR #111 (PR B), 2026-12-22 (§9). B8.2 (`b2-u5`) PR A ✅ merged via PR #117, 2026-12-23: `audioParts` and lessons 1–4. B8.2 PR B ✅ merged via PR #118, 2026-12-23: lessons 5–8 (§9). B8.3 (`b2-u6`) PR A ✅ merged via PR #120, 2026-12-23: a long `order` heard as a sequence, and lessons 1–4. B8.3 PR B ✅ merged via PR #121, 2026-12-23: lessons 5–8 (§9). Approved 2026-12-22 (all §10 recommendations). The user said "Use recommendations", so every §10 recommendation is approved:
- one scope in three parts, built one unit at a time, `b2-u4` → `b2-u5` → `b2-u6`;
- 8 lessons per unit;
- texts written for the course, with no real places, people, organisations or statistics, and numbers as words;
- the 11 core verses only (2:111 is not used), with `b2-u4`'s verses shown vowelled;
- `audioParts`, one voice with speakers named in the audio, and no typed writing;
- Islamic-track texts about events and practice only;
- prerequisites unchanged, and weak, doubled and hamzated roots allowed as words;
- texts drafted in each part's PR A, and the slips as `choice` steps.

The user checked the 11 verses on 2026-12-22 ("Verses checked"), so every verse in §4.1 may be built, in exactly its §4.1 text. 2:111 is not used.

**Changed 2026-12-22, with M29 (CLAUDE.md content provenance):** every part now goes through the AI-check pipeline instead of the user's checks. That means:
- the automatic checks;
- an AI review of the text;
- for verses, a check of the Arabic and the Sahih International English against their source, word for word, with the reference, credit and formatting.

Each PR lists every flag and how it was resolved, and the user steps in only on a flag. There is no separate sign-off before a verse is built. **There is no French:** new content is English only until French is complete and live (M29.2), and B8.1's French was removed before merge.

**Parent:** [ROADMAP.md](ROADMAP.md) M28. This is the third of the three B2 batches approved in [m28b6](m28b6_b2_passive_conditionals_scope.md):
- m28b6 = `b2-u2` (merged);
- m28b7 = `b2-u3` (merged, PR #52);
- m28b8 = the three B2 skill units, `b2-u4`–`b2-u6`.

It follows the unit pattern of M28-B9 to M28-B16: 8 lessons, and exams at three levels. It reuses their machinery:
- per-track `variants` and track-tagged reading items;
- `choice`, `match`, `cloze`, word-order `build` with `listenAfter`, `order` with `listenAfter`, `quiz`, `listen-repeat`;
- B13's `vowelled` reading items (bare first, then revealed);
- B14's `transcript` on listening questions;
- B10's audio on every Arabic prompt.

**Builds after M28-B16.** The skill units it follows (`b1-u4`, `b1-u5`, `b1-u6`) were expanded in M28-B13, B14 and B15, and their words, texts and grammar objects are reused here.

---

## 1. What this is

`b2-u4`, `b2-u5` and `b2-u6` are `planned` with **no lessons**. They are the only empty units from A0 to B2. In the course map, B2 shows three built grammar units and three "In development" skill units. Each skill unit's prerequisite is a B1 skill unit that now has 8 lessons.

What B2 asks, from `content/descriptors.json`:
- **Reading:** "reads unvowelled authentic texts — news reports, feature articles, factual prose — with occasional dictionary support; follows the line of argument and separates main points from detail".
- **Listening:** "understands extended speech and most broadcast audio (news, documentary, discussion) … on concrete and abstract topics; follows the speaker's stance and argument".
- **Writing:** "writes clear, detailed texts — an argumentative paragraph, a formal message, a summary — with appropriate paragraphing and cohesion; controls the case system and derived forms with occasional slips".
- **Comprehension:** "grasps the writer's or speaker's stance, purpose, and line of argument; distinguishes main points from supporting detail and example; recognises how a text is organised".

What the course has for these today:
- **Seven news words:** جَرِيدَة, خَبَر, نَبَأ, أَعْلَنَ, إِعْلَان, عُنْوَان and نَشْرَة. There are no reporting verbs besides قَالَ and ذَكَرَ, and no words for a report, an article, an opinion, a source or a programme.
- **No way to mark an opinion** (فِي رَأْيِي, يَبْدُو أَنَّ, يَجِبُ أَنْ), and no argument links beyond B1's لِأَنَّ, لِذَلِكَ and لَكِنْ.
- **No audio longer than one utterance.** Every audio is at most about 25 words, because some desktop voices stop after about 15 seconds (M28-B14 §11). A bulletin or a discussion can't be heard as one piece.
- **No formal register.** M28-B15 covered informal messages only, and named formal letters as later work.

This batch fills the three units:
- **24 lessons, 8 per unit.** Each unit has lesson checks, a checkpoint and a unit test.
- **About 70 new words, about 100 new texts, 11 new verses and 9 grammar objects.**
- **One small engine option** (§6): an audio sequence, so a bulletin or a discussion can be heard whole, part after part. `b2-u6` reuses it for its longer ordering steps.

It is built in **three parts, one unit each**. Each part is a PR A and a PR B, like B13 to B16:

| Part | Unit | Engine |
|---|---|---|
| **B8.1** | `b2-u4` Reading the News | none |
| **B8.2** | `b2-u5` Broadcast & Extended Audio | `audioParts` (§6.2) |
| **B8.3** | `b2-u6` Argumentative Writing | long `order` steps play as a sequence (§6.3) |

### The hook: both tracks read and hear the news, and both have to weigh it

- **General:** the first real Arabic most learners meet every day is the news: a headline, a report, the bulletin on the radio, an opinion column. B1 taught them to read without vowels and to follow clear speech. B2 asks more of them:
  - **who** is saying something (the reporter or a source they quote);
  - whether a sentence is a **fact, a claim or a comment**;
  - how an article builds its **argument**.

  Then they write one themselves: a position, its reasons, the other side and a conclusion.
- **Quranic:** the Qur'an calls news نَبَأ. It tells the believer to verify news before acting on it: إِنْ جَاءَكُمْ فَاسِقٌ بِنَبَإٍ فَتَبَيَّنُوا (49:6).
  - The hoopoe brings a report and names its source (جِئْتُكَ مِنْ سَبَإٍ بِنَبَإٍ يَقِينٍ, 27:22). Sulaymān's answer is to check it: سَنَنْظُرُ أَصَدَقْتَ أَمْ كُنْتَ مِنَ الْكَاذِبِينَ (27:27).
  - "The hearing, the sight and the heart" will all be asked about what was followed (17:36).
  - The believer is told to "argue in the way that is best" (16:125).

  A Muslim learner reads the mosque's notices and newsletter, hears the Ramadan announcement and the lesson after the prayer, and writes to the mosque committee. These are the same three skills.

## 2. Scope boundary

**In:** `b2-u4`, `b2-u5` and `b2-u6` only:
- the corrections in §3;
- 8 lessons per unit (§5.4), with the words, texts, verses and grammar objects they need;
- one opt-in engine option, with its validator and QA checks (§6);
- each unit's status, `planned` → `available`, once its first lessons are in, with its blurb rewritten;
- the new objects in `content/search-terms.json` (additive).

**Out:**
- **Real articles and real broadcasts.** They are copyrighted, they date quickly, and they carry politics. Every text is written for the course, in the form real reports take (§4).
- **Politics and real people.** There are no conflicts, governments' policies, real public figures, real organisations or real statistics. Places are generic (الْمَدِينَة, الْحَيّ, the mosque), and names are invented where a text needs one (§10.3).
- **A second voice and recorded audio.** Every line is read by the one device voice, as in `b1-u5`. Speakers are named in the audio itself, as broadcasts do ("مَعَنَا الْيَوْمَ الْأُسْتَاذُ سَامِي…"). A second voice or recorded audio belongs to M13/M15.6.
- **Typed free writing**, graded or self-assessed. As M28-B15 said, a typed-answer step is its own engine milestone. `normalizeArabicInput()` (M20.5) has no caller yet. Writing is checked through choices, gaps, tiles and putting sentences in order.
- **Number grammar** (الْعَدَد وَالْمَعْدُود) beyond what A2 taught, and **digits.** Numbers are written as words, and there are few of them (§10.4). Real print uses digits; that is a known gap.
- **Hadith quotations, rulings and contested history.** Islamic-track texts are about events and practice in a community (a competition, a class, a library, an announcement), never about what is permitted or required (§10.9).
- **Dialect, fast natural speech and background noise**, and **recitation.** The device voice reads verses; it doesn't recite them.
- **Grammar `b2-u2` and `b2-u3` haven't taught yet:**
  - كَيْ, حَتَّى and لَام الْأَمْر, and the dual and plural jussive endings;
  - the conjugation of doubled and hamzated verbs.

  Words built on such roots (أَكَّدَ, رَأْي, تَمَّ) appear as vocabulary only, and are never drilled (§10.12).
- **C1 work:** editorials and literary prose (`c1-u2`), register and formal correspondence at length (`c1-u3`), lectures and debates (`c1-u4`).
- **Expanding `b2-u2` and `b2-u3`** (their own milestones), and **M29** (the learner's language).

## 3. Corrections (fix first, whatever else is decided)

The three units have no lessons yet, so the corrections are to their descriptions and to search:

1. **`b2-u4`'s blurb promises "authentic articles"** ("Unvowelled authentic articles and reports…"). The texts are written for the course (§2). The rewritten blurb says what is there: reports and articles in news style, unvowelled as print is, with fact told apart from claim and comment.
2. **`b2-u5`'s blurb promises "documentaries"** ("News bulletins, documentaries, and discussion…"). With one device voice and short utterances, the unit has:
   - a bulletin;
   - a report from the scene;
   - a narrated programme on a concrete topic;
   - an interview;
   - a discussion;
   - a whole programme.

   The blurb says so, and that each is heard part by part and then whole.
3. **`b2-u6`'s blurb names only the paragraph** ("A paragraph that states a position, supports it, and concludes…"). The B2 writing can-do also lists a formal message and a summary, and both are lessons here (§5.4). The blurb lists them.
4. **"In development."** ends all three blurbs. Each unit's blurb loses it when the unit becomes `available`.
5. **Search:** "essay" points only to B1's `st:writing-texts`. Once `b2-u6` is built, an argument or essay search should reach it. "News", "headline", "opinion", "broadcast", "formal letter" and "summary" reach nothing today. New entries are listed in §5.7.

**Checked and left alone:**
- `content/descriptors.json` keeps the B2 can-dos as they are. They are CEFR targets, not claims about the app. The unit blurbs say what the app actually does.
- The prerequisites stay `b1-u4`, `b1-u5` and `b1-u6` (§10.11).

**Found in passing, not fixed here (follow-ups):**
- `b2-u3`'s blurb promises "doubled, and hamzated verbs" and ends "In development." Yet the unit is `available`, with 3 lessons that cover neither.
- `b2-u2`'s blurb lists what is "still ahead".

Both belong to those units' own expansions.

## 4. Source & provenance (standing rule 1)

There is no pack for B2:
- Every string is authored from the app's leveled lexicon and goes through the **AI-check pipeline** before merge (CLAUDE.md, from 2026-12-22). The PR lists every flag, and the user steps in only on one.
- Every Qurʾānic quotation goes through the same pass: its Arabic and its meaning must match their source exactly, with the right reference, credit and formatting. This replaced the user's check before building on 2026-12-22.
- English glosses of verses are **Sahih International** (quran.com translation 20), quoted word for word, fetched through quran.ai and credited after the verse reference. This replaces the original working glosses this doc first planned: CLAUDE.md's content provenance rule, added by #109 on 2026-12-22, applies to every milestone. The working glosses in §4.1 are kept only as a guide to meaning; what ships is Sahih International.
- Verses are shown **whole as cited**, in reading items, choice prompts and transcripts only. They are never cut into `build` tiles, gaps, `order` items or `label` targets.
- No French: new content is English only until French is complete and live (M29.2).
- The `reference/` PDFs are not a source for these units.

**News texts are original.** Each one copies the *form* of a real report: headline, lead, quotation, background. None copies a real report's content. Topics are low-stakes and local: a library opens, a reading competition, rain tomorrow, a match, a class, a charity drive. Opinion pieces take sides only on everyday questions (paper or screen, homework at the weekend). The course takes no side on anything contested.

**The learner script** is the one used since M28-B9, from quran.com's simple (imlaei) text:
- a sukūn on every unvowelled letter (أَحَطتُ → أَحَطْتُ);
- عَلَى for عَلَىٰ, and final ىٰ as ى (يُوحَىٰ → يُوحَى);
- verse-stop marks dropped (ۖ, ۚ, ۗ);
- no assimilation shadda across words (نَفَرًا مِّنَ → نَفَرًا مِنَ; وَقُل لِّعِبَادِي → وَقُلْ لِعِبَادِي; the نَّ that opens 18:13 → نَ);
- outside `b1-u4`, the course spelling without the small alif (ذَٰلِكَ → ذَلِكَ, أُولَٰئِكَ → أُولَئِكَ), as M28-B14 did for هَذَا.

**Audio of a verse.** A verse's `audioText` is its learner-script text, as for every verse since M28-B10. Every verse below is under 25 words.

### 4.1 Verses (checked by the user, 2026-12-22)

Each text below was fetched from quran.com's imlaei edition on 2026-12-22 and turned into the learner script by the rules above. The user checked all 11 on 2026-12-22. A build uses exactly these Arabic texts, with the Sahih International English (§4).

**B8.1 — `b2-u4` Reading the News**

| Ref | Learner script | Working gloss | Lesson, and why |
|---|---|---|---|
| 49:6 | يَا أَيُّهَا الَّذِينَ آمَنُوا إِنْ جَاءَكُمْ فَاسِقٌ بِنَبَإٍ فَتَبَيَّنُوا أَنْ تُصِيبُوا قَوْمًا بِجَهَالَةٍ فَتُصْبِحُوا عَلَى مَا فَعَلْتُمْ نَادِمِينَ | O you who believe, if a wrongdoer brings you news, make sure of it, lest you harm a people out of ignorance and then regret what you have done. | 5, fact or claim: news is checked before it is acted on. It also has إِنْ + past verb (`b2-u2`). |
| 27:22 | فَمَكَثَ غَيْرَ بَعِيدٍ فَقَالَ أَحَطْتُ بِمَا لَمْ تُحِطْ بِهِ وَجِئْتُكَ مِنْ سَبَإٍ بِنَبَإٍ يَقِينٍ | He stayed not long, then said: I have learned what you have not learned, and I have come to you from Saba' with sure news. | 3, who said it: a report that names where it comes from and how sure it is. It also has لَمْ تُحِطْ, the jussive of a hollow verb (`b2-u2` + `b2-u3`). |
| 27:27 | قَالَ سَنَنْظُرُ أَصَدَقْتَ أَمْ كُنْتَ مِنَ الْكَاذِبِينَ | He said: We will see whether you have told the truth or are one of the liars. | 3: the listener checks the report. It also has سَـ (`b1-u5`). |
| 18:13 | نَحْنُ نَقُصُّ عَلَيْكَ نَبَأَهُمْ بِالْحَقِّ إِنَّهُمْ فِتْيَةٌ آمَنُوا بِرَبِّهِمْ وَزِدْنَاهُمْ هُدًى | We relate to you their news in truth: they were young men who believed in their Lord, and We increased them in guidance. | 7, a whole text: a narrated report opens by saying it is true, then gives the facts. |

Reused, already checked: **78:1–5** (`txt:quran-naba-1-5`, "the great news") in lesson 1, headlines. It opens with a question, then names the news it is about.

**B8.2 — `b2-u5` Broadcast & Extended Audio**

| Ref | Learner script | Working gloss | Lesson, and why |
|---|---|---|---|
| 46:29 | وَإِذْ صَرَفْنَا إِلَيْكَ نَفَرًا مِنَ الْجِنِّ يَسْتَمِعُونَ الْقُرْآنَ فَلَمَّا حَضَرُوهُ قَالُوا أَنْصِتُوا فَلَمَّا قُضِيَ وَلَّوْا إِلَى قَوْمِهِمْ مُنْذِرِينَ | And when We turned a group of the jinn towards you, listening to the Qur'an: when they were present for it, they said, "Listen in silence!" And when it was over, they went back to their people to warn them. | 2, a report from the scene: they listened, then carried what they heard to others. It also has قُضِيَ, a passive (`b2-u2`). |
| 17:36 | وَلَا تَقْفُ مَا لَيْسَ لَكَ بِهِ عِلْمٌ إِنَّ السَّمْعَ وَالْبَصَرَ وَالْفُؤَادَ كُلُّ أُولَئِكَ كَانَ عَنْهُ مَسْئُولًا | And do not follow what you have no knowledge of: the hearing, the sight and the heart, each of them will be asked about it. | 6, a discussion: weigh what you hear before you follow it. It also has لَا تَقْفُ, a prohibition whose last letter drops (`b2-u2` + `b2-u3`). |
| 50:37 | إِنَّ فِي ذَلِكَ لَذِكْرَى لِمَنْ كَانَ لَهُ قَلْبٌ أَوْ أَلْقَى السَّمْعَ وَهُوَ شَهِيدٌ | In that is a reminder for whoever has a heart, or gives ear, fully present. | 5, an interview: listening with attention. |
| 20:13 | وَأَنَا اخْتَرْتُكَ فَاسْتَمِعْ لِمَا يُوحَى | And I have chosen you, so listen to what is revealed. | 7, a whole programme. It also has يُوحَى, a passive (`b2-u2`). |

Reused, already checked: **7:204** (`txt:quran-araf-204-form8`) in lesson 1, a bulletin. In the Ramadan bulletin it sits next to the call to listen during the prayer. Also **39:18** (`txt:quran-zumar-18-listen`) in lesson 6: those who listen to what is said and follow the best of it.

**B8.3 — `b2-u6` Argumentative Writing**

| Ref | Learner script | Working gloss | Lesson, and why |
|---|---|---|---|
| 33:70 | يَا أَيُّهَا الَّذِينَ آمَنُوا اتَّقُوا اللَّهَ وَقُولُوا قَوْلًا سَدِيدًا | O you who believe, be mindful of God and say what is straight and right. | 1, taking a position: say it plainly. |
| 16:125 | ادْعُ إِلَى سَبِيلِ رَبِّكَ بِالْحِكْمَةِ وَالْمَوْعِظَةِ الْحَسَنَةِ وَجَادِلْهُمْ بِالَّتِي هِيَ أَحْسَنُ إِنَّ رَبَّكَ هُوَ أَعْلَمُ بِمَنْ ضَلَّ عَنْ سَبِيلِهِ وَهُوَ أَعْلَمُ بِالْمُهْتَدِينَ | Call to the way of your Lord with wisdom and good counsel, and argue with them in the way that is best. Your Lord knows best who has strayed from His way, and He knows best who is guided. | 3, the other side: grant it fairly, and answer it well. |
| 17:53 | وَقُلْ لِعِبَادِي يَقُولُوا الَّتِي هِيَ أَحْسَنُ إِنَّ الشَّيْطَانَ يَنْزَغُ بَيْنَهُمْ إِنَّ الشَّيْطَانَ كَانَ لِلْإِنْسَانِ عَدُوًّا مُبِينًا | And tell My servants to say what is best. Satan stirs up trouble between them; Satan is to man an open enemy. | 6, a formal message: words chosen with care. |

**Extra, not recommended (§10.5):** **2:111** — وَقَالُوا لَنْ يَدْخُلَ الْجَنَّةَ إِلَّا مَنْ كَانَ هُودًا أَوْ نَصَارَى تِلْكَ أَمَانِيُّهُمْ قُلْ هَاتُوا بُرْهَانَكُمْ إِنْ كُنْتُمْ صَادِقِينَ ("And they said: None will enter the Garden except one who is a Jew or a Christian. Those are their wishes. Say: Bring your proof, if you are truthful.").
- "Bring your proof" fits an argument lesson.
- But a verse is shown whole, so the lesson would carry the interfaith claim it answers. That is a heavier topic than a writing lesson needs.

## 5. Content deliverables

### 5.1 Grammar objects

Nine new objects, each B2 and dual-labelled (`Term (العربية) → English functional meaning`, the M28-B4 convention), three per unit.

**B8.1 — `b2-u4`:**
- **`gr:news-headline`** (لُغَةُ الْعَنَاوِينِ → how headlines are written). A headline:
  - has no verb "to be" and usually no full stop;
  - starts with a verbal noun (اِفْتِتَاحُ مَكْتَبَةٍ جَدِيدَةٍ, "opening of a new library") or with a noun and then a present verb, even for a past event (الْوَزِيرُ يَزُورُ الْمَدْرَسَةَ);
  - often joins two facts with a comma or a colon.

  Read the verbal noun as "X happened". Common errors: reading the present verb as "is doing now"; taking the verbal noun for a thing (اِفْتِتَاح is the opening, not a building).
- **`gr:reported-speech`** (نَقْلُ الْكَلَامِ → saying who said it).
  - The reporting verb opens the sentence: قَالَ, أَكَّدَ, أَشَارَ إِلَى, أَضَافَ.
  - **قَالَ is followed by إِنَّ, the other verbs by أَنَّ** (قَالَ إِنَّ الدُّخُولَ مَجَّانِيٌّ; أَكَّدَ أَنَّ الدُّخُولَ مَجَّانِيٌّ). Both take a noun in the accusative, as `b1-u7` taught.
  - A source can also come with وَفْقًا لِـ or حَسَبَ ("according to").

  The reporter's own words are the facts around the quotation. Common errors: أَنَّ after قَالَ; reading the source's claim as the reporter's.
- **`gr:fact-comment`** (الْخَبَرُ وَالرَّأْيُ → fact, claim and comment).
  - A **fact** can be checked: a place, a day, a number.
  - A **claim** is what a source says. It is reported, not proven.
  - A **comment** is the writer's own view. It is marked by فِي رَأْيِي, أَعْتَقِدُ أَنَّ, يَبْدُو أَنَّ, مِنَ الْمُهِمِّ أَنْ, يَجِبُ أَنْ, لِلْأَسَفِ, or by a judging word (رَائِع, خَطِير).

  A report keeps to facts and claims; an opinion column adds comment. Common error: taking a quotation as proof of what it says.

**B8.2 — `b2-u5`:**
- **`gr:broadcast-structure`** (بِنَاءُ النَّشْرَةِ → how a broadcast is built).
  - A bulletin: the station (هُنَا…), the headlines, then each item in turn, each with a signpost (وَفِي أَخْبَارِ الطَّقْسِ…, وَفِي الرِّيَاضَةِ…), then the close.
  - A report: the reporter, then the people quoted (قَالَ أَحَدُ السُّكَّانِ…).
  - A programme: the host names the guests and the question.

  Listen for the signpost, and you know which item you are in.
- **`gr:speaker-stance`** (مَوْقِفُ الْمُتَكَلِّمِ → what the speaker thinks).
  - For or against: أُوَافِقُ, لَا أُوَافِقُ, أَنَا مَعَ, أَنَا ضِدَّ.
  - How sure: بِالتَّأْكِيدِ and لَا شَكَّ أَنَّ, against رُبَّمَا and قَدْ + present verb ("may").
  - Agreeing in part: صَحِيحٌ أَنَّ… لَكِنَّ…

  Common errors: taking a guest's report of the other side as their own view; hearing رُبَّمَا as "yes".
- **`gr:extended-listening`** (الِاسْتِمَاعُ الْمُمْتَدُّ → following a long piece).
  - Listen through once for the plan (how many parts, what each is about).
  - Then listen for the details the question asks.
  - Keep the who and when from the verbs (`b1-u5`), and use the signposts.
  - Don't stop at an unknown word.

**B8.3 — `b2-u6`:**
- **`gr:argument-paragraph`** (الْفِقْرَةُ الْحِجَاجِيَّةُ → a paragraph that argues).
  - A position (أَرَى أَنَّ…).
  - Two reasons (أَوَّلًا…, ثَانِيًا…, بِالْإِضَافَةِ إِلَى ذَلِكَ…), at least one with an example (مَثَلًا, عَلَى سَبِيلِ الْمِثَالِ).
  - The other side and an answer to it.
  - A conclusion (لِذَلِكَ, فِي الْخِتَامِ).

  The position is not a fact (الْمَكْتَبَةُ فِي وَسَطِ الْمَدِينَةِ) and not a topic (الْقِرَاءَةُ). It is something a reader could disagree with.
- **`gr:concession`** (الِاسْتِدْرَاكُ → granting a point, then answering it).
  - صَحِيحٌ أَنَّ… لَكِنَّ…
  - عَلَى الرَّغْمِ مِنْ أَنَّ… فَإِنَّ… (with فَـ on the answer)
  - قَدْ يَقُولُ بَعْضُهُمْ إِنَّ… غَيْرَ أَنَّ…

  Common errors: لَكِنْ with a noun in the accusative (it is لَكِنَّ that takes one); leaving out the فَـ of فَإِنَّ.
- **`gr:formal-message`** (الرِّسَالَةُ الرَّسْمِيَّةُ → a formal message), with its parts:
  - greeting (السَّيِّدُ الْمُدِيرُ الْمُحْتَرَمُ);
  - opening (تَحِيَّةً طَيِّبَةً، وَبَعْدُ);
  - purpose (أَكْتُبُ إِلَيْكُمْ بِخُصُوصِ…);
  - the request and its reasons;
  - close (وَتَفَضَّلُوا بِقَبُولِ فَائِقِ الِاحْتِرَامِ; on the Quranic track, وَجَزَاكُمُ اللَّهُ خَيْرًا, the plural of B15's جَزَاكَ اللَّهُ خَيْرًا, `lex:lnk-08`);
  - name.

  Use أَنْتُمْ for respect. Unlike B15's informal message, there is no مَرْحَبًا and no first name.

A summary gets no object of its own. It is taught in lesson 7 as an application of `gr:argument-paragraph`: keep the position and the reasons, drop the examples and quotations.

### 5.2 Vocabulary

About 70 new words, about 30 / 20 / 20 by unit. The id prefixes are `lex:nws-`, `lex:brd-` and `lex:arg-`, which no existing id uses. The final lists are fixed in each part's PR A, after a lexicon check. Words that already exist are reused (§1's seven news words; مُهِمّ, سُؤَال, جَوَاب, رِسَالَة, طَقْس, مَطَر, صَادِق, أَوَّلًا, أَخِيرًا, بَيْنَمَا, صَبَاح, مَسَاء, أَمْس). No text brings in more than about 8 new words.

**Candidates:**
- **B8.1:**
  - nouns: صَحِيفَة, مَقَال, تَقْرِير, رَأْي, مَصْدَر, بَلَدِيَّة, مُدِير, مَشْرُوع, عَدَد, سُكَّان, مُسَابَقَة, جَائِزَة, مُشَارِك, حَيّ;
  - verbs and phrases: اِفْتَتَحَ / اِفْتِتَاح, أَكَّدَ, أَشَارَ إِلَى, أَضَافَ, نَظَّمَ, شَارَكَ فِي, حَصَلَ عَلَى, وَفْقًا لِـ, حَسَبَ;
  - opinion markers: فِي رَأْيِي, يَبْدُو أَنَّ, يَجِبُ أَنْ, رُبَّمَا, لِلْأَسَفِ.
- **B8.2:**
  - broadcasting: إِذَاعَة, بَرْنَامَج, ضَيْف, مُذِيع, مُرَاسِل;
  - news: أَمْطَار, فَرِيق, فَازَ, هَدَف;
  - Ramadan announcement: لَجْنَة, هِلَال, تَرَاوِيح;
  - stance: أُوَافِقُ, ضِدَّ, بِالتَّأْكِيدِ;
  - the narrated programme: نَخْلَة, تَمْر, صَحْرَاء, and the parts of a mosque (مِحْرَاب, مِنْبَر, مِئْذَنَة).
- **B8.3:**
  - argument: سَبَب, نَتِيجَة, مِثَال / مَثَلًا, فَائِدَة, مُشْكِلَة, اقْتَرَحَ, نَصَحَ, صَحِيح, عَلَى الرَّغْمِ مِنْ, بِالْإِضَافَةِ إِلَى, فِي الْخِتَامِ;
  - formal message: مُحْتَرَم, تَحِيَّة, بِخُصُوصِ;
  - the model paragraphs: شَاشَة, وَرَقِيّ, رَفّ.

Weak, doubled and hamzated roots are allowed as words at B2 (§10.12). Hollow, defective and assimilated verbs appear in the forms `b2-u3` taught. Others (أَكَّدَ, تَمَّ, رَأْي) are words to learn, never drilled.

### 5.3 Texts

About 100 new texts, about 40 / 30 / 30 by unit. Each part drafts its texts in its PR A, and they go through the AI-check pipeline in their PR (§10.13, as changed 2026-12-22).

Each news text is stored as `vowelled` + `unvowelled` (B13's fields). Reading items carry B13's `vowelled` option, so they show bare and are revealed with vowels and audio. Each text keeps to these limits:
- a paragraph is at most 30 words;
- an article is a headline and 2–4 paragraphs, at most about 100 words;
- a broadcast part is at most 25 words, and a programme has 2–6 parts (§6.2).

**Plan by unit:**
- **B8.1:**
  - 12 headlines (6 per track);
  - 4 reports (2 per track): headline, lead, a quotation, a detail;
  - 2 opinion columns on the same events;
  - 2 argued articles: General, paper or screen; Quranic track, a mosque-newsletter piece on moving the children's Qur'an class to after the Maghrib prayer;
  - about 20 single sentences for the fact / claim / comment and reporting-verb steps.
- **B8.2:**
  - 2 bulletins of 4 parts (General: the city; Quranic: the start of Ramadan);
  - 2 reports from the scene;
  - 2 narrated programmes of 5 parts (General: the date palm; Quranic: the parts of a mosque and what each is for);
  - 2 interviews (the library's director; a Qur'an teacher about how the class works);
  - 2 discussions (homework at the weekend; whether the children's class is taught in Arabic only);
  - 2 whole programmes of 6 parts.
- **B8.3:**
  - 2 model paragraphs (below);
  - 2 formal messages (to a school's director; to the mosque committee);
  - 2 summaries of a `b2-u4` article;
  - about 20 sentences for the position, reason, other-side and slip steps.

**Samples, to set the register** (drafts; the AI-check pass checks them with the rest):

*B8.1, General report* (unvowelled in the lesson; shown here vowelled):
> اِفْتِتَاحُ مَكْتَبَةٍ جَدِيدَةٍ لِلْأَطْفَالِ فِي الْمَدِينَةِ
> اِفْتَتَحَتِ الْبَلَدِيَّةُ صَبَاحَ أَمْسِ مَكْتَبَةً جَدِيدَةً لِلْأَطْفَالِ فِي وَسَطِ الْمَدِينَةِ، فِيهَا أَكْثَرُ مِنْ أَلْفِ كِتَابٍ.
> وَقَالَ مُدِيرُ الْمَكْتَبَةِ إِنَّ الْمَكْتَبَةَ مَفْتُوحَةٌ كُلَّ يَوْمٍ مِنَ السَّاعَةِ التَّاسِعَةِ صَبَاحًا إِلَى السَّاعَةِ الْخَامِسَةِ مَسَاءً، وَأَضَافَ أَنَّ الدُّخُولَ مَجَّانِيٌّ.
> وَتُقَدِّمُ الْمَكْتَبَةُ دُرُوسًا فِي الْقِرَاءَةِ يَوْمَ السَّبْتِ، وَهَذِهِ الدُّرُوسُ جُزْءٌ مِنْ مَشْرُوعٍ لِتَشْجِيعِ الْأَطْفَالِ عَلَى الْقِرَاءَةِ.

("A new children's library opens in the city. Yesterday morning the city council opened a new children's library in the city centre, with more than a thousand books. The library's director said it is open every day from nine in the morning to five in the evening, and added that entry is free. The library gives reading lessons on Saturdays; these lessons are part of a project to encourage children to read.")

In this one report, the learner meets:
- the verbal noun in the headline;
- the lead;
- قَالَ إِنَّ beside أَضَافَ أَنَّ;
- a fact that can be checked (the hours) and a claim (that entry is free).

*B8.1, Quranic-track report:*
> مُسَابَقَةٌ لِحِفْظِ الْقُرْآنِ الْكَرِيمِ فِي مَسْجِدِ الْحَيِّ
> نَظَّمَ مَسْجِدُ الْحَيِّ يَوْمَ الْجُمُعَةِ الْمَاضِيَ مُسَابَقَةً لِحِفْظِ الْقُرْآنِ الْكَرِيمِ، شَارَكَ فِيهَا أَرْبَعُونَ طَالِبًا وَطَالِبَةً.
> وَقَالَ إِمَامُ الْمَسْجِدِ إِنَّ الْمُسَابَقَةَ تُقَامُ كُلَّ عَامٍ فِي شَهْرِ رَمَضَانَ، وَأَشَارَ إِلَى أَنَّ عَدَدَ الْمُشَارِكِينَ يَزِيدُ كُلَّ سَنَةٍ.
> وَحَصَلَ الْفَائِزُونَ عَلَى جَوَائِزَ وَكُتُبٍ، وَسَيَبْدَأُ الْمَسْجِدُ حَلْقَةً جَدِيدَةً لِلتَّجْوِيدِ الْأُسْبُوعَ الْقَادِمَ.

("A Qur'an memorisation competition at the neighbourhood mosque. Last Friday the neighbourhood mosque held a competition in memorising the Noble Qur'an, in which forty boys and girls took part. The mosque's imam said the competition is held every year in Ramadan, and pointed out that the number taking part grows every year. The winners received prizes and books, and next week the mosque will start a new tajwīd circle.")

Besides the reporting verbs, it reuses B2 grammar as it is really met:
- تُقَامُ, the passive of a hollow verb (`b2-u2`, `b2-u3`);
- عَلَى جَوَائِزَ, a diptote after a preposition (`b2-u1`);
- سَيَبْدَأُ (`b1-u5`);
- حَلْقَة and تَجْوِيد (`b1-u4`'s words).

*B8.2, General bulletin* (4 parts, each played in turn; §6.2):
> 1. هُنَا إِذَاعَةُ الْمَدِينَةِ، وَهَذِهِ نَشْرَةُ الْأَخْبَارِ.
> 2. اِفْتَتَحَتِ الْبَلَدِيَّةُ أَمْسِ مَكْتَبَةً جَدِيدَةً لِلْأَطْفَالِ، وَقَالَ مُدِيرُهَا إِنَّ الدُّخُولَ مَجَّانِيٌّ.
> 3. وَفِي أَخْبَارِ الطَّقْسِ، يُتَوَقَّعُ أَنْ تَسْقُطَ أَمْطَارٌ غَزِيرَةٌ غَدًا، لِذَلِكَ تَنْصَحُ الشُّرْطَةُ السَّائِقِينَ بِالْحَذَرِ.
> 4. وَفِي الرِّيَاضَةِ، فَازَ فَرِيقُ الْمَدِينَةِ بِثَلَاثَةِ أَهْدَافٍ مُقَابِلَ هَدَفٍ. وَهَذِهِ نِهَايَةُ النَّشْرَةِ.

("This is City Radio, and this is the news. The council opened a new children's library yesterday; its director said entry is free. In the weather, heavy rain is expected tomorrow, so the police advise drivers to take care. In sport, the city team won by three goals to one. That is the end of the news.")

*B8.2, Quranic-track bulletin* (opening parts):
> 1. أَعْلَنَتْ لَجْنَةُ رُؤْيَةِ الْهِلَالِ مَسَاءَ الْيَوْمِ أَنَّ غَدًا هُوَ أَوَّلُ أَيَّامِ شَهْرِ رَمَضَانَ.
> 2. وَسَتُقَامُ صَلَاةُ التَّرَاوِيحِ فِي الْمَسَاجِدِ اللَّيْلَةَ بَعْدَ صَلَاةِ الْعِشَاءِ.

("The crescent-sighting committee announced this evening that tomorrow is the first day of Ramadan. The tarāwīḥ prayer will be held in the mosques tonight after the ʿishāʾ prayer.") The bulletin gives no date and names no country.

*B8.3, General model paragraph* (5 sentences; the `order` step in lesson 5):
> أَرَى أَنَّ الْقِرَاءَةَ فِي كِتَابٍ وَرَقِيٍّ أَفْضَلُ مِنَ الْقِرَاءَةِ عَلَى الشَّاشَةِ. أَوَّلًا، الْكِتَابُ الْوَرَقِيُّ لَا يُتْعِبُ الْعَيْنَيْنِ. ثَانِيًا، يَقُولُ كَثِيرٌ مِنَ الطُّلَّابِ إِنَّهُمْ يَتَذَكَّرُونَ مَا يَقْرَؤُونَهُ فِي الْكِتَابِ أَكْثَرَ. صَحِيحٌ أَنَّ الشَّاشَةَ أَسْهَلُ فِي السَّفَرِ، لَكِنَّ الْكِتَابَ لَا يَحْتَاجُ إِلَى كَهْرَبَاءَ. لِذَلِكَ أَنْصَحُ كُلَّ طَالِبٍ بِأَنْ يَقْرَأَ كِتَابًا وَرَقِيًّا كُلَّ أُسْبُوعٍ.

("I think reading a paper book is better than reading on a screen. First, a paper book does not tire the eyes. Second, many students say they remember what they read in a book better. It is true that a screen is easier when travelling, but a book needs no electricity. So I advise every student to read a paper book every week.")

The order has one right answer because of its signposts: أَرَى, أَوَّلًا, ثَانِيًا, صَحِيحٌ أَنَّ… لَكِنَّ, لِذَلِكَ.

*B8.3, Quranic-track model paragraph:*
> أَرَى أَنَّ مَسْجِدَنَا يَحْتَاجُ إِلَى مَكْتَبَةٍ لِلْأَطْفَالِ. أَوَّلًا، يَأْتِي الْأَطْفَالُ إِلَى الْمَسْجِدِ كُلَّ يَوْمٍ، وَلَا يَجِدُونَ كُتُبًا بِلُغَةٍ سَهْلَةٍ. ثَانِيًا، تُشَجِّعُ الْمَكْتَبَةُ الْأَطْفَالَ عَلَى قِرَاءَةِ قِصَصِ الْأَنْبِيَاءِ. صَحِيحٌ أَنَّ الْمَسْجِدَ صَغِيرٌ، لَكِنَّ رَفًّا وَاحِدًا يَكْفِي فِي الْبِدَايَةِ. لِذَلِكَ أَقْتَرِحُ أَنْ نَبْدَأَ بِرَفٍّ صَغِيرٍ هَذَا الشَّهْرَ.

("I think our mosque needs a library for children. First, children come to the mosque every day and find no books in easy language. Second, a library encourages children to read the stories of the prophets. It is true that the mosque is small, but one shelf is enough to begin with. So I suggest we start with a small shelf this month.")

### 5.4 Lessons: 8 per unit, 24 in all

Every unit follows the B13–B16 shape:
- lessons 1–3;
- a **checkpoint** (lesson 4);
- lessons 5–7;
- a **unit test** (lesson 8).

Every teaching lesson ends with a lesson check (a `quiz` of 3) and `complete`. Graded steps carry per-track `variants` (general / quranic / both). Quizzes stay verse-free; verses live in reading items and in variants. No object is tagged on more than 4 graded answers in one lesson, per track (the rule from M28-B13).

#### B8.1 — `b2-u4` Reading the News

All Arabic prompts are bare, as in `b1-u4`. Each lesson goes on QA's silent allow-list whole, with B13's reason ("bare text: hearing it would give the vowels away"). Reading items are heard once revealed.

| # | Lesson id | Title | What it teaches |
|---|---|---|---|
| 1 | `b2-news-headlines` | Reading a Headline | `gr:news-headline`. 6 headlines per track, read bare, then revealed. A `match` (headline ↔ meaning). A `choice` on which word names the event. A `choice` on whether it happened or is happening. Quranic: 78:1–5, a question, then the news it is about. |
| 2 | `b2-news-lead` | The First Sentence: Who, What, Where, When | The lead and the inverted pyramid. 2 reports per track. `choice` steps on who, what, where and when, from the lead alone. A `choice` on which paragraph adds a detail and which a quotation. |
| 3 | `b2-news-who-said` | Who Said It: قَالَ إِنَّ, أَكَّدَ أَنَّ | `gr:reported-speech`. A `cloze` (إِنَّ or أَنَّ after the verb). A `match` (verb ↔ meaning). A `choice` ("Who says entry is free?"). Quranic: 27:22 and 27:27 together, the report and its check. |
| 4 | `b2-news-checkpoint` | Checkpoint — Headlines, Leads and Sources | A short `explain`, then the checkpoint exam (§5.5). |
| 5 | `b2-news-fact-comment` | Fact, Claim or Comment | `gr:fact-comment`. A report and an opinion column on the same event. `choice` steps: fact, claim or comment? A `match` (marker ↔ what it signals). Quranic: 49:6. |
| 6 | `b2-news-argument` | Following an Article's Argument | An argued article per track. `choice` steps: the writer's position; the sentence that is an example, not a reason; the other side; the conclusion. Main point against detail. |
| 7 | `b2-news-whole-texts` | A Whole Report, a Whole Article | Both texts read end to end. `choice` steps: the best summary of three; the best headline; what ـهَا points back to; a word's meaning from its root and pattern (مُشَارِكُونَ from شَارَكَ). Quranic: 18:13, a narrated report. |
| 8 | `b2-news-unit-test` | Unit Test — Reading the News | §5.5. |

There is no `order` step in B8.1. Its items would be bare text, and audio after Check would read bare text aloud with guessed vowels.

#### B8.2 — `b2-u5` Broadcast & Extended Audio

As in `b1-u5`, nothing is on screen until the learner answers. Listening questions carry `transcript: true` (B14). The new `audioParts` (§6.2) lets one question play a whole bulletin. Each lesson ends with the read-along: the parts as reading items, vowelled, each heard on its own.

| # | Lesson id | Title | What it teaches |
|---|---|---|---|
| 1 | `b2-broadcast-bulletin` | A News Bulletin | `gr:broadcast-structure`. One 4-part bulletin per track, heard whole. `choice` steps: how many items, which came first, what will happen tomorrow. Quranic: the Ramadan bulletin, with 7:204. |
| 2 | `b2-broadcast-report` | A Report from the Scene | Who is speaking now, with one voice: the signposts (قَالَ أَحَدُ السُّكَّانِ, تَقُولُ الْمُعَلِّمَةُ, أَضَافَ). `choice` steps on who said what. Quranic: 46:29, they listened, then carried it to their people. |
| 3 | `b2-broadcast-narrated` | A Narrated Programme | `gr:extended-listening`. A 5-part programme per track (the date palm; the parts of a mosque). A first listen for the plan, then the details. A `match` (part ↔ what it is about). |
| 4 | `b2-broadcast-checkpoint` | Checkpoint — Bulletins, Reports and Programmes | §5.5. |
| 5 | `b2-broadcast-interview` | A Long Interview | The host's question words tell you what is coming (B14). Longer answers with reasons (لِأَنَّ, بِسَبَبِ, لِذَلِكَ). One interview per track. Quranic: 50:37. |
| 6 | `b2-broadcast-discussion` | A Discussion: Who Thinks What | `gr:speaker-stance`. A host and two guests. `choice` steps: what each guest thinks; how sure they are; the point the second guest grants. Quranic: 17:36 and 39:18. |
| 7 | `b2-broadcast-whole-programme` | A Whole Programme, Start to End | 6 parts: a bulletin, then a short discussion. Questions about the whole. A `listen-repeat` of one signpost line. Quranic: 20:13. |
| 8 | `b2-broadcast-unit-test` | Unit Test — Broadcast & Extended Audio | §5.5. |

#### B8.3 — `b2-u6` Argumentative Writing

Writing is checked through choices, gaps, tiles and ordering, as in `b1-u6` (§2). Every `cloze`, `build` and `order` with Arabic is heard after Check (`listenAfter`).

| # | Lesson id | Title | What it teaches |
|---|---|---|---|
| 1 | `b2-argument-position` | Taking a Position | `gr:argument-paragraph` (the position). A `choice` (which sentence is a position, which is a fact, which is a topic). A `cloze` (أَنَّ + noun after أَرَى, but أَنْ + verb after مِنَ الْأَفْضَلِ; `b2-u2`). A `build` of a position. Quranic: 33:70. |
| 2 | `b2-argument-reasons` | Reasons and Examples | لِأَنَّ, بِسَبَبِ + noun, أَوَّلًا / ثَانِيًا, بِالْإِضَافَةِ إِلَى ذَلِكَ, مَثَلًا. A `match` (position ↔ the reason that supports it). A `cloze` (the right link). A `choice` (reason or example?). |
| 3 | `b2-argument-other-side` | The Other Side, and Your Answer | `gr:concession`. A `cloze` (لَكِنَّ against لَكِنْ; فَإِنَّ). A `choice` (which answer to the other side is fair?). A `build`. Quranic: 16:125. |
| 4 | `b2-argument-checkpoint` | Checkpoint — Position, Reasons, the Other Side | §5.5. |
| 5 | `b2-argument-paragraph` | The Whole Paragraph | The model paragraph (§5.3) as a reading item. An `order` of its 5 sentences, heard as a sequence after Check (§6.3). A `choice` (the best conclusion). A `cloze`. |
| 6 | `b2-argument-formal` | A Formal Message That Asks for Something | `gr:formal-message`. Model messages (to a school's director; to the mosque committee, asking for the children's shelf). An `order` of the message's parts. `choice` steps on whether a line is formal. A `cloze`. Quranic: 17:53. |
| 7 | `b2-argument-summary-revise` | A Summary, and Checking Your Own Writing | Summarise a `b2-u4` article in two sentences: keep the position and the reasons, drop the examples and quotations. `choice`: the best summary. Then "find the slip": `choice` steps between a sentence and its corrected form (§5.4.1). |
| 8 | `b2-argument-unit-test` | Unit Test — Argumentative Writing | §5.5. |

**5.4.1 The slips** (lesson 7 and the unit test). The B2 can-do expects case control "with occasional slips", so the learner learns to find their own. Each item has one clear slip, of a kind the course has taught. Each is tagged with that kind's own object, at most 4 per object:
- the noun after إِنَّ or أَنَّ left in the nominative (`gr:inna-sisters`, `b1-u7`);
- كَانَ's predicate left in the nominative (`gr:kana`);
- the object (`gr:case-system`);
- a diptote after a preposition given a kasra (`gr:case-system`);
- an adjective that doesn't agree (`gr:naat`);
- أَنْ where أَنَّ is needed (`gr:mudari-mood`).

The wrong version must be plainly wrong in standard Arabic, with no reading in which it is acceptable. The AI-check pass checks each one, and a doubtful slip is a flag for the user.

### 5.5 Exams, at three levels

As in B13–B16:
- **Lesson check:** a `quiz` of 3 at the end of each teaching lesson.
- **Checkpoint** (lesson 4): an `explain`, a `quiz` of 8 and 2–3 steps with `variants`.
- **Unit test** (lesson 8): a `quiz` of 12, then 3–4 steps with `variants`, then a `match`. Two of the 12 questions use material not seen in the unit: a headline or report (B8.1), a broadcast (B8.2), a paragraph (B8.3).

B8.2's quiz questions use `audioParts` where they test a whole piece.

### 5.6 Nudges

None new.

### 5.7 Search terms

New entries in `content/search-terms.json`, edited as text in its inline-array format:
- `st:news` — "news", "headline", "newspaper", "article", "report", "journalism" → `gr:news-headline`, `b2-news-headlines`, `b2-news-lead`;
- `st:reported-speech` — "reported speech", "indirect speech", "according to", "quote", "quotation" → `gr:reported-speech`;
- `st:fact-opinion` — "fact", "opinion", "fact or opinion", "bias", "comment" → `gr:fact-comment`;
- `st:broadcast` — "broadcast", "radio", "news bulletin", "podcast", "documentary", "interview" → `gr:broadcast-structure`, `gr:extended-listening`, `b2-broadcast-bulletin`;
- `st:stance` — "discussion", "agree", "disagree", "point of view", "stance" → `gr:speaker-stance`. **Changed 2026-12-23 (B8.2 PR B):** "discussion" is here, not in `st:broadcast`, so it opens lesson 6, the discussion, first;
- `st:argument` — "argument", "argumentative", "persuasive", "thesis", "debate" → `gr:argument-paragraph`, `b2-argument-paragraph`;
- `st:concession` — "although", "even though", "despite", "concession" → `gr:concession`;
- `st:formal-letter` — "formal letter", "formal email", "letter of request" → `gr:formal-message`;
- `st:summary` — "summary", "summarize", "summarise" → `b2-argument-summary-revise`.

"essay" is added to `st:argument`, and kept in `st:writing-texts` so the B1 lessons still show. Each entry lands with its part's PR B. Search shows a not-yet-built target as "In development" until then.

## 6. Schema & engine

All changes are additive and opt-in.

### 6.1 B8.1 — none

Everything `b2-u4` needs already exists:
- B13's `vowelled` reading items and its letter-match check of `vowelled` against `unvowelled`;
- `choice`, `match` and `cloze` with `variants`;
- `quiz`.

### 6.2 B8.2 — `audioParts`: a broadcast heard whole

**The problem.** A bulletin or a discussion is 60–150 words, but one utterance must stay under about 25 words (§1). B14 played a story one part per question. That tests each part, but never the whole: "which item came first?" or "what did the second guest grant?".

**The option.** A listening question may carry `audioParts`: an array of 2–6 strings, each at most 30 words, in place of `audioText`. It works on a `choice` exercise (and its `variants`), a `practice-choice` step and a `quiz` question, since all three render through `renderMCQ()`.

When it is present, the 🔊 control becomes a sequence control, built by a new `buildAudioSequenceControl(parts, opts)`:
- **▶ Play all** plays the parts in order. It calls `playArabicAudio(part, { onend: next })` once per part, so each utterance stays short.
- A line shows **"Part 2 of 4"** while it plays.
- Each part has its own small button, to hear that part again.
- **■ Stop** ends the sequence.
- The existing 🐢 Slower control applies to every part.

With `transcript: true`, once the learner has answered, the transcript shows every part, each as its own paragraph.

**What it doesn't touch.** `buildAudioControl()`, `playArabicAudio()` and `speakText()` are not changed; the new control only calls `playArabicAudio()`. Questions without `audioParts` render exactly as now.

**Checks:**
- **Validator:**
  - `audioParts` needs 2–6 parts, each non-empty and at most 30 words;
  - a question may carry `audioParts` or `audioText`, not both;
  - `transcript` works with either;
  - verse text may be a part only whole: a verse is never split across parts.
- **QA:**
  - with `playArabicAudio()` stubbed to record calls and fire `onend` at once, Play all plays every part in order, and Stop ends it;
  - the part buttons are at least 44 px and meet contrast;
  - the M28-B10 all-units audio check accepts `audioParts` as audio;
  - QA's emphasis walk gets a `b2-u5` check: 8 lessons in order, the checkpoint's 8 questions, the unit test's 12, at least 3 read-along items per track, no Arabic shown before an answer, the transcript after it, and no raw ids in learner text.

### 6.3 B8.3 — a long `order` is heard as a sequence

B15's `order` with `listenAfter` plays all its items joined, after Check. Five argument sentences joined run to 40–60 words, past what one utterance can hold.

The change: when the joined text would be over 30 words, `listenAfter` plays the items one after another through B8.2's sequence control, in the right order. Shorter orders play as now.

The validator's 30-word lint already flags a long joined order, and it stops flagging it once the sequence takes over. QA: the order-listen check learns the sequence case.

Everything else `b2-u6` needs already exists:
- `cloze`, and word-order `build` with `listenAfter`;
- `order` with its validator (at least 3 unique items, no `acceptedOrders`);
- `match`, `choice`, `quiz`.

## 7. Invariants

- **Audio:** `buildAudioControl()` / `playArabicAudio()` behave exactly as now (M13/M15.5). The sequence control is a caller of `playArabicAudio()`, not a change to it.
- **No runtime fetch on the signed-out path.** No new asset is loaded; all text ships in `index.html`.
- **Schemas are additive.** `audioParts` is a new optional field; no existing field changes meaning.
- **Verses:** every verse user-checked, shown whole, in the learner script, never in tiles, gaps, `order` items, `label` targets or split across `audioParts`. Quizzes stay verse-free.
- **Graded answers:** at most 4 per object, per lesson, per track. Several right answers in one sitting each lengthen an object's review interval.
- **Honest audio:** the lessons say the voice is the device's own, as now.
- **Other lessons unchanged:** no existing lesson's rendering changes. Questions without the new option, and `order` steps under 30 words, render as now.
- **QA and a11y baseline:** `npm run content:check`, `npm run qa` and `node tools/a11y-audit.js` are clean after every PR. A new failure is fixed, never relaxed.

## 8. Acceptance criteria

For each unit:
- [ ] The unit is `available`, with 8 lessons in order, each `available`. The blurb is rewritten (§3), without "In development."
- [ ] No `fr` fields: new content is English only (M29 §4.12).
- [ ] The checkpoint has 8 questions and the unit test 12, with variants on every track.
- [ ] Each lesson's reading or read-along items give at least 3 per track.
- [ ] No object has more than 4 graded answers in one lesson, per track (build self-check).
- [ ] Every verse is in its §4.1 text, and the AI-check pass confirms its Arabic and its Sahih International English against quran.ai.
- [ ] Search finds the unit's new objects (§5.7).
- [ ] QA's walk of the unit passes on all three tracks, with headless screenshots at 375 px of a long bare prompt (B8.1), the sequence control (B8.2) and a sentence-tile `order` (B8.3).
- [ ] `content:check`, `qa` and the a11y audit are clean.

For the batch: B2 shows all six units available, and the roadmap row is ✅.

## 9. Build order (after approval)

1. **The user checks the verses** of §4.1. ✅ Done 2026-12-22, all 11 at once.
2. **B8.1 — `b2-u4`**, cut from `main`:
   - **PR A:** the blurb fix; `gr:news-headline` and `gr:reported-speech`; the B8.1 words and texts lessons 1–4 need; lessons 1–4 (with 78:1–5 reused, and 27:22 and 27:27); the unit `available`; the QA walk for lessons 1–4.
     - Built 2026-12-22. 19 words (`lex:nws-01`–`19`) and 36 texts: 13 headlines, three reports of three paragraphs (library, both tracks; park, general; Qur'an competition, Quranic), 10 reporting sentences, 2 leads for the lesson checks, and the two verses. Every news text has its bare `unvowelled` form.
     - `gr:news-headline` covers the lead too, keeping its id: "How a report opens: the headline and the lead". The lead's who and when questions are graded against the existing `gr:fail-maful` and `gr:maful-fihi`; where, what, and "which sentence comes first" against `gr:news-headline`. No object gets more than 4 graded answers in one lesson on one track.
     - Every news prompt is bare and silent, like b1-u4's, so the four lessons are on QA's silent list; reading items are heard after the reveal, and verses keep their marks and audio.
     - Verse English is Sahih International (§4), fetched through quran.ai on 2026-12-22, for 78:1–5, 27:22 and 27:27, in the reading items, the explanations and the texts; the b2-u4 QA walk checks the credit. Where an answer or an explanation names the place, it says Sheba (Sabaʾ), as the translation does.
     - QA: the harness's match clicker now centres each tile before tapping it. Two-line headline tiles push the grid past the viewport, and the sticky nav took the click. Search's "In development" example moves off `b2-u4`, now taught: the a11y audit's surface searches "editorials", and the M24.1 planned-content check searches "essays" (C1's `c1-u2`).
   - **PR B:** `gr:fact-comment`; lessons 5–8 (with 49:6 and 18:13); the B8.1 search terms; the full QA walk.
     - Built 2026-12-22. 18 words (`lex:nws-20`–`37`: the opinion markers فِي رَأْيِي, يَبْدُو أَنَّ, يَجِبُ أَنْ, لِلْأَسَفِ, أَعْتَقِدُ أَنَّ and رَائِع; the article words مَقَال, رَأْي, مَصْدَر, مَثَلًا, ثَانِيًا, صَحِيح, شَاشَة, وَرَقِيّ; and عَدَد, مُشَارِك, جَائِزَة, حَصَلَ عَلَى) and 38 texts. Lesson 5 has a column on the library and the park, and one on the Qur'an competition and the tajwīd circle, beside PR A's reports. Lesson 6 has the two argued articles (paper or screen; the children's class after maghrib), 7 sentences each. Lesson 7 has two new whole reports (the school's reading competition, both tracks; rain closes the schools, general) and PR A's tajwīd circle followed up (Quranic). Lesson 8 has a headline and a report not seen before (a new school; an old-book market).
     - Lesson 6 grades the position against `gr:fact-comment` (a position is a comment), the example against مَثَلًا, the other side against صَحِيح and the conclusion against لِذَلِكَ. Lesson 7 grades the summary and the headline against `gr:news-headline`, ـهَا against `gr:pointing-back` and مُشَارِكُونَ against `gr:active-participle`. No object gets more than 4 graded answers in one lesson on one track.
     - Verse English is Sahih International for 49:6 and 18:13, fetched through quran.ai on 2026-12-22, and the Arabic was checked again against quran.ai's imlaei text. Sahih renders 49:6's بِنَبَإٍ "with information" and 18:13's نَبَأَهُمْ "their story"; the explanations say so where they gloss نَبَأ as news.
     - A whole-article question (the unit test's "Follow the argument") puts about 70 bare words above its options. At 375 px that is about one and a half screens, and it reads well (§11). Reading items stay one paragraph each, under 30 words, so each is heard whole.
     - Search: "article" already belongs to `st:article` (the definite article), so `st:news` takes "news article" and "report" instead. عَدَد is glossed "number, count (of people or things)" in the expressions topic, so "numbers" still finds Counting 1-10 first (M24.1 §6).
     - QA: the b2-u4 walk now requires all 8 lessons in order, and the four new lessons join the silent list.
   - **AI check, then merge** (2026-12-22, under the new rule above):
     - Four wording flags, all fixed, and no wrong answer key:
       - "Both are sisters of إنّ" now reads "Both belong to إنّ and its sisters";
       - a lead's time comes straight after the doer, as every lead in the unit has it;
       - مُشَارِك's plural note now names the accusative and genitive (مُشَارِكِينَ);
       - a unit-test explanation no longer points to a sentence that comes two questions later.
     - The source checks:
       - every verse's English is Sahih International word for word;
       - every verse's Arabic has quran.ai's imlaei letters;
       - all 74 bare forms match their vowelled texts.
     - B8.1's French was removed, so the unit is English only.
     - ✅ Merged via #110 (PR A) and #111 (PR B) on 2026-12-22, after main's #114. On the merged result, `npm run qa` 283/283, `tools/a11y-audit.js` and `content:check` are clean.
3. **B8.2 — `b2-u5`**, from `main` once B8.1's PR B has merged:
   - **PR A:** `audioParts` and its validator and QA checks; `gr:broadcast-structure` and `gr:extended-listening`; lessons 1–4 (with 7:204 reused, and 46:29).
     - Built 2026-12-23. The engine (§6.2): `buildAudioSequenceControl()` sits beside `buildAudioControl()`, and `renderMCQ()` uses it for a question with `audioParts`. It has ▶ Play all, 🐢 Slower (every part at the slow rate), ■ Stop, a "Part 2 of 4" line and a button for each part. It only calls `playArabicAudio()`, so `buildAudioControl()`, `playArabicAudio()` and `speakText()` are unchanged. Each part starts from the last one's `onend`. A late `onend` after Stop, or after the control has left the page, plays nothing. If a voice never fires `onend`, each part's own button still plays (§11). After the answer, the transcript shows each part as its own paragraph.
     - The validator: `audioParts` is allowed only on a `choice` (and its variants), a `practice-choice` or a quiz question. It needs 2–6 Arabic parts of at most 30 words each. It can't be used with `audioText` or `translit`, since the read-along gives each part's transliteration. No part may be the prompt. A part that shares four words in a row with a verse must hold the whole verse. Every part here is at most 25 words (§5.3).
     - 25 words (`lex:brd-01`–`25`), more than §5.2's list. The signposts and the programme need words the lexicon didn't have: أَحَد / إِحْدَى, نِهَايَة, ثَالِثًا, شُكْرًا لِاسْتِمَاعِكُمْ, يُتَوَقَّعُ, عِيد, قِبْلَة, وَقَفَ, صَنَعَ, حُلْو.
     - 26 texts (2 bulletins of 4 parts, 2 reports of 4, 2 programmes of 5) and 46:29. The lesson checks and the checkpoint have their own short pieces.
     - Changes from §5.3's sample bulletin:
       - part 3 closes the schools instead of the police advising drivers (نَصَحَ, سَائِق and حَذَر are not in the lexicon);
       - the score has no مُقَابِلَ;
       - the tarāwīḥ part has no "after ʿishāʾ" (there is no word for the prayer);
       - the Quranic bulletin opens with the station and ends with local news, so it has 4 parts like the General one.
     - Grading: each listening question is graded against what it tests (`gr:broadcast-structure`, `gr:extended-listening`, `gr:reported-speech`, أَضَافَ, a word). No object gets more than 4 graded answers in one lesson on one track.
     - Verses:
       - 7:204 (reused) is in lesson 1: a question, the read-along and the explain step;
       - 46:29 (new) is in lesson 2. It was fetched through quran.ai on 2026-12-23, and its letters match the imlaei text;
       - both are in Sahih International's English, word for word, with the credit.
     - QA:
       - the sequence control, with the audio stubbed: Play all, Slower, one part, Stop, a control taken off the page, and the transcript;
       - the bulletin in the lesson itself;
       - the M28-B10 audio check accepts `audioParts`;
       - the `b2-u5` walk on all three tracks.
       - Search's "a word with no lesson" check (M24.1) moves from مِحْرَاب, which lesson 3 now teaches, to فَجْر.
     - The a11y audit has two lesson surfaces: a bulletin mid-play, and the same question answered.
     - There are headless screenshots at 375 px (§8) of the control playing and of the answered question.
   - ✅ PR A merged via #117 on 2026-12-23. On it, `npm run qa` 292/292, `tools/a11y-audit.js` and `content:check` are clean.
   - **PR B:** `gr:speaker-stance`; lessons 5–8 (with 50:37, 17:36, 39:18 reused, and 20:13); search terms.
     - Built 2026-12-23. 15 words (`lex:brd-26`–`40`): ضَيْف, بِسَبَبِ, حَفِظَ, وَافَقَ, ضِدَّ, بِالتَّأْكِيدِ, لَا شَكَّ أَنَّ, رُبَّمَا, قَدْ, نِقَاش, عُطْلَة, فَقَطْ, حَلّ, شَرَحَ and بَعْض. Existing words are reused (مُقَابَلَة, رَأْي, صَحِيح, لِأَنَّ, لِذَلِكَ, لٰكِنَّ, the question words).
     - 32 texts and two new verses besides 50:37:
       - two interviews of 5 parts: the director of the children's library (General) and the teacher of the children's Qur'an circle (Quranic);
       - two discussions of 5 parts, a host and two guests: homework at the weekend (General), and Arabic only in the children's circle (Quranic);
       - two whole programmes of 6 parts, the news and then a short discussion: the new park (General) and the tajwīd circle for adults (Quranic).
       - The lesson checks and the unit test have their own short pieces. Two of the unit test's 12 questions are on a bulletin not heard in the unit (an old-book market by the university).
     - Changes from §5.4: the Qur'an circle meets after ʿaṣr, because the lexicon has no word for maghrib. "discussion" moved to `st:stance` (§5.7).
     - `gr:speaker-stance` covers for or against, how sure, granting a point (the view after لٰكِنَّ, or the light لَكِنْ before a verb), a reported view (يَقُولُ بَعْضُ النَّاسِ إِنَّ…) and the host naming each guest.
     - Lesson 7 has a `listen-repeat` of وَالْآنَ إِلَى النِّقَاشِ. The unit test has 12 questions, then an interview, a discussion, one more piece and a match. The quizzes are verse-free.
     - The right answer is written in rotated positions (24 / 26 / 25 of 75 questions), because lesson options used to be shown in the order written. Since the MCQ shuffle fix (2026-12-23, `claude/mcq-option-shuffle`), `renderMCQ` shows them in a random order, so the written order no longer reaches the learner. The option data keeps its order.
     - Verses:
       - 50:37 (new) is in lesson 5, 17:36 (new) in lessons 6 and 8, and 20:13 (new) in lesson 7. 39:18 is reused in lesson 6's explain step and read-along.
       - All four were fetched through quran.ai on 2026-12-23, and their letters match the imlaei text.
       - Each is in Sahih International's English, word for word, with the credit.
     - QA: the `b2-u5` walk covers all 8 lessons on all three tracks, the checkpoint's 8 questions, the unit test's 12, the programme's 6 parts and its listen-repeat. Search's top-result table adds "radio", "interview", "discussion" and "agree".
     - There are headless screenshots at 375 px (§8) of the discussion's first question, before and after the answer, and of the unit test's unseen bulletin.
   - ✅ PR B merged via #118 on 2026-12-23. On it, `npm run qa` 296/296, `tools/a11y-audit.js` and `content:check` are clean. B8.2 is done.
4. **B8.3 — `b2-u6`**, after B8.2:
   - **PR A:** the long-`order` sequence; `gr:argument-paragraph` and `gr:concession`; lessons 1–4 (with 33:70 and 16:125).
     - Built 2026-12-23, from `main` after #119 (lesson options now shuffle on every render, so the right answer is written first again).
     - The engine (§6.3): once an `order` with `listenAfter` is checked, a joined text of over 30 words plays item after item through B8.2's sequence control, in the right order, with ▶ Play all, 🐢 Slower, ■ Stop and a button for each sentence. A shorter order keeps its one Listen control. `buildAudioControl()`, `playArabicAudio()` and `speakText()` are unchanged. The validator now holds each item of a heard order to at most 30 words. (The 30-word lint named in §6.3 only ever read `audioText`, so it had nothing to stop flagging.)
     - 12 words (`lex:arg-01`–`12`): أَرَى أَنَّ, أَفْضَل, سَبَب, مِثَال, بِالْإِضَافَةِ إِلَى, مُفِيد, صِحَّة, عَلَى الرَّغْمِ مِنْ, غَيْرَ أَنَّ, مَرَّة, مَشْي and آيَة. فَائِدَة, مُشْكِلَة, اقْتَرَحَ, نَصَحَ and the formal-message words wait for PR B, which uses them. Existing words are reused (لِأَنَّ, بِسَبَبِ, أَوَّلًا, ثَانِيًا, مَثَلًا, صَحِيح, لٰكِنَّ, لَكِنْ, لِذَلِكَ, بَعْض).
     - 22 texts and the two verses. The General track argues for walking to school; the Quranic track, for memorising a little every day. Each lesson has positions, facts and topics (lesson 1), reasons and examples (lesson 2), or the other side granted and answered (lesson 3).
     - Lesson 1 grades the position against `gr:argument-paragraph` and `gr:fact-comment` (a position is a comment), أَنَّ after أَرَى and أَنْ after مِنَ الْأَفْضَلِ against their words. Lesson 2's match pairs a position with the reason that supports it. Lesson 3 grades لٰكِنَّ (before a noun in the accusative) against the light لَكِنْ (before a verb), and فَإِنَّ. The checkpoint ends with an `order` of a 5-sentence paragraph per track (36 and 40 words), so it is heard as a sequence. No object gets more than 4 graded answers in one lesson on one track.
     - Verses: 33:70 is in lesson 1 and 16:125 in lesson 3, in the read-along and the explain step. Both were fetched through quran.ai on 2026-12-23, their letters match the imlaei text, and their English is Sahih International, word for word, with the credit. The quizzes are verse-free.
     - QA: the `b2-u6` walk covers lessons 1–4 on all three tracks (the order, the lesson checks, the read-alongs, every writing step heard after Check, no raw ids and no `fr`), and the checkpoint's paragraph is checked in the lesson itself: silent before Check, then a sequence control that plays each sentence in the right order, even after a wrong order.
   - ✅ PR A merged via #120 on 2026-12-23. On it, `npm run qa` 305/305, `tools/a11y-audit.js` and `content:check` are clean.
   - **PR B:** `gr:formal-message`; lessons 5–8 (with 17:53); the slips; search terms.
     - Built 2026-12-23, from `main` after #120.
     - 20 words (`lex:arg-13`–`32`): فَائِدَة, مُشْكِلَة, اقْتَرَحَ, نَصَحَ, فِي الْخِتَامِ; the formal-message words سَيِّد, مُحْتَرَم, تَحِيَّة, بِخُصُوصِ and the close وَتَفَضَّلُوا بِقَبُولِ فَائِقِ الِاحْتِرَامِ; the model paragraphs' رَفّ, كَهْرَبَاء, أَتْعَبَ, كَفَى, بِدَايَة, شَجَّعَ, نَبِيّ, احْتَاجَ إِلَى; and خَطَأ, مُلَخَّص.
     - 28 texts and 17:53. The two model paragraphs are §5.3's, with three changes: no word for travel (سَفَر is not in the lexicon), so the General paragraph's other side is "a screen holds many books"; يَذْهَبُ for يَأْتِي (أَتَى is not in the lexicon either); and لٰكِنَّ with its small alif, as the learner script writes it. Two formal messages, of six parts each: to the school's director (open the library after lessons) and to the mosque committee (start a shelf for the children). Two summaries of `b2-u4`'s lesson-6 articles, each with the example it leaves out.
     - Lesson 5 puts the model paragraph in order (52 and 46 words, heard as a sequence), with the best conclusion and the advice and suggestion verbs. Lesson 6 puts the message in order (38 and 31 words, heard as a sequence), with "formal or not?", "which part is it?" and الْمُحْتَرَم's agreement. Lesson 7 has the best summary and two "find the slip" steps per track. The unit test has 12 questions, two of them on a paragraph not seen before (22 words, so one Listen control), then a slip, a gap, a line to build, and the signposts matched to their jobs.
     - The slips (§5.4.1): the noun after أَنَّ or إِنَّ (`gr:inna-sisters`), كَانَ's predicate (`gr:kana`), the object and a diptote after a preposition (عَنْ فَوَائِدَ, عَنْ أَنْبِيَاءَ; `gr:case-system`), an adjective that doesn't agree (`gr:naat`), and the verb after أَنْ (`gr:mudari-mood`). "أَنْ where أَنَّ is needed" became a slip on the verb after أَنْ (أَنْ نَقْرَأُ), with أَنَّ نَقْرَأَ as a wrong correction, because أَنْ before a noun can be read as the light أَنْ of classical Arabic.
     - Search (§5.7): `st:argument`, `st:concession`, `st:formal-letter` and `st:summary`. A term can belong to one entry only, so "essay" stays with `st:writing-texts`, which now also leads to `b2-argument-paragraph`.
     - 17:53 is in lesson 6, in the read-along and the explain step. It was fetched through quran.ai on 2026-12-23, its letters match the imlaei text after the learner-script rules (here, no assimilation shadda across words: وَقُلْ لِعِبَادِي, عَدُوًّا مُبِينًا), and its English is Sahih International, word for word, with the credit.
     - QA: the `b2-u6` walk covers all 8 lessons on all three tracks (every order over 30 words, the unit test's 12 questions), and the search table has "persuasive", "although", "formal letter" and "summary".
     - The AI check made eight fixes, with no wrong answer key. The one that reached back into PR A: lessons 1 and 3 had framed 33:70 and 16:125 in the course's own words, and now read "From the Qur'an:" with Sahih International's words only. The others replaced distractors and slip corrections that had an acceptable reading, kept a summary as faithful as its article, and shortened one choice's audio to under 30 words.
   - ✅ PR B merged via #121 on 2026-12-23. On it, `npm run qa` 309/309, `tools/a11y-audit.js` and `content:check` are clean. B8.3 is done.
5. **Close-out:** the ROADMAP row and this doc's status, as in #105 and #108. ✅ Written 2026-12-23, after #121: M28-B8 is done. `b2-u4`, `b2-u5` and `b2-u6` have 8 lessons each (24 in all), B2 is built in full, and CLAUDE.md's "What is built" reads 28 units and 164 lessons.

Each PR is pushed and opened only when the user asks, and the user merges it. Each PR lists its AI-check results and flags; the user steps in only on a flag.

## 10. Decisions to confirm

1. **One scope, three parts, built one unit at a time, `b2-u4` → `b2-u5` → `b2-u6`.** *Recommended.* Alternatives:
   - three separate scope docs;
   - the M28-B5 way: one lesson per unit first, expanded later.
2. **8 lessons per unit**, as every B1 unit now has. *Recommended.* The alternative is 6 per unit, with no separate checkpoint.
3. **Texts written for the course:** no real places, people, organisations or statistics; generic places; invented names only where needed. *Recommended.*
4. **Numbers as words, at most about 3 per text, no digits.** *Recommended:* the device voice reads digits unpredictably (M28-B10's `a2-telling-time` entry). Digits in print are a known gap.
5. **Verses:** the 11 core verses of §4.1. *Recommended.* 2:111 is an extra, not recommended (§4.1).
6. **Verses in `b2-u4` are shown vowelled**, as in the muṣḥaf, not bare. *Recommended:* the bare reading here is news prose, and `b1-u4` already practised bare familiar verses.
7. **`audioParts` (§6.2).** *Recommended.* Without it, `b2-u5` can only test one part at a time, as `b1-u5` does, and can't test following a whole broadcast.
8. **One voice, with speakers named in the audio.** *Recommended.* Changing the voice's pitch per speaker is out: Arabic voices differ by device, and it would change `speakText()`.
9. **Islamic-track texts:** events and practice in a community only; no rulings, no hadith quotations, no history beyond the uncontroversial (the parts of a mosque, not a mosque's founding). *Recommended.*
10. **No typed writing.** *Recommended:* it stays its own engine milestone, as M28-B15 decided. The alternative is a self-assessed "write, then compare with a model" step.
11. **Prerequisites unchanged** (`b1-u4`, `b1-u5`, `b1-u6`). *Recommended.* Passive and إِنَّ forms carry a note where they appear. Adding `b2-u2` would lock the units behind it.
12. **Weak, doubled and hamzated roots allowed as words**, in the forms `b2-u3` taught or as plain vocabulary, never drilled beyond `b2-u3`. *Recommended.*
13. **Texts drafted in each part's PR A; the user checks the Arabic and the French after merge.** *Recommended*, as in B13–B16. The §5.3 samples set the register now. **Changed 2026-12-22:** the AI-check pipeline replaces the user's check, and there is no French.
14. **The slips (§5.4.1)** as `choice` steps between a sentence and its corrected form. *Recommended.* The alternative, a `label` step that marks the wrong word, would need a new tile set.

## 11. Risks

- **The sequence can stall.** Some browsers, Chrome among them, sometimes don't fire a long utterance's `onend`. If that happens, the sequence stops after a part. Two things limit this: parts are short (at most 30 words), and every part has its own button, so the learner can go on by hand. QA can't hear real speech; it checks the sequence with a stub. The build checks it by ear on desktop Chrome and on Android.
- **Long bare prompts on a phone.** A whole-article question puts up to about 100 bare words above its options. Headless screenshots at 375 px are checked at build. If it reads badly, the question quotes only the paragraph it is about.
- **Size.** 24 lessons, about 70 words and about 100 texts, in 6 PRs. QA grows by about 30 checks (269 today), and a full run already takes about 17 minutes. Each PR runs it in the background.
- **News register load.** News words come fast. Hence the limit of about 8 new words per text, and the reuse of B1 words in every text.
- **Opinion in model texts.** A model argument takes a side. Topics are kept low-stakes (paper or screen, homework, a library shelf), and the lessons say the point is how the argument is built, not which side is right.
- **Slips that aren't wrong.** A "wrong" sentence that some grammarians accept would mislead. Each slip uses a rule the course already teaches, and the AI-check pass checks each one; a doubtful slip is a flag for the user.
- **Sensitivity on the Islamic track.** A Ramadan announcement or a lesson in the mosque must not read as a ruling. Hence decision 9, and an AI-check flag for any line that could read as a ruling.
