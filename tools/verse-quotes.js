#!/usr/bin/env node
/* =============================================================================
   verse-quotes.js  —  M29.2a: the verse strings, and a language's verse cache
   =============================================================================
   DEVELOPMENT / BUILD-TIME TOOL (Node built-ins only; --fetch also calls
   quran.ai over HTTPS). Never shipped or fetched by the app.
   m29.2_french_scope.md §4.4; m29_learners_language_scope.md §4.8, §4.10.

   A verse meaning is never written, translated, paraphrased or reworded by
   AI. In another language it is quoted word for word from the language's
   named translation (content/i18n/languages.json "verses"), fetched through
   quran.ai. This file keeps that provable:

   - THE INVENTORY. Every English content string that carries a verse
     meaning (a Sahih International credit, or a verse text in texts.json)
     or names a verse (a reference such as "Qur'an 1:2" or "(106:2)") is an
     entry in content/i18n/<code>/verses.json "strings":
       { "en": the English, "ctx"?: its context, "kind": "quote" | "names" | "none",
         "verses": ["49:13", ...], "at": where it first appears,
         "quotes": [{ "en": an English span that renders the verse,
                      "tr"?: the translation's span, word for word from the cache,
                      "own"?: true when it is the app's own word gloss (F4) }] }
     "none" marks a string that only looks like one (a time, "9:30"). The
     build reports an entry that is missing or gone; a live language fails.
   - THE CACHE. "verses": { "49:13": { "text", "url", "fetched" } }, the
     named translation's text of every verse the inventory lists, copied by
     --fetch from quran.ai's result, never typed. The build can't call
     quran.ai, so the check reads the cache.
   - THE CHECK (checkVerseEntry), on each entry's translation: the same
     references as the English; a credit naming the translation (not Sahih
     International) where the English has one; each quote's "tr" in the
     string, and, unless it is "own", an unbroken run of its verses' cached
     text. Only whitespace is normalised, punctuation may drop at a run's two
     ends, a run's first letter may change case, and "…" may join runs that
     come in the verse's order. The translation's own words, quirks included,
     are never changed.

   Usage
   -----
     node tools/verse-quotes.js [code]           report: the inventory and the cache (default fr)
     node tools/verse-quotes.js [code] --write   add the strings found, drop the ones gone,
                                                 keep every entry's edits; list the verses to fetch
     node tools/verse-quotes.js [code] --fetch   fetch every verse not in the cache through quran.ai
     node tools/verse-quotes.js [code] --fetch --out <file>
                                                 the same, into another file (a trial run)
   ============================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");

/* ---- references ---- */
const REF_RE = /(^|[^\d:])(\d{1,3}):(\d{1,3})(?:\s*[–-]\s*(\d{1,3}))?(?![\d:])/g;
/* The references as written, "2:255-257", in order. */
function refsOf(s) {
    const out = [];
    for (const m of String(s).matchAll(REF_RE)) out.push(m[2] + ":" + m[3] + (m[4] ? "-" + m[4] : ""));
    return out;
}
/* One reference, expanded to single verses: "112:1-4" -> 112:1 … 112:4. */
function expandRef(r) {
    const m = /^(\d+):(\d+)(?:-(\d+))?$/.exec(r);
    if (!m) return [];
    const s = +m[1], a = +m[2], b = m[3] ? +m[3] : a;
    if (s < 1 || s > 114 || a < 1 || b < a || b - a > 60) return [r];
    const out = [];
    for (let i = a; i <= b; i++) out.push(s + ":" + i);
    return out;
}
const byVerse = (x, y) => { const [a, b] = x.split(":").map(Number), [c, d] = y.split(":").map(Number); return a - c || b - d; };

/* ---- the English: which strings, which spans ---- */
const SAHIH = /Sahih International/;
const CREDIT_PAREN = /\((?:Qur'?[aā]n\s+[\d:–\-,\s]*(?:and\s+[\d:–\-]+)?,\s*)?Sahih International\)/;
const LEAD_RE = /^(.*?)\s*\(Qur'?[aā]n\s+\d[^)]*Sahih International[^)]*\)\s*\.?$/;
const QUOTED = /"([^"]+)"/g;

/* The English spans that render a verse: a whole verse text; the text before
   a closing credit; a quoted span next to a credit or a reference; else, in
   a string with a credit, every quoted span. The batch's session corrects
   the list where this guesses wrong, and --write keeps its edits. */
function englishQuotes(en, isVerseText) {
    if (isVerseText) return [en];
    const lead = LEAD_RE.exec(en);
    // The verse's own opening quote mark ("Say, "I seek refuge…") leaves an odd count.
    if (lead && lead[1] && (lead[1].split('"').length - 1) % 2 === 0 && lead[1].indexOf('"') === -1) return [lead[1]];
    if (lead && lead[1] && (lead[1].split('"').length - 1) % 2 === 1) return [lead[1]];
    const spans = [];
    for (const m of en.matchAll(QUOTED)) {
        const before = en.slice(Math.max(0, m.index - 14), m.index), after = en.slice(m.index + m[0].length, m.index + m[0].length + 60);
        const nearRef = /\d{1,3}:\d{1,3}(?:\s*[–-]\s*\d{1,3})?\)?,?\s*(?:is\s+|means\s+)?$/.test(before);
        const nearCredit = /^\s*,?\s*(?:\([^)]*|(?:Qur'?[aā]n\s+)?\d{1,3}:\d{1,3}[^)"]*)Sahih International[;:,)]/.test(after);
        if (nearRef || nearCredit) spans.push(m[1]);
    }
    if (!spans.length && SAHIH.test(en)) for (const m of en.matchAll(QUOTED)) spans.push(m[1]);
    return spans;
}

/* Every content string that carries or names a verse, with the verses it
   draws on and where it first appears (ci.stringPlaces). */
function detectVerseStrings(content, ci) {
    const source = ci.sourceStrings(content);
    const places = ci.stringPlaces(content);
    const verseTexts = new Map();   // key -> the verses its notes name
    for (const t of content.texts || []) {
        if (typeof t.en !== "string" || !SAHIH.test(t.notes || "")) continue;
        const first = /Qur'?[aā]n\s+(\d{1,3}:\d{1,3}(?:\s*[–-]\s*\d{1,3})?)/.exec(t.notes);
        verseTexts.set(ci.i18nKey(ci.i18nNormalize(t.en), ""), first ? refsOf(first[1]) : []);
    }
    const found = [];
    for (const [key, s] of source.map) {
        const isText = verseTexts.has(key);
        const refs = isText ? verseTexts.get(key) : refsOf(s.en);
        const quote = isText || SAHIH.test(s.en);
        if (!quote && !refs.length) continue;
        const p = (places.get(key) || [])[0];
        found.push(Object.assign({ en: s.en }, s.ctx ? { ctx: s.ctx } : {}, {
            kind: quote ? "quote" : "names",
            verses: [...new Set(refs.flatMap(expandRef))].sort(byVerse),
            at: p ? p.where : "",
            quotes: englishQuotes(s.en, isText).map(q => ({ en: q })),
            _key: key,
        }));
    }
    return found;
}

/* ---- a language's file ---- */
function versesPath(code) { return path.join(ROOT, "content", "i18n", code, "verses.json"); }
function emptyVerses() { return { edition: null, terms: null, verses: {}, strings: [] }; }
function readVerses(contentDir, code) {
    const p = path.join(contentDir, "i18n", code, "verses.json");
    if (!fs.existsSync(p)) return { file: null, errors: [] };
    let file;
    try { file = JSON.parse(fs.readFileSync(p, "utf8")); } catch (e) { return { file: null, errors: [`i18n/${code}/verses.json: cannot parse — ${e.message}`] }; }
    return { file, errors: validateVerses(file, code) };
}
function validateVerses(f, code) {
    const at = `i18n/${code}/verses.json`, errors = [];
    if (!f || typeof f !== "object" || Array.isArray(f)) return [`${at}: must be an object`];
    for (const k of Object.keys(f)) if (["edition", "terms", "verses", "strings"].indexOf(k) === -1) errors.push(`${at}: unknown field "${k}"`);
    const e = f.edition;
    if (!e || typeof e.name !== "string" || typeof e.credit !== "string" || !e.credit || typeof e.quranAi !== "string" || typeof e.quranCom !== "number")
        errors.push(`${at}: "edition" needs name, credit, quranAi (the quran.ai edition) and quranCom (the quran.com translation number)`);
    if (!f.verses || typeof f.verses !== "object" || Array.isArray(f.verses)) errors.push(`${at}: "verses" must map "S:A" to { text, url, fetched }`);
    else for (const [r, v] of Object.entries(f.verses)) {
        if (!/^\d{1,3}:\d{1,3}$/.test(r)) errors.push(`${at}: verses["${r}"]: the key must be one verse, "S:A"`);
        if (v === null) continue;
        if (!v || typeof v.text !== "string" || !v.text || typeof v.url !== "string" || !/^https:\/\/quran\.com\//.test(v.url) || !/^\d{4}-\d{2}-\d{2}$/.test(v.fetched || ""))
            errors.push(`${at}: verses["${r}"] needs the fetched text, its quran.com url and the date it was fetched (or null, not fetched yet)`);
    }
    if (!Array.isArray(f.strings)) errors.push(`${at}: "strings" must be an array`);
    else f.strings.forEach((s, i) => {
        const a = `${at}: strings[${i}]`;
        if (!s || typeof s.en !== "string" || !s.en) { errors.push(`${a}: "en" is the English string`); return; }
        if (["quote", "names", "none"].indexOf(s.kind) === -1) errors.push(`${a}: "kind" is quote, names or none`);
        if (!Array.isArray(s.verses) || s.verses.some(v => !/^\d{1,3}:\d{1,3}$/.test(v))) errors.push(`${a}: "verses" lists single verses, "S:A"`);
        if (!Array.isArray(s.quotes) || s.quotes.some(q => !q || typeof q.en !== "string" || (q.tr !== undefined && typeof q.tr !== "string") || (q.own !== undefined && q.own !== true)))
            errors.push(`${a}: "quotes" is a list of { en, tr?, own? }`);
        for (const k of Object.keys(s)) if (["en", "ctx", "kind", "verses", "at", "quotes"].indexOf(k) === -1) errors.push(`${a}: unknown field "${k}"`);
    });
    return errors;
}

/* ---- the check ---- */
const ws = s => String(s).replace(/[\s\u00A0\u202F]+/g, " ").trim();
const END_PUNCT = /^[\s.,;:!?"'«»“”‘’…\u00A0\u202F]+|[\s.,;:!?"'«»“”‘’…\u00A0\u202F]+$/g;
/* Is `piece` an unbroken run of `hay` (whitespace normalised; its first
   letter's case may differ)? The index after it, or -1. */
function runAt(hay, piece, from) {
    const p = ws(piece).replace(END_PUNCT, "");
    if (!p) return from;
    const h = ws(hay);
    const alt = p.charAt(0) === p.charAt(0).toUpperCase() ? p.charAt(0).toLowerCase() + p.slice(1) : p.charAt(0).toUpperCase() + p.slice(1);
    for (const x of [p, alt]) { const i = h.indexOf(x, from); if (i !== -1) return i + x.length; }
    return -1;
}
/* A quote in the translation: its runs, split at "…", in the verse's order,
   inside one verse's text or the entry's verses read together. */
function isExcerpt(tr, texts) {
    const pieces = ws(tr).split(/\s*(?:…|\.\.\.|\[…\]|\(…\))\s*/).filter(x => x.replace(END_PUNCT, ""));
    if (!pieces.length) return false;
    const hays = texts.length > 1 ? texts.concat([texts.join(" ")]) : texts;
    return hays.some(h => { let at = 0; for (const p of pieces) { at = runAt(h, p, at); if (at === -1) return false; } return true; });
}
/* The problems with one entry's translation. */
function checkVerseEntry(entry, tr, file) {
    const problems = [];
    if (!entry || entry.kind === "none") return problems;
    const a = refsOf(entry.en).map(r => r.replace("–", "-")).sort().join(", "), b = refsOf(tr).map(r => r.replace("–", "-")).sort().join(", ");
    if (a !== b) problems.push(`the verse references "${a}" became "${b}"`);
    const credit = file && file.edition ? file.edition.credit : null;
    if (SAHIH.test(entry.en)) {
        if (/Sahih/.test(tr)) problems.push("the credit still names Sahih International, the English translation");
        if (credit && tr.indexOf(credit) === -1) problems.push(`the credit doesn't name ${credit}, the translation its verse meanings quote`);
    }
    const cache = file && file.verses ? file.verses : {};
    const texts = entry.verses.map(v => cache[v] && cache[v].text).filter(Boolean);
    const uncached = entry.verses.filter(v => !cache[v] || !cache[v].text);
    for (const q of entry.quotes || []) {
        if (typeof q.tr !== "string" || !q.tr.trim()) { problems.push(`the quote "${q.en.slice(0, 50)}" has no "tr" in verses.json: record the span the translation quotes`); continue; }
        if (ws(tr).indexOf(ws(q.tr)) === -1) problems.push(`the quote recorded in verses.json, "${q.tr.slice(0, 50)}", isn't in the translation word for word`);
        if (q.own) continue;
        if (uncached.length) { problems.push(`verse ${uncached.join(", ")} isn't in the cache: run node tools/verse-quotes.js --fetch`); continue; }
        if (!isExcerpt(q.tr, texts)) problems.push(`"${q.tr.slice(0, 60)}" isn't an unbroken run of ${entry.verses.join(", ")} as the cache has it (${file && file.edition ? file.edition.name : "the named translation"})`);
    }
    return problems;
}
/* The spans to leave out of the other checks: the English's quotes, and
   the translation's recorded ones (the translation's own words). */
function maskQuotes(s, spans) {
    let out = String(s);
    for (const q of spans) if (q) out = out.split(q).join(" \u0000 ");
    return out;
}

/* ---- the inventory, brought up to date ---- */
const entryKey = (ci, e) => ci.i18nKey(ci.i18nNormalize(e.en), e.ctx || "");
function reconcile(file, found, ci) {
    const had = new Map((file.strings || []).map(e => [entryKey(ci, e), e]));
    const foundKeys = new Set(found.map(f => f._key));
    const added = [], gone = [];
    const strings = found.map(f => {
        const e = had.get(f._key);
        if (e) return e;
        const { _key, ...fresh } = f;
        added.push(fresh);
        return fresh;
    });
    for (const [k, e] of had) if (!foundKeys.has(k)) gone.push(e);
    return { strings, added, gone };
}
/* The inventory's state against the app's English: what --write would add
   and drop, and the verses it lists that the cache lacks. */
function inventoryReport(file, content, ci) {
    const found = detectVerseStrings(content, ci);
    const { added, gone, strings } = reconcile(file || emptyVerses(), found, ci);
    const listed = new Set();
    for (const e of strings) if (e.kind !== "none") e.verses.forEach(v => listed.add(v));
    const cache = (file && file.verses) || {};
    const uncached = [...listed].filter(v => !cache[v] || !cache[v].text).sort(byVerse);
    const counts = { quote: 0, names: 0, none: 0 };
    strings.forEach(e => counts[e.kind]++);
    return { found, added, gone, strings, listed: [...listed].sort(byVerse), uncached, counts };
}

/* ---- quran.ai (the --fetch step) ---- */
async function quranAi(calls) {
    const URL = "https://mcp.quran.ai/";
    const head = { "Content-Type": "application/json", Accept: "application/json, text/event-stream" };
    let sid = null, id = 0;
    const rpc = async (method, params, note) => {
        const h = Object.assign({}, head, sid ? { "mcp-session-id": sid, "mcp-protocol-version": "2025-03-26" } : {});
        const body = note ? { jsonrpc: "2.0", method, params } : { jsonrpc: "2.0", id: ++id, method, params };
        const r = await fetch(URL, { method: "POST", headers: h, body: JSON.stringify(body) });
        if (!sid) sid = r.headers.get("mcp-session-id");
        if (note) return null;
        const text = await r.text();
        const json = /^\s*\{/.test(text) ? JSON.parse(text) : JSON.parse(text.split("\n").filter(l => l.startsWith("data:")).pop().slice(5));
        if (json.error) throw new Error(`quran.ai ${method}: ${json.error.message}`);
        return json.result;
    };
    await rpc("initialize", { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "verse-quotes", version: "1" } });
    await rpc("notifications/initialized", {}, true);
    const tool = async (name, args) => {
        const r = await rpc("tools/call", { name, arguments: args });
        if (r.isError) throw new Error(`quran.ai ${name}: ${(r.content || []).map(c => c.text).join(" ")}`);
        if (r.structuredContent) return r.structuredContent;
        const text = ((r.content || []).find(c => c.type === "text") || {}).text || "";
        try { return JSON.parse(text); } catch (e) { return text; }
    };
    return calls(tool);
}
function findNonce(x) {
    const s = JSON.stringify(x), m = /"(?:grounding_nonce|nonce)"\s*:\s*"([^"]+)"/.exec(s) || /(gnd-[0-9a-f]{16,})/.exec(s);
    return m ? m[1] : null;
}
/* Every verse in a fetch_translation result, for one edition, as
   "S:A" -> { text, url }: results[edition] = [{ ayah, text, citation_url }]. */
function versesIn(result, edition) {
    const out = {};
    const list = result && result.results ? result.results[edition] : null;
    for (const v of Array.isArray(list) ? list : []) {
        if (v && /^\d{1,3}:\d{1,3}$/.test(String(v.ayah)) && typeof v.text === "string" && v.text)
            out[String(v.ayah)] = { text: v.text, url: typeof v.citation_url === "string" ? v.citation_url : null };
    }
    return out;
}

async function main() {
    const args = process.argv.slice(2);
    const outArg = args.indexOf("--out") !== -1 ? args[args.indexOf("--out") + 1] : null;
    const code = args.find(a => a[0] !== "-" && a !== outArg) || "fr";
    const ci = require("./content-i18n.js");
    const content = ci.appContent(ROOT);
    const p = versesPath(code);
    const { file, errors } = readVerses(path.join(ROOT, "content"), code);
    if (errors.length) { errors.forEach(e => console.error(e)); process.exit(1); }
    if (!file) { console.error(`${path.relative(ROOT, p)} doesn't exist: a draft or live language has one (m29.2_french_scope.md §4.4)`); process.exit(1); }
    const rep = inventoryReport(file, content, ci);

    if (args.includes("--write")) {
        file.strings = rep.strings;
        for (const v of rep.listed) if (!(v in file.verses)) file.verses[v] = null;
        const sorted = {};
        Object.keys(file.verses).sort(byVerse).forEach(k => { sorted[k] = file.verses[k]; });
        file.verses = sorted;
        fs.writeFileSync(p, JSON.stringify(file, null, 2) + "\n");
        console.log(`${path.relative(ROOT, p)}: ${rep.strings.length} strings (${rep.counts.quote} quote, ${rep.counts.names} name a verse, ${rep.counts.none} marked none); ${rep.added.length} added, ${rep.gone.length} dropped; ${rep.listed.length} verses, ${rep.uncached.length} not fetched.`);
        return;
    }
    if (args.includes("--fetch")) {
        const oi = args.indexOf("--out"), out = oi !== -1 ? path.resolve(args[oi + 1]) : p;
        const want = rep.uncached;
        if (!want.length) { console.log("every listed verse is in the cache."); return; }
        const e = file.edition;
        const today = new Date().toISOString().slice(0, 10);
        const got = await quranAi(async tool => {
            const nonce = findNonce(await tool("fetch_grounding_rules", {}));
            const all = {};
            for (let i = 0; i < want.length; i += 20) {
                let r = await tool("fetch_translation", { ayahs: want.slice(i, i + 20).join(", "), editions: e.quranAi, grounding_nonce: nonce });
                Object.assign(all, versesIn(r, e.quranAi));
                while (r && r.pagination && r.pagination.continuation) {
                    r = await tool("fetch_translation", { continuation: r.pagination.continuation, grounding_nonce: nonce });
                    Object.assign(all, versesIn(r, e.quranAi));
                }
            }
            return all;
        });
        const target = out === p ? file : JSON.parse(JSON.stringify(file));
        let n = 0;
        for (const v of want) if (got[v]) { target.verses[v] = { text: got[v].text, url: got[v].url || `https://quran.com/${v}?translations=${e.quranCom}`, fetched: today }; n++; }
        fs.writeFileSync(out, JSON.stringify(target, null, 2) + "\n");
        const missing = want.filter(v => !got[v]);
        console.log(`fetched ${n} of ${want.length} verses (${e.quranAi}) into ${path.relative(ROOT, out)}` + (missing.length ? `; not returned: ${missing.join(", ")}` : "."));
        if (missing.length) process.exitCode = 1;
        return;
    }
    console.log(`${code}: ${rep.strings.length} verse strings (${rep.counts.quote} quote, ${rep.counts.names} name a verse, ${rep.counts.none} marked none), ${rep.listed.length} verses; ${Object.values(file.verses).filter(v => v && v.text).length} in the cache.`);
    if (rep.added.length) console.log(`  ${rep.added.length} verse string(s) not in the inventory yet: run with --write`);
    if (rep.gone.length) console.log(`  ${rep.gone.length} inventory entr(ies) match no English in the app: run with --write`);
    if (rep.uncached.length) console.log(`  ${rep.uncached.length} verse(s) not fetched: ${rep.uncached.slice(0, 12).join(", ")}${rep.uncached.length > 12 ? ", …" : ""}`);
}

module.exports = { refsOf, expandRef, englishQuotes, detectVerseStrings, readVerses, validateVerses, checkVerseEntry, isExcerpt, maskQuotes, inventoryReport, entryKey, emptyVerses };
if (require.main === module) main().catch(e => { console.error(e.message || e); process.exit(1); });
