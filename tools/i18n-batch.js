#!/usr/bin/env node
/* =============================================================================
   i18n-batch.js  —  M29.2a: a translation batch's strings, worksheet and report
   =============================================================================
   DEVELOPMENT TOOL (Node built-ins only). Never shipped or fetched by the app.
   m29.2_french_scope.md §3, §4.6, §5.

   A string is translated once, in the first batch that shows it (scope §4.3):
   each content string goes to the earliest batch, in the order below, that
   one of its places (tools/content-i18n.js stringPlaces) falls in, and each
   interface key to the batch its prefix names. M29.2j, the release, is the
   catch-up: every string still missing or stale.

   For one batch it writes, into --out (default: a new folder in the system's
   temp folder):
     todo.json             the batch's strings with no translation yet: the
                           English, where it appears, and for a verse string
                           its inventory entry (tools/verse-quotes.js);
     worksheet.json        the batch's translated strings, the translation
                           only (its Arabic is inside it), under opaque ids:
                           what the back-translation subagent reads. It
                           never holds the English (F6);
     worksheet-key.json    the ids' strings, for the comparison pass only;
     report.md             the batch report's skeleton for the PR: counts,
                           the checks, the verses, the flags (§5.4).

   Usage
   -----
     node tools/i18n-batch.js --summary [code]          every batch's size
     node tools/i18n-batch.js <batch> [code] [--out <dir>]
   <batch> is 2b … 2j; code defaults to fr.
   ============================================================================= */
"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const ci = require("./content-i18n.js");
const VQ = require("./verse-quotes.js");
const { validateUi } = require("./ui-strings.js");

const ROOT = path.resolve(__dirname, "..");

/* The tables with no level of their own in the plan (§2: 171 strings), and
   the ones a level's own batch takes before its units'. */
const SHARED = new Set(["skills", "levels", "descriptors", "marks", "syllables", "minimalPairs", "searchTerms"]);
const TABLES = new Set(["lexemes", "grammar", "texts"]);
/* The interface keys that are lessons and tables M29.1d moved out of the
   script: the catalog lessons, articulation, practice, topics and letters
   (§2), which are A0–A1 lessons. */
const LESSON_UI = /^(cat|artic|practice|topic|letter)\./;
const unitIn = (p, units) => p.unit && units.indexOf(p.unit) !== -1;
const range = (lv, a, b) => Array.from({ length: b - a + 1 }, (_, i) => `${lv}-u${a + i}`);

const BATCHES = [
    { id: "2b", title: "the glossary, the interface, the shared tables, the planned units' titles, French search terms",
      content: p => SHARED.has(p.table) || /^C[12]$/.test(p.level || ""), ui: k => !LESSON_UI.test(k) },
    { id: "2c", title: "A0–A1, with the catalog lessons and articulation", content: p => /^A[01]$/.test(p.level || ""), ui: k => LESSON_UI.test(k) },
    { id: "2d", title: "A2", content: p => p.level === "A2" },
    { id: "2e", title: "B1's words, grammar and texts", content: p => p.level === "B1" && TABLES.has(p.table) },
    { id: "2f", title: "b1-u1 to b1-u3", content: p => p.level === "B1" && unitIn(p, range("b1", 1, 3)) },
    { id: "2g", title: "b1-u4 to b1-u7", content: p => p.level === "B1" && unitIn(p, range("b1", 4, 7)) },
    { id: "2h", title: "B2's words, grammar and texts, and b2-u1 to b2-u3", content: p => p.level === "B2" && (TABLES.has(p.table) || unitIn(p, range("b2", 1, 3))) },
    { id: "2i", title: "b2-u4 to b2-u6", content: p => p.level === "B2" && unitIn(p, range("b2", 4, 6)) },
    { id: "2j", title: "the release: the catch-up", content: () => true, ui: () => true },
];

/* Every string's batch. */
function assign(content, uiSource) {
    const source = ci.sourceStrings(content), places = ci.stringPlaces(content);
    const content2 = new Map(), ui2 = new Map();
    for (const [key, s] of source.map) {
        const ps = places.get(key) || [];
        let best = BATCHES.length - 1;
        for (const p of ps) { const i = BATCHES.findIndex(b => b.content(p)); if (i !== -1 && i < best) best = i; }
        content2.set(key, { key, en: s.en, ctx: s.ctx, batch: BATCHES[best].id, places: ps.map(p => p.where) });
    }
    for (const k of Object.keys(uiSource)) ui2.set(k, BATCHES.find(b => b.ui && b.ui(k)).id);
    return { source, content: content2, ui: ui2 };
}

function main() {
    const args = process.argv.slice(2);
    const oi = args.indexOf("--out"), out = oi !== -1 ? path.resolve(args[oi + 1]) : null;
    const rest = args.filter((a, i) => a[0] !== "-" && (oi === -1 || i !== oi + 1));
    const summary = args.includes("--summary");
    const batchId = summary ? null : rest[0];
    const code = (summary ? rest[0] : rest[1]) || "fr";
    if (!summary && !BATCHES.some(b => b.id === batchId)) { console.error(`i18n-batch: name a batch (${BATCHES.map(b => b.id).join(", ")}) or --summary`); process.exit(2); }

    const content = ci.appContent(ROOT);
    const uiSource = validateUi(fs.readFileSync(path.join(ROOT, "content", "ui.json"), "utf8")).ui;
    const files = ci.readLanguage(path.join(ROOT, "content"), code);
    if (files.errors.length) { files.errors.forEach(e => console.error(e)); process.exit(1); }
    const { content: byKey, ui: uiBatch } = assign(content, uiSource);
    const tmByKey = new Map(files.tm.map(e => [ci.i18nKey(ci.i18nNormalize(e.en), e.ctx || ""), e]));
    const uiText = v => typeof v === "string" ? v : Object.values(v).join(" ");

    if (summary) {
        console.log(`batch  content strings      chars   interface keys   chars   translated (${code})`);
        for (const b of BATCHES) {
            const cs = [...byKey.values()].filter(s => s.batch === b.id), us = [...uiBatch].filter(([, id]) => id === b.id).map(([k]) => k);
            const done = cs.filter(s => tmByKey.has(s.key)).length + us.filter(k => files.ui[k] !== undefined).length;
            console.log(`${b.id.padEnd(6)} ${String(cs.length).padStart(15)} ${String(cs.reduce((a, s) => a + s.en.length, 0)).padStart(10)} ${String(us.length).padStart(16)} ${String(us.reduce((a, k) => a + uiText(uiSource[k]).length, 0)).padStart(7)}   ${done} of ${cs.length + us.length}   ${b.title}`);
        }
        return;
    }

    const batch = BATCHES.find(b => b.id === batchId);
    const isCatchUp = batch.id === "2j";
    const stale = [...tmByKey].filter(([k]) => !byKey.has(k)).map(([, e]) => e);
    const strings = [...byKey.values()].filter(s => isCatchUp ? !tmByKey.has(s.key) : s.batch === batch.id);
    const keys = [...uiBatch].filter(([k, id]) => isCatchUp ? files.ui[k] === undefined : id === batch.id).map(([k]) => k);
    const inventory = new Map(((files.verses && files.verses.strings) || []).map(e => [VQ.entryKey(ci, e), e]));

    const dir = out || fs.mkdtempSync(path.join(os.tmpdir(), `i18n-batch-${batch.id}-`));
    fs.mkdirSync(dir, { recursive: true });
    const todo = {
        batch: batch.id, language: code,
        content: strings.filter(s => !tmByKey.has(s.key)).map(s => Object.assign({ key: s.key, en: s.en }, s.ctx ? { ctx: s.ctx } : {}, { places: s.places },
            inventory.has(s.key) ? { verse: { kind: inventory.get(s.key).kind, verses: inventory.get(s.key).verses, quotes: inventory.get(s.key).quotes.map(q => q.en) } } : {})),
        ui: keys.filter(k => files.ui[k] === undefined).map(k => ({ key: k, en: uiSource[k] })),
        stale: isCatchUp ? stale.map(e => e.en) : undefined,
    };
    const sheet = [], sheetKey = [];
    strings.filter(s => tmByKey.has(s.key)).forEach(s => { const id = "c" + (sheet.length + 1); sheet.push({ id, tr: tmByKey.get(s.key).tr }); sheetKey.push({ id, key: s.key, en: s.en }); });
    keys.filter(k => files.ui[k] !== undefined).forEach(k => { const id = "u" + (sheet.length + 1); sheet.push({ id, tr: files.ui[k] }); sheetKey.push({ id, key: k, en: uiSource[k] }); });

    const verseRows = strings.filter(s => inventory.has(s.key) && inventory.get(s.key).kind !== "none").map(s => inventory.get(s.key));
    const flags = [];
    for (const s of strings) {
        const e = tmByKey.get(s.key);
        if (e) for (const f of e.flags) flags.push({ string: s.en, flag: f.flag, resolution: f.resolution });
        const v = inventory.get(s.key);
        if (v) for (const q of v.quotes) if (q.own) flags.push({ string: s.en, flag: `F4: "${q.tr}" is the app's own word gloss, not ${files.verses.edition ? files.verses.edition.name : "the named translation"}'s words`, resolution: "for the user to check" });
    }
    const cell = s => String(s).replace(/\|/g, "\\|").replace(/\n/g, " ");
    const chars = strings.reduce((a, s) => a + s.en.length, 0) + keys.reduce((a, k) => a + uiText(uiSource[k]).length, 0);
    const report = [
        `## M29.${batch.id} batch report (${code})`, "",
        `**${batch.title}.**`, "",
        "### Counts",
        `- This batch's strings: ${strings.length} content strings and ${keys.length} interface strings, ${chars} characters of English.`,
        `- Translated so far in this batch: ${sheet.length} of ${strings.length + keys.length}.`,
        `- ${code}'s totals: ${tmByKey.size - stale.length} of ${byKey.size} content strings, ${Object.keys(files.ui).length} of ${Object.keys(uiSource).length} interface strings; ${stale.length} stale entries.`, "",
        "### Automatic checks", "",
        "| Check | Result |", "|---|---|",
        `| \`node tools/i18n-check.js ${code}\` | |`, "| `npm run content:check` | |",
        `| \`node tools/i18n-layout.js ${code}\` | |`, `| \`node tools/a11y-audit.js --lang ${code}\` | |`,
        "| the French walk over the batch's lessons (§5.5) | |", "",
        "### Verses", "",
        verseRows.length ? "| Verses | Kind | Quotes (English → the translation) | AI-check pass |\n|---|---|---|---|\n"
            + verseRows.map(v => `| ${v.verses.join(", ")} | ${v.kind} | ${v.quotes.map(q => `${cell(q.en)} → ${q.tr ? cell(q.tr) : "—"}${q.own ? " (own gloss, F4)" : ""}`).join("<br>") || "—"} | |`).join("\n")
            : "This batch has no verse strings.", "",
        "### Flags", "",
        flags.length ? "| String | Flag | Resolution |\n|---|---|---|\n" + flags.map(f => `| ${cell(f.string.slice(0, 90))} | ${cell(f.flag)} | ${cell(f.resolution)} |`).join("\n") : "No flags yet.", "",
        "### What this can't catch",
        "Back-translation can miss a mistake that the translation and the back-translation both make the same way (scope §9).", "",
    ].join("\n");

    fs.writeFileSync(path.join(dir, "todo.json"), JSON.stringify(todo, null, 2) + "\n");
    fs.writeFileSync(path.join(dir, "worksheet.json"), JSON.stringify(sheet, null, 2) + "\n");
    fs.writeFileSync(path.join(dir, "worksheet-key.json"), JSON.stringify(sheetKey, null, 2) + "\n");
    fs.writeFileSync(path.join(dir, "report.md"), report);
    console.log(`M29.${batch.id} (${code}): ${strings.length} content strings and ${keys.length} interface strings; ${todo.content.length + todo.ui.length} to translate, ${sheet.length} on the worksheet, ${verseRows.length} verse strings, ${flags.length} flags.`);
    console.log(`wrote ${["todo.json", "worksheet.json", "worksheet-key.json", "report.md"].map(f => path.join(dir, f)).join(", ")}`);
}

module.exports = { BATCHES, assign };
if (require.main === module) main();
