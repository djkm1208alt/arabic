# M28-B9 — B1 Unit 1 expansion: Derived Verb Forms II–X, deeper, with exams and the dual-track layer

**Status:** ✅ merged via PR #85 (PR A, 2026-12-19) and PR #87 (PR B, 2026-12-20). Approved 2026-12-19: the user took every §10 recommendation ("Use recommendations"). That means two PRs; per-form grammar objects; the §5.2 verb list as drafted (اِهْتَدَى, اِنْفَطَرَ, بَارَكَ); exams as in §5.5; provisional French; no Smart Nudges. **Verses (§10.4) are held:** none is built until the user has checked it against a muṣḥaf. The user checked the II–V verses (15:9, 17:1, 97:1, 3:160) and the PR A Arabic on 2026-12-19; those verses are in PR A. The same day the user sent quran.com links for the VI–X verses and both extras (49:13, 82:1, 7:204, 71:10, 1:5, 67:1), asking for all of them; each was checked word for word against quran.com and built in PR B. **PR A** (corrections, Forms II–V, checkpoint) was built on branch `claude/m28b9-b1-u1-expansion-a` and merged via PR #85: QA and the a11y audit clean, with 4 new QA checks (every `b1-u1` lesson walked under each emphasis; a lesson check's scoring and logging). **PR B** (Forms VI–X, root families, the present tense, the unit test) was built on branch `claude/m28b9-b1-u1-expansion-b`, stacked on PR A, and merged via PR #87: QA and the a11y audit clean, and all 7 of its lessons walked under each emphasis. `b1-u1` now has its 12 lessons. Four adjustments made while building PR A:
- **PR A adds only the II–V verbs** (13 of the 25); the VI–X verbs land with their lessons in PR B, so no verb appears in flashcards before its lesson exists.
- **نَزَّلَ is glossed "to send down (Form II)", not "to send down (in stages)".** The "in stages" reading of Form II is common in learner materials but unreliable: the Qur'an itself uses نُزِّلَ for sending down "all at once" (25:32). Its lexeme note says instead that نَزَّلَ and أَنْزَلَ mean much the same. Because their English is the same, each gloss names its form (أَنْزَلَ is "to send down, to reveal (Form IV)"); otherwise a vocabulary quiz could offer both as answers to one word, and only the form tells them apart.
- **The Form V verse (3:160) is for reading only.** Its verb فَلْيَتَوَكَّلْ is a command form, which §2 keeps out of drills. The II–IV verses also become the Quranic version of each lesson's "which form is this?" question.
- **A deepened lesson has 8 steps, not "about 9":** the 8 listed in §5.4. Form IV's cloze drills its present tense rather than Form I against Form IV, because the Form I partners (خَبَرَ, رَسَلَ) are not everyday verbs.

And five in PR B:
- **اِنْفَطَرَ landed last.** Its only example is 82:1, so it waited until the verse was checked; it is in PR B with the verses, making 12 VI–X verbs.
- **Two example sentences differ from the §5.2 draft**, to stay within the course's vocabulary: اِهْتَدَى بِالْقُرْآنِ "He found guidance in the Qur'an" (الْحَقّ is not a course word yet) and اِسْتَقْبَلْتُ أَخِي فِي الْمَطَارِ "I welcomed my brother at the airport" (nor is ضُيُوف).
- **سَمِعَ is now glossed "to hear"**, not "to hear / to listen", so a vocabulary quiz cannot offer it and اِسْتَمَعَ ("to listen (to)") as two right answers. Its note points to اِسْتَمَعَ.
- **All six VI–X verses are in, extras included**, checked against quran.com from the user's links. Each is a Quranic reading item. 49:13 and 82:1 are also the Quranic "which form is this?" question for VI and VII, as II–IV did; 7:204 and 71:10 are commands, so like 3:160 they are for reading only. 1:5 is the Quranic version of a new present-tense step ("which form is this present?", نَسْتَعِينُ → Form X), and 67:1 is the Quranic version of a new unit-test step ("spot the form in context"), the unit's "tendencies, not rules" example; the Form VI explanation says so in one sentence. The text follows quran.com's simple script, in the app's learner spelling: a sukūn on every unvowelled ن (quran.com leaves it off before ف and ص, as in انفَطَرَتْ) and عَلَى for عَلَىٰ, as PR A's أَنْزَلْنَاهُ did.
- **QA's gated-step limit rises from 25 clicks to 40.** A `quiz` costs two clicks a question, so the unit test's 12 questions alone need 23. The emphasis walk now expects at least 12 `b1-u1` lessons.
**Parent:** [ROADMAP.md](ROADMAP.md) M28 · revisits `b1-u1`, which shipped in M21 batches 11–12 ([m21b11-12_b1_derived_verb_forms_recovery_scope.md](m21b11-12_b1_derived_verb_forms_recovery_scope.md)). The number is m28b9 because m28b8 stays reserved for the three B2 skill units. It reuses all the m28 machinery: the payload selector, per-track `variants`, track-tagged reading items, the dual-label convention and `cloze`/`match`/`build`.

---

## 1. What this is

`b1-u1` (Derived Verb Forms II–X) is live and complete, but thin for the unit that the rest of B1 grammar builds on:

- **8 lessons, all built from one template:** an explanation, one example sentence, two multiple-choice questions (which form is this, and what does it tend to mean), then the end screen. Each lesson has 5 steps; Form X has 6.
- **One or two verbs per form**, 10 verbs in total. Seven of them are A1/A2 verbs the learner already knew.
- **Recognition only.** The B1 grammar descriptor says *"Derived verb Forms II–X (recognition and high-frequency production)"*. Nothing in the unit asks the learner to produce a form, its present tense, or the right form in a sentence.
- **No dual-track layer.** M28's B1 work started at `b1-u3`, so a Quranic-emphasis learner sees no devotional payload here.
- **No consolidation and no test.** There is no checkpoint and no unit test, and nothing makes the learner tell forms apart beyond one three-form question at the very end.

This matters because two units name `b1-u1` as a prerequisite (`b1-u3` Verbal Nouns & Participles and `b2-u3` Weak & Irregular Verbs), and the iʿrāb programme assumes the learner can spot a derived form on sight.

This batch makes the unit **bigger** (about 3–4 verbs per form, 25 of them new), adds **exams at three levels** (lesson check, mid-unit checkpoint, unit test), adds **the dual-track layer** (general, Quranic and shared payloads in every lesson), and **fixes two factual errors** in the current lessons (§3).

### The hook: both tracks already use derived forms

As in `b2-u3`, the unit opens by naming forms the learner already has:

- **General:** جَرَّبَ (II), سَافَرَ (III), أَرَادَ and أَغْلَقَ (IV), تَكَلَّمَ (V), اِشْتَرَى (VIII), اِسْتَيْقَظَ (X), all in the lexicon since A1/A2.
- **Quranic:** devotional phrases a Muslim learner says daily, each one a derived form: صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ (two Form II verbs), بَارَكَ اللهُ فِيكَ (III), تَوَكَّلْتُ عَلَى اللهِ (V), تَبَارَكَ اللهُ (VI), أَسْتَغْفِرُ اللهَ (X). صَلَّى (II) is already in the lexicon.

## 2. Scope boundary

**In:** `b1-u1` only. That means rewriting and deepening its 8 lessons in place, 4 new lessons (a checkpoint, root families, the present tense and a unit test), the vocabulary and texts those lessons need, per-form grammar objects (§10.2) and the two corrections in §3.

**Out:**
- **Form IX**, which stays a permanent exclusion as before (colours and defects; too rare for B1).
- **Verbal nouns and participles of derived forms** (تَعْلِيم, مُعَلِّم, اِسْتِغْفَار, مُسْلِم…). That is `b1-u3`'s subject, and it is the natural follow-up batch once this lands.
- **Weak-root paradigms inside derived forms.** أَرَادَ (hollow IV), اِشْتَرَى and اِهْتَدَى (defective VIII) are named as "looks irregular, `b2-u3` explains why", not drilled.
- **The passive of derived forms**, which belongs to `b2-u2`'s passive work.
- **Imperatives of derived forms.** Verses that contain one (اِسْتَغْفِرُوا, فَاسْتَمِعُوا) are shown whole for reading, never drilled.
- **Any runtime engine change** (§6) and anything past B1.

## 3. Corrections (fix first, whatever else is decided)

A check of the current content found two claims that are wrong and would mislead a learner:

1. **"تَكَلَّمَ has no attested Form II كَلَّمَ used the same way in everyday MSA."** كَلَّمَ ("to speak to someone") is common in MSA (كَلَّمْتُهُ بِالْهَاتِفِ, "I spoke to him on the phone") and in the Qur'an (وَكَلَّمَ اللَّهُ مُوسَىٰ تَكْلِيمًا, 4:164). It is in fact the textbook II→V pair: كَلَّمَ "to speak to (someone)", so تَكَلَّمَ is "to speak", the action turned back on the speaker. The same goes for عَلَّمَ → تَعَلَّمَ ("teach" → "learn") and ذَكَّرَ → تَذَكَّرَ ("remind" → "remember").
   *Where it appears:* the Form V lesson's explanation, and `gr:derived-verb-forms` → `commonErrors[1]`.
2. **"Form VII never takes a person as its subject."** It can: اِنْصَرَفَ الطُّلَّابُ ("the students left"), اِنْطَلَقَ الرَّجُلُ ("the man set off"), and Quranic ثُمَّ انْصَرَفُوا (9:127). The accurate rule is that Form VII is **intransitive and passive-like**. Its subject undergoes or gives way to the action, it never takes a direct object, and no doer can be named. Subjects are often things (a door, a cup, the sky), but people are possible.
   *Where it appears:* `gr:derived-verb-forms` (`rule` and `commonErrors[3]`); the Form VII lesson (explanation and both question explanations); the Form X lesson (a distractor, its explanation and the closing three-form question); the Form IV lesson (a distractor); the Form VII curriculum blurb in `curriculum.json`; and the gloss on `txt:gram-form7-infataha`.

The rewritten lessons (§5.4) carry both corrections, and Form VII adds اِنْصَرَفَ precisely to show a human subject. (`m21b11-12`'s scope doc keeps its historical wording; it is a record, not content.)

## 4. Source & provenance (standing rule 1)

There is no pack for B1. Every string is authored from the app's leveled lexicon and **verified by the user** before merge. Every Qurʾānic quotation is **muṣḥaf-checked by the user**, and none is built until checked. English glosses of verses are **original literal working glosses**, never a published translation. Verses are shown **whole**, in reading and checks only, never cut into `build` tiles. French stays provisional until M29. The `reference/` PDFs are not a source for this unit.

## 5. Content deliverables

### 5.1 Grammar objects

- **`gr:derived-verb-forms`** stays as the umbrella (existing lessons and texts point at it). Its `rule` is rewritten: it carries the corrections and drops the now-stale "Forms VI and VII each needed one genuinely new word" sentence. Its `commonErrors` are fixed per §3.
- **New, if §10.2 is approved:** `gr:form-ii`, `gr:form-iii`, `gr:form-iv`, `gr:form-v`, `gr:form-vi`, `gr:form-vii`, `gr:form-viii`, `gr:form-x`. Each has a dual-labelled `rule` (e.g. `Form II (فَعَّلَ) → causative / intensive`), the past and present pattern (II يُفَعِّلُ, III يُفَاعِلُ, IV يُفْعِلُ, V يَتَفَعَّلُ, VI يَتَفَاعَلُ, VII يَنْفَعِلُ, VIII يَفْتَعِلُ, X يَسْتَفْعِلُ), `examples` (text ids), the form's own `commonErrors`, and `prereqs: ["gr:derived-verb-forms"]`. Each lesson then has its own objective, so exam answers and M19 review track **which form** a learner keeps missing.

### 5.2 Vocabulary

**25 new verb lexemes**, all level B1, about one per track per form, chosen so most pair with a word the learner already knows. Each gets translit, gloss, the present tense and form in `notes`, `emphasisTag`, and one verified example.

| Form | General | Quranic | Both | Already known (kept) |
|---|---|---|---|---|
| **II** فَعَّلَ | دَرَّسَ / يُدَرِّسُ "to teach (a subject)", from known دَرَسَ | نَزَّلَ / يُنَزِّلُ "to send down (Form II)" | عَلَّمَ / يُعَلِّمُ "to teach (someone)", same root as عِلْم · كَلَّمَ / يُكَلِّمُ "to speak to" (§3) | جَرَّبَ · صَلَّى |
| **III** فَاعَلَ | سَاعَدَ / يُسَاعِدُ "to help" | بَارَكَ / يُبَارِكُ "to bless" | هَاجَرَ / يُهَاجِرُ "to emigrate" | سَافَرَ |
| **IV** أَفْعَلَ | أَخْبَرَ / يُخْبِرُ "to inform, tell", from خَبَر "news" | أَنْزَلَ / يُنْزِلُ "to send down, reveal (Form IV)" | أَرْسَلَ / يُرْسِلُ "to send", root of رَسُول and رِسَالَة | أَرَادَ · أَغْلَقَ |
| **V** تَفَعَّلَ | تَعَلَّمَ / يَتَعَلَّمُ "to learn", Form V of عَلَّمَ | تَوَكَّلَ / يَتَوَكَّلُ (عَلَى) "to put one's trust (in)" | تَذَكَّرَ / يَتَذَكَّرُ "to remember, recall", same root as ذَكَرَ | تَكَلَّمَ |
| **VI** تَفَاعَلَ | تَبَادَلَ / يَتَبَادَلُ "to exchange" | تَعَارَفَ / يَتَعَارَفُ "to get to know one another" | تَعَاوَنَ / يَتَعَاوَنُ "to cooperate" | تَكَاتَبَ |
| **VII** اِنْفَعَلَ | اِنْكَسَرَ / يَنْكَسِرُ "to break (get broken)" | اِنْفَطَرَ / يَنْفَطِرُ "to split open", from فَطَرَ | اِنْصَرَفَ / يَنْصَرِفُ "to leave, go away" (human subject, §3) | اِنْفَتَحَ · اِنْغَلَقَ |
| **VIII** اِفْتَعَلَ | اِنْتَظَرَ / يَنْتَظِرُ "to wait (for)", from نَظَرَ | اِهْتَدَى / يَهْتَدِي "to be guided" | اِسْتَمَعَ / يَسْتَمِعُ (إِلَى) "to listen (to)", from known سَمِعَ | اِشْتَرَى |
| **X** اِسْتَفْعَلَ | اِسْتَعْمَلَ / يَسْتَعْمِلُ "to use", from known عَمِلَ | اِسْتَغْفَرَ / يَسْتَغْفِرُ "to ask forgiveness", same root as known مَغْفِرَة | اِسْتَقْبَلَ / يَسْتَقْبِلُ "to receive, welcome" | اِسْتَيْقَظَ |

Choices worth noting:
- **اِنْتَظَرَ is deliberately in VIII.** Its ن is the first root letter (ن-ظ-ر), so it *looks* like Form VII. That makes it the unit test's best trap.
- **اِهْتَدَى is the only weak root among the new verbs** (defective, like اِشْتَرَى). Its partner هَدَى is a B2 lexeme, so it can be mentioned in prose but not used as a B1 objective. A sound-root alternative is اِجْتَنَبَ "to avoid" (§10.3).
- **اِنْفَطَرَ is rare outside the Qur'an.** It earns its place because 82:1 is short and famous, and فَطَرَ / فَاطِر are known devotional words. اِنْشَقَّ (54:1, 84:1) is the alternative.
- **Form VI needs a plural or dual subject** (تَبَادَلْنَا, تَعَاوَنَ الطُّلَّابُ). Every example must respect that, and the lesson says so.

### 5.3 Texts

- **Example sentences:** about 4 per form (one general, one Quranic, one or two shared), around 32 new `txt:` objects. Each is fully vowelled and stays within B1 vocabulary. Draft examples for the new verbs, all to be checked at build:

  | Verb | Draft example | English |
  |---|---|---|
  | دَرَّسَ | الْمُعَلِّمُ يُدَرِّسُ الْعَرَبِيَّةَ. | The teacher teaches Arabic. |
  | عَلَّمَ | عَلَّمَتْنِي أُمِّي الْقِرَاءَةَ. | My mother taught me to read. |
  | كَلَّمَ | كَلَّمْتُ صَدِيقِي بِالْهَاتِفِ. | I spoke to my friend on the phone. |
  | نَزَّلَ | نَزَّلَ اللهُ الْقُرْآنَ. | God sent down the Qur'an. |
  | سَاعَدَ | سَاعَدْتُ أَخِي فِي الْوَاجِبِ. | I helped my brother with the homework. |
  | بَارَكَ | بَارَكَ اللهُ فِيكَ. | May God bless you. (a past-tense verb used as a wish; the lesson says so) |
  | هَاجَرَ | هَاجَرَتْ عَائِلَتُهُ إِلَى بَلَدٍ جَدِيدٍ. | His family emigrated to a new country. |
  | أَخْبَرَ | أَخْبَرَنِي صَدِيقِي بِالْخَبَرِ. | My friend told me the news. |
  | أَرْسَلَ | أَرْسَلْتُ رِسَالَةً إِلَى أُمِّي. | I sent a letter to my mother. |
  | أَنْزَلَ | أَنْزَلَ اللهُ الْقُرْآنَ فِي رَمَضَانَ. | God sent down the Qur'an in Ramadan. |
  | تَعَلَّمَ | تَعَلَّمْتُ الْعَرَبِيَّةَ فِي الْمَدْرَسَةِ. | I learned Arabic at school. |
  | تَذَكَّرَ | تَذَكَّرْتُ اسْمَهُ. | I remembered his name. |
  | تَوَكَّلَ | تَوَكَّلْتُ عَلَى اللهِ. | I put my trust in God. |
  | تَبَادَلَ | تَبَادَلْنَا الْكُتُبَ. | We exchanged books. |
  | تَعَاوَنَ | تَعَاوَنَ الطُّلَّابُ عَلَى الْوَاجِبِ. | The students cooperated on the homework. |
  | تَعَارَفَ | تَعَارَفْنَا فِي الْمَسْجِدِ. | We got to know each other at the mosque. |
  | اِنْكَسَرَ | اِنْكَسَرَ الْقَلَمُ. | The pen broke. |
  | اِنْصَرَفَ | اِنْصَرَفَ الطُّلَّابُ بَعْدَ الدَّرْسِ. | The students left after the lesson. |
  | اِنْتَظَرَ | اِنْتَظَرْتُ صَدِيقِي أَمَامَ الْمَدْرَسَةِ. | I waited for my friend in front of the school. |
  | اِسْتَمَعَ | اِسْتَمَعْتُ إِلَى الْمُعَلِّمِ. | I listened to the teacher. |
  | اِهْتَدَى | اِهْتَدَى إِلَى الْحَقِّ. | He was guided to the truth. |
  | اِسْتَعْمَلَ | أَسْتَعْمِلُ الْحَاسُوبَ كُلَّ يَوْمٍ. | I use the computer every day. |
  | اِسْتَقْبَلَ | اِسْتَقْبَلْنَا الضُّيُوفَ فِي الْبَيْتِ. | We welcomed the guests at home. |
  | اِسْتَغْفَرَ | أَسْتَغْفِرُ اللهَ. | I ask God's forgiveness. |

  اِنْفَطَرَ's only example would be its verse (below).
- **Qurʾānic verse candidates, one per form.** The II–V verses were **checked against a muṣḥaf by the user on 2026-12-19** and are built in PR A; VI–X and both extras were **checked against quran.com from the user's links on 2026-12-19** and are built in PR B. They were chosen because each verse's verb *is* the form being taught. Fragments are marked; every one is shown whole as cited:

  | Form | Ref | Text | The form |
  |---|---|---|---|
  | II | 15:9 | إِنَّا نَحْنُ نَزَّلْنَا الذِّكْرَ وَإِنَّا لَهُ لَحَافِظُونَ | نَزَّلْنَا (and ذِكْر is already known) |
  | III | 17:1 (fragment) | الَّذِي بَارَكْنَا حَوْلَهُ | بَارَكْنَا |
  | IV | 97:1 | إِنَّا أَنْزَلْنَاهُ فِي لَيْلَةِ الْقَدْرِ | أَنْزَلْنَاهُ |
  | V | 3:160 (fragment; recurs, e.g. 3:122, 14:11) | وَعَلَى اللَّهِ فَلْيَتَوَكَّلِ الْمُؤْمِنُونَ | فَلْيَتَوَكَّلِ (and مُؤْمِن is already known) |
  | VI | 49:13 (fragment) | وَجَعَلْنَاكُمْ شُعُوبًا وَقَبَائِلَ لِتَعَارَفُوا | لِتَعَارَفُوا |
  | VII | 82:1 | إِذَا السَّمَاءُ انْفَطَرَتْ | انْفَطَرَتْ |
  | VIII | 7:204 (fragment) | وَإِذَا قُرِئَ الْقُرْآنُ فَاسْتَمِعُوا لَهُ وَأَنْصِتُوا | فَاسْتَمِعُوا |
  | X | 71:10 | فَقُلْتُ اسْتَغْفِرُوا رَبَّكُمْ إِنَّهُ كَانَ غَفَّارًا | اسْتَغْفِرُوا |

  Optional extras: **1:5** إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ, the most-recited Form X verb, used as the Quranic hook in the present-tense lesson (hollow root; recognition only). **67:1** تَبَارَكَ الَّذِي بِيَدِهِ الْمُلْكُ, a Form VI verb that is *not* reciprocal, the unit's "tendencies, not rules" example.

### 5.4 Lessons: 8 deepened, 4 new, 12 in all

The existing lesson ids stay, so progress and completions carry over; only `order` changes. Every lesson stays `emphasisTag: "both"` (§7).

| Order | Lesson | Status |
|---|---|---|
| 1 | `b1-derived-forms-ii`: Form II | deepened |
| 2 | `b1-derived-forms-iii`: Form III | deepened |
| 3 | `b1-derived-forms-iv`: Form IV | deepened |
| 4 | `b1-derived-forms-v`: Form V (correction 1) | deepened |
| 5 | **`b1-derived-forms-checkpoint`**: Checkpoint, Forms II–V | **new** |
| 6 | `b1-derived-forms-vi`: Form VI | deepened |
| 7 | `b1-derived-forms-vii`: Form VII (correction 2) | deepened |
| 8 | `b1-derived-forms-viii`: Form VIII | deepened |
| 9 | `b1-derived-forms-x`: Form X | deepened |
| 10 | **`b1-derived-forms-root-families`**: One root, many forms | **new** |
| 11 | **`b1-derived-forms-present`**: The present tense across the forms | **new** |
| 12 | **`b1-derived-forms-unit-test`**: Unit test, Forms II–X | **new** |

**A deepened form lesson** grows from 5 steps to about 9:
1. `explain`: dual-labelled, rewritten, and opening on the hook verb the learner already knows.
2. `reading-practice`: 4–6 authored items, each track-tagged, so every learner sees at least 3. This replaces the one `fromObjectives` sentence.
3. `exercise` `choice` with `variants`: which form is this? (the track's verb).
4. `exercise` `match` with `variants`: Form I verb ↔ its derived partner (دَرَسَ ↔ دَرَّسَ, سَمِعَ ↔ اِسْتَمَعَ…), or verb ↔ meaning where there is no Form I partner.
5. `exercise` `cloze` with `variants`: **choose the right form in a sentence**, Form I against the derived form (الْمُعَلِّمُ ___ الْعَرَبِيَّةَ: يَدْرُسُ / يُدَرِّسُ). This is where meaning, not just shape, gets tested.
6. `practice-choice`: the form's meaning tendency (track-neutral).
7. `quiz`: the **lesson check** (§5.5).
8. `complete`.

**The new lessons:**
- **Checkpoint II–V** (§5.5): a short `explain` table telling II, III, IV and V apart by shape, then the checkpoint exam.
- **Root families:** one root poured into several forms, one family per track. **General** ع-م-ل: عَمِلَ "work" → اِسْتَعْمَلَ "use". **Quranic** ن-ز-ل: نَزَلَ "come down" → نَزَّلَ → أَنْزَلَ "send down". **Shared** ع-ل-م: عِلْم "knowledge" → عَلَّمَ "teach" → تَعَلَّمَ "learn". Steps: `explain`, track-tagged `reading-practice`, `match` (form ↔ verb within one root), and `choice` ("which form of ع-ل-م means 'to learn'?").
- **The present tense** (production): the three present-tense shapes. يُ with a kasra before the last letter for II, III and IV; يَتَ keeping its fatḥas for V and VI; يَ for VII, VIII and X, with the initial اِ dropping (يَنْفَعِلُ, يَفْتَعِلُ, يَسْتَفْعِلُ). Steps: `explain`, past/present `reading-practice`, `choice` past→present with `variants` (×2), `cloze` present tense in a sentence with `variants` (غَدًا ___ أَبِي الضُّيُوفَ), and `build` with grapheme tiles and `variants` to spell one present-tense verb (يَسْتَعْمِلُ / يَسْتَغْفِرُ / يَتَعَلَّمُ).
- **Unit test** (§5.5).

### 5.5 Exams, at three levels

| Level | Where | What |
|---|---|---|
| **Lesson check** | The end of each of the 8 form lessons | A `quiz` step of 3 questions: this form's shape, its meaning tendency, and from Form III on **one spaced-review question on an earlier form**. Shows "You got 2 / 3". |
| **Checkpoint** | A new lesson after Form V | A `quiz` of 8 questions on II–V, then `match` (8 verbs → their form, per track), then 2 `cloze` items (Form I or derived, in a sentence, per track). |
| **Unit test** | A new final lesson | A `quiz` of 12 questions on all eight forms, built around the real traps: اِنْتَظَرَ is VIII, not VII; تَكَلَّمَ (V) against تَكَاتَبَ (VI); سَاعَدَ (III) against a Form II verb; أَرْسَلَ (IV) against اِسْتَقْبَلَ (X). It includes **2 transfer items** using real verbs never taught (e.g. اِسْتَخْدَمَ, تَقَدَّمَ), recognition only, to test the pattern rather than memory. Then `match` past↔present (per track), 2 `cloze` items in the present tense (per track) and 1 `build` spelling (per track). |

- **No pass mark and nothing locks.** That is consistent with the rest of the app (placement "never locks anything"; prerequisites only show a "builds on" note). The score is shown, and every graded answer emits an `InteractionEvent`, so M19 review brings weak forms back. With §10.2's per-form objects, it brings back the *specific* form.
- **`quiz` questions cannot carry per-track `variants`**, because `renderQuizStep` doesn't read them. So `quiz` questions are track-neutral (shapes, tendencies, shared or already-known verbs), and every track-specific item is an `exercise` step with `variants`.

### 5.6 Nudges

None by default, matching the user's choice in m28b7 (§10.7). The natural one, if wanted, is a Quranic-to-general nudge on Form X: أَسْتَغْفِرُ اللهَ → اِسْتَعْمَلَ, the same "seek / make use of" pattern in everyday speech.

## 6. Schema & engine

**No runtime change** in the scope as approved; §12 adds three small opt-in audio options and review audio, at the user's request. `variants`, `match`, `cloze`, `build`, `practice-choice`, track-tagged reading items and the `quiz` step all exist in `index.html` and are routed by `stepRenderers`/`exerciseTypes`.

**One tooling-only addition:** this is the **first authored use of the `quiz` step** (it is in `STEP_TYPES`, but no `content/lessons/*.json` uses it). `tools/build-content.js` gets a shape check for it: a non-empty `questions[]`, each with `prompt` and `options`, exactly one `correct`, and an optional `_objectId` that must resolve to a learning object, so exam answers are logged against the right object. The check is additive and touches no existing lesson.

## 7. Invariants

As in every prior batch, plus three specific to this unit:

- **Every `b1-u1` lesson stays `emphasisTag: "both"`.** `unitDone()` counts every live lesson regardless of emphasis, so a Quranic-only or general-only lesson would make the unit impossible to complete for the other track. Track differences live only in step payloads (`variants` and tagged reading items).
- **The existing 8 lesson ids are unchanged.** Completions and review history carry over; only `order` is renumbered.
- **Learners who already finished `b1-u1` will see it reopen** with 4 new lessons. As a result `b1-u3` and `b2-u3` show their "builds on: Derived Verb Forms II–X" note again until those are done. Nothing locks; this is the expected, honest consequence of the unit growing.
- Carried over: schema changes are additive (new objects; `gr:derived-verb-forms` kept); the runtime stays buildless; signed-out has zero fetches; `buildAudioControl()`/`playArabicAudio()` are untouched; `content:check` / `qa` / `a11y` are clean; every new string is verified; every Qurʾānic reference is muṣḥaf-checked; verses are never scrambled.

## 8. Acceptance criteria

1. Both corrections in §3 are gone from every listed location, and the replacement wording is verified.
2. `b1-u1` has 12 lessons and is completable under general, Quranic and both (validator plus a QA walk under each seeded emphasis).
3. Each form lesson shows its track's payload in reading, `choice`, `match` and `cloze`; `both` sees the shared variant.
4. Recognition **and** production are graded: the right form in a sentence (`cloze`), past→present (`choice`/`cloze`), and spelling a present-tense verb (`build`).
5. The lesson checks, the checkpoint and the unit test show a score, emit `InteractionEvent`s against resolving object ids, and lock nothing.
6. With §10.2: the 8 per-form grammar objects resolve as objectives and read correctly in the Grammar reference.
7. `npm run content:check`, `npm run qa` and `node tools/a11y-audit.js` are clean, with new QA checks for the `quiz` validator and the emphasis walk.
8. Every new string is verified by the user, and every included verse is muṣḥaf-checked.

## 9. Build order (after approval)

There are two PRs, so the Arabic to verify comes in two manageable halves. Each is built in QA-gated commits.

**PR A: corrections, foundations, Forms II–V and the checkpoint**
1. §3 corrections across the listed files, plus the `gr:derived-verb-forms` rewrite.
2. Per-form grammar objects for II–V, the 13 II–V lexemes and the II–V texts (and any verified verses for II–V), plus the `quiz` validator check.
3. Deepened II and III.
4. Deepened IV and V.
5. The checkpoint lesson, and the `order` renumbering.

**PR B: Forms VI–X, root families, the present tense and the unit test**
1. Per-form grammar objects for VI–X, the 12 VI–X lexemes and their texts (and verified verses).
2. Deepened VI and VII.
3. Deepened VIII and X.
4. Root families and the present tense.
5. The unit test, the blurb update and the ROADMAP status.

## 10. Decisions to confirm

1. **Two PRs as in §9, or one?** *Recommendation: two.* About 25 verbs, 32 sentences and up to 8 verses are a lot to verify at once.
2. **Per-form grammar objects** (`gr:form-ii` … `gr:form-x`) alongside the umbrella? *Recommendation: yes.* It matches m28b7's granularity and lets exam results and review target the exact form.
3. **The verb list in §5.2:** confirm it or swap any. In particular: اِهْتَدَى (weak, the best Quranic VIII) or اِجْتَنَبَ (sound); اِنْفَطَرَ or اِنْشَقَّ for Quranic VII; بَارَكَ for Quranic III.
4. **Verses:** which of §5.3's eight (plus the 1:5 and 67:1 extras) to include. You check each against the muṣḥaf; any not checked is simply left out.
5. **Exams as in §5.5:** three levels, no pass mark, nothing locks, transfer items with untaught verbs. Confirm, or ask for a pass mark (that would be an engine change and its own scope).
6. **Provisional French** for every new and rewritten string, as the m28 batches do? *Recommendation: yes*, for consistency. The current `b1-u1` lessons have none, so this adds French to the unit for the first time.
7. **Smart Nudges:** none (*recommended*, matching your m28b7 choice), or the one Form X nudge in §5.6.

## 11. Risks

- **Morphological accuracy.** Present-tense vowelling (يُ for II–IV against يَ for the rest), Form VI's plural subject, and the weak roots already in the unit (أَرَادَ, اِشْتَرَى, اِهْتَدَى) are where mistakes creep in. Author conservatively and name weak roots rather than drilling them.
- **Verification load.** The main reason for the two-PR split. Nothing Qurʾānic ships unchecked.
- **The QA lang/dir rule.** A title or feedback string that is 50% or more Arabic needs explicit `lang="ar" dir="rtl"` handling, or `qa-harness.js` fails (it bit M21.7 and batch 14). This unit is Arabic-heavy, so check every new string's Arabic ratio before running QA.
- **Audio.** The 25 new verbs and the new sentences use the existing synthesized-audio fallback (the same tier-1 recording gap as every B1 batch). The audio system itself is untouched.
- **First authored `quiz` use.** A renderer that no lesson has used before may show layout or a11y issues in both themes; the a11y audit and a QA walk cover it.
- **Scope creep.** Verbal nouns and participles of derived forms are the obvious next ask; they belong to `b1-u3`, as a follow-up batch.

## 12. Audio on every Arabic prompt (added 2026-12-19, PR B)

**Why.** The user asked on 2026-12-19: "in this stage the students are beginners so lessons and exercises and quiz and flashcards be with Audios not read only". Before this, only the reading cards in `b1-u1` could be heard. Every question, match, gap and spelling step was silent.

**In content: every `b1-u1` lesson, no engine change.**
- **Multiple-choice questions** (`choice` and every variant, `practice-choice`, `quiz`): every Arabic prompt carries `audioText`, which `renderMCQ` already renders as a Listen / Slower control. A prompt that pairs two words with "·" or "←" is spoken with a pause in between.
- **Questions with Arabic choices but no Arabic prompt** (8 of them): `audioText` reads the choices in the order shown. Tapping a choice answers it, so a choice can't double as a play button.
- **Spelling (`build`):** every item carries `audio`, which the build renderer already supports (M20-B5's dictation control). Learners hear the word, then spell it.

**In the engine: three opt-in options, additive.** A lesson without the flag renders exactly as before.
- `match` with `speakTiles: true`: tapping an Arabic tile also speaks it.
- `cloze` with `listenAfter: true`: once the gap is answered, a Listen control plays the whole sentence with the correct word. It never appears before the answer, because the audio would give the gap away.
- `explain` with `previewAudio: true`: each preview symbol becomes a button that speaks it, with the hint "🔊 Tap a word to hear it". Each button is at least 44 × 44 px, with contrast of 6.3:1 (light) and 5.6:1 (dark).

**Review cards.** This change applies app-wide. Review is where a word or sentence comes back, so:
- word cards and sentence cards carry `audioText`;
- a word's spelling card carries `audio`;
- a gap card carries `listenAfter`.

Letter, mark and syllable cards stay silent: their question is "How is this read?", which the audio would answer. Lessons that `fromObjectives` generates are unchanged. *(Later: M28-B10 carries this pass to every other unit, generated lessons included. See [m28b10_audio_every_unit_scope.md](m28b10_audio_every_unit_scope.md).)*

**Flashcards.** The Flashcards view is M14's frozen 46-word starter deck (M14 invariants I6/I7, and the Vocabulary Quiz reads the same deck). No `b1-u1` verb is in it. That deck already speaks its cards (🔊). Growing it to the later units' words is a product decision with its own scope, not part of this PR. Until then, review is where this unit's words come back, and it now speaks them. *(Since then, M14.3 (#88) grows the deck with the learner: finishing a `b1-u1` lesson adds its verbs, and each card speaks with 🔊. See [m14.3_flashcards_deck_growth_scope.md](m14.3_flashcards_deck_growth_scope.md).)*

**Invariants.** `buildAudioControl()` and `playArabicAudio()` are only called, never changed. Audio stays honest: every control shows its 🔈 Synthesized / 🎙️ Recorded tag. Nothing new is fetched. Verse audio is the same synthesized voice the reading cards already used, labelled as such; it is not a recitation.

**QA.** Two new checks.
- Every Arabic prompt in `b1-u1` has its audio field, under every emphasis. The present-tense lesson and Form VI are rendered with `playArabicAudio` stubbed, to confirm what each control plays.
- Review word and sentence cards carry audio, and letter cards stay silent.

