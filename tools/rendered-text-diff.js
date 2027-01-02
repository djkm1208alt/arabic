#!/usr/bin/env node
/* =============================================================================
   rendered-text-diff.js  —  M29.1: an English learner reads exactly the same
   =============================================================================
   DEVELOPMENT / QA-TIME TOOL. Never shipped or fetched by the app.
   Every M29.1 PR moves the app's English into tables (content/ui.json, the
   translation memory) without changing a word of what an English learner
   reads (m29_learners_language_scope.md §5; m29_implementation_scope.md
   §5.6). This runs one scripted session against index.html as it is at a git
   ref and as it is in the working tree, then compares the text on screen:
     - the first-run onboarding, on a fresh profile;
     - every nav view, Settings, the letter detail, the flashcard (answer
       shown), the quiz, the word bank, Search with results, and the first
       screen of the placement check;
     - every step of every available lesson (curriculum and Practice), as a
       General, a Quranic and a "both" learner. Each step is rendered in
       place by renderLessonStep(), not clicked through, so the whole course
       takes minutes.
   Each dump is the innerText (every <details> opened) and every aria-label,
   title, placeholder and alt. The session is deterministic: a fixed clock,
   a seeded Math.random and a constant performance.now(), as in
   tools/signed-out-diff.js. The ref's version runs twice first, as a
   control: if those two runs differ, the comparison means nothing.

   Usage
   -----
     node tools/rendered-text-diff.js [git-ref]     (default: origin/main)
   Exits 0 when the rendered text is byte-identical, 1 otherwise.

   M29.1c: QA reuses the session (require this file: runSession) in the
   pseudo-language xx, to check that every content string on screen is
   translated (m29_implementation_scope.md §6.6).
   ============================================================================= */
"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const REF = process.argv[2] || "origin/main";
const FIXED_TIME = new Date("2026-12-12T10:00:00Z");
const SEED_URL = "file://" + path.join(ROOT, "manifest.json");
const NAV_VIEWS = ["home", "learn", "alphabet", "vocabulary", "practice", "progress"];
const TRACKS = ["general", "quranic", "both"];
const SEED_PROFILE = { onboarded: true, emphasis: "both", mastered: [1, 2, 3], lessonsCompleted: [], streak: 3, lastStudied: "Fri Dec 11 2026", quizBest: 70, dailyGoal: 15, dailyProgress: { date: "Fri Dec 11 2026", count: 4 } };

async function newPage(browser, errors, mode, width) {
    const context = await browser.newContext({ timezoneId: "Asia/Riyadh", viewport: { width: width || 1280, height: 900 } });
    await context.addInitScript((mode) => {
        let a = 22;
        Math.random = function () {   // mulberry32
            a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
        performance.now = function () { return 1000; };
        // What a learner reads in `root`: its text, then its interface attributes.
        window.__dump = (root) => {
            root = root || document.body;
            root.querySelectorAll("details").forEach(d => { d.open = true; });
            const attrs = [];
            for (const el of [root, ...root.querySelectorAll("*")])
                for (const a of ["aria-label", "title", "placeholder", "alt"])
                    if (el.hasAttribute(a)) attrs.push(a + "=" + el.getAttribute(a));
            return root.innerText + "\n[attributes]\n" + attrs.join("\n");
        };
        /* M29.1d — in a pseudo-language, the English a learner would still
           read: visible text and interface attributes outside ⟦…⟧, leaving
           out transliteration and other [data-i18n-skip] text, Arabic, and
           code. One run per line. */
        const SKIP = '[data-i18n-skip], [lang|="ar"], script, style, svg, noscript';
        const outside = (s) => {
            let depth = 0, out = "";
            for (const ch of s) {
                if (ch === "⟦") { depth++; out += "\u0001"; }
                else if (ch === "⟧") { depth = Math.max(0, depth - 1); out += "\u0001"; }
                else if (depth === 0) out += ch;
            }
            return out;
        };
        const runs = s => outside(s).split(/[\u0001\n]+/).map(x => x.replace(/\s+/g, " ").trim()).filter(x => /[A-Za-z]{2,}/.test(x));
        window.__unwrapped = (root) => {
            root = root || document.body;
            root.querySelectorAll("details").forEach(d => { d.open = true; });
            const parts = [];
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
            let n;
            while ((n = walker.nextNode())) {
                const el = n.parentElement;
                const shown = el && !el.closest(SKIP) && el.checkVisibility({ visibilityProperty: true });
                // a hidden or skipped node keeps only its brackets, so the depth stays right
                parts.push(shown ? n.nodeValue : n.nodeValue.replace(/[^⟦⟧]/g, ""), "\u0001");
            }
            const attrs = [];
            for (const el of [root, ...root.querySelectorAll("*")]) {
                if (el.closest(SKIP)) continue;
                for (const a of ["aria-label", "title", "placeholder", "alt"])
                    if (el.hasAttribute(a)) for (const r of runs(el.getAttribute(a))) attrs.push(a + "=" + r);
            }
            const shown = parts.join("");
            let wrapped = 0, depth = 0;
            for (const ch of shown) { if (ch === "⟦") { if (!depth) wrapped++; depth++; } else if (ch === "⟧") depth = Math.max(0, depth - 1); }
            return runs(shown).join("\n") + "\n[wrapped] " + wrapped + "\n[attributes]\n" + attrs.join("\n");
        };
        /* M29.1e — what doesn't fit in `root` at this width: the page wider
           than the window, text that runs out of the block it belongs to,
           and controls that overlap or leave the window. Each text node is
           measured against its nearest block, so a spill is listed once.
           Anything inside a horizontal scroller is meant to scroll, and is
           left out. One problem per line; "" when everything fits. */
        window.__layout = (root) => {
            root = root || document.body;
            root.querySelectorAll("details").forEach(d => { d.open = true; });
            const W = document.documentElement.clientWidth, out = [];
            const overflow = document.documentElement.scrollWidth - W;
            const name = el => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + [...el.classList].filter(c => !/^(ar|latin)-run$|^run-group$/.test(c)).map(c => "." + c).join("");
            const scrolls = el => { for (let p = el; p && p !== document.documentElement; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === "auto" || o === "scroll") return true; } return false; };
            const shown = el => el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !el.closest("svg, [aria-hidden=true]");
            if (overflow > 1) {
                // the outermost boxes past the window's edges, wherever they are on the page
                const past = el => { const b = el.getBoundingClientRect(); return b.width > 0 && (b.right > W + 1 || b.left < -1); };
                const culprits = [...document.body.querySelectorAll("*")].filter(el => past(el) && !past(el.parentElement) && !scrolls(el.parentElement) && el.checkVisibility()).slice(0, 3)
                    .map(el => { const b = el.getBoundingClientRect(); return `${name(el)} ${Math.round(b.left)}..${Math.round(b.right)}`; });
                out.push(`the page is ${overflow}px wider than the window: ${culprits.join(", ")}`);
            }
            const blockOf = el => { while (el && el !== document.body && /^(inline|contents)$/.test(getComputedStyle(el).display)) el = el.parentElement; return el; };
            const spans = new Map();
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
            let n;
            while ((n = walker.nextNode())) {
                if (!n.nodeValue.trim() || !n.parentElement || !shown(n.parentElement)) continue;
                const block = blockOf(n.parentElement);
                if (!block || scrolls(block)) continue;
                const r = document.createRange(); r.selectNodeContents(n);
                const g = r.getBoundingClientRect();
                if (!g.width) continue;
                const s = spans.get(block) || { left: Infinity, right: -Infinity };
                s.left = Math.min(s.left, g.left); s.right = Math.max(s.right, g.right);
                spans.set(block, s);
            }
            for (const [block, s] of spans) {
                const b = block.getBoundingClientRect();
                if (b.width <= 2) continue;   // .sr-only: visually hidden by design
                if (s.left < b.left - 1.5 || s.right > b.right + 1.5)
                    out.push(`text runs out of ${name(block)}: text ${Math.round(s.left)}..${Math.round(s.right)}, box ${Math.round(b.left)}..${Math.round(b.right)} "${block.innerText.replace(/\s+/g, " ").trim().slice(0, 48)}"`);
            }
            const ctrls = [...root.querySelectorAll("button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button]")]
                .filter(el => shown(el) && el.getBoundingClientRect().width && !scrolls(el));
            const label = el => `${name(el)} "${(el.innerText || el.getAttribute("aria-label") || el.value || "").replace(/\s+/g, " ").trim().slice(0, 28)}"`;
            ctrls.forEach((el, i) => {
                const a = el.getBoundingClientRect();
                if (a.left < -1 || a.right > W + 1) out.push(`${label(el)} leaves the window: ${Math.round(a.left)}..${Math.round(a.right)} of 0..${W}`);
                for (const other of ctrls.slice(i + 1)) {
                    if (el.contains(other) || other.contains(el)) continue;
                    const c = other.getBoundingClientRect();
                    const h = Math.min(a.right, c.right) - Math.max(a.left, c.left), v = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
                    if (h > 2 && v > 2) out.push(`${label(el)} and ${label(other)} overlap by ${Math.round(h)}x${Math.round(v)}px`);
                }
            });
            // Each box whose parent follows the page's direction, for
            // tools/i18n-layout.js to check that xx-rtl is xx's mirror image.
            // Below an element with its own direction (Arabic, a
            // transliteration, the forms table) nothing turns round, and an
            // inline box is placed by its line's text, so neither is listed.
            const boxes = [];
            const RUN = /(^|\s)(ar-run|latin-run|run-group)(\s|$)/;
            const pageDir = document.documentElement.dir || "ltr";
            (function walk(el, key) {
                if (getComputedStyle(el).direction !== pageDir) return;
                [...el.children].filter(c => !RUN.test(c.className)).forEach((c, i) => {
                    if (c.closest("svg") || !c.checkVisibility({ visibilityProperty: true })) return;
                    const k = key + "/" + i, cs = getComputedStyle(c), b = c.getBoundingClientRect();
                    if (!/^(inline|contents)$/.test(cs.display) && b.width > 0 && cs.position !== "fixed")
                        boxes.push([k, Math.round(b.left * 10) / 10, Math.round(b.right * 10) / 10, name(c)]);
                    walk(c, k);
                });
            })(root, "");
            return out.concat("[boxes] " + W + " " + JSON.stringify(boxes)).join("\n");
        };
        if (mode === "unwrapped") window.__dump = window.__unwrapped;
        if (mode === "layout") window.__dump = window.__layout;
    }, mode || null);
    const page = await context.newPage();
    if (errors) {
        page.on("pageerror", e => errors.push(e.message));
        page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    }
    await page.clock.setFixedTime(FIXED_TIME);
    return { context, page };
}

async function boot(page, file, seed, langQA) {
    await page.goto(SEED_URL, { waitUntil: "load" });
    const key = (fs.readFileSync(file, "utf8").match(/const STORAGE_KEY = "([^"]+)"/) || [])[1];
    await page.evaluate(([k, s, lang]) => {
        localStorage.clear();
        if (s) localStorage.setItem(k, JSON.stringify(s));
        if (lang) localStorage.setItem("learnArabic_langQA", lang);
    }, [key, seed, langQA || null]);
    await page.goto("file://" + file, { waitUntil: "load" });
    await page.waitForFunction(() => document.querySelectorAll("#alphabetGrid > *").length > 0, null, { timeout: 15000 });
}

async function runSession(browser, file, opts) {
    const langQA = opts && opts.langQA, errors = opts && opts.errors, mode = opts && opts.dump, width = opts && opts.width;
    const entries = [];
    const add = (label, text) => entries.push([label, text]);

    // A fresh profile: the first-run onboarding.
    {
        const { context, page } = await newPage(browser, errors, mode, width);
        await boot(page, file, null, langQA);
        // M29.1f — with more than one language listed, the first step is the
        // language: the walk picks the one on screen and goes on to the goal
        // step. English lists one language, and has no such step.
        add("onboarding (fresh profile)", await page.evaluate(() => {
            let text = __dump(document.body) + "\n[title] " + document.title;
            const here = document.querySelector('.lang-option[data-lang="' + uiLang + '"]');
            if (here) { here.click(); text += "\n[next step]\n" + __dump(document.body) + "\n[title] " + document.title; }
            return text;
        }));
        await context.close();
    }

    const { context, page } = await newPage(browser, errors, mode, width);
    await boot(page, file, SEED_PROFILE, langQA);
    for (const v of NAV_VIEWS) add(`view ${v}`, await page.evaluate((v) => { setView(v); return __dump(document.body) + "\n[title] " + document.title; }, v));
    add("settings", await page.evaluate(() => {
        openSettings();
        const cards = document.querySelectorAll(".modal-card");
        const text = __dump(cards[cards.length - 1]);
        document.querySelectorAll(".modal-overlay").forEach(o => o.remove());
        return text;
    }));
    add("letter detail", await page.evaluate(() => {
        setView("alphabet");
        openLetterModal(arabicAlphabet[0].id);
        const text = __dump(document.getElementById("letterModalDialog"));
        closeLetterModal();
        return text;
    }));
    for (const mode of ["flash", "quiz", "wordbank"]) add(`vocabulary ${mode}`, await page.evaluate((mode) => {
        setView("vocabulary");
        setMode(mode);
        if (mode === "flash") showAnswer();
        return __dump(document.getElementById("view-vocabulary"));
    }, mode));
    await page.evaluate(() => { openSearch(); const i = document.getElementById("searchInput"); i.value = "house"; searchOnInput(); });
    await page.waitForTimeout(400);
    add("search: house", await page.evaluate(() => __dump(document.getElementById("view-search"))));
    add("placement, first screen", await page.evaluate(() => { startPlacement(); const t = __dump(document.getElementById("view-placement")); setView("home"); return t; }));
    // M29.1d2 — the dialogs and screens a first render doesn't reach. None
    // of them sends a request: the account ones only draw their form.
    add("placement, skills and first question", await page.evaluate(() => {
        startPlacement();
        placementState.phase = "picker"; renderPlacement();
        const picker = __dump(document.getElementById("view-placement"));
        placementBegin();
        const question = __dump(document.getElementById("view-placement"));
        setView("home");
        return picker + "\n[next step]\n" + question;
    }));
    for (const [label, open] of [["account: sign in", "openAccountDialog('signin')"], ["account: create", "openAccountDialog('signup')"],
                                 ["account: sign-out warning", "openSignOutWarning()"], ["account: delete", "openDeleteAccountDialog()"]])
        add(label, await page.evaluate((open) => {
            (0, eval)(open);
            const cards = document.querySelectorAll(".modal-card");
            const text = __dump(cards[cards.length - 1]);
            document.querySelectorAll(".modal-overlay").forEach(o => o.remove());
            return text;
        }, open));

    // Every step of every available lesson, on each track.
    const lessonIds = await page.evaluate(() => {
        const viaCurriculum = new Set();
        const out = [];
        for (const l of CURRICULUM.lessons) {
            if (l.status !== "available") continue;
            if ((l.source || "").indexOf("steps:") === 0) viaCurriculum.add(l.source.slice(6));
            out.push(["c", l.id]);
        }
        for (const id of Object.keys(lessons)) if (!viaCurriculum.has(id)) out.push(["p", id]);
        return out;
    });
    let steps = 0;
    for (const track of TRACKS) {
        await page.evaluate((t) => { setEmphasis(t); setView("home"); }, track);
        for (let i = 0; i < lessonIds.length; i += 12) {
            const batch = await page.evaluate((ids) => ids.map(([kind, id]) => {
                if (kind === "c") startCurriculumLesson(id, "learn"); else startLesson(id, "practice");
                if (currentView !== "lesson" || !activeLesson) { const v = currentView; setView("home"); return [id, 0, `(opens the ${v} view)`]; }
                const out = [];
                for (let s = 0; s < activeLesson.steps.length; s++) {
                    lessonStepIndex = s;
                    try { renderLessonStep(); out.push(__dump(document.getElementById("view-lesson"))); }
                    catch (e) { out.push(`(step ${s} would not render: ${e.message})`); }
                }
                exitLesson();
                return [id, out.length, out.join("\n[next step]\n")];
            }), lessonIds.slice(i, i + 12));
            for (const [id, n, text] of batch) { add(`${track}: ${id}`, text); steps += n; }
        }
    }
    await context.close();
    return { entries, steps, lessons: lessonIds.length };
}

function compare(label, base, head) {
    const problems = [];
    const a = new Map(base.entries), b = new Map(head.entries);
    for (const [k] of base.entries) if (!b.has(k)) problems.push(`${label}: "${k}" is missing`);
    for (const [k] of head.entries) if (!a.has(k)) problems.push(`${label}: "${k}" is new`);
    for (const [k, x] of base.entries) {
        const y = b.get(k);
        if (y === undefined || x === y) continue;
        const xl = x.split("\n"), yl = y.split("\n");
        let i = 0;
        while (i < xl.length && i < yl.length && xl[i] === yl[i]) i++;
        problems.push(`${label}: "${k}" differs at line ${i + 1}\n      ref:  ${JSON.stringify(xl[i] === undefined ? "(end)" : xl[i]).slice(0, 160)}\n      tree: ${JSON.stringify(yl[i] === undefined ? "(end)" : yl[i]).slice(0, 160)}`);
    }
    return problems;
}

async function main() {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rendered-text-diff-"));
    const refFile = path.join(tmp, "ref.html"), treeFile = path.join(tmp, "tree.html");
    fs.writeFileSync(refFile, execFileSync("git", ["show", `${REF}:index.html`], { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 }));
    fs.copyFileSync(path.join(ROOT, "index.html"), treeFile);
    // The app's own files beside both copies, so images and fonts load as on the site.
    for (const f of ["assets", "icons", "manifest.json"]) fs.symlinkSync(path.join(ROOT, f), path.join(tmp, f));

    const browser = await chromium.launch({ executablePath: chromium.executablePath() });
    let failed = false;
    const t0 = Date.now();
    try {
        const base1 = await runSession(browser, refFile);
        const base2 = await runSession(browser, refFile);
        const control = compare("control (ref vs ref)", base1, base2);
        if (control.length) {
            console.log("FAIL  the session is not deterministic; the comparison would mean nothing:");
            control.slice(0, 10).forEach(p => console.log("  " + p));
            failed = true;
        } else {
            const tree = await runSession(browser, treeFile);
            const problems = compare(`${REF} vs working tree`, base1, tree);
            if (problems.length) {
                console.log(`FAIL  the rendered text differs from ${REF} in ${problems.length} place(s):`);
                problems.slice(0, 20).forEach(p => console.log("  " + p));
                failed = true;
            } else {
                const chars = base1.entries.reduce((n, [, t]) => n + t.length, 0);
                console.log(`PASS  the rendered text is byte-identical to ${REF}`);
                console.log(`      ${base1.entries.length} dumps: onboarding, ${NAV_VIEWS.length} views, Settings, the letter detail, 3 vocabulary modes, Search, placement, the account dialogs,`);
                console.log(`      and ${base1.steps} lesson steps (${base1.lessons} lessons × ${TRACKS.length} tracks); ${chars.toLocaleString("en")} characters; ${Math.round((Date.now() - t0) / 1000)} s`);
            }
        }
    } finally {
        await browser.close();
        fs.rmSync(tmp, { recursive: true, force: true });
    }
    process.exit(failed ? 1 : 0);
}

if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });

module.exports = { runSession, compare, TRACKS };
