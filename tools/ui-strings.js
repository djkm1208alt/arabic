/* =============================================================================
   ui-strings.js  —  M29.1b: the interface table and the markup it writes
   =============================================================================
   DEVELOPMENT / BUILD-TIME MODULE. Never shipped or fetched by the app.
   Pure functions, Node built-ins only; build-content.js and lint-fixtures.js
   call them. See m29_implementation_scope.md §5.

   content/ui.json is a flat map of stable keys to English: a string, with
   {name} placeholders, or a plural object of Intl.PluralRules categories
   ({ "one": "{n} card", "other": "{n} cards" }).

   index.html's markup keeps its English, marked with the key it comes from:
     data-i18n="key"        the element's text. If the element also holds
                            child elements (an icon, a number the script
                            fills), the key is its one direct text run.
     data-i18n-html="key"   the element's whole inner HTML, for text with
                            inline formatting (<b>, <strong>, <span>).
     data-i18n-attr="aria-label:key;title:key2"
                            attribute values.
     data-i18n-skip="why"   text the script writes ("script") or that isn't
                            English ("translit"); not checked here.
   ui.json is the source: `--write-app` writes each marked string from it and
   `--check` fails when they differ. Any English in the markup that isn't
   marked fails the check, so a new string can't slip in unkeyed.
   ============================================================================= */
"use strict";

const VOID_TAGS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
const CHECKED_ATTRS = ["aria-label", "title", "placeholder", "alt"];
// <meta content> that a learner sees: the search snippet and the home-screen name
const CHECKED_META = new Set(["description", "apple-mobile-web-app-title"]);
const INLINE_TAGS = new Set(["b", "strong", "em", "i", "span", "br"]);
const PLURAL_CATS = new Set(["zero", "one", "two", "few", "many", "other"]);
const ENGLISH = /[A-Za-z]{2,}/;            // two Latin letters in a row: English to key
const KEY_RE = /^[a-z][a-zA-Z0-9]*(\.[a-zA-Z0-9][a-zA-Z0-9-]*)+$/;

const normalize = s => String(s).replace(/\s+/g, " ").trim();
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };
function decode(s) {
    return String(s).replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g, (m, e) => {
        if (e[0] === "#") return String.fromCodePoint(e[1] === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
        return Object.prototype.hasOwnProperty.call(ENTITIES, e) ? ENTITIES[e] : m;
    });
}
const escText = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = s => escText(s).replace(/"/g, "&quot;");
const lineOf = (html, i) => html.slice(0, i).split("\n").length;

/* ---- content/ui.json ---- */

/* Placeholder syntax: {name} only; any other brace is an error. */
function placeholderErrors(s) {
    const stripped = String(s).replace(/\{[A-Za-z_][A-Za-z0-9_]*\}/g, "");
    return /[{}]/.test(stripped) ? ["a brace that isn't a {name} placeholder"] : [];
}
const placeholders = s => [...String(s).matchAll(/\{([A-Za-z_][A-Za-z0-9_]*)\}/g)].map(m => m[1]).sort();

/* Duplicate keys: JSON.parse keeps the last silently, so scan the text. */
function topLevelKeys(text) {
    const keys = [];
    let depth = 0, i = 0;
    while (i < text.length) {
        const c = text[i];
        if (c === '"') {
            let j = i + 1;
            while (j < text.length && text[j] !== '"') j += text[j] === "\\" ? 2 : 1;
            const raw = text.slice(i, j + 1);
            let k = j + 1;
            while (/\s/.test(text[k])) k++;
            if (depth === 1 && text[k] === ":") keys.push(JSON.parse(raw));
            i = j + 1;
            continue;
        }
        if (c === "{" || c === "[") depth++;
        else if (c === "}" || c === "]") depth--;
        i++;
    }
    return keys;
}

function validateUi(text) {
    const errors = [];
    let ui;
    try { ui = JSON.parse(text); } catch (e) { return { ui: {}, errors: [`ui.json: cannot parse — ${e.message}`] }; }
    if (!ui || typeof ui !== "object" || Array.isArray(ui)) return { ui: {}, errors: ["ui.json: expected one flat object of key → string"] };
    const seen = new Set();
    for (const k of topLevelKeys(text)) {
        if (seen.has(k)) errors.push(`ui.json: the key "${k}" appears twice`);
        seen.add(k);
    }
    for (const [k, v] of Object.entries(ui)) {
        if (!KEY_RE.test(k)) errors.push(`ui.json: "${k}" isn't a key like "area.name" (lowercase start, dot-separated)`);
        const forms = typeof v === "string" ? { "": v } : v;
        if (!forms || typeof forms !== "object" || Array.isArray(forms)) { errors.push(`ui.json: "${k}" must be a string or a plural object`); continue; }
        if (typeof v === "object") {
            if (!("other" in v)) errors.push(`ui.json: "${k}" is a plural object without "other"`);
            for (const cat of Object.keys(v)) if (!PLURAL_CATS.has(cat)) errors.push(`ui.json: "${k}" has "${cat}", not an Intl.PluralRules category`);
        }
        for (const [cat, s] of Object.entries(forms)) {
            const at = cat ? `${k}.${cat}` : k;
            if (typeof s !== "string" || !s.trim()) { errors.push(`ui.json: "${at}" is empty`); continue; }
            for (const e of placeholderErrors(s)) errors.push(`ui.json: "${at}" has ${e}`);
        }
    }
    return { ui, errors };
}

/* ---- the markup ---- */

function parseAttrs(src) {
    const out = [];
    const re = /([^\s=\/>"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
    let m;
    while ((m = re.exec(src))) out.push({ name: m[1].toLowerCase(), value: m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4] !== undefined ? m[4] : "", index: m.index, length: m[0].length });
    return out;
}

/* The checked regions: <head> (for <title> and the two <meta>), and <body>
   up to its first <script>, where the script — and its own strings, which
   are M29.1d's — begins. */
function regions(html) {
    const out = [];
    const h0 = html.indexOf("<head>"), h1 = html.indexOf("</head>");
    if (h0 !== -1 && h1 !== -1) out.push([h0 + 6, h1]);
    const b0 = html.indexOf("<body>");
    if (b0 !== -1) {
        const s = html.indexOf("<script", b0);
        out.push([b0 + 6, s === -1 ? html.length : s]);
    }
    return out;
}

/* Walk the markup: every marked string, with where it sits, plus every
   piece of English that isn't marked. */
function scanMarkup(html) {
    const marks = [], unmarked = [], errors = [];
    for (const [start, end] of regions(html)) {
        const stack = [];
        const covered = () => stack.some(e => e.skip || e.htmlKey);
        let i = start;
        const text = (a, b) => {
            const raw = html.slice(a, b);
            if (!raw.trim()) return;
            const top = stack[stack.length - 1];
            if (top && top.textKey) { top.runs.push([a, b]); return; }
            if (!covered() && ENGLISH.test(decode(raw))) unmarked.push({ line: lineOf(html, a), what: `text "${normalize(decode(raw)).slice(0, 70)}"` });
        };
        while (i < end) {
            const lt = html.indexOf("<", i);
            if (lt === -1 || lt >= end) { text(i, end); break; }
            if (lt > i) text(i, lt);
            if (html.startsWith("<!--", lt)) { i = html.indexOf("-->", lt) + 3; continue; }
            const gt = html.indexOf(">", lt);
            const tagSrc = html.slice(lt + 1, gt);
            if (tagSrc[0] === "/") {
                const name = tagSrc.slice(1).trim().toLowerCase();
                let e;
                while ((e = stack.pop()) && e.name !== name) { /* implied close */ }
                if (e) {
                    if (e.textKey) {
                        const runs = e.runs.filter(([a, b]) => /\p{L}/u.test(html.slice(a, b)));
                        if (!e.children && e.runs.length) {
                            const a = e.runs[0][0], b = e.runs[e.runs.length - 1][1];
                            marks.push({ key: e.textKey, kind: "text", from: a, to: b, value: normalize(decode(html.slice(a, b))), line: e.line });
                        } else if (e.children && runs.length === 1) {
                            marks.push({ key: e.textKey, kind: "text", from: runs[0][0], to: runs[0][1], value: normalize(decode(html.slice(runs[0][0], runs[0][1]))), line: e.line });
                        } else errors.push(`index.html:${e.line}: data-i18n="${e.textKey}" must hold one text run, beside any child elements (found ${runs.length})`);
                    }
                    if (e.htmlKey) {
                        const inner = html.slice(e.contentFrom, lt);
                        for (const m of inner.matchAll(/<\/?([a-zA-Z][a-zA-Z0-9-]*)/g))
                            if (!INLINE_TAGS.has(m[1].toLowerCase())) errors.push(`index.html:${e.line}: data-i18n-html="${e.htmlKey}" holds <${m[1]}>; only ${[...INLINE_TAGS].join(", ")} may sit inside`);
                        marks.push({ key: e.htmlKey, kind: "html", from: e.contentFrom, to: lt, value: normalize(inner), line: e.line });
                    }
                }
                i = gt + 1;
                continue;
            }
            const name = (tagSrc.match(/^[a-zA-Z][a-zA-Z0-9-]*/) || [""])[0].toLowerCase();
            const attrs = parseAttrs(tagSrc.slice(name.length));
            const get = n => (attrs.find(a => a.name === n) || {}).value;
            const line = lineOf(html, lt);
            const parent = stack[stack.length - 1];
            if (parent && parent.textKey) parent.children = true;
            const skip = get("data-i18n-skip") !== undefined;
            // attributes: every checked one with English must be keyed
            const attrMap = {};
            const spec = get("data-i18n-attr");
            if (spec) for (const pair of spec.split(";")) {
                const [an, key] = pair.split(":").map(x => (x || "").trim());
                if (!an || !key) { errors.push(`index.html:${line}: data-i18n-attr="${spec}" — each entry is attribute:key`); continue; }
                attrMap[an] = key;
            }
            const checked = CHECKED_ATTRS.slice();
            if (name === "meta" && CHECKED_META.has(get("name"))) checked.push("content");
            for (const a of attrs) {
                if (attrMap[a.name]) {
                    const vFrom = lt + 1 + name.length + a.index + a.length - a.value.length - 1;
                    marks.push({ key: attrMap[a.name], kind: "attr", attr: a.name, from: vFrom, to: vFrom + a.value.length, value: normalize(decode(a.value)), line });
                } else if (checked.includes(a.name) && ENGLISH.test(decode(a.value)) && !skip && !covered())
                    unmarked.push({ line, what: `${a.name}="${a.value.slice(0, 60)}"` });
            }
            for (const an of Object.keys(attrMap)) if (!attrs.some(a => a.name === an)) errors.push(`index.html:${line}: data-i18n-attr names "${an}", which the element doesn't have`);
            const selfClosing = VOID_TAGS.has(name) || /\/\s*$/.test(tagSrc);
            if (!selfClosing) {
                const entry = { name, line, skip, textKey: get("data-i18n"), htmlKey: get("data-i18n-html"), contentFrom: gt + 1, runs: [], children: false };
                if (entry.textKey && entry.htmlKey) errors.push(`index.html:${line}: an element can't carry both data-i18n and data-i18n-html`);
                stack.push(entry);
                if (name === "style" || name === "script") {   // their text isn't markup
                    const close = html.indexOf("</" + name, gt);
                    i = close;
                    continue;
                }
            } else if (get("data-i18n") || get("data-i18n-html")) errors.push(`index.html:${line}: <${name}> holds no text; use data-i18n-attr`);
            i = gt + 1;
        }
    }
    return { marks, unmarked, errors };
}

/* Compare the markup with ui.json, and with `write`, bring the markup in
   line. A string is rewritten only when it differs, so an unchanged table
   leaves every byte of the markup alone. */
function syncMarkup(html, ui, { write = false } = {}) {
    const { marks, unmarked, errors } = scanMarkup(html);
    const stale = [];
    const edits = [];
    for (const m of marks) {
        const v = ui[m.key];
        if (v === undefined) { errors.push(`index.html:${m.line}: the key "${m.key}" isn't in content/ui.json`); continue; }
        if (typeof v !== "string") { errors.push(`index.html:${m.line}: "${m.key}" is a plural object; markup takes a plain string`); continue; }
        if (m.kind === "html") {
            for (const t of v.matchAll(/<\/?([a-zA-Z][a-zA-Z0-9-]*)/g))
                if (!INLINE_TAGS.has(t[1].toLowerCase())) errors.push(`ui.json: "${m.key}" holds <${t[1]}>; only ${[...INLINE_TAGS].join(", ")} may sit inside`);
        }
        if (normalize(v) === m.value) continue;
        stale.push(`index.html:${m.line}: "${m.key}" reads "${m.value.slice(0, 60)}" but ui.json has "${normalize(v).slice(0, 60)}"`);
        const raw = html.slice(m.from, m.to);
        const lead = raw.match(/^\s*/)[0], trail = raw.match(/\s*$/)[0];
        const body = m.kind === "html" ? v : m.kind === "attr" ? escAttr(v) : escText(v);
        edits.push([m.from, m.to, m.kind === "attr" ? body : lead + body + trail]);
    }
    let out = html;
    if (write) for (const [a, b, s] of edits.sort((x, y) => y[0] - x[0])) out = out.slice(0, a) + s + out.slice(b);
    const used = new Set(marks.map(m => m.key));
    return {
        html: out,
        errors: errors.concat(unmarked.map(u => `index.html:${u.line}: English that isn't keyed to content/ui.json: ${u.what} (add data-i18n, data-i18n-attr or data-i18n-skip)`)),
        stale,
        used,
        count: marks.length,
    };
}

/* Keys no markup or script uses: advisory (--lint). */
function unusedKeys(ui, html) {
    const { marks } = scanMarkup(html);
    const used = new Set(marks.map(m => m.key));
    for (const m of html.matchAll(/\bt\(\s*["'`]([a-zA-Z0-9.-]+)["'`]/g)) used.add(m[1]);
    // A key the script names as a string (tAppend(el, "key", …), a table's
    // key: "…"), or builds from a prefix (t("date.month." + m)), counts as
    // used. The generated tables, which list every key, are left out.
    const script = html.replace(/\/\* ===== AUTO-GENERATED[\s\S]*?\/\* ===== END AUTO-GENERATED[^\n]*/g, "");
    for (const m of script.matchAll(/["'`]([a-z][a-zA-Z0-9]*(?:\.[a-zA-Z0-9][a-zA-Z0-9-]*)+)["'`]/g)) used.add(m[1]);
    const prefixes = [...script.matchAll(/\bt\(\s*["'`]([a-zA-Z0-9.-]+\.)["'`]\s*\+/g)].map(m => m[1]);
    return Object.keys(ui).filter(k => !used.has(k) && !prefixes.some(p => k.startsWith(p)));
}

/* ---- the pseudo-languages (scope §7) ----
   xx wraps every string in ⟦…⟧ and lengthens it by about 40%: each Latin
   vowel gains an accented copy. Placeholders, HTML tags, entities and
   Arabic are left exactly as they are. xx-rtl is the same text, right to
   left. Never listed, never shown to a learner: QA turns them on with
   localStorage["learnArabic_langQA"]. */
const ACCENT = { a: "á", e: "é", i: "í", o: "ó", u: "ú", A: "Á", E: "É", I: "Í", O: "Ó", U: "Ú" };
/* M29.2a — a transliterated word (one with ā, ī, ū, ḥ, ṣ, ḍ, ṭ, ẓ, ʿ or ʾ)
   is the same in every language, so the pseudo-languages keep it too, as
   tools/content-i18n.js checks a translation does. */
const PSEUDO_WORD = /[A-Za-z\u00C0-\u024F\u1E00-\u1EFF\u02BE\u02BF]+(?:['\u2019-][A-Za-z\u00C0-\u024F\u1E00-\u1EFF\u02BE\u02BF]+)*/g;
const PSEUDO_KEEP = /[āīūḥṣḍṭẓĀĪŪḤṢḌṬẒʿʾ]/;
function pseudo(s) {
    const parts = String(s).split(/(<[^>]*>|&[#a-zA-Z0-9]+;|\{[A-Za-z_][A-Za-z0-9_]*\})/);
    const accent = p => p.replace(PSEUDO_WORD, w => PSEUDO_KEEP.test(w) ? w : w.replace(/[aeiouAEIOU]/g, c => c + ACCENT[c]));
    return "⟦" + parts.map((p, i) => (i % 2 ? p : accent(p))).join("") + "⟧";
}
function pseudoTable(ui) {
    const out = {};
    for (const [k, v] of Object.entries(ui))
        out[k] = typeof v === "string" ? pseudo(v) : Object.fromEntries(Object.entries(v).map(([c, s]) => [c, pseudo(s)]));
    return out;
}
const PSEUDO_LANGS = [{ code: "xx", dir: "ltr" }, { code: "xx-rtl", dir: "rtl" }];
function languageFile(pack) {
    return [
        `/* lang/${pack.code}.js — written by tools/build-content.js; do not edit by hand. */`,
        `window.LANG_PACKS = window.LANG_PACKS || {};`,
        `window.LANG_PACKS[${JSON.stringify(pack.code)}] = ${JSON.stringify(pack)};`,
        "",
    ].join("\n");
}

/* ---- content/i18n/languages.json ---- */
function validateLanguages(list) {
    const errors = [];
    if (!Array.isArray(list)) return ["languages.json: expected an array"];
    const codes = new Set();
    let source = 0;
    list.forEach((l, i) => {
        const at = `languages.json[${i}]`;
        if (!l || typeof l.code !== "string" || !/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(l.code)) errors.push(`${at}: "code" must be a language tag such as "fr"`);
        else if (/^xx/.test(l.code)) errors.push(`${at}: "${l.code}" is a QA pseudo-language; they are never listed`);
        if (codes.has(l.code)) errors.push(`${at}: "${l.code}" is listed twice`);
        codes.add(l.code);
        if (!l.name || typeof l.name !== "string") errors.push(`${at}: "name" (in its own language) is required`);
        if (l.dir !== "ltr" && l.dir !== "rtl") errors.push(`${at}: "dir" must be "ltr" or "rtl"`);
        if (!["source", "draft", "live"].includes(l.status)) errors.push(`${at}: "status" must be source, draft or live`);
        if (l.status === "source") { source++; if (l.code !== "en") errors.push(`${at}: English is the source language`); }
        if (!l.verses || typeof l.verses !== "string") errors.push(`${at}: "verses" names the published translation its verse meanings quote`);
    });
    if (source !== 1) errors.push("languages.json: exactly one language, English, has status \"source\"");
    return errors;
}

module.exports = { validateUi, scanMarkup, syncMarkup, unusedKeys, pseudo, pseudoTable, PSEUDO_LANGS, languageFile, validateLanguages, placeholders, normalize, decode };
