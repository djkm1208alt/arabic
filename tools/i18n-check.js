#!/usr/bin/env node
/* =============================================================================
   i18n-check.js  —  M29.1c: the automatic checks on a language's batch
   =============================================================================
   DEVELOPMENT / QA-TIME TOOL. Never shipped or fetched by the app.
   The checks that need no browser (m29_learners_language_scope.md §4.8 step
   2; m29_implementation_scope.md §6.5), on each language's files in
   content/i18n/<code>/ against the app's English:
     - matching: every content string the field list reaches has a current
       translation (tm.json), and no entry is stale; every interface string
       (content/ui.json) is in the language's ui.json;
     - placeholders: every {name} survives, and nothing is added;
     - arrows: "→" and "←" as the English has them (M29.1e: a right-to-left
       interface turns them round itself);
     - Arabic: every Arabic run inside a string is exactly the source's;
     - glossary: each fixed term (glossary.json) is rendered as it says;
     - transliteration (M29.2a): a transliterated word is kept as it is,
       unless the glossary renders it;
     - typography (M29.2a): the language's own, French's « », no-break
       spaces and ’ (m29.2_french_scope.md §4.3, F8);
     - verses (M29.2a): a translated verse string is in the language's
       verses.json, with the English's references, a credit naming the
       language's translation, and each excerpt an unbroken run of that
       translation's text as the cache has it (tools/verse-quotes.js).
   Overflow at 375 px and direction run in a browser: tools/i18n-layout.js
   (M29.1e), and the a11y audit with --lang <code>. The batch's AI-check
   pass fetches each verse again through quran.ai and confirms the cache
   (scope §4.10; m29.2_french_scope.md §4.4).

   The English is read from index.html's generated block, which
   `npm run content:check` keeps in step with content/*.json.

   Usage
   -----
     node tools/i18n-check.js [code ...]   every draft and live language, or those named
     node tools/i18n-check.js --pseudo     the self-test: the pseudo-languages
                                           as translations must pass every check
   Exits 1 on a broken entry in any language checked, or on a missing or
   stale one in a live language. A draft's missing entries are its progress.
   ============================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");
const { pseudo, pseudoTable, validateUi } = require("./ui-strings.js");
const { sourceStrings, readLanguage, checkLanguage, sourceAsTm, validateTm, appContent } = require("./content-i18n.js");

const ROOT = path.resolve(__dirname, "..");
const CONTENT_DIR = path.join(ROOT, "content");

function main() {
    const args = process.argv.slice(2);
    const content = appContent(ROOT);
    const source = sourceStrings(content);
    const ui = validateUi(fs.readFileSync(path.join(CONTENT_DIR, "ui.json"), "utf8")).ui;
    const registry = JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, "i18n", "languages.json"), "utf8"));

    let runs;
    if (args.indexOf("--pseudo") !== -1) {
        runs = ["xx", "xx-rtl"].map(code => {
            const tm = sourceAsTm(source, pseudo, "pseudo");
            return { lang: { code, status: "draft" }, pseudo: true, files: { tm, glossary: [], ui: pseudoTable(ui), errors: validateTm(tm, code) } };
        });
    } else {
        const named = args.filter(a => a[0] !== "-");
        const langs = registry.filter(l => l.status === "draft" || l.status === "live")
            .filter(l => !named.length || named.indexOf(l.code) !== -1);
        for (const code of named) if (!langs.some(l => l.code === code)) { console.error(`${code} isn't a draft or live language in content/i18n/languages.json`); process.exit(1); }
        runs = langs.map(lang => ({ lang, files: readLanguage(CONTENT_DIR, lang.code) }));
    }

    if (!runs.length) {
        console.log(`no draft or live language to check; English is the source (${source.map.size} content strings, ${Object.keys(ui).length} interface strings).`);
        return;
    }
    let failed = 0;
    for (const { lang, files, pseudo: isPseudo } of runs) {
        // The pseudo-languages have no verse inventory: their verse strings are wrapped English.
        const { errors, report } = checkLanguage(lang, files, source, ui, isPseudo ? null : content);
        const c = report.content, v = report.verses;
        console.log(`${errors.length ? "FAIL" : "PASS"}  ${lang.code} (${lang.status}): ${c.translated} of ${c.strings} content strings, ${c.stale.length} stale; ${report.ui.strings - report.ui.missing.length} of ${report.ui.strings} interface strings`
            + (v ? `; verses.json: ${v.strings - v.added.length} of ${v.strings} verse strings listed, ${v.verses - v.uncached.length} of ${v.verses} verses cached` : ""));
        errors.slice(0, 30).forEach(e => console.log("        " + e));
        if (errors.length > 30) console.log(`        … and ${errors.length - 30} more`);
        if (errors.length) failed++;
    }
    process.exit(failed ? 1 : 0);
}

main();
