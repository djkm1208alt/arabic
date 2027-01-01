#!/usr/bin/env node
/*
 * tools/i18n-layout.js — M29.1e: longer and right-to-left text at 375 px
 * (m29_implementation_scope.md §8).
 *
 * It renders the app with the same session as tools/rendered-text-diff.js
 * (onboarding, every view, Settings, the letter detail, the vocabulary
 * modes, Search, placement, the account dialogs, and every step of every
 * available lesson on each track), at 375 px wide, in each language asked
 * for. At every screen it lists what doesn't fit: the page wider than the
 * window, text that runs out of the block it belongs to, and controls that
 * overlap or leave the window. xx is English made about 40% longer; xx-rtl
 * is the same, right to left. Both must come out clean, and xx-rtl must be
 * xx's mirror image: every box whose parent follows the page's direction
 * sits where xx's sits, mirrored across the window (Arabic, transliteration
 * and the text inside a line keep their own direction, so they aren't
 * compared).
 *
 *   node tools/i18n-layout.js                 xx and xx-rtl
 *   node tools/i18n-layout.js en xx           the languages named
 *   node tools/i18n-layout.js --width 320     another width
 *
 * Exits 0 when every screen fits, 1 otherwise. QA runs it (npm run qa).
 * Node built-ins and Playwright only, like the other QA tools.
 */
"use strict";
const path = require("path");
const { execFileSync } = require("child_process");
const ROOT = path.join(__dirname, "..");

/* One screen's dump (a lesson's steps are split at "[next step]"): its
   problems, and its boxes as [key, left, right, name]. */
function parseScreen(text) {
    return text.split("\n[next step]\n").map(step => {
        const problems = [], boxes = new Map();
        let width = 0;
        for (const l of step.split("\n")) {
            if (!l || /^\[title\]|^\(opens the \w+ view\)$/.test(l)) continue;   // the walk's own lines
            const m = /^\[boxes\] (\d+) (.*)$/.exec(l);
            if (m) { width = Number(m[1]); for (const bx of JSON.parse(m[2])) boxes.set(bx[0], bx); }
            else problems.push(l);
        }
        return { problems, boxes, width };
    });
}

/* xx-rtl has xx's strings, right to left, so each box that follows the
   page's direction must sit where xx's box sits, mirrored across the window. */
function mirrorProblems(ltr, rtl, count) {
    const out = [];
    ltr.forEach((a, i) => {
        const b = rtl[i];
        if (!b) return;
        for (const [k, l, r, name] of a.boxes.values()) {
            const y = b.boxes.get(k);
            const W = a.width;
            // a box out of the window (far along a horizontal scroller) is
            // placed after many others, and their sub-pixel widths add up
            if (!y || r <= 0 || l >= W) continue;
            count.boxes++;
            if (Math.abs(y[1] - (W - r)) > 2 || Math.abs(y[2] - (W - l)) > 2)
                out.push(`${i ? `step ${i}: ` : ""}${name} isn't mirrored: ${Math.round(l)}..${Math.round(r)} in xx, ${Math.round(y[1])}..${Math.round(y[2])} in xx-rtl, not ${Math.round(W - r)}..${Math.round(W - l)}`);
        }
    });
    return out;
}

async function layoutProblems(browser, langs, width) {
    const { runSession } = require("./rendered-text-diff.js");
    const file = path.join(ROOT, "index.html");
    const found = [], screens = {}, count = { boxes: 0, screens: 0 };
    for (const lang of langs) {
        const errors = [];
        const run = await runSession(browser, file, { langQA: lang === "en" ? null : lang, errors, dump: "layout", width });
        screens[lang] = new Map();
        for (const [label, text] of run.entries) {
            const steps = parseScreen(text);
            screens[lang].set(label, steps);
            steps.forEach((st, i) => st.problems.forEach(p => found.push({ lang, label, problem: (steps.length > 1 ? `step ${i}: ` : "") + p })));
        }
        for (const e of errors) found.push({ lang, label: "console", problem: e });
    }
    if (screens.xx && screens["xx-rtl"])
        for (const [label, steps] of screens.xx)
            for (const p of mirrorProblems(steps, screens["xx-rtl"].get(label) || [], count)) found.push({ lang: "xx-rtl", label, problem: p });
    for (const m of Object.values(screens)) for (const steps of m.values()) count.screens += steps.length;
    found.count = count;
    return found;
}

async function main() {
    const args = process.argv.slice(2);
    let width = 375;
    const wi = args.indexOf("--width");
    if (wi !== -1) { width = Number(args[wi + 1]); args.splice(wi, 2); }
    const langs = args.length ? args : ["xx", "xx-rtl"];
    if (langs.some(l => l !== "en")) execFileSync(process.execPath, [path.join(__dirname, "build-content.js"), "--pseudo"], { cwd: ROOT, stdio: "ignore" });
    const { chromium } = require("playwright");
    const browser = await chromium.launch();
    const found = await layoutProblems(browser, langs, width);
    await browser.close();
    if (!found.length) {
        console.log(`i18n-layout: every screen fits at ${width}px in ${langs.join(" and ")} (${found.count.screens} screens)` + (found.count.boxes ? `, and xx-rtl mirrors xx (${found.count.boxes} boxes).` : "."));
        return;
    }
    let last = "";
    for (const f of found) {
        const head = `${f.lang} — ${f.label}`;
        if (head !== last) { console.log(head); last = head; }
        console.log("   " + f.problem);
    }
    console.log(`\ni18n-layout: ${found.length} problem(s) at ${width}px.`);
    process.exitCode = 1;
}

module.exports = { layoutProblems };
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
