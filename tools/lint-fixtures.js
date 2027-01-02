/* =============================================================================
   lint-fixtures.js  —  deliberately-broken content, one per linter rule
   =============================================================================
   Each fixture is a minimal `data` object with exactly one fault. The test
   in this file asserts the linter flags it, and that the fixed version is
   clean. Node built-ins only. Run:  node tools/lint-fixtures.js
   ============================================================================= */
"use strict";
const { lint } = require("./content-lint.js");

const wordlists = { a1: [{ en: "book", topic: "school", pos: "noun", priority: 1 }] };

/* helper: one lexeme object with sane defaults, overridden per fixture */
const lex = (over) => Object.assign({
    id: "lex:fix", kind: "lexeme", ar: "كِتَاب", translit: "kitāb", en: "book",
    pos: "noun", topic: "school", level: "A1", skills: ["vocabulary"], prereqs: [],
}, over);

/* helper: one text object with sane defaults, overridden per fixture */
const txt = (over) => Object.assign({
    id: "txt:fix", kind: "text", textType: "sentence", source: "m20",
    vowelled: "الطَّالِبُ فِي الْمَدْرَسَةِ", translit: "aṭ-ṭālibu fī al-madrasati",
    en: "The student is at school.", level: "A2", skills: ["reading"],
}, over);

const FIXTURES = [
    {
        rule: "register",
        kind: "error",
        broken: { lexemes: [lex({ id: "lex:reg", ar: "أَنَا عَايِز مَاء", translit: "anā ʿāyiz māʾ", en: "I want water" })] },
        fixed:  { lexemes: [lex({ id: "lex:reg", ar: "أُرِيدُ مَاءً", translit: "urīdu māʾan", en: "I want water" })] },
    },
    {
        rule: "ar-indic",
        kind: "error",
        broken: { lexemes: [lex({ id: "lex:dig", ar: "٣ كُتُب", translit: "3 kutub", en: "3 books", topic: "school" })] },
        fixed:  { lexemes: [lex({ id: "lex:dig", ar: "ثَلَاثَةُ كُتُب", translit: "thalāthatu kutub", en: "three books", topic: "school" })] },
    },
    {
        rule: "emphatic",
        kind: "error",
        broken: { lexemes: [lex({ id: "lex:emp", ar: "صَغِير", translit: "saghīr", en: "small" })] },   // ص but translit "s"
        fixed:  { lexemes: [lex({ id: "lex:emp", ar: "صَغِير", translit: "ṣaghīr", en: "small" })] },
    },
    {
        rule: "harakat",
        kind: "warning",
        broken: { lexemes: [lex({ id: "lex:hrk", ar: "بيت", translit: "bayt", en: "house" })] },        // fully bare
        fixed:  { lexemes: [lex({ id: "lex:hrk", ar: "بَيْت", translit: "bayt", en: "house" })] },
    },
    {
        rule: "longvowel",
        kind: "warning",
        broken: { lexemes: [lex({ id: "lex:lv", ar: "بب", translit: "bābā", en: "daddy" })] },
        fixed:  { lexemes: [lex({ id: "lex:lv", ar: "بَابَا", translit: "bābā", en: "daddy" })] },
    },
    {
        rule: "length",
        kind: "warning",
        broken: { lexemes: [lex({ id: "lex:len", ar: "بَاب", translit: "muʿallimatun kabīratun", en: "door" })] },
        fixed:  { lexemes: [lex({ id: "lex:len", ar: "بَاب", translit: "bāb", en: "door" })] },
    },
    {
        rule: "levelfit",
        kind: "warning",
        broken: { lexemes: [lex({ id: "lex:lf", en: "epistemology", topic: "school", level: "A1" })] },
        fixed:  { lexemes: [lex({ id: "lex:lf", en: "book", topic: "school", level: "A1" })] },
    },
    {
        rule: "parseword",
        kind: "error",
        // "الْمُعَلِّمُ" (the teacher) never appears in the fixture sentence
        broken: { texts: [txt({ id: "txt:pw", parse: [{ word: "الْمُعَلِّمُ", role: "fail" }] })] },
        fixed:  { texts: [txt({ id: "txt:pw", parse: [{ word: "الطَّالِبُ", role: "fail" }] })] },
    },
    {
        rule: "parserole",
        kind: "error",
        broken: { texts: [txt({ id: "txt:pr", parse: [{ word: "الطَّالِبُ", role: "subject" }] })] },   // not in the closed vocabulary
        fixed:  { texts: [txt({ id: "txt:pr", parse: [{ word: "الطَّالِبُ", role: "mubtada" }] })] },
    },
    {
        rule: "parsecase",
        kind: "error",
        broken: { texts: [txt({ id: "txt:pc", parse: [{ word: "الطَّالِبُ", role: "mubtada", case: "nominative" }] })] },   // not in the closed vocabulary
        fixed:  { texts: [txt({ id: "txt:pc", parse: [{ word: "الطَّالِبُ", role: "mubtada", case: "raf" }] })] },
    },
    {
        // M29.1a — an `fr` field, nested as the old lesson drafts had it
        rule: "fr",
        kind: "error",
        broken: { lessons: [{ id: "a1-fix", title: "Fix", steps: [{ type: "intro", title: "Hello", fr: { title: "Bonjour" } }] }] },
        fixed:  { lessons: [{ id: "a1-fix", title: "Fix", steps: [{ type: "intro", title: "Hello" }] }] },
    },
];

let fails = 0;
const ok = (c, m) => { console.log((c ? "  ✔ " : "  ✘ ") + m); if (!c) fails++; };

for (const fx of FIXTURES) {
    const b = lint(fx.broken, wordlists, {});
    const f = lint(fx.fixed, wordlists, {});
    const bag = fx.kind === "error" ? b.errors : b.warnings;
    const hit = bag.some(x => x.indexOf(fx.rule) === 0);
    ok(hit, `[${fx.rule}] fixture is flagged (${fx.kind})`);
    const fixedClean = f.errors.length === 0 && f.warnings.filter(x => x.indexOf(fx.rule) === 0).length === 0;
    ok(fixedClean, `[${fx.rule}] fixed version is clean`);
    // allow-list silences it — the allow-listed rule name is always exactly
    // fx.rule (M21.6: simplified from a hand-enumerated ternary chain that
    // silently fell back to "register" for any rule name it didn't already
    // know about — dead code for the 7 rules that predate it, since each of
    // those branches just mapped fx.rule back to itself, but a real bug for
    // parseword/parserole/parsecase below, which it would have mis-tested).
    const allowed = lint(fx.broken, wordlists, { [Object.values(fx.broken)[0][0].id]: [fx.rule] });
    const stillFlagged = (fx.kind === "error" ? allowed.errors : allowed.warnings).some(x => x.indexOf(fx.rule) === 0);
    ok(!stillFlagged, `[${fx.rule}] _lint-allow.json silences it`);
}

/* levelfit gloss normalisation — a compound / qualified English gloss should
   still match a plain word-list lemma (and vice-versa), so real A1 vocab
   isn't flagged just because the gloss is worded differently. */
const nWl = { a1: [
    { en: "orange (colour)", topic: "colours", pos: "adjective", priority: 3 },
    { en: "to hear",         topic: "verbs",   pos: "verb",      priority: 1 },
    { en: "town / village",  topic: "places",  pos: "noun",      priority: 2 },
    { en: "they (m.)",       topic: "social",  pos: "pronoun",   priority: 1 },
] };
const nOK = [
    lex({ id: "lex:n1", en: "orange" }),
    lex({ id: "lex:n2", en: "to hear / to listen" }),
    lex({ id: "lex:n3", en: "village" }),
    lex({ id: "lex:n4", en: "they (masculine/mixed group)" }),
];
const nRes = lint({ lexemes: nOK }, nWl, {});
ok(nRes.warnings.filter(w => w.indexOf("levelfit") === 0).length === 0,
   "[levelfit] compound / qualified glosses match a plain lemma");
const nBad = lint({ lexemes: [lex({ id: "lex:n5", en: "photosynthesis" })] }, nWl, {});
ok(nBad.warnings.some(w => w.indexOf("levelfit") === 0),
   "[levelfit] a genuinely off-level word still warns");

/* M21 batch 1: harakat and levelfit both now also cover A2, checked against
   wordlists.a2 the same way A1 is checked against wordlists.a1. */
const a2Wl = { a1: wordlists.a1, a2: [
    { en: "yesterday", topic: "verbal-sentence", pos: "adverb", priority: 1 },
] };

const a2HrkBad = lint({ lexemes: [lex({ id: "lex:a2hrk", ar: "بيت", translit: "bayt", en: "house", level: "A2" })] }, a2Wl, {});
ok(a2HrkBad.warnings.some(w => w.indexOf("harakat") === 0),
   "[harakat] now also fires on A2 content");

const a2LfOK = lint({ lexemes: [lex({ id: "lex:a2lf1", en: "yesterday", topic: "verbal-sentence", level: "A2" })] }, a2Wl, {});
ok(a2LfOK.warnings.filter(w => w.indexOf("levelfit") === 0).length === 0,
   "[levelfit] an A2 lexeme on wordlists.a2 doesn't warn");

const a2LfBad = lint({ lexemes: [lex({ id: "lex:a2lf2", en: "photosynthesis", topic: "verbal-sentence", level: "A2" })] }, a2Wl, {});
ok(a2LfBad.warnings.some(w => w.indexOf("levelfit") === 0 && w.indexOf("A2") !== -1 && w.indexOf("wordlists/a2.json") !== -1),
   "[levelfit] an A2 lexeme missing from wordlists.a2 warns, citing a2.json");

/* M21 batch 3: a single attachable prefix (وَ, فَ, بِ, لِ, كَ) glued directly
   onto the definite article — وَالنِّصْفُ, "and the half" — must not trip the
   harakat check on the assimilated ل, the same way word-initial الـ already
   doesn't. A genuinely bare ل elsewhere still has to warn. */
const prefixDefOK = lint({ lexemes: [lex({ id: "lex:pfx1", ar: "وَالنِّصْفُ", translit: "wa-n-niṣfu", en: "and the half", level: "A2" })] }, a2Wl, {});
ok(prefixDefOK.warnings.filter(w => w.indexOf("harakat") === 0).length === 0,
   "[harakat] وَالنِّصْفُ (prefix + assimilated definite article) doesn't warn");

const bareLamBad = lint({ lexemes: [lex({ id: "lex:pfx2", ar: "بلغ", translit: "balagha", en: "he reached", level: "A2" })] }, a2Wl, {});
ok(bareLamBad.warnings.some(w => w.indexOf("harakat") === 0),
   "[harakat] a genuinely unvowelled ل elsewhere still warns");

/* M24.1: the search crosswalk (content/search-terms.json). Each broken entry
   carries exactly one fault; build-content.js treats every one as a hard
   error, so a crosswalk pointing at a renamed or deleted id can't ship. */
const { validateSearchTerms } = require("./search-terms.js");
const stKnown = new Set(["gr:verbal-sentence", "gr:present-tense", "a1-describing", "b2-u4"]);
const stGood = [
    { id: "st:pp", terms: ["present perfect"], targets: ["gr:verbal-sentence"], note: "Covered by the past tense." },
    { id: "st:pc", terms: ["present continuous"], targets: ["gr:present-tense"] },
    { id: "st:adj", terms: ["adjective"], targets: ["a1-describing", "b2-u4"] },      // planned lesson + planned unit resolve
    { id: "st:fut", terms: ["future"], targets: [], note: "Not in the course yet." },   // a known gap with its note
];
const stOK = validateSearchTerms(stGood, stKnown);
ok(stOK.errors.length === 0, "[searchterm] a well-formed crosswalk is clean");
ok(stOK.gaps.length === 1 && stOK.gaps[0].id === "st:fut", "[searchterm] an empty-targets entry is reported as a known gap");
const stBroken = [
    ["a target id that doesn't resolve", [{ id: "st:x", terms: ["past tense"], targets: ["gr:no-such-point"] }], "does not resolve"],
    ["an empty-targets entry without a note", [{ id: "st:x", terms: ["future"], targets: [] }], "must carry a note"],
    ["a term claimed by two entries", [{ id: "st:x", terms: ["adverb"], targets: ["gr:present-tense"] },
                                       { id: "st:y", terms: ["Adverb"], targets: ["gr:verbal-sentence"] }], "already claimed"],
    ["an id without the st: prefix", [{ id: "x", terms: ["past tense"], targets: ["gr:verbal-sentence"] }], 'starting "st:"'],
    ["an entry with no terms", [{ id: "st:x", terms: [], targets: ["gr:verbal-sentence"] }], "non-empty array"],
];
for (const [label, entries, expect] of stBroken) {
    const r = validateSearchTerms(entries, stKnown);
    ok(r.errors.some(e => e.indexOf("searchterm") === 0 && e.indexOf(expect) !== -1), `[searchterm] ${label} is a hard error`);
}

/* M28-B17: the General Arabic register linter (tools/register-lint.js).
   Every collocation rule's `bad` example in register-policy.json must fire
   and its `natural` forms must not; the cluster ratchet, the lexeme-example
   exemption, the Quranic exclusion and the allow-list each get one fixture. */
const RL = require("./register-lint.js");
const RP = JSON.parse(JSON.stringify(require("./register-policy.json")));
const rlRun = (data, policy, allow) => RL.registerLint(RL.buildCorpus(data, ""), policy || RP, allow || {});
for (const rule of RP.collocations.rules) {
    const rx = RL.compilePattern(rule.re);
    const bad = rule.bad.replace(/\([^)]*\)/g, "").split(" / ");
    for (const b of bad) ok(rx.test(RL.norm(b)), `[colloc ${rule.id}] "${b.trim()}" fires`);
    const nat = rule.natural.replace(/\([^)]*\)/g, "").split(" / ");
    for (const n of nat) ok(!rx.test(RL.norm(n)), `[colloc ${rule.id}] natural "${n.trim()}" is clean`);
}
const rlText = (id, vowelled, over) => Object.assign({ id, kind: "text", level: "A1", vowelled, en: "x" }, over);
const tenAdult = ["الْقِطَارُ مُتَأَخِّرٌ الْيَوْمَ", "الصَّيْدَلِيَّةُ قَرِيبَةٌ مِنَ الْمَحَطَّةِ", "الْمَكْتَبُ فِي الطَّابَقِ الثَّانِي", "الْفَاتُورَةُ غَالِيَةٌ هَذَا الشَّهْرَ",
    "الطَّبِيبُ مَشْغُولٌ الْيَوْمَ", "التَّذْكِرَةُ رَخِيصَةٌ", "الْفُنْدُقُ بَعِيدٌ عَنِ الْمَطَارِ", "الطَّقْسُ حَارٌّ الْيَوْمَ", "الْخَبَرُ مُهِمٌّ", "اللُّغَةُ الْعَرَبِيَّةُ جَمِيلَةٌ"];
const adultTexts = tenAdult.map((v, i) => rlText(`txt:fx-${i}`, v));
const rlClean = rlRun({ texts: adultTexts });
ok(rlClean.errors.length === 0, "[register] ten adult A1 sentences are clean");
const rlBusy = rlRun({ texts: adultTexts.slice(0, 8).concat([rlText("txt:fx-s1", "الطَّالِبُ فِي الْمَدْرَسَةِ"), rlText("txt:fx-s2", "الْبَيْتُ كَبِيرٌ")]) });
ok(rlBusy.errors.some(e => e.indexOf("cluster  A1") === 0), "[register] 2 of 10 A1 sentences in the cluster (20%) is over the A1 ratchet");
const rlQuran = rlRun({ texts: adultTexts.concat([rlText("txt:fx-q", "الطَّالِبُ فِي الْمَدْرَسَةِ", { emphasisTag: "quranic" })]) });
ok(rlQuran.errors.length === 0, "[register] a quranic-tagged text is not measured");
const rlSelf = rlRun({ texts: adultTexts, lexemes: [{ id: "lex:fx-sch", kind: "lexeme", ar: "مَدْرَسَة", level: "A1", example: { ar: "الْمَدْرَسَةُ قَرِيبَةٌ مِنَ الْمَحَطَّةِ", en: "x" } }] });
ok(rlSelf.errors.length === 0, "[register] a lexeme's example may use the lexeme's own cluster word");
const rlColl = rlRun({ texts: adultTexts.concat([rlText("txt:fx-c", "السَّيَّارَةُ سَهْلَةٌ فِي الْمَطَرِ")]) });
ok(rlColl.errors.some(e => e.indexOf("colloc C2") === 0), "[register] a hard collocation in General content is an error");
const rlRunsRows = RL.buildCorpus({ texts: [], lessons: [{ id: "fx-runs", level: "B1", steps: [{ exercise: { variants: { general: { prompt: "الرَّجُلِ and كَبِيرٌ each play a role here. Which pair is correct?" } } } }] }] }, "");
RL.registerLint(rlRunsRows, RP, {});
ok(rlRunsRows.length === 1 && rlRunsRows[0].colloc.length === 0, "[register] two Arabic words with English between them are not a collocation");
const rlAllow = rlRun({ texts: adultTexts.concat([rlText("txt:fx-c", "السَّيَّارَةُ سَهْلَةٌ فِي الْمَطَرِ")]) }, null, { "txt:fx-c": ["colloc"] });
ok(!rlAllow.errors.some(e => e.indexOf("colloc") === 0), "[register] an allow-listed collocation is not an error");
const rlKid = rlRun({ texts: adultTexts.concat([rlText("txt:fx-k", "الْوَلَدُ يَلْعَبُ فِي الشَّارِعِ")]) });
ok(rlKid.errors.some(e => e.indexOf("childish  A1") === 0) && rlKid.warnings.some(w => w.indexOf("childish") === 0), "[register] 'the boy plays' is a childish marker, over the A1 ratchet");

const fxVerse = "الْحَمْدُ لِلَّهِ الَّذِي أَنْزَلَ عَلَى عَبْدِهِ الْكِتَابَ";
const fxQuran = rlText("txt:quran-fx-1", fxVerse, { emphasisTag: "quranic", level: "B1" });
const vRows = RL.buildCorpus({ texts: [fxQuran], lessons: [{ id: "fx-verse", level: "B1", steps: [
    { items: [{ arabic: fxVerse, english: "x", emphasisTag: "both" }] },
    { exercise: { variants: { both: { arabicPrompt: fxVerse, explanation: "The object of أَنْزَلَ is الْكِتَابَ." } } } },
    { body: ["الطَّالِبُ يَقْرَأُ: " + fxVerse] }] }] }, "");
ok(!vRows.some(r => r.id.indexOf("fx-verse[0]") === 0 || r.id.indexOf("fx-verse[1]") === 0),
    "[register] a verse quoted in a 'both' lesson, and the exercise built on it, are not measured");
RL.registerLint(vRows, RP, {});
const vBody = vRows.find(r => r.id.indexOf("fx-verse[2]") === 0);
ok(vBody && vBody.cliche.indexOf("student") !== -1 && vBody.cliche.indexOf("book") === -1,
    "[register] the verse words in a mixed sentence are left out; the sentence's own cluster word still counts");

/* M29.1b: the interface table and the markup it writes (tools/ui-strings.js,
   m29_implementation_scope.md §5). A minimal page with one fault each. */
const UIS = require("./ui-strings.js");
const page = body => `<!DOCTYPE html>\n<html lang="en">\n<head>\n<title data-i18n="app.title">Learn</title>\n<style>.x{}</style>\n</head>\n<body>\n${body}\n<script>const a = "Not markup";</script>\n</body>`;
const uiOk = { "app.title": "Learn", "nav.home": "Home", "nav.label": "Primary", "quiz.score": "Score", "flash.tip": "Tip: <b>Space</b> shows it" };
const goodBody = '<nav data-i18n-attr="aria-label:nav.label" aria-label="Primary"><button>🏠<span data-i18n="nav.home">Home</span></button></nav>\n'
    + '<span data-i18n="quiz.score">Score <strong id="s">0</strong></span>\n<p data-i18n-html="flash.tip">Tip: <b>Space</b> shows it</p>\n'
    + '<p data-i18n-skip="translit">kitāb</p>';
const uiGood = UIS.syncMarkup(page(goodBody), uiOk);
ok(uiGood.errors.length === 0 && uiGood.stale.length === 0 && uiGood.count === 5, `[ui] a fully keyed page is clean (${uiGood.errors.concat(uiGood.stale).join("; ")})`);
ok(UIS.syncMarkup(page(goodBody + "\n<p>Hello there</p>"), uiOk).errors.some(e => /isn't keyed/.test(e)), "[ui] English text with no key is an error");
ok(UIS.syncMarkup(page(goodBody + '\n<button aria-label="Close dialog">✕</button>'), uiOk).errors.some(e => /aria-label="Close dialog"/.test(e)), "[ui] an aria-label with no key is an error");
ok(UIS.syncMarkup(page(goodBody + '\n<p data-i18n="nav.away">Away</p>'), uiOk).errors.some(e => /"nav.away" isn't in content\/ui.json/.test(e)), "[ui] a key missing from ui.json is an error");
ok(UIS.syncMarkup(page(goodBody + '\n<p data-i18n-html="flash.tip"><div>Tip</div></p>'), uiOk).errors.some(e => /holds <div>/.test(e)), "[ui] data-i18n-html with a block tag inside is an error");
ok(UIS.syncMarkup(page(goodBody + '\n<p data-i18n="nav.home">Home <b>x</b> again</p>'), uiOk).errors.some(e => /one text run/.test(e)), "[ui] data-i18n beside children with two text runs is an error");
const uiChanged = Object.assign({}, uiOk, { "nav.home": "Start & go" });
const uiStale = UIS.syncMarkup(page(goodBody), uiChanged);
ok(uiStale.errors.length === 0 && uiStale.stale.length === 1, "[ui] markup that differs from ui.json is stale");
const uiWritten = UIS.syncMarkup(page(goodBody), uiChanged, { write: true });
ok(/<span data-i18n="nav.home">Start &amp; go<\/span>/.test(uiWritten.html) && UIS.syncMarkup(uiWritten.html, uiChanged).stale.length === 0,
    "[ui] --write-app writes the ui.json string into the markup, escaped, and is then clean");
ok(UIS.syncMarkup(page(goodBody), uiOk, { write: true }).html === page(goodBody), "[ui] an unchanged table leaves every byte of the markup alone");
const uiRun = UIS.syncMarkup(page(goodBody), Object.assign({}, uiOk, { "quiz.score": "Points" }), { write: true }).html;
ok(/<span data-i18n="quiz.score">Points <strong id="s">0<\/strong><\/span>/.test(uiRun), "[ui] beside a child element, only the text run is rewritten");
const uiVal = s => UIS.validateUi(s).errors;
ok(uiVal('{"home": "Home"}').some(e => /isn't a key like/.test(e)), "[ui] a key without a dot is an error");
ok(uiVal('{"a.b": " "}').some(e => /is empty/.test(e)), "[ui] an empty string is an error");
ok(uiVal('{"a.b": "Card {n of 3"}').some(e => /brace/.test(e)), "[ui] a brace that isn't a placeholder is an error");
ok(uiVal('{"a.b": {"one": "{n} card"}}').some(e => /without "other"/.test(e)), "[ui] a plural object without \"other\" is an error");
ok(uiVal('{"a.b": {"single": "x", "other": "y"}}').some(e => /not an Intl.PluralRules category/.test(e)), "[ui] an unknown plural category is an error");
ok(uiVal('{\n  "a.b": "x",\n  "a.b": "y"\n}').some(e => /appears twice/.test(e)), "[ui] a duplicate key is an error");
ok(uiVal('{"a.b": "Card {n} of {total}", "a.c": {"one": "{n} card", "other": "{n} cards"}}').length === 0, "[ui] placeholders and a plural object are clean");
const ps = UIS.pseudo('Tip: <b>Space</b> {n} of الف & more');
ok(ps === "⟦Tiíp: <b>Spaáceé</b> {n} oóf الف & moóreé⟧", `[ui] the pseudo-language keeps tags, placeholders and Arabic, wraps and lengthens the rest (${ps})`);
ok(UIS.validateLanguages([{ code: "en", name: "English", dir: "ltr", status: "source", verses: "Sahih International" }]).length === 0, "[ui] languages.json with English as the source is clean");
ok(UIS.validateLanguages([{ code: "en", name: "English", dir: "ltr", status: "source", verses: "x" }, { code: "xx", name: "QA", dir: "ltr", status: "draft", verses: "x" }]).some(e => /pseudo-language/.test(e)), "[ui] a pseudo-language in languages.json is an error");
ok(UIS.validateLanguages([{ code: "fr", name: "Français", dir: "sideways", status: "live", verses: "Hamidullah" }]).length >= 2, "[ui] a bad direction and no source language are errors");
{
    // M29.1d2 — a key the script names as a string, or builds from a prefix, is used;
    // the generated table, which lists every key, doesn't count.
    const ui = { "a.lit": "x", "a.named": "x", "date.month.jan": "Jan", "a.unused": "x" };
    const html = page("") + '\n<script>t("a.lit"); tAppend(el, "a.named", {}); t("date.month." + m);\n'
        + '/* ===== AUTO-GENERATED by tools/build-content.js — do not edit by hand ===== */\nconst UI_STRINGS = { "a.unused": "x" };\n/* ===== END AUTO-GENERATED (CONTENT) ===== */\n</script>';
    ok(UIS.unusedKeys(ui, html).join() === "a.unused", `[ui] a key named as a string or built from a prefix is used; the generated table doesn't count (${UIS.unusedKeys(ui, html).join()})`);
}

/* M29.1c: content by language (tools/content-i18n.js, m29_implementation_scope.md §6). */
const CI = require("./content-i18n.js");
ok(CI.i18nNormalize("  It’s  “big” — very\n big ") === 'It\'s "big" - very big', "[i18n] normalising trims, collapses spaces and makes one form of each quote and dash");
const arNorm = "قَالَ: «السَّلَامُ عَلَيْكُمْ»";
ok(CI.i18nNormalize(arNorm) === arNorm, "[i18n] Arabic, and its own punctuation, is left exactly as it is");
ok(CI.i18nKey("hello") === "m3bicr" && CI.i18nKey("hello", "button") === "1x81tqt",
    "[i18n] the key of a string is pinned: changing the hash changes every language file");
const fxContent = {
    lexemes: [{ id: "lex:a", en: "house", translit: "bayt", example: { en: "The house is big.", translit: "x" } }, { id: "lex:b", en: "بيت" }],
    lessons: [{ title: "Homes", steps: [{ exercise: { variants: { general: { prompt: "Which one is “house”?" }, quranic: { prompt: "Which one is “house”?" } } } }] }],
};
const fxSource = CI.sourceStrings(fxContent);
ok(fxSource.map.size === 4 && [...fxSource.map.values()].find(x => x.en === 'Which one is "house"?').count === 2,
    "[i18n] the field list reaches arrays and every variant; one string counts once, pure Arabic is skipped");
ok(CI.unlistedFields({ lexemes: [{ en: "x", id: "lex:a", sparkle: "Shown to learners" }] }).join() === "lexemes[].sparkle",
    "[i18n] a field holding English that neither list names stops the build");
const twin = CI.sourceStrings({ lexemes: [{ en: "word 17035" }, { en: "word 172000" }] });
ok(twin.collisions.length === 1 && /give one a #ctx/.test(twin.collisions[0]), "[i18n] two different strings with one key stop the build");
let ctxSeen = [];
CI.i18nWalk({ a: [{ b: "Back" }] }, ["a[].b#button"], (h, k, ctx) => ctxSeen.push(ctx));
ok(ctxSeen.join() === "button", "[i18n] a field may carry a #ctx for a second rendering");
const tr = (en, t) => CI.checkTranslation(en, t, [{ en: "iḍāfa", tr: "iḍāfa" }]);
ok(tr("Card {n} of {total}", "Carte {n}").some(p => /placeholders/.test(p)), "[i18n] a dropped placeholder is an error");
ok(tr("Card {n}", "Carte {n} {x}").some(p => /placeholders/.test(p)), "[i18n] an added placeholder is an error");
ok(tr("السَّلَامُ عَلَيْكُمْ means peace", "السلام عليكم veut dire paix").some(p => /isn't kept exactly/.test(p)), "[i18n] Arabic changed in the translation is an error");
ok(tr("It means peace", "Cela veut dire سلام").some(p => /Arabic the English doesn't/.test(p)), "[i18n] Arabic added in the translation is an error");
ok(tr("This is an iḍāfa.", "C'est une annexion.").some(p => /glossary/.test(p)), "[i18n] a glossary term rendered another way is an error");
ok(tr("السَّلَامُ عَلَيْكُمْ, an iḍāfa? {n}", "{n} : السَّلَامُ عَلَيْكُمْ, une iḍāfa ?").length === 0, "[i18n] a translation that keeps all three is clean");
ok(tr("Next →", "التالي ←").some(p => /arrows/.test(p)), "[i18n] an arrow turned round by the translator is an error (M29.1e: the app turns it)");
ok(tr("letters → syllables → words", "lettres → syllabes").some(p => /arrows/.test(p)), "[i18n] a dropped arrow is an error");
ok(tr("← Back", "Retour ←").length === 0, "[i18n] an arrow the word order moves is clean");
const entry = (en, t) => ({ en, tr: t, batch: "fx-1", flags: [] });
ok(CI.validateTm([entry("house", "maison"), { en: "house", tr: "logis", batch: "fx-1", flags: [] }], "fx").some(e => /same English/.test(e)), "[i18n] two entries for one English string are an error");
ok(CI.validateTm([{ en: "house", tr: "", batch: "fx-1", flags: [], note: "x" }], "fx").length === 2, "[i18n] an empty translation and an unknown field are errors");
const fxLang = status => ({ code: "fx", status });
const fxFiles = { tm: [entry("house", "maison"), entry("The house is big.", "La maison est grande."), entry("Homes", "Logements"), entry("A word no longer in the app", "x")], glossary: [], ui: { "nav.home": "Accueil" }, errors: [] };
const live = CI.checkLanguage(fxLang("live"), fxFiles, fxSource, { "nav.home": "Home", "nav.learn": "Learn" });
ok(live.errors.some(e => /is live, and "Which one is/.test(e)) && live.errors.some(e => /matches no English/.test(e)) && live.errors.some(e => /"nav.learn" has no translation/.test(e)),
    "[i18n] a live language with a missing string, a stale entry and a missing interface string fails");
const draft = CI.checkLanguage(fxLang("draft"), fxFiles, fxSource, { "nav.home": "Home", "nav.learn": "Learn" });
ok(draft.errors.length === 0 && draft.report.content.missing.length === 1 && draft.report.content.stale.length === 1 && draft.report.ui.missing.join() === "nav.learn",
    "[i18n] the same language as a draft passes, and reports what is missing and stale");
const uiArrow = CI.checkLanguage(fxLang("draft"), { tm: [], glossary: [], ui: { "lesson.next": "Suivant ←" }, errors: [] }, fxSource, { "lesson.next": "Next →" });
ok(uiArrow.errors.some(e => /"lesson.next".*arrows/.test(e)), "[i18n] an interface string with its arrow turned round is an error");
const packed = CI.packContent(fxFiles, fxSource);
ok(Object.keys(packed).length === 3 && packed[CI.i18nKey("house")] === "maison", "[i18n] the language file carries only current entries, by key");

// ---- M29.2a — transliteration, French typography, verses and search (m29.2_french_scope.md §4.3–4.5) ----
{
    const fr = (en, t, g, o) => CI.checkTranslation(en, t, g || [], Object.assign({ lang: "fr" }, o || {}));
    const NB = "\u00A0";
    ok(fr("The iḍāfa joins two nouns.", "L’annexion joint deux noms.").some(p => /transliteration "iḍāfa"/.test(p)), "[fr] a dropped transliteration is an error");
    ok(fr("The iḍāfa joins two nouns.", "L’iḍāfa joint deux noms.").length === 0, "[fr] a transliteration kept as it is, after an elided article, is clean");
    ok(fr("Iḍāfa: two nouns", "L’iḍāfa" + NB + ": deux noms").length === 0 && fr("The maṣdars of Form II", "Les maṣdar de la forme II").length === 0,
        "[fr] a transliteration's first letter may change case, and an English plural's -s may go");
    ok(fr("Read the Qur'ān.", "Lisez le Coran.", [{ en: "Qur'ān", tr: "Coran" }]).length === 0, "[fr] a transliteration the glossary renders follows the glossary");
    ok(fr("It's a house.", "C'est une maison.").some(p => /straight apostrophe/.test(p)), "[fr] a straight apostrophe is an error");
    ok(fr('He said "yes".', 'Il a dit "oui".').some(p => /straight quotation mark/.test(p)), "[fr] a straight quotation mark is an error");
    ok(fr("Note: two words", "Note: deux mots").some(p => /no no-break space before ":"/.test(p)), "[fr] a missing no-break space before a colon is an error");
    ok(fr("Really?", "Vraiment ?").some(p => /a space before "\?"/.test(p)), "[fr] an ordinary space before ? is an error");
    ok(fr('"Yes"', "«oui»").some(p => /after «/.test(p)) && fr('"Yes"', "«" + NB + "oui»").some(p => /before »/.test(p)), "[fr] « » without their no-break spaces are errors");
    ok(fr('Note: "yes"! Qur\'an 49:13, at 9:30, {n}?', "Note" + NB + ": «" + NB + "oui" + NB + "»" + NB + "! Coran 49:13, à 9:30, {n}" + NB + "?").length === 0,
        "[fr] French typography is clean, and a reference, a time and a placeholder aren't flagged");
    ok(CI.checkTranslation("It's one.", "It's one.", [], { lang: "xx" }).length === 0, "[i18n] typography is the language's own: another language's isn't checked");
    ok(require("./ui-strings.js").pseudo("the iḍāfa").indexOf("iḍāfa") !== -1, "[i18n] the pseudo-languages keep a transliterated word as it is");

    // A made-up cache: test text under a fake edition, never a real translation's words.
    const VQ = require("./verse-quotes.js");
    const vfile = { edition: { name: "Test Edition", credit: "TestEd", quranAi: "xx-test", quranCom: 0 }, terms: null,
        verses: { "1:1": { text: "Voici le texte d’essai, qui n’est pas un verset, et il continue ici jusqu’au bout.", url: "https://quran.com/1:1?translations=0", fetched: "2027-01-01" }, "1:2": null },
        strings: [] };
    const ve = (en, quotes, verses) => ({ en, kind: "quote", verses: verses || ["1:1"], quotes });
    const credited = "…the test text, which is not a verse… (Qur'an 1:1, Sahih International)";
    const good = ve(credited, [{ en: "…the test text, which is not a verse…", tr: "…le texte d’essai, qui n’est pas un verset…" }]);
    const vtr = "…le texte d’essai, qui n’est pas un verset… (Coran 1:1, TestEd)";
    ok(VQ.checkVerseEntry(good, vtr, vfile).length === 0, "[verses] an excerpt that is an unbroken run of its verse, credited, is clean");
    ok(VQ.checkVerseEntry(ve(credited, [{ en: "x", tr: "le texte d’essai … il continue ici" }]), "le texte d’essai … il continue ici (Coran 1:1, TestEd)", vfile).length === 0,
        "[verses] runs joined by … in the verse's order are clean, and punctuation may drop at a run's ends");
    ok(VQ.checkVerseEntry(ve(credited, [{ en: "x", tr: "il continue ici … le texte d’essai" }]), "il continue ici … le texte d’essai (Coran 1:1, TestEd)", vfile).some(p => /unbroken run/.test(p)),
        "[verses] runs out of the verse's order are an error");
    ok(VQ.checkVerseEntry(ve(credited, [{ en: "x", tr: "le texte qui n’est pas un verset" }]), "le texte qui n’est pas un verset (Coran 1:1, TestEd)", vfile).some(p => /unbroken run/.test(p)),
        "[verses] an excerpt that isn't in its verse word for word is an error");
    ok(VQ.checkVerseEntry(good, "…le texte d’essai, qui n’est pas un verset… (Coran 1:1)", vfile).some(p => /doesn't name TestEd/.test(p)), "[verses] a verse string with no credit is an error");
    ok(VQ.checkVerseEntry(good, "…le texte d’essai, qui n’est pas un verset… (Coran 1:1, Sahih International)", vfile).some(p => /Sahih/.test(p)), "[verses] a credit still naming Sahih International is an error");
    ok(VQ.checkVerseEntry(good, "…le texte d’essai, qui n’est pas un verset… (Coran 1:2, TestEd)", vfile).some(p => /references/.test(p)), "[verses] a changed reference is an error");
    ok(VQ.checkVerseEntry(ve(credited, [{ en: "x" }]), vtr, vfile).some(p => /no "tr"/.test(p)), "[verses] a quote with no recorded excerpt is an error");
    ok(VQ.checkVerseEntry(ve(credited, [{ en: "x", tr: "le verset dit ceci" }]), vtr, vfile).some(p => /isn't in the translation/.test(p)), "[verses] a recorded excerpt missing from the string is an error");
    ok(VQ.checkVerseEntry(ve(credited, [{ en: "x", tr: "paroles", own: true }]), "paroles (Coran 1:1, TestEd)", vfile).length === 0, "[verses] the app's own word gloss (F4) skips the run check");
    ok(VQ.checkVerseEntry(ve(credited, [{ en: "x", tr: "le texte" }], ["1:2"]), "le texte (Coran 1:1, TestEd)", vfile).some(p => /isn't in the cache/.test(p)), "[verses] a verse the cache lacks is an error");
    ok(fr(credited, "«" + NB + "…le texte d’essai, qui n’est pas un verset…" + NB + "» (Coran 1:1, TestEd)", [], { verse: good, verses: vfile }).length === 0,
        "[verses] the excerpt is left out of the typography and transliteration checks: the translation's own words are never changed");
    ok(VQ.refsOf("Qur'an 2:255-257 and (106:2); at 9:30") .join() === "2:255-257,106:2,9:30" && VQ.expandRef("112:1-4").join() === "112:1,112:2,112:3,112:4", "[verses] references are read, and a range is expanded");
    ok(VQ.englishQuotes('Guide us to the straight path (Qur\'an 1:6, Sahih International)').join() === "Guide us to the straight path"
        && VQ.englishQuotes('Its plural is in رَبِّ الْعَالَمِينَ (Qur\'an 1:2), "Lord of the worlds".').join() === "Lord of the worlds"
        && VQ.englishQuotes('With a kasra, عَالِم is "scholar".').length === 0, "[verses] the English's verse spans are found: before a credit, after a reference; a word's own gloss isn't one");
    // A translated verse string must be in the inventory, even in a draft.
    const vContent = { lexemes: [{ id: "lex:v", en: "book", notes: "Its plural is in Qur'an 1:2, \"Lord of the worlds\"." }] };
    const vSource = CI.sourceStrings(vContent);
    const vNote = "Its plural is in Qur'an 1:2, \"Lord of the worlds\".";
    const vLang = f => CI.checkLanguage({ code: "fr", status: "draft" }, Object.assign({ tm: [entry(vNote, "Son pluriel est en Coran 1:2, «" + NB + "x" + NB + "»."), entry("book", "livre")], glossary: [], ui: {}, errors: [], search: null }, f), vSource, {}, vContent);
    ok(vLang({ verses: Object.assign({}, vfile, { strings: [] }) }).errors.some(e => /isn't in i18n\/fr\/verses.json/.test(e)), "[verses] a translated verse string missing from the inventory is an error in a draft");
    ok(vLang({ verses: null }).errors.some(e => /verses.json is missing/.test(e)), "[verses] a draft with no verses.json is an error");
    ok(vLang({ verses: Object.assign({}, vfile, { strings: [{ en: vNote, kind: "none", verses: [], quotes: [] }] }) }).errors.length === 0, "[verses] an entry marked none is listed, and not checked as a verse");
    const vLive = CI.checkLanguage({ code: "fr", status: "live" }, { tm: [entry("book", "livre")], glossary: [], ui: {}, errors: [], search: null, verses: Object.assign({}, vfile, { strings: [] }) }, vSource, {}, vContent);
    ok(vLive.errors.some(e => /is live, and the verse string/.test(e)), "[verses] a live language whose inventory lacks a verse string fails");
    ok(VQ.validateVerses({ edition: vfile.edition, verses: { "1:1": { text: "x" } }, strings: [] }, "fx").some(e => /fetched text, its quran.com url/.test(e)), "[verses] a cached verse needs its url and the date it was fetched");

    // Search: the language's own words name English entries by id.
    ok(CI.validateSearch({ elisions: ["l"], stopwords: [], terms: [{ id: "x", terms: ["passé composé"], targets: ["g:1"] }] }, "fx").some(e => /unknown field "targets"/.test(e)), "[search] a language's search term takes the English entry's targets, not its own");
    const sLang = CI.checkLanguage({ code: "fr", status: "draft" }, { tm: [], glossary: [], ui: {}, errors: [], verses: vfile, search: { elisions: [], stopwords: [], terms: [{ id: "st:gone", terms: ["passé"] }] } }, vSource, {}, Object.assign({ searchTerms: [{ id: "st:past", terms: ["past tense"] }] }, vContent));
    ok(sLang.errors.some(e => /names "st:gone"/.test(e)), "[search] a search term naming an entry content/search-terms.json doesn't have is an error");
    ok(JSON.stringify(CI.packSearch({ search: { elisions: ["l"], stopwords: ["le"], terms: [{ id: "st:past", terms: ["passé"] }] } })) === '{"elisions":["l"],"stopwords":["le"],"terms":{"st:past":["passé"]}}'
        && CI.packSearch({ search: { elisions: [], stopwords: [], terms: [] } }) === null, "[search] the language file carries the search words by id, and nothing when there are none");
}

// ---- M29.1d — the script's English left outside ⟦…⟧ (tools/i18n-unwrapped.js) ----
const UW = require("./i18n-unwrapped.js");
ok(UW.runsOf("⟦Léssóns⟧ 3 of 5\nNext →").join("|") === "3 of 5|Next →", "[unwrapped] what is outside ⟦…⟧ is split into runs; a run needs two Latin letters");
ok(UW.runsOf("⟦Yóú wórkéd thróúgh “⟦Hómé⟧”⟧ Done").join("|") === "Done", "[unwrapped] a translated string inside a translated string stays inside");
ok(UW.runsOf("بَيْت ⟦hóúsé⟧ 12").length === 0, "[unwrapped] Arabic and numbers are not English");
ok(UW.bare("aria-label=alif (أَلِف)") === "alif" && UW.bare("(nāma) —") === "nāma", "[unwrapped] a run is compared with the content's transliteration without its Arabic, brackets and punctuation");
ok(UW.screenOf("both: a1-u1-l1") === "lessons" && UW.screenOf("view home") === "view home", "[unwrapped] every lesson step is one screen, \"lessons\"");
{
    const screens = new Map([["view home", new Map([["Start →", 1], ["New", 1]])]]);
    const allow = new Map([["view home", new Set(["Start →", "Gone"])], ["settings", new Set(["Done"])]]);
    const r = UW.compareAllow(screens, allow);
    ok(r.fresh.join() === 'view home: "New"' && r.stale.join("|") === 'view home: "Gone"|settings: "Done"',
        "[unwrapped] English not on the list fails, and so does an entry no screen shows: the list only shrinks");
}

console.log("\n" + (fails === 0 ? "✅ ALL LINT FIXTURES BEHAVE" : "❌ " + fails + " FAILURE(S)"));
process.exit(fails ? 1 : 0);
