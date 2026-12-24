#!/usr/bin/env node
/* =============================================================================
   register-lint.js  —  M28-B17 General Arabic register & domains linter
   =============================================================================

   DEVELOPMENT / BUILD-TIME. Node built-ins only. The policy is
   general_arabic_register_and_domains.md; its machine-readable half is
   tools/register-policy.json.

   It reads every General Arabic string the learner meets (texts, lexeme
   examples, data lessons, the hand-authored catalog lessons in index.html),
   leaves out the Quranic track (emphasisTag "quranic", `variants.quranic`,
   txt:quran-* texts), and measures:

     - the school / home / football cluster's share of each level (capped);
     - the children's-book markers' share of each level (capped);
     - one textbook noun or adjective crowding out the rest (watch list);
     - repeated sentence frames (the same three words in many sentences);
     - topic concentration and domain rotation per lesson and per unit;
     - unnatural collocations and English calques (hard and soft rules).

   HARD errors (block tools/build-content.js on every run, and fail QA):
     - a level's cluster or childish share above its ratchet ceiling;
     - a `hard` collocation rule matching General Arabic content (a reviewed
       exception goes in content/_lint-allow.json under rule "colloc").
   Everything else is a WARNING for the author and the AI-check pass.

   Pure core: registerLint(corpus, policy, allow) -> { errors, warnings, stats }.
   buildCorpus(data, html) turns build-content's loaded data into the corpus.

   CLI (reads the repo itself):
     node tools/register-lint.js              summary + errors + warnings
     node tools/register-lint.js --report     the audit report (markdown) on stdout
     node tools/register-lint.js --review [--level A1] [--lesson <id>]
                                              the AI-check extract: every General
                                              sentence with its flags, by lesson
     node tools/register-lint.js --seed-table the doc's seed-lexicon table
     node tools/register-lint.js --write-seed-table
                                              splice it into the doc between its markers
     node tools/register-lint.js --json       stats as JSON
   Exit code 1 when there are hard errors (all modes except --seed-table).
   ============================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");

const MARKS_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const AR_RE = /[\u0621-\u064A]/;

/* ---- normalisation ---- */
function normChars(s) { return String(s).replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي"); }
/* JS's \b only knows ASCII word characters, so an Arabic-aware boundary
   stands in for every \b in a policy pattern */
const AR_B = "(?:(?<![\u0621-\u064A])(?=[\u0621-\u064A])|(?<=[\u0621-\u064A])(?![\u0621-\u064A]))";
function compilePattern(src) { return new RegExp(normChars(src).split("\\b").join(AR_B)); }
function norm(s) {
    return normChars(String(s).replace(/<[^>]+>/g, " ").replace(MARKS_RE, "").replace(/\u0640/g, ""))
        .replace(/[^\u0621-\u064A\s]/g, " ").replace(/\s+/g, " ").trim();
}
/* every way a word can be read once its proclitics are taken off:
   [{ core, article }] — the full match decides, so over-stripping is harmless */
function cores(tok) {
    const out = [{ core: tok, article: false }];
    const add = (n, art) => { if (tok.length - n >= 2) out.push({ core: tok.slice(n), article: art }); };
    if (/^ال/.test(tok)) add(2, true);
    if (/^لل/.test(tok)) add(2, true);
    if (/^[بكل]ال/.test(tok)) add(3, true);
    if (/^[وف]ال/.test(tok)) add(3, true);
    if (/^[وف]لل/.test(tok)) add(3, true);
    if (/^[وف][بكل]ال/.test(tok)) add(4, true);
    if (/^[وفبكل]/.test(tok)) add(1, false);
    if (/^[وف][بكل]/.test(tok)) add(2, false);
    return out;
}
function compileLemma(l) { return { ...l, rx: new RegExp("^(?:" + normChars(l.re) + ")$") }; }
function lemmaHit(lemma, toks) {
    for (const t of toks) for (const c of cores(t)) {
        if (lemma.article && !c.article) continue;
        if (lemma.rx.test(c.core)) return true;
    }
    return false;
}

/* ---- the seed lexicon as matchers ---- */
const SUFFIX = "(ي|ك|ه|ها|نا|كم|هم|ان|ين|ون|ات|ا)?";
function seedMatchers(policy) {
    const out = [];
    for (const d of policy.domains) for (const e of d.seed) {
        const [ar, , , , alt] = e;
        const words = norm(ar).split(" ");
        const m = { domain: d.key };
        if (words.length > 1) {
            m.phrase = new RegExp("(^| )(و|ف)?(ب|ل|ك)?(ال)?" + words.map(w => w.replace(/ة$/, "(ة|ت)")).join(" (ال)?") + "( |$)");
        } else {
            const w = words[0];
            const stem = /ة$/.test(w) ? w.slice(0, -1) + "(ة|ت\\S*|ات\\S*)" : w + SUFFIX;
            m.rx = new RegExp("^(?:" + stem + ")$");
        }
        if (alt) m.alt = new RegExp("^(?:" + normChars(alt) + ")$");
        out.push(m);
    }
    return out;
}
function domainsOf(n, toks, matchers) {
    const hit = new Set();
    for (const m of matchers) {
        if (hit.has(m.domain)) continue;
        if (m.phrase && m.phrase.test(n)) { hit.add(m.domain); continue; }
        for (const t of toks) {
            let ok = false;
            for (const c of cores(t)) if ((m.rx && m.rx.test(c.core)) || (m.alt && m.alt.test(c.core))) { ok = true; break; }
            if (ok) { hit.add(m.domain); break; }
        }
    }
    return hit;
}

/* ---- corpus ---- */
const SENT_FIELDS = new Set(["arabic", "ar", "arabicPrompt", "audioText", "label", "a", "b", "before", "after", "vowelled", "answer", "text", "sentenceHtml", "explanation", "prompt", "intro", "message"]);
/* string lists whose Arabic the learner reads: explain-step paragraphs and preview tiles */
const LIST_FIELDS = new Set(["body", "previewSymbols"]);

/* the hand-authored catalog lessons in index.html ("harakat-intro" … "pronunciation-foundations"):
   every double-quoted string with Arabic in it, attributed to the lesson it sits in */
function extractInlineLessons(html, curriculum) {
    const out = [];
    if (!html) return out;
    const m = html.match(/const lessons = \{([\s\S]*?)\n\};/);
    if (!m) return out;
    const body = m[1];
    const level = {};
    for (const l of (curriculum && curriculum.lessons) || []) if (/^steps:/.test(l.source)) level[l.source.slice(6)] = l.level;
    const heads = [...body.matchAll(/^ {4}"([a-z0-9-]+)":\s*\{/gm)].map(x => ({ id: x[1], at: x.index }));
    heads.forEach((h, i) => {
        const chunk = body.slice(h.at, i + 1 < heads.length ? heads[i + 1].at : body.length);
        const strings = [];
        for (const s of chunk.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)) if (AR_RE.test(s[1])) strings.push(s[1].replace(/\\"/g, '"'));
        out.push({ id: h.id, level: level[h.id] || "A1", strings });
    });
    return out;
}

/* buildCorpus(data, html): data is build-content's loaded data (texts,
   lexemes, lessons, curriculum). Returns rows
   { src, id, level, lesson, unit, tag, ar, en, words } — General Arabic only. */
function buildCorpus(data, html) {
    const rows = [];
    const cur = data.curriculum || { lessons: [], units: [] };
    const unitOf = {}, lessonsOf = {};
    for (const l of cur.lessons || []) {
        unitOf[l.id] = l.unitId;
        if (/^steps:/.test(l.source)) unitOf[l.source.slice(6)] = l.unitId;
        for (const o of l.objectives || []) (lessonsOf[o] = lessonsOf[o] || []).push(l.id);
    }
    // Qur'an text is never measured, even when a general or "both" lesson
    // quotes it: every run of three words found in a txt:quran-* text is
    // taken out of a sentence before it is counted, and an exercise built on
    // a verse (one of its sentences is all verse) is left out whole.
    const verseWin = new Set();
    for (const t of data.texts || []) {
        if (!/^txt:quran/.test(t.id)) continue;
        for (const v of [t.vowelled, t.unvowelled, t.reduced]) {
            if (!v) continue;
            const w = norm(v).split(" ").filter(Boolean);
            for (let i = 0; i + 3 <= w.length; i++) verseWin.add(w.slice(i, i + 3).join(" "));
        }
    }
    const verseCover = (toks) => {
        const cov = toks.map(() => false);
        for (let i = 0; i + 3 <= toks.length; i++)
            if (verseWin.has(toks.slice(i, i + 3).join(" "))) cov[i] = cov[i + 1] = cov[i + 2] = true;
        return cov;
    };
    const isVerse = (s) => { const t = norm(s).split(" ").filter(Boolean); return t.length >= 3 && verseCover(t).every(Boolean); };
    const push = (r) => {
        let n = norm(r.ar);
        if (!n) return;
        const all = n.split(" "), cov = verseCover(all);
        if (cov.some(Boolean)) { n = all.filter((_, i) => !cov[i]).join(" "); r.verseQuoted = true; }
        if (!n) return;
        r.n = n; r.toks = n.split(" "); r.words = r.toks.filter(t => t.length >= 2).length;
        // A collocation is two Arabic words side by side. Where English sits
        // between them ("الرَّجُلِ and كَبِيرٌ each play a role"), they are not,
        // so collocations are matched inside each Arabic run, not across one.
        r.runs = String(r.ar).split(/[A-Za-z=]+/).map(norm).filter(Boolean).map(run => {
            const t = run.split(" "), c = verseCover(t);
            return c.some(Boolean) ? t.filter((_, i) => !c[i]).join(" ") : run;
        }).filter(Boolean);
        if (r.words < 2) return;
        rows.push(r);
    };
    for (const t of data.texts || []) {
        if (t.emphasisTag === "quranic" || /^txt:quran/.test(t.id)) continue;
        let ar = t.vowelled || "";
        if (Array.isArray(t.turns) && t.turns.length) ar = t.turns.map(x => x.ar).join(" ");
        else if (!ar && Array.isArray(t.sentences)) ar = t.sentences.map(x => x.ar).join(" ");
        const ls = lessonsOf[t.id] || [];
        push({ src: "text", id: t.id, level: t.level, lesson: ls[0] || null, unit: ls[0] ? unitOf[ls[0]] : null, tag: t.emphasisTag || "both", ar, en: t.en || "" });
    }
    for (const x of data.lexemes || []) {
        if (x.emphasisTag === "quranic" || !x.example || !x.example.ar) continue;
        const ls = lessonsOf[x.id] || [];
        // the lexeme's own word is exempt from the cluster and childish counts
        // in its own example (an example of مَدْرَسَة has to say مَدْرَسَة): `self`
        push({ src: "lexeme-example", id: x.id, level: x.level, lesson: ls[0] || null, unit: ls[0] ? unitOf[ls[0]] : null, tag: x.emphasisTag || "both", ar: x.example.ar, en: x.example.en || "", self: x.ar });
    }
    for (const L of data.lessons || []) {
        const unit = L.unitId || unitOf[L.id] || null;
        const walk = (o, tag, at) => {
            if (Array.isArray(o)) { o.forEach((x, i) => walk(x, tag, `${at}[${i}]`)); return; }
            if (!o || typeof o !== "object") return;
            if (o.emphasisTag) tag = o.emphasisTag;
            if (Object.entries(o).some(([k, v]) => SENT_FIELDS.has(k) && typeof v === "string" && isVerse(v))) return;
            for (const [k, v] of Object.entries(o)) {
                // `fr` objects are the French copy dropped on 2026-12-22: no
                // learner sees them, so they are not measured
                if (k === "fr") continue;
                if (k === "variants" && v && typeof v === "object" && !Array.isArray(v)) {
                    for (const [vk, vv] of Object.entries(v)) if (vk !== "quranic") walk(vv, vk === "general" ? "general" : tag, `${at}.variants.${vk}`);
                    continue;
                }
                if (typeof v === "string") {
                    if (SENT_FIELDS.has(k) && AR_RE.test(v) && tag !== "quranic")
                        push({ src: "lesson", id: `${L.id}${at}.${k}`, level: L.level, lesson: L.id, unit, tag, ar: v, en: o.english || o.en || "" });
                } else if (Array.isArray(v) && LIST_FIELDS.has(k)) {
                    v.forEach((x, i) => { if (typeof x === "string" && AR_RE.test(x) && tag !== "quranic")
                        push({ src: "lesson", id: `${L.id}${at}.${k}[${i}]`, level: L.level, lesson: L.id, unit, tag, ar: x, en: "" }); });
                } else walk(v, tag, `${at}.${k}`);
            }
        };
        walk(L.steps || [], L.emphasisTag || "both", "");
    }
    for (const IL of extractInlineLessons(html, cur)) {
        IL.strings.forEach((s, i) => push({ src: "inline", id: `index.html:${IL.id}#${i}`, level: IL.level, lesson: IL.id, unit: unitOf[IL.id] || null, tag: "both", ar: s, en: "" }));
    }
    return rows;
}

/* ---- the linter ---- */
function registerLint(rows, policy, allow) {
    allow = allow || {};
    const allowed = (id, rule) => {
        const base = String(id).split(/[[.#]/)[0];
        return [id, base].some(k => Array.isArray(allow[k]) && allow[k].indexOf(rule) !== -1);
    };
    const errors = [], warnings = [];
    const cliche = policy.cliche.lemmas.map(compileLemma);
    const childish = policy.childish.markers.map(compileLemma);
    const watch = policy.watch.lemmas.map(compileLemma);
    const colloc = policy.collocations.rules.map(r => ({ ...r, rx: compilePattern(r.re) }));
    const matchers = seedMatchers(policy);
    const caps = policy.caps, rot = policy.rotation;

    /* annotate each row */
    for (const r of rows) {
        const selfToks = r.self ? norm(r.self).split(" ") : [];
        r.cliche = cliche.filter(l => lemmaHit(l, r.toks) && !(selfToks.length && lemmaHit({ ...l, article: false }, selfToks))).map(l => l.key);
        r.childish = childish.filter(l => lemmaHit(l, r.toks) && !(selfToks.length && lemmaHit({ ...l, article: false }, selfToks))).map(l => l.key);
        r.watch = watch.filter(l => lemmaHit(l, r.toks)).map(l => l.key);
        r.domains = [...domainsOf(r.n, r.toks, matchers)];
        r.colloc = colloc.filter(c => (r.runs || [r.n]).some(run => c.rx.test(run))).map(c => c.id);
    }

    /* unique sentences per level (the measuring unit for every share) */
    const LEVELS = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"];
    const byLevel = {};
    for (const r of rows) {
        const L = r.level || "?";
        const m = (byLevel[L] = byLevel[L] || new Map());
        if (!m.has(r.n)) m.set(r.n, r);
    }
    const stats = { levels: {}, lessons: {}, units: {}, templates: {} };
    for (const L of LEVELS.filter(l => byLevel[l])) {
        const u = [...byLevel[L].values()];
        const n = u.length;
        const share = f => n ? u.filter(f).length / n : 0;
        const perLemma = {};
        for (const l of cliche) perLemma[l.key] = u.filter(r => r.cliche.includes(l.key)).length;
        const perWatch = {};
        for (const l of watch) perWatch[l.key] = u.filter(r => r.watch.includes(l.key)).length;
        const perDomain = {};
        for (const d of policy.domains) perDomain[d.key] = u.filter(r => r.domains.includes(d.key)).length;
        stats.levels[L] = {
            sentences: n,
            cluster: share(r => r.cliche.length), childish: share(r => r.childish.length),
            noDomain: share(r => !r.domains.length && !r.cliche.length),
            perLemma, perWatch, perDomain,
            collocHard: u.filter(r => r.colloc.some(id => colloc.find(c => c.id === id).severity === "hard")).length,
        };
        /* caps: lemma + watch warnings */
        for (const [k, c] of Object.entries(perLemma)) if (n && c / n > caps.lemmaMax)
            warnings.push(`overuse  ${L}: "${k}" is in ${c} of ${n} sentences (${pct(c / n)}; cap ${pct(caps.lemmaMax)})`);
        for (const [k, c] of Object.entries(perWatch)) if (n && c / n > caps.watchLemmaMax)
            warnings.push(`watch  ${L}: "${k}" is in ${c} of ${n} sentences (${pct(c / n)}; watch ${pct(caps.watchLemmaMax)})`);
        /* the ratchet */
        const R = (policy.ratchet.levels || {})[L];
        const tol = policy.ratchet.tolerance || 0;
        const s = stats.levels[L];
        if (R) {
            if (s.cluster > R.cluster + tol)
                errors.push(`cluster  ${L}: the school/home/football cluster is in ${pct(s.cluster)} of ${n} General sentences — above the ratchet ${pct(R.cluster)} (tools/register-policy.json)`);
            if (s.childish > R.childish + tol)
                errors.push(`childish  ${L}: children's-book markers are in ${pct(s.childish)} of ${n} General sentences — above the ratchet ${pct(R.childish)}`);
            if (!R.rewritten && s.cluster > caps.clusterMax)
                warnings.push(`cluster  ${L}: ${pct(s.cluster)} school/home/football (target ${pct(caps.clusterMax)}; not yet rewritten)`);
        } else if (s.cluster > caps.clusterMax) {
            errors.push(`cluster  ${L}: ${pct(s.cluster)} school/home/football — above the cap ${pct(caps.clusterMax)} (no ratchet entry for this level)`);
        }
        /* repeated frames */
        const STOP = new Set(normChars("في من الى على هذا هذه ذلك تلك هو هي انا انت نحن هم مع عن كان ان لا ما او ثم لكن قد كل بعد قبل عند يا لم لن هل التي الذي و ف").split(" "));
        const tri = new Map();
        for (const r of u) {
            const seen = new Set();
            for (let i = 0; i + 2 < r.toks.length; i++) {
                const g = r.toks.slice(i, i + 3);
                if (g.filter(w => !STOP.has(w)).length < 2) continue;
                const k = g.join(" ");
                if (seen.has(k)) continue;
                seen.add(k);
                tri.set(k, (tri.get(k) || 0) + 1);
            }
        }
        const reps = [...tri.entries()].filter(([, c]) => c >= rot.templateMinRepeats).sort((a, b) => b[1] - a[1]);
        stats.templates[L] = reps.slice(0, 25);
        for (const [k, c] of reps.slice(0, 10)) warnings.push(`template  ${L}: "${k}" frames ${c} sentences`);
    }

    /* collocations — per row (not deduped, so every place is named) */
    for (const r of rows) for (const id of r.colloc) {
        const c = colloc.find(x => x.id === id);
        if (allowed(r.id, "colloc")) continue;
        const msg = `colloc ${c.id}  ${r.id}: ${c.name} — "${r.ar.slice(0, 70)}" (natural: ${c.natural})`;
        if (c.severity === "hard") errors.push(msg); else warnings.push(msg);
    }

    /* lessons and units: concentration and rotation */
    const group = (key) => {
        const g = {};
        for (const r of rows) {
            const k = r[key];
            if (!k || r.words < 3) continue;
            const m = (g[k] = g[k] || new Map());
            if (!m.has(r.n)) m.set(r.n, r);
        }
        return g;
    };
    const measure = (m) => {
        const u = [...m.values()], n = u.length;
        const dom = {};
        for (const r of u) for (const d of r.domains) dom[d] = (dom[d] || 0) + 1;
        const cl = u.filter(r => r.cliche.length).length;
        const ch = u.filter(r => r.childish.length).length;
        const top = Object.entries(dom).sort((a, b) => b[1] - a[1])[0] || [null, 0];
        const co = u.reduce((a, r) => a + r.colloc.length, 0);
        return { sentences: n, level: u[0] && u[0].level, cluster: n ? cl / n : 0, childish: n ? ch / n : 0, colloc: co, domains: dom, domainCount: Object.keys(dom).length, top: top[0], topShare: n ? top[1] / n : 0 };
    };
    for (const [id, m] of Object.entries(group("lesson"))) {
        const s = stats.lessons[id] = measure(m);
        s.score = Math.round(100 * (s.cluster * 3 + s.childish * 3 + Math.min(s.colloc, 5) * 0.15 + (s.domainCount < rot.lessonMinDomains ? 0.4 : 0) + (s.topShare > rot.lessonMaxOneDomain ? 0.3 : 0))) / 100;
        if (s.sentences < rot.lessonMinSentences) continue;
        if (s.cluster > 0.3) warnings.push(`concentration  lesson ${id}: ${pct(s.cluster)} of its ${s.sentences} sentences are school/home/football`);
        if (s.domainCount < rot.lessonMinDomains) warnings.push(`rotation  lesson ${id}: ${s.domainCount} adult domain(s) across ${s.sentences} sentences (want ≥ ${rot.lessonMinDomains})`);
        else if (s.topShare > rot.lessonMaxOneDomain) warnings.push(`concentration  lesson ${id}: "${s.top}" is in ${pct(s.topShare)} of its sentences (max ${pct(rot.lessonMaxOneDomain)})`);
    }
    for (const [id, m] of Object.entries(group("unit"))) {
        const s = stats.units[id] = measure(m);
        if (s.sentences >= rot.unitMinSentences && s.domainCount < rot.unitMinDomains)
            warnings.push(`rotation  unit ${id}: ${s.domainCount} adult domain(s) across ${s.sentences} sentences (want ≥ ${rot.unitMinDomains})`);
    }
    /* childish markers: one warning per unique sentence */
    const seenCh = new Set();
    for (const r of rows) if (r.childish.length && !seenCh.has(r.n)) {
        seenCh.add(r.n);
        warnings.push(`childish  ${r.id}: ${r.childish.join(", ")} — "${r.ar.slice(0, 60)}"`);
    }
    return { errors, warnings, stats };
}

function pct(x) { return (Math.round(x * 1000) / 10).toFixed(1) + "%"; }

/* ---- the doc's seed table, generated from the policy ---- */
function seedTable(policy) {
    const lines = [];
    for (const d of policy.domains) {
        lines.push(`#### ${d.en} (${d.ar}) — \`${d.key}\``, "", "| Arabic | Transliteration | English | Band |", "|---|---|---|---|");
        for (const [ar, tl, en, band] of d.seed) lines.push(`| ${ar} | ${tl} | ${en} | ${band} |`);
        const col = policy.collocationSeed.filter(c => c[0] === d.key);
        if (col.length) {
            lines.push("", "Collocations: " + col.map(([, ar, en, band]) => `${ar} *${en}* (${band})`).join(" · "));
        }
        lines.push("");
    }
    const n = policy.domains.reduce((a, d) => a + d.seed.length, 0);
    lines.push(`${n} lemmas and ${policy.collocationSeed.length} collocations in ${policy.domains.length} domains.`);
    return lines.join("\n");
}

const DOC = "general_arabic_register_and_domains.md";
const SEED_START = "<!-- seed-table:start -->", SEED_END = "<!-- seed-table:end -->";
/* the doc's table between its markers, or null when the markers are missing */
function docSeedTable(doc) {
    const a = doc.indexOf(SEED_START), b = doc.indexOf(SEED_END);
    if (a === -1 || b === -1 || b < a) return null;
    return doc.slice(a + SEED_START.length, b).replace(/\r\n/g, "\n").trim();
}
function spliceSeedTable(doc, table) {
    const a = doc.indexOf(SEED_START), b = doc.indexOf(SEED_END);
    if (a === -1 || b === -1 || b < a) return null;
    return doc.slice(0, a + SEED_START.length) + "\n" + table + "\n" + doc.slice(b);
}

/* ---- CLI ---- */
function loadRepo(root) {
    const C = f => path.join(root, "content", f);
    const read = f => JSON.parse(fs.readFileSync(f, "utf8"));
    const data = { texts: read(C("texts.json")), lexemes: read(C("lexemes.json")), curriculum: read(C("curriculum.json")), lessons: [] };
    for (const f of fs.readdirSync(C("lessons")).filter(n => n.endsWith(".json")).sort()) data.lessons.push(read(path.join(C("lessons"), f)));
    let allow = {};
    try { allow = read(C("_lint-allow.json")); } catch (e) { /* none */ }
    const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
    const policy = read(path.join(root, "tools", "register-policy.json"));
    return { data, allow, html, policy };
}

function report(res, policy, rows) {
    const out = [];
    const L = res.stats.levels;
    out.push("| Level | General sentences | School/home/football | Childish | No adult domain | Hard collocations | Top cliche lemmas |", "|---|---|---|---|---|---|---|");
    for (const [lv, s] of Object.entries(L)) {
        const top = Object.entries(s.perLemma).filter(([, c]) => c).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, c]) => `${k} ${c}`).join(", ");
        out.push(`| ${lv} | ${s.sentences} | ${pct(s.cluster)} | ${pct(s.childish)} | ${pct(s.noDomain)} | ${s.collocHard} | ${top} |`);
    }
    out.push("", "Domain coverage (sentences touching each domain):", "", "| Level | " + policy.domains.map(d => d.key).join(" | ") + " |", "|---|" + policy.domains.map(() => "---").join("|") + "|");
    for (const [lv, s] of Object.entries(L)) out.push(`| ${lv} | ` + policy.domains.map(d => s.perDomain[d.key]).join(" | ") + " |");
    out.push("", "Lessons by rewrite priority (score = 3×cluster + 3×childish + 0.15×collocations + rotation penalties):", "", "| Lesson | Level | Sentences | Cluster | Childish | Collocations | Domains | Score |", "|---|---|---|---|---|---|---|---|");
    const ls = Object.entries(res.stats.lessons).filter(([, s]) => s.sentences >= 3).sort((a, b) => b[1].score - a[1].score);
    for (const [id, s] of ls) out.push(`| ${id} | ${s.level} | ${s.sentences} | ${pct(s.cluster)} | ${pct(s.childish)} | ${s.colloc} | ${s.domainCount} | ${s.score} |`);
    out.push("", "Repeated frames (three words in 5+ sentences of one level):", "");
    for (const [lv, t] of Object.entries(res.stats.templates)) if (t.length) out.push(`- ${lv}: ` + t.slice(0, 12).map(([k, c]) => `${k} (${c})`).join(" · "));
    return out.join("\n");
}

function review(rows, opts) {
    const out = [];
    const sel = rows.filter(r => (!opts.level || r.level === opts.level) && (!opts.lesson || r.lesson === opts.lesson));
    const by = {};
    for (const r of sel) (by[r.lesson || r.id] = by[r.lesson || r.id] || new Map()).set(r.n, r);
    for (const [k, m] of Object.entries(by)) {
        out.push(`## ${k}`);
        for (const r of m.values()) {
            const flags = [...r.cliche.map(x => "cliche:" + x), ...r.childish.map(x => "childish:" + x), ...r.colloc.map(x => "colloc:" + x)];
            out.push(`- [${r.level}] ${r.ar}${r.en ? "  —  " + r.en : ""}${flags.length ? "  ⚑ " + flags.join(" ") : ""}${r.domains.length ? "  {" + r.domains.join(",") + "}" : ""}`);
        }
        out.push("");
    }
    return out.join("\n");
}

if (require.main === module) {
    const args = process.argv.slice(2);
    const root = path.resolve(__dirname, "..");
    const { data, allow, html, policy } = loadRepo(root);
    if (args.includes("--seed-table")) { console.log(seedTable(policy)); process.exit(0); }
    if (args.includes("--write-seed-table")) {
        const doc = path.join(root, DOC);
        const before = fs.readFileSync(doc, "utf8");
        const after = spliceSeedTable(before, seedTable(policy));
        if (after === null) { console.error(`${DOC}: seed-table markers not found`); process.exit(1); }
        if (after !== before) fs.writeFileSync(doc, after);
        console.log(after === before ? "seed table already current" : `updated the seed table in ${DOC}`);
        process.exit(0);
    }
    const rows = buildCorpus(data, html);
    const res = registerLint(rows, policy, allow);
    const opt = k => { const i = args.indexOf(k); return i !== -1 ? args[i + 1] : null; };
    if (args.includes("--report")) console.log(report(res, policy, rows));
    else if (args.includes("--review")) console.log(review(rows, { level: opt("--level"), lesson: opt("--lesson") }));
    else if (args.includes("--json")) console.log(JSON.stringify(res.stats, null, 1));
    else {
        for (const [lv, s] of Object.entries(res.stats.levels))
            console.log(`${lv}: ${s.sentences} sentences · cluster ${pct(s.cluster)} · childish ${pct(s.childish)} · hard collocations ${s.collocHard}`);
        if (res.warnings.length) { console.log(`\n${res.warnings.length} warning(s):`); res.warnings.forEach(w => console.log("  ! " + w)); }
    }
    if (res.errors.length) { console.error(`\nregister lint — ${res.errors.length} error(s):`); res.errors.forEach(e => console.error("  - " + e)); process.exit(1); }
}

module.exports = { registerLint, buildCorpus, extractInlineLessons, seedTable, docSeedTable, compilePattern, norm, cores, pct, DOC };
