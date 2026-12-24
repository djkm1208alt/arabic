# General Arabic: register and domains

**Status:** proposed with M28-B17 ([m28b17_general_arabic_register_scope.md](m28b17_general_arabic_register_scope.md)), 2026-12-24; it becomes policy when that batch merges. The audit and the rewrite plan are in [docs/general-arabic-register-audit.md](docs/general-arabic-register-audit.md).
**Applies to:** every General Arabic string a learner meets, from A0 to C2. That means every text, lexeme example, data lesson and hand-authored catalog lesson whose `emphasisTag` is `general` or `both` (or absent), and every `variants.general` / `variants.both` of an exercise.
**Does not apply to:** the Quranic track (`emphasisTag: "quranic"`, `variants.quranic`, `txt:quran-*`), or to verse text and verse meanings. Those keep the rules in CLAUDE.md ("Content provenance"): canonical text through quran.ai, meanings quoted word for word from the named quran.com translation. Nothing here changes a verse.
**Language:** English only for now. M29 translations key on the English text (`m29_learners_language_scope.md` §4.3), so §9 sets rules for that text.
**Machine-readable half:** `tools/register-policy.json`, read by `tools/register-lint.js`. That linter runs inside `npm run content:check` and `npm run qa`.

---

## 1. Why this exists

The grammar progression from A0 to B2 works. The examples it is taught through do not. Measured on main at fe0fe11 (`node tools/register-lint.js --report`), one cluster of nouns (school, student, teacher, book, house, library, homework, football) is in **40% of A1, 44% of A2, 34% of B1 and 39% of B2** General sentences. About half of all A1 and B1 sentences (and two in five at A2 and B2) touch none of the ten adult domains in §3: no work, money, health, transport or any other part of an adult's week. Some sentences are not natural MSA at all: السَّيَّارَةُ سَهْلَةٌ فِي الْمَطَرِ ("the car is easy in the rain"), الْمَرْأَةُ كَبِيرَةٌ glossed as "the woman was old", الْبِنْتُ كَبِيرَةٌ glossed as "the girl is big".

The learner we build for is an adult with general interests: someone who commutes, works, pays bills, sees a doctor, reads the news and travels. The app is not on the Play Store yet, so no learner has progress or a mistake history to migrate. This is the cheapest moment to fix the examples, before launch and before M29 multiplies every English string into other languages.

## 2. Two separate axes: grammar level and topic maturity

A CEFR level says **which structures** a learner can handle. It says nothing about **what the sentence is about**. The course has treated "A1" as if it meant "about a child's day". This policy separates the two:

| Axis | Set by | A1 example | B2 example |
|---|---|---|---|
| Grammar level | the unit's grammar targets (`objectives`, `gr:*`) | a nominal sentence: topic + comment | a conditional, a passive, a ḥāl |
| Topic maturity | always adult, at every level | الْقِطَارُ مُتَأَخِّرٌ *The train is late.* | لَوْ وَصَلَ الْقِطَارُ فِي مَوْعِدِهِ، لَحَضَرْتُ الِاجْتِمَاعَ *If the train had arrived on time, I would have attended the meeting.* |

The rules that follow from this:

1. **The grammar target never changes in a rewrite.** A sentence that practises the nominal sentence stays a nominal sentence; one that practises an iḍāfa stays an iḍāfa with the same case endings, the same number of words wherever a build or word-order exercise depends on it, and the same answer-key shape. Only the nouns, verbs and situation change.
2. **Simple grammar is not a reason for a childish topic.** الْقِطَارُ مُتَأَخِّرٌ is exactly as simple as الْوَلَدُ سَعِيدٌ.
3. **Vocabulary still follows the leveled lexicon.** A1 sentences use A0–A1 lexemes (or a new lexeme added at A1, glossed and checked like every other). The 10 domains already have A0–A1 words in the lexicon (§3), so adult topics do not need advanced words.
4. **Each level reads as an adult's life at that level of language.** A0–A1: one's own day (commuting, the office, the pharmacy, prices). A2: errands and arrangements (booking, paying, delays, appointments). B1: accounts of events, opinions, plans. B2: the news, public services, arguments about how a city or a workplace should run.

## 3. The ten domains and how they rotate

| Key | Domain | What belongs here |
|---|---|---|
| `work` | Work and careers | the office, colleagues, meetings, shifts, salaries, projects, job applications |
| `tech` | Technology and communication | phones, messages, email, apps, passwords, charging, the internet going down |
| `transport` | Transport and getting around | trains, buses, taxis, stations, tickets, delays, traffic, driving |
| `services` | City services | the bank, the pharmacy, the post office, the city council, bills, forms, repairs, the police |
| `health` | Health | the doctor, appointments, medicine, pain, sleep, exercise, check-ups |
| `money` | Money and shopping | prices, paying, cash and cards, discounts, rent, budgets, saving |
| `travel` | Travel | hotels, bookings, passports, visas, airports, maps, museums |
| `environment` | Environment and weather | weather, temperature, rain, rubbish and recycling, water, energy, pollution |
| `civic` | Media and civic life | news, newspapers, radio, announcements, ministries, laws, volunteering, opinion |
| `culture` | Culture and self-learning | languages, courses, talks, books *as culture* (a novel, a book fair), films, music, museums, hobbies |

The home and family are not banned: a learner talks about where they live and who they live with. They are one setting among many, not the default for every sentence.

**Rotation rules** (checked by `register-lint`; thresholds in `register-policy.json` → `rotation`):

- **Lesson:** a lesson with 8 or more General sentences of 3+ words touches **at least 2** domains, and **no one domain is in more than half** of its sentences. (A lesson whose subject *is* a domain, such as "prices" or "telling the time", may sit in that domain; it should still vary the situation: a pharmacy price, a train fare, a hotel bill.)
- **Unit:** a unit with 24 or more such sentences touches **at least 4** domains.
- **Level:** every level from A1 up touches all 10 domains.
- **Generators** pick each new sentence's domain from the **least-used domains at that level** (the report's coverage table shows the counts), not from whichever noun comes to mind first.

## 4. The overused cluster: denylist and caps

The **school / home / football cluster** (`register-policy.json` → `cliche.lemmas`):

مَدْرَسَة (school), طَالِب (student), مُعَلِّم (teacher), وَاجِب (homework), اِمْتِحَان (exam), كِتَاب / الْكُتُب (book, the books), قَلَم (pen), دَفْتَر (notebook), بَيْت / مَنْزِل (house, home), مَكْتَبَة (library), كُرَة (ball, football), مَلْعَب (pitch), مُبَارَاة (match), لَاعِب (player).

**Caps**, as a share of a level's unique General sentences of two or more words:

| What | Cap | Aspiration |
|---|---|---|
| Sentences with any cluster word | **10%** | 5% from B1 up |
| Sentences with one given cluster word | 3% | — |
| Children's-book markers (§5) | 2% | — |
| One "watch" word (دَرْس، طَقْس، حَدِيقَة، بَاب، كَبِير، جَدِيد، جَمِيل) | 5% | — |

**How the cap is enforced: a ratchet.** `register-policy.json` → `ratchet.levels` holds a ceiling per level. A level that has been rewritten sits at the 10% cap; a level that has not yet been rewritten sits at its measured share and may only go down. Going over a ceiling is a **hard error**: `npm run content:check`, `npm run content:write` and `npm run qa` fail. Lower a ceiling in the same PR as the batch that earns it; never raise one.

**Exemptions:**

- A lexeme's example sentence may use the lexeme's own word (the example for مَدْرَسَة says مَدْرَسَة, the example for لَعِبَ says لَعِبَ). Any *other* cluster word or children's-book marker in it still counts.
- The French `fr` copies still sitting in some lesson files are not measured: French was dropped on 2026-12-22 and no learner sees them.
- **Qur'an text is never measured**, wherever it is quoted. A verse in a General or "both" lesson, and an exercise built on one, is left out whole, and any run of three or more words from a `txt:quran-*` text is taken out of a mixed sentence before the rest is counted. The Quranic track and its verses are not rewritten under this policy.
- Single words and two-word vocabulary drills at A0 are measured but carry the A0 ceiling, since A0 teaches sounds and first words, not situations.
- Nothing else is exempt. A lesson on "places in the city" that lists a school among a pharmacy, a station and a bank is fine; a lesson where every sentence is set in a school is not.

## 5. Register: adult MSA, not a children's book

Adult General Arabic:

- **People are adults with roles:** a colleague (زَمِيل), a passenger (رَاكِب), a doctor, a resident of the neighbourhood (سَاكِن), a manager, a customer, a nurse, a neighbour. Not "the boy" and "the girl" as the default topic.
- **Situations have a purpose:** the train is late *so* I take a taxi; the pharmacy closes at nine; the bill is due on Sunday. Not "the house is big. the book is new. the girl is happy."
- **Children appear as part of adults' lives** (a parent books a vaccination, a colleague's daughter starts university), not as the narrator.
- **No toys, sweets, cats, "mummy", playing ball**: these are the `childish` markers in `register-policy.json`. Each hit is a warning; the level share is capped (§4) and ratcheted.
- **No slogans or morals** (الْعِلْمُ نُورٌ as a reading sentence, "reading is useful for students").
- **Realistic numbers:** a coffee costs 12 riyals, not 500; a train leaves at 7:40, not "at the hour".
- **Civic content stays neutral:** a council announces road works, a ministry opens registration. No parties, no politicians by name, no contested claims. Religious practice belongs to the Quranic and `both` tracks; a mosque may be a landmark on a General map, not a filler noun.
- **Names:** adult names from across the Arabic-speaking world (سَلْمَى، كَرِيم، رِيم، يُوسُف، لَيْلَى، عُمَر), used sparingly; most sentences need no name.
- **Formality:** written standard, not speech. No colloquialisms (the M20 linter already blocks them) and no spoken calques (§6).

## 6. Collocations: natural MSA, not English in Arabic letters

A sentence can be grammatical and still wrong, because the words do not go together in Arabic. These rules are in `register-policy.json` → `collocations.rules`. **Hard** rules fail the build in General Arabic content (a reviewed exception goes in `content/_lint-allow.json` under rule `colloc`, with its reason). **Soft** rules are warnings the AI check must read and decide on.

| Rule | | Not this | This |
|---|---|---|---|
| C1 | hard | الْبَيْتُ سَعِيدٌ (a thing with a human emotion) | الْبَيْتُ هَادِئٌ / نَحْنُ سُعَدَاءُ فِي الْبَيْتِ |
| C2 | hard | السَّيَّارَةُ سَهْلَةٌ فِي الْمَطَرِ (an object that is "easy") | السَّيَّارَةُ أَنْسَبُ فِي الْمَطَرِ / التَّنَقُّلُ بِالسَّيَّارَةِ أَسْهَلُ فِي الْمَطَرِ |
| C3 | hard | عَمِلْتُ خَطَأً ("made a mistake") | اِرْتَكَبْتُ خَطَأً / أَخْطَأْتُ |
| C4 | hard | أَعْطَى مُحَاضَرَةً ("gave a lecture") | أَلْقَى مُحَاضَرَةً |
| C5 | hard | اِدْفَعِ انْتِبَاهًا ("pay attention") | اِنْتَبِهْ إِلَى… / أَوْلِ الْأَمْرَ اهْتِمَامًا |
| C6 | hard | أَخَذَ الِاجْتِمَاعُ مَكَانًا ("took place") | عُقِدَ الِاجْتِمَاعُ / جَرَى الْحَفْلُ |
| C7 | hard | أَمْسَكْتُ الْقِطَارَ ("caught the train") | لَحِقْتُ بِالْقِطَارِ / فَاتَنِي الْقِطَارُ |
| C8 | hard | صَنَعْتُ أَصْدِقَاءَ ("made friends") | تَعَرَّفْتُ إِلَى زُمَلَاءَ / كَوَّنْتُ صَدَاقَاتٍ |
| C9 | hard | يَقَعُ الْمَطَرُ ("rain falls") | يَنْزِلُ الْمَطَرُ / تَهْطِلُ الْأَمْطَارُ |
| C10 | hard | دَرَجَةُ الْحَرَارَةِ حَارَّةٌ | دَرَجَةُ الْحَرَارَةِ مُرْتَفِعَةٌ / مُنْخَفِضَةٌ |
| C11 | hard | الْمُرُورُ ثَقِيلٌ ("heavy traffic") | الطَّرِيقُ مُزْدَحِمٌ / هُنَاكَ ازْدِحَامٌ |
| C12 | soft | الْمَرْأَةُ كَبِيرَةٌ meant as "old" | الْمَرْأَةُ كَبِيرَةٌ فِي السِّنِّ / مُسِنَّةٌ |
| C13 | soft | أَخَذَ صُورَةً / أَخَذَ قَرَارًا | اِلْتَقَطَ صُورَةً / اِتَّخَذَ قَرَارًا |
| C14 | soft | فَتَحْتُ التِّلْفَازَ / أَغْلَقْتُ الضَّوْءَ | شَغَّلْتُ التِّلْفَازَ / أَطْفَأْتُ الضَّوْءَ |
| C15 | soft | السِّعْرُ كَبِيرٌ | السِّعْرُ مُرْتَفِعٌ / الْأَسْعَارُ مُنْخَفِضَةٌ |
| C16 | soft | مَطَرٌ قَوِيٌّ | أَمْطَارٌ غَزِيرَةٌ (wind is قَوِيّ: رِيَاحٌ قَوِيَّةٌ) |

The principles behind the list, for the cases it does not name:

- **Emotions are for people.** Places are هَادِئ، مُرِيح، مُزْدَحِم، نَظِيف، بَعِيد.
- **"Easy" and "hard" describe tasks, not objects.** Name the task: الْقِيَادَة، الْوُصُول، الِاسْتِعْمَال.
- **Light verbs are where English leaks in.** Before writing أَخَذَ / أَعْطَى / عَمِلَ / فَعَلَ / صَنَعَ + noun, check the noun's usual verb: اِتَّخَذَ قَرَارًا، أَلْقَى كَلِمَةً، اِرْتَكَبَ خَطَأً، أَجْرَى فَحْصًا، عَقَدَ اجْتِمَاعًا، قَدَّمَ طَلَبًا.
- **Size words are not age words, price words or amount words.** كَبِير فِي السِّنِّ for age; مُرْتَفِع / مُنْخَفِض for prices, temperatures and rates; غَزِير for rain.
- **Prefer the collocation a newspaper would print.** When unsure, look for the phrase in a news corpus (§7) before using it.

## 7. Frequency lists: choosing adult MSA lemmas

The lexeme schema already has an optional `frequencyRank` (M28 §4.3). Use frequency to choose *which* adult words to teach first, never to choose topics: the topic comes from the domain rotation, the word from the frequency list.

**Sources to use, in this order:**

1. **A written-MSA list built from news and web text**, such as the Leipzig Corpora Collection's Arabic news, web and Wikipedia corpora, or the CAMeL Lab Arabic Frequency Lists (MSA). These reflect the written standard the course teaches.
2. **A subtitle-based list (SUBTLEX-style)**, such as one built from Arabic subtitles. It is the best proxy for everyday spoken-standard words (يَنْتَظِر، مَوْعِد، تَأَخَّرَ), but subtitles mix in dialect, so use it only to confirm a word the written list already has.
3. **The app's own lexicon** (`content/lexemes.json`), so new words build on known ones.

**How to read a list:**

- **Rank lemmas, not surface forms.** الْقِطَارُ، قِطَارًا، بِالْقِطَارِ are one lemma. Lemmatise at dev time (CAMeL Tools, Farasa or by hand for short lists). No lemmatiser is ever shipped or fetched by the app.
- **Drop function words and fragments** (في، من، و) before counting ranks.
- **Expect news bias.** News lists over-rank politics (رَئِيس، وَزِير، حُكُومَة) and under-rank daily life (صَيْدَلِيَّة، فَاتُورَة). Do not let rank alone push civic words down to A1.
- **Bands as a guide:** A1–A2 new words from roughly the top 2,000 lemmas, B1 from the top 5,000, B2 from the top 10,000, always inside one of the ten domains. A word outside its band needs a reason in its lexeme `notes` (an A1 word everyone needs on day one, such as صَيْدَلِيَّة, can come early).
- **Licences:** check each list's licence when it is downloaded. Store only what the course derives (a lemma's rank and the list's name and version in `frequencyRank` and `notes`), never corpus text, in the repository. A share-alike list's ranks carry its licence: note it in the lexeme notes or a `docs/` source file.

## 8. How a batch applies this (generator and AI check)

The lesson batches are written by one-off generator scripts (M28-B9 to B8 kept them in the session scratchpad). Every batch generator, and every hand edit, follows this order:

1. **Plan the domains.** Run `node tools/register-lint.js --report`, read the level's coverage row, and assign each new lesson's sentences to the least-used domains (§3). Draw words from the seed lexicon (§10) and the leveled lexicon.
2. **Write the sentences** to the unit's grammar target, in adult situations (§2, §5), with natural collocations (§6).
   - **Change a sentence everywhere it is quoted.** A rewritten sentence is often an anchor that later units quote ("From b1-u2: …"): its text, every lesson copy (the label step's `sentenceHtml` with its `<mark>`, the `audioText`, quiz options), each copy's `translit` and `english`, and any explanation or grammar rule that names its words all change in the same batch. Keep the case structure a grammar step teaches: swap a noun for one that takes the same endings (a definite broken plural for الطُّلَّابُ, not a sound plural in ـُونَ).
   - **Keep the word count** of a text that a build step tiles, and the text's `parse` words in step with its new wording.
3. **Check before writing to the repo.** A Node generator can call the linter directly:

   ```js
   const { registerLint, buildCorpus } = require("<repo>/tools/register-lint.js");
   const policy = require("<repo>/tools/register-policy.json");
   const { errors, warnings, stats } = registerLint(buildCorpus(data, html), policy, allow);
   ```

   or, after writing, `node tools/register-lint.js` (summary, errors, warnings) and `node tools/register-lint.js --review --lesson <id>` (every General sentence of the lesson with its flags).
4. **Run the automatic checks.** `npm run content:check` fails on any hard register error (a ratchet ceiling, a hard collocation), and so does `npm run qa`. Warnings show under `npm run content:lint`.
5. **AI-check the batch's text** (CLAUDE.md "Content provenance"). The review extract is `node tools/register-lint.js --review --level <L>` or `--lesson <id>`. On top of glosses, explanations, level and consistency, the reviewer reads every sentence for:
   - **topic concentration:** a lesson stuck in one setting, or a unit under 4 domains;
   - **repeated textbook nouns and frames:** a cluster word or a watch word recurring, the same three-word frame (ذَهَبْنَا إِلَى الْحَدِيقَةِ) in several sentences;
   - **childish register:** children as narrators, toys, playing, "the boy is happy";
   - **unnatural collocations:** the §6 rules and anything else a newspaper would not print, with the natural form;
   - **the English** (§9).
   The PR lists every flag and how it was resolved, as for any AI-check pass. The user steps in only on a flag.
6. **Lower the ratchet** for a level the batch brings under a ceiling.

## 9. English sentence text, ready for M29

M29 keys every translation on the English text itself (`m29_learners_language_scope.md` §4.3). A rewritten sentence's `en` is therefore a key, and it should be written once, cleanly:

- **One sentence, the meaning only.** Notes, literal glosses and grammar remarks go in `notes` or in the lesson's `explanation`, never in a text's `en`.
- **No Arabic script and no transliteration** in a text's `en`.
- **Plain punctuation:** a final full stop or question mark; straight apostrophes as the rest of the content uses them; no trailing spaces.
- **Natural English, not a calque:** "The train is late.", not "The train late."; "I have a headache.", not "My head pains me."
- **One English for one Arabic.** When the same Arabic sentence appears in several lessons, its English is identical everywhere, so it is one translation-memory entry.

## 10. Seed lexicon

About 200 adult MSA lemmas and 50 collocations, 20 per domain, with a suggested band. They are the first place to look for words, not a closed list. Most A0–A2 entries are already lexemes (`content/lexemes.json`); the rest are candidates that need a lexeme entry (gloss, transliteration, notes, AI check) before a lesson uses them. Bands are suggestions from frequency and need (§7).

The table below is generated from `tools/register-policy.json` by `node tools/register-lint.js --seed-table`; a QA check fails if they differ. Edit the JSON, not the table.

<!-- seed-table:start -->
#### Work and careers (الْعَمَل وَالْمِهْنَة) — `work`

| Arabic | Transliteration | English | Band |
|---|---|---|---|
| عَمَل | ʿamal | work, job | A1 |
| وَظِيفَة | waẓīfah | job, post | A2 |
| مُوَظَّف | muwaẓẓaf | employee | A1 |
| شَرِكَة | sharikah | company | A1 |
| مَكْتَب | maktab | office | A1 |
| مُدِير | mudīr | manager, director | A1 |
| زَمِيل | zamīl | colleague | A1 |
| اِجْتِمَاع | ijtimāʿ | meeting | A2 |
| دَوَام | dawām | working hours, shift | A2 |
| رَاتِب | rātib | salary | A2 |
| مَشْرُوع | mashrūʿ | project | A2 |
| إِجَازَة | ijāzah | leave, holiday | A2 |
| تَقْرِير | taqrīr | report | B1 |
| عَقْد | ʿaqd | contract | B1 |
| خِبْرَة | khibrah | experience | B1 |
| عَمِيل | ʿamīl | client, customer | B1 |
| مُقَابَلَة عَمَل | muqābalat ʿamal | job interview | B1 |
| مَوْعِد نِهَائِيّ | mawʿid nihāʾī | deadline | B1 |
| تَرْقِيَة | tarqiyah | promotion | B2 |
| اِسْتَقَالَ | istaqāla | to resign | B2 |

Collocations: عَقَدَ اجْتِمَاعًا *to hold a meeting* (B1) · قَدَّمَ طَلَبَ عَمَلٍ *to apply for a job* (B1) · يَعْمَلُ عَنْ بُعْدٍ *to work remotely* (B1) · أَنْهَى الْمَشْرُوعَ فِي مَوْعِدِهِ *to finish the project on time* (B1) · حَصَلَ عَلَى تَرْقِيَةٍ *to get a promotion* (B2)

#### Technology and communication (التِّقْنِيَة وَالِاتِّصَال) — `tech`

| Arabic | Transliteration | English | Band |
|---|---|---|---|
| هَاتِف | hātif | phone | A0 |
| حَاسُوب | ḥāsūb | computer | A0 |
| رِسَالَة | risālah | message, letter | A2 |
| شَاشَة | shāshah | screen | A2 |
| مَلَفّ | malaff | file | A2 |
| طَابِعَة | ṭābiʿah | printer | A2 |
| إِنْتَرْنِت | intarnit | internet | A2 |
| بَرِيد إِلِكْتُرُونِيّ | barīd iliktrūnī | email | A2 |
| كَلِمَة السِّرّ | kalimat as-sirr | password | A2 |
| اِتَّصَلَ | ittaṣala | to call, to get in touch | A2 |
| تَطْبِيق | taṭbīq | app, application | B1 |
| مَوْقِع | mawqiʿ | website, site | B1 |
| حِسَاب | ḥisāb | account | B1 |
| شَبَكَة | shabakah | network | B1 |
| بَطَّارِيَّة | baṭṭāriyyah | battery | B1 |
| شَحَنَ | shaḥana | to charge (a battery) | B1 |
| تَحْدِيث | taḥdīth | update | B1 |
| حَمَّلَ | ḥammala | to download | B1 |
| بَيَانَات | bayānāt | data | B2 |
| ذَكَاء اصْطِنَاعِيّ | dhakāʾ iṣṭināʿī | artificial intelligence | B2 |

Collocations: أَرْسَلَ رِسَالَةً إِلِكْتُرُونِيَّةً *to send an email* (A2) · شَحَنَ الْهَاتِفَ *to charge the phone* (B1) · غَيَّرَ كَلِمَةَ السِّرِّ *to change the password* (B1) · حَمَّلَ تَطْبِيقًا *to download an app* (B1) · اِنْقَطَعَ الْإِنْتَرْنِتُ *the internet went down* (B1)

#### Transport and getting around (النَّقْل وَالْمُوَاصَلَات) — `transport`

| Arabic | Transliteration | English | Band |
|---|---|---|---|
| قِطَار | qiṭār | train | A1 |
| حَافِلَة | ḥāfilah | bus | A1 |
| سَيَّارَة أُجْرَة | sayyārat ujrah | taxi | A1 |
| مَحَطَّة | maḥaṭṭah | station | A1 |
| تَذْكِرَة | tadhkirah | ticket | A1 |
| طَرِيق | ṭarīq | road, way | A1 |
| مِتْرُو | mitrū | metro | A2 |
| مَوْقِف | mawqif | stop; car park | A2 |
| قِيَادَة | qiyādah | driving | A2 |
| تَأَخَّرَ | taʾakhkhara | to be late, delayed | A2 |
| غَادَرَ | ghādara | to leave, to depart | A2 |
| رَكِبَ | rakiba | to ride, to get on | A2 |
| رَصِيف | raṣīf | platform; pavement | B1 |
| اِزْدِحَام | izdiḥām | congestion | B1 |
| رُكَّاب | rukkāb | passengers | B1 |
| جَدْوَل الْمَوَاعِيد | jadwal al-mawāʿīd | timetable | B1 |
| إِشَارَة الْمُرُور | ishārat al-murūr | traffic light | B1 |
| رُخْصَة قِيَادَة | rukhṣat qiyādah | driving licence | B1 |
| وَقُود | waqūd | fuel | B1 |
| رِحْلَة جَوِّيَّة | riḥlah jawwiyyah | flight | B1 |

Collocations: رَكِبَ الْحَافِلَةَ *to take the bus* (A2) · تَأَخَّرَ الْقِطَارُ *the train was late* (A2) · نَزَلَ فِي الْمَحَطَّةِ الْقَادِمَةِ *to get off at the next station* (A2) · فَاتَهُ الْقِطَارُ *he missed the train* (B1) · الطَّرِيقُ مُزْدَحِمٌ *the road is busy* (B1)

#### City services (الْمَدِينَة وَالْخَدَمَات) — `services`

| Arabic | Transliteration | English | Band |
|---|---|---|---|
| بَنْك | bank | bank | A1 |
| مُسْتَشْفَى | mustashfā | hospital | A1 |
| صَيْدَلِيَّة | ṣaydaliyyah | pharmacy | A2 |
| مَكْتَب الْبَرِيد | maktab al-barīd | post office | A2 |
| شُرْطَة | shurṭah | police | A2 |
| حَيّ | ḥayy | neighbourhood | A2 |
| كَهْرَبَاء | kahrabāʾ | electricity | A2 |
| فَاتُورَة | fātūrah | bill, invoice | A2 |
| خِدْمَة | khidmah | service | A2 |
| بَلَدِيَّة | baladiyyah | municipality, city council | B1 |
| مَرْكَز صِحِّيّ | markaz ṣiḥḥī | health centre | B1 |
| اِسْتِمَارَة | istimārah | form (to fill in) | B1 |
| طَلَب | ṭalab | application, request | B1 |
| مُوَاطِن | muwāṭin | citizen | B1 |
| سُكَّان | sukkān | residents | B1 |
| بِطَاقَة هُوِيَّة | biṭāqat huwiyyah | ID card | B1 |
| إِصْلَاح | iṣlāḥ | repair | B1 |
| طَوَارِئ | ṭawāriʾ | emergency | B1 |
| مَاء الشُّرْب | māʾ ash-shurb | drinking water | B1 |
| نَقْل عَامّ | naql ʿāmm | public transport | B1 |

Collocations: دَفَعَ الْفَاتُورَةَ *to pay the bill* (A2) · مَلَأَ الِاسْتِمَارَةَ *to fill in the form* (B1) · قَدَّمَ طَلَبًا إِلَى الْبَلَدِيَّةِ *to submit a request to the city council* (B1) · اِنْقَطَعَتِ الْكَهْرَبَاءُ *the power went out* (B1) · جَدَّدَ جَوَازَ السَّفَرِ *to renew a passport* (B1)

#### Health (الصِّحَّة) — `health`

| Arabic | Transliteration | English | Band |
|---|---|---|---|
| طَبِيب | ṭabīb | doctor | A1 |
| مَرِيض | marīḍ | ill; patient | A1 |
| دَوَاء | dawāʾ | medicine | A1 |
| أَلَم | alam | pain | A1 |
| نَوْم | nawm | sleep | A1 |
| صِحَّة | ṣiḥḥah | health | A2 |
| عِيَادَة | ʿiyādah | clinic | A2 |
| مُمَرِّض | mumarriḍ | nurse | A2 |
| حَرَارَة | ḥarārah | temperature, fever | A2 |
| صُدَاع | ṣudāʿ | headache | A2 |
| رِيَاضَة | riyāḍah | exercise, sport | A2 |
| فَحْص | faḥṣ | examination, check-up | B1 |
| وَصْفَة طِبِّيَّة | waṣfah ṭibbiyyah | prescription | B1 |
| عِلَاج | ʿilāj | treatment | B1 |
| غِذَاء | ghidhāʾ | diet, nutrition | B1 |
| ضَغْط الدَّم | ḍaghṭ ad-dam | blood pressure | B1 |
| زُكَام | zukām | a cold | B1 |
| تَعَافَى | taʿāfā | to recover | B2 |
| وِقَايَة | wiqāyah | prevention | B2 |
| تَأْمِين صِحِّيّ | taʾmīn ṣiḥḥī | health insurance | B2 |

Collocations: حَجَزَ مَوْعِدًا عِنْدَ الطَّبِيبِ *to book a doctor's appointment* (A2) · أَشْعُرُ بِصُدَاعٍ *I have a headache* (A2) · تَنَاوَلَ الدَّوَاءَ *to take medicine* (B1) · أُصِيبَ بِالزُّكَامِ *to catch a cold* (B1) · أَجْرَى فَحْصًا *to have a check-up* (B1)

#### Money and shopping (الْمَال) — `money`

| Arabic | Transliteration | English | Band |
|---|---|---|---|
| مَال | māl | money | A1 |
| سِعْر | siʿr | price | A1 |
| دَفَعَ | dafaʿa | to pay | A1 |
| غَالٍ | ghālin | expensive | A1 |
| رَخِيص | rakhīṣ | cheap | A1 |
| نَقْد | naqd | cash | A2 |
| بِطَاقَة ائْتِمَان | biṭāqat iʾtimān | credit card | A2 |
| خَصْم | khaṣm | discount | A2 |
| إِيجَار | ījār | rent | A2 |
| رِيَال | riyāl | riyal | A2 |
| حِسَاب مَصْرِفِيّ | ḥisāb maṣrifī | bank account | B1 |
| مِيزَانِيَّة | mīzāniyyah | budget | B1 |
| تَكْلِفَة | taklifah | cost | B1 |
| رُسُوم | rusūm | fees | B1 |
| ضَرِيبَة | ḍarībah | tax | B1 |
| قَرْض | qarḍ | loan | B1 |
| اِدَّخَرَ | iddakhara | to save (money) | B1 |
| صَرَّاف آلِيّ | ṣarrāf ālī | cash machine | B1 |
| عُمْلَة | ʿumlah | currency | B1 |
| دَخْل | dakhl | income | B2 |

Collocations: دَفَعَ نَقْدًا *to pay in cash* (A2) · دَفَعَ بِالْبِطَاقَةِ *to pay by card* (A2) · اِرْتَفَعَتِ الْأَسْعَارُ *prices went up* (B1) · سَحَبَ مَالًا مِنَ الصَّرَّافِ *to withdraw money from the cash machine* (B1) · اِدَّخَرَ جُزْءًا مِنْ رَاتِبِهِ *to save part of one's salary* (B1)

#### Travel (السَّفَر) — `travel`

| Arabic | Transliteration | English | Band |
|---|---|---|---|
| سَفَر | safar | travel | A1 |
| فُنْدُق | funduq | hotel | A1 |
| مَطَار | maṭār | airport | A1 |
| رِحْلَة | riḥlah | trip, journey | A1 |
| بَلَد | balad | country | A1 |
| طَائِرَة | ṭāʾirah | plane | A1 |
| حَجَزَ | ḥajaza | to book, to reserve | A2 |
| جَوَاز سَفَر | jawāz safar | passport | A2 |
| حَقِيبَة سَفَر | ḥaqībat safar | suitcase | A2 |
| سَائِح | sāʾiḥ | tourist | A2 |
| خَرِيطَة | kharīṭah | map | A2 |
| مُتْحَف | mutḥaf | museum | A2 |
| عَاصِمَة | ʿāṣimah | capital (city) | A2 |
| تَأْشِيرَة | taʾshīrah | visa | B1 |
| جَمَارِك | jamārik | customs | B1 |
| وُصُول | wuṣūl | arrival | B1 |
| أَقْلَعَ | aqlaʿa | to take off | B1 |
| مُرْشِد سِيَاحِيّ | murshid siyāḥī | tour guide | B1 |
| إِقَامَة | iqāmah | stay; residence | B1 |
| حَدُود | ḥudūd | border(s) | B2 |

Collocations: حَجَزَ غُرْفَةً فِي فُنْدُقٍ *to book a hotel room* (A2) · أَقْلَعَتِ الطَّائِرَةُ *the plane took off* (B1) · هَبَطَتِ الطَّائِرَةُ *the plane landed* (B1) · حَصَلَ عَلَى تَأْشِيرَةٍ *to get a visa* (B1) · مَرَّ بِالْجَمَارِكِ *to go through customs* (B1)

#### Environment and weather (الْبِيئَة وَالطَّقْس) — `environment`

| Arabic | Transliteration | English | Band |
|---|---|---|---|
| طَقْس | ṭaqs | weather | A1 |
| مَطَر | maṭar | rain | A1 |
| رِيح | rīḥ | wind | A1 |
| هَوَاء | hawāʾ | air | A2 |
| شَجَرَة | shajarah | tree | A2 |
| نَهْر | nahr | river | A2 |
| دَرَجَة الْحَرَارَة | darajat al-ḥarārah | temperature | A2 |
| بِيئَة | bīʾah | environment | B1 |
| مُنَاخ | munākh | climate | B1 |
| تَلَوُّث | talawwuth | pollution | B1 |
| نُفَايَات | nufāyāt | waste, rubbish | B1 |
| إِعَادَة التَّدْوِير | iʿādat at-tadwīr | recycling | B1 |
| طَاقَة | ṭāqah | energy | B1 |
| مِيَاه | miyāh | water (supply) | B1 |
| حِمَايَة | ḥimāyah | protection | B1 |
| غَابَة | ghābah | forest | B1 |
| جَفَاف | jafāf | drought | B2 |
| فَيَضَان | fayaḍān | flood | B2 |
| اِسْتِهْلَاك | istihlāk | consumption | B2 |
| حَرَارَة مُرْتَفِعَة | ḥarārah murtafiʿah | high temperatures | B1 |

Collocations: اِرْتَفَعَتْ دَرَجَةُ الْحَرَارَةِ *the temperature rose* (A2) · هَطَلَتِ الْأَمْطَارُ *rain fell* (B1) · فَرَزَ النُّفَايَاتِ *to sort the rubbish* (B1) · حَافَظَ عَلَى الْبِيئَةِ *to look after the environment* (B1) · وَفَّرَ الطَّاقَةَ *to save energy* (B2)

#### Media and civic life (الْإِعْلَام وَالشَّأْن الْعَامّ) — `civic`

| Arabic | Transliteration | English | Band |
|---|---|---|---|
| خَبَر | khabar | news item | A2 |
| صَحِيفَة | ṣaḥīfah | newspaper | A2 |
| تِلْفَاز | tilfāz | television | A2 |
| رَأْي | raʾy | opinion | A2 |
| مَقَال | maqāl | article | B1 |
| إِذَاعَة | idhāʿah | radio, broadcasting | B1 |
| حُكُومَة | ḥukūmah | government | B1 |
| وِزَارَة | wizārah | ministry | B1 |
| قَانُون | qānūn | law | B1 |
| قَرَار | qarār | decision | B1 |
| أَعْلَنَ | aʿlana | to announce | B1 |
| مُجْتَمَع | mujtamaʿ | society, community | B1 |
| مَسْؤُول | masʾūl | official; responsible | B1 |
| تَطَوُّع | taṭawwuʿ | volunteering | B1 |
| حَقّ | ḥaqq | right | B1 |
| مُرَاسِل | murāsil | correspondent | B2 |
| بَيَان | bayān | statement | B2 |
| اِنْتِخَابَات | intikhābāt | elections | B2 |
| مُؤْتَمَر صَحَفِيّ | muʾtamar ṣaḥafī | press conference | B2 |
| اِسْتِطْلَاع رَأْي | istiṭlāʿ raʾy | opinion poll | B2 |

Collocations: نَشَرَتِ الصَّحِيفَةُ مَقَالًا *the newspaper published an article* (B1) · أَعْلَنَتِ الْوِزَارَةُ *the ministry announced* (B1) · أَبْدَى رَأْيَهُ *to give one's opinion* (B2) · عَقَدَ مُؤْتَمَرًا صَحَفِيًّا *to hold a press conference* (B2) · أَدْلَى بِصَوْتِهِ *to cast one's vote* (B2)

#### Culture and self-learning (الثَّقَافَة وَالتَّعَلُّم الذَّاتِيّ) — `culture`

| Arabic | Transliteration | English | Band |
|---|---|---|---|
| لُغَة | lughah | language | A1 |
| تَعَلَّمَ | taʿallama | to learn | A2 |
| فِيلْم | film | film | A2 |
| مُوسِيقَى | mūsīqā | music | A2 |
| تَارِيخ | tārīkh | history | A2 |
| فَنّ | fann | art | A2 |
| قَامُوس | qāmūs | dictionary | A2 |
| هِوَايَة | hiwāyah | hobby | A2 |
| ثَقَافَة | thaqāfah | culture | B1 |
| دَوْرَة | dawrah | course | B1 |
| مُحَاضَرَة | muḥāḍarah | lecture, talk | B1 |
| رِوَايَة | riwāyah | novel | B1 |
| مَعْرِض | maʿriḍ | exhibition, fair | B1 |
| مَسْرَح | masraḥ | theatre | B1 |
| مَهَارَة | mahārah | skill | B1 |
| تَرْجَمَة | tarjamah | translation | B1 |
| تَدَرَّبَ | tadarraba | to practise, to train | B1 |
| مِهْرَجَان | mihrajān | festival | B1 |
| حَلْقَة | ḥalqah | episode; study circle | B1 |
| تُرَاث | turāth | heritage | B2 |

Collocations: تَعَلَّمَ لُغَةً جَدِيدَةً *to learn a new language* (A2) · اِلْتَحَقَ بِدَوْرَةٍ *to enrol in a course* (B1) · حَضَرَ مُحَاضَرَةً *to attend a talk* (B1) · أَلْقَى مُحَاضَرَةً *to give a talk* (B1) · زَارَ مَعْرِضَ الْكِتَابِ *to visit the book fair* (B1)

200 lemmas and 50 collocations in 10 domains.
<!-- seed-table:end -->

## 11. Changing this policy

- New cluster words, markers, collocation rules or seed lemmas go into `tools/register-policy.json` first, with a fixture in `tools/lint-fixtures.js` for any new rule, then into this document.
- A ratchet ceiling only goes down.
- Raising a cap, or exempting a whole lesson, needs a scope doc (CLAUDE.md "Milestone workflow").
