/* =============================================================================
   content-i18n.js  —  M29.1c: the content's English, by language
   =============================================================================
   DEVELOPMENT / BUILD-TIME MODULE (Node built-ins only). Never shipped as a
   file; three of its functions are written into index.html's generated
   block by tools/build-content.js, so the page and the build key every
   string the same way (m29_implementation_scope.md §6).

   - FIELDS: every field of the compiled CONTENT tables that holds English a
     learner reads. Ids, tags, keys, transliteration and Arabic are not on
     it. A path is dot-separated: `name[]` walks an array, `*` every key.
     The overlay (in the page), the translation memory's matching and the
     pseudo-languages all read this one list, so they can't disagree.
   - A translation memory, content/i18n/<code>/tm.json, is an array of
       { "en": source, "ctx"?: context, "tr": translation, "batch": "...",
         "flags": [{ "flag": "...", "resolution": "..." }] }
     keyed by the normalised English (and its context). The glossary,
     content/i18n/<code>/glossary.json, is an array of { "en", "tr", "note"? }:
     a term whose rendering is fixed. A language's interface strings are
     content/i18n/<code>/ui.json, with content/ui.json's keys.
   - A language file maps a 32-bit key of each string to its translation, so
     the English isn't shipped twice (§10 P3). Two different strings with one
     key stop the build.
   ============================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");
const { pseudo, placeholders, validateUi } = require("./ui-strings.js");

const FIELDS = [
    "skills[].name", "skills[].blurb",
    "levels[].name", "levels[].blurb",
    "descriptors[].canDo",
    "lexemes[].en", "lexemes[].example.en", "lexemes[].notes",
    "marks[].name", "marks[].fn",
    "syllables[].gloss",
    "grammar[].name", "grammar[].rule", "grammar[].commonErrors[]",
    "texts[].en", "texts[].sentences[].en", "texts[].turns[].en", "texts[].words[].gloss",
    "minimalPairs[].words[].en", "minimalPairs[].words[].notes",
    "searchTerms[].note",
    "curriculum.units[].title", "curriculum.units[].blurb",
    "curriculum.lessons[].title", "curriculum.lessons[].blurb",
    "lessons[].title", "lessons[].smartNudge.prompt",
    "lessons[].steps[].title", "lessons[].steps[].body[]", "lessons[].steps[].intro",
    "lessons[].steps[].message", "lessons[].steps[].prompt", "lessons[].steps[].explanation",
    "lessons[].steps[].finishLabel", "lessons[].steps[].options[].label",
    "lessons[].steps[].items[].english", "lessons[].steps[].items[].name",
    "lessons[].steps[].items[].examples[].english", "lessons[].steps[].word.english",
    "lessons[].steps[].questions[].prompt", "lessons[].steps[].questions[].explanation",
    "lessons[].steps[].questions[].options[].label",
    "lessons[].steps[].exercise.prompt", "lessons[].steps[].exercise.explanation",
    "lessons[].steps[].exercise.hint", "lessons[].steps[].exercise.options[].en",
    "lessons[].steps[].exercise.options[].label", "lessons[].steps[].exercise.pairs[].b",
    "lessons[].steps[].exercise.variants.*.prompt", "lessons[].steps[].exercise.variants.*.explanation",
    "lessons[].steps[].exercise.variants.*.hint", "lessons[].steps[].exercise.variants.*.options[].en",
    "lessons[].steps[].exercise.variants.*.options[].label", "lessons[].steps[].exercise.variants.*.pairs[].b",
];

/* Every other string field is named here, with why it isn't translated, so a
   new field that holds English can't slip past: the build fails on a field
   that is on neither list (unlistedFields). By the field's own name: */
const NOT_LEARNER_KEYS = {
    "ids and references": ["id", "objectId", "objectIds", "_objectId", "objectives", "prereqs", "examples", "targets",
        "exampleWord", "lexemeId", "curriculumLessonId", "unitId", "textId", "pairId", "heard", "contrastPhonemes", "phoneme"],
    "tags and kinds the code reads": ["kind", "type", "level", "skills", "skill", "_skill", "status", "source", "tags", "topic",
        "pos", "gender", "emphasisTag", "concept", "textType", "markClass", "shape", "assess", "unit", "drillType",
        "position", "case", "role", "sound", "on"],
    "answer keys": ["answer", "key"],
    "audio": ["audioKey", "audioText"],
    "transliteration, the same in every language": ["translit"],
    "Arabic shown as it is": ["arabicPrompt", "sentenceHtml"],
};
/* By path: */
const NOT_LEARNER_PATHS = {
    "legacyFlashcardId.*": "the M14 number-to-lexeme map",
    "lessons[].smartNudge.rule": "the nudge's kind",
    "texts[].notes": "authors' notes, never shown",
    "descriptors[].notes": "authors' notes, never shown",
    "searchTerms[].terms[]": "Search matches English in every language (m29_implementation_scope.md §10 P9)",
};

/* ---- written into the page as they are (Function.prototype.toString) ----
   They use nothing outside themselves. */

/* The key form of an English string: trimmed, inner whitespace collapsed,
   one form of each quote and dash. Arabic is left exactly as it is. */
function i18nNormalize(s) {
    return String(s)
        .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'")
        .replace(/[\u201C\u201D\u201E\u201F\u2033]/g, '"')
        .replace(/[\u2010-\u2015\u2212]/g, "-")
        .replace(/\s+/g, " ").trim();
}

/* A 32-bit FNV-1a hash of the normalised string and its context, in base 36. */
function i18nKey(en, ctx) {
    const s = (ctx ? ctx + "\u0004" : "") + en;
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(36);
}

/* Call visit(holder, key, field) for every value a field path reaches. A
   field may end "#ctx" when one English string needs two renderings. */
function i18nWalk(root, fields, visit) {
    for (const field of fields) {
        const hash = field.indexOf("#");
        const ctx = hash === -1 ? "" : field.slice(hash + 1);
        const segs = (hash === -1 ? field : field.slice(0, hash)).split(".");
        const go = (node, i) => {
            if (node === null || typeof node !== "object") return;
            const seg = segs[i];
            const each = seg.slice(-2) === "[]";
            const name = each ? seg.slice(0, -2) : seg;
            const names = name === "*" ? Object.keys(node) : [name];
            const last = i === segs.length - 1;
            for (const k of names) {
                if (!Object.prototype.hasOwnProperty.call(node, k)) continue;
                const v = node[k];
                if (each) {
                    if (!Array.isArray(v)) continue;
                    for (let j = 0; j < v.length; j++) { if (last) visit(v, j, ctx); else go(v[j], i + 1); }
                } else if (last) visit(node, k, ctx);
                else go(v, i + 1);
            }
        };
        go(root, 0);
    }
}

const RUNTIME_FUNCTIONS = [i18nNormalize, i18nKey, i18nWalk];

/* ---- the build's side ---- */

/* A value is translated only when it holds English: pure Arabic labels
   (an Arabic option, a word tile) are skipped. */
const LATIN = /[A-Za-z]/;

/* Every English string the fields reach: Map key -> { en, ctx, count, at },
   and the keys two different strings share. */
function sourceStrings(content) {
    const map = new Map(), collisions = [];
    i18nWalk(content, FIELDS, (holder, k, ctx) => {
        const v = holder[k];
        if (typeof v !== "string" || !LATIN.test(v)) return;
        const en = i18nNormalize(v);
        const key = i18nKey(en, ctx);
        const had = map.get(key);
        if (!had) map.set(key, { en, ctx, count: 1 });
        else if (had.en !== en || had.ctx !== ctx) collisions.push(`key ${key} is shared by ${JSON.stringify(had.en)} and ${JSON.stringify(en)}; give one a #ctx in tools/content-i18n.js FIELDS`);
        else had.count++;
    });
    return { map, collisions };
}

/* Field paths (arrays as [], keys as they are) whose strings hold Latin
   letters but that neither list names. */
function unlistedFields(content) {
    const keys = new Set([].concat(...Object.values(NOT_LEARNER_KEYS)));
    const patterns = FIELDS.map(f => f.split("#")[0]).concat(Object.keys(NOT_LEARNER_PATHS));
    const segs = p => p.split(".").map(x => x.slice(-2) === "[]" ? [x.slice(0, -2), true] : [x, false]);
    const matches = (pat, p) => {
        const a = segs(pat), b = segs(p);
        return a.length === b.length && a.every(([n, arr], i) => arr === b[i][1] && (n === "*" || n === b[i][0]));
    };
    const found = new Set();
    (function walk(v, p) {
        if (Array.isArray(v)) { v.forEach(x => walk(x, p + "[]")); return; }
        if (v && typeof v === "object") { for (const [k, x] of Object.entries(v)) walk(x, p ? p + "." + k : k); return; }
        if (typeof v !== "string" || !LATIN.test(v)) return;
        const last = segs(p).pop()[0];
        if (!keys.has(last) && !patterns.some(pat => matches(pat, p))) found.add(p);
    })(content, "");
    return [...found].sort();
}

/* The Arabic runs in a string: words in the Arabic blocks, with the
   spaces between them. */
const AR_RUN = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+(?:\s+[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+)*/g;
const arabicRuns = s => String(s).match(AR_RUN) || [];
const arabicWords = s => arabicRuns(s).join(" ").split(/\s+/).filter(Boolean).sort();
/* M29.1e — a translation writes the English's arrows as the English does,
   "→" and "←" as many times each, wherever its word order puts them: in a
   right-to-left interface the app turns them round itself. */
const arrowsOf = s => (String(s).match(/[→←]/g) || []).sort().join("");
const arrowProblem = (en, tr) => arrowsOf(en) === arrowsOf(tr) ? null
    : `the arrows "${arrowsOf(en)}" became "${arrowsOf(tr)}": write them as the English does (a right-to-left interface turns them round)`;

/* The checks on one translation that need no browser (scope §4.8 step 2):
   every {placeholder} kept and none added; the English's arrows kept; every
   Arabic run exactly the source's; every glossary term rendered as the
   glossary says. */
function checkTranslation(en, tr, glossary) {
    const problems = [];
    const pe = placeholders(en).join(","), pt = placeholders(tr).join(",");
    if (pe !== pt) problems.push(`placeholders {${pe}} became {${pt}}`);
    const ap = arrowProblem(en, tr);
    if (ap) problems.push(ap);
    for (const run of arabicRuns(en)) if (tr.indexOf(run) === -1) problems.push(`the Arabic "${run}" isn't kept exactly`);
    if (arabicWords(en).join(" ") !== arabicWords(tr).join(" ")) problems.push("the translation has Arabic the English doesn't");
    for (const g of glossary || []) {
        const re = new RegExp("(^|[^A-Za-z])" + g.en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "($|[^A-Za-z])", "i");
        if (re.test(en) && tr.indexOf(g.tr) === -1) problems.push(`the glossary renders "${g.en}" as "${g.tr}"`);
    }
    return problems;
}

/* Read and validate content/i18n/<code>/: tm.json, glossary.json, ui.json.
   A missing file is an empty one. */
function readLanguage(contentDir, code) {
    const dir = path.join(contentDir, "i18n", code);
    const errors = [];
    const read = (f, fallback) => {
        const p = path.join(dir, f);
        if (!fs.existsSync(p)) return fallback;
        try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (e) { errors.push(`i18n/${code}/${f}: cannot parse — ${e.message}`); return fallback; }
    };
    const tm = read("tm.json", []), glossary = read("glossary.json", []);
    let ui = {};
    if (fs.existsSync(path.join(dir, "ui.json"))) {
        const r = validateUi(fs.readFileSync(path.join(dir, "ui.json"), "utf8"));
        ui = r.ui; errors.push(...r.errors.map(e => `i18n/${code}/ui.json: ${e}`));
    }
    errors.push(...validateTm(tm, code), ...validateGlossary(glossary, code));
    return { tm, glossary, ui, errors };
}

function validateTm(tm, code) {
    const errors = [], seen = new Map();
    if (!Array.isArray(tm)) return [`i18n/${code}/tm.json: must be an array of entries`];
    tm.forEach((e, i) => {
        const at = `i18n/${code}/tm.json[${i}]`;
        if (!e || typeof e !== "object") { errors.push(`${at}: not an object`); return; }
        if (typeof e.en !== "string" || !e.en.trim()) errors.push(`${at}: "en" must be the English source`);
        if (typeof e.tr !== "string" || !e.tr.trim()) errors.push(`${at}: "tr" must be the translation`);
        if (e.ctx !== undefined && (typeof e.ctx !== "string" || !e.ctx)) errors.push(`${at}: "ctx" must be a non-empty string when present`);
        if (typeof e.batch !== "string" || !e.batch) errors.push(`${at}: "batch" must name the batch`);
        if (!Array.isArray(e.flags) || e.flags.some(f => !f || typeof f.flag !== "string" || typeof f.resolution !== "string"))
            errors.push(`${at}: "flags" must be an array of { flag, resolution }`);
        for (const k of Object.keys(e)) if (["en", "ctx", "tr", "batch", "flags"].indexOf(k) === -1) errors.push(`${at}: unknown field "${k}"`);
        if (typeof e.en === "string") {
            const key = i18nKey(i18nNormalize(e.en), e.ctx || "");
            if (seen.has(key)) errors.push(`${at}: the same English as entry ${seen.get(key)}`);
            else seen.set(key, i);
        }
    });
    return errors;
}

function validateGlossary(glossary, code) {
    if (!Array.isArray(glossary)) return [`i18n/${code}/glossary.json: must be an array of { en, tr }`];
    return glossary.flatMap((g, i) => (g && typeof g.en === "string" && g.en && typeof g.tr === "string" && g.tr)
        ? [] : [`i18n/${code}/glossary.json[${i}]: needs "en" and "tr"`]);
}

/* Matching (§6.4), the checks on each entry (§6.5) and the interface
   strings, for one language. A live language fails on anything; a draft's
   missing and stale entries are reported, its broken entries still fail. */
function checkLanguage(lang, files, source, uiSource) {
    const errors = files.errors.slice(), report = {};
    const byKey = new Map();
    for (const e of Array.isArray(files.tm) ? files.tm : []) if (e && typeof e.en === "string") byKey.set(i18nKey(i18nNormalize(e.en), e.ctx || ""), e);
    const missing = [...source.map].filter(([k]) => !byKey.has(k)).map(([, s]) => s.en);
    const stale = [...byKey].filter(([k]) => !source.map.has(k)).map(([, e]) => e.en);
    for (const [, e] of byKey) {
        if (typeof e.tr !== "string") continue;
        for (const p of checkTranslation(e.en, e.tr, files.glossary)) errors.push(`${lang.code}: ${JSON.stringify(e.en.slice(0, 60))}: ${p}`);
    }
    const uiMissing = Object.keys(uiSource).filter(k => files.ui[k] === undefined);
    for (const k of Object.keys(files.ui)) {
        if (uiSource[k] === undefined) { errors.push(`${lang.code}: ui.json has "${k}", which content/ui.json doesn't`); continue; }
        const forms = v => typeof v === "string" ? { other: v } : v;
        const src = forms(uiSource[k]), tr = forms(files.ui[k]);
        const want = placeholders(src.other).join(",");
        for (const [c, s] of Object.entries(tr)) if (placeholders(s).join(",") !== want) errors.push(`${lang.code}: ui "${k}" (${c}) has placeholders {${placeholders(s).join(",")}}, the English {${want}}`);
        for (const [c, s] of Object.entries(tr)) { const ap = arrowProblem(src[c] !== undefined ? src[c] : src.other, s); if (ap) errors.push(`${lang.code}: ui "${k}" (${c}): ${ap}`); }
    }
    report.content = { strings: source.map.size, translated: source.map.size - missing.length, missing, stale };
    report.ui = { strings: Object.keys(uiSource).length, missing: uiMissing };
    if (lang.status === "live") {
        missing.forEach(en => errors.push(`${lang.code} is live, and ${JSON.stringify(en.slice(0, 70))} has no translation`));
        stale.forEach(en => errors.push(`${lang.code} is live, and its entry for ${JSON.stringify(en.slice(0, 70))} matches no English in the app (the English changed?)`));
        uiMissing.forEach(k => errors.push(`${lang.code} is live, and the interface string "${k}" has no translation`));
    }
    return { errors, report };
}

/* A language file's content: key -> translation, for the current entries. */
function packContent(files, source) {
    const out = {};
    for (const e of files.tm) {
        const key = i18nKey(i18nNormalize(e.en), e.ctx || "");
        if (source.map.has(key)) out[key] = e.tr;
    }
    return out;
}

/* The pseudo-languages' content: every source string, wrapped. */
function pseudoContent(source) {
    const out = {};
    for (const [key, s] of source.map) out[key] = pseudo(s.en);
    return out;
}

/* The source strings as a translation memory: what --pseudo's self-test and
   a new language's first batch start from. */
function sourceAsTm(source, tr, batch) {
    return [...source.map.values()].map(s => Object.assign({ en: s.en }, s.ctx ? { ctx: s.ctx } : {}, { tr: tr(s.en), batch, flags: [] }));
}

module.exports = {
    FIELDS, NOT_LEARNER_KEYS, NOT_LEARNER_PATHS, RUNTIME_FUNCTIONS, i18nNormalize, i18nKey, i18nWalk, sourceStrings, unlistedFields, arabicRuns,
    checkTranslation, readLanguage, validateTm, validateGlossary, checkLanguage, packContent, pseudoContent, sourceAsTm,
};
