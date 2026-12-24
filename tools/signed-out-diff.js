#!/usr/bin/env node
/* =============================================================================
   signed-out-diff.js  —  M22: signed-out storage must not change
   =============================================================================

   DEVELOPMENT / QA-TIME TOOL. Never shipped or fetched by the app.

   Every M22 PR must leave a signed-out learner's stored data byte-identical
   (m22_implementation_scope.md §4.8, §9). This runs one scripted signed-out
   session against index.html as it is at a git ref and as it is in the
   working tree, then compares everything the app stored: every localStorage
   key and value, and the IndexedDB interaction events.

   The session is deterministic: a fixed clock (Playwright's setFixedTime), a
   seeded Math.random and a constant performance.now(). It starts from a
   seeded returning profile and goes through the write sites: a catalog
   lesson and a curriculum lesson walked to completion, flashcards marked
   both ways, the Vocabulary quiz answered both ways (since M18.1), the
   Learn checkbox on and off, emphasis, placement, streak,
   daily goal, every nav view, and a reload. The ref's version is run twice
   first, as a control: if those two runs differ, the session isn't
   deterministic and the comparison means nothing.

   Usage
   -----
     node tools/signed-out-diff.js [git-ref]     (default: origin/main)

   Exits 0 when the stored data is byte-identical, 1 otherwise.
   ============================================================================= */

"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { chromium } = require("playwright");
const { walkActiveLessonToCompletion, NAV_VIEWS } = require("./qa-harness.js");

const ROOT = path.resolve(__dirname, "..");
const REF = process.argv[2] || "origin/main";
const FIXED_TIME = new Date("2026-12-12T10:00:00Z");
// The page the seed is written from: every file:// page shares the app's
// storage origin, and manifest.json loads with no scripts.
const SEED_URL = "file://" + path.join(ROOT, "manifest.json");

const SEED_PROFILE = {
    onboarded: true,
    emphasis: "general",
    mastered: [1, 2, 3],                 // legacy numeric ids: exercises migrateMastered()
    lessonsCompleted: [],
    streak: 3,
    lastStudied: "Fri Dec 11 2026",
    quizBest: 70,
    dailyGoal: 15,
    dailyProgress: { date: "Fri Dec 11 2026", count: 4 },
    nudgeLastShown: "2026-12-10",
    nudgesDismissed: [],
};

async function runSession(browser, file) {
    const context = await browser.newContext({ timezoneId: "Asia/Riyadh" });
    await context.addInitScript(() => {
        let a = 22;
        Math.random = function () {   // mulberry32
            a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
        // A constant: how often the page calls it depends on timing, so a
        // stepped counter would not repeat; every latency comes out as 0.
        performance.now = function () { return 1000; };
    });
    const page = await context.newPage();
    await page.clock.setFixedTime(FIXED_TIME);
    // Seed once, from a loaded page, not from the init script above. Chromium
    // sometimes gives a document that touches storage while it's being
    // created a private storage area. The reload at the end could then start
    // with empty sessionStorage and write the seed over the session's data
    // (fix_m22_qa_flakes_scope.md; tools/qa-harness.js seeds the same way).
    await page.goto(SEED_URL, { waitUntil: "load" });
    // The progress key is the build's own STORAGE_KEY (v1 before M28-B17, v2 since).
    const progressKey = (fs.readFileSync(file, "utf8").match(/const STORAGE_KEY = "([^"]+)"/) || [])[1] || "learnArabic_progress_v1";
    await page.evaluate(([key, seed]) => localStorage.setItem(key, JSON.stringify(seed)), [progressKey, SEED_PROFILE]);
    const url = "file://" + file;
    await page.goto(url, { waitUntil: "load" });
    await page.waitForSelector("#view-home:not([hidden])", { timeout: 10000 });
    // Both sides must start from the seed, or they'd agree on a fresh profile.
    const booted = await page.evaluate(() => ({ onboarded: progress.onboarded, emphasis: progress.emphasis, quizBest: progress.quizBest, dailyGoal: progress.dailyGoal }));
    const want = { onboarded: true, emphasis: SEED_PROFILE.emphasis, quizBest: SEED_PROFILE.quizBest, dailyGoal: SEED_PROFILE.dailyGoal };
    if (JSON.stringify(booted) !== JSON.stringify(want)) throw new Error(`the app did not start from the seeded profile: ${JSON.stringify(booted)}`);

    const catalogId = await page.evaluate(() => Object.keys(lessons)[0]);
    await page.evaluate((id) => startLesson(id), catalogId);
    await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
    await walkActiveLessonToCompletion(page, catalogId);

    const genId = await page.evaluate(() => {
        const l = CURRICULUM.lessons.find(x => x.source === "generate" && x.status === "available");
        return l && l.id;
    });
    if (genId) {
        await page.evaluate((id) => startCurriculumLesson(id), genId);
        await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
        await walkActiveLessonToCompletion(page, genId);
    }

    await page.evaluate((views) => {
        setView("vocabulary"); setMode("flash");
        markCard(true); markCard(true); markCard(false); markCard(true);
        // M18.1 — the Vocabulary quiz, one right and one wrong answer,
        // through its own buttons.
        setMode("quiz");
        const pick = (right) => {
            const q = quizPool[quizIndex - 1];
            [...document.querySelectorAll("#quizOptions .quiz-opt")].find(b => (b.textContent === q.english) === right).click();
        };
        pick(true); nextQuizQuestion(); pick(false);
        const node = CURRICULUM.lessons.find(l => l.status !== "planned");
        toggleLessonComplete(node.id); toggleLessonComplete(node.id); toggleLessonComplete(node.id);
        setEmphasis("quranic"); setEmphasis("both");
        recordPlacement("reading", "A1", "medium", "signed-out-diff", false);
        bumpStreak(); bumpDailyGoal();
        views.forEach(v => setView(v));
    }, NAV_VIEWS);

    // The IndexedDB mirror writes are fire-and-forget (M19.5): a reload right
    // after an answer can drop the last ones. Wait for the count to settle
    // first, or the comparison picks up that timing instead of a real change.
    for (let i = 0, last = -1; i < 40; i++) {
        const n = await page.evaluate(() => safeIdbCount(IDB_STORE_EVENTS));
        if (n === last) break;
        last = n;
        await page.waitForTimeout(150);
    }
    await page.reload({ waitUntil: "load" });   // the hash keeps the last view
    await page.waitForFunction(() => typeof progress === "object" && !!document.querySelector("main section:not([hidden]), [id^=\"view-\"]:not([hidden])"), null, { timeout: 10000 });
    await page.waitForTimeout(300);   // let the IndexedDB mirror settle

    const dump = await page.evaluate(async () => {
        const ls = {};
        Object.keys(localStorage).sort().forEach(k => { ls[k] = localStorage.getItem(k); });
        // The IndexedDB key is an auto-increment number whose order depends on
        // which async write lands first, so compare the events without it.
        const events = (typeof getAllInteractionEvents === "function") ? await getAllInteractionEvents() : [];
        const rows = events.map(e => { const c = Object.assign({}, e); delete c.id; return JSON.stringify(c); }).sort();
        return { localStorage: ls, idbEvents: JSON.stringify(rows) };
    });
    // Compare the progress profile under one name, whichever version holds it.
    if (progressKey in dump.localStorage) { dump.localStorage["<progress>"] = dump.localStorage[progressKey]; delete dump.localStorage[progressKey]; }
    await context.close();
    return dump;
}

function firstDifference(a, b) {
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    return i;
}

function compare(label, base, head) {
    const problems = [];
    const keys = new Set([...Object.keys(base.localStorage), ...Object.keys(head.localStorage)]);
    for (const k of [...keys].sort()) {
        const x = base.localStorage[k], y = head.localStorage[k];
        if (x === undefined) problems.push(`${label}: new localStorage key ${k}`);
        else if (y === undefined) problems.push(`${label}: localStorage key ${k} is gone`);
        else if (x !== y) {
            const i = firstDifference(x, y);
            problems.push(`${label}: ${k} differs at byte ${i}\n    ref:  …${x.slice(Math.max(0, i - 60), i + 60)}…\n    tree: …${y.slice(Math.max(0, i - 60), i + 60)}…`);
        }
    }
    if (base.idbEvents !== head.idbEvents) {
        const x = JSON.parse(base.idbEvents), y = JSON.parse(head.idbEvents);
        const onlyX = x.filter(e => !y.includes(e)), onlyY = y.filter(e => !x.includes(e));
        problems.push(`${label}: IndexedDB events differ (${x.length} vs ${y.length})` +
            (onlyX.length ? `\n    only in ref:  ${onlyX.slice(0, 3).join(" ")}` : "") +
            (onlyY.length ? `\n    only in tree: ${onlyY.slice(0, 3).join(" ")}` : ""));
    }
    return problems;
}

async function main() {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "signed-out-diff-"));
    const refFile = path.join(tmp, "ref.html"), treeFile = path.join(tmp, "tree.html");
    fs.writeFileSync(refFile, execFileSync("git", ["show", `${REF}:index.html`], { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 }));
    fs.copyFileSync(path.join(ROOT, "index.html"), treeFile);

    const browser = await chromium.launch({ executablePath: chromium.executablePath() });
    let failed = false;
    try {
        const base1 = await runSession(browser, refFile);
        const base2 = await runSession(browser, refFile);
        const control = compare("control (ref vs ref)", base1, base2);
        if (control.length) {
            console.log("FAIL  the session is not deterministic; the comparison would mean nothing:");
            control.forEach(p => console.log("  " + p));
            failed = true;
        } else {
            const tree = await runSession(browser, treeFile);
            const problems = compare(`${REF} vs working tree`, base1, tree);
            const keys = Object.keys(base1.localStorage);
            if (problems.length) {
                console.log(`FAIL  signed-out stored data differs from ${REF}:`);
                problems.forEach(p => console.log("  " + p));
                failed = true;
            } else {
                const progressBytes = (base1.localStorage["<progress>"] || "").length;
                console.log(`PASS  signed-out stored data is byte-identical to ${REF}`);
                console.log(`      localStorage keys: ${keys.join(", ")}`);
                console.log(`      progress profile: ${progressBytes} bytes; IndexedDB events: ${JSON.parse(base1.idbEvents).length}`);
            }
        }
    } finally {
        await browser.close();
        fs.rmSync(tmp, { recursive: true, force: true });
    }
    process.exit(failed ? 1 : 0);
}

main().catch(e => { console.error(e); process.exit(1); });
