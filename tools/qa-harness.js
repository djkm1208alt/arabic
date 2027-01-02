#!/usr/bin/env node
/* =============================================================================
   qa-harness.js  —  M14.5 content validation framework: regression battery
   =============================================================================

   DEVELOPMENT / QA-TIME TOOL. Not required by the browser at runtime and
   never fetched or shipped by the app. Codifies, as a repeatable script, the
   manual Playwright QA pass this project has run by hand for every milestone:
   walk every lesson to completion, check for console/page errors, check for
   layout overflow at mobile breakpoints, check lang="ar" coverage, check
   theme switching, and check the app's resilience to storage failures and a
   stale #lesson hash.

   This is advisory regression QA, not a linter over content structure —
   that's `tools/build-content.js --lint`. This harness only observes the
   running app; it is never a code path the shipped app depends on.

   Usage
   -----
     node tools/qa-harness.js
         Runs the full battery against index.html and exits 1 on any failure,
         0 if everything passes. Prints a PASS/FAIL line per check.

     node tools/qa-harness.js --grep <substring>
         Only run checks whose name contains <substring>.

   Requires the `playwright` devDependency (see package.json) with a Chromium
   build available — see PLAYWRIGHT_BROWSERS_PATH in this environment, or run
   `npx playwright install chromium` in one with none pre-installed.
   ============================================================================= */

"use strict";

const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { createSyncServer } = require("./sync-push-mock.js");

const ROOT = path.resolve(__dirname, "..");
const INDEX_HTML = path.join(ROOT, "index.html");
const APP_URL = "file://" + INDEX_HTML;

const BREAKPOINTS = [320, 375, 390, 768, 1024, 1280];
const NAV_VIEWS = ["home", "learn", "alphabet", "vocabulary", "practice", "progress"];

const args = process.argv.slice(2);
const grepIdx = args.indexOf("--grep");
const grepFilter = grepIdx !== -1 ? args[grepIdx + 1] : null;

/* -------------------------------------------------------------------------- */
/* Small test runner                                                        */
/* -------------------------------------------------------------------------- */
const results = [];
// M22.3 — every context the battery creates gets a guard on *.supabase.co
// (see main()). A check that expects such requests installs its own mock
// route, which takes precedence; any request the guard catches fails the
// check that was running.
const SUPABASE_RE = /^https:\/\/[^/]*\.supabase\.co\//;
const unexpectedSupabase = [];
let currentCheck = null;
async function check(name, fn) {
    if (grepFilter && !name.includes(grepFilter)) return;
    currentCheck = name;
    const guardBefore = unexpectedSupabase.length;
    try {
        await fn();
        const caught = unexpectedSupabase.slice(guardBefore);
        if (caught.length) throw new Error(`${caught.length} unexpected request(s) to Supabase: ${caught.map(c => c.url).join(", ")}`);
        results.push({ name, ok: true });
        console.log(`  PASS  ${name}`);
    } catch (e) {
        results.push({ name, ok: false, error: e.message || String(e) });
        console.log(`  FAIL  ${name}`);
        console.log(`        ${(e.message || String(e)).split("\n").join("\n        ")}`);
    }
}

function assert(cond, msg) { if (!cond) throw new Error(msg); }

/* -------------------------------------------------------------------------- */
/* Page helpers                                                              */
/* -------------------------------------------------------------------------- */
// Fresh context + fresh error collectors per check, so one check's failures
// never leak into the next check's assertions.
async function freshPage(browser, { blockStorage } = {}) {
    const context = await browser.newContext();
    if (blockStorage) {
        await context.addInitScript(() => {
            const throwing = () => { throw new DOMException("blocked for QA resilience test", "SecurityError"); };
            Object.defineProperty(window, "localStorage", { get: throwing, configurable: true });
        });
    }
    const page = await context.newPage();
    const pageErrors = [];
    const consoleErrors = [];
    const failedRequestUrls = [];
    // Every request the page makes that isn't one of the app's own files.
    // The app is self-contained (fonts included, see
    // chore_self_host_fonts_scope.md), so on the signed-out path this must
    // stay empty: the "no request leaves the app" check asserts it.
    const externalRequestUrls = [];
    page.on("requestfailed", (req) => failedRequestUrls.push(req.url()));
    page.on("request", (req) => { if (!/^(file|data|blob):/.test(req.url())) externalRequestUrls.push(req.url()); });
    page.on("pageerror", (err) => pageErrors.push(err.message || String(err)));
    page.on("console", (msg) => { if (msg.type() === "error") consoleErrors.push(msg.text()); });
    return { context, page, pageErrors, consoleErrors, failedRequestUrls, externalRequestUrls };
}

// Seed localStorage once, then load the app. Every seeding helper uses this,
// never an init script: Chromium sometimes binds a document that touches
// storage while it is being created (as an init script does) to a private
// storage area. Its writes then never reach other tabs or the next document
// in the same tab, it gets no `storage` events, and a reload can start from
// empty sessionStorage (fix_m22_qa_flakes_scope.md). The seed is written from
// an already-loaded file:// document instead. Every file:// page shares the
// app's storage origin, and manifest.json loads as a page with no scripts.
// In a freshPage({ blockStorage }) context there is nothing to seed.
const SEED_URL = "file://" + path.join(ROOT, "manifest.json");
async function seedThenGoto(page, entries) {
    await page.goto(SEED_URL, { waitUntil: "load" });
    await page.evaluate((entries) => {
        let storage;
        try { storage = localStorage; } catch (e) { return; }   // blocked for the resilience checks
        for (const [k, v] of entries) storage.setItem(k, v);
    }, entries);
    await page.goto(APP_URL, { waitUntil: "load" });
}

// Assert that the browser's own copy of localStorage holds `expected`
// ({ key: value, or null for no such key }), read from a new blank tab in the
// context. A check that writes storage and then reloads confirms its write
// this way first: the writing document reads its own writes back even when
// they never reach the browser, and then the reload starts without them.
// Tabs share localStorage asynchronously, so this waits up to 5 s, as the
// other cross-tab waits do.
async function assertStored(context, expected, label) {
    const tab = await context.newPage();
    try {
        await tab.goto(SEED_URL, { waitUntil: "load" });
        const holds = (expected) => Object.entries(expected).every(([k, v]) => localStorage.getItem(k) === v);
        const ok = await tab.waitForFunction(holds, expected, { timeout: 5000 }).then(() => true, () => false);
        if (!ok) {
            const got = await tab.evaluate((keys) => Object.fromEntries(keys.map((k) => [k, localStorage.getItem(k)])), Object.keys(expected));
            throw new Error(`${label}: the browser's storage holds ${JSON.stringify(got)}, not ${JSON.stringify(expected)}`);
        }
    } finally {
        await tab.close();
    }
}

async function gotoApp(page) {
    // M28 — a fresh profile triggers the first-run onboarding overlay, which
    // would intercept every click in the rest of a check. Seed a returning
    // "both" profile (the default, pre-M28-equivalent state) once, before
    // the first load, so the general run is unblocked. A later reload or
    // same-tab goto loads storage as the app left it, and the app keeps
    // `onboarded: true`, so onboarding stays away. The onboarding flow
    // itself is covered by its own dedicated check.
    await seedThenGoto(page, [["learnArabic_progress_v2", JSON.stringify({ onboarded: true, emphasis: "both" })]]);
    await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
}

// Runs in the page. The Vocabulary view opens on a shuffled flashcard deck
// (Math.random), so a check that measures it got a random card. Only a few
// cards have the optional note, so most loads never laid it out. Show the
// first card in deck order that has a note instead, so every run measures the
// same card, note included. Used by the overflow check and tools/a11y-audit.js.
function pinFlashcard() {
    cards = [...flashcards];
    currentCard = Math.max(0, cards.findIndex((w) => w.note));
    updateCard();
}

// Every console error is a real error. (Until the fonts were self-hosted,
// this reconciled the Google Fonts requests this sandbox can't reach; that
// workaround went with them.) A missing same-origin file, such as a font
// path typo, shows up here as "Failed to load resource" plus its URL.
function assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, label) {
    assert(pageErrors.length === 0, `${label}: ${pageErrors.length} pageerror(s) — ${pageErrors.join(" | ")}`);

    const failed = failedRequestUrls.length ? ` (failed requests: ${failedRequestUrls.join(", ")})` : "";
    assert(consoleErrors.length === 0, `${label}: ${consoleErrors.length} console.error(s) — ${consoleErrors.join(" | ")}${failed}`);
}

// A step rendered by the M18 exerciseTypes registry (match/cloze/build/order —
// choice reuses renderMCQ and is handled by the generic loop below) wraps
// itself in .exercise-host. Each sub-type resolves its interaction a
// different way; distinguished by markup rather than hardcoding which lesson
// uses which, so this stays correct as the generator emits new items.
// Returns true if it did something (caller should re-check #lessonNextBtn),
// false if there's no exercise-host on this step at all.
async function resolveExerciseHost(page) {
    const host = page.locator("#lessonStepBody .exercise-host");
    if (!(await host.count())) return false;

    // match: pair each left tile with its right-side counterpart via the
    // shared data-i the renderer already assigns — deterministic regardless
    // of shuffle order, and never guesses at a pairing.
    if (await host.locator(".match-tile").count()) {
        // M28-B8.1 — headline tiles wrap to two or three lines, so a grid can
        // run past the viewport. Playwright then scrolls a tile only just into
        // view, under the sticky nav, which takes the click. Centre each tile
        // first, as a learner scrolling to it would.
        const tap = async (tile) => {
            await tile.evaluate(e => e.scrollIntoView({ block: "center" }));
            await tile.click({ force: true });
        };
        for (let guard = 0; guard < 25; guard++) {
            const left = host.locator(".match-tile[data-side='l']:not(.done)").first();
            if (!(await left.count())) break;
            const dataI = await left.getAttribute("data-i");
            await tap(left);
            await tap(host.locator(`.match-tile[data-side='r'][data-i='${dataI}']`));
            await page.waitForTimeout(60);
        }
        return true;
    }

    // cloze: one tile click resolves the whole interaction (right or wrong).
    if (await host.locator(".cloze-gap").count()) {
        await host.locator(".tile-bank .tile").first().click({ force: true });
        return true;
    }

    // label (M21.6): one option click resolves the interaction, same shape
    // as cloze. Reached by b1-u7's and b2-u1's data lessons (M21.7, batches
    // 20–22, M21.8).
    if (await host.locator(".label-option").count()) {
        await host.locator(".label-option").first().click({ force: true });
        return true;
    }

    // build / order: both share the same tile-bank -> answer -> Check
    // pattern. Placement order doesn't gate progression — Check resolves
    // the interaction whether the build/order ends up correct or not.
    const checkBtn = host.locator(".exercise-check");
    if (await checkBtn.count()) {
        for (let guard = 0; guard < 25 && (await host.locator(".tile-bank .tile").count()); guard++) {
            await host.locator(".tile-bank .tile").first().click({ force: true });
            await page.waitForTimeout(30);
        }
        await checkBtn.click({ force: true });
        return true;
    }

    return false; // an exercise-host type this harness doesn't yet recognize
}

// Resolve whichever gated interaction the current lesson step exposes
// (a quiz/practice-choice option, a "Reveal Arabic" button, a mid-step
// "Next question →" button, or an M18 exerciseTypes host) without
// hardcoding per-lesson logic — every step renderer that gates
// lessonCanProceed does so through one of these conventions (see renderMCQ /
// renderQuizStep / renderAudioExerciseStep / exerciseTypes.* in index.html).
async function resolveGatedStep(page) {
    // 40, not 25: a quiz step costs two clicks a question (answer, then
    // "Next question"), so M28-B9's 12-question unit test alone needs 23.
    for (let i = 0; i < 40; i++) {
        const disabled = await page.locator("#lessonNextBtn").isDisabled().catch(() => true);
        if (!disabled) return;
        if (await resolveExerciseHost(page)) continue;
        const opt = page.locator("#lessonStepBody .quiz-opt:not([disabled])").first();
        if (await opt.count()) { await opt.click(); continue; }
        const reveal = page.locator("#lessonStepBody button.show-btn:not([disabled])").first();
        if (await reveal.count()) { await reveal.click(); continue; }
        const midNext = page.locator("#lessonStepBody button.next-btn").first();
        if (await midNext.count()) { await midNext.click(); continue; }
        return; // nothing left to click — either already proceedable or a step type this harness doesn't yet know
    }
    throw new Error("resolveGatedStep: gave up after 40 clicks without enabling Next");
}

async function walkActiveLessonToCompletion(page, label) {
    for (let step = 0; step < 200; step++) {
        await resolveGatedStep(page);
        const nextHidden = await page.locator("#lessonNextBtn").evaluate(b => getComputedStyle(b).display === "none");
        if (nextHidden) {
            const finish = page.locator("#lessonFinishBtn");
            assert(await finish.count() > 0, `${label}: last step has no #lessonFinishBtn`);
            await finish.click();
            return;
        }
        await page.locator("#lessonNextBtn").click();
    }
    throw new Error(`${label}: did not reach a "complete" step within 200 step advances`);
}

/* -------------------------------------------------------------------------- */
/* Checks                                                                    */
/* -------------------------------------------------------------------------- */
async function main() {
    // This environment ships a pre-installed, non-default Chromium build
    // (headless-shell is not present) — launch it explicitly rather than
    // via Playwright's default resolution.
    const browser = await chromium.launch({ executablePath: chromium.executablePath() });

    // M22.3 / D6 — the zero-request guard on every context this battery
    // creates. Signed out, the app must never reach Supabase.
    const newContextUnguarded = browser.newContext.bind(browser);
    browser.newContext = async (opts) => {
        const ctx = await newContextUnguarded(opts);
        await ctx.route(SUPABASE_RE, (route) => {
            unexpectedSupabase.push({ check: currentCheck, url: route.request().url() });
            return route.abort();
        });
        return ctx;
    };

    await check("app loads with zero console/page errors", async () => {
        const { context, page, pageErrors, consoleErrors, failedRequestUrls } = await freshPage(browser);
        await gotoApp(page);
        assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, "home load");
        await context.close();
    });

    for (const view of NAV_VIEWS) {
        await check(`nav → ${view} view renders with zero console/page errors`, async () => {
            const { context, page, pageErrors, consoleErrors, failedRequestUrls } = await freshPage(browser);
            await gotoApp(page);
            await page.click(`.nav-btn[data-view="${view}"]`);
            await page.waitForSelector(`#view-${view}:not([hidden])`, { timeout: 5000 });
            assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, view);
            await context.close();
        });
    }

    await check("theme toggle switches data-theme with zero new errors", async () => {
        const { context, page, pageErrors, consoleErrors, failedRequestUrls } = await freshPage(browser);
        await gotoApp(page);
        const before = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
        await page.click("#themeToggle");
        await page.waitForTimeout(250); // let the CSS transition settle before reading state
        const after = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
        assert(before !== after, `theme did not change (still "${after}")`);
        await page.click("#themeToggle"); // back to original, so later checks in this run see the default
        await page.waitForTimeout(250);
        assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, "theme toggle");
        await context.close();
    });

    await check("no request leaves the app, and the self-hosted fonts load", async () => {
        const { context, page, pageErrors, consoleErrors, failedRequestUrls, externalRequestUrls } = await freshPage(browser);
        await gotoApp(page);
        for (const view of NAV_VIEWS) {
            await page.click(`.nav-btn[data-view="${view}"]`);
            await page.waitForSelector(`#view-${view}:not([hidden])`, { timeout: 5000 });
        }
        await page.evaluate(() => startLesson(Object.keys(lessons)[0]));
        await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
        await page.evaluate(() => document.fonts.ready);
        const fonts = await page.evaluate(() => Array.from(document.fonts).map(f => ({ family: f.family.replace(/["']/g, ""), status: f.status })));
        assert(externalRequestUrls.length === 0, `${externalRequestUrls.length} request(s) left the app — ${[...new Set(externalRequestUrls)].join(", ")}`);
        const errored = fonts.filter(f => f.status === "error");
        assert(errored.length === 0, `${errored.length} font face(s) failed to load: ${errored.map(f => f.family).join(", ")}`);
        const loaded = new Set(fonts.filter(f => f.status === "loaded").map(f => f.family));
        for (const fam of ["Amiri", "Inter", "Fraunces"]) {
            assert(loaded.has(fam), `self-hosted ${fam} never loaded (loaded: ${[...loaded].join(", ") || "none"})`);
        }
        assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, "no-external-request walk");
        await context.close();
    });

    await check("M28 — first-run onboarding shows for a fresh profile and completing it sets the emphasis", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        // Go raw (not gotoApp, which seeds a returning profile) so the
        // fresh-profile onboarding overlay appears. A new context starts with
        // empty storage, so there's nothing to clear first.
        await page.goto(APP_URL, { waitUntil: "load" });
        await page.waitForSelector("#emphasisModal .emphasis-option", { timeout: 5000 });
        const count = await page.evaluate(() => document.querySelectorAll("#emphasisModal .emphasis-option").length);
        assert(count === 3, `expected 3 onboarding options, got ${count}`);
        await page.evaluate(() => document.querySelectorAll("#emphasisModal .emphasis-option")[1].click()); // Quranic
        const s = await page.evaluate(() => ({ emphasis: progress.emphasis, onboarded: progress.onboarded, modal: !!document.getElementById("emphasisModal") }));
        assert(s.emphasis === "quranic", `emphasis not set (${s.emphasis})`);
        assert(s.onboarded === true, "onboarded flag not set after choosing");
        assert(s.modal === false, "onboarding modal did not close after choosing");
        assert(pageErrors.length === 0, `pageerror(s): ${pageErrors.join(" | ")}`);
        await context.close();
    });

    await check("M28 — Settings opens, reflects emphasis, and switching persists", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page); // seeded "both"
        await page.click("#settingsToggle");
        await page.waitForSelector("#emphasisModal .emphasis-option", { timeout: 5000 });
        // switch to General (index 0)
        await page.evaluate(() => document.querySelectorAll("#emphasisModal .emphasis-option")[0].click());
        const persisted = await page.evaluate(() => JSON.parse(localStorage.getItem("learnArabic_progress_v2")).emphasis);
        assert(persisted === "general", `emphasis did not persist (${persisted})`);
        await page.evaluate(() => closeEmphasisModal());
        const closed = await page.evaluate(() => !document.getElementById("emphasisModal"));
        assert(closed, "settings modal did not close");
        assert(pageErrors.length === 0, `pageerror(s): ${pageErrors.join(" | ")}`);
        await context.close();
    });

    await check("M28.3 — build acceptedOrders grades every listed permutation (and only those)", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const r = await page.evaluate(() => {
            const target = ["الْمُسْلِمُ", "يَقْرَأُ", "الْقُرْآنَ"];
            const ao = [[0, 1, 2], [1, 0, 2]]; // nominal + verbal order
            return {
                canonical: isAcceptedTileOrder(["الْمُسْلِمُ", "يَقْرَأُ", "الْقُرْآنَ"], target, ao),
                verbal: isAcceptedTileOrder(["يَقْرَأُ", "الْمُسْلِمُ", "الْقُرْآنَ"], target, ao),
                unlisted: isAcceptedTileOrder(["الْقُرْآنَ", "يَقْرَأُ", "الْمُسْلِمُ"], target, ao),
                fallbackExact: isAcceptedTileOrder(target.slice(), target, null),
                fallbackWrong: isAcceptedTileOrder(["يَقْرَأُ", "الْمُسْلِمُ", "الْقُرْآنَ"], target, null),
                wrongLen: isAcceptedTileOrder(["الْمُسْلِمُ"], target, ao),
            };
        });
        assert(r.canonical && r.verbal, "a listed order was not accepted");
        assert(!r.unlisted, "an unlisted order was wrongly accepted");
        assert(r.fallbackExact && !r.fallbackWrong, "no-acceptedOrders fallback is not strict");
        assert(!r.wrongLen, "a length mismatch was wrongly accepted");
        assert(pageErrors.length === 0, `pageerror(s): ${pageErrors.join(" | ")}`);
        await context.close();
    });

    await check("M28.3 — renderRolePattern colour-codes chunks; A1 hides labels, A2 shows pills", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const r = await page.evaluate(() => {
            const a1 = renderRolePattern([{ text: "الْوَلَدُ", role: "topic" }, { text: "كَبِيرٌ", role: "description" }], { showLabels: false });
            const a2 = renderRolePattern([{ text: "قَرَأَ", role: "doer" }, { text: "الْكِتَابَ", role: "receiver" }], { showLabels: true });
            return {
                a1Classes: [!!a1.querySelector(".role-topic"), !!a1.querySelector(".role-description")],
                a1Pills: a1.querySelectorAll(".role-pill").length,
                a2doerIsTopicColour: !!a2.querySelector(".role-topic"), // doer shares the topic colour
                a2Receiver: !!a2.querySelector(".role-receiver"),
                a2Pills: [...a2.querySelectorAll(".role-pill")].map(p => p.textContent),
            };
        });
        assert(r.a1Classes[0] && r.a1Classes[1], "A1 role classes missing");
        assert(r.a1Pills === 0, "A1 must not render role labels (metalanguage rule)");
        assert(r.a2doerIsTopicColour && r.a2Receiver, "A2 role classes missing");
        assert(JSON.stringify(r.a2Pills) === JSON.stringify(["Doer", "Receiver"]), `A2 pills wrong: ${r.a2Pills}`);
        assert(pageErrors.length === 0, `pageerror(s): ${pageErrors.join(" | ")}`);
        await context.close();
    });

    await check("M28-B1 — filterByEmphasis selects the right payload and never empties a step", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const r = await page.evaluate(() => {
            const items = [{ id: "g", emphasisTag: "general" }, { id: "q", emphasisTag: "quranic" }, { id: "b", emphasisTag: "both" }, { id: "u" }];
            const pick = (pref) => { progress.emphasis = pref; return filterByEmphasis(items).map(x => x.id); };
            const offTrackOnly = () => { progress.emphasis = "general"; return filterByEmphasis([{ id: "q1", emphasisTag: "quranic" }, { id: "q2", emphasisTag: "quranic" }]).map(x => x.id); };
            return { general: pick("general"), quranic: pick("quranic"), both: pick("both"), fallback: offTrackOnly() };
        });
        assert(JSON.stringify(r.general) === JSON.stringify(["g", "b", "u"]), `general payload wrong: ${r.general}`);
        assert(JSON.stringify(r.quranic) === JSON.stringify(["q", "b", "u"]), `quranic payload wrong: ${r.quranic}`);
        assert(JSON.stringify(r.both) === JSON.stringify(["g", "q", "b", "u"]), `both payload wrong: ${r.both}`);
        assert(JSON.stringify(r.fallback) === JSON.stringify(["q1", "q2"]), `never-empty fallback failed: ${r.fallback}`);
        assert(pageErrors.length === 0, `pageerror(s): ${pageErrors.join(" | ")}`);
        await context.close();
    });

    await check("M28-B1 — Smart Nudge fires for the off-track learner only, ≤1/day, permanent dismiss", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const r = await page.evaluate(() => {
            const lesson = { id: "t", curriculumLessonId: "t", smartNudge: { rule: "general-to-quranic", trigger: { on: "lesson-complete" }, prompt: "p", payload: { textId: "txt:quran-buruj-21-22" } } };
            const run = (pref, setup) => {
                progress.emphasis = pref; progress.nudgeLastShown = null; progress.nudgesDismissed = [];
                if (setup) setup();
                closeEmphasisModal();
                maybeShowNudge(lesson);
                const shown = !!document.getElementById("emphasisModal");
                closeEmphasisModal();
                return shown;
            };
            const both = run("both");
            const quranicAudienceMismatch = run("quranic"); // general-to-quranic shows to general only
            const general = run("general");
            const sameDay = run("general", () => { progress.nudgeLastShown = new Date().toISOString().slice(0, 10); });
            const dismissed = run("general", () => { progress.nudgesDismissed = ["t:general-to-quranic"]; });
            return { both, quranicAudienceMismatch, general, sameDay, dismissed };
        });
        assert(r.general === true, "nudge did not fire for the general (off-track) learner");
        assert(r.both === false, "nudge wrongly fired for a both learner");
        assert(r.quranicAudienceMismatch === false, "nudge wrongly fired for the wrong audience");
        assert(r.sameDay === false, "nudge fired twice in one day");
        assert(r.dismissed === false, "dismissed nudge came back");
        assert(pageErrors.length === 0, `pageerror(s): ${pageErrors.join(" | ")}`);
        await context.close();
    });

    for (const width of BREAKPOINTS) {
        await check(`no horizontal overflow at ${width}px (all nav views)`, async () => {
            const { context, page } = await freshPage(browser);
            await page.setViewportSize({ width, height: 900 });
            await gotoApp(page);
            for (const view of NAV_VIEWS) {
                await page.click(`.nav-btn[data-view="${view}"]`);
                await page.waitForSelector(`#view-${view}:not([hidden])`, { timeout: 5000 });
                if (view === "vocabulary") await page.evaluate(pinFlashcard);
                const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
                assert(overflow <= 1, `${view} @ ${width}px: horizontal overflow of ${overflow}px`);
            }
            await context.close();
        });
    }

    await check("lang/dir coverage — dedicated Arabic content has lang=\"ar\" dir=\"rtl\"", async () => {
        const { context, page } = await freshPage(browser);
        await gotoApp(page);
        // Walk every nav view (not just home) so generated/late-rendered markup is included.
        for (const view of NAV_VIEWS) {
            await page.click(`.nav-btn[data-view="${view}"]`);
            await page.waitForSelector(`#view-${view}:not([hidden])`, { timeout: 5000 });
        }
        const offenders = await page.evaluate(() => {
            const ARABIC_RE = /[؀-ۿ]/g;
            const NON_SPACE_RE = /\S/g;
            const found = [];
            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            let node;
            while ((node = walker.nextNode())) {
                const text = node.textContent;
                if (!text) continue;
                const arabicChars = (text.match(ARABIC_RE) || []).length;
                if (arabicChars === 0) continue;
                const totalChars = (text.match(NON_SPACE_RE) || []).length;
                // Policy (see UI_BASELINE.md): dedicated Arabic content — where
                // Arabic makes up the majority of the text node — must carry
                // lang="ar" dir="rtl". Arabic cited inline within otherwise-
                // English prose (a grammar rule, a curriculum blurb) is not
                // tagged in the source; since M14.2 the renderer isolates it
                // at render time (isolateArabicRuns → span.ar-run, itself
                // lang="ar" dir="rtl") on the surfaces it covers. Content
                // strings are never split. Only the majority case is a
                // coverage gap this check enforces.
                if (arabicChars / totalChars < 0.5) continue;
                const el = node.parentElement;
                const langEl = el && el.closest("[lang]");
                if (langEl && langEl.lang === "ar" && langEl.closest("[dir='rtl']")) continue;
                found.push(text.trim().slice(0, 40));
            }
            return found;
        });
        assert(offenders.length === 0, `${offenders.length} dedicated-Arabic text node(s) missing lang="ar" dir="rtl" — e.g. "${offenders[0]}"`);
        await context.close();
    });

    await check("localStorage-throwing resilience — app still renders home", async () => {
        const { context, page, pageErrors } = await freshPage(browser, { blockStorage: true });
        await gotoApp(page);
        assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) with localStorage blocked — ${pageErrors.join(" | ")}`);
        await context.close();
    });

    await check("stale #lesson hash falls back to home instead of a broken shell", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await page.goto(APP_URL + "#lesson", { waitUntil: "load" });
        await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
        const lessonHidden = await page.locator("#view-lesson").isHidden();
        assert(lessonHidden, "view-lesson is visible with no activeLesson set");
        assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) on stale #lesson hash — ${pageErrors.join(" | ")}`);
        await context.close();
    });

    await check("mid-lesson reload does not crash", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const catalogId = await page.evaluate(() => Object.keys(lessons)[0]);
        await page.evaluate((id) => startLesson(id), catalogId);
        await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
        // The reload is a returning learner's: it starts from the profile the
        // app saved, so that save has to be in the browser's storage.
        const saved = await page.evaluate(() => localStorage.getItem("learnArabic_progress_v2"));
        assert(saved && JSON.parse(saved).onboarded === true, `the app saved no onboarded profile before the reload: ${saved}`);
        await assertStored(context, { learnArabic_progress_v2: saved }, "the profile the app saved before the reload");
        await page.reload({ waitUntil: "load" });
        await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
        const st = await page.evaluate(() => ({ onboarded: progress.onboarded, onboarding: !!document.getElementById("emphasisModal") }));
        assert(st.onboarded === true && !st.onboarding, `the reload did not start from the saved profile: ${JSON.stringify(st)}`);
        assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) across mid-lesson reload — ${pageErrors.join(" | ")}`);
        await context.close();
    });

    // Walk every catalog lesson, and every "available" curriculum generate
    // lesson, to completion. Each lesson gets its own page so one bad lesson
    // can't take out the rest of the run.
    const { context: probeCtx, page: probePage } = await freshPage(browser);
    await gotoApp(probePage);
    const lessonIds = await probePage.evaluate(() => Object.keys(lessons));
    const curriculumGenIds = await probePage.evaluate(() => {
        const cur = (typeof CURRICULUM !== "undefined" && CURRICULUM.lessons) || [];
        return cur.filter(l => l.source === "generate" && l.status === "available").map(l => l.id);
    });
    await probeCtx.close();

    for (const id of lessonIds) {
        await check(`catalog lesson "${id}" walks to completion`, async () => {
            const { context, page, pageErrors } = await freshPage(browser);
            await gotoApp(page);
            await page.evaluate((lid) => startLesson(lid), id);
            await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
            await walkActiveLessonToCompletion(page, id);
            assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) walking "${id}" — ${pageErrors.join(" | ")}`);
            await context.close();
        });
    }

    for (const id of curriculumGenIds) {
        await check(`generated curriculum lesson "${id}" walks to completion`, async () => {
            const { context, page, pageErrors } = await freshPage(browser);
            await gotoApp(page);
            await page.evaluate((nid) => startCurriculumLesson(nid), id);
            await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
            await walkActiveLessonToCompletion(page, id);
            assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) walking "${id}" — ${pageErrors.join(" | ")}`);
            await context.close();
        });
    }

    // M28-B9 — b1-u1 stays completable under every emphasis: each of its
    // available lessons walks to completion as a general, a Quranic and a
    // "both" learner, and every track-tagged reading step shows that learner
    // at least three items (m28b9 scope §7, acceptance criteria 2–3).
    for (const pref of ["general", "quranic", "both"]) {
        await check(`M28-B9 — every b1-u1 lesson walks to completion as a "${pref}" learner`, async () => {
            const { context, page, pageErrors } = await freshPage(browser);
            // Seeded once, as gotoApp() does; each later reload keeps the
            // emphasis because the app saves it with the rest of progress.
            await seedThenGoto(page, [["learnArabic_progress_v2", JSON.stringify({ onboarded: true, emphasis: pref })]]);
            await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
            const open = async () => {
                await page.goto(APP_URL, { waitUntil: "load" });
                await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
                const now = await page.evaluate(() => getEmphasis());
                assert(now === pref, `emphasis is "${now}" after a reload, expected "${pref}"`);
            };
            const info = await page.evaluate(() => {
                const ids = CURRICULUM.lessons.filter(l => l.unitId === "b1-u1" && l.status === "available")
                    .sort((a, b) => a.order - b.order).map(l => l.id);
                const tagged = ids.map(id => lessons[id]).filter(Boolean).flatMap(L => L.steps
                    .filter(s => s.type === "reading-practice" && Array.isArray(s.items) && s.items.some(it => it.emphasisTag))
                    .map(s => ({ id: L.id, n: filterByEmphasis(s.items).length })));
                return { emphasis: getEmphasis(), ids, taggedSteps: tagged.length, thin: tagged.filter(x => x.n < 3) };
            });
            assert(info.emphasis === pref, `emphasis is "${info.emphasis}", expected "${pref}"`);
            assert(info.ids.length >= 12, `b1-u1 has ${info.ids.length} available lessons, expected at least 12`);
            assert(info.taggedSteps >= 4, `expected at least 4 track-tagged reading steps in b1-u1, found ${info.taggedSteps}`);
            assert(info.thin.length === 0, `reading steps with fewer than 3 items for "${pref}": ${JSON.stringify(info.thin)}`);
            for (const id of info.ids) {
                await open();
                await page.evaluate((nid) => startCurriculumLesson(nid), id);
                await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
                await walkActiveLessonToCompletion(page, `${id} (${pref})`);
            }
            assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) walking b1-u1 as "${pref}" — ${pageErrors.join(" | ")}`);
            await context.close();
        });
    }

    // M28-B11 — b1-u2 stays completable under every emphasis, in its new
    // order: the plural endings first, the relative-clause checkpoint fourth,
    // the look-alikes eighth and the unit test last (10 lessons).
    // Every track-tagged reading step shows each learner at least three items,
    // and no learner-facing text names a raw object id (m28b11 scope §7–8).
    for (const pref of ["general", "quranic", "both"]) {
        await check(`M28-B11 — every b1-u2 lesson walks to completion as a "${pref}" learner`, async () => {
            const { context, page, pageErrors } = await freshPage(browser);
            await seedThenGoto(page, [["learnArabic_progress_v2", JSON.stringify({ onboarded: true, emphasis: pref })]]);
            await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
            const info = await page.evaluate(() => {
                const ids = CURRICULUM.lessons.filter(l => l.unitId === "b1-u2" && l.status === "available")
                    .sort((a, b) => a.order - b.order).map(l => l.id);
                const Ls = ids.map(id => lessons[id]).filter(Boolean);
                const tagged = Ls.flatMap(L => L.steps
                    .filter(s => s.type === "reading-practice" && Array.isArray(s.items) && s.items.some(it => it.emphasisTag))
                    .map(s => ({ id: L.id, n: filterByEmphasis(s.items).length })));
                // learner-facing strings only: skip ids, objectives and object references
                const rawIds = [];
                const walk = (v, key, at) => {
                    if (/^(id|objectId|objectIds|_objectId|objectives|curriculumLessonId|unitId|textId)$/.test(key)) return;
                    if (typeof v === "string") { if (/\b(gr|lex|txt):[a-z]/.test(v)) rawIds.push(`${at}: ${v.slice(0, 60)}`); }
                    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, key, at));
                    else if (v && typeof v === "object") Object.keys(v).forEach(k => walk(v[k], k, at));
                };
                Ls.forEach(L => walk(L.steps, "steps", L.id));
                const quizLen = (id) => { const L = lessons[id]; return L ? (L.steps.find(s => s.type === "quiz") || { questions: [] }).questions.length : 0; };
                return { emphasis: getEmphasis(), ids, taggedSteps: tagged.length, thin: tagged.filter(x => x.n < 3), rawIds,
                    cpQuiz: quizLen("b1-relative-clauses-checkpoint"), laQuiz: quizLen("b1-inna-look-alikes"), utQuiz: quizLen("b1-longer-sentences-unit-test") };
            });
            assert(info.emphasis === pref, `emphasis is "${info.emphasis}", expected "${pref}"`);
            assert(info.ids.length === 10, `b1-u2 has ${info.ids.length} available lessons, expected 10`);
            assert(info.ids[0] === "b1-attached-possessive-plural" && info.ids[3] === "b1-relative-clauses-checkpoint"
                && info.ids[7] === "b1-inna-look-alikes" && info.ids[9] === "b1-longer-sentences-unit-test",
                `b1-u2 order is ${info.ids.join(", ")} — plural endings 1st, checkpoint 4th, look-alikes 8th, unit test 10th`);
            assert(info.cpQuiz === 8, `the relative-clause checkpoint quiz has ${info.cpQuiz} questions, expected 8`);
            assert(info.laQuiz === 4, `the look-alikes lesson check has ${info.laQuiz} questions, expected 4`);
            assert(info.utQuiz === 12, `the b1-u2 unit test has ${info.utQuiz} questions, expected 12`);
            assert(info.taggedSteps >= 3, `expected at least 3 track-tagged reading steps in b1-u2, found ${info.taggedSteps}`);
            assert(info.thin.length === 0, `reading steps with fewer than 3 items for "${pref}": ${JSON.stringify(info.thin)}`);
            assert(info.rawIds.length === 0, `learner-facing text names a raw id: ${info.rawIds.slice(0, 4).join(" | ")}`);
            for (const id of info.ids) {
                await page.goto(APP_URL, { waitUntil: "load" });
                await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
                await page.evaluate((nid) => startCurriculumLesson(nid), id);
                await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
                await walkActiveLessonToCompletion(page, `${id} (${pref})`);
            }
            assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) walking b1-u2 as "${pref}" — ${pageErrors.join(" | ")}`);
            await context.close();
        });
    }

    // M28-B12 — b1-u3 stays completable under every emphasis, in its new
    // order: the maṣdar, the participles, the checkpoint, the derived
    // maṣdar and participles, look-alikes, reading, then the unit test.
    // Every track-tagged reading step shows each learner at least three
    // items, and no learner-facing text names a raw object id (m28b12 §7–8).
    for (const pref of ["general", "quranic", "both"]) {
        await check(`M28-B12 — every b1-u3 lesson walks to completion as a "${pref}" learner`, async () => {
            const { context, page, pageErrors } = await freshPage(browser);
            await seedThenGoto(page, [["learnArabic_progress_v2", JSON.stringify({ onboarded: true, emphasis: pref })]]);
            await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
            const info = await page.evaluate(() => {
                const ids = CURRICULUM.lessons.filter(l => l.unitId === "b1-u3" && l.status === "available")
                    .sort((a, b) => a.order - b.order).map(l => l.id);
                const Ls = ids.map(id => lessons[id]).filter(Boolean);
                const tagged = Ls.flatMap(L => L.steps
                    .filter(s => s.type === "reading-practice" && Array.isArray(s.items) && s.items.some(it => it.emphasisTag))
                    .map(s => ({ id: L.id, n: filterByEmphasis(s.items).length })));
                const rawIds = [];
                const walk = (v, key, at) => {
                    if (/^(id|objectId|objectIds|_objectId|objectives|curriculumLessonId|unitId|textId)$/.test(key)) return;
                    if (typeof v === "string") { if (/\b(gr|lex|txt):[a-z]/.test(v)) rawIds.push(`${at}: ${v.slice(0, 60)}`); }
                    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, key, at));
                    else if (v && typeof v === "object") Object.keys(v).forEach(k => walk(v[k], k, at));
                };
                Ls.forEach(L => walk(L.steps, "steps", L.id));
                const quizLen = (id) => { const L = lessons[id]; return L ? (L.steps.find(s => s.type === "quiz") || { questions: [] }).questions.length : 0; };
                return { emphasis: getEmphasis(), ids, taggedSteps: tagged.length, thin: tagged.filter(x => x.n < 3), rawIds,
                    cpQuiz: quizLen("b1-verbal-nouns-checkpoint"), utQuiz: quizLen("b1-verbal-nouns-unit-test") };
            });
            assert(info.emphasis === pref, `emphasis is "${info.emphasis}", expected "${pref}"`);
            const order = ["b1-dual-verbal-nouns", "b1-dual-participles", "b1-verbal-nouns-checkpoint", "b1-derived-masdar",
                "b1-derived-participles", "b1-verbal-nouns-look-alikes", "b1-verbal-nouns-reading", "b1-verbal-nouns-unit-test"];
            assert(info.ids.length === 8, `b1-u3 has ${info.ids.length} available lessons, expected 8`);
            assert(order.every((id, i) => info.ids[i] === id), `b1-u3 order is ${info.ids.join(", ")}, expected ${order.join(", ")}`);
            assert(info.cpQuiz === 8, `the b1-u3 checkpoint quiz has ${info.cpQuiz} questions, expected 8`);
            assert(info.utQuiz === 12, `the b1-u3 unit test quiz has ${info.utQuiz} questions, expected 12`);
            assert(info.taggedSteps >= 3, `expected at least 3 track-tagged reading steps in b1-u3, found ${info.taggedSteps}`);
            assert(info.thin.length === 0, `reading steps with fewer than 3 items for "${pref}": ${JSON.stringify(info.thin)}`);
            assert(info.rawIds.length === 0, `learner-facing text names a raw id: ${info.rawIds.slice(0, 4).join(" | ")}`);
            for (const id of info.ids) {
                await page.goto(APP_URL, { waitUntil: "load" });
                await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
                await page.evaluate((nid) => startCurriculumLesson(nid), id);
                await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
                await walkActiveLessonToCompletion(page, `${id} (${pref})`);
            }
            assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) walking b1-u3 as "${pref}" — ${pageErrors.join(" | ")}`);
            await context.close();
        });
    }

    // M28-B13 — b1-u4 stays completable under every emphasis, in its new
    // order: what print writes, the pattern, one spelling with several
    // readings, the checkpoint, print habits, reading aloud at a stop, real
    // texts and the unit test. Every reading item is bare and carries its
    // vowelled form; print-habit spellings (الى, امام, فى) appear only in the
    // print lesson; every track-tagged reading step shows each learner at
    // least three items; no learner-facing text names a raw id (m28b13 §7–8).
    for (const pref of ["general", "quranic", "both"]) {
        await check(`M28-B13 — every b1-u4 lesson walks to completion as a "${pref}" learner`, async () => {
            const { context, page, pageErrors } = await freshPage(browser);
            await seedThenGoto(page, [["learnArabic_progress_v2", JSON.stringify({ onboarded: true, emphasis: pref })]]);
            await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
            const info = await page.evaluate(() => {
                const ids = CURRICULUM.lessons.filter(l => l.unitId === "b1-u4" && l.status === "available")
                    .sort((a, b) => a.order - b.order).map(l => l.id);
                const Ls = ids.map(id => lessons[id]).filter(Boolean);
                const reading = Ls.flatMap(L => L.steps.filter(s => s.type === "reading-practice").map(s => ({ id: L.id, s })));
                const thin = reading.map(({ id, s }) => ({ id, n: filterByEmphasis(s.items).length })).filter(x => x.n < 3);
                const notBare = reading.flatMap(({ id, s }) => s.items.filter(it => !it.vowelled).map(it => `${id}: ${it.arabic}`));
                const rawIds = [];
                const walk = (v, key, at) => {
                    if (/^(id|objectId|objectIds|_objectId|objectives|curriculumLessonId|unitId|textId)$/.test(key)) return;
                    if (typeof v === "string") { if (/\b(gr|lex|txt):[a-z]/.test(v)) rawIds.push(`${at}: ${v.slice(0, 60)}`); }
                    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, key, at));
                    else if (v && typeof v === "object") Object.keys(v).forEach(k => walk(v[k], k, at));
                };
                Ls.forEach(L => walk(L.steps, "steps", L.id));
                const quizLen = (id) => { const L = lessons[id]; return L ? (L.steps.find(s => s.type === "quiz") || { questions: [] }).questions.length : 0; };
                const printHabit = reading.flatMap(({ id, s }) => s.items.filter(it => it.printHabit).map(() => id));
                // Verse English is quoted from Sahih International and credited (CLAUDE.md, content provenance).
                const uncredited = reading.flatMap(({ id, s }) => s.items
                    .filter(it => /Qur'an \d+\b/.test(it.english || "") && !/Sahih International/.test(it.english))
                    .map(it => `${id}: ${it.english.slice(0, 50)}`));
                return { emphasis: getEmphasis(), ids, readingSteps: reading.length, thin, notBare, rawIds, printHabit, uncredited,
                    cpQuiz: quizLen("b1-unvowelled-checkpoint"), utQuiz: quizLen("b1-unvowelled-unit-test") };
            });
            assert(info.emphasis === pref, `emphasis is "${info.emphasis}", expected "${pref}"`);
            const order = ["b1-dual-unvowelled-reading", "b1-unvowelled-patterns", "b1-unvowelled-one-spelling", "b1-unvowelled-checkpoint",
                "b1-unvowelled-print", "b1-unvowelled-aloud", "b1-unvowelled-real-texts", "b1-unvowelled-unit-test"];
            assert(info.ids.join() === order.join(), `b1-u4 order is ${info.ids.join(", ")}, expected ${order.join(", ")}`);
            assert(info.cpQuiz === 8, `the b1-u4 checkpoint quiz has ${info.cpQuiz} questions, expected 8`);
            assert(info.utQuiz === 12, `the b1-u4 unit test quiz has ${info.utQuiz} questions, expected 12`);
            assert(info.printHabit.length >= 3 && info.printHabit.every(id => id === "b1-unvowelled-print"),
                `print-habit reading items: ${info.printHabit.length}, in ${[...new Set(info.printHabit)].join(", ")}; expected at least 3, all in b1-unvowelled-print`);
            assert(info.readingSteps >= 3, `expected at least 3 reading steps in b1-u4, found ${info.readingSteps}`);
            assert(info.thin.length === 0, `reading steps with fewer than 3 items for "${pref}": ${JSON.stringify(info.thin)}`);
            assert(info.notBare.length === 0, `b1-u4 reading items without a vowelled form: ${info.notBare.slice(0, 4).join(" | ")}`);
            assert(info.rawIds.length === 0, `learner-facing text names a raw id: ${info.rawIds.slice(0, 4).join(" | ")}`);
            assert(info.uncredited.length === 0, `b1-u4 verse items without the Sahih International credit: ${info.uncredited.slice(0, 4).join(" | ")}`);
            for (const id of info.ids) {
                await page.goto(APP_URL, { waitUntil: "load" });
                await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
                await page.evaluate((nid) => startCurriculumLesson(nid), id);
                await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
                await walkActiveLessonToCompletion(page, `${id} (${pref})`);
            }
            assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) walking b1-u4 as "${pref}" — ${pageErrors.join(" | ")}`);
            await context.close();
        });
    }

    // M28-B13 — a bare reading item (`vowelled`) is silent until revealed:
    // the card shows the bare text and no audio control; the reveal shows the
    // vowelled form and a 🔊 that speaks the vowelled text, not the bare one.
    // An item without `vowelled` (b1-u3's look-alikes) still has its 🔊 up front.
    await check("M28-B13 — a bare reading item is heard only after the reveal, and speaks its vowelled form", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        await page.evaluate(() => { window.__said = []; window.playArabicAudio = (src) => { window.__said.push(typeof src === "object" ? src.text : src); return true; }; });
        await page.evaluate(() => startCurriculumLesson("b1-dual-unvowelled-reading"));
        await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
        const idx = await page.evaluate(() => activeLesson.steps.findIndex(s => s.type === "reading-practice"));
        assert(idx > 0, "no reading step in b1-dual-unvowelled-reading");
        for (let i = 0; i < idx; i++) { await resolveGatedStep(page); await page.locator("#lessonNextBtn").click(); }
        const before = await page.evaluate(() => {
            const card = document.querySelector("#lessonStepBody .reading-card");
            const item = filterByEmphasis(activeLesson.steps.find(s => s.type === "reading-practice").items)[0];
            return { cards: document.querySelectorAll("#lessonStepBody .reading-card").length,
                audio: document.querySelectorAll("#lessonStepBody .audio-control").length,
                shown: card.querySelector(".reading-card-ar").textContent, item,
                revealVisible: getComputedStyle(card.querySelector(".reading-card-reveal")).display !== "none" };
        });
        assert(before.cards >= 3, `expected at least 3 reading cards, found ${before.cards}`);
        assert(before.audio === 0, `${before.audio} audio control(s) on bare cards before any reveal`);
        assert(before.shown === before.item.arabic && !/[\u064B-\u0652]/.test(before.shown), `the card shows "${before.shown}", expected the bare "${before.item.arabic}"`);
        assert(!before.revealVisible, "the vowelled form is visible before the reveal");
        await page.locator("#lessonStepBody .reading-card .reading-reveal-btn").first().click();
        const after = await page.evaluate(() => {
            const card = document.querySelector("#lessonStepBody .reading-card");
            return { vowelled: (card.querySelector(".reading-card-vowelled") || {}).textContent,
                visible: getComputedStyle(card.querySelector(".reading-card-reveal")).display !== "none",
                audio: card.querySelectorAll(".audio-control").length,
                others: [...document.querySelectorAll("#lessonStepBody .reading-card")].slice(1).filter(c => c.querySelector(".audio-control")).length };
        });
        assert(after.visible && after.vowelled === before.item.vowelled, `after the reveal the card shows "${after.vowelled}", expected "${before.item.vowelled}"`);
        assert(after.audio === 1 && after.others === 0, `after one reveal: ${after.audio} control(s) on that card, ${after.others} on the others`);
        await page.locator("#lessonStepBody .reading-card .audio-btn").first().click();
        const said = await page.evaluate(() => window.__said.slice(-1)[0]);
        assert(said === before.item.vowelled, `the 🔊 spoke "${said}", expected the vowelled "${before.item.vowelled}"`);
        // an item without `vowelled` keeps its 🔊 on the card, as before
        await page.evaluate(() => startCurriculumLesson("b1-verbal-nouns-look-alikes"));
        await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
        const j = await page.evaluate(() => activeLesson.steps.findIndex(s => s.type === "reading-practice"));
        for (let i = 0; i < j; i++) { await resolveGatedStep(page); await page.locator("#lessonNextBtn").click(); }
        const plain = await page.evaluate(() => ({ cards: document.querySelectorAll("#lessonStepBody .reading-card").length,
            audio: document.querySelectorAll("#lessonStepBody .reading-card .audio-control").length,
            reveal: document.querySelectorAll("#lessonStepBody .reading-card-reveal").length }));
        assert(plain.cards > 0 && plain.audio === plain.cards && plain.reveal === 0, `a plain reading step: ${JSON.stringify(plain)}`);
        assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) during the reveal test — ${pageErrors.join(" | ")}`);
        await context.close();
    });

    // M28-B15 — b1-u6 stays completable under every emphasis, in its new
    // order: joining with وَ and أَوْ, what came next, why and but, the
    // checkpoint, pointing back, a description, a message, then the unit test
    // (8 checkpoint questions, 12 in the unit test). Every track-tagged
    // reading step shows each learner at least
    // three items, an `order` step is reached and every Arabic one plays only
    // after Check, and no learner-facing text names a raw id (m28b15 §6–8).
    for (const pref of ["general", "quranic", "both"]) {
        await check(`M28-B15 — every b1-u6 lesson walks to completion as a "${pref}" learner`, async () => {
            const { context, page, pageErrors } = await freshPage(browser);
            await seedThenGoto(page, [["learnArabic_progress_v2", JSON.stringify({ onboarded: true, emphasis: pref })]]);
            await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
            const info = await page.evaluate(() => {
                const ids = CURRICULUM.lessons.filter(l => l.unitId === "b1-u6" && l.status === "available")
                    .sort((a, b) => a.order - b.order).map(l => l.id);
                const Ls = ids.map(id => lessons[id]).filter(Boolean);
                const reading = Ls.flatMap(L => L.steps.filter(s => s.type === "reading-practice").map(s => ({ id: L.id, s })));
                const thin = reading.map(({ id, s }) => ({ id, n: filterByEmphasis(s.items).length })).filter(x => x.n < 3);
                const orders = Ls.flatMap(L => L.steps.filter(s => s.type === "exercise" && s.exercise.kind === "order")
                    .map(s => ({ id: L.id, e: Object.assign({}, s.exercise, (s.exercise.variants || {})[getEmphasis()] || (s.exercise.variants || {}).both || {}) })));
                const rawIds = [];
                const walk = (v, key, at) => {
                    if (/^(id|objectId|objectIds|_objectId|objectives|curriculumLessonId|unitId|textId)$/.test(key)) return;
                    if (typeof v === "string") { if (/\b(gr|lex|txt):[a-z]/.test(v)) rawIds.push(`${at}: ${v.slice(0, 60)}`); }
                    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, key, at));
                    else if (v && typeof v === "object") Object.keys(v).forEach(k => walk(v[k], k, at));
                };
                Ls.forEach(L => walk(L.steps, "steps", L.id));
                const quizLen = (id) => { const L = lessons[id]; return L ? (L.steps.find(s => s.type === "quiz") || { questions: [] }).questions.length : 0; };
                return { emphasis: getEmphasis(), ids, readingSteps: reading.length, thin, rawIds, cpQuiz: quizLen("b1-writing-checkpoint"), utQuiz: quizLen("b1-writing-unit-test"),
                    orders: orders.map(o => ({ id: o.id, n: (o.e.items || []).length, listenAfter: !!o.e.listenAfter })) };
            });
            assert(info.emphasis === pref, `emphasis is "${info.emphasis}", expected "${pref}"`);
            const order = ["b1-dual-writing", "b1-writing-sequence", "b1-writing-cause-contrast", "b1-writing-checkpoint",
                "b1-writing-pointing-back", "b1-writing-description", "b1-writing-message", "b1-writing-unit-test"];
            assert(info.ids.length === order.length && order.every((id, i) => info.ids[i] === id), `b1-u6 order is ${info.ids.join(", ")}, expected ${order.join(", ")}`);
            assert(info.cpQuiz === 8, `the b1-u6 checkpoint quiz has ${info.cpQuiz} questions, expected 8`);
            assert(info.utQuiz === 12, `the b1-u6 unit test quiz has ${info.utQuiz} questions, expected 12`);
            assert(info.readingSteps >= 3, `expected at least 3 reading steps in b1-u6, found ${info.readingSteps}`);
            assert(info.thin.length === 0, `reading steps with fewer than 3 items for "${pref}": ${JSON.stringify(info.thin)}`);
            assert(info.orders.length >= 4 && info.orders.every(o => o.n >= 3 && o.listenAfter), `b1-u6 order steps: ${JSON.stringify(info.orders)}`);
            assert(info.rawIds.length === 0, `learner-facing text names a raw id: ${info.rawIds.slice(0, 4).join(" | ")}`);
            for (const id of info.ids) {
                await page.goto(APP_URL, { waitUntil: "load" });
                await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
                await page.evaluate((nid) => startCurriculumLesson(nid), id);
                await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
                await walkActiveLessonToCompletion(page, `${id} (${pref})`);
            }
            assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) walking b1-u6 as "${pref}" — ${pageErrors.join(" | ")}`);
            await context.close();
        });
    }

    // M28-B16 — b1-u7 stays completable under every emphasis, in its new
    // order (m28b16 §5.4): all eight lessons. Every lesson ends in a lesson
    // check of 3 (the checkpoint's has 8, the unit test's 12); every lesson
    // but the two exams has a reading step, and every reading step shows each
    // learner at least three items; each lesson has at least 4 labels (the
    // checkpoint 3); every label the learner meets can be heard; and no
    // learner-facing text names a raw id (m28b16 §5.5, §6–8).
    const B16_ORDER = ["b1-role-recognition", "b1-parts-of-speech", "b1-mubtada-khabar", "b1-fail-maful",
        "b1-roles-checkpoint", "b1-roles-kana-inna", "b1-roles-whole-sentence", "b1-roles-unit-test"];
    for (const pref of ["general", "quranic", "both"]) {
        await check(`M28-B16 — every b1-u7 lesson walks to completion as a "${pref}" learner`, async () => {
            const { context, page, pageErrors } = await freshPage(browser);
            await seedThenGoto(page, [["learnArabic_progress_v2", JSON.stringify({ onboarded: true, emphasis: pref })]]);
            await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
            const info = await page.evaluate(() => {
                const ids = CURRICULUM.lessons.filter(l => l.unitId === "b1-u7" && l.status === "available")
                    .sort((a, b) => a.order - b.order).map(l => l.id);
                const Ls = ids.map(id => lessons[id]).filter(Boolean);
                const reading = Ls.flatMap(L => L.steps.filter(s => s.type === "reading-practice").map(s => ({ id: L.id, s })));
                const thin = reading.map(({ id, s }) => ({ id, n: filterByEmphasis(s.items).length })).filter(x => x.n < 3);
                const EXAMS = ["b1-roles-checkpoint", "b1-roles-unit-test"];
                const noReading = Ls.filter(L => !EXAMS.includes(L.id) && !L.steps.some(s => s.type === "reading-practice")).map(L => L.id);
                const fewLabels = Ls.map(L => ({ id: L.id, n: L.steps.filter(s => s.type === "exercise" && s.exercise.kind === "label").length }))
                    .filter(x => x.n < (x.id === "b1-roles-checkpoint" ? 3 : 4));
                const labels = Ls.flatMap(L => L.steps.map((s, j) => ({ L, s, j })).filter(x => x.s.type === "exercise" && x.s.exercise.kind === "label")
                    .map(({ L, s, j }) => ({ at: `${L.id} step ${j}`, e: Object.assign({}, s.exercise, (s.exercise.variants || {})[getEmphasis()] || (s.exercise.variants || {}).both || {}) })));
                const silent = labels.filter(x => x.e.audioText !== String(x.e.sentenceHtml || "").replace(/<[^>]*>/g, "")).map(x => x.at);
                const unknown = labels.filter(x => !x.e.options.every(o => o.ar && o.en) || !x.e.options.some(o => o.key === x.e.answer)).map(x => x.at);
                const rawIds = [];
                const walk = (v, key, at) => {
                    if (/^(id|objectId|objectIds|_objectId|objectives|curriculumLessonId|unitId|textId)$/.test(key)) return;
                    if (typeof v === "string") { if (/\b(gr|lex|txt):[a-z]/.test(v)) rawIds.push(`${at}: ${v.slice(0, 60)}`); }
                    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, key, at));
                    else if (v && typeof v === "object") Object.keys(v).forEach(k => walk(v[k], k, at));
                };
                Ls.forEach(L => walk(L.steps, "steps", L.id));
                const quizzes = Ls.map(L => ({ id: L.id, n: (L.steps.find(s => s.type === "quiz") || { questions: [] }).questions.length }));
                const untagged = Ls.flatMap(L => L.steps.filter(s => s.type === "practice-choice" && !s._objectId).map(() => L.id));
                return { emphasis: getEmphasis(), ids, readingSteps: reading.length, thin, noReading, fewLabels, rawIds, quizzes, untagged,
                    labels: labels.length, silent, unknown };
            });
            assert(info.emphasis === pref, `emphasis is "${info.emphasis}", expected "${pref}"`);
            assert(info.ids.length === B16_ORDER.length && B16_ORDER.every((id, i) => info.ids[i] === id),
                `b1-u7 order is ${info.ids.join(", ")}, expected ${B16_ORDER.join(", ")}`);
            const quizWant = { "b1-roles-checkpoint": 8, "b1-roles-unit-test": 12 };
            const badQuiz = info.quizzes.filter(q => q.n !== (quizWant[q.id] || 3));
            assert(badQuiz.length === 0, `lesson checks of the wrong length: ${JSON.stringify(badQuiz)}`);
            assert(info.noReading.length === 0, `b1-u7 lessons with no reading step: ${info.noReading.join(", ")}`);
            assert(info.thin.length === 0, `reading steps with fewer than 3 items for "${pref}": ${JSON.stringify(info.thin)}`);
            assert(info.fewLabels.length === 0, `b1-u7 lessons with too few label steps: ${JSON.stringify(info.fewLabels)}`);
            assert(info.silent.length === 0, `labels whose audio is not their sentence: ${info.silent.join(", ")}`);
            assert(info.unknown.length === 0, `labels with a bad tile or answer: ${info.unknown.join(", ")}`);
            assert(info.untagged.length === 0, `practice-choice steps that log against no object: ${info.untagged.join(", ")}`);
            assert(info.rawIds.length === 0, `learner-facing text names a raw id: ${info.rawIds.slice(0, 4).join(" | ")}`);
            for (const id of info.ids) {
                await page.goto(APP_URL, { waitUntil: "load" });
                await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
                await page.evaluate((nid) => startCurriculumLesson(nid), id);
                await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
                await walkActiveLessonToCompletion(page, `${id} (${pref})`);
            }
            assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) walking b1-u7 as "${pref}" — ${pageErrors.join(" | ")}`);
            await context.close();
        });
    }

    // M28-B8.1 — b2-u4 (Reading the News) stays completable under every
    // emphasis, in its order (m28b8 §5.4): headlines, the lead, who said it,
    // the checkpoint (PR A), then facts and comment, the argument, whole
    // texts and the unit test (PR B). Every lesson check has 3 questions (the
    // checkpoint's 8, the unit test's 12); every lesson but the two exams has
    // a reading step showing each learner at least three items; every news
    // item is shown bare and carries its vowelled form, while a verse keeps
    // all its marks; no learner-facing text names a raw id.
    const B81_ORDER = ["b2-news-headlines", "b2-news-lead", "b2-news-who-said", "b2-news-checkpoint",
        "b2-news-fact-comment", "b2-news-argument", "b2-news-whole-texts", "b2-news-unit-test"];
    for (const pref of ["general", "quranic", "both"]) {
        await check(`M28-B8.1 — every b2-u4 lesson walks to completion as a "${pref}" learner`, async () => {
            const { context, page, pageErrors } = await freshPage(browser);
            await seedThenGoto(page, [["learnArabic_progress_v2", JSON.stringify({ onboarded: true, emphasis: pref })]]);
            await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
            const info = await page.evaluate(() => {
                const ids = CURRICULUM.lessons.filter(l => l.unitId === "b2-u4" && l.status === "available")
                    .sort((a, b) => a.order - b.order).map(l => l.id);
                const Ls = ids.map(id => lessons[id]).filter(Boolean);
                const reading = Ls.flatMap(L => L.steps.filter(s => s.type === "reading-practice").map(s => ({ id: L.id, s })));
                const thin = reading.map(({ id, s }) => ({ id, n: filterByEmphasis(s.items).length })).filter(x => x.n < 3);
                const EXAMS = ["b2-news-checkpoint", "b2-news-unit-test"];
                const noReading = Ls.filter(L => !EXAMS.includes(L.id) && !L.steps.some(s => s.type === "reading-practice")).map(L => L.id);
                const marked = s => /[\u064B-\u0652]/.test(s || "");
                // a news item is bare with a vowelled form; a verse is printed whole
                const badItems = reading.flatMap(({ id, s }) => s.items.filter(it => it.vowelled ? marked(it.arabic) : !marked(it.arabic))
                    .map(it => `${id}: ${String(it.arabic).slice(0, 30)}`));
                const rawIds = [];
                const walk = (v, key, at) => {
                    if (/^(id|objectId|objectIds|_objectId|objectives|curriculumLessonId|unitId|textId)$/.test(key)) return;
                    if (typeof v === "string") { if (/\b(gr|lex|txt):[a-z]/.test(v)) rawIds.push(`${at}: ${v.slice(0, 60)}`); }
                    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, key, at));
                    else if (v && typeof v === "object") Object.keys(v).forEach(k => walk(v[k], k, at));
                };
                Ls.forEach(L => walk(L.steps, "steps", L.id));
                const quizzes = Ls.map(L => ({ id: L.id, n: (L.steps.find(s => s.type === "quiz") || { questions: [] }).questions.length }));
                // Verse English is quoted from Sahih International and credited (CLAUDE.md, content provenance).
                const uncredited = reading.flatMap(({ id, s }) => s.items
                    .filter(it => /Qur'an \d+\b/.test(it.english || "") && !/Sahih International/.test(it.english))
                    .map(it => `${id}: ${it.english.slice(0, 50)}`));
                return { emphasis: getEmphasis(), ids, thin, noReading, badItems, rawIds, quizzes, uncredited };
            });
            assert(info.emphasis === pref, `emphasis is "${info.emphasis}", expected "${pref}"`);
            // PR A shipped the first four lessons, PR B the other four
            assert(info.ids.length === B81_ORDER.length && info.ids.every((id, i) => B81_ORDER[i] === id),
                `b2-u4 order is ${info.ids.join(", ")}, expected ${B81_ORDER.join(", ")}`);
            const quizWant = { "b2-news-checkpoint": 8, "b2-news-unit-test": 12 };
            const badQuiz = info.quizzes.filter(q => q.n !== (quizWant[q.id] || 3));
            assert(badQuiz.length === 0, `lesson checks of the wrong length: ${JSON.stringify(badQuiz)}`);
            assert(info.noReading.length === 0, `b2-u4 lessons with no reading step: ${info.noReading.join(", ")}`);
            assert(info.thin.length === 0, `reading steps with fewer than 3 items for "${pref}": ${JSON.stringify(info.thin)}`);
            assert(info.badItems.length === 0, `news items not bare with a vowelled form, or verses without their marks: ${info.badItems.slice(0, 4).join(" | ")}`);
            assert(info.rawIds.length === 0, `learner-facing text names a raw id: ${info.rawIds.slice(0, 4).join(" | ")}`);
            assert(info.uncredited.length === 0, `b2-u4 verse items without the Sahih International credit: ${info.uncredited.slice(0, 4).join(" | ")}`);
            for (const id of info.ids) {
                await page.goto(APP_URL, { waitUntil: "load" });
                await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
                await page.evaluate((nid) => startCurriculumLesson(nid), id);
                await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
                await walkActiveLessonToCompletion(page, `${id} (${pref})`);
            }
            assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) walking b2-u4 as "${pref}" — ${pageErrors.join(" | ")}`);
            await context.close();
        });
    }

    // M28-B8.2 — b2-u5 (Broadcast & Extended Audio) stays completable under
    // every emphasis, in its order (m28b8 §5.4): the bulletin, the report from
    // the scene, the narrated programme and the checkpoint (PR A); the long
    // interview, the discussion, the whole programme and the unit test (PR B).
    // Every lesson check has 3 questions (the checkpoint's 8, the unit test's
    // 12); every lesson but the checkpoint and the unit test ends with a
    // read-along showing each learner at least three vowelled items; the whole
    // programme plays 6 parts for each learner and has its listen-repeat line; every listening question (audioText or audioParts, under
    // the learner's track) carries `transcript`, and none shows what it plays
    // as its prompt; each lesson has a piece heard whole (audioParts) for each
    // learner; verses are credited to Sahih International; no learner-facing
    // text names a raw id.
    const B82_ORDER = ["b2-broadcast-bulletin", "b2-broadcast-report", "b2-broadcast-narrated", "b2-broadcast-checkpoint",
        "b2-broadcast-interview", "b2-broadcast-discussion", "b2-broadcast-whole-programme", "b2-broadcast-unit-test"];
    for (const pref of ["general", "quranic", "both"]) {
        await check(`M28-B8.2 — every b2-u5 lesson walks to completion as a "${pref}" learner`, async () => {
            const { context, page, pageErrors } = await freshPage(browser);
            await seedThenGoto(page, [["learnArabic_progress_v2", JSON.stringify({ onboarded: true, emphasis: pref })]]);
            await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
            const info = await page.evaluate(() => {
                const ids = CURRICULUM.lessons.filter(l => l.unitId === "b2-u5" && l.status === "available")
                    .sort((a, b) => a.order - b.order).map(l => l.id);
                const Ls = ids.map(id => lessons[id]).filter(Boolean);
                const reading = Ls.flatMap(L => L.steps.filter(s => s.type === "reading-practice").map(s => ({ id: L.id, s })));
                const thin = reading.map(({ id, s }) => ({ id, n: filterByEmphasis(s.items).length })).filter(x => x.n < 3);
                const EXAMS = ["b2-broadcast-checkpoint", "b2-broadcast-unit-test"];
                const noReading = Ls.filter(L => !EXAMS.includes(L.id) && L.steps[L.steps.length - 3].type !== "reading-practice").map(L => L.id);   // reading, quiz, complete
                const unmarked = reading.flatMap(({ id, s }) => s.items.filter(it => !/[\u064B-\u0652]/.test(it.arabic || "")).map(it => `${id}: ${String(it.arabic).slice(0, 30)}`));
                const flat = x => String(x || "").replace(/[\u064B-\u0652\u0670\s.،؟!]/g, "");
                const mcqs = [];
                Ls.forEach(L => L.steps.forEach((s, j) => {
                    if (s.type === "exercise" && s.exercise.kind === "choice") {
                        const e = Object.assign({}, s.exercise, (s.exercise.variants || {})[getEmphasis()] || (s.exercise.variants || {}).both || {});
                        mcqs.push({ L: L.id, at: `${L.id} step ${j}`, q: e });
                    }
                    if (s.type === "quiz") s.questions.forEach((q, k) => mcqs.push({ L: L.id, at: `${L.id} step ${j} q${k + 1}`, q }));
                }));
                const heard = mcqs.filter(m => m.q.audioText || m.q.audioParts);
                const noTranscript = heard.filter(m => m.q.transcript !== true).map(m => m.at);
                const shown = heard.filter(m => m.q.arabicPrompt && [m.q.audioText, ...(m.q.audioParts || [])].some(a => a && flat(a) === flat(m.q.arabicPrompt))).map(m => m.at);
                const whole = ids.map(id => ({ id, n: heard.filter(m => m.L === id && m.q.audioParts).length }));
                const rawIds = [];
                const walk = (v, key, at) => {
                    if (/^(id|objectId|objectIds|_objectId|objectives|curriculumLessonId|unitId|textId)$/.test(key)) return;
                    if (typeof v === "string") { if (/\b(gr|lex|txt):[a-z]/.test(v)) rawIds.push(`${at}: ${v.slice(0, 60)}`); }
                    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, key, at));
                    else if (v && typeof v === "object") Object.keys(v).forEach(k => walk(v[k], k, at));
                };
                Ls.forEach(L => walk(L.steps, "steps", L.id));
                const quizzes = Ls.map(L => ({ id: L.id, n: (L.steps.find(s => s.type === "quiz") || { questions: [] }).questions.length }));
                const uncredited = reading.flatMap(({ id, s }) => s.items
                    .filter(it => /Qur'an \d+\b/.test(it.english || "") && !/Sahih International/.test(it.english))
                    .map(it => `${id}: ${it.english.slice(0, 50)}`));
                const prog = lessons["b2-broadcast-whole-programme"];
                const six = heard.filter(m => m.L === "b2-broadcast-whole-programme" && (m.q.audioParts || []).length === 6).length;
                const repeat = prog ? prog.steps.filter(s => s.type === "listen-repeat" && s.word && /[\u064B-\u0652]/.test(s.word.arabic || "")).length : 0;
                return { emphasis: getEmphasis(), ids, thin, noReading, unmarked, heard: heard.length, noTranscript, shown, whole, rawIds, quizzes, uncredited, six, repeat };
            });
            assert(info.emphasis === pref, `emphasis is "${info.emphasis}", expected "${pref}"`);
            assert(info.ids.length === B82_ORDER.length && info.ids.every((id, i) => B82_ORDER[i] === id),
                `b2-u5 order is ${info.ids.join(", ")}, expected ${B82_ORDER.join(", ")}`);
            assert(info.six >= 1, `the whole programme has no 6-part question for "${pref}"`);
            assert(info.repeat === 1, `the whole programme has ${info.repeat} listen-repeat step(s), expected 1`);
            const quizWant = { "b2-broadcast-checkpoint": 8, "b2-broadcast-unit-test": 12 };
            const badQuiz = info.quizzes.filter(q => q.n !== (quizWant[q.id] || 3));
            assert(badQuiz.length === 0, `lesson checks of the wrong length: ${JSON.stringify(badQuiz)}`);
            assert(info.noReading.length === 0, `b2-u5 lessons with no read-along: ${info.noReading.join(", ")}`);
            assert(info.thin.length === 0, `read-alongs with fewer than 3 items for "${pref}": ${JSON.stringify(info.thin)}`);
            assert(info.unmarked.length === 0, `read-along items without their vowels: ${info.unmarked.slice(0, 4).join(" | ")}`);
            assert(info.heard >= 60, `expected at least 60 listening questions in b2-u5, found ${info.heard}`);
            assert(info.noTranscript.length === 0, `b2-u5 listening questions without transcript: ${info.noTranscript.join(", ")}`);
            assert(info.shown.length === 0, `b2-u5 listening questions that show what they play before it is heard: ${info.shown.join(", ")}`);
            assert(info.whole.every(x => x.n >= 1), `b2-u5 lessons with no piece heard whole for "${pref}": ${JSON.stringify(info.whole.filter(x => x.n < 1))}`);
            assert(info.rawIds.length === 0, `learner-facing text names a raw id: ${info.rawIds.slice(0, 4).join(" | ")}`);
            assert(info.uncredited.length === 0, `b2-u5 verse items without the Sahih International credit: ${info.uncredited.slice(0, 4).join(" | ")}`);
            for (const id of info.ids) {
                await page.goto(APP_URL, { waitUntil: "load" });
                await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
                await page.evaluate((nid) => startCurriculumLesson(nid), id);
                await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
                await walkActiveLessonToCompletion(page, `${id} (${pref})`);
            }
            assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) walking b2-u5 as "${pref}" — ${pageErrors.join(" | ")}`);
            await context.close();
        });
    }

    // M28-B8.3 — b2-u6 (Argumentative Writing) stays completable under every
    // emphasis, in its order (m28b8 §5.4): the position, reasons and examples,
    // the other side, the checkpoint (PR A), then the whole paragraph, a formal
    // message, a summary and the slips, and the unit test (PR B). Every lesson
    // check has 3 questions (the checkpoint's 8, the unit test's 12); every
    // teaching lesson has a read-along showing each learner at least three
    // vowelled items; every cloze, build and order is heard after Check
    // (listenAfter); every order (a paragraph, a message) is over 30 words for
    // each learner, so it is heard as a sequence (§6.3);
    // verses are credited to Sahih International; no learner-facing text names
    // a raw id, and nothing carries `fr`.
    const B83_ORDER = ["b2-argument-position", "b2-argument-reasons", "b2-argument-other-side", "b2-argument-checkpoint",
        "b2-argument-paragraph", "b2-argument-formal", "b2-argument-summary-revise", "b2-argument-unit-test"];
    for (const pref of ["general", "quranic", "both"]) {
        await check(`M28-B8.3 — every b2-u6 lesson walks to completion as a "${pref}" learner`, async () => {
            const { context, page, pageErrors } = await freshPage(browser);
            await seedThenGoto(page, [["learnArabic_progress_v2", JSON.stringify({ onboarded: true, emphasis: pref })]]);
            await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
            const info = await page.evaluate(() => {
                const ids = CURRICULUM.lessons.filter(l => l.unitId === "b2-u6" && l.status === "available")
                    .sort((a, b) => a.order - b.order).map(l => l.id);
                const Ls = ids.map(id => lessons[id]).filter(Boolean);
                const teaching = Ls.filter(L => !["b2-argument-checkpoint", "b2-argument-unit-test"].includes(L.id));
                const thin = teaching.map(L => ({ id: L.id, n: L.steps.filter(s => s.type === "reading-practice").reduce((k, s) => k + filterByEmphasis(s.items).length, 0) })).filter(x => x.n < 3);
                const unmarked = Ls.flatMap(L => L.steps.filter(s => s.type === "reading-practice").flatMap(s => s.items.filter(it => !/[\u064B-\u0652]/.test(it.arabic || "")).map(it => `${L.id}: ${String(it.arabic).slice(0, 30)}`)));
                const forms = Ls.flatMap(L => L.steps.filter(s => s.type === "exercise").map(s => ({ L: L.id, e: Object.assign({}, s.exercise, (s.exercise.variants || {})[getEmphasis()] || (s.exercise.variants || {}).both || {}) })));
                const silent = forms.filter(f => ["cloze", "build", "order"].includes(f.e.kind) && f.e.listenAfter !== true).map(f => `${f.L} ${f.e.kind}`);
                const words = t => t.trim().split(/\s+/).filter(w => /[\u0621-\u064A]/.test(w)).length;
                const orders = forms.filter(f => f.e.kind === "order").map(f => ({ L: f.L, n: words(f.e.items.map(i => i.label).join(" ")) }));
                const rawIds = [];
                const walk = (v, key, at) => {
                    if (/^(id|objectId|objectIds|_objectId|objectives|curriculumLessonId|unitId|textId)$/.test(key)) return;
                    if (key === "fr") rawIds.push(`${at}: an fr field`);
                    if (typeof v === "string") { if (/\b(gr|lex|txt):[a-z]/.test(v)) rawIds.push(`${at}: ${v.slice(0, 60)}`); }
                    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, key, at));
                    else if (v && typeof v === "object") Object.keys(v).forEach(k => walk(v[k], k, at));
                };
                Ls.forEach(L => walk(L.steps, "steps", L.id));
                const quizzes = Ls.map(L => ({ id: L.id, n: (L.steps.find(s => s.type === "quiz") || { questions: [] }).questions.length }));
                const uncredited = Ls.flatMap(L => L.steps.filter(s => s.type === "reading-practice").flatMap(s => s.items
                    .filter(it => /Qur'an \d+\b/.test(it.english || "") && !/Sahih International/.test(it.english)).map(it => `${L.id}: ${it.english.slice(0, 50)}`)));
                const unit = CURRICULUM.units.find(u => u.id === "b2-u6");
                return { emphasis: getEmphasis(), ids, thin, unmarked, silent, orders, rawIds, quizzes, uncredited, unitStatus: unit && unit.status, blurb: unit && unit.blurb };
            });
            assert(info.emphasis === pref, `emphasis is "${info.emphasis}", expected "${pref}"`);
            assert(info.ids.length === B83_ORDER.length && B83_ORDER.every((id, i) => info.ids[i] === id),
                `b2-u6 order is ${info.ids.join(", ")}, expected ${B83_ORDER.join(", ")}`);
            assert(info.unitStatus === "available" && !/In development/.test(info.blurb), `b2-u6 is "${info.unitStatus}", blurb "${String(info.blurb).slice(0, 60)}…"`);
            const quizWant = { "b2-argument-checkpoint": 8, "b2-argument-unit-test": 12 };
            const badQuiz = info.quizzes.filter(q => q.n !== (quizWant[q.id] || 3));
            assert(badQuiz.length === 0, `lesson checks of the wrong length: ${JSON.stringify(badQuiz)}`);
            assert(info.thin.length === 0, `read-alongs with fewer than 3 items for "${pref}": ${JSON.stringify(info.thin)}`);
            assert(info.unmarked.length === 0, `read-along items without their vowels: ${info.unmarked.slice(0, 4).join(" | ")}`);
            assert(info.silent.length === 0, `b2-u6 writing steps not heard after Check: ${info.silent.join(", ")}`);
            assert(info.orders.length >= 3 && info.orders.every(o => o.n > 30), `every b2-u6 order should be over 30 words for "${pref}": ${JSON.stringify(info.orders)}`);
            assert(info.rawIds.length === 0, `learner-facing text names a raw id: ${info.rawIds.slice(0, 4).join(" | ")}`);
            assert(info.uncredited.length === 0, `b2-u6 verse items without the Sahih International credit: ${info.uncredited.slice(0, 4).join(" | ")}`);
            for (const id of info.ids) {
                await page.goto(APP_URL, { waitUntil: "load" });
                await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
                await page.evaluate((nid) => startCurriculumLesson(nid), id);
                await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
                await walkActiveLessonToCompletion(page, `${id} (${pref})`);
            }
            assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) walking b2-u6 as "${pref}" — ${pageErrors.join(" | ")}`);
            await context.close();
        });
    }

    // M28-B8.3 §6.3 — a long `order` is heard as a sequence. The checkpoint's
    // paragraph (over 30 words) is silent until Check; then, even after a wrong
    // order, it offers the sequence control (not the plain one), and ▶ Play all
    // plays each sentence in the right order. A short order (b1-writing-sequence)
    // still gets the plain control: the M28-B15 check above.
    await check("M28-B8.3 — the checkpoint's long paragraph is heard sentence by sentence, in the right order, once checked", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await seedThenGoto(page, [["learnArabic_progress_v2", JSON.stringify({ onboarded: true, emphasis: "general" })]]);
        await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
        await page.evaluate(() => {
            window.__said = [];
            window.playArabicAudio = (src, o) => { window.__said.push(typeof src === "object" ? src.text : src); if (o && o.onend) o.onend(); return true; };
            startCurriculumLesson("b2-argument-checkpoint");
        });
        await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
        const idx = await page.evaluate(() => activeLesson.steps.findIndex(s => s.type === "exercise" && s.exercise.kind === "order"));
        assert(idx > 0, "no order step in b2-argument-checkpoint");
        for (let i = 0; i < idx; i++) { await resolveGatedStep(page); await page.locator("#lessonNextBtn").click(); }
        const target = await page.evaluate((n) => {
            const s = activeLesson.steps[n].exercise;
            return Object.assign({}, s, s.variants[getEmphasis()] || s.variants.both).items.map(x => x.label);
        }, idx);
        const before = await page.evaluate(() => document.querySelectorAll("#lessonStepBody .audio-control").length);
        assert(before === 0, `${before} audio control(s) before Check: hearing the paragraph would give the order away`);
        for (const label of target.slice().reverse()) {
            await page.locator("#lessonStepBody .order-bank .order-tile").filter({ hasText: label }).first().click();
        }
        await page.locator("#lessonStepBody .exercise-check").click();
        assert(await page.locator("#lessonStepBody .order-answer.wrong").count() === 1, "a reversed paragraph was not marked wrong");
        const after = await page.evaluate(() => {
            const body = document.getElementById("lessonStepBody");
            return { seq: body.querySelectorAll(".audio-sequence").length, plain: body.querySelectorAll(".audio-control:not(.audio-sequence)").length,
                parts: body.querySelectorAll(".audio-seq-part").length };
        });
        assert(after.seq === 1 && after.plain === 0 && after.parts === target.length,
            `expected one sequence control with ${target.length} parts once checked, found ${JSON.stringify(after)}`);
        await page.locator("#lessonStepBody .audio-sequence > .audio-btn").first().click();
        const said = await page.evaluate(() => window.__said.slice());
        assert(said.join("|") === target.join("|"), `Play all played ${JSON.stringify(said)}, expected the right order`);
        assert(await page.locator("#lessonNextBtn").isEnabled(), "Next is not enabled once the paragraph is checked");
        assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) in the checkpoint's order — ${pageErrors.join(" | ")}`);
        await context.close();
    });

    // M28-B8.2 — in the lesson itself: the bulletin's first question shows the
    // sequence control and nothing of the bulletin; ▶ Play all plays the
    // learner's bulletin, every part in order; once answered, the transcript
    // shows every part, and the step can be left.
    await check("M28-B8.2 — b2-u5's first bulletin is heard whole in the lesson, then shown part by part", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await seedThenGoto(page, [["learnArabic_progress_v2", JSON.stringify({ onboarded: true, emphasis: "quranic" })]]);
        await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
        await page.evaluate(() => {
            window.__said = [];
            window.playArabicAudio = (src, o) => { window.__said.push(typeof src === "object" ? src.text : src); if (o && o.onend) o.onend(); return true; };
            startCurriculumLesson("b2-broadcast-bulletin");
        });
        await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
        await page.locator("#lessonNextBtn").click();
        const before = await page.evaluate(() => {
            const s = activeLesson.steps.find(x => x.type === "exercise" && x.exercise.kind === "choice");
            const e = Object.assign({}, s.exercise, s.exercise.variants[getEmphasis()]);
            const body = document.getElementById("lessonStepBody");
            return { parts: e.audioParts, seq: body.querySelectorAll(".audio-sequence").length, btns: body.querySelectorAll(".audio-seq-part").length,
                plain: body.querySelectorAll(".audio-control:not(.audio-sequence)").length,
                shown: (e.audioParts || []).some(p => body.textContent.includes(p)), next: document.getElementById("lessonNextBtn").disabled };
        });
        assert(Array.isArray(before.parts) && before.parts.length === 4, `the first question's parts: ${JSON.stringify(before.parts)}`);
        assert(before.seq === 1 && before.plain === 0 && before.btns === 4, `expected one sequence control with 4 part buttons, found ${JSON.stringify(before)}`);
        assert(!before.shown, "a part of the bulletin is on screen before the question is answered");
        assert(before.next === true, "Next is enabled before the question is answered");
        await page.locator("#lessonStepBody .audio-sequence > .audio-btn").first().click();
        const said = await page.evaluate(() => window.__said.slice());
        assert(said.join("|") === before.parts.join("|"), `Play all played ${JSON.stringify(said)}`);
        await page.locator("#lessonStepBody .quiz-opt").first().click();
        const after = await page.evaluate(() => ({
            parts: [...document.querySelectorAll("#lessonStepBody .mcq-transcript .mcq-transcript-part")].map(e => e.textContent),
            next: document.getElementById("lessonNextBtn").disabled }));
        assert(after.parts.join("|") === before.parts.join("|"), `the transcript shows ${JSON.stringify(after.parts)}`);
        assert(after.next === false, "Next is still disabled after the answer");
        assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) in b2-broadcast-bulletin — ${pageErrors.join(" | ")}`);
        await context.close();
    });

    // M28-B16 — a `label` with `audioText` shows one Listen control from the
    // start, which speaks the sentence without its mark; one tile click
    // resolves the step and logs against the item's object. Without
    // `audioText` there is no control. A generated label's audio is its text
    // (m28b16 §6.1). The tile keys are checked by the M21.8 checks below.
    await check("M28-B16 — a label step can be heard from the start", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        await page.evaluate(() => { window.__said = []; window.playArabicAudio = (src) => { window.__said.push(typeof src === "object" ? src.text : src); return true; }; });
        const r = await page.evaluate(() => {
            const run = (item) => {
                const host = document.createElement("div"); document.body.appendChild(host);
                let res = null;
                exerciseTypes.label.render(item, host, x => { res = x; });
                const n0 = host.querySelectorAll(".audio-control").length;
                const btn = host.querySelector(".audio-control .audio-btn");
                if (btn) btn.click();
                const want = item.options.find(o => o.key === item.answer).en;
                const tile = [...host.querySelectorAll(".label-option")].find(b => b.querySelector(".label-en").textContent === want);
                tile.click();
                const out = { n0, said: window.__said.slice(-1)[0] || null, res };
                host.remove();
                return out;
            };
            const opts = ["isminna", "khabarinna", "mubtada"].map(k => ({ key: k, ar: LABEL_ROLES[k].ar, en: LABEL_ROLES[k].en }));
            const withAudio = run({ kind: "label", objectId: "gr:inna-sisters", sentenceHtml: 'إِنَّ <mark class="label-target">الدَّرْسَ</mark> سَهْلٌ',
                audioText: "إِنَّ الدَّرْسَ سَهْلٌ", options: opts, answer: "isminna" });
            const without = run({ kind: "label", sentenceHtml: 'إِنَّ الدَّرْسَ <mark class="label-target">سَهْلٌ</mark>', options: opts, answer: "khabarinna" });
            const gen = exGenLabel("txt:gram-nominal-father");
            return { withAudio, without, gen: gen && { audio: gen.audioText, plain: gen.sentenceHtml.replace(/<[^>]*>/g, "") } };
        });
        assert(r.withAudio.n0 === 1, `a label with audioText showed ${r.withAudio.n0} Listen controls before any tap, expected 1`);
        assert(r.withAudio.said === "إِنَّ الدَّرْسَ سَهْلٌ", `the Listen control spoke "${r.withAudio.said}", expected the sentence without its mark`);
        assert(r.withAudio.res && r.withAudio.res.correct === true && r.withAudio.res.objectResults[0].objectId === "gr:inna-sisters",
            `one right tile click gave ${JSON.stringify(r.withAudio.res)}`);
        assert(r.without.n0 === 0 && r.without.res && r.without.res.correct === true, `a label without audioText: ${JSON.stringify(r.without)}`);
        assert(r.gen && r.gen.audio === r.gen.plain, `a generated label's audio is ${JSON.stringify(r.gen)}`);
        assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) during the label audio test — ${pageErrors.join(" | ")}`);
        await context.close();
    });

    // M28-B15 — an `order` step with `listenAfter` is silent until Check, then
    // offers one Listen control that speaks the items in the right order, even
    // when the learner's order was wrong; Arabic tiles read right to left. An
    // `order` item without `listenAfter` behaves as before: no audio at all.
    await check("M28-B15 — an order step plays its text only once checked, in the right order", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        await page.evaluate(() => { window.__said = []; window.playArabicAudio = (src) => { window.__said.push(typeof src === "object" ? src.text : src); return true; }; });
        await page.evaluate(() => startCurriculumLesson("b1-writing-sequence"));
        await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
        const idx = await page.evaluate(() => activeLesson.steps.findIndex(s => s.type === "exercise" && s.exercise.kind === "order"));
        assert(idx > 0, "no order step in b1-writing-sequence");
        for (let i = 0; i < idx; i++) { await resolveGatedStep(page); await page.locator("#lessonNextBtn").click(); }
        const before = await page.evaluate((n) => {
            const s = activeLesson.steps[n].exercise;
            const e = Object.assign({}, s, (s.variants || {})[getEmphasis()] || s.variants.both);
            const tiles = [...document.querySelectorAll("#lessonStepBody .order-bank .order-tile")];
            return { audio: document.querySelectorAll("#lessonStepBody .audio-control").length, target: e.items.map(x => x.label),
                tiles: tiles.length, rtl: tiles.every(t => t.dir === "rtl" && t.lang === "ar") };
        }, idx);
        assert(before.tiles === before.target.length && before.tiles >= 3, `expected ${before.target.length} tiles, found ${before.tiles}`);
        assert(before.rtl, "an Arabic order tile is not lang=\"ar\" dir=\"rtl\"");
        assert(before.audio === 0, `${before.audio} audio control(s) before Check: hearing the text would give the order away`);
        // place the tiles in the wrong order (reversed), then check
        for (const label of before.target.slice().reverse()) {
            await page.locator("#lessonStepBody .order-bank .order-tile").filter({ hasText: label }).first().click();
        }
        const rowsRtl = await page.evaluate(() => [...document.querySelectorAll("#lessonStepBody .order-answer .order-tile")].every(t => t.dir === "rtl"));
        assert(rowsRtl, "a placed Arabic order row is not dir=\"rtl\"");
        await page.locator("#lessonStepBody .exercise-check").click();
        assert(await page.locator("#lessonStepBody .order-answer.wrong").count() === 1, "a reversed order was not marked wrong");
        assert(await page.locator("#lessonStepBody .audio-control").count() === 1, "no Listen control once checked");
        await page.locator("#lessonStepBody .audio-control .audio-btn").first().click();
        const said = await page.evaluate(() => window.__said.slice(-1)[0]);
        assert(said === before.target.join(" "), `the Listen control spoke "${said}", expected the right order "${before.target.join(" ")}"`);
        // without listenAfter: no audio, before or after Check
        const plain = await page.evaluate(() => {
            const host = document.createElement("div"); document.body.appendChild(host);
            let res = null;
            exerciseTypes.order.render({ kind: "order", items: [{ label: "أَوَّلًا" }, { label: "ثُمَّ" }, { label: "أَخِيرًا" }] }, host, r => { res = r; });
            const n0 = host.querySelectorAll(".audio-control").length;
            ["أَوَّلًا", "ثُمَّ", "أَخِيرًا"].forEach(l => [...host.querySelectorAll(".order-bank .order-tile")].find(b => b.textContent === l).click());
            host.querySelector(".exercise-check").click();
            const out = { n0, n1: host.querySelectorAll(".audio-control").length, correct: res && res.correct };
            host.remove();
            return out;
        });
        assert(plain.n0 === 0 && plain.n1 === 0 && plain.correct === true, `an order item without listenAfter: ${JSON.stringify(plain)}`);
        assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) during the order test — ${pageErrors.join(" | ")}`);
        await context.close();
    });

    // M28-B14 — b1-u5 stays completable under every emphasis, in its new
    // order: who and when, the future, not, the checkpoint, words that run
    // together, a conversation, a story and a report, then the unit test.
    // Every listening question there (a choice with audioText, under the
    // learner's track, and every quiz question with audioText) carries
    // `transcript`, and none shows its own sentence as the prompt. Every
    // dictation's audio is exactly its words. Every reading step shows each
    // learner at least three items, and no learner-facing text names a raw id
    // (m28b14 §5.4–§7).
    for (const pref of ["general", "quranic", "both"]) {
        await check(`M28-B14 — every b1-u5 lesson walks to completion as a "${pref}" learner`, async () => {
            const { context, page, pageErrors } = await freshPage(browser);
            await seedThenGoto(page, [["learnArabic_progress_v2", JSON.stringify({ onboarded: true, emphasis: pref })]]);
            await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
            const info = await page.evaluate(() => {
                const ids = CURRICULUM.lessons.filter(l => l.unitId === "b1-u5" && l.status === "available")
                    .sort((a, b) => a.order - b.order).map(l => l.id);
                const Ls = ids.map(id => lessons[id]).filter(Boolean);
                const reading = Ls.flatMap(L => L.steps.filter(s => s.type === "reading-practice").map(s => ({ id: L.id, s })));
                const thin = reading.map(({ id, s }) => ({ id, n: filterByEmphasis(s.items).length })).filter(x => x.n < 3);
                const flat = x => String(x || "").replace(/[\u064B-\u0652\u0670\s.،؟!]/g, "");
                const mcqs = [];
                Ls.forEach(L => L.steps.forEach((s, j) => {
                    if (s.type === "exercise" && s.exercise.kind === "choice") {
                        const e = Object.assign({}, s.exercise, (s.exercise.variants || {})[getEmphasis()] || (s.exercise.variants || {}).both || {});
                        mcqs.push({ at: `${L.id} step ${j}`, q: e });
                    }
                    if (s.type === "quiz") s.questions.forEach((q, k) => mcqs.push({ at: `${L.id} step ${j} q${k + 1}`, q }));
                }));
                const heard = mcqs.filter(m => m.q.audioText);
                const dict = [];
                Ls.forEach(L => L.steps.forEach((s, j) => {
                    if (s.type !== "exercise" || s.exercise.kind !== "build") return;
                    const e = Object.assign({}, s.exercise, (s.exercise.variants || {})[getEmphasis()] || (s.exercise.variants || {}).both || {});
                    dict.push({ at: `${L.id} step ${j}`, ok: e.dictation === true && e.unit === "word" && e.audio === e.target.join(" ") && !e.listenAfter });
                }));
                const noTranscript = heard.filter(m => m.q.transcript !== true).map(m => m.at);
                const shown = heard.filter(m => m.q.arabicPrompt && flat(m.q.arabicPrompt) === flat(m.q.audioText)).map(m => m.at);
                const rawIds = [];
                const walk = (v, key, at) => {
                    if (/^(id|objectId|objectIds|_objectId|objectives|curriculumLessonId|unitId|textId)$/.test(key)) return;
                    if (typeof v === "string") { if (/\b(gr|lex|txt):[a-z]/.test(v)) rawIds.push(`${at}: ${v.slice(0, 60)}`); }
                    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, key, at));
                    else if (v && typeof v === "object") Object.keys(v).forEach(k => walk(v[k], k, at));
                };
                Ls.forEach(L => walk(L.steps, "steps", L.id));
                const quizLen = (id) => { const L = lessons[id]; return L ? (L.steps.find(s => s.type === "quiz") || { questions: [] }).questions.length : 0; };
                return { emphasis: getEmphasis(), ids, readingSteps: reading.length, thin, rawIds, heard: heard.length, noTranscript, shown,
                    cpQuiz: quizLen("b1-listening-checkpoint"), unitQuiz: quizLen("b1-listening-unit-test"),
                    dictations: dict.length, badDictations: dict.filter(d => !d.ok).map(d => d.at) };
            });
            assert(info.emphasis === pref, `emphasis is "${info.emphasis}", expected "${pref}"`);
            const order = ["b1-dual-listening", "b1-listening-future", "b1-listening-negation", "b1-listening-checkpoint",
                "b1-listening-connected", "b1-listening-conversation", "b1-listening-story-report", "b1-listening-unit-test"];
            assert(info.ids.join(",") === order.join(","), `b1-u5 order is ${info.ids.join(", ")}, expected ${order.join(", ")}`);
            assert(info.cpQuiz === 8, `the b1-u5 checkpoint quiz has ${info.cpQuiz} questions, expected 8`);
            assert(info.unitQuiz === 12, `the b1-u5 unit test quiz has ${info.unitQuiz} questions, expected 12`);
            assert(info.dictations === 3, `expected 3 dictations in b1-u5, found ${info.dictations}`);
            assert(info.badDictations.length === 0, `b1-u5 dictations whose audio is not their words: ${info.badDictations.join(", ")}`);
            assert(info.readingSteps >= 3, `expected at least 3 reading steps in b1-u5, found ${info.readingSteps}`);
            assert(info.thin.length === 0, `reading steps with fewer than 3 items for "${pref}": ${JSON.stringify(info.thin)}`);
            assert(info.heard >= 60, `expected at least 60 listening questions in b1-u5, found ${info.heard}`);
            assert(info.noTranscript.length === 0, `b1-u5 listening questions without transcript: ${info.noTranscript.join(", ")}`);
            assert(info.shown.length === 0, `b1-u5 listening questions that show their sentence before it is heard: ${info.shown.join(", ")}`);
            assert(info.rawIds.length === 0, `learner-facing text names a raw id: ${info.rawIds.slice(0, 4).join(" | ")}`);
            for (const id of info.ids) {
                await page.goto(APP_URL, { waitUntil: "load" });
                await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
                await page.evaluate((nid) => startCurriculumLesson(nid), id);
                await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
                await walkActiveLessonToCompletion(page, `${id} (${pref})`);
            }
            assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) walking b1-u5 as "${pref}" — ${pageErrors.join(" | ")}`);
            await context.close();
        });
    }

    // M28-B14 — a `transcript` question hides what it says until it is
    // answered, right or wrong; then the heard sentence (lang="ar" dir="rtl")
    // and its transliteration sit under the feedback, and the Listen control
    // stays. Checked on a choice exercise and on a quiz question, where the
    // next question starts with no transcript. An MCQ without `transcript`
    // shows none.
    await check("M28-B14 — a transcript question shows what was said only once it is answered", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        await page.evaluate(() => startCurriculumLesson("b1-listening-future"));
        await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
        const idx = await page.evaluate(() => activeLesson.steps.findIndex(s => s.type === "exercise" && s.exercise.kind === "choice"));
        assert(idx > 0, "no choice step in b1-listening-future");
        for (let i = 0; i < idx; i++) { await resolveGatedStep(page); await page.locator("#lessonNextBtn").click(); }
        const state = () => page.evaluate(() => {
            const body = document.getElementById("lessonStepBody");
            const t = body.querySelector(".mcq-transcript");
            const ar = t && t.querySelector(".reading-card-ar");
            const tr = t && t.querySelector(".reading-card-translit");
            const fb = body.querySelector(".quiz-feedback");
            return { n: body.querySelectorAll(".mcq-transcript").length, text: body.textContent, ar: ar && ar.textContent, lang: ar && ar.lang, dir: ar && ar.dir,
                tr: tr && tr.textContent, afterFeedback: !!(t && fb && fb.nextElementSibling === t), audio: body.querySelectorAll(".audio-control").length };
        });
        const ex = await page.evaluate((n) => { const s = activeLesson.steps[n].exercise; const e = Object.assign({}, s, (s.variants || {})[getEmphasis()] || s.variants.both);
            return { audioText: e.audioText, translit: e.translit, transcript: e.transcript, wrong: e.options.find(o => !o.correct).label }; }, idx);
        assert(ex.transcript === true && ex.audioText, `the first b1-listening-future choice has no transcript: ${JSON.stringify(ex)}`);
        const before = await state();
        assert(before.n === 0, "a transcript is on screen before the question is answered");
        assert(!before.text.includes(ex.audioText), "the heard sentence is on screen before the question is answered");
        assert(before.audio === 1, `expected one Listen control before answering, found ${before.audio}`);
        await page.locator("#lessonStepBody .quiz-opt").filter({ hasText: ex.wrong }).first().click();
        const after = await state();
        assert(after.n === 1, `expected one transcript after a wrong answer, found ${after.n}`);
        assert(after.ar === ex.audioText && after.lang === "ar" && after.dir === "rtl", `the transcript shows "${after.ar}" (lang ${after.lang}, dir ${after.dir}), expected "${ex.audioText}"`);
        assert(after.tr === ex.translit, `the transcript's transliteration is "${after.tr}", expected "${ex.translit}"`);
        assert(after.afterFeedback, "the transcript is not right under the feedback");
        assert(after.audio === 1, `expected the Listen control to stay after answering, found ${after.audio}`);
        // a quiz question: the same, and the next question starts without one
        const qIdx = await page.evaluate(() => activeLesson.steps.findIndex(s => s.type === "quiz"));
        for (let i = idx; i < qIdx; i++) { await resolveGatedStep(page); await page.locator("#lessonNextBtn").click(); }
        const qs = await page.evaluate((i) => activeLesson.steps[i].questions.map(q => ({ audioText: q.audioText, correct: q.options.find(o => o.correct).label })), qIdx);
        const q0 = await state();
        assert(q0.n === 0 && !q0.text.includes(qs[0].audioText), "a quiz question shows its sentence before it is answered");
        await page.evaluate((label) => [...document.querySelectorAll("#lessonStepBody .quiz-opt")].find(b => b.textContent === label).click(), qs[0].correct);
        const q1 = await state();
        assert(q1.n === 1 && q1.ar === qs[0].audioText, `after a quiz answer the transcript shows "${q1.ar}", expected "${qs[0].audioText}"`);
        await page.locator("#lessonStepBody button.next-btn").click();
        const q2 = await state();
        assert(q2.n === 0 && !q2.text.includes(qs[1].audioText), "the next quiz question starts with a transcript on screen");
        // an MCQ without `transcript`: none, before or after
        const plain = await page.evaluate(() => {
            const host = document.createElement("div"); document.body.appendChild(host);
            renderMCQ(host, { audioText: "أَذْهَبُ إِلَى السُّوقِ", prompt: "What did you hear?", options: [{ label: "I go to the market.", correct: true }, { label: "I went to the market.", correct: false }] }, () => {});
            const n0 = host.querySelectorAll(".mcq-transcript").length;
            host.querySelector(".quiz-opt").click();
            const out = { n0, n1: host.querySelectorAll(".mcq-transcript").length };
            host.remove();
            return out;
        });
        assert(plain.n0 === 0 && plain.n1 === 0, `an MCQ without transcript showed one: ${JSON.stringify(plain)}`);
        assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) during the transcript test — ${pageErrors.join(" | ")}`);
        await context.close();
    });

    // M28-B8.2 — a question heard in parts (`audioParts`, m28b8 §6.2) gets
    // the sequence control, not the single Listen control. With
    // playArabicAudio() stubbed to record calls: ▶ Play all plays every part
    // in order, one call per part, each started from the last one's onend;
    // 🐢 Slower plays them all at the slow rate; a part's own button plays that
    // part alone; the status line names the part that is playing; ■ Stop ends
    // the sequence, so a late onend plays nothing more, and so does a control
    // taken off the page. Nothing of the piece is on screen before the answer;
    // after it, the transcript shows every part, each its own paragraph. A
    // question with audioText still gets the plain control.
    await check("M28-B8.2 — a broadcast plays part by part: Play all, one part, Slower and Stop", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const r = await page.evaluate(() => {
            const parts = ["هُنَا إِذَاعَةُ الْمَدِينَةِ، وَهَذِهِ نَشْرَةُ الْأَخْبَارِ.", "وَفِي أَخْبَارِ الطَّقْسِ، يُتَوَقَّعُ مَطَرٌ غَزِيرٌ غَدًا.", "وَهَذِهِ نِهَايَةُ النَّشْرَةِ."];
            const said = [], pending = [];
            let auto = true;
            window.playArabicAudio = (src, o) => {
                said.push({ text: typeof src === "object" ? src.text : src, rate: o && o.rate });
                if (auto) { if (o && o.onend) o.onend(); } else pending.push(o);
                return true;
            };
            const host = document.createElement("div"); document.body.appendChild(host);
            renderMCQ(host, { audioParts: parts, transcript: true, prompt: "How many items?",
                options: [{ label: "One", correct: true }, { label: "Two", correct: false }] }, () => {});
            const q = sel => host.querySelector(sel);
            const status = () => q(".audio-seq-status").textContent;
            const out = {};
            out.controls = host.querySelectorAll(".audio-control").length;
            out.sequences = host.querySelectorAll(".audio-sequence").length;
            out.partBtns = [...host.querySelectorAll(".audio-seq-part")].map(b => b.getAttribute("aria-label"));
            out.status0 = status();
            out.stopHidden0 = q(".audio-seq-stop").hidden;
            out.shownBefore = parts.some(p => host.textContent.includes(p)) || !!q(".mcq-transcript");
            const btns = [...host.querySelectorAll(".audio-sequence > .audio-btn")];
            const playAll = btns[0], slower = btns[1], stop = q(".audio-seq-stop");
            playAll.click();
            out.all = said.splice(0).map(x => x.text);
            out.statusAfter = status();
            out.idleAfter = !playAll.disabled && stop.hidden;
            slower.click();
            out.slow = said.splice(0).map(x => x.rate);
            host.querySelectorAll(".audio-seq-part")[1].click();
            out.one = said.splice(0).map(x => x.text);
            // a sequence that waits on each part's onend, then is stopped
            auto = false;
            playAll.click();
            out.p1 = said.map(x => x.text);
            out.status1 = status();
            out.busy1 = playAll.disabled && !stop.hidden && host.querySelectorAll(".audio-seq-part")[0].classList.contains("audio-btn-playing");
            pending.shift().onend();
            out.p2 = said.map(x => x.text);
            out.status2 = status();
            stop.click();
            out.statusStopped = status();
            out.idleStopped = !playAll.disabled && stop.hidden;
            pending.shift().onend();
            out.afterStop = said.splice(0).map(x => x.text);
            // a control taken off the page plays nothing more
            playAll.click();
            const n0 = said.length;
            host.remove();
            pending.shift().onend();
            out.afterRemove = said.length - n0;
            // answer: the transcript shows every part
            document.body.appendChild(host);
            host.querySelectorAll(".quiz-opt")[1].click();
            const t = q(".mcq-transcript");
            out.transcript = t ? [...t.querySelectorAll(".mcq-transcript-part")].map(e => ({ text: e.textContent, lang: e.lang, dir: e.dir })) : null;
            host.remove();
            // an audioText question keeps the plain control
            const h2 = document.createElement("div"); document.body.appendChild(h2);
            renderMCQ(h2, { audioText: parts[0], prompt: "What did you hear?", options: [{ label: "A", correct: true }, { label: "B", correct: false }] }, () => {});
            out.plain = { controls: h2.querySelectorAll(".audio-control").length, sequences: h2.querySelectorAll(".audio-sequence").length };
            h2.remove();
            out.parts = parts;
            return out;
        });
        assert(r.controls === 1 && r.sequences === 1, `expected one sequence control and no other, found ${r.controls} controls (${r.sequences} sequences)`);
        assert(r.partBtns.join("|") === "Hear part 1 of 3|Hear part 2 of 3|Hear part 3 of 3", `part buttons: ${r.partBtns.join(", ")}`);
        assert(r.status0 === "3 parts" && r.stopHidden0, `before playing, the status reads "${r.status0}" and Stop is ${r.stopHidden0 ? "hidden" : "shown"}`);
        assert(!r.shownBefore, "the piece is on screen before the question is answered");
        assert(r.all.join("|") === r.parts.join("|"), `Play all played ${JSON.stringify(r.all)}`);
        assert(r.statusAfter === "3 parts" && r.idleAfter, `after the last part the status reads "${r.statusAfter}", and the control is ${r.idleAfter ? "" : "not "}idle`);
        assert(r.slow.length === 3 && r.slow.every(x => x === 0.55), `Slower played at ${JSON.stringify(r.slow)}`);
        assert(r.one.length === 1 && r.one[0] === r.parts[1], `part 2's button played ${JSON.stringify(r.one)}`);
        assert(r.p1.length === 1 && r.status1 === "Part 1 of 3" && r.busy1, `while part 1 plays: ${JSON.stringify({ said: r.p1, status: r.status1, busy: r.busy1 })}`);
        assert(r.p2.length === 2 && r.p2[1] === r.parts[1] && r.status2 === "Part 2 of 3", `part 1's onend started ${JSON.stringify(r.p2)}, status "${r.status2}"`);
        assert(r.statusStopped === "Stopped" && r.idleStopped, `after Stop the status reads "${r.statusStopped}"`);
        assert(r.afterStop.length === 2, `after Stop, a late onend played more: ${JSON.stringify(r.afterStop)}`);
        assert(r.afterRemove === 0, `a control taken off the page played ${r.afterRemove} more part(s)`);
        assert(r.transcript && r.transcript.length === 3 && r.transcript.every((x, i) => x.text === r.parts[i] && x.lang === "ar" && x.dir === "rtl"),
            `the transcript after answering: ${JSON.stringify(r.transcript)}`);
        assert(r.plain.controls === 1 && r.plain.sequences === 0, `an audioText question got ${JSON.stringify(r.plain)}`);
        assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) — ${pageErrors.join(" | ")}`);
        await context.close();
    });

    // M28-B14 — a sentence dictation (`dictation: true`) offers its sentence
    // to hear before it is checked, labelled "Hear the sentence", above the
    // tiles; its prompt and hint don't show the sentence; built in order it is
    // accepted, and no second Listen control appears after Check.
    await check("M28-B14 — a dictation is heard before it is checked, and its words are not shown", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        await page.evaluate(() => { window.__said = []; window.playArabicAudio = (src) => { window.__said.push(typeof src === "object" ? src.text : src); return true; }; });
        await page.evaluate(() => startCurriculumLesson("b1-listening-connected"));
        await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
        const bi = await page.evaluate(() => activeLesson.steps.findIndex(s => s.type === "exercise" && s.exercise.kind === "build"));
        assert(bi > 0, "no build step in b1-listening-connected");
        for (let i = 0; i < bi; i++) { await resolveGatedStep(page); await page.locator("#lessonNextBtn").click(); }
        const ex = await page.evaluate((n) => { const s = activeLesson.steps[n].exercise; const e = Object.assign({}, s, (s.variants || {})[getEmphasis()] || s.variants.both);
            return { dictation: e.dictation, audio: e.audio, target: e.target }; }, bi);
        assert(ex.dictation === true && ex.audio === ex.target.join(" "), `the b1-listening-connected build is not a dictation: ${JSON.stringify(ex)}`);
        const before = await page.evaluate(() => {
            const body = document.getElementById("lessonStepBody");
            const ctl = body.querySelector(".audio-control"), bank = body.querySelector(".tile-bank"), btn = ctl && ctl.querySelector(".audio-btn");
            return { n: body.querySelectorAll(".audio-control").length, label: btn && btn.getAttribute("aria-label"),
                aboveTiles: !!(ctl && bank && (ctl.compareDocumentPosition(bank) & Node.DOCUMENT_POSITION_FOLLOWING)),
                text: [...body.querySelectorAll(".exercise-prompt, .exercise-hint")].map(x => x.textContent).join(" ") };
        });
        assert(before.n === 1, `expected one Listen control before Check, found ${before.n}`);
        assert(before.label === "Hear the sentence", `the dictation's Listen control is labelled "${before.label}"`);
        assert(before.aboveTiles, "the dictation's Listen control is not above its tiles");
        assert(!before.text.includes(ex.audio), "the dictation's prompt or hint shows its sentence");
        await page.locator("#lessonStepBody .audio-control .audio-btn").first().click();
        const said = await page.evaluate(() => window.__said.slice(-1)[0]);
        assert(said === ex.audio, `the dictation spoke "${said}", expected "${ex.audio}"`);
        for (const w of ex.target) await page.locator("#lessonStepBody .tile-bank .tile").filter({ hasText: new RegExp("^" + w + "$") }).first().click();
        await page.locator("#lessonStepBody .exercise-check").click();
        assert(await page.locator("#lessonStepBody .build-answer.right").count() === 1, "the dictation built in target order was not accepted");
        assert(await page.locator("#lessonStepBody .audio-control").count() === 1, "a dictation added a second Listen control after Check");
        assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) during the dictation test — ${pageErrors.join(" | ")}`);
        await context.close();
    });

    // M28-B9 — the first authored quiz step: a b1-u1 lesson check shows its
    // score, frees Next only after the last question, and logs every answer
    // against the grammar object its question names.
    await check("M28-B9 — a b1-u1 lesson check scores itself and logs each answer against its object", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        await page.evaluate(() => startCurriculumLesson("b1-derived-forms-ii"));
        await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
        const quizIdx = await page.evaluate(() => activeLesson.steps.findIndex(s => s.type === "quiz"));
        assert(quizIdx > 0, "no quiz step in b1-derived-forms-ii");
        for (let i = 0; i < quizIdx; i++) { await resolveGatedStep(page); await page.locator("#lessonNextBtn").click(); }
        const before = await page.evaluate(() => (progress.interactionLog || []).length);
        const qs = await page.evaluate((i) => activeLesson.steps[i].questions.map(q => ({ label: q.options.find(o => o.correct).label, objectId: q._objectId })), quizIdx);
        for (let k = 0; k < qs.length; k++) {
            if (k === qs.length - 1) assert(await page.locator("#lessonNextBtn").isDisabled(), "Next is enabled before the last quiz question is answered");
            await page.evaluate((label) => [...document.querySelectorAll("#lessonStepBody .quiz-opt")].find(b => b.textContent === label).click(), qs[k].label);
            if (k < qs.length - 1) await page.locator("#lessonStepBody button.next-btn").click();
        }
        const out = await page.evaluate((b) => ({
            summary: (document.querySelector("#lessonStepBody .lesson-quiz-summary") || {}).textContent || "",
            events: (progress.interactionLog || []).slice(b).map(e => ({ objectId: e.objectId, correct: e.correct, itemType: e.itemType })),
            nextEnabled: !document.getElementById("lessonNextBtn").disabled,
        }), before);
        assert(out.summary === `You got ${qs.length} / ${qs.length} correct.`, `summary was "${out.summary}"`);
        assert(out.events.length === qs.length, `expected ${qs.length} logged answers, got ${JSON.stringify(out.events)}`);
        out.events.forEach((e, k) => assert(e.objectId === qs[k].objectId && e.objectId && e.correct === true && e.itemType === "choice",
            `answer ${k} logged as ${JSON.stringify(e)}, expected ${qs[k].objectId}, correct`));
        assert(out.nextEnabled, "Next stays disabled after the last quiz question");
        assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) during the lesson-check test — ${pageErrors.join(" | ")}`);
        await context.close();
    });

    // Lesson MCQs show their options in a random order: renderMCQ shuffles a
    // copy once per render, because most lessons write the right answer first.
    // Through each lesson caller (a practice-choice step, a quiz question, a
    // choice exercise with variants), one question whose right answer is
    // written first is rendered 24 times. Its right option must sit somewhere
    // other than index 0 at least once (all 24 at index 0 by chance: 1 in
    // 3^24), every render shows the same labels, and the lesson data keeps its
    // written order. Clicking the right label still grades it correct and logs
    // a correct answer. A wrong label grades wrong and marks the right button.
    // A config with `fixedOrder: true` keeps the written order.
    await check("MCQ options show in a random order; the right label still grades correct", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const cases = [
            { lesson: "a1-grammar-function-words", type: "practice-choice" },
            { lesson: "b1-derived-forms-checkpoint", type: "quiz" },
            { lesson: "a1-dual-demonstratives", type: "choice" },
        ];
        for (const c of cases) {
            const r = await page.evaluate(({ lesson, type }) => {
                startCurriculumLesson(lesson);
                const idx = activeLesson.steps.findIndex(s => type === "choice" ? (s.type === "exercise" && s.exercise.kind === "choice") : s.type === type);
                if (idx < 0) return { err: `no ${type} step` };
                const step = activeLesson.steps[idx];
                const written = () => {
                    if (type === "practice-choice") return step.options;
                    if (type === "quiz") return step.questions[0].options;
                    const v = step.exercise.variants || {};
                    return (v[getEmphasis()] || v.both || Object.values(v)[0] || step.exercise).options || step.exercise.options;
                };
                const labels0 = written().map(o => o.label);
                const right = written().find(o => o.correct).label;
                const wrong = written().find(o => !o.correct).label;
                const sorted = labels0.slice().sort().join("|");
                const buttons = () => [...document.querySelectorAll("#lessonStepBody .quiz-opt")];
                lessonStepIndex = idx;
                const at = [];
                let sameSet = true;
                for (let n = 0; n < 24; n++) {
                    renderLessonStep();
                    const shown = buttons().map(b => b.textContent);
                    if (shown.slice().sort().join("|") !== sorted) sameSet = false;
                    at.push(shown.indexOf(right));
                }
                const kept = written().map(o => o.label).join("|") === labels0.join("|");
                const grade = (label) => {
                    const n0 = (progress.interactionLog || []).length;
                    buttons().find(b => b.textContent === label).click();
                    const fb = document.querySelector("#lessonStepBody .quiz-feedback");
                    const ev = (progress.interactionLog || []).slice(n0);
                    return {
                        fb: fb.classList.contains("correct") ? "correct" : fb.classList.contains("wrong") ? "wrong" : "none",
                        marked: buttons().filter(b => b.classList.contains("correct")).map(b => b.textContent),
                        disabled: buttons().every(b => b.disabled),
                        events: ev.map(e => ({ correct: e.correct, itemType: e.itemType })),
                    };
                };
                const onRight = grade(right);
                renderLessonStep();
                const onWrong = grade(wrong);
                return { labels0, right, at, sameSet, kept, onRight, onWrong };
            }, c);
            const where = `${c.lesson} (${c.type})`;
            assert(!r.err, `${where}: ${r.err}`);
            assert(r.labels0[0] === r.right, `${where}: the right answer is not written first, so this case tests nothing: ${JSON.stringify(r.labels0)}`);
            assert(r.sameSet, `${where}: a render showed a different set of labels from ${JSON.stringify(r.labels0)}`);
            assert(r.at.every(i => i >= 0), `${where}: the right label was missing from a render: ${JSON.stringify(r.at)}`);
            assert(r.at.some(i => i !== 0), `${where}: the right option was first in all ${r.at.length} renders`);
            assert(r.kept, `${where}: rendering changed the lesson data's option order`);
            assert(r.onRight.fb === "correct" && r.onRight.marked.join("|") === r.right && r.onRight.disabled,
                `${where}: clicking the right label: ${JSON.stringify(r.onRight)}`);
            assert(r.onRight.events.length === 1 && r.onRight.events[0].correct === true && r.onRight.events[0].itemType === "choice",
                `${where}: the right answer logged ${JSON.stringify(r.onRight.events)}`);
            assert(r.onWrong.fb === "wrong" && r.onWrong.marked.join("|") === r.right && r.onWrong.disabled,
                `${where}: clicking a wrong label: ${JSON.stringify(r.onWrong)}`);
            assert(r.onWrong.events.length === 1 && r.onWrong.events[0].correct === false,
                `${where}: the wrong answer logged ${JSON.stringify(r.onWrong.events)}`);
        }
        const fixed = await page.evaluate(() => {
            const options = [{ label: "one", correct: true }, { label: "two" }, { label: "three" }, { label: "four" }];
            const host = document.createElement("div"); document.body.appendChild(host);
            const orders = [];
            for (let n = 0; n < 12; n++) {
                renderMCQ(host, { prompt: "Which?", fixedOrder: true, options }, () => {});
                orders.push([...host.querySelectorAll(".quiz-opt")].map(b => b.textContent).join("|"));
            }
            host.remove();
            return orders;
        });
        assert(fixed.every(o => o === "one|two|three|four"), `fixedOrder: true changed the order: ${JSON.stringify(fixed)}`);
        assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) during the option-order test — ${pageErrors.join(" | ")}`);
        await context.close();
    });

    // M28-B9 / M28-B10 — learners at every level are still finding their ears:
    // every Arabic prompt in every lesson (content/lessons, the inline catalog
    // and the lessons generateLessonSteps() builds) can be heard. Checked two
    // ways: every step's data, under every emphasis, carries its audio field;
    // and b1-u1's present-tense lesson rendered end to end plays what it
    // should, with playArabicAudio() stubbed to record calls. The exceptions
    // are hand-audited and listed by name (m28b10_audio_every_unit_scope.md
    // §4): a step whose audio would answer it ("How is this read?") stays
    // silent. A stale entry, one that no longer silences anything, fails too.
    await check("M28-B10 — every Arabic prompt in every unit can be heard, bar the listed exceptions", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const r = await page.evaluate(() => {
            const SILENT_BY_DESIGN = {
                // whole lessons: every question is "How is this read?"
                "harakat-intro": "names a vowel mark's sound",
                "syllables-1": "names a syllable's sound",
                "syllables-intro": "names a syllable's sound or transliteration",
                "unvowelled-reading": "reads a sentence with its marks stripped",
                // single steps
                // M28-B13 — b1-u4: every prompt is bare text, and hearing it
                // first would give the vowels away. Its reading items carry
                // `vowelled` and are heard only after the reveal (checked below).
                "b1-dual-unvowelled-reading": "bare text: hearing it would give the vowels away",
                "b1-unvowelled-patterns": "bare text: hearing it would give the vowels away",
                "b1-unvowelled-one-spelling": "bare text: hearing it would give the vowels away",
                "b1-unvowelled-checkpoint": "bare text: hearing it would give the vowels away",
                "b1-unvowelled-print": "bare text: hearing it would give the vowels away",
                "b1-unvowelled-aloud": "bare text: hearing it would give the vowels away",
                "b1-unvowelled-real-texts": "bare text: hearing it would give the vowels away",
                "b1-unvowelled-unit-test": "bare text: hearing it would give the vowels away",
                // M28-B8.1 — b2-u4 reads the news bare, as print gives it: its
                // news prompts are silent like b1-u4's, its reading items are
                // heard after the reveal, and its verses keep their audio.
                "b2-news-headlines": "bare text: hearing it would give the vowels away",
                "b2-news-lead": "bare text: hearing it would give the vowels away",
                "b2-news-who-said": "bare text: hearing it would give the vowels away",
                "b2-news-checkpoint": "bare text: hearing it would give the vowels away",
                "b2-news-fact-comment": "bare text: hearing it would give the vowels away",
                "b2-news-argument": "bare text: hearing it would give the vowels away",
                "b2-news-whole-texts": "bare text: hearing it would give the vowels away",
                "b2-news-unit-test": "bare text: hearing it would give the vowels away",
                "grammar-intro:11": "ash-shams would answer what happens to ل",
                "a2-dates:0": "a voice says ١ as the cardinal, not the date ordinal",
                "a2-telling-time:0": "a voice reads clock digits, not the taught phrase",
                "a2-prices:0": "currency signs read unpredictably",
            };
            const ar = s => /[\u0600-\u06FF]/.test(s || "");
            const gaps = [], used = new Set();
            const stepsOf = [];
            Object.keys(lessons).forEach(id => stepsOf.push([id, lessons[id].steps || []]));
            CURRICULUM.lessons.filter(n => n.source === "generate").forEach(n => stepsOf.push([n.id, generateLessonSteps(n)]));
            const fromContent = new Set((CONTENT.lessons || []).map(l => l.id));
            stepsOf.forEach(([id, steps]) => {
                steps.forEach((s, i) => {
                    const at = `${id} step ${i}`;
                    const key = SILENT_BY_DESIGN[id] ? id : SILENT_BY_DESIGN[`${id}:${i}`] ? `${id}:${i}` : null;
                    const miss = msg => { if (key) used.add(key); else gaps.push(msg); };
                    // M28-B8.2 — a question heard in parts (`audioParts`) can be heard too
                    const mcq = (q, w) => { if ((ar(q.arabicPrompt) || (q.options || []).some(o => ar(o.label))) && !q.audioText && !(q.audioParts || []).length) miss(`${w}: no audioText`); };
                    if (s.type === "explain" && (s.previewSymbols || []).some(ar) && !s.previewAudio) miss(`${at}: symbols without previewAudio`);
                    if (s.type === "practice-choice") mcq(s, at);
                    if (s.type === "quiz") s.questions.forEach((q, k) => mcq(q, `${at} q${k + 1}`));
                    if (s.type !== "exercise") return;
                    const ex = s.exercise;
                    const forms = ex.variants ? Object.keys(ex.variants).map(k => [k, Object.assign({}, ex, ex.variants[k])]) : [["-", ex]];
                    forms.forEach(([k, e]) => {
                        const w = `${at} (${k})`;
                        if (e.kind === "choice") mcq(e, w);
                        // a spelling build is dictation (audio first); a word-order
                        // build plays its sentence only once checked, or the audio
                        // would give the order away — unless it is a sentence
                        // dictation (M28-B14), where hearing it first is the task
                        if (e.kind === "build" && e.unit === "word" && !e.dictation && (!e.listenAfter || e.audio)) miss(`${w}: word-order build needs listenAfter and no audio`);
                        if (e.kind === "build" && e.unit === "word" && e.dictation && !e.audio) miss(`${w}: dictation without audio`);
                        if (e.kind === "build" && e.unit !== "word" && !e.audio) miss(`${w}: spelling build without audio`);
                        if (e.kind === "match" && !e.speakTiles) miss(`${w}: match without speakTiles`);
                        if (e.kind === "cloze" && !e.listenAfter) miss(`${w}: cloze without listenAfter`);
                        // M28-B15 — putting Arabic in order plays the text only
                        // once checked, like a word-order build
                        if (e.kind === "order" && (e.items || []).some(it => ar(it && it.label)) && !e.listenAfter) miss(`${w}: Arabic order without listenAfter`);
                        // M28-B16 — a label's sentence can be heard from the start,
                        // and what plays is the sentence itself, without its mark
                        if (e.kind === "label") {
                            const plain = String(e.sentenceHtml || "").replace(/<[^>]*>/g, "");
                            if (ar(plain) && !e.audioText) miss(`${w}: Arabic label without audioText`);
                            else if (e.audioText && e.audioText !== plain) miss(`${w}: label audioText is not its sentence`);
                        }
                    });
                });
            });
            const stale = Object.keys(SILENT_BY_DESIGN).filter(k => !used.has(k));
            return { gaps, stale, n: stepsOf.length, fromContent: stepsOf.filter(([id]) => fromContent.has(id)).length, generated: CURRICULUM.lessons.filter(n => n.source === "generate").length };
        });
        assert(r.fromContent >= 73 && r.generated >= 18, `covered ${r.fromContent} content lessons and ${r.generated} generated ones — fewer than expected`);
        assert(r.gaps.length === 0, `silent Arabic prompts: ${r.gaps.slice(0, 8).join(" | ")}${r.gaps.length > 8 ? ` (+${r.gaps.length - 8})` : ""}`);
        assert(r.stale.length === 0, `allow-list entries that silence nothing (remove them): ${r.stale.join(", ")}`);

        // Render the present-tense lesson as a general learner and listen in.
        await page.evaluate(() => { window.__said = []; window.playArabicAudio = (src) => { window.__said.push(typeof src === "object" ? src.text : src); return true; }; });
        await page.evaluate(() => startCurriculumLesson("b1-derived-forms-present"));
        await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
        const sym = await page.evaluate(() => ({ n: document.querySelectorAll("#lessonStepBody .lesson-symbol-btn").length, want: activeLesson.steps[0].previewSymbols.length }));
        assert(sym.n === sym.want && sym.n > 0, `explain shows ${sym.n} tappable symbols, expected ${sym.want}`);
        await page.locator("#lessonStepBody .lesson-symbol-btn").first().click();
        const first = await page.evaluate(() => window.__said.slice(-1)[0]);
        assert(first === await page.evaluate(() => activeLesson.steps[0].previewSymbols[0]), `tapping the first symbol spoke "${first}"`);
        const kinds = await page.evaluate(() => activeLesson.steps.map(s => s.type === "exercise" ? s.exercise.kind : s.type));
        for (let i = 0; i < kinds.length - 1; i++) {
            await page.locator("#lessonNextBtn").click();
            const k = kinds[i + 1];
            if (k === "choice" || k === "build") {
                assert(await page.locator("#lessonStepBody .audio-control").count() === 1, `step ${i + 2} (${k}) has no Listen control`);
            }
            if (k === "cloze") {
                assert(await page.locator("#lessonStepBody .audio-control").count() === 0, "the cloze offers its sentence before it is answered");
                const ans = await page.evaluate(n => { const s = activeLesson.steps[n]; return (s.exercise.variants[getEmphasis()] || s.exercise.variants.both).answer; }, i + 1);
                await page.locator("#lessonStepBody .tile-bank .tile").filter({ hasText: new RegExp("^" + ans + "$") }).first().click();
                assert(await page.locator("#lessonStepBody .audio-control").count() === 1, "the cloze offers no sentence once answered");
            }
            if (i + 1 < kinds.length - 1) await resolveGatedStep(page);
        }
        // A match tile speaks as it is tapped.
        await page.evaluate(() => startCurriculumLesson("b1-derived-forms-vi"));
        const mi = await page.evaluate(() => activeLesson.steps.findIndex(s => s.type === "exercise" && s.exercise.kind === "match"));
        for (let i = 0; i < mi; i++) { await resolveGatedStep(page); await page.locator("#lessonNextBtn").click(); }
        const tile = page.locator("#lessonStepBody .match-tile.ar").first();
        const tileText = await tile.textContent();
        await tile.click();
        assert(await page.evaluate(() => window.__said.slice(-1)[0]) === tileText, `tapping the match tile ${tileText} spoke nothing`);
        assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) — ${pageErrors.join(" | ")}`);
        await context.close();
    });

    // M28-B10 — the surfaces the all-units pass added, rendered with
    // playArabicAudio() stubbed: a word-order build stays silent until it is
    // checked, then plays the sentence; a preview symbol that pairs forms with
    // "/" is spoken with a pause, never the slash; a generated vocabulary
    // lesson's preview, quiz and spelling step can all be heard.
    await check("M28-B10 — a word-order build speaks only once checked; previews and generated lessons can be heard", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        await page.evaluate(() => { window.__said = []; window.playArabicAudio = (src) => { window.__said.push(typeof src === "object" ? src.text : src); return true; }; });
        const said = () => page.evaluate(() => window.__said.slice(-1)[0]);

        // a1-dual-demonstratives: tap a preview word, then the sentence builder.
        await page.evaluate(() => startCurriculumLesson("a1-dual-demonstratives"));
        await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
        await page.locator("#lessonStepBody .lesson-symbol-btn").first().click();
        assert(await said() === "هَذَا", `tapping the first preview word spoke "${await said()}"`);
        const bi = await page.evaluate(() => activeLesson.steps.findIndex(s => s.type === "exercise" && s.exercise.kind === "build"));
        for (let i = 0; i < bi; i++) { await resolveGatedStep(page); await page.locator("#lessonNextBtn").click(); }
        assert(await page.locator("#lessonStepBody .audio-control").count() === 0, "the sentence builder offers its sentence before it is checked");
        const target = await page.evaluate(n => activeLesson.steps[n].exercise.target, bi);
        for (const w of target) await page.locator("#lessonStepBody .tile-bank .tile").filter({ hasText: new RegExp("^" + w + "$") }).first().click();
        await page.locator("#lessonStepBody .exercise-check").click();
        assert(await page.locator("#lessonStepBody .build-answer.right").count() === 1, "the sentence built in target order was not accepted");
        assert(await page.locator("#lessonStepBody .audio-control").count() === 1, "the sentence builder offers no sentence once checked");
        await page.locator("#lessonStepBody .audio-control .audio-btn").first().click();
        assert(await said() === target.join(" "), `the checked sentence spoke "${await said()}"`);

        // b2-mudari-mood-first-look: "أَنْ / لَنْ" is spoken "أَنْ، لَنْ".
        await page.evaluate(() => startCurriculumLesson("b2-mudari-mood-first-look"));
        await page.locator("#lessonStepBody .lesson-symbol-btn").first().click();
        assert(await said() === "أَنْ، لَنْ", `the paired preview spoke "${await said()}"`);

        // a1-colours (generated): preview buttons, then every choice / quiz /
        // build step on the way through shows a Listen control.
        await page.evaluate(() => startCurriculumLesson("a1-colours"));
        const sym = await page.evaluate(() => ({ n: document.querySelectorAll("#lessonStepBody .lesson-symbol-btn").length, want: activeLesson.steps[0].previewSymbols.length }));
        assert(sym.n === sym.want && sym.n > 0, `generated preview shows ${sym.n} tappable words, expected ${sym.want}`);
        const kinds = await page.evaluate(() => activeLesson.steps.map(s => s.type === "exercise" ? s.exercise.kind : s.type));
        const heard = [];
        for (let i = 1; i < kinds.length - 1; i++) {
            await resolveGatedStep(page);
            await page.locator("#lessonNextBtn").click();
            const k = kinds[i];
            if (k === "quiz" || k === "build") {
                assert(await page.locator("#lessonStepBody .audio-control").count() >= 1, `generated step ${i} (${k}) has no Listen control`);
                heard.push(k);
            }
            if (k === "match") {
                const tile = page.locator("#lessonStepBody .match-tile.ar").first();
                const t = await tile.textContent();
                await tile.click();
                assert(await said() === t, `generated match tile ${t} spoke "${await said()}"`);
                await tile.click();   // deselect, so the solver starts clean
                heard.push(k);
            }
        }
        assert(["quiz", "match", "build"].every(k => heard.includes(k)), `generated lesson walk heard only: ${heard.join(", ")}`);
        assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) — ${pageErrors.join(" | ")}`);
        await context.close();
    });

    // An explain step's preview row (previewSymbols, tappable or plain) wraps
    // on a phone instead of squeezing: no two symbols' glyphs overlap, no
    // symbol is narrower than its own text, and none leaves the row or widens
    // the page. Every such step is rendered: content/lessons, the inline
    // catalog and the lessons generateLessonSteps() builds. Glyphs are
    // measured with a Range over each symbol's text, since a squeezed button's
    // box can sit clear of its neighbour while its text runs into it.
    for (const width of [320, 375, 390]) {
        await check(`lesson preview rows wrap without overlap at ${width}px (every previewSymbols step)`, async () => {
            const { context, page, pageErrors } = await freshPage(browser);
            await page.setViewportSize({ width, height: 900 });
            await gotoApp(page);
            await page.evaluate(() => document.fonts.ready);
            const r = await page.evaluate(() => {
                const targets = [];
                Object.keys(lessons).forEach(id => lessons[id].steps.forEach((s, i) => { if (s.previewSymbols) targets.push({ id, i, gen: false }); }));
                for (const [id, node] of CURRICULUM_LESSON_BY_ID) {
                    if (node.source !== "generate") continue;
                    generateLessonSteps(node).forEach((s, i) => { if ((s.previewSymbols || []).length) targets.push({ id, i, gen: true }); });
                }
                const bad = [];
                for (const t of targets) {
                    if (t.gen) startCurriculumLesson(t.id); else startLesson(t.id);
                    lessonStepIndex = t.i;
                    renderLessonStep();
                    const at = `${t.id} step ${t.i}`;
                    const row = document.querySelector("#lessonStepBody .lesson-symbol-row");
                    if (!row) { bad.push(`${at}: no preview row rendered`); continue; }
                    const rowBox = row.getBoundingClientRect();
                    const syms = [...row.children].map(el => {
                        const range = document.createRange();
                        range.selectNodeContents(el);
                        return { text: el.textContent, g: range.getBoundingClientRect(), b: el.getBoundingClientRect() };
                    });
                    syms.forEach((a, x) => {
                        if (a.g.left < a.b.left - 1 || a.g.right > a.b.right + 1) bad.push(`${at}: ${a.text} is narrower than its text`);
                        if (a.b.left < rowBox.left - 1 || a.b.right > rowBox.right + 1) bad.push(`${at}: ${a.text} leaves the row`);
                        syms.slice(x + 1).forEach(c => {
                            const h = Math.min(a.g.right, c.g.right) - Math.max(a.g.left, c.g.left);
                            const v = Math.min(a.g.bottom, c.g.bottom) - Math.max(a.g.top, c.g.top);
                            if (h > 2 && v > 2) bad.push(`${at}: ${a.text} and ${c.text} overlap by ${h.toFixed(1)}px`);
                        });
                    });
                    const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
                    if (overflow > 1) bad.push(`${at}: the page overflows by ${overflow}px`);
                }
                exitLesson();
                return { n: targets.length, bad };
            });
            assert(r.n > 0, "no previewSymbols steps found to measure");
            assert(r.bad.length === 0, `${r.bad.length} problem(s) in ${r.n} preview rows:\n${r.bad.slice(0, 20).join("\n")}`);
            assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) — ${pageErrors.join(" | ")}`);
            await context.close();
        });
    }

    // M28-B9 — review is where these words come back, so word and sentence
    // cards carry their audio; letter cards ("How is this read?") stay silent.
    await check("M28-B9 — review cards for words and sentences can be heard; letter cards stay silent", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const r = await page.evaluate(() => {
            const bad = [];
            for (let k = 0; k < 40; k++) {
                const w = reviewItemFor("lex:ver-60");
                if (w.kind === "choice" && w.audioText !== "اِنْصَرَفَ") bad.push("word choice: " + w.audioText);
                if (w.kind === "build" && w.audio !== "اِنْصَرَفَ") bad.push("word build: " + w.audio);
            }
            const t = reviewItemFor("txt:quran-fatiha-5-form10");
            if (t.kind === "cloze" ? !t.listenAfter : t.audioText !== "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ") bad.push("text: " + JSON.stringify(t).slice(0, 120));
            const g = reviewItemFor("gr:form-vii");
            if (g.kind === "cloze" && !g.listenAfter) bad.push("grammar cloze without listenAfter");
            const l = reviewItemFor(LETTERS[1].id);
            if (l && (l.audioText || l.audio)) bad.push("letter card carries audio");
            return bad;
        });
        assert(r.length === 0, r.join(" | "));
        assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) — ${pageErrors.join(" | ")}`);
        await context.close();
    });

    // M21.6 — the label exercise type, driven end-to-end against a synthetic
    // fixture pushed into TEXTS/OBJECT_BY_ID at runtime and popped back out
    // immediately after. Never touches content/texts.json — this milestone
    // ships no real curriculum content (see m21.6_parse_label_exercise_type_scope.md).
    await check("M21.6/M21.8 — label exercise type renders and grades (role-only + role+case, incl. B2 roles)", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const outcomes = await page.evaluate(() => {
            const fixtures = [
                {
                    id: "txt:qa-fixture-label-role", kind: "text", textType: "sentence", source: "m20",
                    vowelled: "الطَّالِبُ فِي الْمَدْرَسَةِ", translit: "aṭ-ṭālibu fī al-madrasati",
                    en: "The student is at school.", level: "A2", skills: ["grammar"],
                    parse: [{ word: "الطَّالِبُ", role: "mubtada" }],
                },
                {
                    id: "txt:qa-fixture-label-case", kind: "text", textType: "sentence", source: "m20",
                    vowelled: "الطَّالِبُ فِي الْمَدْرَسَةِ", translit: "aṭ-ṭālibu fī al-madrasati",
                    en: "The student is at school.", level: "A2", skills: ["grammar"],
                    parse: [{ word: "الطَّالِبُ", role: "mubtada", case: "raf" }],
                },
                // M21.8 — a new B2 role at the role+case tier, and `ismla` at the role-only tier
                {
                    id: "txt:qa-fixture-label-hal", kind: "text", textType: "sentence", source: "m20",
                    vowelled: "جَاءَ الطَّالِبُ حَزِينًا", translit: "jāʾa aṭ-ṭālibu ḥazīnan",
                    en: "The student came sad.", level: "B2", skills: ["grammar"],
                    parse: [{ word: "حَزِينًا", role: "hal", case: "nasb" }],
                },
                {
                    id: "txt:qa-fixture-label-ismla", kind: "text", textType: "sentence", source: "m20",
                    vowelled: "لَا مَاءَ فِي الْحَقِيبَةِ", translit: "lā māʾa fī al-ḥaqībati",
                    en: "There is no water in the bag.", level: "B2", skills: ["grammar"],
                    parse: [{ word: "مَاءَ", role: "ismla" }],
                },
            ];
            return fixtures.map((fixture) => {
                TEXTS.push(fixture);
                OBJECT_BY_ID.set(fixture.id, fixture);
                try {
                    const item = exGenLabel(fixture.id);
                    if (!item) return { ok: false, reason: "exGenLabel returned null" };
                    const hasMark = item.sentenceHtml.indexOf('class="label-target"') !== -1
                        && item.sentenceHtml.indexOf(fixture.parse[0].word) !== -1;
                    const answerOpt = item.options.find(o => o.key === item.answer);
                    const host = document.createElement("div");
                    document.body.appendChild(host);
                    let resultSeen = null;
                    exerciseTypes.label.render(item, host, (res) => { resultSeen = res; });
                    const buttons = [...host.querySelectorAll(".label-option")];
                    const correctBtn = buttons.find(b => b.querySelector(".label-ar").textContent === answerOpt.ar);
                    const outcome = {
                        hasMark, optionCount: item.options.length, hasAnswerOption: !!answerOpt,
                        buttonCount: buttons.length, foundCorrectBtn: !!correctBtn,
                    };
                    if (correctBtn) correctBtn.click();
                    host.remove();
                    outcome.resultSeen = resultSeen;
                    outcome.ok = hasMark && item.options.length >= 2 && !!answerOpt
                        && buttons.length === item.options.length && !!correctBtn
                        && !!resultSeen && resultSeen.correct === true;
                    return outcome;
                } finally {
                    TEXTS.pop();
                    OBJECT_BY_ID.delete(fixture.id);
                }
            });
        });
        const fixtureNames = ["role-only", "role+case", "B2 role+case (hal)", "B2 role-only (ismla)"];
        assert(outcomes.length === fixtureNames.length, `expected ${fixtureNames.length} fixture outcomes, got ${outcomes.length}`);
        outcomes.forEach((o, i) => assert(o.ok, `label fixture ${i} (${fixtureNames[i]}) failed: ${JSON.stringify(o)}`));
        assert(pageErrors.length === 0, `${pageErrors.length} pageerror(s) during label exercise-type test — ${pageErrors.join(" | ")}`);
        await context.close();
    });

    // M21.8 — LABEL_ROLES / LABEL_CASES in index.html and the linter's closed
    // `parse` vocabulary in tools/content-lint.js must stay identical
    // (m21.8_label_roles_b2_scope.md §4.3).
    await check("M21.8 — LABEL_ROLES/LABEL_CASES match content-lint's parse vocabulary", async () => {
        const { LABEL_ROLE_IDS, LABEL_CASE_IDS } = require(path.join(ROOT, "tools", "content-lint.js"));
        const { context, page } = await freshPage(browser);
        await gotoApp(page);
        const live = await page.evaluate(() => ({ roles: Object.keys(LABEL_ROLES), cases: Object.keys(LABEL_CASES) }));
        await context.close();
        const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
        assert(same(live.roles, LABEL_ROLE_IDS), `LABEL_ROLES ${JSON.stringify(live.roles)} != lint ${JSON.stringify(LABEL_ROLE_IDS)}`);
        assert(same(live.cases, LABEL_CASE_IDS), `LABEL_CASES ${JSON.stringify(live.cases)} != lint ${JSON.stringify(LABEL_CASE_IDS)}`);
    });

    // M28-B17 — the General Arabic register policy holds: no level over its
    // cluster/childish ratchet, no hard collocation, and the policy doc's seed
    // table is the one generated from tools/register-policy.json
    // (general_arabic_register_and_domains.md §4, §6, §10).
    await check("M28-B17 — General Arabic register lint is clean and the policy doc's seed table matches register-policy.json", async () => {
        const RL = require(path.join(ROOT, "tools", "register-lint.js"));
        const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
        const data = { texts: read("content/texts.json"), lexemes: read("content/lexemes.json"), curriculum: read("content/curriculum.json"),
            lessons: fs.readdirSync(path.join(ROOT, "content", "lessons")).filter(f => f.endsWith(".json")).sort().map(f => read("content/lessons/" + f)) };
        let allow = {};
        try { allow = read("content/_lint-allow.json"); } catch (e) { /* none */ }
        const policy = read("tools/register-policy.json");
        const res = RL.registerLint(RL.buildCorpus(data, fs.readFileSync(INDEX_HTML, "utf8")), policy, allow);
        assert(res.errors.length === 0, `${res.errors.length} register error(s):\n${res.errors.slice(0, 8).join("\n")}`);
        for (const L of ["A1", "A2"]) {
            const s = res.stats.levels[L];
            assert(s && s.cluster <= policy.caps.clusterMax, `${L} cluster share ${s && s.cluster} is over the ${policy.caps.clusterMax} cap`);
        }
        const doc = fs.readFileSync(path.join(ROOT, RL.DOC), "utf8");
        assert(RL.docSeedTable(doc) === RL.seedTable(policy).trim(), `${RL.DOC}'s seed table differs from register-policy.json — run node tools/register-lint.js --write-seed-table`);
    });

    // M28-B17 — the progress key went to v2 when the register rewrite renamed
    // text ids. A device that still holds a v1 profile starts fresh: the v1
    // key and its session are cleared on load, locally, and the app opens on
    // onboarding instead of the old profile.
    await check("M28-B17 — a retired v1 progress profile is cleared on load and the app starts fresh", async () => {
        const { context, page } = await freshPage(browser);
        try {
            await seedThenGoto(page, [
                ["learnArabic_progress_v1", JSON.stringify({ onboarded: true, emphasis: "general", lessonsCompleted: ["alphabet-1"], objectsIntroduced: ["txt:role-i-am-student"] })],
                ["learnArabic_session_v1", JSON.stringify({ access_token: "x", refresh_token: "y", expires_at: 1 })],
            ]);
            const st = await page.evaluate(() => ({
                v1: localStorage.getItem("learnArabic_progress_v1"),
                session: localStorage.getItem("learnArabic_session_v1"),
                key: STORAGE_KEY,
                onboarded: progress.onboarded === true,
                completed: (progress.lessonsCompleted || []).length,
            }));
            assert(st.key === "learnArabic_progress_v2", `STORAGE_KEY is ${st.key}`);
            assert(st.v1 === null, "the v1 profile is still in localStorage");
            assert(st.session === null, "the session that went with the v1 profile is still there");
            assert(!st.onboarded && st.completed === 0, `the app loaded the old profile: ${JSON.stringify(st)}`);
        } finally {
            await context.close();
        }
    });

    // M21.8 — every hand-authored `label` step in a data lesson must agree with
    // its text's `parse` entry and use LABEL_ROLES/LABEL_CASES strings verbatim
    // (so static steps can't drift from what exGenLabel would render).
    await check("M21.8 — data-lesson label steps match their text's parse entry and LABEL_ROLES wording", async () => {
        const { context, page } = await freshPage(browser);
        await gotoApp(page);
        const report = await page.evaluate(() => {
            const problems = [];
            const perLesson = {};
            // M28-B16 — the three word classes are authored-only tiles, with
            // this fixed wording (m28b16 §6.3).
            const CLASSES = { ism: { ar: "اسْم", en: "noun (ism)" }, fil: { ar: "فِعْل", en: "verb (fiʿl)" }, harf: { ar: "حَرْف", en: "particle (ḥarf)" } };
            (CONTENT.lessons || []).forEach(L => (L.steps || []).forEach((s, i) => {
                const step = s && s.exercise;
                if (!step || step.kind !== "label") return;
                perLesson[L.id] = (perLesson[L.id] || 0) + 1;
                // M28-B16 — a label may carry per-track variants: check each one
                const forms = step.variants ? Object.keys(step.variants).map(k => [k, Object.assign({}, step, step.variants[k])]) : [[null, step]];
                forms.forEach(([k, ex]) => {
                const where = `${L.id} step[${i}]${k ? ` (${k})` : ""}`;
                const t = OBJECT_BY_ID.get(ex.objectId);
                // M28-B16 — a label graded against a grammar object (b1-u7's new
                // lessons, and verses on the Quranic track) has no parse to match;
                // a label graded against a text still matches that text's parse.
                if (!t || t.kind !== "text") {
                    if (!t || t.kind !== "grammar") problems.push(`${where}: objectId ${ex.objectId} is neither a text nor a grammar object`);
                    const keys = ex.options.map(o => o.key);
                    if (keys.indexOf(ex.answer) === -1) problems.push(`${where}: answer not among options`);
                    if (new Set(keys).size !== keys.length) problems.push(`${where}: duplicate option keys`);
                    ex.options.forEach(o => {
                        const want = CLASSES[o.key] || LABEL_ROLES[o.key];
                        if (!want) problems.push(`${where}: unknown option key ${o.key}`);
                        else if (o.ar !== want.ar || o.en !== want.en) problems.push(`${where}: option ${o.key} wording differs from LABEL_ROLES`);
                    });
                    return;
                }
                const p = t && Array.isArray(t.parse) && t.parse.find(x => ex.sentenceHtml.indexOf(`<mark class="label-target">${x.word}</mark>`) !== -1);
                if (!p) { problems.push(`${where}: no parse entry of ${ex.objectId} is the marked word`); return; }
                // A step may use the role-only tier even when the text carries a
                // case (b1-role-recognition does, by design — M21.7 §1).
                const want = p.case ? [p.role + "+" + p.case, p.role] : [p.role];
                if (want.indexOf(ex.answer) === -1) problems.push(`${where}: answer ${ex.answer} not in parse ${want.join(" / ")}`);
                const keys = ex.options.map(o => o.key);
                if (keys.indexOf(ex.answer) === -1) problems.push(`${where}: answer not among options`);
                if (new Set(keys).size !== keys.length) problems.push(`${where}: duplicate option keys`);
                ex.options.forEach(o => {
                    const [r, c] = o.key.split("+");
                    if (!LABEL_ROLES[r] || (c && !LABEL_CASES[c])) { problems.push(`${where}: unknown option key ${o.key}`); return; }
                    const ar = c ? LABEL_ROLES[r].ar + " — " + LABEL_CASES[c].ar : LABEL_ROLES[r].ar;
                    const en = c ? LABEL_ROLES[r].en + ", " + LABEL_CASES[c].en : LABEL_ROLES[r].en;
                    if (o.ar !== ar || o.en !== en) problems.push(`${where}: option ${o.key} wording differs from LABEL_ROLES/LABEL_CASES`);
                });
                });
            }));
            return { problems, perLesson };
        });
        await context.close();
        assert(report.problems.length === 0, report.problems.join(" | "));
        const expected = { "b2-hal-tamyiz-first-look": 4, "b2-maful-fihi-maahu": 4, "b2-naat-atf-nasaq": 4, "b2-maful-mutlaq-lahu": 2 };
        Object.entries(expected).forEach(([id, n]) =>
            assert(report.perLesson[id] === n, `${id}: expected ${n} label steps, found ${report.perLesson[id] || 0}`));
    });

    // M21.8 — adding `parse` to texts shared with lower levels (txt:gram-num-20,
    // txt:gram-neg-no-water) must never put a label step into an A0/A1/A2 lesson.
    await check("M21.8 — no A0/A1/A2 curriculum lesson contains a label step", async () => {
        const { context, page } = await freshPage(browser);
        await gotoApp(page);
        const offenders = await page.evaluate(() => {
            const low = new Set(["PRE_A1", "A0", "A1", "A2"]);
            const out = [];
            ((typeof CURRICULUM !== "undefined" && CURRICULUM.lessons) || []).forEach(node => {
                if (!low.has(node.level)) return;
                const src = node.source || "";
                let steps = null;
                if (src.indexOf("steps:") === 0) steps = (lessons[src.slice(6)] || {}).steps;
                else if (src === "generate") steps = generateLessonSteps(node);
                (steps || []).forEach((s, i) => {
                    if (s && s.exercise && s.exercise.kind === "label") out.push(`${node.id} step[${i}]`);
                });
            });
            return out;
        });
        await context.close();
        assert(offenders.length === 0, `label steps found in lower-level lessons: ${offenders.join(", ")}`);
    });

    // M17 fix — the grammar placement strand must only ask about grammar at
    // the band being tested: no B1/B2 example (weak verbs, the passive,
    // Qur'anic verses…) in any A0–A2 band, one correct answer + ≤3
    // distractors per item, and enough A1/A2 items to fill a batch.
    await check("M17 — grammar placement bands hold only A0–A2 examples, ≤4 options each", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const r = await page.evaluate(() => {
            const problems = [];
            const counts = {};
            const ownerOf = id => GRAMMAR_POINTS.find(g => (g.examples || []).indexOf(id) !== -1);
            // Distractors are shuffled — sample several builds.
            for (let run = 0; run < 25; run++) {
                const items = buildPlacementItems("grammar");
                PLACEMENT_BANDS.forEach(band => {
                    const list = items[band] || [];
                    if (run === 0) counts[band] = list.length;
                    list.forEach(it => {
                        const owner = ownerOf(it._objectId);
                        const where = `${band} ${it._objectId}`;
                        if (!owner) { problems.push(`${where}: no owning grammar point`); return; }
                        if (PLACEMENT_BANDS.indexOf(owner.level) === -1) problems.push(`${where}: owner ${owner.id} is ${owner.level}`);
                        else if (owner.level !== band) problems.push(`${where}: owner ${owner.id} is ${owner.level}, filed under ${band}`);
                        const opts = it.options || [];
                        if (opts.length > 4) problems.push(`${where}: ${opts.length} options`);
                        if (opts.filter(o => o.correct).length !== 1) problems.push(`${where}: not exactly one correct option`);
                        if (new Set(opts.map(o => o.label)).size !== opts.length) problems.push(`${where}: duplicate option labels`);
                        opts.filter(o => !o.correct).forEach(o => {
                            const g = GRAMMAR_POINTS.find(x => x.name === o.label);
                            if (g && PLACEMENT_BANDS.indexOf(g.level) === -1) problems.push(`${where}: distractor ${g.id} is ${g.level}`);
                        });
                    });
                });
            }
            // Banding problems first: they are the regression this guards.
            const uniq = [...new Set(problems)];
            const banding = uniq.filter(p => p.indexOf(": owner ") !== -1);
            return { problems: banding.concat(uniq.filter(p => banding.indexOf(p) === -1)), counts, batch: PLACEMENT_BATCH };
        });
        await context.close();
        assert(r.problems.length === 0, r.problems.slice(0, 20).join(" | "));
        ["A1", "A2"].forEach(b => assert((r.counts[b] || 0) >= r.batch,
            `grammar placement band ${b} has ${r.counts[b] || 0} item(s), fewer than PLACEMENT_BATCH (${r.batch})`));
        assert(pageErrors.length === 0, `pageerror(s): ${pageErrors.join(" | ")}`);
    });

    // M17 fix — same rule for the sentence items of the reading, listening and
    // comprehension strands: a B1/B2 text is never filed in an A0–A2 band (it
    // used to land in A1 as "not A2"), and no distractor is a B1/B2 sentence's
    // English meaning. Single sentences only — no dialogue or paragraph, as a
    // prompt or as a distractor. One correct answer + ≤3 distinct distractors.
    await check("M17 — reading/listening/comprehension placement items are single A0–A2 sentences, ≤4 options each", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const r = await page.evaluate(() => {
            const problems = [];
            const counts = {};
            const byId = Object.fromEntries(TEXTS.map(t => [t.id, t]));
            const textGloss = new Set(TEXTS.map(t => t.en));
            const inBandGloss = new Set(TEXTS.filter(t => t.textType === "sentence" && PLACEMENT_BANDS.indexOf(t.level) !== -1).map(t => t.en));
            // Distractors are shuffled — sample several builds.
            for (let run = 0; run < 25; run++) ["reading", "listening", "comprehension"].forEach(strand => {
                const items = buildPlacementItems(strand);
                PLACEMENT_BANDS.forEach(band => {
                    (items[band] || []).forEach(it => {
                        const opts = it.options || [];
                        const right = opts.find(o => o.correct);
                        if (!right || !textGloss.has(right.label)) return;   // a word / syllable item
                        if (run === 0) counts[`${strand} ${band}`] = (counts[`${strand} ${band}`] || 0) + 1;
                        const t = byId[it._objectId] || TEXTS.find(x => x.en === right.label);
                        const where = `${strand} ${band} ${t.id}`;
                        if (PLACEMENT_BANDS.indexOf(t.level) === -1) problems.push(`${where}: text is ${t.level}`);
                        else if (t.level !== band) problems.push(`${where}: text is ${t.level}, filed under ${band}`);
                        if (t.textType !== "sentence") problems.push(`${where}: text is a ${t.textType}`);
                        if (right.label !== t.en) problems.push(`${where}: right answer is not this text's meaning`);
                        if (opts.length > 4) problems.push(`${where}: ${opts.length} options`);
                        if (opts.filter(o => o.correct).length !== 1) problems.push(`${where}: not exactly one correct option`);
                        if (new Set(opts.map(o => o.label)).size !== opts.length) problems.push(`${where}: duplicate option labels`);
                        opts.filter(o => !o.correct && !inBandGloss.has(o.label))
                            .forEach(o => problems.push(`${where}: distractor "${o.label}" is not a single A0–A2 sentence`));
                    });
                });
            });
            // Banding problems first: they are the regression this guards.
            const uniq = [...new Set(problems)];
            const banding = uniq.filter(p => p.indexOf(": text is ") !== -1);
            return { problems: banding.concat(uniq.filter(p => banding.indexOf(p) === -1)), counts, batch: PLACEMENT_BATCH };
        });
        await context.close();
        assert(r.problems.length === 0, r.problems.slice(0, 20).join(" | "));
        ["reading A2", "listening A2", "comprehension A1", "comprehension A2"].forEach(k => assert((r.counts[k] || 0) >= r.batch,
            `${k} has ${r.counts[k] || 0} sentence item(s), fewer than PLACEMENT_BATCH (${r.batch})`));
        assert(pageErrors.length === 0, `pageerror(s): ${pageErrors.join(" | ")}`);
    });

    // M17 fix — a band visit asks only its first PLACEMENT_BATCH items, and
    // sentence items used to sit in fixed TEXTS order: every learner got the
    // same sentences, and reading, grammar, listening and comprehension all
    // asked the same two at A2 (the grammar prompt even prints the meaning).
    // Drive full "check everything" placements, answering every question right
    // so each skill climbs to A2: no sentence may be asked twice in one
    // placement, and which sentences get asked must vary between placements.
    await check("M17 — a full placement never asks a sentence twice, and its sentences vary between runs", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const r = await page.evaluate(() => {
            const repeats = [], notTop = [], firstCompA2 = new Set(), perRun = [];
            // A sentence item is tagged with its text id; an untagged one is
            // matched by its right answer + the Arabic it shows or plays.
            const sentenceOf = it => {
                if (it._objectId) return it._objectId;
                const right = it.options.find(o => o.correct).label, shown = it.arabicPrompt || it.audioText;
                const t = TEXTS.find(x => x.en === right && [x.vowelled, x.reduced, x.unvowelled, x.audio].indexOf(shown) !== -1);
                return t ? t.id : null;
            };
            for (let run = 0; run < 10; run++) {
                startPlacement();
                placementState.phase = "picker";
                renderPlacement();
                placementPreset("all");
                placementBegin();
                const asked = {};
                let guard = 0, compA2 = null;
                while (placementState && placementState.phase === "run" && guard++ < 200) {
                    const pr = placementState.run, it = pr.batch[0], id = sentenceOf(it);
                    if (id) {
                        const where = `${pr.strand} ${it._band}`;
                        if (asked[id]) repeats.push(`${id}: ${asked[id]}, then ${where}`);
                        else asked[id] = where;
                        if (where === "comprehension A2" && !compA2) compA2 = id;
                    }
                    const right = it.options.find(o => o.correct).label;
                    [...document.querySelectorAll("#placementBody .placement-opt")].find(b => b.textContent === right).click();
                    document.querySelector("#placementBody .placement-next").click();
                }
                ["reading", "grammar", "listening", "comprehension"].forEach(s => {
                    const res = placementState.results[s];
                    if (!res || res.level !== "A2") notTop.push(`run ${run}: ${s} ended at ${res ? res.level : "nothing"}`);
                });
                firstCompA2.add(compA2);
                perRun.push(Object.keys(asked).length);
                exitPlacement("home");
            }
            return { repeats: [...new Set(repeats)], notTop, firstCompA2: [...firstCompA2], perRun };
        });
        await context.close();
        assert(r.notTop.length === 0, `driver didn't reach A2: ${r.notTop.slice(0, 5).join(" | ")}`);
        assert(r.repeats.length === 0, `sentence asked twice in one placement: ${r.repeats.slice(0, 10).join(" | ")}`);
        assert(r.firstCompA2.length >= 2, `every placement asked the same first A2 comprehension sentence: ${r.firstCompA2.join(", ")}`);
        assert(Math.min(...r.perRun) >= 8, `too few sentence items asked per placement: ${r.perRun.join(", ")}`);
        assert(pageErrors.length === 0, `pageerror(s): ${pageErrors.join(" | ")}`);
    });

    // M14.2 in placement — placementRenderItem builds its own option buttons,
    // so it must apply renderMCQ's rule too: mixed-script grammar names render
    // LTR with each Arabic run isolated, e.g. "Demonstratives (هَذَا / هَذِهِ /
    // هَؤُلَاءِ)" reads هَذَا → هَذِهِ → هَؤُلَاءِ left to right, not reversed.
    await check("M14.2 — placement options isolate Arabic in mixed-script grammar names", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await page.setViewportSize({ width: 1024, height: 900 });
        await gotoApp(page);
        const r = await page.evaluate(() => {
            startPlacement("grammar");
            // Distractors are random — pin a set of real in-band mixed-script names.
            const pick = ["gr:demonstratives", "gr:core-prepositions", "gr:root-pattern"].map(id => GRAMMAR_POINTS.find(g => g.id === id));
            // Items are shuffled too: show one whose answer isn't a pinned name,
            // so the pinned set always gives 4 distinct options.
            const run = placementState.run;
            const item = run.items[PLACEMENT_BANDS[run.bandIdx]].find(it => !pick.some(g => g && g.name === it.options.find(o => o.correct).label));
            run.batch[0] = item;
            item.options = [{ label: item.options.find(o => o.correct).label, correct: true }]
                .concat(pick.filter(g => g && g.name !== item.options.find(o => o.correct).label).map(g => ({ label: g.name, correct: false })));
            renderPlacement();
            const btns = [...document.querySelectorAll("#placementItem .placement-opt")];
            const isAr = /[؀-ۿ]/;
            const mixed = btns.filter(b => isAr.test(b.textContent));
            const badDir = mixed.filter(b => getComputedStyle(b).direction !== "ltr").map(b => b.textContent);
            const loose = mixed.filter(b => {
                const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let n;
                while ((n = w.nextNode())) if (isAr.test(n.nodeValue) && !n.parentElement.closest('span.ar-run[lang="ar"][dir="rtl"]')) return true;
                return false;
            }).map(b => b.textContent);
            const demo = btns.find(b => b.textContent.indexOf("هَؤُلَاءِ") !== -1);
            const xs = demo ? [...demo.querySelectorAll("span.ar-run")].map(s => ({ t: s.textContent, x: s.getBoundingClientRect().left })) : null;
            return { count: btns.length, mixedCount: mixed.length, badDir, loose, xs };
        });
        await context.close();
        assert(r.count === 4, `expected 4 placement options, got ${r.count}`);
        assert(r.mixedCount >= 3, `expected ≥3 mixed-script options, got ${r.mixedCount}`);
        assert(r.badDir.length === 0, `${r.badDir.length} mixed option(s) not LTR — e.g. "${r.badDir[0]}"`);
        assert(r.loose.length === 0, `${r.loose.length} option(s) with Arabic outside span.ar-run — e.g. "${r.loose[0]}"`);
        assert(r.xs && r.xs.map(s => s.t).join("|") === "هَذَا|هَذِهِ|هَؤُلَاءِ", `demonstratives runs wrong: ${JSON.stringify(r.xs)}`);
        assert(r.xs[0].x < r.xs[1].x && r.xs[1].x < r.xs[2].x, `demonstratives not in LTR order: ${JSON.stringify(r.xs)}`);
        assert(pageErrors.length === 0, `pageerror(s): ${pageErrors.join(" | ")}`);
    });

    // M14.2 — Arabic cited inside English prose is bidi-isolated, so the
    // m28b6 passive blurb "(كَتَبَ → كُتِبَ)" reads first form → second form,
    // left to right. Before M14.2 the whole span was one RTL run (reversed).
    await check("M14.2 — Arabic → Arabic in a Learn blurb renders in LTR order", async () => {
        const { context, page } = await freshPage(browser);
        await page.setViewportSize({ width: 1024, height: 900 });
        await gotoApp(page);
        await page.click('.nav-btn[data-view="learn"]');
        await page.waitForSelector("#view-learn:not([hidden])", { timeout: 5000 });
        const m = await page.evaluate(() => {
            const needle = "كَتَبَ → كُتِبَ";
            const el = [...document.querySelectorAll("#view-learn .lesson-item p")].find(p => p.textContent.includes(needle));
            if (!el) return null;
            const nodes = []; let pos = 0, n;
            const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
            while ((n = w.nextNode())) { nodes.push([n, pos]); pos += n.nodeValue.length; }
            const at = o => { for (let k = nodes.length - 1; k >= 0; k--) if (o >= nodes[k][1]) return [nodes[k][0], o - nodes[k][1]]; };
            const box = (start, len) => {
                const r = document.createRange(), [sn, so] = at(start), [en, eo] = at(start + len - 1);
                r.setStart(sn, so); r.setEnd(en, eo + 1);
                const b = r.getBoundingClientRect(); return { left: b.left, top: b.top };
            };
            const i = el.textContent.indexOf(needle);
            return { first: box(i, 6), arrow: box(i + 7, 1), second: box(i + 9, 6) };
        });
        await context.close();
        assert(m, "passive blurb with (كَتَبَ → كُتِبَ) not found in the Learn view");
        assert(Math.abs(m.first.top - m.second.top) < 2, "the measured pair wrapped across lines — measurement not meaningful");
        assert(m.first.left < m.arrow.left && m.arrow.left < m.second.left,
            `expected كَتَبَ < → < كُتِبَ left-to-right, got x=${Math.round(m.first.left)}, ${Math.round(m.arrow.left)}, ${Math.round(m.second.left)}`);
    });

    // M14.2 — option direction is per question: a set with any mixed-script
    // label (every grammar name) renders LTR with its Arabic isolated; a
    // pure-Arabic set keeps RTL + quiz-opt-ar. Feedback explanations isolate too.
    await check("M14.2 — mixed-script MCQ options render LTR; pure-Arabic options stay RTL", async () => {
        const { context, page } = await freshPage(browser);
        await gotoApp(page);
        const r = await page.evaluate(() => {
            const host = document.createElement("div");
            document.body.appendChild(host);
            renderMCQ(host, {
                prompt: "Which rule is this?",
                explanation: "كَتَبَ → كُتِبَ (ḍamma, then kasra).",
                options: GRAMMAR_POINTS.map((g, i) => ({ label: g.name, correct: i === 0 })),
            }, () => {});
            const mixed = [...host.querySelectorAll(".quiz-opt")].filter(b => /[؀-ۿ]/.test(b.textContent));
            const badDir = mixed.filter(b => getComputedStyle(b).direction !== "ltr" || b.classList.contains("quiz-opt-ar")).map(b => b.textContent);
            // every Arabic character in a mixed label sits inside an isolated run
            const loose = mixed.filter(b => {
                const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let n;
                while ((n = w.nextNode())) if (/[؀-ۿ]/.test(n.nodeValue) && !n.parentElement.closest('span.ar-run[lang="ar"][dir="rtl"]')) return true;
                return false;
            }).map(b => b.textContent);
            host.querySelector(".quiz-opt").click();
            const fbRuns = [...host.querySelectorAll(".quiz-feedback span.ar-run")].map(s => s.textContent);
            host.innerHTML = "";
            renderMCQ(host, { prompt: "Which one?", options: [{ label: "الَّذِي", correct: true }, { label: "الَّتِي" }] }, () => {});
            const pure = [...host.querySelectorAll(".quiz-opt")].map(b => ({ dir: getComputedStyle(b).direction, ar: b.classList.contains("quiz-opt-ar"), lang: b.lang }));
            host.remove();
            return { mixedCount: mixed.length, badDir, loose, fbRuns, pure };
        });
        await context.close();
        assert(r.mixedCount > 0, "no Arabic-bearing grammar names rendered");
        assert(r.badDir.length === 0, `${r.badDir.length} mixed label(s) not LTR — e.g. "${r.badDir[0]}"`);
        assert(r.loose.length === 0, `${r.loose.length} mixed label(s) with Arabic outside span.ar-run — e.g. "${r.loose[0]}"`);
        assert(r.fbRuns.join("|") === "كَتَبَ|كُتِبَ", `feedback runs not isolated as expected: ${JSON.stringify(r.fbRuns)}`);
        assert(r.pure.every(o => o.dir === "rtl" && o.ar && o.lang === "ar"), `pure-Arabic options changed: ${JSON.stringify(r.pure)}`);
    });

    // M14.2 — isolateArabicRuns' run boundaries (joiners kept from the
    // corpus), idempotence, escape-safety, and skipping of Arabic elements.
    await check("M14.2 — isolateArabicRuns: run boundaries, idempotent, escape-safe, skips Arabic elements", async () => {
        const { context, page } = await freshPage(browser);
        await gotoApp(page);
        const r = await page.evaluate(() => {
            const runs = (text) => {
                const p = document.createElement("p"); p.textContent = text;
                isolateArabicRuns(p);
                return [...p.querySelectorAll("span.ar-run")].map(s => s.textContent);
            };
            const cases = {
                arrow: runs("the doer (كَتَبَ → كُتِبَ), and"),
                slash: runs("الَّذِي/الَّتِي (singular)"),
                plus: runs("from the city (مِنْ + الـ → مِنَ)"),
                colon: runs("sisters of إنّ: كَأَنَّ (\"as if\")"),
                leftArrow: runs("add ـَانِ: كِتَابٌ ← كِتَابَانِ (two books)"),
                root: runs("How ك-ت-ب gives كِتَاب"),
                arabicComma: runs("roles — مبتدأ، خبر، فاعل — on"),
                ellipsis: runs("they: يَـ…ونَ (they)"),
            };
            // idempotent + escape-safe: markup-looking text stays text
            const p = document.createElement("p");
            p.textContent = "<b>x</b> كَتَبَ → كُتِبَ";
            isolateArabicRuns(p); const once = p.innerHTML; isolateArabicRuns(p);
            const idempotent = p.innerHTML === once, noTagInjected = !p.querySelector("b");
            // dedicated-Arabic element left untouched
            const d = document.createElement("div");
            d.innerHTML = '<span lang="ar" dir="rtl">كَتَبَ → كُتِبَ</span>';
            const before = d.innerHTML; isolateArabicRuns(d);
            return { cases, idempotent, noTagInjected, untouched: d.innerHTML === before };
        });
        await context.close();
        const want = {
            arrow: ["كَتَبَ", "كُتِبَ"],
            slash: ["الَّذِي", "الَّتِي"],
            plus: ["مِنْ", "الـ", "مِنَ"],
            colon: ["إنّ", "كَأَنَّ"],
            leftArrow: ["ـَانِ", "كِتَابٌ ← كِتَابَانِ"],
            root: ["ك-ت-ب", "كِتَاب"],
            arabicComma: ["مبتدأ، خبر، فاعل"],
            ellipsis: ["يَـ…ونَ"],
        };
        Object.keys(want).forEach(k => assert(JSON.stringify(r.cases[k]) === JSON.stringify(want[k]),
            `${k}: expected runs ${JSON.stringify(want[k])}, got ${JSON.stringify(r.cases[k])}`));
        assert(r.idempotent, "a second isolateArabicRuns call changed the DOM");
        assert(r.noTagInjected, "markup-looking text was parsed as HTML");
        assert(r.untouched, "an existing lang=\"ar\" dir=\"rtl\" element was modified");
    });

    // M14.2 follow-up — the Alphabet view (letter detail + articulation
    // captions), the Vocabulary word bank and Placement's self-rating screens
    // isolate Arabic cited in English prose too: after rendering, no Arabic
    // text node is left outside an Arabic element or an isolated run, and the
    // caption "(أ / إ)" reads أ, /, إ left to right.
    await check("M14.2 — follow-up views (Alphabet, word bank, Placement self-rating) isolate inline Arabic", async () => {
        const { context, page } = await freshPage(browser);
        await page.setViewportSize({ width: 1024, height: 900 });
        await gotoApp(page);
        const r = await page.evaluate(() => {
            const offenders = [];
            const scan = (where, root) => {
                if (!root) return;
                const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
                while ((n = w.nextNode())) {
                    if (!/[؀-ۿ]/.test(n.nodeValue)) continue;
                    if (n.parentElement.closest(AR_RUN_SKIP)) continue;
                    offenders.push(`${where}: ${n.nodeValue.trim().slice(0, 50)}`);
                }
            };
            setView("alphabet");
            let captionLetter = null;
            arabicAlphabet.forEach(l => {
                selectLetter(l.id);
                scan("alphabet " + l.id, document.getElementById("view-alphabet"));
                if (!captionLetter && [...document.querySelectorAll("#letterDetail .articulation-caption")].some(p => p.textContent.includes("أ / إ"))) captionLetter = l.id;
            });
            // #letterDetail lives in the letter modal — open it so the caption has layout.
            let caption = null;
            if (captionLetter) {
                openLetterModal(captionLetter);
                const c = [...document.querySelectorAll("#letterDetail .articulation-caption")].find(p => p.textContent.includes("أ / إ"));
                const runs = c ? [...c.querySelectorAll("span.ar-run")] : [];
                const a = runs.find(s => s.textContent === "أ"), b = runs.find(s => s.textContent === "إ");
                caption = a && b ? { a: a.getBoundingClientRect(), b: b.getBoundingClientRect() } : { missing: runs.map(s => s.textContent) };
                closeLetterModal();
            }
            setView("vocabulary"); setMode("wordbank");
            vocabulary.forEach(w => { selectVocabWord(w.id); scan("word " + w.id, document.getElementById("wordBankDetail")); });
            PLACEMENT_SELF_RATE.forEach(sid => { startPlacement(sid); scan("placement " + sid, document.getElementById("placementBody")); exitPlacement("home"); });
            return { offenders, caption: caption && (caption.missing ? caption : { a: caption.a.left, b: caption.b.left, sameLine: Math.abs(caption.a.top - caption.b.top) < 2 }) };
        });
        await context.close();
        assert(r.offenders.length === 0, `${r.offenders.length} unisolated Arabic text node(s) — e.g. "${r.offenders[0]}"`);
        assert(r.caption && !r.caption.missing, `articulation caption "(أ / إ)" not isolated as two runs: ${JSON.stringify(r.caption)}`);
        assert(r.caption.sameLine && r.caption.a > 0, `caption pair not laid out on one line (x=${Math.round(r.caption.a)}, ${Math.round(r.caption.b)})`);
        assert(r.caption.a < r.caption.b, `expected أ left of إ, got x=${Math.round(r.caption.a)}, ${Math.round(r.caption.b)}`);
    });

    /* ---------------------------------------------------------------------- */
    /* M22.2 — sync core (m22_implementation_scope.md §4). No network, no UI. */
    /* ---------------------------------------------------------------------- */

    // D2: nothing new runs for a signed-out learner. Every write site is
    // exercised (a lesson walked to completion, flashcards, the Learn
    // checkbox both ways, emphasis, placement, streak, daily goal, every nav
    // view); afterwards no sync function has run, no key outside the pre-M22
    // set exists, and the saved progress has no `sync` key. (The byte-for-byte
    // comparison against the previous index.html is tools/signed-out-diff.js.)
    await check("M22.2 — signed out: nothing stamped, no new localStorage keys, no `sync` in saved progress", async () => {
        const { context, page, pageErrors, consoleErrors, failedRequestUrls } = await freshPage(browser);
        await gotoApp(page);
        await page.evaluate(() => {
            window.__m22calls = {};
            ["syncStampChanges", "hlcNow", "hlcReceive", "ensureDeviceId", "syncApplyField", "syncApplyItem",
             "syncNow", "syncRun", "syncScheduleAfterSave", "syncFirstMerge", "supabaseRequest"].forEach(name => {
                const f = window[name];
                window.__m22calls[name] = 0;
                window[name] = function () { window.__m22calls[name]++; return f.apply(this, arguments); };
            });
        });
        const lessonId = await page.evaluate(() => Object.keys(lessons)[0]);
        await page.evaluate((id) => startLesson(id), lessonId);
        await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
        await walkActiveLessonToCompletion(page, lessonId);
        const r = await page.evaluate((views) => {
            setView("vocabulary"); setMode("flash");
            markCard(true); markCard(true); markCard(false);
            const node = CURRICULUM.lessons.find(l => l.status !== "planned");
            toggleLessonComplete(node.id); toggleLessonComplete(node.id);
            setEmphasis("quranic"); setEmphasis("both");
            recordPlacement("reading", "A1", "medium", "qa", false);
            bumpStreak(); bumpDailyGoal();
            views.forEach(v => setView(v));
            // M22.4's triggers are installed only for a signed-in learner.
            window.dispatchEvent(new Event("online"));
            document.dispatchEvent(new Event("visibilitychange"));
            const saved = localStorage.getItem("learnArabic_progress_v2");
            return {
                calls: window.__m22calls,
                keys: Object.keys(localStorage).sort(),
                savedHasSync: "sync" in JSON.parse(saved),
                liveHasSync: "sync" in progress,
            };
        }, NAV_VIEWS);
        await context.close();
        assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, "signed-out flow");
        const called = Object.keys(r.calls).filter(k => r.calls[k] > 0);
        assert(called.length === 0, `sync code ran while signed out: ${called.map(k => `${k}×${r.calls[k]}`).join(", ")}`);
        const PRE_M22_KEYS = ["learnArabic_idbBackfillDone_v1", "learnArabic_progress_v2", "learnArabic_theme"];
        const extra = r.keys.filter(k => !PRE_M22_KEYS.includes(k));
        assert(extra.length === 0, `new localStorage key(s) while signed out: ${extra.join(", ")}`);
        assert(!r.savedHasSync && !r.liveHasSync, "progress has a `sync` key while signed out");
    });

    // Acceptance criterion 5: the shared cases, client side. The server side
    // is tools/sync-cases-to-sql.js against the live sync_push.
    await check("M22.2 — shared sync cases (supabase/testing/sync_cases.json) pass through mergeField/mergeItem", async () => {
        const doc = JSON.parse(fs.readFileSync(path.join(ROOT, "supabase", "testing", "sync_cases.json"), "utf8"));
        assert(Array.isArray(doc.cases) && doc.cases.length >= 3, "sync_cases.json has no cases");
        const { context, page } = await freshPage(browser);
        await gotoApp(page);
        const got = await page.evaluate((cases) => cases.map(c => {
            const before = JSON.stringify(c);
            const fields = new Map(), items = new Map();
            for (const r of (c.start && c.start.fields) || []) fields.set(r.field, { value: r.value, hlc: r.hlc, device_id: r.device_id });
            for (const r of (c.start && c.start.set_items) || []) {
                items.set(r.set + "\u0000" + r.item, { set: r.set, item: r.item, row: { present: r.present, hlc: r.hlc, device_id: r.device_id } });
            }
            let error = null;
            try {
                for (const p of c.pushes) {
                    for (const r of p.fields || []) fields.set(r.field, mergeField(r.field, fields.get(r.field) || null, r));
                    for (const r of p.set_items || []) {
                        const k = r.set + "\u0000" + r.item, cur = items.get(k);
                        items.set(k, { set: r.set, item: r.item, row: mergeItem(r.set, cur ? cur.row : null, r) });
                    }
                }
            } catch (e) { error = e.message; }
            const fieldRows = [...fields].map(([field, v]) => ({ field, value: v.value, hlc: v.hlc, device_id: v.device_id }));
            const itemRows = [...items.values()].map(x => ({ set: x.set, item: x.item, present: x.row.present, hlc: x.row.hlc, device_id: x.row.device_id }));
            const totals = {};
            Object.keys((c.expected && c.expected.daily_totals) || {}).forEach(d => { totals[d] = syncDailyTotal(fieldRows, d); });
            return { id: c.id, error, fields: fieldRows, set_items: itemRows, daily_totals: totals, mutated: JSON.stringify(c) !== before };
        }), doc.cases);
        await context.close();

        const canon = (v) => Array.isArray(v) ? "[" + v.map(canon).join(",") + "]"
            : (v && typeof v === "object") ? "{" + Object.keys(v).sort().map(k => JSON.stringify(k) + ":" + canon(v[k])).join(",") + "}"
            : JSON.stringify(v);
        const sortRows = (rows, keys) => rows.slice().sort((a, b) => {
            for (const k of keys) { if (a[k] < b[k]) return -1; if (a[k] > b[k]) return 1; }
            return 0;
        });
        const failures = [];
        doc.cases.forEach((c, i) => {
            const g = got[i];
            if (g.error) { failures.push(`${c.id}: threw ${g.error}`); return; }
            if (g.mutated) failures.push(`${c.id}: the merge functions changed their inputs`);
            const want = { fields: sortRows(c.expected.fields, ["field"]), set_items: sortRows(c.expected.set_items, ["set", "item"]), daily_totals: c.expected.daily_totals || {} };
            const have = { fields: sortRows(g.fields, ["field"]), set_items: sortRows(g.set_items, ["set", "item"]), daily_totals: g.daily_totals };
            if (canon(want) !== canon(have)) failures.push(`${c.id}:\n  expected ${canon(want)}\n  got      ${canon(have)}`);
        });
        assert(failures.length === 0, `${failures.length} of ${doc.cases.length} case(s) failed\n${failures.join("\n")}`);
    });

    await check("M22.2 — HLC: fixed format, monotonic, counter rollover, receive, 24 h skew guard, shared by two tabs", async () => {
        const { context, page } = await freshPage(browser);
        await gotoApp(page);   // no init script, so the second tab below shares this tab's storage
        const r = await page.evaluate(() => {
            const KEY = "learnArabic_hlc_v1", W = 1765500000000, H = 3600000;
            const reset = (v) => { _hlcLast = null; if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); };
            const out = {};
            reset();
            out.first = [hlcNow(W), hlcNow(W), hlcNow(W - 5000), hlcNow(W + 10)];
            out.stored = localStorage.getItem(KEY);
            reset(hlcFormat(W, 999999));
            out.rollover = hlcNow(W);
            reset();
            out.receive = hlcReceive(hlcFormat(W + H, 7), W);
            out.afterReceive = hlcNow(W);
            reset(hlcFormat(W, 3));
            out.receiveOlder = hlcReceive(hlcFormat(W - H, 50), W);
            reset();
            out.receiveSameMs = [hlcNow(W), hlcReceive(hlcFormat(W, 9), W)];
            reset();
            out.skewIgnored = hlcReceive(hlcFormat(W + 25 * H, 0), W);
            reset();
            out.skewEdge = hlcReceive(hlcFormat(W + 24 * H, 0), W);
            reset();
            out.malformed = [hlcReceive("1765500000000.1", W), hlcReceive(null, W)];
            // A random walk with the wall clock jumping back and forth never
            // repeats or goes backwards, and every value is in the fixed format.
            reset();
            let prev = "", bad = 0, wall = W;
            for (let i = 0; i < 3000; i++) {
                wall += Math.floor(Math.random() * 7) - 3;
                const h = (i % 5 === 0) ? hlcReceive(hlcFormat(wall + Math.floor(Math.random() * 2000) - 1000, Math.floor(Math.random() * 999999)), wall) : hlcNow(wall);
                if (!/^[0-9]{15}\.[0-9]{6}$/.test(h) || h <= prev) bad++;
                prev = h;
            }
            out.walkBad = bad;
            reset();
            return out;
        });
        const f = (ms, c) => String(ms).padStart(15, "0") + "." + String(c).padStart(6, "0");
        const W = 1765500000000, H = 3600000;
        const expect = (label, got, want) => assert(JSON.stringify(got) === JSON.stringify(want), `${label}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
        expect("ticks", r.first, [f(W, 0), f(W, 1), f(W, 2), f(W + 10, 0)]);
        expect("stored in learnArabic_hlc_v1", r.stored, f(W + 10, 0));
        expect("counter past 999999 moves ms forward", r.rollover, f(W + 1, 0));
        expect("receive a newer remote", [r.receive, r.afterReceive], [f(W + H, 8), f(W + H, 9)]);
        expect("receive an older remote", r.receiveOlder, f(W, 4));
        expect("receive at the same ms", r.receiveSameMs, [f(W, 0), f(W, 10)]);
        expect("remote > 24 h ahead is ignored", r.skewIgnored, f(W, 0));
        expect("remote exactly 24 h ahead is accepted", r.skewEdge, f(W + 24 * H, 1));
        expect("malformed remote is ignored", r.malformed, [f(W, 0), f(W, 1)]);
        assert(r.walkBad === 0, `${r.walkBad} HLC(s) out of format or not strictly increasing in a 3000-step random walk`);

        // Two tabs on one device share the clock through the key: once a tab
        // has seen the other tab's latest HLC, its next tick is past it.
        // Chromium propagates localStorage between tabs asynchronously, so
        // each step first waits for the write to arrive; without that wait
        // two tabs can briefly issue the same HLC (m22_implementation_scope.md §4.9).
        const page2 = await context.newPage();
        await page2.goto(APP_URL, { waitUntil: "load" });
        const seq = [];
        for (let i = 0; i < 20; i++) {
            const tab = i % 2 ? page2 : page;
            if (seq.length) await tab.waitForFunction((v) => localStorage.getItem("learnArabic_hlc_v1") === v, seq[seq.length - 1], { timeout: 5000 });
            seq.push(await tab.evaluate(() => hlcNow(1765500000000)));
        }
        await context.close();
        const sorted = seq.slice().sort();
        assert(new Set(seq).size === seq.length && JSON.stringify(sorted) === JSON.stringify(seq),
            `two tabs alternating hlcNow() did not produce one increasing sequence: ${seq.join(" ")}`);

        // Storage blocked: the clock still never goes backwards within the tab.
        const blocked = await freshPage(browser, { blockStorage: true });
        await gotoApp(blocked.page);
        const b = await blocked.page.evaluate(() => [hlcNow(1765500000000), hlcNow(1765500000000), hlcNow(1765400000000)]);
        await blocked.context.close();
        expect("storage blocked", b, [f(W, 0), f(W, 1), f(W, 2)]);
    });

    await check("M22.2 — device ID: lowercase v4 UUID, getRandomValues fallback, created only by ensureDeviceId()", async () => {
        const { context, page } = await freshPage(browser);
        await gotoApp(page);
        const r = await page.evaluate(() => {
            const KEY = "learnArabic_deviceId_v1";
            const out = { before: getDeviceId(), keyBefore: localStorage.getItem(KEY) };
            out.id1 = ensureDeviceId(); out.id2 = ensureDeviceId(); out.read = getDeviceId(); out.stored = localStorage.getItem(KEY);
            // Fallback: hide crypto.randomUUID, as in a non-secure context.
            Object.defineProperty(crypto, "randomUUID", { value: undefined, configurable: true, writable: true });
            out.fallback = []; for (let i = 0; i < 300; i++) out.fallback.push(syncNewUuid());
            delete crypto.randomUUID;
            out.restored = typeof crypto.randomUUID === "function";
            // A corrupt stored ID is not trusted, and ensureDeviceId() replaces it.
            localStorage.setItem(KEY, "NOT-A-UUID");
            out.corruptRead = getDeviceId(); out.replaced = ensureDeviceId();
            localStorage.removeItem(KEY);
            return out;
        });
        await context.close();
        const V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
        assert(r.before === null && r.keyBefore === null, "a device ID exists before sign-in");
        assert(V4.test(r.id1), `not a lowercase v4 UUID: ${r.id1}`);
        assert(r.id2 === r.id1 && r.read === r.id1 && r.stored === r.id1, "ensureDeviceId() is not stable, or not stored in learnArabic_deviceId_v1");
        const badFallback = r.fallback.filter(id => !V4.test(id));
        assert(badFallback.length === 0, `getRandomValues fallback made non-v4 IDs: ${badFallback.slice(0, 3).join(", ")}`);
        assert(new Set(r.fallback).size === r.fallback.length, "getRandomValues fallback repeated an ID");
        assert(r.restored, "crypto.randomUUID was not restored after the fallback test");
        assert(r.corruptRead === null && V4.test(r.replaced), "a corrupt stored device ID was trusted or not replaced");
    });

    // §4.5: the local calendar date, in time zones far either side of UTC and
    // one that changes DST at midnight; fixed-pattern parsing only.
    for (const timezoneId of ["Pacific/Kiritimati", "Pacific/Pago_Pago", "America/Santiago", "UTC"]) {
        await check(`M22.2 — toSyncDate/fromSyncDate use the local calendar date (${timezoneId})`, async () => {
            const context = await browser.newContext({ timezoneId });
            const page = await context.newPage();
            await gotoApp(page);
            const r = await page.evaluate(() => {
                const pad = (n) => String(n).padStart(2, "0");
                const bad = [];
                for (let i = 0; i < 900; i++) {
                    for (const hour of [0, 5, 23]) {
                        const d = new Date(2026, 0, 1 + i, hour, 30);
                        const s = d.toDateString();
                        const want = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
                        if (toSyncDate(s) !== want || toSyncDate(d) !== want || fromSyncDate(want) !== s) bad.push(`${s} → ${toSyncDate(s)} → ${fromSyncDate(toSyncDate(s))}`);
                    }
                }
                const odd = {
                    iso: toSyncDate("2026-12-12"), leap: toSyncDate("Tue Feb 29 2028"),
                    notLeap: toSyncDate("Sun Feb 29 2026"), dayOutOfRange: toSyncDate("Sat Dec 32 2026"),
                    isoTime: toSyncDate("2026-12-12T00:00:00Z"), noWeekday: toSyncDate("Dec 12 2026"), lowercase: toSyncDate("sat dec 12 2026"),
                    nul: toSyncDate(null), invalidDate: toSyncDate(new Date(NaN)),
                    badMonth: fromSyncDate("2026-13-01"), badDay: fromSyncDate("2026-02-30"), notIso: fromSyncDate("12/12/2026"),
                };
                return { bad, odd, utcDiffers: new Date(2026, 11, 12, 5, 0).toISOString().slice(0, 10) !== "2026-12-12" };
            });
            await context.close();
            assert(r.bad.length === 0, `${r.bad.length} local date(s) did not round-trip, e.g. ${r.bad.slice(0, 3).join(" | ")}`);
            const want = { iso: "2026-12-12", leap: "2028-02-29", notLeap: null, dayOutOfRange: null, isoTime: null, noWeekday: null, lowercase: null, nul: null, invalidDate: null, badMonth: null, badDay: null, notIso: null };
            assert(JSON.stringify(r.odd) === JSON.stringify(want), `edge cases: expected ${JSON.stringify(want)}, got ${JSON.stringify(r.odd)}`);
            if (timezoneId === "Pacific/Kiritimati") assert(r.utcDiffers, "UTC+14 should be a zone where toISOString() gives a different date (the case §4.5 guards against)");
        });
    }

    // §4.3: with `progress.sync` present, saveProgress() stamps each change
    // once (one HLC per save), removes from lessonsCompleted/mastered become
    // tombstones, add-only sets never tombstone, merged rows written with
    // syncApplyField/syncApplyItem are not re-stamped, and loadProgress()
    // passes `sync` through. Also measures the stamping cost on a large
    // profile (the plan's open question).
    await check("M22.2 — stamping: each change stamped once, tombstones, add-only sets, merges not re-stamped, sync survives reload", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const r = await page.evaluate(() => {
            const out = {};
            localStorage.removeItem("learnArabic_hlc_v1"); _hlcLast = null;
            const dev = ensureDeviceId();
            progress.sync = newSyncState();
            saveProgress();
            const s = progress.sync;
            out.firstFields = Object.keys(s.fields).sort();
            out.firstAllPending = Object.values(s.fields).every(e => e.pending && e.device === dev);
            out.oneHlcPerSave = new Set(Object.values(s.fields).map(e => e.hlc)).size === 1;
            out.noChange = syncStampChanges(progress);

            const firstHlc = s.fields.emphasis.hlc;
            const lid = CURRICULUM.lessons.find(l => l.status !== "planned" && lessonObjectives(l.id).length).id;
            toggleLessonComplete(lid);
            const added = s.items.lessonsCompleted[lid];
            out.added = added && added.present === true && added.pending === true && added.hlc > firstHlc;
            const objs = lessonObjectives(lid);
            out.objectsStamped = objs.every(o => s.items.objectsIntroduced[o] && s.items.objectsIntroduced[o].present);
            toggleLessonComplete(lid);
            const removed = s.items.lessonsCompleted[lid];
            out.tombstone = removed && removed.present === false && removed.pending === true && removed.hlc > added.hlc;
            out.objectsKept = objs.every(o => s.items.objectsIntroduced[o].present);
            progress.objectsIntroduced = progress.objectsIntroduced.filter(o => o !== objs[0]);
            out.addOnlyNoTombstone = syncStampChanges(progress) === 0 && s.items.objectsIntroduced[objs[0]].present === true;

            bumpStreak(); bumpDailyGoal(); bumpDailyGoal();
            const today = toSyncDate(new Date());
            out.streakJson = s.fields.streak && s.fields.streak.json;
            out.wantStreakJson = syncCanonicalJson({ streak: 1, lastStudied: today });
            out.dailyJson = s.fields["dailyProgress/" + dev] && s.fields["dailyProgress/" + dev].json;
            out.wantDailyJson = syncCanonicalJson({ date: today, count: 2 });

            // Merged rows: value and clock written together, not pending, not re-stamped.
            syncApplyField(progress, { field: "emphasis", value: "general", hlc: "001800000000000.000000", device_id: "other-device" });
            syncApplyField(progress, { field: "streak", value: { streak: 7, lastStudied: "2026-12-01" }, hlc: "001800000000000.000000", device_id: "other-device" });
            syncApplyField(progress, { field: "dailyProgress/other-device", value: { date: today, count: 4 }, hlc: "001800000000000.000000", device_id: "other-device" });
            syncApplyField(progress, { field: "placementResult", value: { reading: { level: "A2" } }, hlc: "001800000000000.000000", device_id: "other-device" });
            syncApplyItem(progress, { set: "lessonsCompleted", item: "remote-lesson", present: true, hlc: "001800000000000.000000", device_id: "other-device" });
            syncApplyItem(progress, { set: "mastered", item: "remote-card", present: true, hlc: "001800000000000.000000", device_id: "other-device" });
            syncApplyItem(progress, { set: "mastered", item: "remote-card", present: false, hlc: "001800000000000.000001", device_id: "other-device" });
            syncApplyItem(progress, { set: "objectsIntroduced", item: "remote-obj", present: false, hlc: "001800000000000.000000", device_id: "other-device" });
            out.applied = {
                emphasis: progress.emphasis, streak: progress.streak, lastStudied: progress.lastStudied,
                ownDaily: progress.dailyProgress.count, placement: progress.placementResult && progress.placementResult.reading.level,
                remoteLesson: progress.lessonsCompleted.includes("remote-lesson"), remoteCard: progress.mastered.includes("remote-card"),
                remoteObj: progress.objectsIntroduced.includes("remote-obj"),
                total: syncDailyTotal(Object.keys(s.fields).filter(k => k.indexOf("dailyProgress/") === 0).map(k => ({ field: k, value: JSON.parse(s.fields[k].json) })), today),
            };
            out.appliedNotPending = !s.fields.emphasis.pending && !s.items.mastered["remote-card"].pending && s.items.mastered["remote-card"].present === false;
            out.notReStamped = syncStampChanges(progress);

            // loadProgress() passes `sync` through; a corrupt one is dropped.
            saveProgress();
            out.roundTrip = JSON.stringify(loadProgress().sync) === JSON.stringify(progress.sync);
            const saved = localStorage.getItem("learnArabic_progress_v2");
            localStorage.setItem("learnArabic_progress_v2", JSON.stringify(Object.assign(JSON.parse(saved), { sync: 5 })));
            out.corruptDropped = !("sync" in loadProgress());
            localStorage.setItem("learnArabic_progress_v2", saved);

            // Cost: ~1,300 synced ids, as the plan estimates.
            for (let i = 0; i < 650; i++) { progress.mastered.push("qa-card-" + i); progress.objectsIntroduced.push("qa-obj-" + i); }
            out.bigFirst = syncStampChanges(progress);
            const N = 200, t0 = performance.now();
            for (let i = 0; i < N; i++) syncStampChanges(progress);
            out.avgMs = (performance.now() - t0) / N;
            const t1 = performance.now();
            for (let i = 0; i < N; i++) JSON.stringify(progress);
            out.stringifyMs = (performance.now() - t1) / N;
            return out;
        });
        await context.close();
        assert(pageErrors.length === 0, `pageerror(s): ${pageErrors.join(" | ")}`);
        const wantFirst = ["dailyGoal", "emphasis", "onboarded", "quizBest"];
        assert(JSON.stringify(r.firstFields) === JSON.stringify(wantFirst), `first stamp: expected fields ${wantFirst}, got ${r.firstFields} (nulls must not be stamped)`);
        assert(r.firstAllPending && r.oneHlcPerSave, "first stamp: entries not pending, wrong device, or more than one HLC in one save");
        assert(r.noChange === 0, `an unchanged profile re-stamped ${r.noChange} entr(ies)`);
        assert(r.added && r.objectsStamped, "toggleLessonComplete() add was not stamped (lesson or its objectives)");
        assert(r.tombstone, "toggleLessonComplete() remove did not leave a newer tombstone");
        assert(r.objectsKept && r.addOnlyNoTombstone, "an add-only set was tombstoned");
        assert(r.streakJson === r.wantStreakJson, `streak stamp: expected ${r.wantStreakJson}, got ${r.streakJson}`);
        assert(r.dailyJson === r.wantDailyJson, `dailyProgress stamp: expected ${r.wantDailyJson}, got ${r.dailyJson}`);
        const a = r.applied;
        assert(a.emphasis === "general" && a.streak === 7 && a.lastStudied === "Tue Dec 01 2026" && a.ownDaily === 2 && a.placement === "A2",
            `merged field values not written: ${JSON.stringify(a)}`);
        assert(a.remoteLesson && !a.remoteCard && a.remoteObj, `merged set items not written: ${JSON.stringify(a)}`);
        assert(a.total === 6, `today's total across devices: expected 6, got ${a.total}`);
        assert(r.appliedNotPending, "a merged row was marked pending, or its tombstone was lost");
        assert(r.notReStamped === 0, `merged rows were re-stamped as local edits (${r.notReStamped})`);
        assert(r.roundTrip && r.corruptDropped, "loadProgress() did not pass `sync` through, or kept a corrupt one");
        assert(r.bigFirst === 1300, `expected 1300 new ids stamped, got ${r.bigFirst}`);
        console.log(`        stamping cost, ~1,300 ids, no change: ${r.avgMs.toFixed(3)} ms per save (JSON.stringify(progress): ${r.stringifyMs.toFixed(3)} ms)`);
        assert(r.avgMs < 5, `syncStampChanges() takes ${r.avgMs.toFixed(2)} ms per save on ~1,300 ids; mark sets dirty at their write sites instead (§4.3)`);
    });


    /* ---------------------------------------------------------------------- */
    /* M22.3 — accounts: auth over fetch, the network gate, the Account panel  */
    /* ---------------------------------------------------------------------- */
    const INDEX_SRC = fs.readFileSync(INDEX_HTML, "utf8");
    const keyMatch = INDEX_SRC.match(/const SUPABASE_KEY = "([^"]+)";/);
    const APP_SUPABASE_KEY = keyMatch ? keyMatch[1] : null;
    const SESSION_KEY = "learnArabic_session_v1";
    const DEVICE_KEY = "learnArabic_deviceId_v1";
    const PREVIEW_KEY = "learnArabic_syncPreview";   // retired in M22.6
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

    // An in-memory stand-in for Supabase Auth, served through a Playwright
    // route. It follows GoTrue's answers: rotating refresh tokens, with an
    // immediately reused parent token answered by the current session (the
    // reuse interval), and { error_code, msg } errors. One fake RPC,
    // /rest/v1/rpc/whoami, lets the checks drive supabaseRequest().
    function makeAuthMock(opts = {}) {
        const m = {
            users: new Map(),          // email -> { id, email, password }
            calls: [],                 // every request, in order
            seq: 0,
            access: new Map(),         // access token -> { user, valid }
            refresh: new Map(),        // refresh token -> { user, state: "active"|"used", child }
            force: {},                 // path -> { status, body } | "abort"
            refreshDelayMs: 0,
            // M22.4 — the data API: sync_push (tools/sync-push-mock.js, ported
            // from supabase/sync.sql), delete_my_account, the enrollments upsert.
            sync: createSyncServer(),
            syncHold: null,            // a promise sync_push waits on before answering
            enrollments: new Map(),    // user id -> { body, prefer, search }
            deleted: new Set(),        // user ids removed by delete_my_account
        };
        for (const u of opts.users || []) m.users.set(u.email, { id: u.id || `00000000-0000-4000-8000-${String(m.users.size + 1).padStart(12, "0")}`, email: u.email, password: u.password });
        // Each sign-in starts a session; a refresh rotates tokens within it.
        m.issue = (user, session) => {
            m.seq++;
            const at = `at-${m.seq}`, rt = `rt-${m.seq}`;
            session = session || `session-${m.seq}`;
            m.access.set(at, { user, valid: true, session });
            m.refresh.set(rt, { user, state: "active", child: null, session });
            return { access_token: at, token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: rt, user: { id: user.id, email: user.email, aud: "authenticated", role: "authenticated" } };
        };
        m.seed = (email, password) => {
            const u = { id: `00000000-0000-4000-8000-${String(m.users.size + 1).padStart(12, "0")}`, email, password };
            m.users.set(email, u);
            return m.issue(u);
        };
        const json = (route, status, body) => route.fulfill({ status, contentType: "application/json", body: body === undefined ? "" : JSON.stringify(body) });
        const err = (route, status, code, msg) => json(route, status, { code: status, error_code: code, msg });
        m.handler = async (route) => {
            const req = route.request();
            const url = new URL(req.url());
            const key = url.pathname + url.search;
            let body = null;
            try { body = req.postData() ? JSON.parse(req.postData()) : null; } catch (e) { body = "unparseable"; }
            const h = req.headers();
            m.calls.push({ path: key, method: req.method(), body, apikey: h.apikey || null, auth: h.authorization || null });
            const forced = m.force[key] || m.force[url.pathname];
            if (forced === "abort") return route.abort();
            if (forced) return json(route, forced.status, forced.body);
            if (req.method() !== "POST") return err(route, 405, "method_not_allowed", "POST only");
            if (h.apikey !== APP_SUPABASE_KEY) return json(route, 401, { message: "No API key found in request" });
            if (url.pathname === "/auth/v1/signup") {
                if (!body || typeof body.email !== "string" || body.email.indexOf("@") < 1) return err(route, 400, "email_address_invalid", `Email address "${body && body.email}" is invalid`);
                if (typeof body.password !== "string" || body.password.length < 6) return json(route, 422, { code: 422, error_code: "weak_password", msg: "Password should be at least 6 characters.", weak_password: { reasons: ["length"] } });
                if (m.users.has(body.email)) return err(route, 422, "user_already_exists", "User already registered");
                const u = { id: `00000000-0000-4000-8000-${String(m.users.size + 1).padStart(12, "0")}`, email: body.email, password: body.password };
                m.users.set(u.email, u);
                return json(route, 200, m.issue(u));
            }
            if (key === "/auth/v1/token?grant_type=password") {
                const u = body && m.users.get(body.email);
                if (!u || u.password !== body.password) return err(route, 400, "invalid_credentials", "Invalid login credentials");
                return json(route, 200, m.issue(u));
            }
            if (key === "/auth/v1/token?grant_type=refresh_token") {
                if (m.refreshDelayMs) await new Promise(r => setTimeout(r, m.refreshDelayMs));
                const t = body && m.refresh.get(body.refresh_token);
                if (!t) return err(route, 400, "refresh_token_not_found", "Invalid Refresh Token: Refresh Token Not Found");
                if (t.state === "used") {
                    // GoTrue's reuse interval: the parent of the active token
                    // gets the active session back instead of a revocation.
                    const child = t.child && m.refresh.get(t.child.refresh_token);
                    if (child && child.state === "active") { m.reused = (m.reused || 0) + 1; return json(route, 200, t.child); }
                    return err(route, 400, "refresh_token_already_used", "Invalid Refresh Token: Already Used");
                }
                t.state = "used";
                const next = m.issue(t.user, t.session);
                t.child = next;
                return json(route, 200, next);
            }
            if (url.pathname === "/auth/v1/logout") {
                // GoTrue's scopes: global (the default) ends every session of
                // the user, local only this one, others all but this one. An
                // ended session's refresh tokens stop working.
                const a = h.authorization && m.access.get(h.authorization.replace(/^Bearer /, ""));
                if (a) {
                    const scope = url.searchParams.get("scope") || "global";
                    a.valid = false;
                    for (const [k, t] of m.refresh) {
                        if (t.user.id !== a.user.id) continue;
                        const same = t.session === a.session;
                        if (scope === "global" || (scope === "local" && same) || (scope === "others" && !same)) m.refresh.delete(k);
                    }
                }
                return route.fulfill({ status: 204, body: "" });
            }
            if (url.pathname === "/rest/v1/rpc/whoami") {
                const a = h.authorization && m.access.get(h.authorization.replace(/^Bearer /, ""));
                if (!a || !a.valid) return json(route, 401, { code: "PGRST301", message: "JWT expired" });
                return json(route, 200, { user_id: a.user.id, token: h.authorization.replace(/^Bearer /, "") });
            }
            // M22.4 — PostgREST. After delete_my_account an access token
            // stays valid until it expires, as a real JWT does; the refresh
            // tokens are gone with the user, and a write fails on the
            // foreign key to auth.users.
            const bearer = () => {
                const a = h.authorization && m.access.get(h.authorization.replace(/^Bearer /, ""));
                return a && a.valid ? a : null;
            };
            const noJwt = (route) => json(route, 401, { code: "PGRST301", message: "JWT expired" });
            if (url.pathname === "/rest/v1/rpc/sync_push") {
                if (m.syncHold) await m.syncHold;
                const a = bearer();
                if (!a) return noJwt(route);
                const p = body && body.p;
                if (m.deleted.has(a.user.id)) {
                    if (p && ((p.fields || []).length || (p.set_items || []).length)) return json(route, 409, { code: "23503", message: "insert or update violates foreign key constraint" });
                    return json(route, 200, { fields: [], set_items: [], events: [], snapshot: null });
                }
                try { return json(route, 200, m.sync.push(a.user.id, p)); }
                catch (e) { return json(route, 400, { code: e.code || "XX000", message: e.message }); }
            }
            if (url.pathname === "/rest/v1/rpc/delete_my_account") {
                const a = bearer();
                if (!a) return noJwt(route);
                m.deleted.add(a.user.id);
                m.users.delete(a.user.email);
                m.sync.drop(a.user.id);
                m.enrollments.delete(a.user.id);
                for (const [k, t] of m.refresh) if (t.user.id === a.user.id) m.refresh.delete(k);
                return route.fulfill({ status: 204, body: "" });
            }
            if (url.pathname === "/rest/v1/enrollments") {
                const a = bearer();
                if (!a) return noJwt(route);
                if (!body || body.user_id !== a.user.id) return json(route, 403, { code: "42501", message: "new row violates row-level security policy" });
                m.enrollments.set(a.user.id, { body, prefer: h.prefer || null, search: url.search });
                return route.fulfill({ status: 201, body: "" });
            }
            return json(route, 404, { message: "not mocked: " + key });
        };
        m.paths = () => m.calls.map(c => c.path);
        return m;
    }

    // A context whose Supabase traffic goes to `mock` (overriding the guard),
    // with a returning profile seeded once (seedThenGoto). Reloads (sign-out,
    // deletion) and second tabs see the device as the app left it.
    // `sessionAfterLoad` stores the session only after the app has booted,
    // so M22.4's boot-time sync doesn't run (the refresh checks drive
    // supabaseRequest() themselves).
    const DEFAULT_SEED = { onboarded: true, emphasis: "both", lessonsCompleted: ["a1-u1-l1"], mastered: ["lex_kitab"] };
    async function authPage(mock, { session = null, progress = DEFAULT_SEED, sessionAfterLoad = false } = {}) {
        const context = await browser.newContext();
        if (mock) await context.route(SUPABASE_RE, mock.handler);
        const page = await context.newPage();
        const pageErrors = [];
        page.on("pageerror", (e) => pageErrors.push(e.message || String(e)));
        const seed = [["learnArabic_progress_v2", JSON.stringify(progress)]];
        if (session && !sessionAfterLoad) seed.push([SESSION_KEY, JSON.stringify(session)]);
        await seedThenGoto(page, seed);
        await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
        if (session && sessionAfterLoad) await page.evaluate(([k, s]) => localStorage.setItem(k, JSON.stringify(s)), [SESSION_KEY, session]);
        return { context, page, pageErrors };
    }
    // M22.4 — wait for the running sync (and the one it may chain) to end.
    const settle = (page) => page.evaluate(async () => {
        for (let i = 0; i < 20 && _syncRunning; i++) await _syncRunning;
        return { state: syncState, pending: syncPendingCount(), lastSyncAt: progress.sync ? progress.sync.lastSyncAt || null : null };
    });
    const canon = (v) => JSON.stringify(v, (k, x) => (x && typeof x === "object" && !Array.isArray(x)) ? Object.keys(x).sort().reduce((o, kk) => (o[kk] = x[kk], o), {}) : x);
    // A saved progress string without its `sync` entry, comparable.
    const learnerData = (json) => { const p = JSON.parse(json || "{}"); delete p.sync; return canon(p); };
    // Which top-level progress keys differ, for a failure message.
    const learnerDiff = (a, b) => {
        const x = JSON.parse(a || "{}"), y = JSON.parse(b || "{}");
        delete x.sync; delete y.sync;
        return [...new Set([...Object.keys(x), ...Object.keys(y)])].filter(k => canon(x[k]) !== canon(y[k]))
            .map(k => `${k}: ${JSON.stringify(x[k]).slice(0, 300)} -> ${JSON.stringify(y[k]).slice(0, 300)}`).join("; ");
    };
    const storageSnapshot = (page) => page.evaluate(() => {
        const o = {};
        for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); }
        return o;
    });
    // A session as the app stores it, from a mock-issued one.
    const storedSession = (s, expiresAt) => ({ access_token: s.access_token, refresh_token: s.refresh_token, expires_at: expiresAt === undefined ? s.expires_at : expiresAt, user: { id: s.user.id, email: s.user.email } });
    async function openAccountDialog(page, mode) {
        await page.click("#settingsToggle");
        await page.click("#accountOpenBtn");
        await page.waitForSelector("#accountEmail");
        if (mode === "signup") {
            await page.click('.account-modes button[data-mode="signup"]');
            await page.waitForSelector("#accountPasswordNote");
        }
    }
    async function submitAccount(page, email, password) {
        await page.fill("#accountEmail", email);
        await page.fill("#accountPassword", password);
        await page.click("#accountSubmit");
    }
    const errorText = async (page) => {
        await page.waitForFunction(() => {
            const e = document.getElementById("accountError");
            const b = document.getElementById("accountSubmit");
            return e && e.textContent.trim() !== "" && b && !b.disabled;
        }, null, { timeout: 5000 });
        return page.textContent("#accountError");
    };

    await check("M22.3 / D6: the app has one fetch() call, in supabaseFetch(); authWithPassword() is called only by the form; the key is publishable", async () => {
        assert(APP_SUPABASE_KEY && /^sb_publishable_/.test(APP_SUPABASE_KEY), `SUPABASE_KEY is not a publishable key: ${APP_SUPABASE_KEY}`);
        assert(!/service_role/.test(INDEX_SRC.replace(/Never the service_role key\./g, "")), "index.html mentions service_role outside the key comment");
        const fetches = [...INDEX_SRC.matchAll(/\bfetch\(/g)].length;
        assert(fetches === 1, `expected exactly one fetch( call in index.html (supabaseFetch), found ${fetches}`);
        const fnStart = INDEX_SRC.indexOf("async function supabaseFetch(");
        const fnEnd = INDEX_SRC.indexOf("\n}\n", fnStart);
        const fetchAt = INDEX_SRC.search(/\bfetch\(/);
        assert(fnStart > 0 && fetchAt > fnStart && fetchAt < fnEnd, "the one fetch( call is not inside supabaseFetch()");
        for (const banned of ["XMLHttpRequest", "sendBeacon", "new WebSocket", "EventSource("]) assert(!INDEX_SRC.includes(banned), `index.html uses ${banned}`);
        const pwCalls = [...INDEX_SRC.matchAll(/\bauthWithPassword\((?!\))/g)].length;   // skips "authWithPassword()" in comments
        assert(pwCalls === 2, `authWithPassword( should appear twice (definition + the form's submit handler), found ${pwCalls}`);
        const submitStart = INDEX_SRC.indexOf("async function submitAccountForm(");
        const callAt = INDEX_SRC.indexOf("await authWithPassword(");
        assert(submitStart > 0 && callAt > submitStart, "authWithPassword() is called outside submitAccountForm()");
        // Every other Supabase call needs a session: supabaseFetch( appears only
        // in its definition, authWithPassword, refreshSession, supabaseRequest
        // and authSignOut.
        const sfCalls = [...INDEX_SRC.matchAll(/\bsupabaseFetch\((?!\))/g)].length;
        assert(sfCalls === 5, `supabaseFetch( should appear 5 times (definition + 4 callers), found ${sfCalls}`);
    });

    await check("M22.6: the Account group shows for everyone; an old #sync-preview link opens Settings, and the retired flag is deleted", async () => {
        const { context, page, pageErrors, consoleErrors, failedRequestUrls } = await freshPage(browser);
        await gotoApp(page);
        await page.click("#settingsToggle");
        await page.waitForSelector("#emphasisModal .account-group #accountOpenBtn", { timeout: 5000 });
        await page.keyboard.press("Escape");
        await page.click('.nav-btn[data-view="learn"]');
        // An old link while the app is open: Settings opens, the view keeps its hash.
        await page.goto(APP_URL + "#sync-preview");
        await page.waitForSelector("#emphasisModal .account-group", { timeout: 5000 });
        let st = await page.evaluate(() => ({ hash: location.hash, view: currentView }));
        assert(st.hash === "#learn" && st.view === "learn", `#sync-preview should give back the current view's hash: ${JSON.stringify(st)}`);
        await page.keyboard.press("Escape");
        // A browser that still has M22.3–M22.5's flag, loading an old link fresh.
        // The flag must really be in the browser's storage first, or the next
        // load never has it and "deleted" holds without the app deleting it.
        await page.evaluate((k) => localStorage.setItem(k, "1"), PREVIEW_KEY);
        await assertStored(context, { [PREVIEW_KEY]: "1" }, "the preview flag, before the fresh load");
        await page.goto("about:blank");
        await page.goto(APP_URL + "#sync-preview-off");
        await page.waitForSelector("#emphasisModal .account-group", { timeout: 5000 });
        st = await page.evaluate((k) => ({ flag: localStorage.getItem(k), hash: location.hash, view: currentView }), PREVIEW_KEY);
        assert(st.flag === null, `the retired preview flag was not deleted: ${st.flag}`);
        await assertStored(context, { [PREVIEW_KEY]: null }, "the preview flag, after the app's load");
        assert(st.hash === "" && st.view === "home", `an initial #sync-preview-off should land on home without the hash: ${JSON.stringify(st)}`);
        const keys = await page.evaluate(() => Object.keys(localStorage).sort());
        assert(!keys.includes(SESSION_KEY) && !keys.includes(DEVICE_KEY), `showing the Account group created account keys: ${keys}`);
        assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, "account group for everyone");
        await context.close();
    });

    await check("M22.6: the password field has a Show / Hide button, submitting hides the password again, and Enter in the email field moves to the password", async () => {
        const { context, page, pageErrors, consoleErrors, failedRequestUrls } = await freshPage(browser);
        await gotoApp(page);
        for (const mode of ["signin", "signup"]) {
            await page.evaluate((m) => openAccountDialog(m), mode);
            await page.waitForSelector("#accountPasswordToggle", { timeout: 5000 });
            await page.fill("#accountPassword", "correct horse");
            const read = () => page.evaluate(() => {
                const t = document.getElementById("accountPasswordToggle");
                return { type: document.getElementById("accountPassword").type, text: t.textContent, name: t.getAttribute("aria-label"), focused: document.activeElement === t, value: document.getElementById("accountPassword").value };
            });
            let st = await read();
            assert(st.type === "password" && st.text === "Show" && st.name === "Show password", `${mode}: starts hidden: ${JSON.stringify(st)}`);
            await page.click("#accountPasswordToggle");
            st = await read();
            assert(st.type === "text" && st.text === "Hide" && st.name === "Hide password" && st.focused && st.value === "correct horse", `${mode}: Show: ${JSON.stringify(st)}`);
            await page.keyboard.press("Enter");   // the button has focus: Enter presses it
            st = await read();
            assert(st.type === "password" && st.text === "Show" && st.name === "Show password", `${mode}: Hide: ${JSON.stringify(st)}`);
            // Shown, then submitted (with no email, so nothing is sent): hidden again.
            await page.click("#accountPasswordToggle");
            await page.click("#accountSubmit");
            await page.waitForFunction(() => document.getElementById("accountError").textContent !== "", null, { timeout: 5000 });
            st = await read();
            assert(st.type === "password" && st.text === "Show", `${mode}: submitting should hide the password: ${JSON.stringify(st)}`);
            // Enter in the email field, in a fresh dialog: to the password while
            // it's empty, nothing sent.
            await page.evaluate((m) => openAccountDialog(m), mode);
            await page.waitForSelector("#accountPasswordToggle", { timeout: 5000 });
            await page.fill("#accountEmail", "learner@example.invalid");
            await page.focus("#accountEmail");
            await page.keyboard.press("Enter");
            const moved = await page.evaluate(() => ({ focus: document.activeElement && document.activeElement.id, error: document.getElementById("accountError").textContent }));
            assert(moved.focus === "accountPassword" && moved.error === "", `${mode}: Enter in the email field should move to the password: ${JSON.stringify(moved)}`);
            // With a password already filled in, Enter in the email field submits
            // (the email is cleared here, so the form stops at "missing" and sends nothing).
            await page.fill("#accountPassword", "correct horse");
            await page.fill("#accountEmail", "");
            await page.focus("#accountEmail");
            await page.keyboard.press("Enter");
            await page.waitForFunction(() => document.getElementById("accountError").textContent !== "", null, { timeout: 5000 });
            await page.evaluate(() => closeEmphasisModal());
        }
        assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, "show password");
        await context.close();
    });

    await check("M22.3 / D6: signed out, every view, Settings and the account dialog make zero Supabase requests", async () => {
        const seen = [];
        const { context, page, pageErrors } = await authPage(null);
        context.on("request", (req) => { if (SUPABASE_RE.test(req.url())) seen.push(req.url()); });
        for (const view of NAV_VIEWS) {
            await page.click(`.nav-btn[data-view="${view}"]`);
            await page.waitForSelector(`#view-${view}:not([hidden])`, { timeout: 5000 });
        }
        // Visiting views already rewrites progress (skillLevels); the M22.2
        // signed-out diff covers that path. From here on, Settings and the
        // account dialog must change nothing at all.
        await page.waitForTimeout(300);
        const before = await storageSnapshot(page);
        await openAccountDialog(page, "signin");
        await page.fill("#accountEmail", "nobody@example.invalid");
        await page.fill("#accountPassword", "not-submitted");
        await page.click('.account-modes button[data-mode="signup"]');
        assert(await page.inputValue("#accountEmail") === "nobody@example.invalid", "switching modes dropped the typed email");
        assert(await page.inputValue("#accountPassword") === "", "switching modes kept the password");
        await page.click("#accountBackBtn");
        await page.waitForSelector("#emphasisModal .account-group");
        await page.keyboard.press("Escape");
        // Missing fields: an error, and still no request.
        await openAccountDialog(page, "signin");
        await page.click("#accountSubmit");
        assert((await page.textContent("#accountError")).includes("Enter your email"), "empty form gave no plain-words error");
        await page.keyboard.press("Escape");
        await page.waitForTimeout(200);
        assert(seen.length === 0, `signed out, the app requested Supabase: ${seen.join(", ")}`);
        const after = await storageSnapshot(page);
        const changed = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(k => before[k] !== after[k]);
        assert(JSON.stringify(after) === JSON.stringify(before), "signed out, Settings and the account dialog changed localStorage: " + changed.map(k => `${k}: ${String(before[k]).slice(0, 200)} -> ${String(after[k]).slice(0, 200)}`).join(" | "));
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });

    await check("M22.3: sign-up stores the session and the device ID and leaves the learner's progress as it was (M22.4: then the first merge adds progress.sync)", async () => {
        const mock = makeAuthMock();
        const { context, page, pageErrors } = await authPage(mock);
        const before = await storageSnapshot(page);
        await openAccountDialog(page, "signup");
        const a11y = await page.evaluate(() => {
            const card = document.querySelector("#emphasisModal .modal-card");
            return {
                role: card.getAttribute("role"), modal: card.getAttribute("aria-modal"), title: document.getElementById(card.getAttribute("aria-labelledby")).textContent,
                emailLabel: !!document.querySelector('label[for="accountEmail"]'), pwLabel: !!document.querySelector('label[for="accountPassword"]'),
                emailAc: document.getElementById("accountEmail").getAttribute("autocomplete"), pwAc: document.getElementById("accountPassword").getAttribute("autocomplete"),
                alert: document.getElementById("accountError").getAttribute("role"), focus: document.activeElement && document.activeElement.id,
                note: document.getElementById("accountPasswordNote").textContent,
                pressed: document.querySelector('.account-modes button[data-mode="signup"]').getAttribute("aria-pressed"),
            };
        });
        assert(a11y.role === "dialog" && a11y.modal === "true" && a11y.title === "Create an account", `dialog semantics: ${JSON.stringify(a11y)}`);
        assert(a11y.emailLabel && a11y.pwLabel && a11y.emailAc === "email" && a11y.pwAc === "new-password", `labels/autocomplete: ${JSON.stringify(a11y)}`);
        assert(a11y.alert === "alert" && a11y.focus === "accountEmail" && a11y.pressed === "true", `error region/focus/mode: ${JSON.stringify(a11y)}`);
        assert(/no password reset/i.test(a11y.note), `sign-up must say a forgotten password can't be recovered: ${a11y.note}`);
        await submitAccount(page, "learner@example.invalid", "correct horse");
        await page.waitForSelector("#accountSignOutBtn", { timeout: 5000 });
        assert(await page.evaluate(() => document.activeElement && document.activeElement.id) === "accountSignOutBtn", "focus did not move to Sign out");
        assert((await page.textContent(".account-group")).includes("learner@example.invalid"), "Settings does not show the signed-in email");
        // M22.4 — signing in starts the first merge; auth is still one request.
        const authCalls = mock.calls.filter(x => x.path.startsWith("/auth/"));
        assert(authCalls.length === 1, `expected one auth request, got ${JSON.stringify(mock.paths())}`);
        const c = authCalls[0];
        assert(c.path === "/auth/v1/signup" && c.method === "POST" && c.apikey === APP_SUPABASE_KEY && c.auth === null, `sign-up request: ${JSON.stringify(c)}`);
        assert(c.body && c.body.email === "learner@example.invalid" && c.body.password === "correct horse" && Object.keys(c.body).length === 2, `sign-up body: ${JSON.stringify(c.body)}`);
        await settle(page);
        await page.waitForFunction(() => progress.sync && progress.sync.enrollmentJson, null, { timeout: 5000 });
        const after = await storageSnapshot(page);
        const s = JSON.parse(after[SESSION_KEY] || "null");
        const issued = mock.refresh.get("rt-1");
        assert(s && s.access_token === "at-1" && s.refresh_token === "rt-1" && typeof s.expires_at === "number" && issued
            && s.user.id === issued.user.id && s.user.email === "learner@example.invalid", `stored session: ${after[SESSION_KEY]}`);
        assert(UUID_RE.test(after[DEVICE_KEY] || ""), `device ID not created at sign-up: ${after[DEVICE_KEY]}`);
        assert(learnerData(after["learnArabic_progress_v2"]) === learnerData(before["learnArabic_progress_v2"]), `sign-up (and the first merge with an empty account) changed the learner's progress: ${learnerDiff(before["learnArabic_progress_v2"], after["learnArabic_progress_v2"])}`);
        const synced = JSON.parse(after["learnArabic_progress_v2"]).sync;
        assert(synced && synced.userId === issued.user.id && synced.lastSyncAt, `the first merge did not record the account: ${JSON.stringify(synced)}`);
        const added = Object.keys(after).filter(k => !(k in before)).sort();
        assert(JSON.stringify(added) === JSON.stringify([DEVICE_KEY, SESSION_KEY, "learnArabic_hlc_v1"].sort()), `sign-up created unexpected keys: ${added}`);
        // A reload keeps the session and syncs once: no second first merge,
        // no auth request, no repeat of the unchanged enrollment row.
        mock.calls.length = 0;
        await page.reload({ waitUntil: "load" });
        await page.waitForSelector("#view-home:not([hidden])");
        await settle(page);
        await page.click("#settingsToggle");
        await page.waitForSelector("#accountSignOutBtn");
        assert(JSON.stringify(mock.paths()) === JSON.stringify(["/rest/v1/rpc/sync_push"]), `after a reload: ${JSON.stringify(mock.paths())}`);
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });

    await check("M22.3: sign-in, and each failure in plain words (wrong password, email taken, weak password, bad email, rate limit, offline, server down)", async () => {
        const mock = makeAuthMock({ users: [{ email: "known@example.invalid", password: "right-password" }] });
        const { context, page, pageErrors } = await authPage(mock);
        const fail = [];
        async function attempt(mode, email, password, expectRe, label) {
            await openAccountDialog(page, mode);
            await submitAccount(page, email, password);
            let t;
            try { t = await errorText(page); } catch (e) { fail.push(`${label}: no error shown (${await page.textContent("#accountError").catch(() => "?")}, submit "${await page.textContent("#accountSubmit").catch(() => "?")}")`); await page.keyboard.press("Escape"); return; }
            if (!expectRe.test(t)) fail.push(`${label}: "${t}"`);
            const st = await page.evaluate((k) => ({ s: localStorage.getItem(k[0]), d: localStorage.getItem(k[1]), label: document.getElementById("accountSubmit").textContent }), [SESSION_KEY, DEVICE_KEY]);
            if (st.s !== null || st.d !== null) fail.push(`${label}: a failed attempt stored a session or device ID`);
            if (!/^(Sign in|Create account)$/.test(st.label)) fail.push(`${label}: submit label not restored: ${st.label}`);
            await page.keyboard.press("Escape");
        }
        await attempt("signin", "known@example.invalid", "wrong-password", /^Wrong email or password\.$/, "wrong password");
        await attempt("signin", "stranger@example.invalid", "whatever1", /^Wrong email or password\.$/, "unknown email");
        await attempt("signup", "known@example.invalid", "another-pass", /already registered/, "email taken");
        await attempt("signup", "new@example.invalid", "abc", /^Password should be at least 6 characters\.$/, "weak password");
        await attempt("signup", "not-an-email", "long-enough", /^That email address can.t be used\./, "bad email");
        mock.force["/auth/v1/token"] = { status: 429, body: { code: 429, error_code: "over_request_rate_limit", msg: "Request rate limit reached" } };
        await attempt("signin", "known@example.invalid", "right-password", /Too many attempts/, "rate limit");
        mock.force["/auth/v1/token"] = { status: 500, body: { code: 500, error_code: "unexpected_failure", msg: "boom" } };
        await attempt("signin", "known@example.invalid", "right-password", /went wrong on the server/, "server error");
        mock.force["/auth/v1/token"] = "abort";
        await attempt("signin", "known@example.invalid", "right-password", /Couldn.t reach the server/, "unreachable");
        // Offline: Playwright routes still answer an offline context, so the
        // route aborts too, as a real offline request never reaches a server.
        await context.setOffline(true);
        await attempt("signin", "known@example.invalid", "right-password", /You.re offline/, "offline");
        await context.setOffline(false);
        delete mock.force["/auth/v1/token"];
        assert(fail.length === 0, fail.join("\n"));
        // Then the right password signs in.
        const progressBefore = await page.evaluate(() => localStorage.getItem("learnArabic_progress_v2"));
        await openAccountDialog(page, "signin");
        assert(await page.getAttribute("#accountPassword", "autocomplete") === "current-password", "sign-in password field should be current-password");
        assert(await page.locator("#accountPasswordNote").count() === 0, "the no-reset note belongs to sign-up only");
        await submitAccount(page, "known@example.invalid", "right-password");
        await page.waitForSelector("#accountSignOutBtn", { timeout: 5000 });
        const last = mock.calls.filter(x => x.path.startsWith("/auth/")).pop();
        assert(last.path === "/auth/v1/token?grant_type=password" && last.auth === null && last.apikey === APP_SUPABASE_KEY, `sign-in request: ${JSON.stringify(last)}`);
        await settle(page);
        const st = await page.evaluate((k) => ({ s: JSON.parse(localStorage.getItem(k[0])), d: localStorage.getItem(k[1]), p: localStorage.getItem("learnArabic_progress_v2") }), [SESSION_KEY, DEVICE_KEY]);
        assert(st.s && st.s.user.email === "known@example.invalid" && UUID_RE.test(st.d || ""), `sign-in did not store the session and device ID: ${JSON.stringify(st)}`);
        assert(learnerData(st.p) === learnerData(progressBefore), `sign-in (and the first merge with an empty account) changed the learner's progress: ${learnerDiff(progressBefore, st.p)}`);
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });

    // Supabase's leaked-password protection (HaveIBeenPwned), in Auth's legacy
    // error shape: "pwned" in weak_password.reasons, its sentence last in msg
    // (fix_leaked_password_message_scope.md).
    await check("M22.3: a leaked password at sign-up gets its own message, with any other password rule kept; signing in with one still works", async () => {
        const mock = makeAuthMock({ users: [{ email: "known@example.invalid", password: "right-password" }] });
        const { context, page, pageErrors } = await authPage(mock);
        const fail = [];
        const PWNED = "Password is known to be weak and easy to guess, please choose a different one.";
        const LEAKED = "on a list of passwords leaked in data breaches, so it isn’t safe to use. Choose a different one.";
        const weak = (msg, reasons) => ({ status: 422, body: Object.assign({ code: 422, error_code: "weak_password", msg }, reasons ? { weak_password: { reasons } } : {}) });
        const cases = [
            ["leaked", weak(PWNED, ["pwned"]), "That password is " + LEAKED],
            ["leaked and too short", weak("Password should be at least 6 characters. " + PWNED, ["length", "pwned"]), "Password should be at least 6 characters. That password is also " + LEAKED],
            ["leaked, no reasons sent", weak(PWNED, null), "That password is " + LEAKED],
            ["too short only (unchanged)", weak("Password should be at least 6 characters.", ["length"]), "Password should be at least 6 characters."],
        ];
        for (const [label, reply, want] of cases) {
            mock.force["/auth/v1/signup"] = reply;
            await openAccountDialog(page, "signup");
            await submitAccount(page, "new@example.invalid", "password123");
            let t;
            try { t = await errorText(page); } catch (e) { fail.push(`${label}: no error shown`); await page.keyboard.press("Escape"); continue; }
            if (t !== want) fail.push(`${label}: "${t}"\n  want "${want}"`);
            const st = await page.evaluate((k) => ({ s: localStorage.getItem(k[0]), d: localStorage.getItem(k[1]), label: document.getElementById("accountSubmit").textContent }), [SESSION_KEY, DEVICE_KEY]);
            if (st.s !== null || st.d !== null) fail.push(`${label}: a refused sign-up stored a session or device ID`);
            if (st.label !== "Create account") fail.push(`${label}: submit label not restored: ${st.label}`);
            await page.keyboard.press("Escape");
        }
        delete mock.force["/auth/v1/signup"];
        assert(fail.length === 0, fail.join("\n"));
        // Supabase's docs: existing users can still sign in with a password a
        // newer rule rejects; the reply can carry a weak_password note.
        const u = mock.users.get("known@example.invalid");
        mock.force["/auth/v1/token?grant_type=password"] = { status: 200, body: Object.assign(mock.issue(u), { weak_password: { reasons: ["pwned"] } }) };
        await openAccountDialog(page, "signin");
        await submitAccount(page, "known@example.invalid", "right-password");
        await page.waitForSelector("#accountSignOutBtn", { timeout: 5000 });
        delete mock.force["/auth/v1/token?grant_type=password"];
        await settle(page);
        const st = await page.evaluate((k) => ({ s: JSON.parse(localStorage.getItem(k[0])), d: localStorage.getItem(k[1]) }), [SESSION_KEY, DEVICE_KEY]);
        assert(st.s && st.s.user.email === "known@example.invalid" && UUID_RE.test(st.d || ""), `signing in with a leaked password did not store the session and device ID: ${JSON.stringify(st)}`);
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });

    await check("M22.3: supabaseRequest() refreshes ahead of expiry and after a 401, one refresh at a time, and a refused refresh token signs out", async () => {
        const mock = makeAuthMock();
        const fail = [];
        const call = (page) => page.evaluate(() => supabaseRequest("/rest/v1/rpc/whoami", { body: {} })
            .then(d => ({ ok: true, d }), e => ({ ok: false, kind: e.kind, status: e.status })));
        const now = () => Math.floor(Date.now() / 1000);

        // (a) Without a session it refuses, and sends nothing.
        let { context, page, pageErrors } = await authPage(mock);
        let r = await call(page);
        if (r.ok || r.kind !== "signed-out" || mock.calls.length !== 0) fail.push(`no session: ${JSON.stringify(r)}, ${mock.calls.length} request(s)`);
        await context.close();

        // (b) 30 s before expiry: refresh first, then call with the new token.
        let s0 = mock.seed("a@example.invalid", "pw-aaaaaa");
        ({ context, page, pageErrors } = await authPage(mock, { session: storedSession(s0, now() + 30), sessionAfterLoad: true }));
        mock.calls.length = 0;
        r = await call(page);
        let st = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), SESSION_KEY);
        if (!r.ok || JSON.stringify(mock.paths()) !== JSON.stringify(["/auth/v1/token?grant_type=refresh_token", "/rest/v1/rpc/whoami"])) fail.push(`ahead of expiry: ${JSON.stringify(r)} ${JSON.stringify(mock.paths())}`);
        else {
            if (mock.calls[0].body.refresh_token !== s0.refresh_token || mock.calls[0].auth !== null) fail.push(`refresh request: ${JSON.stringify(mock.calls[0])}`);
            if (mock.calls[1].auth !== "Bearer " + st.access_token || st.access_token === s0.access_token) fail.push("the call after a refresh did not use the new access token");
            if (st.refresh_token === s0.refresh_token || st.expires_at < now() + 3000 || st.user.email !== "a@example.invalid") fail.push(`rotated session not stored: ${JSON.stringify(st)}`);
        }
        // (c) A valid-looking token the server rejects: one refresh, one retry.
        mock.access.get(st.access_token).valid = false;
        mock.calls.length = 0;
        r = await call(page);
        if (!r.ok || JSON.stringify(mock.paths()) !== JSON.stringify(["/rest/v1/rpc/whoami", "/auth/v1/token?grant_type=refresh_token", "/rest/v1/rpc/whoami"])) fail.push(`after a 401: ${JSON.stringify(r)} ${JSON.stringify(mock.paths())}`);
        // (d) Three calls at once near expiry: one refresh between them.
        await page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.expires_at = Math.floor(Date.now() / 1000) + 10; localStorage.setItem(k, JSON.stringify(s)); }, SESSION_KEY);
        mock.calls.length = 0;
        mock.refreshDelayMs = 150;
        const three = await page.evaluate(() => Promise.all([1, 2, 3].map(() => supabaseRequest("/rest/v1/rpc/whoami", { body: {} }).then(d => d.token, e => "ERR " + e.kind))));
        mock.refreshDelayMs = 0;
        const refreshes = mock.paths().filter(p => p.includes("refresh_token")).length;
        if (refreshes !== 1 || new Set(three).size !== 1 || three[0].startsWith("ERR")) fail.push(`concurrent calls: ${refreshes} refreshes, tokens ${JSON.stringify(three)}`);
        // (d2) The same without navigator.locks (older browsers): the in-tab
        // shared promise alone must keep it to one refresh.
        await page.evaluate((k) => {
            Object.defineProperty(navigator, "locks", { get: () => undefined, configurable: true });
            const s = JSON.parse(localStorage.getItem(k)); s.expires_at = Math.floor(Date.now() / 1000) + 10; localStorage.setItem(k, JSON.stringify(s));
        }, SESSION_KEY);
        mock.calls.length = 0;
        mock.refreshDelayMs = 150;
        const threeNoLocks = await page.evaluate(() => Promise.all([1, 2, 3].map(() => supabaseRequest("/rest/v1/rpc/whoami", { body: {} }).then(d => d.token, e => "ERR " + e.kind))));
        mock.refreshDelayMs = 0;
        const refreshesNoLocks = mock.paths().filter(p => p.includes("refresh_token")).length;
        if (refreshesNoLocks !== 1 || new Set(threeNoLocks).size !== 1 || threeNoLocks[0].startsWith("ERR")) fail.push(`concurrent calls without navigator.locks: ${refreshesNoLocks} refreshes, tokens ${JSON.stringify(threeNoLocks)}`);
        // (e) 429 on refresh: an error, and the session is kept.
        await page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.expires_at = Math.floor(Date.now() / 1000) + 10; localStorage.setItem(k, JSON.stringify(s)); }, SESSION_KEY);
        mock.force["/auth/v1/token"] = { status: 429, body: { code: 429, error_code: "over_request_rate_limit", msg: "Request rate limit reached" } };
        r = await call(page);
        delete mock.force["/auth/v1/token"];
        st = await page.evaluate((k) => localStorage.getItem(k), SESSION_KEY);
        if (r.ok || r.kind !== "rate-limited" || !st) fail.push(`refresh 429: ${JSON.stringify(r)}, session ${st ? "kept" : "lost"}`);
        // (f) A refused refresh token ends the session; the device ID stays.
        await page.evaluate((k) => { localStorage.setItem("learnArabic_deviceId_v1", "11111111-1111-4111-8111-111111111111"); const s = JSON.parse(localStorage.getItem(k)); s.refresh_token = "rt-unknown"; localStorage.setItem(k, JSON.stringify(s)); }, SESSION_KEY);
        r = await call(page);
        st = await page.evaluate((k) => ({ s: localStorage.getItem(k), d: localStorage.getItem("learnArabic_deviceId_v1") }), SESSION_KEY);
        if (r.ok || r.kind !== "session-expired" || st.s !== null || !st.d) fail.push(`refused refresh: ${JSON.stringify(r)} ${JSON.stringify(st)}`);
        if (pageErrors.length) fail.push(pageErrors.join(" | "));
        await context.close();

        // (g) Two tabs, one expiring session: navigator.locks serialises the
        // refreshes. The second tab may still read the old token (cross-tab
        // localStorage is eventually consistent, see §4.9); GoTrue's reuse
        // interval then answers it with the current session. Both tabs must
        // end on the same, live session.
        // Both tabs boot signed out and then share the session, so neither
        // one's boot-time sync (M22.4) refreshes before the race.
        const s1 = mock.seed("b@example.invalid", "pw-bbbbbb");
        ({ context, page, pageErrors } = await authPage(mock));
        const page2 = await context.newPage();
        await page2.goto(APP_URL, { waitUntil: "load" });
        await page2.waitForSelector("#view-home:not([hidden])");
        await page.evaluate(([k, s]) => localStorage.setItem(k, JSON.stringify(s)), [SESSION_KEY, storedSession(s1, now() + 10)]);
        await page2.waitForFunction((k) => !!localStorage.getItem(k), SESSION_KEY);
        const locks = await page.evaluate(() => !!(navigator.locks && navigator.locks.request));
        mock.calls.length = 0; mock.reused = 0;
        mock.refreshDelayMs = 300;
        const both = await Promise.all([call(page), call(page2)]);
        mock.refreshDelayMs = 0;
        const rf = mock.calls.filter(c => c.path.includes("refresh_token"));
        const final = await Promise.all([page, page2].map(p => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), SESSION_KEY)));
        const active = [...mock.refresh.entries()].filter(([, v]) => v.state === "active" && v.user.email === "b@example.invalid").map(([k]) => k);
        if (!locks) fail.push("navigator.locks is missing in this Chromium; the cross-tab refresh guard is not exercised");
        if (!both[0].ok || !both[1].ok) fail.push(`two tabs: ${JSON.stringify(both)}`);
        if (rf.length < 1 || rf.length > 2 || rf.length === 2 && mock.reused !== 1) fail.push(`two tabs: ${rf.length} refreshes, ${mock.reused} reuse(s)`);
        if (active.length !== 1 || !final[0] || !final[1]) fail.push(`two tabs: ${active.length} live refresh token(s); stored ${JSON.stringify(final.map(f => f && f.refresh_token))}`);
        console.log(`        two tabs: ${rf.length} refresh request(s) (${mock.reused} answered from the reuse interval); navigator.locks ${locks ? "present" : "missing"}`);
        if (pageErrors.length) fail.push(pageErrors.join(" | "));
        await context.close();
        assert(fail.length === 0, fail.join("\n"));
    });

    // M22.4 — sign-out is D9's: one last sync, then the device is cleared.
    // What's left after the reload is a fresh, signed-out app.
    const SYNC_PUSH = "/rest/v1/rpc/sync_push";
    const idbEventCount = (page) => page.evaluate(async () => {
        const db = await safeIdbOpen();
        if (!db) return -1;
        return new Promise((resolve) => {
            try {
                const q = db.transaction(IDB_STORE_EVENTS).objectStore(IDB_STORE_EVENTS).count();
                q.onsuccess = () => resolve(q.result);
                q.onerror = () => resolve(-2);
            } catch (e) { resolve(-3); }
        });
    });
    const addIdbEvent = (page) => page.evaluate(() => safeIdbPut(IDB_STORE_EVENTS, { objectId: "lex_kitab", ts: Date.now(), type: "qa" }));
    // After the device was cleared and reloaded: what learner data is left.
    async function clearedState(page) {
        await page.waitForSelector("#emphasisModal .emphasis-option", { timeout: 5000 });   // onboarding
        const after = await storageSnapshot(page);
        const prog = JSON.parse(after["learnArabic_progress_v2"] || "{}");
        return {
            after,
            leftovers: [
                after[SESSION_KEY] !== undefined && "the session",
                "sync" in prog && "progress.sync",
                prog.onboarded === true && "onboarded",
                (prog.lessonsCompleted || []).length && "lessonsCompleted",
                (prog.mastered || []).length && "mastered",
                (await idbEventCount(page)) !== 0 && "IndexedDB events",
            ].filter(Boolean),
        };
    }
    const itemOnServer = (mock, uid, set, item) => mock.sync.rows(uid).set_items.find(r => r.set === set && r.item === item);

    await check("M22.3 / M22.4 (D9): sign-out syncs first, ends the session here and on the server (best effort), clears the learner's data, keeps the device ID, escapes the email", async () => {
        const fail = [];
        for (const variant of ["ok", "logout unreachable"]) {
            const mock = makeAuthMock();
            const s = mock.seed("<img src=x onerror=window.__xss=1>@example.invalid", "pw-cccccc");
            const { context, page, pageErrors } = await authPage(mock, { session: storedSession(s) });
            await settle(page);
            // A change not synced yet, and an interaction event in IndexedDB.
            await page.evaluate(() => { progress.lessonsCompleted.push("a1-u1-l2"); saveProgress(); });
            await addIdbEvent(page);
            const before = await storageSnapshot(page);
            await page.click("#settingsToggle");
            await page.waitForSelector("#accountSignOutBtn");
            const shown = await page.evaluate(() => ({
                text: document.querySelector(".account-group").textContent, img: document.querySelectorAll(".account-group img").length,
                status: document.getElementById("syncStatus") && document.getElementById("syncStatus").textContent,
                role: document.getElementById("syncStatus") && document.getElementById("syncStatus").getAttribute("role"),
            }));
            if (!shown.text.includes("<img src=x") || shown.img !== 0) fail.push(`${variant}: the email was not shown as text: ${JSON.stringify(shown)}`);
            if (shown.role !== "status" || !/^Synced just now$/.test(shown.status || "")) fail.push(`${variant}: sync status line: ${JSON.stringify(shown)}`);
            if (/doesn.t sync yet/.test(shown.text)) fail.push(`${variant}: M22.3's preview note is still shown`);
            if (variant !== "ok") mock.force["/auth/v1/logout"] = "abort";
            // The same learner on another device, with its own session.
            const elsewhere = mock.issue(mock.users.get(s.user.email));
            // A save that lands while the device is being cleared (a timer,
            // a late callback) must not write the learner's data back.
            await page.evaluate(() => {
                const del = indexedDB.deleteDatabase.bind(indexedDB);
                indexedDB.deleteDatabase = (name) => { progress.lessonsCompleted.push("late-save"); saveProgress(); return del(name); };
            });
            mock.calls.length = 0;
            await Promise.all([page.waitForEvent("load", { timeout: 10000 }), page.click("#accountSignOutBtn")]);
            const { after, leftovers } = await clearedState(page);
            if (leftovers.length) fail.push(`${variant}: left on the device after sign-out: ${leftovers.join(", ")}`);
            if (after[DEVICE_KEY] !== before[DEVICE_KEY] || !after["learnArabic_hlc_v1"]) fail.push(`${variant}: sign-out changed the device ID or the HLC key`);
            const paths = mock.paths();
            const iPush = paths.indexOf(SYNC_PUSH), iOut = paths.indexOf("/auth/v1/logout?scope=local");
            if (iPush === -1 || iOut === -1 || iPush > iOut) fail.push(`${variant}: expected the last sync, then logout: ${JSON.stringify(paths)}`);
            const pushed = itemOnServer(mock, s.user.id, "lessonsCompleted", "a1-u1-l2");
            if (!pushed || pushed.present !== true) fail.push(`${variant}: the last sync did not push the unsynced lesson`);
            const lo = mock.calls.filter(c => c.path.startsWith("/auth/v1/logout"));
            if (lo.length !== 1 || lo[0].path !== "/auth/v1/logout?scope=local" || lo[0].auth !== "Bearer " + s.access_token || lo[0].apikey !== APP_SUPABASE_KEY) fail.push(`${variant}: logout request ${JSON.stringify(lo)}`);
            if (variant === "ok" && (mock.access.get(s.access_token).valid || mock.refresh.has(s.refresh_token))) fail.push("the server session was not ended");
            const other = mock.refresh.get(elsewhere.refresh_token);
            if (!other || other.state !== "active") fail.push(`${variant}: signing out here ended the learner's session on another device`);
            if (await page.evaluate(() => window.__xss)) fail.push(`${variant}: injected markup ran`);
            if (pageErrors.length) fail.push(`${variant}: ${pageErrors.join(" | ")}`);
            await context.close();
        }
        assert(fail.length === 0, fail.join("\n"));
    });

    /* ---------------------------------------------------------------------- */
    /* M22.4 — the sync loop (m22_implementation_scope.md §6), against        */
    /* tools/sync-push-mock.js                                                */
    /* ---------------------------------------------------------------------- */
    // A shared case through the mock, as tools/sync-cases-to-sql.js runs it
    // through sync_push: a case with events or snapshots runs in seq mode, a
    // snapshot's `covers` (event ids) becomes covers_seq (the largest seq
    // among them), and the last call pulls from seq 0. Throws what the mock
    // throws; a wrong snapshot_stored goes into `fail`.
    function caseThroughMock(c, fail) {
        const srv = createSyncServer();
        srv.seed("u", c.start || {});
        const seqMode = c.pushes.some(p => p.events || p.snapshot);
        c.pushes.forEach((p, j) => {
            const body = {};
            if (p.fields) body.fields = p.fields;
            if (p.set_items) body.set_items = p.set_items;
            if (p.events) body.events = p.events;
            if (seqMode) body.since_seq = 0;
            if (p.snapshot) {
                const { covers, ...snap } = p.snapshot;
                const ids = new Set(covers || []);
                snap.covers_seq = srv.events("u").filter(e => ids.has(e.event_id)).reduce((m, e) => Math.max(m, e.seq), 0);
                body.snapshot = snap;
            }
            const r = srv.push("u", body);
            if (p.expect_stored !== undefined && r.snapshot_stored !== p.expect_stored) fail.push(`${c.id} push ${j + 1}: snapshot_stored ${r.snapshot_stored}, want ${p.expect_stored}`);
        });
        return { srv, last: seqMode ? srv.push("u", { since_seq: 0 }) : null };
    }

    await check("M22.4: the sync_push mock (tools/sync-push-mock.js, ported from sync.sql and sync_events.sql) passes the shared cases", async () => {
        const { cases } = JSON.parse(fs.readFileSync(path.join(ROOT, "supabase/testing/sync_cases.json"), "utf8"));
        const byKey = (key) => (a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0);
        const fail = [];
        for (const c of cases) {
            let srv, last;
            try { ({ srv, last } = caseThroughMock(c, fail)); } catch (e) { fail.push(`${c.id}: threw ${e.message}`); continue; }
            if (c.expected.events !== undefined) {
                const ids = last.events.map(e => e.event_id);
                if (canon(ids) !== canon(c.expected.events)) fail.push(`${c.id} events from seq 0:\n  got  ${canon(ids)}\n  want ${canon(c.expected.events)}`);
            }
            if (c.expected.snapshot_hlc !== undefined) {
                const h = last.snapshot ? last.snapshot.as_of_hlc : null;
                if (h !== c.expected.snapshot_hlc) fail.push(`${c.id}: latest snapshot ${h}, want ${c.expected.snapshot_hlc}`);
            }
            const got = srv.rows("u");
            const gf = canon(got.fields.slice().sort(byKey(r => r.field))), wf = canon((c.expected.fields || []).slice().sort(byKey(r => r.field)));
            const gi = canon(got.set_items.slice().sort(byKey(r => r.set + "\u0000" + r.item))), wi = canon((c.expected.set_items || []).slice().sort(byKey(r => r.set + "\u0000" + r.item)));
            if (gf !== wf) fail.push(`${c.id} fields:\n  got  ${gf}\n  want ${wf}`);
            if (gi !== wi) fail.push(`${c.id} set_items:\n  got  ${gi}\n  want ${wi}`);
            for (const [day, n] of Object.entries(c.expected.daily_totals || {})) {
                const t = got.fields.filter(r => r.field.startsWith("dailyProgress/") && r.value && r.value.date === day).reduce((sum, r) => sum + r.value.count, 0);
                if (t !== n) fail.push(`${c.id}: daily total ${day} = ${t}, want ${n}`);
            }
        }
        // A push is applied whole or not at all, as one transaction.
        const srv = createSyncServer();
        let threw = null;
        try { srv.push("u", { fields: [{ field: "emphasis", value: "general", hlc: "000000000000001.000000", device_id: "d" }, { field: "dailyGoal", value: 5, hlc: "bad", device_id: "d" }] }); } catch (e) { threw = e.code; }
        if (threw !== "23514" || srv.rows("u").fields.length !== 0) fail.push(`a push with a bad row: threw ${threw}, stored ${srv.rows("u").fields.length} row(s)`);
        console.log(`        ${cases.length} shared case(s) through the mock`);
        assert(fail.length === 0, fail.join("\n"));
    });

    await check("M22.4 / D5: the first merge — the account wins single values, the device's set items are added, value-ordered fields merge by value, today's goal counts other devices", async () => {
        const mock = makeAuthMock({ users: [{ email: "g@example.invalid", password: "pw-gggggg" }] });
        const uid = mock.users.get("g@example.invalid").id;
        const old = "000000000000100.000000";
        const todayLocal = new Date();
        const today = `${todayLocal.getFullYear()}-${String(todayLocal.getMonth() + 1).padStart(2, "0")}-${String(todayLocal.getDate()).padStart(2, "0")}`;
        const row = (field, value) => ({ field, value, hlc: old, device_id: "dev-other" });
        const OWN_DEV = "33333333-3333-4333-8333-333333333333";
        const item = (set, id, present) => ({ set, item: id, present, hlc: old, device_id: "dev-other" });
        mock.sync.seed(uid, {
            fields: [row("emphasis", "quranic"), row("dailyGoal", 25), row("quizBest", 15), row("onboarded", true),
                row("dailyProgress/dev-other", { date: today, count: 3 }), row("dailyProgress/dev-older", { date: "2020-01-01", count: 9 }),
                // This device signed in here earlier today, and was cleared since (D9).
                { field: "dailyProgress/" + OWN_DEV, value: { date: today, count: 4 }, hlc: old, device_id: OWN_DEV }],
            set_items: [
                item("lessonsCompleted", "a1-u1-l1", false),   // removed on the account, earlier: the device's copy wins
                item("lessonsCompleted", "a1-u1-l2", true),
                item("mastered", "lex_bayt", true),
                item("mastered", "lex_qalam", false),          // a removal the device has nothing to say about
            ],
        });
        const seed = { onboarded: true, emphasis: "both", dailyGoal: 10, quizBest: 12, lessonsCompleted: ["a1-u1-l1"], mastered: ["lex_kitab"],
            placementResult: { reading: { level: "A1" } }, dailyProgress: { date: todayLocal.toDateString(), count: 2 } };
        const { context, page, pageErrors } = await authPage(mock, { progress: seed });
        await page.evaluate((d) => localStorage.setItem("learnArabic_deviceId_v1", d), OWN_DEV);
        assert(await page.evaluate(() => todaysGoalCount()) === 2, "signed out, today's goal should count this device only");
        await openAccountDialog(page, "signin");
        await submitAccount(page, "g@example.invalid", "pw-gggggg");
        await page.waitForSelector("#accountSignOutBtn", { timeout: 5000 });
        const done = await settle(page);
        const dev = await page.evaluate(() => getDeviceId());
        const st = await page.evaluate(() => ({
            emphasis: progress.emphasis, dailyGoal: progress.dailyGoal, quizBest: progress.quizBest, onboarded: progress.onboarded,
            placement: progress.placementResult, lessons: progress.lessonsCompleted.slice().sort(), mastered: progress.mastered.slice().sort(),
            goal: todaysGoalCount(), userId: progress.sync.userId,
        }));
        const fail = [];
        if (done.pending !== 0 || done.state !== "idle") fail.push(`not settled: ${JSON.stringify(done)}`);
        if (st.userId !== uid) fail.push(`progress.sync.userId ${st.userId}`);
        if (st.emphasis !== "quranic" || st.dailyGoal !== 25) fail.push(`the account's single values should win: emphasis ${st.emphasis}, dailyGoal ${st.dailyGoal}`);
        if (canon(st.placement) !== canon(seed.placementResult)) fail.push(`the device's placement should stay (the account has none): ${JSON.stringify(st.placement)}`);
        if (st.quizBest !== 15 || st.onboarded !== true) fail.push(`value-ordered fields: quizBest ${st.quizBest} (the account's 15 is larger), onboarded ${st.onboarded}`);
        if (canon(st.lessons) !== canon(["a1-u1-l1", "a1-u1-l2"])) fail.push(`lessonsCompleted ${JSON.stringify(st.lessons)}`);
        if (canon(st.mastered) !== canon(["lex_bayt", "lex_kitab"])) fail.push(`mastered ${JSON.stringify(st.mastered)}`);
        if (st.goal !== 7) fail.push(`today's goal should be 4 here (the account's earlier count for this device is larger) + 3 on the other device, got ${st.goal}`);
        const server = mock.sync.rows(uid);
        const f = (name) => { const r = server.fields.find(x => x.field === name); return r && r.value; };
        if (f("emphasis") !== "quranic" || f("dailyGoal") !== 25 || f("quizBest") !== 15) fail.push(`server single values: ${canon(server.fields)}`);
        const emRow = server.fields.find(x => x.field === "emphasis");
        if (emRow.hlc !== old || emRow.device_id !== "dev-other") fail.push(`the account's emphasis should win untouched, not be pushed back: ${canon(emRow)}`);
        if (canon(f("placementResult")) !== canon(seed.placementResult)) fail.push(`the device's placement was not pushed: ${canon(f("placementResult"))}`);
        if (dev !== OWN_DEV) fail.push(`the device ID changed at sign-in: ${dev}`);
        if (canon(f("dailyProgress/" + dev)) !== canon({ date: today, count: 4 })) fail.push(`this device's daily row: ${canon(f("dailyProgress/" + dev))}`);
        const l1 = itemOnServer(mock, uid, "lessonsCompleted", "a1-u1-l1");
        if (!l1 || l1.present !== true || l1.device_id !== dev || !(l1.hlc > old)) fail.push(`the device's lesson should beat the older removal: ${canon(l1)}`);
        const kitab = itemOnServer(mock, uid, "mastered", "lex_kitab"), qalam = itemOnServer(mock, uid, "mastered", "lex_qalam");
        if (!kitab || kitab.present !== true) fail.push(`the device's mastered word was not pushed: ${canon(kitab)}`);
        if (!qalam || qalam.present !== false) fail.push(`an untouched removal changed: ${canon(qalam)}`);
        if (pageErrors.length) fail.push(pageErrors.join(" | "));
        await context.close();
        assert(fail.length === 0, fail.join("\n"));
    });

    await check("M29.1f / §10 P10: a signed-in learner's language syncs: nothing is sent before they pick, the account's language wins at the first merge, and a new choice is stamped and pushed", async () => {
        const fail = [];
        const old = "000000000000100.000000";
        // An account with a language, and a device that picked another.
        {
            const mock = makeAuthMock({ users: [{ email: "l@example.invalid", password: "pw-llllll" }] });
            const uid = mock.users.get("l@example.invalid").id;
            mock.sync.seed(uid, { fields: [{ field: "lang", value: "xx", hlc: old, device_id: "dev-other" }], set_items: [] });
            const { context, page, pageErrors } = await authPage(mock, { progress: { onboarded: true, emphasis: "both", lang: "en" } });
            await openAccountDialog(page, "signin");
            await submitAccount(page, "l@example.invalid", "pw-llllll");
            await page.waitForSelector("#accountSignOutBtn", { timeout: 5000 });
            const done = await settle(page);
            const st = await page.evaluate(() => ({ lang: progress.lang, saved: JSON.parse(localStorage.getItem(STORAGE_KEY)).lang, html: document.documentElement.lang }));
            const row = () => mock.sync.rows(uid).fields.find(x => x.field === "lang");
            if (done.pending !== 0 || done.state !== "idle") fail.push(`not settled: ${JSON.stringify(done)}`);
            if (st.lang !== "xx" || st.saved !== "xx") fail.push(`the account's language should win at the first merge: progress.lang ${st.lang}, saved ${st.saved}`);
            if (st.html !== "en") fail.push(`the page should stay in its language until its next load: <html lang=${st.html}>`);
            const r0 = row();
            if (!r0 || r0.value !== "xx" || r0.hlc !== old || r0.device_id !== "dev-other") fail.push(`the account's row should be untouched: ${canon(r0)}`);
            await page.evaluate(async () => { progress.lang = "xx-rtl"; saveProgress(); await syncNow(); });
            await settle(page);
            const r1 = row(), dev = await page.evaluate(() => getDeviceId());
            if (!r1 || r1.value !== "xx-rtl" || !(r1.hlc > old) || r1.device_id !== dev) fail.push(`a new choice should be pushed: ${canon(r1)}`);
            if (pageErrors.length) fail.push("page errors: " + pageErrors.join("; "));
            await context.close();
        }
        // A device that never picked, and an account with none: no lang row.
        {
            const mock = makeAuthMock({ users: [{ email: "m@example.invalid", password: "pw-mmmmmm" }] });
            const uid = mock.users.get("m@example.invalid").id;
            const { context, page, pageErrors } = await authPage(mock, { progress: { onboarded: true, emphasis: "both" } });
            await openAccountDialog(page, "signin");
            await submitAccount(page, "m@example.invalid", "pw-mmmmmm");
            await page.waitForSelector("#accountSignOutBtn", { timeout: 5000 });
            await settle(page);
            const st = await page.evaluate(() => ({ has: Object.prototype.hasOwnProperty.call(progress, "lang"), read: syncReadField(progress, "lang") === undefined }));
            if (st.has || !st.read) fail.push(`a device that never picked: progress has lang ${st.has}, syncReadField undefined ${st.read}`);
            if (mock.sync.rows(uid).fields.some(x => x.field === "lang")) fail.push("a lang row was pushed for a learner who never picked");
            if (pageErrors.length) fail.push("page errors: " + pageErrors.join("; "));
            await context.close();
        }
        assert(fail.length === 0, fail.join("\n"));
    });

    await check("M22.4: two browser contexts sharing the mock converge (added and removed set items, single values, the later edit wins)", async () => {
        const mock = makeAuthMock();
        const s = mock.seed("h@example.invalid", "pw-hhhhhh");
        const s2 = mock.issue(mock.users.get("h@example.invalid"));
        const A = await authPage(mock, { session: storedSession(s), progress: { onboarded: true, emphasis: "both", lessonsCompleted: ["a1-u1-l1"], mastered: ["lex_kitab"] } });
        await settle(A.page);
        const B = await authPage(mock, { session: storedSession(s2), progress: { onboarded: true, emphasis: "both", lessonsCompleted: [], mastered: ["lex_bayt"], quizBest: 4 } });
        await settle(B.page);
        await A.page.evaluate(() => syncNow());
        await A.page.evaluate(() => { progress.lessonsCompleted.push("a1-u1-l3"); progress.mastered = progress.mastered.filter(x => x !== "lex_bayt"); saveProgress(); });
        await B.page.evaluate(() => { progress.emphasis = "general"; saveProgress(); });
        await A.page.waitForTimeout(20);   // A's edit is later on the wall clock
        await A.page.evaluate(() => { progress.emphasis = "quranic"; saveProgress(); });
        for (const p of [B.page, A.page, B.page]) await p.evaluate(() => syncNow());
        const view = (page) => page.evaluate(() => ({ emphasis: progress.emphasis, quizBest: progress.quizBest, lessons: progress.lessonsCompleted.slice().sort(), mastered: progress.mastered.slice().sort(), pending: syncPendingCount(), goal: todaysGoalCount() }));
        const va = await view(A.page), vb = await view(B.page);
        const want = { emphasis: "quranic", quizBest: 4, lessons: ["a1-u1-l1", "a1-u1-l3"], mastered: ["lex_kitab"], pending: 0, goal: 0 };
        const errs = [...A.pageErrors, ...B.pageErrors];
        await A.context.close();
        await B.context.close();
        assert(canon(va) === canon(want) && canon(vb) === canon(want), `A ${canon(va)}\nB ${canon(vb)}\nwant ${canon(want)}`);
        assert(errs.length === 0, errs.join(" | "));
    });

    await check("M22.4: an edit made while a sync is in flight keeps its newer clock, stays pending, and goes out on the next sync", async () => {
        const mock = makeAuthMock();
        const s = mock.seed("j@example.invalid", "pw-jjjjjj");
        const { context, page, pageErrors } = await authPage(mock, { session: storedSession(s) });
        await settle(page);
        let release;
        mock.syncHold = new Promise((r) => { release = r; });
        mock.calls.length = 0;
        await page.evaluate(() => { window.__qaSync = syncNow(); });
        await page.waitForFunction(() => syncState === "syncing");
        for (let i = 0; i < 50 && !mock.paths().includes(SYNC_PUSH); i++) await page.waitForTimeout(20);
        assert(mock.paths().includes(SYNC_PUSH), "the sync request never reached the mock");
        await page.evaluate(() => { progress.emphasis = "general"; progress.lessonsCompleted = progress.lessonsCompleted.filter(x => x !== "a1-u1-l1"); progress.lessonsCompleted.push("a1-u1-l4"); saveProgress(); });
        mock.syncHold = null;
        release();
        await page.evaluate(() => window.__qaSync);
        const mid = await page.evaluate(() => ({ emphasis: progress.emphasis, lessons: progress.lessonsCompleted.slice(), pending: syncPendingCount() }));
        assert(mid.emphasis === "general" && mid.lessons.includes("a1-u1-l4") && !mid.lessons.includes("a1-u1-l1"), `the response overwrote an edit made during the sync: ${canon(mid)}`);
        await settle(page);
        const server = mock.sync.rows(s.user.id);
        const emph = server.fields.find(r => r.field === "emphasis");
        const l4 = itemOnServer(mock, s.user.id, "lessonsCompleted", "a1-u1-l4"), l1 = itemOnServer(mock, s.user.id, "lessonsCompleted", "a1-u1-l1");
        assert(emph && emph.value === "general" && l4 && l4.present === true && l1 && l1.present === false, `the edit never reached the account: ${canon(emph)} ${canon(l4)} ${canon(l1)}`);
        assert(await page.evaluate(() => syncPendingCount()) === 0, "still pending after the follow-up sync");
        assert(mock.paths().filter(p => p === SYNC_PUSH).length === 2, `expected two syncs, got ${JSON.stringify(mock.paths())}`);
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });

    await check("M22.4: offline, a lesson studied, then online — the change pushes on reconnect (criterion 3); saves schedule a sync, the status line and “Sync now” follow", async () => {
        const mock = makeAuthMock();
        const s = mock.seed("i@example.invalid", "pw-iiiiii");
        const { context, page, pageErrors } = await authPage(mock, { session: storedSession(s) });
        await settle(page);
        const fail = [];
        // A save that changed nothing schedules nothing.
        if (await page.evaluate(() => { saveProgress(); return !!_syncTimer; })) fail.push("a save with no change scheduled a sync");
        // Offline: Playwright routes still answer an offline context, so the route aborts too.
        await context.setOffline(true);
        mock.force[SYNC_PUSH] = "abort";
        const before = await page.evaluate(() => ({ lessons: progress.lessonsCompleted.slice(), practice: (progress.practiceLessonsCompleted || []).slice() }));
        const lessonId = await page.evaluate(() => Object.keys(lessons)[0]);
        await page.evaluate((id) => startLesson(id), lessonId);
        await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
        await walkActiveLessonToCompletion(page, lessonId);
        const queued = await page.evaluate(() => ({ timer: !!_syncTimer, pending: syncPendingCount(), state: syncState }));
        if (!queued.timer || queued.pending === 0) fail.push(`studying offline should leave pending changes and a scheduled sync: ${canon(queued)}`);
        if (queued.state !== "offline") fail.push(`going offline should show in the state: ${queued.state}`);
        // The scheduled sync runs (now, not in 30 s): it fails and backs off.
        const r = await page.evaluate(() => syncNow().then(x => ({ ok: x.ok, kind: x.error && x.error.kind })));
        if (r.ok || r.kind !== "network") fail.push(`offline sync: ${canon(r)}`);
        await page.click("#settingsToggle");
        await page.waitForSelector("#syncStatus");
        const offlineText = await page.textContent("#syncStatus");
        if (!/^Offline: changes will sync when you.re back online$/.test(offlineText)) fail.push(`offline status: "${offlineText}"`);
        if (!(await page.evaluate(() => !!_syncTimer && syncPendingCount() > 0))) fail.push("a failed sync should keep the changes pending and retry later");
        // Reconnect: the `online` event syncs.
        delete mock.force[SYNC_PUSH];
        mock.calls.length = 0;
        await context.setOffline(false);
        try { await page.waitForFunction(() => syncPendingCount() === 0 && !_syncRunning && syncState === "idle", null, { timeout: 5000 }); }
        catch (e) { fail.push(`reconnecting did not sync: ${JSON.stringify(mock.paths())}`); }
        const after = await page.evaluate(() => ({ lessons: progress.lessonsCompleted.slice(), practice: (progress.practiceLessonsCompleted || []).slice() }));
        const added = [...after.lessons.filter(x => !before.lessons.includes(x)).map(x => ["lessonsCompleted", x]), ...after.practice.filter(x => !before.practice.includes(x)).map(x => ["practiceLessonsCompleted", x])];
        if (!added.length) fail.push("finishing the lesson added nothing to a synced set");
        for (const [set, id] of added) { const it = itemOnServer(mock, s.user.id, set, id); if (!it || it.present !== true) fail.push(`${set}/${id} did not reach the account`); }
        const onlineText = await page.textContent("#syncStatus");
        if (onlineText !== "Synced just now") fail.push(`status after reconnecting: "${onlineText}"`);
        // A sync that fails while online says so.
        mock.force[SYNC_PUSH] = { status: 500, body: { code: "XX000", message: "boom" } };
        await page.evaluate(() => syncNow());
        const errText = await page.textContent("#syncStatus");
        if (errText !== "Couldn’t sync, will retry") fail.push(`status after a server error: "${errText}"`);
        delete mock.force[SYNC_PUSH];
        // "Sync now".
        mock.calls.length = 0;
        await page.click("#accountSyncBtn");
        await page.waitForFunction(() => !_syncRunning && syncState === "idle" && document.getElementById("syncStatus").textContent === "Synced just now", null, { timeout: 5000 }).catch(() => fail.push(`“Sync now” did not end synced: ${JSON.stringify(mock.paths())}`));
        if (!mock.paths().includes(SYNC_PUSH)) fail.push("“Sync now” sent no sync");
        // Hiding the page syncs (keepalive).
        mock.calls.length = 0;
        await page.evaluate(() => { progress.emphasis = "general"; saveProgress(); Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
        await settle(page);
        if (!mock.paths().includes(SYNC_PUSH) || !mock.sync.rows(s.user.id).fields.some(x => x.field === "emphasis" && x.value === "general")) fail.push(`hiding the page did not sync: ${JSON.stringify(mock.paths())}`);
        if (pageErrors.length) fail.push(pageErrors.join(" | "));
        await context.close();
        assert(fail.length === 0, fail.join("\n"));
    });

    await check("M22.4 / D9: a failed last sync says what hasn't synced; Cancel keeps everything, “Sign out anyway” clears the device", async () => {
        const mock = makeAuthMock();
        const s = mock.seed("d@example.invalid", "pw-dddddd");
        const { context, page, pageErrors } = await authPage(mock, { session: storedSession(s) });
        await settle(page);
        await page.evaluate(() => { progress.lessonsCompleted.push("a1-u1-l2"); progress.mastered.push("lex_bayt", "lex_qalam"); saveProgress(); });
        await addIdbEvent(page);
        mock.force[SYNC_PUSH] = "abort";
        const before = await storageSnapshot(page);
        const fail = [];
        await page.click("#settingsToggle");
        await page.click("#accountSignOutBtn");
        await page.waitForSelector("#signOutWarnTitle", { timeout: 5000 });
        const warn = await page.evaluate(() => {
            const card = document.querySelector("#emphasisModal .modal-card");
            return {
                role: card.getAttribute("role"), modal: card.getAttribute("aria-modal"), title: document.getElementById(card.getAttribute("aria-labelledby")).textContent,
                text: document.getElementById("signOutWarnText").textContent, items: [...document.querySelectorAll("#signOutWarnList li")].map(li => li.textContent),
                focus: document.activeElement && document.activeElement.id,
            };
        });
        if (warn.role !== "dialog" || warn.modal !== "true" || warn.title !== "Sign out without syncing?") fail.push(`warning semantics: ${canon(warn)}`);
        if (!/couldn.t be synced/.test(warn.text) || !/these are lost/.test(warn.text) || /offline/i.test(warn.text)) fail.push(`warning text: "${warn.text}"`);
        if (canon(warn.items) !== canon(["1 lesson", "2 mastered words"])) fail.push(`what hasn't synced: ${JSON.stringify(warn.items)}`);
        if (warn.focus !== "signOutCancelBtn") fail.push(`focus: ${warn.focus}`);
        await page.keyboard.press("Escape");
        if (!(await page.$("#signOutWarnTitle"))) fail.push("Escape closed the warning without a choice");
        await page.click("#signOutCancelBtn");
        await page.waitForSelector("#accountSignOutBtn");
        const kept = await storageSnapshot(page);
        const back = await page.evaluate(() => ({ focus: document.activeElement && document.activeElement.id, disabled: [...document.querySelectorAll(".account-group button")].filter(b => b.disabled).map(b => b.id), pending: syncPendingCount() }));
        if (back.focus !== "accountSignOutBtn" || back.disabled.length) fail.push(`after Cancel: ${canon(back)}`);
        if (kept[SESSION_KEY] !== before[SESSION_KEY] || learnerData(kept["learnArabic_progress_v2"]) !== learnerData(before["learnArabic_progress_v2"]) || back.pending !== 3) fail.push("Cancel did not keep the session and the unsynced changes");
        if (await idbEventCount(page) !== 1) fail.push("Cancel did not keep IndexedDB");
        // The same offline: the text says so.
        await context.setOffline(true);
        await page.click("#accountSignOutBtn");
        await page.waitForSelector("#signOutWarnTitle", { timeout: 5000 });
        const offlineText = await page.textContent("#signOutWarnText");
        if (!/^You.re offline/.test(offlineText)) fail.push(`offline warning: "${offlineText}"`);
        await context.setOffline(false);
        mock.calls.length = 0;
        await Promise.all([page.waitForEvent("load", { timeout: 10000 }), page.click("#signOutAnywayBtn")]);
        const { after, leftovers } = await clearedState(page);
        if (leftovers.length) fail.push(`left on the device after “Sign out anyway”: ${leftovers.join(", ")}`);
        if (after[DEVICE_KEY] !== before[DEVICE_KEY]) fail.push("“Sign out anyway” changed the device ID");
        if (!mock.paths().includes("/auth/v1/logout?scope=local")) fail.push(`no logout for this session: ${JSON.stringify(mock.paths())}`);
        if (itemOnServer(mock, s.user.id, "lessonsCompleted", "a1-u1-l2")) fail.push("the unsynced lesson reached the account after all");
        if (pageErrors.length) fail.push(pageErrors.join(" | "));
        await context.close();
        assert(fail.length === 0, fail.join("\n"));
    });

    await check("M22.4 / D10: “Delete my account” needs a deliberate confirmation, calls delete_my_account, then clears the device; a failure deletes nothing", async () => {
        const mock = makeAuthMock();
        const s = mock.seed("e@example.invalid", "pw-eeeeee");
        const other = mock.seed("f@example.invalid", "pw-ffffff");
        mock.sync.seed(other.user.id, { fields: [{ field: "emphasis", value: "quranic", hlc: "000000000000001.000000", device_id: "dev-b" }] });
        const { context, page, pageErrors } = await authPage(mock, { session: storedSession(s) });
        await settle(page);
        await addIdbEvent(page);
        const fail = [];
        if (!mock.sync.rows(s.user.id).set_items.length) fail.push("the account had no rows to delete");
        const before = await storageSnapshot(page);
        await page.click("#settingsToggle");
        await page.click("#accountDeleteBtn");
        await page.waitForSelector("#deleteAccountTitle");
        const d = await page.evaluate(() => {
            const card = document.querySelector("#emphasisModal .modal-card");
            const box = document.getElementById("deleteConfirm");
            return {
                role: card.getAttribute("role"), modal: card.getAttribute("aria-modal"), title: document.getElementById(card.getAttribute("aria-labelledby")).textContent,
                items: [...card.querySelectorAll(".account-list li")].map(li => li.textContent), labelled: !!box.closest("label"),
                disabled: document.getElementById("deleteAccountConfirmBtn").disabled, focus: document.activeElement && document.activeElement.id,
                alert: document.getElementById("deleteError").getAttribute("role"),
            };
        });
        if (d.role !== "dialog" || d.modal !== "true" || d.title !== "Delete your account?" || d.alert !== "alert") fail.push(`dialog semantics: ${canon(d)}`);
        if (d.items.length !== 3 || !/email/.test(d.items[0]) || !/progress saved to it/.test(d.items[1]) || !/this device/.test(d.items[2])) fail.push(`what it deletes: ${JSON.stringify(d.items)}`);
        if (!d.disabled || !d.labelled || d.focus !== "deleteConfirm") fail.push(`the delete button needs the checkbox first: ${canon(d)}`);
        mock.calls.length = 0;
        await page.click("#deleteAccountConfirmBtn", { force: true });
        if (mock.calls.length) fail.push("the disabled delete button sent a request");
        await page.check("#deleteConfirm");
        if (await page.evaluate(() => document.getElementById("deleteAccountConfirmBtn").disabled)) fail.push("checking the box did not enable the delete button");
        // A server error: nothing is deleted, and the dialog says so.
        mock.force["/rest/v1/rpc/delete_my_account"] = { status: 500, body: { code: "XX000", message: "boom" } };
        await page.click("#deleteAccountConfirmBtn");
        await page.waitForFunction(() => document.getElementById("deleteError").textContent.trim() !== "" && !document.getElementById("deleteAccountConfirmBtn").disabled, null, { timeout: 5000 });
        const errText = await page.textContent("#deleteError");
        if (!/Nothing was deleted/.test(errText)) fail.push(`error text: "${errText}"`);
        const mid = await storageSnapshot(page);
        if (mid[SESSION_KEY] !== before[SESSION_KEY] || learnerData(mid["learnArabic_progress_v2"]) !== learnerData(before["learnArabic_progress_v2"]) || !mock.users.has("e@example.invalid")) fail.push("a failed deletion changed something");
        delete mock.force["/rest/v1/rpc/delete_my_account"];
        mock.calls.length = 0;
        await Promise.all([page.waitForEvent("load", { timeout: 10000 }), page.click("#deleteAccountConfirmBtn")]);
        const { after, leftovers } = await clearedState(page);
        if (leftovers.length) fail.push(`left on the device after deletion: ${leftovers.join(", ")}`);
        if (after[DEVICE_KEY] !== before[DEVICE_KEY]) fail.push("deletion changed the device ID");
        if (JSON.stringify(mock.paths()) !== JSON.stringify(["/rest/v1/rpc/delete_my_account"])) fail.push(`expected only the delete call (no sync, no logout): ${JSON.stringify(mock.paths())}`);
        else if (mock.calls[0].auth !== "Bearer " + s.access_token || mock.calls[0].apikey !== APP_SUPABASE_KEY) fail.push(`delete request: ${canon(mock.calls[0])}`);
        if (mock.users.has("e@example.invalid") || mock.sync.rows(s.user.id).set_items.length || mock.sync.rows(s.user.id).fields.length) fail.push("the account or its rows are still on the server");
        if (mock.sync.rows(other.user.id).fields.length !== 1 || !mock.users.has("f@example.invalid")) fail.push("another learner's account changed");
        if (pageErrors.length) fail.push(pageErrors.join(" | "));
        await context.close();
        assert(fail.length === 0, fail.join("\n"));
    });

    await check("M22.4: another tab signing out clears and reloads this tab too, without writing the learner's data back", async () => {
        const mock = makeAuthMock();
        const s = mock.seed("k@example.invalid", "pw-kkkkkk");
        const { context, page, pageErrors } = await authPage(mock, { session: storedSession(s) });
        await settle(page);
        const page2 = await context.newPage();
        await page2.goto(APP_URL, { waitUntil: "load" });
        await page2.waitForSelector("#view-home:not([hidden])");
        await settle(page2);
        const reloaded = page2.waitForEvent("load", { timeout: 10000 });
        await page.click("#settingsToggle");
        await Promise.all([page.waitForEvent("load", { timeout: 10000 }), page.click("#accountSignOutBtn")]);
        await reloaded;
        await page2.waitForSelector("#view-home", { timeout: 5000 });
        const left = await page2.evaluate(() => { const p = JSON.parse(localStorage.getItem("learnArabic_progress_v2") || "{}"); return { session: localStorage.getItem("learnArabic_session_v1"), sync: "sync" in p, lessons: (p.lessonsCompleted || []).length }; });
        assert(!left.session && !left.sync && left.lessons === 0, `the other tab wrote learner data back: ${canon(left)}`);
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });

    /* ---------------------------------------------------------------------- */
    /* M22.5 — answers (events), snapshots and review state                   */
    /* (m22_implementation_scope.md §7.0), against tools/sync-push-mock.js    */
    /* ---------------------------------------------------------------------- */
    // M19's foldReviewState(), as main had it before M22.5 split foldEvents()
    // out of it: the reference for the signed-out byte-compare (§7.3).
    const M19_FOLD_REVIEW_STATE = "function foldReviewState() {\n    const rs = (progress.reviewState && typeof progress.reviewState === \"object\") ? progress.reviewState : {};\n\n    if (!progress.reviewCursor) {\n        const seededAt = new Date();\n        for (const id of progress.mastered || []) {\n            if (rs[id]) continue;\n            rs[id] = Object.assign(newReviewState(id), {\n                reps: MASTERED_SEED.reps, ease: MASTERED_SEED.ease, intervalD: MASTERED_SEED.intervalD,\n                lastResult: \"good\", lastSeen: seededAt.toISOString(),\n                dueDate: new Date(seededAt.getTime() + MASTERED_SEED.intervalD * 86400000).toISOString(),\n            });\n        }\n    }\n\n    const cursor = progress.reviewCursor;\n    let maxTs = cursor;\n    const events = (progress.interactionLog || [])\n        .filter(e => e.objectId && (!cursor || e.ts > cursor))\n        .sort((a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0));\n    for (const e of events) {\n        const st = rs[e.objectId] || newReviewState(e.objectId);\n        const q = gradeQuality(e.correct, e.latencyMs);\n        Object.assign(st, scheduler.next(st, q, e.ts), {\n            lastResult: q, lastSeen: e.ts,\n            skill: st.skill || e.skill || skillOfObject(e.objectId),\n        });\n        rs[e.objectId] = st;\n        if (!maxTs || e.ts > maxTs) maxTs = e.ts;\n    }\n    progress.reviewState = rs;\n    progress.reviewCursor = maxTs || new Date(0).toISOString();\n    saveProgress();\n    return rs;\n}";
    const answer = (page, list) => page.evaluate((list) => {
        for (const a of list) emitInteraction(a[0], "reading", "choice", a[1], a[2]);
    }, list);
    const reviewOf = (page) => page.evaluate(() => ({ rs: progress.reviewState, cursor: progress.reviewCursor }));
    const idbRows = (page) => page.evaluate(() => safeIdbGetAll(IDB_STORE_EVENTS));
    const syncTwice = async (page) => { await page.evaluate(() => syncNow()); await settle(page); };

    await check("M22.5 / §7.3: signed out, foldEvents() split out of foldReviewState() gives byte-identical reviewState and cursor; answers get no hlc or gid, and no new key", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const r = await page.evaluate((OLD) => {
            const oldFold = (0, eval)("(" + OLD + ")");
            const RealDate = Date;
            class FixedDate extends RealDate {
                constructor(...a) { if (a.length) super(...a); else super(1765500000000); }
                static now() { return 1765500000000; }
            }
            const base = 1765400000000, at = (m) => new RealDate(base + m * 60000).toISOString();
            // Interleaved objects, right and wrong, fast/slow/unknown latency, an
            // answer with no object, and two with one ts (logs from before the
            // strictly-increasing fix can have them).
            const log1 = [
                ["lex_kitab", true, 2000, 1], ["lex_bayt", false, 8000, 2], ["lex_kitab", true, 25000, 3], [null, true, 1000, 4],
                ["lex_qalam", true, null, 5], ["lex_bayt", true, 9000, 5], ["lex_kitab", false, 4000, 6], ["lex_bayt", true, 1500, 7],
            ].map(([o, c, l, m]) => ({ objectId: o, skill: o ? "reading" : null, itemType: "choice", correct: c, latencyMs: l, ts: at(m) }));
            const log2 = [["lex_qalam", true, 2500, 8], ["lex_kitab", true, 6000, 9], ["lex_bab", false, 3000, 10]]
                .map(([o, c, l, m]) => ({ objectId: o, skill: "reading", itemType: "choice", correct: c, latencyMs: l, ts: at(m) }));
            const run = (fold) => {
                window.Date = FixedDate;
                try {
                    progress = { mastered: ["lex_kitab", "lex_shams"], interactionLog: log1.map(e => Object.assign({}, e)) };
                    fold();
                    const one = JSON.stringify([progress.reviewState, progress.reviewCursor]);
                    progress.interactionLog.push(...log2.map(e => Object.assign({}, e)));
                    fold();
                    return [one, JSON.stringify([progress.reviewState, progress.reviewCursor])];
                } finally { window.Date = RealDate; }
            };
            const saved = progress;
            const before = run(oldFold), after = run(foldReviewState);
            progress = saved;
            return { before, after };
        }, M19_FOLD_REVIEW_STATE);
        assert(r.before[0] === r.after[0], `first fold differs:\n  M19   ${r.before[0]}\n  M22.5 ${r.after[0]}`);
        assert(r.before[1] === r.after[1], `incremental fold differs:\n  M19   ${r.before[1]}\n  M22.5 ${r.after[1]}`);

        const keysBefore = await page.evaluate(() => Object.keys(localStorage).sort());
        await answer(page, [["lex_kitab", true, 2000], ["lex_bayt", false, 4000]]);
        await page.waitForTimeout(100);
        const got = await page.evaluate(async () => ({
            log: progress.interactionLog.slice(-2).map(e => Object.keys(e)),
            idb: (await safeIdbGetAll(IDB_STORE_EVENTS)).slice(-2).map(e => Object.keys(e).filter(k => k !== "id")),
            keys: Object.keys(localStorage).sort(), sync: "sync" in progress,
        }));
        const six = ["objectId", "skill", "itemType", "correct", "latencyMs", "ts"];
        for (const k of got.log.concat(got.idb)) assert(canon(k) === canon(six), `a signed-out answer has keys ${JSON.stringify(k)}`);
        assert(canon(got.keys) === canon(keysBefore) && !got.sync, `signed out, answering added ${JSON.stringify(got.keys.filter(k => !keysBefore.includes(k)))}`);
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });

    // M28-B13 — a long run of correct answers on one object (b1-u4 tags
    // gr:unvowelled-reading on most of its answers) must not grow the interval
    // past what a Date can hold: scheduler.next() stays pure and never throws,
    // and an ordinary run is scheduled exactly as before.
    await check("M28-B13 — 60 fast correct answers on one object fold without throwing; the interval stops at REVIEW_MAX_INTERVAL_D", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const r = await page.evaluate(() => {
            const t0 = Date.parse("2026-12-20T10:00:00.000Z");
            const evs = Array.from({ length: 60 }, (_, i) => ({ objectId: "gr:unvowelled-reading", skill: "reading", correct: true, latencyMs: 1000, ts: new Date(t0 + i * 1000).toISOString() }));
            let threw = null, st = null;
            try { st = foldEvents({}, evs)["gr:unvowelled-reading"]; } catch (e) { threw = String(e); }
            const four = foldEvents({}, evs.slice(0, 4))["gr:unvowelled-reading"];
            return { threw, cap: REVIEW_MAX_INTERVAL_D, intervalD: st && st.intervalD, due: st && st.dueDate, valid: !!(st && !isNaN(Date.parse(st.dueDate))), four: four.intervalD };
        });
        assert(!r.threw, `foldEvents threw: ${r.threw}`);
        assert(r.cap === 36500 && r.intervalD === r.cap && r.valid, `after 60 answers: intervalD ${r.intervalD}, dueDate ${r.due}`);
        assert(r.four === 74, `4 fast correct answers should give intervalD 74 (1, 5, 19, 74) as before, got ${r.four}`);
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });

    await check("M22.5: the shared re-fold case — the mock's pull from seq 0, folded onto its snapshot by the page's own functions, gives the expected review state", async () => {
        const { cases } = JSON.parse(fs.readFileSync(path.join(ROOT, "supabase/testing/sync_cases.json"), "utf8"));
        const withState = cases.filter(c => c.expected && c.expected.review_state);
        assert(withState.length >= 1, "no shared case has an expected review_state");
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const fail = [];
        for (const c of withState) {
            const { last } = caseThroughMock(c, fail);
            const got = await page.evaluate((res) => {
                const sn = res.snapshot;
                const base = sn && sn.body ? { as_of_hlc: sn.as_of_hlc, covers_seq: sn.covers_seq, body: sn.body } : null;
                const events = res.events.map(syncEventFromRow).filter(Boolean);
                const rs = base ? JSON.parse(JSON.stringify(base.body.state)) : {};
                return foldEvents(rs, events.filter(e => !syncEventCovered(e, base)).sort(reviewEventOrder));
            }, JSON.parse(JSON.stringify(last)));
            if (canon(got) !== canon(c.expected.review_state)) fail.push(`${c.id}:\n  got  ${canon(got)}\n  want ${canon(c.expected.review_state)}`);
        }
        // Two devices' answers with the same ts: the gid decides the order,
        // whichever order a device happens to hold them in.
        const tie = await page.evaluate(() => {
            const ts = "2026-01-01T10:00:00.000Z";
            const a = { objectId: "obj-tie", skill: "reading", itemType: "choice", correct: false, latencyMs: 5000, ts: ts, hlc: "001767261600000.000000", gid: "dev-z:001767261600000.000000" };
            const b = Object.assign({}, a, { correct: true, latencyMs: 1000, hlc: "001767261600000.000001", gid: "dev-a:001767261600000.000001" });
            return [JSON.stringify(foldEvents({}, [a, b].sort(reviewEventOrder))), JSON.stringify(foldEvents({}, [b, a].sort(reviewEventOrder)))];
        });
        if (tie[0] !== tie[1]) fail.push(`same-ts answers fold differently by input order:\n  ${tie[0]}\n  ${tie[1]}`);
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
        assert(fail.length === 0, fail.join("\n"));
    });

    await check("M22.5 (criterion 1): two devices end with the same reviewState — objects only one studied, objects both studied, a late answer re-folds, both devices' seeds merge into one snapshot", async () => {
        const mock = makeAuthMock();
        const s = mock.seed("m@example.invalid", "pw-mmmmmm");
        const s2 = mock.issue(mock.users.get("m@example.invalid"));
        const uid = s.user.id;
        const A = await authPage(mock, { session: storedSession(s), progress: { onboarded: true, emphasis: "both", mastered: ["lex_kitab"] } });
        await settle(A.page);
        const B = await authPage(mock, { session: storedSession(s2), progress: { onboarded: true, emphasis: "both", mastered: ["lex_bayt"] } });
        await settle(B.page);
        const fail = [];
        // B answers first, so its answer on obj-both is the earlier one, but
        // syncs last: A gets it after its own later answer and must re-fold.
        await answer(B.page, [["obj-both", false, 5000], ["obj-b", true, 1000]]);
        await A.page.waitForTimeout(10);
        await answer(A.page, [["obj-a", true, 5000], ["obj-both", true, 2000]]);
        for (const p of [A.page, B.page, A.page, B.page]) await syncTwice(p);
        const va = await reviewOf(A.page), vb = await reviewOf(B.page);
        if (canon(va) !== canon(vb)) fail.push(`A ${canon(va)}\nB ${canon(vb)}`);
        const ids = Object.keys(va.rs).sort();
        if (canon(ids) !== canon(["lex_bayt", "lex_kitab", "obj-a", "obj-b", "obj-both"])) fail.push(`objects: ${JSON.stringify(ids)}`);
        const both = va.rs["obj-both"] || {};
        // B's wrong answer first (a lapse), then A's fast right one.
        if (both.lapses !== 1 || both.reps !== 1 || both.lastResult !== "easy") fail.push(`obj-both was folded out of order: ${canon(both)}`);
        const snaps = mock.sync.snapshots(uid);
        if (snaps.length !== 2) fail.push(`expected A's first-merge snapshot and B's on top of it, got ${snaps.length}`);
        const top = snaps[snaps.length - 1];
        if (!top || !top.body.state.lex_kitab || !top.body.state.lex_bayt) fail.push(`B's snapshot lost a device's seed: ${canon(top && Object.keys(top.body.state))}`);
        // Every answer on both devices, with its seq.
        for (const [name, p] of [["A", A.page], ["B", B.page]]) {
            const rows = await idbRows(p);
            if (rows.length !== 4 || rows.some(r => !r.gid || typeof r.seq !== "number")) fail.push(`${name}'s IndexedDB: ${canon(rows.map(r => [r.objectId, r.gid && r.gid.slice(-8), r.seq]))}`);
            const logGids = await p.evaluate(() => progress.interactionLog.map(e => e.gid).filter(Boolean).sort());
            if (canon(logGids) !== canon(rows.map(r => r.gid).sort())) fail.push(`${name}'s interactionLog doesn't have every answer: ${logGids.length} of ${rows.length}`);
        }
        if (mock.sync.events(uid).length !== 4) fail.push(`the account has ${mock.sync.events(uid).length} answers, want 4`);
        // A third device joins with only a seed: its snapshot is the one
        // change A gets (no new answers), and A must re-fold onto it.
        const C = await authPage(mock, { session: storedSession(mock.issue(mock.users.get("m@example.invalid"))), progress: { onboarded: true, emphasis: "both", mastered: ["lex_qalam"] } });
        await settle(C.page);
        await syncTwice(C.page);
        await syncTwice(A.page);
        const va2 = await reviewOf(A.page), vc = await reviewOf(C.page);
        if (!va2.rs.lex_qalam) fail.push(`A didn't re-fold onto C's newer snapshot: ${canon(Object.keys(va2.rs).sort())}`);
        else if (canon(va2.rs) !== canon(vc.rs)) fail.push(`A and C differ:\nA ${canon(va2.rs)}\nC ${canon(vc.rs)}`);
        const errs = [...A.pageErrors, ...B.pageErrors, ...C.pageErrors];
        await A.context.close();
        await B.context.close();
        await C.context.close();
        assert(fail.length === 0, fail.join("\n"));
        assert(errs.length === 0, errs.join(" | "));
    });

    await check("M22.5 / D5: the first merge with history — gids backfilled in IndexedDB and the log, only the last 30 days pushed, a refused snapshot merges again onto the newer one, objects only on the device keep their state", async () => {
        const mock = makeAuthMock();
        const s = mock.seed("n@example.invalid", "pw-nnnnnn");
        const uid = s.user.id;
        const day = 86400000, now = Date.now(), iso = (ms) => new Date(ms).toISOString();
        const st = (reps, intervalD) => ({ objectId: null, skill: "reading", reps, ease: 2.5, intervalD, lapses: 0, lastResult: "good", lastSeen: iso(now - 3 * day), dueDate: iso(now + day) });
        const named = (o, id) => Object.assign(o, { objectId: id });
        const H1 = "001765000000000.000000", H2 = "001765000000001.000000";
        mock.sync.push(uid, { since_seq: 0, snapshot: { as_of_hlc: H1, base_hlc: null, covers_seq: 0,
            body: { v: 1, by: "dev-x", devices: {}, cursor: iso(now - 3 * day), state: { "obj-shared": named(st(2, 4), "obj-shared"), "obj-x": named(st(1, 1), "obj-x") } } } });
        // Between this device's pull and its snapshot, dev-y stores one on top.
        const realPush = mock.sync.push;
        let raced = 0;
        mock.sync.push = (u, p) => {
            if (!raced && p && p.snapshot) {
                raced++;
                realPush(u, { since_seq: 0, snapshot: { as_of_hlc: H2, base_hlc: H1, covers_seq: 0,
                    body: { v: 1, by: "dev-y", devices: {}, cursor: iso(now - 3 * day), state: { "obj-shared": named(st(2, 4), "obj-shared"), "obj-x": named(st(1, 1), "obj-x"), "obj-y": named(st(1, 1), "obj-y") } } } });
            }
            return realPush(u, p);
        };
        const ev = (o, c, l, ms) => ({ objectId: o, skill: "reading", itemType: "choice", correct: c, latencyMs: l, ts: iso(ms) });
        const log = [ev("obj-old", true, 5000, now - 60 * day), ev("obj-old", true, 5000, now - 50 * day), ev("obj-new", false, 5000, now - 2 * day), ev("obj-shared", true, 5000, now - day)];
        const { context, page, pageErrors } = await authPage(mock, { session: storedSession(s), progress: { onboarded: true, emphasis: "both", interactionLog: log } });
        await settle(page);
        const fail = [];
        const local = await page.evaluate(async () => ({
            rs: progress.reviewState, dev: getDeviceId(), log: progress.interactionLog.map(e => e.gid || null),
            idb: (await safeIdbGetAll(IDB_STORE_EVENTS)).map(e => e.gid || null), st: progress.sync.events,
        }));
        const snaps = mock.sync.snapshots(uid);
        const mine = snaps[snaps.length - 1];
        if (raced !== 1 || snaps.length !== 3 || mine.body.by !== local.dev) fail.push(`expected dev-x's, dev-y's, then this device's snapshot; got ${snaps.map(x => x.body.by).join(", ")} (raced ${raced})`);
        else {
            const keys = Object.keys(mine.body.state).sort();
            if (canon(keys) !== canon(["obj-new", "obj-old", "obj-shared", "obj-x", "obj-y"])) fail.push(`the merged snapshot's objects: ${JSON.stringify(keys)}`);
            if (mine.body.state["obj-shared"].reps !== 3) fail.push(`obj-shared: the device's answer wasn't replayed on the account's state: ${canon(mine.body.state["obj-shared"])}`);
            if (mine.body.state["obj-old"].reps !== 2) fail.push(`obj-old (device only) lost its state: ${canon(mine.body.state["obj-old"])}`);
            const maxOwn = local.log.filter(Boolean).sort().pop().split(":").pop();
            if (mine.body.devices[local.dev] !== maxOwn) fail.push(`devices[this device] = ${mine.body.devices[local.dev]}, want ${maxOwn}`);
            if (canon(mine.body.state) !== canon(local.rs)) fail.push(`local reviewState isn't the snapshot's state:\n  local ${canon(local.rs)}\n  snap  ${canon(mine.body.state)}`);
            if (local.st.base.as_of_hlc !== mine.as_of_hlc) fail.push(`the base isn't the stored snapshot: ${canon(local.st.base)}`);
        }
        if (local.log.some(g => !g) || local.idb.some(g => !g) || canon(local.log.slice().sort()) !== canon(local.idb.slice().sort())) fail.push(`gids: log ${canon(local.log)} idb ${canon(local.idb)}`);
        const onServer = mock.sync.events(uid).map(e => e.payload.objectId).sort();
        if (canon(onServer) !== canon(["obj-new", "obj-shared"])) fail.push(`the account's answers: ${JSON.stringify(onServer)} (want the last 30 days only)`);
        // A second device joining now gets the same state.
        const s2 = mock.issue(mock.users.get("n@example.invalid"));
        const B = await authPage(mock, { session: storedSession(s2), progress: { onboarded: true, emphasis: "both" } });
        await settle(B.page);
        const vb = await reviewOf(B.page);
        if (canon(vb.rs) !== canon(local.rs)) fail.push(`a new device's reviewState differs:\n  B ${canon(vb.rs)}\n  A ${canon(local.rs)}`);
        const errs = [...pageErrors, ...B.pageErrors];
        await B.context.close();
        await context.close();
        assert(fail.length === 0, fail.join("\n"));
        assert(errs.length === 0, errs.join(" | "));
    });

    await check("M22.5: answers page through events_more, in the first merge and later; pushes go up in chunks until none are pending", async () => {
        const mock = makeAuthMock();
        const s = mock.seed("o@example.invalid", "pw-oooooo");
        const s2 = mock.issue(mock.users.get("o@example.invalid"));
        const uid = s.user.id;
        const A = await authPage(mock, { session: storedSession(s), progress: { onboarded: true, emphasis: "both" } });
        await settle(A.page);
        await A.page.evaluate(() => { SYNC_EVENTS_CHUNK = 3; });
        await answer(A.page, [["p1", true, 5000], ["p2", false, 5000], ["p3", true, 1000], ["p1", true, 2000], ["p4", true, 30000], ["p2", true, 5000], ["p5", false, 5000]]);
        mock.calls.length = 0;
        await syncTwice(A.page);
        const fail = [];
        const pushes = mock.paths().filter(p => p === SYNC_PUSH).length;
        if (mock.sync.events(uid).length !== 7 || pushes < 3) fail.push(`7 answers in chunks of 3: the account has ${mock.sync.events(uid).length} after ${pushes} sync_push call(s)`);
        if (await A.page.evaluate(() => _syncEventsPending) !== 0) fail.push("answers still pending after the chained syncs");
        const B = await authPage(mock, { session: storedSession(s2), progress: { onboarded: true, emphasis: "both" }, sessionAfterLoad: true });
        await B.page.evaluate(() => { SYNC_EVENTS_FIRST_PAGE = 2; SYNC_EVENTS_PAGE = 2; });
        mock.calls.length = 0;
        await B.page.evaluate(() => syncStart());
        await settle(B.page);
        if (mock.paths().filter(p => p === SYNC_PUSH).length < 5) fail.push(`the first merge pulled 7 answers 2 at a time in ${mock.paths().filter(p => p === SYNC_PUSH).length} call(s)`);
        await answer(A.page, [["p6", true, 5000], ["p3", false, 5000], ["p7", true, 5000], ["p1", true, 5000], ["p8", true, 5000]]);
        await syncTwice(A.page);
        mock.calls.length = 0;
        await syncTwice(B.page);
        if (mock.paths().filter(p => p === SYNC_PUSH).length < 3) fail.push(`5 more answers 2 a page came in ${mock.paths().filter(p => p === SYNC_PUSH).length} call(s)`);
        const va = await reviewOf(A.page), vb = await reviewOf(B.page);
        if (canon(va) !== canon(vb)) fail.push(`A ${canon(va)}\nB ${canon(vb)}`);
        if ((await idbRows(B.page)).length !== 12) fail.push(`B has ${(await idbRows(B.page)).length} answers, want 12`);
        const errs = [...A.pageErrors, ...B.pageErrors];
        await A.context.close();
        await B.context.close();
        assert(fail.length === 0, fail.join("\n"));
        assert(errs.length === 0, errs.join(" | "));
    });

    await check("M22.5: after a re-fold onto a snapshot whose cursor is ahead of every logged answer, a new answer still lands after the cursor and is folded", async () => {
        const mock = makeAuthMock();
        const s = mock.seed("v@example.invalid", "pw-vvvvvv");
        const ahead = new Date(Date.now() + 2 * 3600000).toISOString();   // a device whose clock runs fast
        mock.sync.push(s.user.id, { since_seq: 0, snapshot: { as_of_hlc: "001765000000000.000000", base_hlc: null, covers_seq: 0,
            body: { v: 1, by: "dev-fast", devices: {}, cursor: ahead, state: {} } } });
        const { context, page, pageErrors } = await authPage(mock, { session: storedSession(s), progress: { onboarded: true, emphasis: "both" } });
        await settle(page);
        await answer(page, [["w1", true, 5000]]);
        const r = await page.evaluate(() => ({ cursor: progress.reviewCursor, ts: progress.interactionLog[progress.interactionLog.length - 1].ts, w1: progress.reviewState.w1 || null }));
        assert(r.w1 && r.w1.reps === 1 && r.ts > ahead && r.cursor === r.ts, `the answer was skipped: ${canon(r)} (snapshot cursor ${ahead})`);
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });

    await check("M22.5: IndexedDB v1 → v2 keeps every row, adds the unique gid index and the syncMeta store", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const r = await page.evaluate(async () => {
            await syncCloseIdb();
            await new Promise((res) => { const q = indexedDB.deleteDatabase(IDB_NAME); q.onsuccess = q.onerror = q.onblocked = () => res(); });
            const rows = [
                { objectId: "lex_kitab", skill: "reading", itemType: "choice", correct: true, latencyMs: 2000, ts: "2026-01-01T00:00:00.000Z" },
                { objectId: "lex_bayt", skill: "reading", itemType: "choice", correct: false, latencyMs: null, ts: "2026-01-02T00:00:00.000Z" },
            ];
            await new Promise((res, rej) => {
                const q = indexedDB.open(IDB_NAME, 1);
                q.onupgradeneeded = () => {
                    const st = q.result.createObjectStore(IDB_STORE_EVENTS, { keyPath: "id", autoIncrement: true });
                    st.createIndex("objectId", "objectId", { unique: false });
                    st.createIndex("ts", "ts", { unique: false });
                    for (const r of rows) st.add(r);
                };
                q.onsuccess = () => { q.result.close(); res(); };
                q.onerror = () => rej(q.error);
            });
            _idbOpenPromise = null;
            const db = await safeIdbOpen();
            const tx = db.transaction([IDB_STORE_EVENTS, IDB_STORE_META]);
            const store = tx.objectStore(IDB_STORE_EVENTS);
            return {
                version: db.version, stores: [...db.objectStoreNames].sort(), indexes: [...store.indexNames].sort(),
                gidUnique: store.index("gid").unique, rows: (await safeIdbGetAll(IDB_STORE_EVENTS)).map(r => { const o = Object.assign({}, r); delete o.id; return o; }), want: rows,
            };
        });
        assert(r.version === 2 && canon(r.stores) === canon(["interactionEvents", "syncMeta"]) && canon(r.indexes) === canon(["gid", "objectId", "ts"]) && r.gidUnique === true, `schema: ${canon(r)}`);
        assert(canon(r.rows) === canon(r.want), `rows changed: ${canon(r.rows)}`);
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });

    await check("M22.5 / §7.4: idle compaction pushes a snapshot of the review state; storage pressure drops the oldest half of the covered answers; the export keeps the rest and says where history starts", async () => {
        const mock = makeAuthMock();
        const s = mock.seed("q@example.invalid", "pw-qqqqqq");
        const uid = s.user.id;
        const { context, page, pageErrors } = await authPage(mock, { session: storedSession(s), progress: { onboarded: true, emphasis: "both" } });
        await settle(page);
        await answer(page, [["c1", true, 5000], ["c2", false, 5000], ["c1", true, 1000], ["c3", true, 5000], ["c2", true, 5000], ["c4", true, 5000]]);
        await syncTwice(page);
        const fail = [];
        // Under the threshold nothing happens; over it, a snapshot.
        await page.evaluate(() => syncIdleWork(getSession(), getDeviceId()));
        if (mock.sync.snapshots(uid).length !== 0) fail.push("compaction ran under its thresholds");
        await page.evaluate(() => { SYNC_COMPACT_EVENTS = 3; return syncIdleWork(getSession(), getDeviceId()); });
        const snaps = mock.sync.snapshots(uid);
        const local = await page.evaluate(() => ({ rs: progress.reviewState, base: progress.sync.events.base, since: progress.sync.events.since }));
        if (snaps.length !== 1) fail.push(`expected one snapshot, got ${snaps.length}`);
        else {
            if (canon(snaps[0].body.state) !== canon(local.rs)) fail.push("the snapshot isn't this device's reviewState");
            if (snaps[0].covers_seq !== local.since || !local.base || local.base.as_of_hlc !== snaps[0].as_of_hlc) fail.push(`covers_seq ${snaps[0].covers_seq}, since ${local.since}, base ${canon(local.base)}`);
        }
        // Storage pressure: three of the six covered answers go, oldest first.
        const all = (await idbRows(page)).sort((a, b) => (a.ts < b.ts ? -1 : 1));
        await page.evaluate(() => { _syncStoragePressure = true; return syncIdleWork(getSession(), getDeviceId()); });
        const kept = (await idbRows(page)).sort((a, b) => (a.ts < b.ts ? -1 : 1));
        const starts = await page.evaluate(() => progress.sync.historyStartsAt);
        if (canon(kept.map(r => r.gid)) !== canon(all.slice(3).map(r => r.gid))) fail.push(`kept ${kept.length} of ${all.length}: ${canon(kept.map(r => r.objectId))}`);
        if (starts !== all[3].ts) fail.push(`historyStartsAt ${starts}, want ${all[3].ts}`);
        // The review state is the snapshot's, whatever was dropped.
        if (canon((await reviewOf(page)).rs) !== canon(local.rs)) fail.push("dropping covered answers changed reviewState");
        await page.evaluate(() => setView("progress"));
        await page.waitForSelector("#progExportBtn");
        const [download] = await Promise.all([page.waitForEvent("download", { timeout: 5000 }), page.click("#progExportBtn")]);
        const exported = JSON.parse(fs.readFileSync(await download.path(), "utf8"));
        if (exported.historyStartsAt !== all[3].ts || (exported.fullInteractionHistory || []).length !== 3) fail.push(`export: historyStartsAt ${exported.historyStartsAt}, ${(exported.fullInteractionHistory || []).length} answers`);
        assert(fail.length === 0, fail.join("\n"));
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });

    await check("M22.5 (criterion 3): the export has the full local history, other devices' answers included", async () => {
        const mock = makeAuthMock();
        const s = mock.seed("r@example.invalid", "pw-rrrrrr");
        const s2 = mock.issue(mock.users.get("r@example.invalid"));
        const A = await authPage(mock, { session: storedSession(s), progress: { onboarded: true, emphasis: "both" } });
        await settle(A.page);
        const B = await authPage(mock, { session: storedSession(s2), progress: { onboarded: true, emphasis: "both" } });
        await settle(B.page);
        await answer(B.page, [["x1", true, 5000], ["x2", false, 5000]]);
        await syncTwice(B.page);
        await answer(A.page, [["x1", true, 2000]]);
        await syncTwice(A.page);
        await A.page.evaluate(() => setView("progress"));
        await A.page.waitForSelector("#progExportBtn");
        const [download] = await Promise.all([A.page.waitForEvent("download", { timeout: 5000 }), A.page.click("#progExportBtn")]);
        const exported = JSON.parse(fs.readFileSync(await download.path(), "utf8"));
        const objs = (exported.fullInteractionHistory || []).map(e => e.objectId).sort();
        const errs = [...A.pageErrors, ...B.pageErrors];
        await A.context.close();
        await B.context.close();
        assert(canon(objs) === canon(["x1", "x1", "x2"]) && !("historyStartsAt" in exported), `export: ${canon(objs)}, historyStartsAt ${exported.historyStartsAt}`);
        assert(errs.length === 0, errs.join(" | "));
    });

    await check("M22.5: two tabs — an answer whose gid another tab already used takes a new HLC; an own answer that lands below the push watermark still goes up, and confirmed ones don't go again", async () => {
        const mock = makeAuthMock();
        const s = mock.seed("w@example.invalid", "pw-wwwwww");
        const { context, page, pageErrors } = await authPage(mock, { session: storedSession(s) });
        await settle(page);
        const fail = [];
        // Another tab's answer is already in IndexedDB under the HLC this
        // tab's clock is about to give (it hasn't seen the other tab's tick).
        const taken = await page.evaluate(async () => {
            const h = hlcNow(), dev = getDeviceId();
            await safeIdbPut(IDB_STORE_EVENTS, { objectId: "obj-other-tab", skill: "reading", itemType: "choice", correct: true, latencyMs: 2000, ts: new Date().toISOString(), hlc: h, gid: dev + ":" + h });
            const real = window.hlcNow;
            window.hlcNow = function () { window.hlcNow = real; return h; };
            emitInteraction("obj-this-tab", "reading", "choice", true, 3000);
            return dev + ":" + h;
        });
        for (let i = 0; i < 50 && (await idbRows(page)).length < 2; i++) await page.waitForTimeout(20);
        const rows = await idbRows(page);
        const mine = rows.find(r => r.objectId === "obj-this-tab");
        const logged = await page.evaluate(() => progress.interactionLog.filter(e => e.objectId === "obj-this-tab").map(e => e.gid));
        if (rows.length !== 2 || !mine || mine.gid === taken) fail.push(`IndexedDB after the clash: ${canon(rows.map(r => [r.objectId, r.gid]))}`);
        if (!mine || canon(logged) !== canon([mine.gid])) fail.push(`the log keeps the old gid: ${canon(logged)} vs ${mine && mine.gid}`);
        if (await page.evaluate(() => _syncStoragePressure)) fail.push("a gid clash was taken for storage pressure");
        await syncTwice(page);
        const onServer = mock.sync.events(s.user.id).map(e => e.payload && e.payload.objectId).sort();
        if (canon(onServer) !== canon(["obj-other-tab", "obj-this-tab"])) fail.push(`after the clash, the account has ${canon(onServer)}`);
        // Another tab's answer lands below the watermark this tab raised.
        const pushedBefore = await page.evaluate(() => progress.sync.events.pushed);
        await page.evaluate(async () => {
            const p = hlcParse(progress.sync.events.pushed);
            const h = hlcFormat(p.ms - 1000, 0);
            await safeIdbPut(IDB_STORE_EVENTS, { objectId: "obj-late", skill: "reading", itemType: "choice", correct: false, latencyMs: 4000, ts: new Date().toISOString(), hlc: h, gid: getDeviceId() + ":" + h });
        });
        const callsBefore = mock.calls.length;
        await syncTwice(page);
        const sentNow = mock.calls.slice(callsBefore).filter(c => c.path === SYNC_PUSH).flatMap(c => (c.body && c.body.p && c.body.p.events) || []).map(e => e.payload && e.payload.objectId);
        if (!mock.sync.events(s.user.id).some(e => e.payload && e.payload.objectId === "obj-late")) fail.push(`an answer below the watermark (${pushedBefore}) never went up; sent ${canon(sentNow)}`);
        if (sentNow.some(o => o === "obj-this-tab" || o === "obj-other-tab")) fail.push(`answers the server confirmed went again: ${canon(sentNow)}`);
        const late = (await idbRows(page)).find(r => r.objectId === "obj-late");
        if (!late || typeof late.seq !== "number") fail.push(`the late answer has no seq after its sync: ${canon(late)}`);
        const left = await page.evaluate(() => _syncEventsPending);
        if (left !== 0) fail.push(`${left} answer(s) still pending`);
        assert(fail.length === 0, fail.join("\n"));
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });
    await check("M22.5: unsynced answers count — the sign-out warning lists them when the last sync fails", async () => {
        const mock = makeAuthMock();
        const s = mock.seed("t@example.invalid", "pw-tttttt");
        const { context, page, pageErrors } = await authPage(mock, { session: storedSession(s) });
        await settle(page);
        await answer(page, [["lex_kitab", true, 2000], ["lex_bayt", false, 4000]]);
        mock.force[SYNC_PUSH] = "abort";
        await page.click("#settingsToggle");
        await page.click("#accountSignOutBtn");
        await page.waitForSelector("#signOutWarnTitle", { timeout: 5000 });
        const items = await page.evaluate(() => [...document.querySelectorAll("#signOutWarnList li")].map(li => li.textContent));
        await page.click("#signOutCancelBtn");
        delete mock.force[SYNC_PUSH];
        await syncTwice(page);
        const left = await page.evaluate(() => _syncEventsPending);
        assert(items.includes("2 answers"), `what hasn't synced: ${JSON.stringify(items)}`);
        assert(left === 0 && mock.sync.events(s.user.id).length === 2, `after reconnecting: ${left} pending, ${mock.sync.events(s.user.id).length} on the account`);
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });

    await check("M22.5: against a server without sync_events.sql, fields still sync and answers wait on the device (no loop, no error)", async () => {
        const mock = makeAuthMock();
        const s = mock.seed("u@example.invalid", "pw-uuuuuu");
        const realPush = mock.sync.push;
        mock.sync.push = (u, p) => {
            const legacy = Object.assign({}, p || {});
            delete legacy.since_seq;
            const r = realPush(u, legacy);
            return { fields: r.fields, set_items: r.set_items, events: (r.events || []).map(({ seq, ...e }) => e), snapshot: r.snapshot };
        };
        const { context, page, pageErrors } = await authPage(mock, { session: storedSession(s) });
        await settle(page);
        await answer(page, [["lex_kitab", true, 2000]]);
        await page.evaluate(() => { progress.lessonsCompleted.push("a1-u1-l2"); saveProgress(); });
        const r = await page.evaluate(() => syncNow());
        await settle(page);
        const st = await page.evaluate(() => ({ merged: progress.sync.events.merged, pending: _syncEventsPending, state: syncState }));
        const lesson = itemOnServer(mock, s.user.id, "lessonsCompleted", "a1-u1-l2");
        assert(r.ok && lesson && lesson.present === true && st.state === "idle", `sync: ${canon(r)} lesson ${canon(lesson)} ${canon(st)}`);
        assert(st.merged === false && st.pending === 1 && mock.sync.events(s.user.id).length === 0, `answers: ${canon(st)}, ${mock.sync.events(s.user.id).length} on the server`);
        // The sync itself succeeds, but signing out would lose the answer:
        // the warning still lists it.
        await page.click("#settingsToggle");
        await page.click("#accountSignOutBtn");
        await page.waitForSelector("#signOutWarnTitle", { timeout: 5000 });
        const items = await page.evaluate(() => [...document.querySelectorAll("#signOutWarnList li")].map(li => li.textContent));
        await page.click("#signOutCancelBtn");
        assert(items.includes("1 answer"), `sign-out warning: ${JSON.stringify(items)}`);
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });

    /* ---------------------------------------------------------------------- */
    /* M18.1 — Vocabulary quiz answers are review answers                     */
    /* (m18.1_vocab_quiz_answers_scope.md)                                    */
    /* ---------------------------------------------------------------------- */
    // Open Vocabulary → Quiz through its tab button.
    const openVocabQuiz = async (page) => {
        await page.evaluate(() => setView("vocabulary"));
        await page.click("#tabQuiz");
        await page.waitForSelector("#quizOptions .quiz-opt:not([disabled])", { timeout: 5000 });
    };
    // Click the right meaning, or a wrong one, on the question shown, through
    // the quiz's own buttons. Returns the word asked: { id, english }.
    const answerVocabQuiz = async (page, right) => {
        const word = await page.evaluate(() => { const q = quizPool[quizIndex - 1]; return { id: q.id, english: q.english }; });
        const opts = page.locator("#quizOptions .quiz-opt");
        const texts = await opts.allTextContents();
        const i = texts.findIndex(t => (t === word.english) === right);
        assert(i !== -1, `no ${right ? "right" : "wrong"} option for ${word.english} in ${JSON.stringify(texts)}`);
        await opts.nth(i).click();
        return word;
    };
    const todaysGoal = (page) => page.evaluate(() => (progress.dailyProgress && progress.dailyProgress.date === new Date().toDateString()) ? progress.dailyProgress.count : 0);

    await check("M18.1: a Vocabulary quiz answer lands in interactionLog, IndexedDB and reviewState (right → good, wrong → mistakes); the goal counts each answer once; signed out, no new key, no hlc/gid", async () => {
        const { context, page, pageErrors, consoleErrors, failedRequestUrls, externalRequestUrls } = await freshPage(browser);
        await gotoApp(page);
        await openVocabQuiz(page);
        const keysBefore = await page.evaluate(() => Object.keys(localStorage).sort());
        const logBefore = await page.evaluate(() => (progress.interactionLog || []).length);
        const goalBefore = await todaysGoal(page);

        const right = await answerVocabQuiz(page, true);
        const feedback = await page.textContent("#quizFeedback");
        await page.click("#quizNextBtn");
        await page.waitForSelector("#quizOptions .quiz-opt:not([disabled])", { timeout: 5000 });
        const wrong = await answerVocabQuiz(page, false);
        assert(right.id !== wrong.id, `the quiz asked ${right.id} twice in a row`);
        assert(/^lex:/.test(right.id) && /^lex:/.test(wrong.id), `quiz words aren't lexeme ids: ${right.id}, ${wrong.id}`);
        assert(/Correct/.test(feedback || ""), `the quiz's own feedback changed: ${JSON.stringify(feedback)}`);

        // The IndexedDB mirror is fire-and-forget (M19.5): wait for both rows.
        await page.waitForFunction(() => safeIdbGetAll(IDB_STORE_EVENTS).then(r => r.length >= 2), null, { timeout: 5000, polling: 100 });
        const r = await page.evaluate(async () => ({
            log: progress.interactionLog.slice(-2),
            logLength: progress.interactionLog.length,
            idb: (await safeIdbGetAll(IDB_STORE_EVENTS)).map(e => { const c = Object.assign({}, e); delete c.id; return c; }).sort((x, y) => (x.ts < y.ts ? -1 : 1)).slice(-2),
            rs: progress.reviewState, cursor: progress.reviewCursor,
            mistakes: reviewQueue("mistakes"),
            keys: Object.keys(localStorage).sort(), sync: "sync" in progress,
        }));
        const want = (w, correct) => ({ objectId: w.id, skill: "vocabulary", itemType: "choice", correct, latencyMs: null });
        const six = (e) => ({ objectId: e.objectId, skill: e.skill, itemType: e.itemType, correct: e.correct, latencyMs: e.latencyMs });
        assert(r.logLength === logBefore + 2, `interactionLog grew by ${r.logLength - logBefore}, want 2`);
        assert(canon(r.log.map(six)) === canon([want(right, true), want(wrong, false)]), `interactionLog: ${canon(r.log)}`);
        for (const e of r.log.concat(r.idb)) {
            assert(canon(Object.keys(e).sort()) === canon(["correct", "itemType", "latencyMs", "objectId", "skill", "ts"]), `a signed-out quiz answer has keys ${JSON.stringify(Object.keys(e))}`);
        }
        assert(canon(r.idb) === canon(r.log), `IndexedDB doesn't mirror the log:\n  log ${canon(r.log)}\n  idb ${canon(r.idb)}`);
        const a = r.rs[right.id] || {}, b = r.rs[wrong.id] || {};
        assert(a.reps === 1 && a.lastResult === "good" && (a.lapses || 0) === 0 && a.skill === "vocabulary" && !!a.dueDate, `right answer's review state: ${canon(a)}`);
        assert(b.reps === 0 && b.lastResult === "again" && b.lastSeen === r.log[1].ts, `wrong answer's review state: ${canon(b)}`);
        assert(r.cursor === r.log[1].ts, `reviewCursor ${r.cursor}, want the last answer's ts ${r.log[1].ts}`);
        assert(r.mistakes.includes(wrong.id) && !r.mistakes.includes(right.id), `mistakes queue: ${JSON.stringify(r.mistakes)}`);
        assert((await todaysGoal(page)) === goalBefore + 2, `today's goal went from ${goalBefore} to ${await todaysGoal(page)}, want +2`);
        assert(canon(r.keys) === canon(keysBefore) && !r.sync, `signed out, the quiz added ${JSON.stringify(r.keys.filter(k => !keysBefore.includes(k)))}${r.sync ? " and progress.sync" : ""}`);
        assert(externalRequestUrls.length === 0, `signed out, the quiz made requests: ${externalRequestUrls.join(", ")}`);
        assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, "vocabulary quiz");
        await context.close();
    });

    await check("M18.1: signed in, a Vocabulary quiz answer gets a gid, goes up with the next sync, and a second device on the account gets the word in its reviewState", async () => {
        const mock = makeAuthMock();
        const s = mock.seed("q@example.invalid", "pw-qqqqqq");
        const s2 = mock.issue(mock.users.get("q@example.invalid"));
        const uid = s.user.id;
        const A = await authPage(mock, { session: storedSession(s), progress: { onboarded: true, emphasis: "both" } });
        await settle(A.page);
        const B = await authPage(mock, { session: storedSession(s2), progress: { onboarded: true, emphasis: "both" } });
        await settle(B.page);
        await openVocabQuiz(A.page);
        const word = await answerVocabQuiz(A.page, false);
        const ev = await A.page.evaluate(() => progress.interactionLog[progress.interactionLog.length - 1]);
        await syncTwice(A.page);
        await syncTwice(B.page);
        const fail = [];
        if (ev.objectId !== word.id || ev.itemType !== "choice" || ev.skill !== "vocabulary" || !ev.gid || !ev.hlc) fail.push(`A's answer: ${canon(ev)}`);
        const onServer = mock.sync.events(uid).filter(e => e.payload.objectId === word.id);
        if (onServer.length !== 1 || onServer[0].event_id !== ev.gid || onServer[0].payload.itemType !== "choice" || onServer[0].payload.correct !== false) fail.push(`the account has ${onServer.length} answer(s) on ${word.id}: ${canon(onServer)}`);
        const va = await reviewOf(A.page), vb = await reviewOf(B.page);
        const st = vb.rs[word.id];
        if (!st || st.lastResult !== "again") fail.push(`B's review state for ${word.id}: ${canon(st || null)}`);
        if (canon(va.rs) !== canon(vb.rs)) fail.push(`A and B differ:\nA ${canon(va.rs)}\nB ${canon(vb.rs)}`);
        const bMistakes = await B.page.evaluate(() => reviewQueue("mistakes"));
        if (!bMistakes.includes(word.id)) fail.push(`B's mistakes queue: ${JSON.stringify(bMistakes)}`);
        const errs = [...A.pageErrors, ...B.pageErrors];
        await A.context.close();
        await B.context.close();
        assert(fail.length === 0, fail.join("\n"));
        assert(errs.length === 0, errs.join(" | "));
    });

    /* ======================================================================
       M14.3 — The Flashcards deck grows with the learner.
       See m14.3_flashcards_deck_growth_scope.md §6.
       ====================================================================== */
    const M143_LEXEMES = JSON.parse(fs.readFileSync(path.join(ROOT, "content", "lexemes.json"), "utf8"));
    const m143Profile = (extra) => [["learnArabic_progress_v2", JSON.stringify(Object.assign({ onboarded: true, emphasis: "both" }, extra))]];
    const m143Chips = (page) => page.evaluate(() => [...document.querySelectorAll("#chipRow .chip")].map(c => c.textContent));

    await check("M14.3: a fresh profile's deck is the 46 starters in their 1..46 order, with today's 10 chips; every lexeme topic has a label", async () => {
        const { context, page, pageErrors, consoleErrors, failedRequestUrls } = await freshPage(browser);
        await gotoApp(page);
        await page.click('.nav-btn[data-view="vocabulary"]');
        const r = await page.evaluate(() => {
            const order = Object.entries(CONTENT.legacyFlashcardId).sort((a, b) => Number(a[0]) - Number(b[0])).map(e => e[1]);
            return {
                deck: flashcards.map(c => c.id), order,
                tagged: LEXEMES.filter(l => (l.tags || []).includes("legacy-flashcard")).length,
                cards: cards.length, active: activeCategory,
                unlabelled: [...new Set(LEXEMES.map(l => l.topic))].filter(t => !vocabCatLabel[t]),
                fallback: topicLabel("zzz"),
                wordBank: VOCAB_CATEGORIES.some(c => c.id === "worship" && c.label === "Worship & Faith"),
                counts: computeMasteryStats(),
            };
        });
        assert(r.tagged === 46 && r.deck.length === 46, `the fresh deck has ${r.deck.length} cards (${r.tagged} tagged), want 46`);
        assert(r.deck.join() === r.order.join(), `the fresh deck isn't the starters in their 1..46 order: ${r.deck.join()}`);
        assert(r.cards === 46 && r.active === "all", `the Flashcards view shows ${r.cards} cards on chip ${r.active}`);
        const want = ["All words", "Greetings", "People & Family", "Numbers", "Food & Drink", "Home", "School & Learning", "Common Objects", "Time & Days", "Useful Expressions"];
        const chips = await m143Chips(page);
        assert(chips.join("|") === want.join("|"), `the fresh chips changed: ${chips.join(" | ")}`);
        assert(r.unlabelled.length === 0, `lexeme topics with no VOCAB_CATEGORIES label: ${r.unlabelled.join(", ")}`);
        assert(r.fallback === "Zzz", `an unknown topic's label falls back to ${JSON.stringify(r.fallback)}`);
        assert(r.wordBank, "the worship topic has no \"Worship & Faith\" label");
        assert(r.counts.total === 46 && r.counts.masteredCount === 0, `fresh counts: ${JSON.stringify(r.counts)}`);
        assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, "fresh flashcards deck");
        await context.close();
    });

    await check("M14.3: a flashcard's answer shows the English, and no French (French was dropped 2026-12-22)", async () => {
        const { context, page, pageErrors, consoleErrors, failedRequestUrls } = await freshPage(browser);
        await gotoApp(page);
        await page.click('.nav-btn[data-view="vocabulary"]');
        await page.click("#showButton");
        const r = await page.evaluate(() => {
            const a = document.getElementById("answer");
            return { hidden: a.classList.contains("hidden"), text: a.innerText, english: document.getElementById("englishWord").textContent,
                     want: cards[currentCard].english, french: !!document.getElementById("frenchWord") };
        });
        assert(!r.hidden, "Show Answer didn't reveal the answer");
        assert(r.english && r.english === r.want, `the answer's English is ${JSON.stringify(r.english)}, want ${JSON.stringify(r.want)}`);
        assert(!r.french && !/french/i.test(r.text), `the flashcard answer still shows French: ${JSON.stringify(r.text)}`);
        assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, "flashcard answer");
        await context.close();
    });

    await check("M29: no learner-facing text claims French: not What's built, not Settings, not the page description (French stays hidden until M29.2 is complete and live)", async () => {
        const { context, page, pageErrors, consoleErrors, failedRequestUrls } = await freshPage(browser);
        await gotoApp(page);
        const r = await page.evaluate(() => ({
            roadmap: (document.querySelector("details.roadmap") || {}).textContent || null,
            description: (document.querySelector('meta[name="description"]') || {}).content || "",
            page: document.body.innerText,
        }));
        assert(r.roadmap, "the What's built & what's next list is missing");
        assert(!/french|français/i.test(r.roadmap), "What's built & what's next still mentions French");
        assert(!/french|français/i.test(r.description), `the page description still mentions French: ${JSON.stringify(r.description)}`);
        assert(!/french|français/i.test(r.page), "the home page still mentions French");
        await page.click("#settingsToggle");
        await page.waitForFunction(() => [...document.querySelectorAll(".modal-card")].some(c => /Learning Preferences/.test(c.innerText)), null, { timeout: 5000 });
        const settings = await page.evaluate(() => [...document.querySelectorAll(".modal-card")].find(c => /Learning Preferences/.test(c.innerText)).innerText);
        assert(!/french|français/i.test(settings), `Settings still mentions French: ${JSON.stringify(settings)}`);
        assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, "no French claims");
        await context.close();
    });

    // M29.1b — the interface table, the language files and the QA
    // pseudo-languages (m29_implementation_scope.md §5). The markup's own
    // English is checked against content/ui.json by `content:check`; these
    // check what the page does with it.
    const markedStrings = () => {
        const norm = s => String(s).replace(/\s+/g, " ").trim();
        // isolateArabicRuns() wraps Arabic in span.ar-run, and in a right-to-left
        // interface Latin in span.latin-run inside a span.run-group (M29.1e):
        // that is still the text
        const isRun = n => n.nodeType === 1 && /(^|\s)(ar-run|latin-run|run-group)(\s|$)/.test(n.className);
        const inRun = n => n.nodeType === 3 || isRun(n);
        const run = el => [...el.children].some(c => !isRun(c))
            ? norm([...el.childNodes].filter(inRun).map(n => n.textContent).join(""))
            : norm(el.textContent);
        const out = [];
        document.querySelectorAll("[data-i18n]").forEach(el => out.push({ key: el.getAttribute("data-i18n"), shown: run(el) }));
        document.querySelectorAll("[data-i18n-html]").forEach(el => out.push({ key: el.getAttribute("data-i18n-html"), shown: norm(el.innerHTML), text: norm(el.textContent) }));
        document.querySelectorAll("[data-i18n-attr]").forEach(el => el.getAttribute("data-i18n-attr").split(";").forEach(p => {
            const [attr, key] = p.split(":").map(x => x.trim());
            out.push({ key, attr, shown: norm(el.getAttribute(attr)) });
        }));
        return out;
    };

    await check("M29.1b: the markup's interface strings come from UI_STRINGS (content/ui.json); t() fills {placeholders} and plurals and reports a missing key; English loads no language file", async () => {
        const { context, page, pageErrors, consoleErrors, failedRequestUrls } = await freshPage(browser);
        const langRequests = [];
        page.on("request", (req) => { if (/\/lang\//.test(req.url())) langRequests.push(req.url()); });
        await gotoApp(page);
        const r = await page.evaluate((markedSrc) => {
            const marked = eval("(" + markedSrc + ")")();
            const norm = s => String(s).replace(/\s+/g, " ").trim();
            const wrong = marked.filter(m => typeof UI_STRINGS[m.key] !== "string" || norm(UI_STRINGS[m.key]) !== m.shown).map(m => `${m.key}${m.attr ? " @" + m.attr : ""}: shows ${JSON.stringify(m.shown)}, UI_STRINGS has ${JSON.stringify(UI_STRINGS[m.key])}`);
            UI_STRINGS["qa.card"] = "Card {n} of {total}";
            UI_STRINGS["qa.cards"] = { one: "{n} card", other: "{n} cards" };
            const logged = [];
            const realError = console.error;
            console.error = (...a) => logged.push(a.join(" "));
            let missing;
            try { missing = t("qa.no-such-key"); } finally { console.error = realError; }
            const out = {
                n: marked.length, keys: Object.keys(UI_STRINGS).length, wrong, lang: uiLang, title: document.title,
                filled: t("qa.card", { n: 2, total: 5 }), keepsUnknown: t("qa.card", { n: 2 }),
                one: t("qa.cards", { n: 1 }), many: t("qa.cards", { n: 3 }), zero: t("qa.cards", { n: 0 }),
                missing, logged,
            };
            delete UI_STRINGS["qa.card"]; delete UI_STRINGS["qa.cards"];
            return out;
        }, markedStrings.toString());
        assert(r.n >= 150 && r.keys >= 140, `only ${r.n} marked strings and ${r.keys} keys`);
        assert(r.wrong.length === 0, `marked strings that don't match UI_STRINGS: ${r.wrong.slice(0, 5).join("; ")}`);
        assert(r.lang === "en" && r.title === "Learn Arabic — Vocabulary Trainer", `lang ${r.lang}, title ${r.title}`);
        assert(r.filled === "Card 2 of 5" && r.keepsUnknown === "Card 2 of {total}", `placeholders: ${r.filled} / ${r.keepsUnknown}`);
        assert(r.one === "1 card" && r.many === "3 cards" && r.zero === "0 cards", `plurals: ${r.one} / ${r.many} / ${r.zero}`);
        assert(r.missing === "qa.no-such-key" && r.logged.length === 1 && /qa\.no-such-key/.test(r.logged[0]), `a missing key returned ${JSON.stringify(r.missing)} and logged ${JSON.stringify(r.logged)}`);
        assert(langRequests.length === 0, `English requested a language file: ${langRequests.join(", ")}`);
        assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, "interface strings");
        await context.close();
    });

    await check("M29.1d2: the strings built from a key at runtime: each set of strands in the Learn suggestion and the Progress headline, every stored date, every topic, Search's group buttons and what hasn't synced read as they did; tAppend() puts an email in as text", async () => {
        const { context, page, pageErrors, consoleErrors, failedRequestUrls } = await freshPage(browser);
        await gotoApp(page);
        const r = await page.evaluate(() => {
            const bad = [];
            const core = ["reading", "vocabulary", "grammar"];
            const name = id => (SKILLS.find(s => s.id === id) || {}).name || id;
            for (let mask = 1; mask < 8; mask++) {
                const known = core.filter((_, i) => mask & (1 << i));
                // the English placementSuggestion() and renderSkillsPanel() composed before M29.1d2
                const names = known.map(s => name(s).toLowerCase());
                const basis = names.length >= 3 ? "reading, vocabulary and grammar" : names.length === 2 ? `${names[0]} and ${names[1]}` : names[0];
                const was = `Your ${basis} ${names.length === 1 ? "is" : "are"} around <strong>B1</strong>.`;
                const now = t("learn.suggest.level." + known.join("-"), { level: "<strong>B1</strong>" });
                if (now !== was) bad.push(`${known.join("-")}: ${now} ≠ ${was}`);
                if (known.length < 3) {
                    const was2 = `So far: B1, from your ${known.map(name).join(" and ")}. Keep going to place the rest.`;
                    const now2 = t("skills.soFar." + known.join("-"), { level: "B1" });
                    if (now2 !== was2) bad.push(`${known.join("-")}: ${now2} ≠ ${was2}`);
                }
            }
            for (let d = new Date(2026, 0, 1); d.getFullYear() === 2026; d.setDate(d.getDate() + 1))
                if (formatStoredDay(d.toDateString()) !== d.toDateString()) bad.push(`${d.toDateString()} → ${formatStoredDay(d.toDateString())}`);
            for (const tag of new Set((CONTENT.lexemes || []).map(l => l.topic).filter(Boolean)))
                if (UI_STRINGS["topic." + tag] === undefined || topicTagLabel(tag) !== tag) bad.push(`topic ${tag}`);
            for (const meta of Object.values(SEARCH_GROUP_META))
                if (t(meta.more, { n: 7 }) !== "Show all 7 " + meta.label.toLowerCase()) bad.push(`search: ${t(meta.more, { n: 7 })}`);
            const pend = [t("sync.pending.lessons", { n: 1 }), t("sync.pending.lessons", { n: 2 }), t("sync.pending.answers", { n: 1 }), t("sync.pending.settings", { n: 3 })].join("|");
            if (pend !== "1 lesson|2 lessons|1 answer|3 settings and stats") bad.push(`pending: ${pend}`);
            const el = document.createElement("p");
            const who = document.createElement("strong");
            who.textContent = "<b>a</b>@example.test";
            tAppend(el, "account.signedInAs", { email: who });
            return { bad, text: el.textContent, html: el.innerHTML };
        });
        assert(r.bad.length === 0, `${r.bad.length} differ: ${r.bad.slice(0, 5).join("; ")}`);
        assert(r.text === "Signed in as <b>a</b>@example.test." && !/<b>/.test(r.html), `tAppend gave ${r.html}`);
        assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, "runtime keys");
        await context.close();
    });

    await check("M29.1b: in the QA pseudo-languages xx and xx-rtl every marked string, attribute and the title show ⟦…⟧, and every nav view still opens with no error", async () => {
        // Written fresh from content/ui.json, so `--grep` runs see the current table.
        require("child_process").execFileSync(process.execPath, [path.join(ROOT, "tools", "build-content.js"), "--pseudo"], { cwd: ROOT, stdio: "ignore" });
        for (const code of ["xx", "xx-rtl"]) {
            const { context, page, pageErrors, consoleErrors, failedRequestUrls, externalRequestUrls } = await freshPage(browser);
            await seedThenGoto(page, [["learnArabic_progress_v2", JSON.stringify({ onboarded: true, emphasis: "both" })], ["learnArabic_langQA", code]]);
            await page.waitForFunction(() => document.querySelectorAll("#alphabetGrid > *").length > 0, null, { timeout: 10000 });
            const r = await page.evaluate(([markedSrc, views]) => {
                const marked = eval("(" + markedSrc + ")")();
                const wrapped = s => /^⟦[\s\S]*⟧$/.test(s);
                const bare = marked.filter(m => !wrapped(m.text !== undefined ? m.text : m.shown)).map(m => `${m.key}${m.attr ? " @" + m.attr : ""}: ${JSON.stringify(m.shown).slice(0, 60)}`);
                const opened = views.filter(v => { setView(v); return !document.getElementById("view-" + v).hidden; });
                return { lang: uiLang, dir: uiPack && uiPack.dir, n: marked.length, bare, title: document.title, opened };
            }, [markedStrings.toString(), NAV_VIEWS]);
            assert(r.lang === code && r.dir === (code === "xx-rtl" ? "rtl" : "ltr"), `${code}: loaded ${r.lang} (${r.dir})`);
            assert(r.n >= 150 && r.bare.length === 0, `${code}: ${r.bare.length} of ${r.n} marked strings aren't wrapped: ${r.bare.slice(0, 5).join("; ")}`);
            assert(/^⟦.*⟧$/.test(r.title), `${code}: the title is ${r.title}`);
            assert(r.opened.length === NAV_VIEWS.length, `${code}: only ${r.opened.join(", ")} opened`);
            assert(externalRequestUrls.length === 0, `${code}: requests left the app: ${externalRequestUrls.join(", ")}`);
            assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, code);
            await context.close();
        }
    });

    await check("M29.1b: a language file that can't load leaves the app in English, with no script error", async () => {
        // A copy of the page beside the app's files but with no lang/ folder.
        const dir = fs.mkdtempSync(path.join(require("os").tmpdir(), "m29-nolang-"));
        try {
            fs.copyFileSync(INDEX_HTML, path.join(dir, "index.html"));
            for (const f of ["assets", "icons", "manifest.json"]) fs.symlinkSync(path.join(ROOT, f), path.join(dir, f));
            const { context, page, pageErrors, consoleErrors, failedRequestUrls } = await freshPage(browser);
            await page.goto(SEED_URL, { waitUntil: "load" });
            await page.evaluate(() => { localStorage.setItem("learnArabic_progress_v2", JSON.stringify({ onboarded: true, emphasis: "both" })); localStorage.setItem("learnArabic_langQA", "xx"); });
            await page.goto("file://" + path.join(dir, "index.html"), { waitUntil: "load" });
            await page.waitForFunction(() => document.querySelectorAll("#alphabetGrid > *").length > 0, null, { timeout: 10000 });
            const r = await page.evaluate((markedSrc) => {
                const marked = eval("(" + markedSrc + ")")();
                const norm = s => String(s).replace(/\s+/g, " ").trim();
                return { lang: uiLang, pack: uiPack, title: document.title, wrong: marked.filter(m => norm(UI_STRINGS[m.key]) !== m.shown).map(m => m.key) };
            }, markedStrings.toString());
            assert(r.lang === "en" && r.pack === null, `the app is in ${r.lang}`);
            assert(r.wrong.length === 0 && r.title === "Learn Arabic — Vocabulary Trainer", `not English: ${r.wrong.slice(0, 5).join(", ")} / ${r.title}`);
            assert(pageErrors.length === 0, `script errors: ${pageErrors.join(" | ")}`);
            // The browser itself reports the missing file; nothing else may fail.
            assert(failedRequestUrls.length === 1 && /\/lang\/xx\.js$/.test(failedRequestUrls[0]), `failed requests: ${failedRequestUrls.join(", ")}`);
            assert(consoleErrors.every(e => /Failed to load resource/.test(e)), `console errors: ${consoleErrors.join(" | ")}`);
            await context.close();
        } finally {
            fs.rmSync(dir, { recursive: true, force: true });
        }
    });

    // M29.1c — content by language (m29_implementation_scope.md §6). The
    // English every content field holds, keyed as the build keys it.
    const contentSource = () => {
        const CI = require("./content-i18n.js");
        const a = INDEX_SRC.indexOf("/* ===== AUTO-GENERATED by tools/build-content.js");
        const b = INDEX_SRC.indexOf("/* ===== END AUTO-GENERATED (CONTENT) ===== */");
        const ctx = {};
        require("vm").createContext(ctx);
        require("vm").runInContext(INDEX_SRC.slice(a, b) + "\n;this.CONTENT = CONTENT;", ctx);
        const src = CI.sourceStrings(ctx.CONTENT);
        let places = 0;
        for (const s of src.map.values()) places += s.count;
        return { english: new Set([...src.map.values()].map(s => s.en)), places, normalize: CI.i18nNormalize };
    };

    // One session in xx serves both checks below: what is left outside ⟦…⟧
    // on every screen, by tools/i18n-unwrapped.js.
    let xxSession = null;
    const xxRun = () => xxSession || (xxSession = require("./i18n-unwrapped.js").collect(browser, INDEX_HTML));

    await check("M29.1c: in xx, no content string is left in English on any screen: onboarding, every view, Settings, the letter detail, the vocabulary modes, Search, placement, and every step of every available lesson on each track", async () => {
        const { english, normalize } = contentSource();
        const run = await xxRun();
        // M29.1d2 emptied the list of the script's own strings that equal a
        // content string: the script writes no English of its own now, so any
        // content English on a screen is a string the overlay missed.
        const left = [];
        for (const [screen, runs] of run.screens) for (const r of runs.keys()) {
            const n = normalize(r.replace(/^[a-z-]+=/, ""));
            if (english.has(n)) left.push(`${screen}: ${JSON.stringify(n.slice(0, 80))}`);
        }
        assert(run.lessons >= 160 && run.steps >= 4000, `the walk covered only ${run.lessons} lessons and ${run.steps} steps`);
        assert(left.length === 0, `${left.length} content string(s) still in English, e.g. ${left.slice(0, 6).join("; ")}`);
        assert(run.wrapped > 10000, `only ${run.wrapped} translated runs`);
        assert(run.errors.length === 0, `errors in xx: ${run.errors.slice(0, 5).join(" | ")}`);
    });

    await check("M29.1d: in xx, no screen shows English outside ⟦…⟧ (tools/i18n-unwrapped-allow.json is empty, and stays so): every view, Settings, the account dialogs, the letter detail, the vocabulary modes, Search, placement and every lesson step", async () => {
        const U = require("./i18n-unwrapped.js");
        const run = await xxRun();
        const allow = U.readAllow();
        assert(allow, "tools/i18n-unwrapped-allow.json is missing");
        const listed = [...allow.values()].reduce((n, set) => n + set.size, 0);
        assert(listed === 0, `tools/i18n-unwrapped-allow.json lists ${listed} run(s); since M29.1d2 it is empty`);
        const { fresh, stale } = U.compareAllow(run.screens, allow);
        assert(fresh.length === 0, `${fresh.length} run(s) of English outside ⟦…⟧ not on the list; put them in content/ui.json, or mark transliteration [data-i18n-skip]: ${fresh.slice(0, 8).join("; ")}`);
        assert(stale.length === 0, `${stale.length} entr(ies) no screen shows any more; run node tools/i18n-unwrapped.js --write: ${stale.slice(0, 8).join("; ")}`);
        assert(run.errors.length === 0, `errors in xx: ${run.errors.slice(0, 5).join(" | ")}`);
    });

    await check("M29.1c: the overlay put back gives the English content exactly, and put on again gives the same translation; Search still matches English; a right answer is found by a flag, not by its English", async () => {
        const { places } = contentSource();
        const tables = (page) => page.evaluate(() => JSON.stringify(CONTENT));
        const searchHouse = async (page) => {
            await page.evaluate(() => { openSearch(); const i = document.getElementById("searchInput"); i.value = "house"; searchOnInput(); });
            await page.waitForTimeout(400);
            return page.evaluate(() => ({ n: document.querySelectorAll("#view-search .search-item").length, text: document.getElementById("view-search").innerText, results: document.getElementById("searchResults").innerText }));
        };
        const english = {};
        {
            const s = await freshPage(browser);
            await gotoApp(s.page);
            english.tables = await tables(s.page);
            english.search = await searchHouse(s.page);
            assertNoErrors(s.pageErrors, s.consoleErrors, s.failedRequestUrls, "English");
            await s.context.close();
        }
        const { context, page, pageErrors, consoleErrors, failedRequestUrls } = await freshPage(browser);
        await seedThenGoto(page, [["learnArabic_progress_v2", JSON.stringify({ onboarded: true, emphasis: "both" })], ["learnArabic_langQA", "xx"]]);
        await page.waitForFunction(() => document.querySelectorAll("#alphabetGrid > *").length > 0, null, { timeout: 10000 });
        const xx = await tables(page);
        const r = await page.evaluate(() => {
            const replaced = contentEnglishLog.length;
            const houseEn = contentEnglish(LEXEMES.find(l => l.id === "lex:hom-01"), "en");
            undoContentLanguage();
            const back = JSON.stringify(CONTENT);
            const again = applyContentLanguage(uiPack);
            return { replaced, houseEn, back, again, after: JSON.stringify(CONTENT), logged: contentEnglishLog.length };
        });
        assert(r.replaced === places && r.again === places && r.logged === places, `the overlay replaced ${r.replaced}, then ${r.again}; the build counts ${places}`);
        assert(xx !== english.tables && r.back === english.tables, "after undoContentLanguage() the content tables are not exactly the English ones");
        assert(r.after === xx, "putting the overlay on again doesn't give the same translation");
        assert(/^house\b/.test(r.houseEn), `contentEnglish() of lex:hom-01 is ${r.houseEn}`);
        const search = await searchHouse(page);
        assert(search.n > 0 && search.n === english.search.n, `Search for "house" found ${search.n} in xx and ${english.search.n} in English`);
        assert(/⟦/.test(search.results), "Search's results aren't shown in the learner's language");
        const g = await page.evaluate(() => {
            const q = buildListenChooseMeaningQuestion("hom-01", ["foo-09", "sch-06", "col-02"]);
            setView("vocabulary");
            setMode("quiz");
            const btns = [...document.querySelectorAll("#quizOptions .quiz-opt")];
            const right = btns.filter(b => b.dataset.correct === "true");
            const wrong = btns.find(b => b.dataset.correct !== "true");
            wrong.click();
            return { listen: q.options[q.correctIndex] === q.english, nRight: right.length, marked: right.length === 1 && right[0].classList.contains("correct") };
        });
        assert(g.listen, "listen-choose-meaning's right option isn't the word's meaning");
        assert(g.nRight === 1 && g.marked, `the quiz marked ${g.nRight} right option(s); shown after a wrong answer: ${g.marked}`);
        assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, "xx");
        await context.close();
    });

    await check("M29.1e: a right-to-left interface: <html> takes the language's code and direction; arrows turn round (not inside Arabic, not in a filled-in value); Latin runs are isolated; \"next card\" is the arrow the line reads toward; labels in the forms table read right to left. English is untouched", async () => {
        const probe = () => {
            const div = document.createElement("div");
            div.textContent = "⟦kitāb (n.)⟧ — كِتَاب";
            document.body.appendChild(div);
            isolateArabicRuns(div);
            const latin = [...div.querySelectorAll(".latin-run")].map(s => s.textContent + "/" + s.dir);
            const groups = div.querySelectorAll(".run-group").length, ar = div.querySelectorAll(".ar-run").length, text = div.textContent;
            div.remove();
            setView("vocabulary"); setMode("flash");
            const at = currentCard;
            document.dispatchEvent(new KeyboardEvent("keydown", { code: "ArrowLeft", bubbles: true }));
            const afterLeft = currentCard;
            document.dispatchEvent(new KeyboardEvent("keydown", { code: "ArrowRight", bubbles: true }));
            const afterRight = currentCard;
            setView("alphabet");
            openLetterModal(arabicAlphabet[1].id);
            const th = document.querySelector("#letterModalDialog .forms-table th");
            const thDir = th ? getComputedStyle(th).direction : null;
            closeLetterModal();
            return {
                lang: document.documentElement.lang, dir: document.documentElement.getAttribute("dir"), uiDir,
                next: t("lesson.next"), back: t("lesson.back"), link: t("search.lessonLink", { prefix: "", title: "x →" }),
                inArabic: mirrorArrows("كَتَبَ ← يَكْتُبُ"), between: mirrorArrows("(كَتَبَ → كُتِبَ)"), seq: mirrorArrows("letters → syllables → words"),
                latin, groups, ar, text, moved: [at, afterLeft, afterRight], thDir,
            };
        };
        const runIn = async (code) => {
            const { context, page, pageErrors, consoleErrors, failedRequestUrls } = await freshPage(browser);
            const seed = [["learnArabic_progress_v2", JSON.stringify({ onboarded: true, emphasis: "both" })]];
            if (code) seed.push(["learnArabic_langQA", code]);
            await seedThenGoto(page, seed);
            await page.waitForFunction(() => document.querySelectorAll("#alphabetGrid > *").length > 0, null, { timeout: 10000 });
            const r = await page.evaluate(probe);
            assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, code || "English");
            await context.close();
            return r;
        };
        require("child_process").execFileSync(process.execPath, [path.join(ROOT, "tools", "build-content.js"), "--pseudo"], { cwd: ROOT, stdio: "ignore" });
        const en = await runIn(null), rtl = await runIn("xx-rtl"), ltr = await runIn("xx");
        // English: nothing changes.
        assert(en.lang === "en" && en.dir === null && en.uiDir === "ltr", `English: <html lang="${en.lang}" dir="${en.dir}">`);
        assert(en.next === "Next →" && en.back === "← Back" && en.link === "x → →", `English arrows changed: ${en.next} | ${en.back} | ${en.link}`);
        assert(en.latin.length === 0 && en.groups === 0 && en.ar === 1, `English: Latin runs were isolated (${en.latin.join(", ")}), or the Arabic wasn't (${en.ar})`);
        assert(en.moved[1] === en.moved[0] && en.moved[2] !== en.moved[1], `English: ArrowLeft/ArrowRight moved the card ${en.moved.join(" → ")}`);
        assert(en.thDir === "ltr", `English: the forms table's labels read ${en.thDir}`);
        // xx (left to right): the language's code, no turning.
        assert(ltr.lang === "xx" && ltr.dir === "ltr" && ltr.latin.length === 0, `xx: <html lang="${ltr.lang}" dir="${ltr.dir}">, ${ltr.latin.length} Latin runs isolated`);
        assert(/→⟧$/.test(ltr.next) && /^⟦←/.test(ltr.back), `xx: the arrows turned: ${ltr.next} | ${ltr.back}`);
        // xx-rtl: right to left.
        assert(rtl.lang === "xx-rtl" && rtl.dir === "rtl" && rtl.uiDir === "rtl", `xx-rtl: <html lang="${rtl.lang}" dir="${rtl.dir}">`);
        assert(/←⟧$/.test(rtl.next) && /^⟦→/.test(rtl.back) && !/←/.test(rtl.back), `xx-rtl: the arrows didn't turn: ${rtl.next} | ${rtl.back}`);
        assert(rtl.link === "⟦x → ←⟧", `xx-rtl: a filled-in value was turned, or the string's own arrow wasn't: ${rtl.link}`);
        assert(rtl.inArabic === "كَتَبَ ← يَكْتُبُ" && rtl.between === "(كَتَبَ ← كُتِبَ)" && rtl.seq === "letters ← syllables ← words",
            `mirrorArrows: ${rtl.inArabic} | ${rtl.between} | ${rtl.seq}`);
        assert(rtl.latin.join(", ") === "kitāb/ltr, n/ltr" && rtl.groups === 1 && rtl.ar === 1 && rtl.text === "⟦kitāb (n.)⟧ — كِتَاب",
            `xx-rtl: isolation gave ${rtl.latin.join(", ")}, ${rtl.groups} group(s), ${rtl.ar} Arabic run(s), text ${rtl.text}`);
        assert(rtl.moved[1] !== rtl.moved[0] && rtl.moved[2] === rtl.moved[1], `xx-rtl: ArrowLeft/ArrowRight moved the card ${rtl.moved.join(" → ")}`);
        assert(rtl.thDir === "rtl", `xx-rtl: the forms table's labels read ${rtl.thDir}`);
    });

    await check("M29.1e: at 375 px, xx and xx-rtl fit on every screen (no page wider than the window, no text out of its block, no control overlapping another or leaving the window), and xx-rtl is xx's mirror image: tools/i18n-layout.js over the rendered-text session", async () => {
        const found = await require("./i18n-layout.js").layoutProblems(browser, ["xx", "xx-rtl"], 375);
        assert(found.count.screens > 1000 && found.count.boxes > 100000, `the session measured only ${found.count.screens} screens and compared ${found.count.boxes} boxes`);
        assert(found.length === 0, `${found.length} problem(s):\n${found.slice(0, 15).map(f => `${f.lang} — ${f.label}: ${f.problem}`).join("\n")}`);
    });

    await check("M29.1f: while English is the only language the choice is hidden: onboarding starts at the goal step, Settings has no language, and nothing new is saved. <head>'s loader lists the build's live languages and reads STORAGE_KEY; a stored language that isn't listed, or isn't a code, loads English", async () => {
        const src = fs.readFileSync(INDEX_HTML, "utf8");
        const headLive = (/var LANG_LIVE = (\[[^\]\n]*\]);/.exec(src) || [])[1];
        const headKey = (/JSON\.parse\(localStorage\.getItem\("([^"]+)"\)\);\s*\/\/ STORAGE_KEY/.exec(src) || [])[1];
        const open = async (seed) => {
            const { context, page, pageErrors, consoleErrors, failedRequestUrls, externalRequestUrls } = await freshPage(browser);
            await seedThenGoto(page, seed);
            await page.waitForFunction(() => document.querySelectorAll("#alphabetGrid > *").length > 0, null, { timeout: 10000 });
            return { context, page, pageErrors, consoleErrors, failedRequestUrls, externalRequestUrls };
        };
        const fail = [];
        {
            const { context, page, pageErrors, consoleErrors, failedRequestUrls } = await open([]);
            const r = await page.evaluate(() => {
                const first = { h2: (document.querySelector("#emphasisModal h2") || {}).textContent, langOptions: document.querySelectorAll(".lang-option").length };
                document.querySelector("#emphasisModal .emphasis-option").click();
                openSettings();
                const settings = { langGroup: !!document.getElementById("settingsLangLabel"), langOptions: document.querySelectorAll(".lang-option").length };
                closeEmphasisModal();
                return { first, settings, goal: t("onboarding.title"), n: selectableLanguages().length, live: JSON.stringify(LANGUAGES.filter(l => l.status === "live").map(l => l.code)),
                    key: STORAGE_KEY, saved: JSON.parse(localStorage.getItem(STORAGE_KEY)), lang: document.documentElement.lang, dir: document.documentElement.getAttribute("dir"), req: window.LANG_REQUEST || null };
            });
            if (r.first.h2 !== r.goal || r.first.langOptions) fail.push(`onboarding should start at the goal step with no language: ${JSON.stringify(r.first)}`);
            if (r.settings.langGroup || r.settings.langOptions) fail.push(`Settings shows a language choice: ${JSON.stringify(r.settings)}`);
            if (r.n !== 1) fail.push(`${r.n} languages to choose from, not 1 (English)`);
            if (!r.saved || r.saved.onboarded !== true || Object.prototype.hasOwnProperty.call(r.saved, "lang")) fail.push(`the saved profile: onboarded ${r.saved && r.saved.onboarded}, keys ${r.saved && Object.keys(r.saved).join(",")}`);
            if (r.lang !== "en" || r.dir !== null || r.req) fail.push(`English: <html lang=${r.lang} dir=${r.dir}>, LANG_REQUEST ${r.req}`);
            if (headLive !== r.live) fail.push(`<head>'s LANG_LIVE is ${headLive}, the build's live languages ${r.live}`);
            if (headKey !== r.key) fail.push(`<head> reads the profile from ${headKey}, not STORAGE_KEY ${r.key}`);
            assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, "English");
            await context.close();
        }
        for (const lang of ["xx", "fr", "x\"><b>"]) {
            const { context, page, pageErrors, consoleErrors, failedRequestUrls, externalRequestUrls } = await open([["learnArabic_progress_v2", JSON.stringify({ onboarded: true, emphasis: "both", lang })]]);
            const r = await page.evaluate(() => { saveProgress(); return { lang: document.documentElement.lang, req: window.LANG_REQUEST || null, scripts: [...document.scripts].filter(s => /lang\//.test(s.src)).length, kept: JSON.parse(localStorage.getItem(STORAGE_KEY)).lang }; });
            const keep = lang === "x\"><b>" ? undefined : lang;
            if (r.lang !== "en" || r.req || r.scripts) fail.push(`a stored ${JSON.stringify(lang)} with nothing listed should load English: <html lang=${r.lang}>, LANG_REQUEST ${r.req}, ${r.scripts} language script(s)`);
            if (r.kept !== keep) fail.push(`a stored ${JSON.stringify(lang)} was saved back as ${JSON.stringify(r.kept)}, not ${JSON.stringify(keep)}`);
            if (externalRequestUrls.length) fail.push(`requests to another origin: ${externalRequestUrls.join(", ")}`);
            assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, `a stored ${JSON.stringify(lang)}`);
            await context.close();
        }
        assert(fail.length === 0, fail.join("\n"));
    });

    await check("M29.1f: with the pseudo-languages listed (the QA flag), onboarding's first step and Settings choose the language, each listed by its own name; another language reloads the page into it, keeping progress, the view, a lesson at its step and Settings; the language on screen doesn't reload", async () => {
        require("child_process").execFileSync(process.execPath, [path.join(ROOT, "tools", "build-content.js"), "--pseudo"], { cwd: ROOT, stdio: "ignore" });
        const fail = [];
        const state = (page) => page.evaluate(() => ({
            lang: document.documentElement.lang, dir: document.documentElement.getAttribute("dir"), plang: progress.lang, view: currentView,
            h2: (document.querySelector("#emphasisModal h2") || {}).textContent || null,
            options: [...document.querySelectorAll(".lang-option")].map(b => b.dataset.lang + (b.classList.contains("selected") && b.getAttribute("aria-pressed") === "true" ? "*" : "")),
            names: [...document.querySelectorAll(".lang-option .eo-title")].map(n => [n.textContent, n.lang, n.dir, n.hasAttribute("data-i18n-skip")].join("|")),
            settings: !!document.getElementById("settingsLangLabel"),
            lesson: activeLesson ? (activeLesson.curriculumLessonId || activeLesson.id) : null, step: lessonStepIndex,
            saved: localStorage.getItem(STORAGE_KEY), goal: t("onboarding.title"), language: t("onboarding.language"), req: window.LANG_REQUEST || null,
        }));
        const clickAndLoad = (page, sel) => Promise.all([page.waitForEvent("load"), page.click(sel)]);
        const { context, page, pageErrors, consoleErrors, failedRequestUrls, externalRequestUrls } = await freshPage(browser);
        // Onboarding, in English, with the pseudo-languages listed.
        await seedThenGoto(page, [["learnArabic_langQA", "en"]]);
        await page.waitForSelector("#emphasisModal .lang-option", { timeout: 10000 });
        let s = await state(page);
        if (s.h2 !== s.language || s.h2 !== "Choose the app’s language") fail.push(`onboarding's first step: "${s.h2}"`);
        if (s.options.join() !== "en*,xx,xx-rtl") fail.push(`the options: ${s.options.join()}`);
        if (s.names.join() !== "English|en|ltr|true,⟦xx⟧|xx|ltr|true,⟦xx-rtl⟧|xx-rtl|rtl|true") fail.push(`the names: ${s.names.join()}`);
        await clickAndLoad(page, '.lang-option[data-lang="xx"]');
        await page.waitForSelector("#emphasisModal .emphasis-option", { timeout: 10000 });
        s = await state(page);
        if (s.lang !== "xx" || s.dir !== "ltr" || s.req !== "xx") fail.push(`after picking xx: <html lang=${s.lang} dir=${s.dir}>, LANG_REQUEST ${s.req}`);
        if (s.h2 !== s.goal || !/^⟦/.test(s.h2) || s.options.length) fail.push(`after the reload, onboarding should be at the goal step, in xx: "${s.h2}", ${s.options.length} language option(s)`);
        if (s.plang !== "xx" || JSON.parse(s.saved).lang !== "xx") fail.push(`progress.lang ${s.plang}, saved ${JSON.parse(s.saved).lang}`);
        await page.click("#emphasisModal .emphasis-option");
        if (!(await page.evaluate(() => progress.onboarded === true && !document.getElementById("emphasisModal")))) fail.push("the goal step didn't finish onboarding");

        // Settings, in a lesson at its third step: xx-rtl, then back to English.
        await page.evaluate(() => {
            progress.mastered = ["lex:sch-06", "lex:sch-01", "lex:fc-3"]; progress.quizBest = 40; progress.dailyGoal = 20; saveProgress();
            const node = CURRICULUM.lessons.find(l => l.status === "available" && l.source === "generate");
            startCurriculumLesson(node.id, "learn");
            lessonStepIndex = 2; renderLessonStep();
            openSettings();
        });
        const before = await state(page);
        if (!before.settings || before.options.join() !== "en,xx*,xx-rtl") fail.push(`Settings in xx: ${before.settings ? before.options.join() : "no language group"}`);
        await clickAndLoad(page, '#emphasisModal .lang-option[data-lang="xx-rtl"]');
        await page.waitForSelector("#settingsLangLabel", { timeout: 10000 });
        s = await state(page);
        if (s.lang !== "xx-rtl" || s.dir !== "rtl") fail.push(`after picking xx-rtl: <html lang=${s.lang} dir=${s.dir}>`);
        if (s.view !== "lesson" || s.lesson !== before.lesson || s.step !== 2) fail.push(`the lesson should come back at its step: ${s.view}, ${s.lesson} step ${s.step} (was ${before.lesson} step 2)`);
        if (s.options.join() !== "en,xx,xx-rtl*") fail.push(`Settings after the reload: ${s.options.join()}`);
        const mine = (json) => { const p = JSON.parse(json); delete p.lang; return JSON.stringify(p); };
        if (mine(s.saved) !== mine(before.saved)) {
            const a = JSON.parse(before.saved), b = JSON.parse(s.saved);
            fail.push("the switch changed the saved progress beyond lang: " + [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => k !== "lang" && JSON.stringify(a[k]) !== JSON.stringify(b[k])).map(k => `${k}: ${JSON.stringify(a[k]).slice(0, 200)} -> ${JSON.stringify(b[k]).slice(0, 200)}`).join("; "));
        }
        if (JSON.parse(s.saved).lang !== "xx-rtl") fail.push(`saved lang ${JSON.parse(s.saved).lang}`);
        await page.evaluate(() => { exitLesson(); closeEmphasisModal(); setView("vocabulary"); openSettings(); });
        await clickAndLoad(page, '#emphasisModal .lang-option[data-lang="en"]');
        await page.waitForSelector("#settingsLangLabel", { timeout: 10000 });
        s = await state(page);
        if (s.lang !== "en" || s.dir !== null || s.req || s.view !== "vocabulary" || !s.settings) fail.push(`back to English: <html lang=${s.lang} dir=${s.dir}>, LANG_REQUEST ${s.req}, view ${s.view}, Settings ${s.settings}`);
        if (s.plang !== "en") fail.push(`progress.lang after picking English: ${s.plang}`);
        // The language on screen: saved, no reload.
        const stayed = await page.evaluate(() => {
            window.__noReload = true;
            progress.lang = undefined; delete progress.lang; saveProgress();
            document.querySelector('#emphasisModal .lang-option[data-lang="en"]').click();
            return { marker: window.__noReload === true, plang: progress.lang, settings: !!document.getElementById("settingsLangLabel") };
        });
        await page.waitForTimeout(300);
        if (!stayed.marker || !(await page.evaluate(() => window.__noReload === true)) || stayed.plang !== "en" || !stayed.settings) fail.push(`picking the language on screen: ${JSON.stringify(stayed)}`);
        if (externalRequestUrls.length) fail.push(`requests to another origin: ${externalRequestUrls.join(", ")}`);
        assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, "the language choice");
        await context.close();
        assert(fail.length === 0, fail.join("\n"));
    });

    await check("M29.2a: French is a draft: never listed and never loaded without the QA flag; the flag set to fr loads lang/fr.js, lists Français, and shows English wherever French is missing; <head>'s LANG_DRAFT is the build's drafts; git tracks no draft's file", async () => {
        require("child_process").execFileSync(process.execPath, [path.join(ROOT, "tools", "build-content.js"), "--pseudo"], { cwd: ROOT, stdio: "ignore" });
        const src = fs.readFileSync(INDEX_HTML, "utf8");
        const headDraft = (/var LANG_DRAFT = (\[[^\]\n]*\]);/.exec(src) || [])[1];
        const langs = JSON.parse(fs.readFileSync(path.join(ROOT, "content", "i18n", "languages.json"), "utf8"));
        const drafts = langs.filter(l => l.status === "draft").map(l => l.code);
        const fail = [];
        if (headDraft !== JSON.stringify(drafts)) fail.push(`<head>'s LANG_DRAFT is ${headDraft}, the build's drafts ${JSON.stringify(drafts)}`);
        if (drafts.indexOf("fr") === -1) fail.push("fr isn't a draft in content/i18n/languages.json");
        const tracked = require("child_process").execFileSync("git", ["ls-files", "lang"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean);
        const live = langs.filter(l => l.status === "live").map(l => `lang/${l.code}.js`);
        const strays = tracked.filter(f => live.indexOf(f) === -1);
        if (strays.length) fail.push(`git tracks ${strays.join(", ")}: only a live language's file is committed (m29.2_french_scope.md §4.2)`);
        const run = async (seed) => {
            const { context, page, pageErrors, consoleErrors, failedRequestUrls, externalRequestUrls } = await freshPage(browser);
            await seedThenGoto(page, seed);
            await page.waitForFunction(() => document.querySelectorAll("#alphabetGrid > *").length > 0, null, { timeout: 10000 });
            const r = await page.evaluate(() => ({
                lang: document.documentElement.lang, req: window.LANG_REQUEST || null, uiLang, packed: !!(window.LANG_PACKS && window.LANG_PACKS.fr),
                scripts: [...document.scripts].filter(s => /lang\//.test(s.src)).map(s => s.src.replace(/^.*\/lang\//, "lang/")),
                options: selectableLanguages().map(l => l.code + "|" + l.name).join(","), text: document.body.innerText,
            }));
            assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, `seed ${JSON.stringify(seed)}`);
            if (externalRequestUrls.length) fail.push(`requests to another origin: ${externalRequestUrls.join(", ")}`);
            await context.close();
            return r;
        };
        const profile = ["learnArabic_progress_v2", JSON.stringify({ onboarded: true, emphasis: "both" })];
        const en = await run([profile]);
        if (en.req || en.scripts.length || en.options !== "en|English") fail.push(`no flag: LANG_REQUEST ${en.req}, scripts ${en.scripts.join(",")}, options ${en.options}`);
        const chosen = await run([["learnArabic_progress_v2", JSON.stringify({ onboarded: true, emphasis: "both", lang: "fr" })]]);
        if (chosen.req || chosen.scripts.length) fail.push(`a stored fr with no flag should load English: LANG_REQUEST ${chosen.req}, scripts ${chosen.scripts.join(",")}`);
        const xx = await run([profile, ["learnArabic_langQA", "en"]]);
        if (xx.options !== "en|English,xx|⟦xx⟧,xx-rtl|⟦xx-rtl⟧") fail.push(`the flag set to en lists ${xx.options}: a draft is listed only when the flag names it`);
        const fr = await run([profile, ["learnArabic_langQA", "fr"]]);
        if (fr.lang !== "fr" || fr.req !== "fr" || fr.uiLang !== "fr" || !fr.packed || fr.scripts.join() !== "lang/fr.js") fail.push(`the flag set to fr: <html lang=${fr.lang}>, LANG_REQUEST ${fr.req}, uiLang ${fr.uiLang}, pack ${fr.packed}, scripts ${fr.scripts.join(",")}`);
        if (fr.options !== "en|English,fr|Français,xx|⟦xx⟧,xx-rtl|⟦xx-rtl⟧") fail.push(`the flag set to fr lists ${fr.options}`);
        // Today the draft translates nothing, so the home page is the English one, word for word.
        const frFile = fs.readFileSync(path.join(ROOT, "lang", "fr.js"), "utf8");
        const pack = JSON.parse(frFile.slice(frFile.indexOf("] = ") + 4, frFile.lastIndexOf(";")));
        if (!Object.keys(pack.ui).length && !Object.keys(pack.content).length && fr.text !== en.text) fail.push("with nothing translated, the French home page isn't the English one: a missing string must fall back to English");
        assert(fail.length === 0, fail.join("\n"));
    });

    await check("M29.2a: in another language Search finds the shown text as well as the English, and the language file's own terms, stopwords and elisions; in English, where the shown text is the English, no field is added", async () => {
        const { context, page, pageErrors, consoleErrors, failedRequestUrls } = await freshPage(browser);
        await seedThenGoto(page, [["learnArabic_progress_v2", JSON.stringify({ onboarded: true, emphasis: "both" })]]);
        await page.waitForFunction(() => document.querySelectorAll("#alphabetGrid > *").length > 0, null, { timeout: 10000 });
        const r = await page.evaluate(() => {
            const ids = res => res.groups.flatMap(g => g.items.map(i => i.id || (i.doc && i.doc.id) || (i.lex && i.lex.id) || (i.node && i.node.id)));
            const lex = LEXEMES.find(l => l.id && /^[a-z ]+$/.test(l.en) && l.en.length > 4);
            searchIndex = null;
            const n0 = searchBuildIndex().byId.get(lex.id).fields.length;
            const english = lex.en;
            const enHit = ids(searchRun(english)).indexOf(lex.id) !== -1;
            // What a translation does (applyContentLanguage): keep the English, show another string.
            contentEnglishOf.set(lex, { en: english });
            lex.en = "zzmaisonqa";
            searchIndex = null;
            const shownHit = ids(searchRun("zzmaisonqa")).indexOf(lex.id) !== -1, stillEn = ids(searchRun(english)).indexOf(lex.id) !== -1;
            const n1 = searchIndex.byId.get(lex.id).fields.length;
            const term = SEARCH_TERMS.find(e => (e.targets || []).length);
            SEARCH_LANG.terms[term.id] = ["zzpassequa"];
            SEARCH_LANG.elisions.push("l");
            SEARCH_LANG.stopwords.push("zzle");
            searchApplyLang();
            searchIndex = searchBuildIndex();
            const xw = searchCrosswalk(searchPrepare("zzpassequa")).map(h => h.entry.id);
            return { n0, n1, enHit, shownHit, stillEn, xw, termId: term.id, toks: searchTokens("l’état").join(","), stop: SEARCH_STOPWORDS.has("zzle"), dont: searchTokens("don't").join(",") };
        });
        const fail = [];
        if (!r.enHit) fail.push("the English didn't find its word before anything changed");
        if (!r.shownHit || !r.stillEn) fail.push(`the shown text found it: ${r.shownHit}; the English still did: ${r.stillEn}`);
        if (r.n1 !== r.n0 + 1) fail.push(`the word's fields went from ${r.n0} to ${r.n1}: the shown text is one more field, and in English (shown = English) none`);
        if (r.xw.indexOf(r.termId) === -1) fail.push(`the language's own term didn't reach its crosswalk entry: ${r.xw.join(",")}`);
        if (r.toks !== "l,etat" || !r.stop) fail.push(`an elision splits "l’état" into ${r.toks}; the stopword is ${r.stop ? "" : "not "}added`);
        if (r.dont !== "don,t" && r.dont !== "dont") fail.push(`"don't" tokenised as ${r.dont}`);
        assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, "search in another language");
        await context.close();
        assert(fail.length === 0, fail.join("\n"));
    });

    await check("M14.3: a completed lesson, met words and a vocabulary placement grow the deck and its chips; a new card's 🔊 plays its own Arabic; “I know this” persists; counts follow the deck; quizBest and the lesson/Alphabet examples don't change", async () => {
        const { context, page, pageErrors, consoleErrors, failedRequestUrls, externalRequestUrls } = await freshPage(browser);
        await seedThenGoto(page, m143Profile({ quizBest: 9 }));
        await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
        const examples = () => page.evaluate(() => JSON.stringify({
            alphabet: arabicAlphabet.map(l => (findExampleWord(l) || {}).id || null),
            harakat: ["َ", "ِ", "ُ", "ْ"].map(m => findHarakaExamples(m, 5).map(w => w.id)),
        }));
        const examplesBefore = await examples();

        // 1. A curriculum lesson that teaches words: they join the deck when Vocabulary opens.
        const lesson = await page.evaluate(() => {
            const starters = new Set(STARTER_DECK.map(c => c.id));
            const l = CURRICULUM.lessons.find(x => x.status === "available" && x.source === "generate"
                && (x.objectives || []).some(o => LEXEME_BY_ID.has(o) && !starters.has(o)));
            return l && { id: l.id, words: l.objectives.filter(o => LEXEME_BY_ID.has(o) && !starters.has(o)) };
        });
        assert(lesson && lesson.words.length, "no generated lesson teaches a non-starter word");
        await page.evaluate(() => setView("vocabulary"));
        const before = await page.evaluate(() => flashcards.length);
        await page.evaluate((id) => startCurriculumLesson(id), lesson.id);
        await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
        await walkActiveLessonToCompletion(page, lesson.id);
        await page.click('.nav-btn[data-view="vocabulary"]');
        const grown = await page.evaluate((words) => ({
            n: flashcards.length, missing: words.filter(id => !flashcards.some(c => c.id === id)),
            inView: words.filter(id => cards.some(c => c.id === id)).length,
            topics: [...new Set(words.map(id => LEXEME_BY_ID.get(id).topic))].map(topicLabel),
        }), lesson.words);
        assert(before === 46 && grown.n === 46 + lesson.words.length, `deck went ${before} → ${grown.n} after ${lesson.id} (${lesson.words.length} new words)`);
        assert(grown.missing.length === 0 && grown.inView === lesson.words.length, `${lesson.id}'s words missing from the deck: ${grown.missing.join(", ")}; ${grown.inView} in the view`);
        const chips1 = await m143Chips(page);
        assert(grown.topics.every(t => chips1.includes(t)), `chips ${chips1.join(" | ")} lack ${grown.topics.join(", ")}`);

        // 2. The new card's 🔊 passes its own Arabic to playArabicAudio (stubbed here).
        const spoken = await page.evaluate((id) => {
            window.__m143Spoken = [];
            playArabicAudio = (text) => { window.__m143Spoken.push(text); };
            currentCard = cards.findIndex(c => c.id === id);
            updateCard();
            return { arabic: cards[currentCard].arabic, shown: document.getElementById("arabicWord").textContent };
        }, lesson.words[0]);
        await page.click("#speakBtn");
        const heard = await page.evaluate(() => window.__m143Spoken);
        assert(heard.length === 1 && heard[0] === spoken.arabic && spoken.shown === spoken.arabic, `🔊 on ${lesson.words[0]} played ${JSON.stringify(heard)}, want ${JSON.stringify(spoken.arabic)}`);

        // 3. "I know this" on that card persists; Home counts against the deck.
        await page.click("#showButton");
        await page.click("#reviewRow .know-btn");

        // 4. Met words from later levels (verbs included) and a vocabulary placement.
        const later = M143_LEXEMES.filter(l => ["A1", "A2", "B1", "B2"].includes(l.level) && !(l.tags || []).includes("legacy-flashcard") && (!l.emphasisTag || l.emphasisTag === "both"));
        const verb = later.filter(l => l.topic === "verbs").sort((a, b) => b.level.localeCompare(a.level))[0];
        const top = later.filter(l => l.level === later.map(x => x.level).sort().pop())[0];
        assert(verb && top, "no later-level verb or top-level word to seed");
        await page.evaluate((ids) => { ids.forEach(id => progress.objectsIntroduced.push(id)); saveProgress(); }, [verb.id, top.id]);
        await page.reload({ waitUntil: "load" });
        await page.waitForSelector("#view-vocabulary:not([hidden])", { timeout: 5000 });
        const after = await page.evaluate(({ known, ids }) => ({
            mastered: progress.mastered.includes(known), quizBest: progress.quizBest,
            has: ids.filter(id => flashcards.some(c => c.id === id)),
            counts: computeMasteryStats(), deck: flashcards.length,
        }), { known: lesson.words[0], ids: [verb.id, top.id] });
        assert(after.mastered, `"I know this" on ${lesson.words[0]} didn't survive a reload`);
        assert(after.has.length === 2, `met words ${verb.id} (${verb.level} verb) and ${top.id} (${top.level}) — only ${after.has.join(", ")} in the deck`);
        assert(after.counts.total === after.deck && after.counts.masteredCount === 1, `counts ${JSON.stringify(after.counts)} for a ${after.deck}-card deck`);
        const chips2 = await m143Chips(page);
        assert(chips2.includes("Common Verbs"), `no "Common Verbs" chip: ${chips2.join(" | ")}`);
        assert(after.quizBest === 9, `quizBest is ${after.quizBest}, want 9`);
        await page.evaluate(() => setView("home"));
        const home = await page.evaluate(() => [document.getElementById("homeMastered").textContent, document.getElementById("homeMasteredTotal").textContent]);
        assert(home[0] === "1" && home[1] === String(after.deck), `Home shows ${home.join("/")}, want 1/${after.deck}`);

        const placed = await page.evaluate(() => {
            const skipped = new Set();
            CURRICULUM.lessons.filter(l => l.status !== "planned" && ["A0", "A1"].includes(l.level))
                .forEach(l => (l.objectives || []).forEach(o => { const x = LEXEME_BY_ID.get(o); if (x && isVisibleUnderEmphasis(x.emphasisTag)) skipped.add(o); }));
            const a2 = new Set();
            CURRICULUM.lessons.filter(l => l.status !== "planned" && l.level === "A2")
                .forEach(l => (l.objectives || []).forEach(o => { if (LEXEME_BY_ID.has(o) && !progress.objectsIntroduced.includes(o) && !skipped.has(o) && !STARTER_DECK.some(c => c.id === o)) a2.add(o); }));
            const n0 = buildFlashcardDeck().length;
            recordPlacement("vocabulary", "A2", "provisional", "qa", false);
            const deck = new Set(buildFlashcardDeck().map(c => c.id));
            return { n0, n: deck.size, missing: [...skipped].filter(id => !deck.has(id)), a2In: [...a2].filter(id => deck.has(id)) };
        });
        assert(placed.missing.length === 0, `placed at A2, A0/A1 lesson words missing: ${placed.missing.slice(0, 8).join(", ")}`);
        assert(placed.a2In.length === 0, `placed at A2, unmet A2 lesson words came in: ${placed.a2In.slice(0, 8).join(", ")}`);
        assert(placed.n > placed.n0, `placement didn't grow the deck (${placed.n0} → ${placed.n})`);
        assert((await examples()) === examplesBefore, "the Alphabet / ḥarakāt example words changed with the deck");
        assert(externalRequestUrls.length === 0, `signed out, the grown deck made requests: ${externalRequestUrls.join(", ")}`);
        assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, "grown flashcards deck");
        await context.close();
    });

    await check("M14.3: the deck follows the emphasis — a met Quranic-only word hides on General, a General-only word on Quranic; chips follow, and an emptied active chip resets to All words", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        const quranic = M143_LEXEMES.find(l => l.emphasisTag === "quranic" && l.topic === "worship");
        const general = M143_LEXEMES.find(l => l.emphasisTag === "general");
        const both = M143_LEXEMES.find(l => l.emphasisTag === "both" && !(l.tags || []).includes("legacy-flashcard"));
        assert(quranic && general && both, "no Quranic worship / General / Both word to seed");
        await seedThenGoto(page, m143Profile({ objectsIntroduced: [quranic.id, general.id, both.id] }));
        await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
        await page.click('.nav-btn[data-view="vocabulary"]');
        await page.locator("#chipRow .chip", { hasText: "Worship & Faith" }).click();
        const state = async () => page.evaluate((ids) => ({
            has: ids.map(id => flashcards.some(c => c.id === id)),
            active: activeCategory,
            pressed: [...document.querySelectorAll("#chipRow .chip[aria-pressed=\"true\"]")].map(c => c.textContent),
            total: computeMasteryStats().total, n: flashcards.length,
        }), [quranic.id, general.id, both.id]);
        const s0 = await state();
        assert(canon(s0.has) === canon([true, true, true]) && s0.active === "worship", `both: ${canon(s0)}`);
        await page.evaluate(() => setEmphasis("general"));
        const s1 = await state();
        assert(canon(s1.has) === canon([false, true, true]), `general: Quranic/General/Both present = ${canon(s1.has)}`);
        assert(s1.active === "all" && canon(s1.pressed) === canon(["All words"]), `general: the emptied Worship chip didn't reset (${s1.active}, ${s1.pressed})`);
        assert(!(await m143Chips(page)).includes("Worship & Faith"), "general: the Worship & Faith chip still shows");
        await page.evaluate(() => setEmphasis("quranic"));
        const s2 = await state();
        assert(canon(s2.has) === canon([true, false, true]), `quranic: Quranic/General/Both present = ${canon(s2.has)}`);
        assert((await m143Chips(page)).includes("Worship & Faith"), "quranic: no Worship & Faith chip");
        await page.evaluate(() => setEmphasis("both"));
        const s3 = await state();
        assert(canon(s3.has) === canon([true, true, true]), `both again: ${canon(s3.has)}`);
        for (const s of [s0, s1, s2, s3]) assert(s.total === s.n, `the mastered total ${s.total} isn't the deck size ${s.n}`);
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });

    await check("M14.3: no quiz question offers two options with the same English, or a wrong option with the question's English or Arabic — across the whole grown deck, and in the real quiz", async () => {
        const { context, page, pageErrors, consoleErrors, failedRequestUrls } = await freshPage(browser);
        await seedThenGoto(page, m143Profile({ objectsIntroduced: M143_LEXEMES.map(l => l.id) }));
        await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
        const bad = await page.evaluate(() => {
            refreshFlashcardDeck();
            const key = s => String(s || "").trim().toLowerCase();
            const out = [];
            for (const q of flashcards) {
                for (let i = 0; i < 25 && out.length < 5; i++) {
                    const d = pickQuizDistractors(q, flashcards);
                    const glosses = [q, ...d].map(w => key(w.english));
                    if (d.length !== 3 || new Set(glosses).size !== 4 || d.some(w => w.arabic === q.arabic || w.id === q.id))
                        out.push(`${q.id} "${q.english}": ${d.map(w => w.id + " \"" + w.english + "\"").join(", ")}`);
                }
            }
            return { out, n: flashcards.length, all: LEXEMES.length };
        });
        assert(bad.n === bad.all, `the deck holds ${bad.n} of ${bad.all} met words`);
        assert(bad.out.length === 0, `colliding quiz options:\n${bad.out.join("\n")}`);

        // The real quiz, on the known collisions: one "mother" for أُمّ; no "hour" for سَاعَة (clock / watch).
        await openVocabQuiz(page);
        for (const [id, forbidden] of [["lex:peo-01", "mother"], ["lex:obj-03", "hour"]]) {
            const texts = await page.evaluate((id) => {
                const q = flashcards.find(c => c.id === id);
                quizPool = [q].concat(flashcards.filter(c => c.id !== id).slice(0, 3));
                quizIndex = 0;
                nextQuizQuestion();
                return [...document.querySelectorAll("#quizOptions .quiz-opt")].map(b => b.textContent);
            }, id);
            const n = texts.filter(t => t === forbidden).length;
            assert(texts.length === 4 && n === (id === "lex:peo-01" ? 1 : 0), `${id}: options ${JSON.stringify(texts)}`);
        }
        // A grown-deck answer is still a review answer (M18.1), keyed by its lexeme id.
        const word = await answerVocabQuiz(page, true);
        const last = await page.evaluate(() => progress.interactionLog[progress.interactionLog.length - 1]);
        assert(last.objectId === word.id && last.correct === true && last.itemType === "choice", `quiz answer event: ${canon(last)}`);
        assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, "grown-deck quiz");
        await context.close();
    });

    /* ======================================================================
       M24.1 — Search (English in, Arabic out). See m24.1_search_scope.md §6.
       ====================================================================== */
    // Opens the search view with `q` typed, waits past the 120ms debounce for
    // the status line to name the query, and returns the page.
    async function searchFor(page, q) {
        if (await page.$("#view-search[hidden]")) await page.click("#searchToggle");
        await page.waitForSelector("#view-search:not([hidden])", { timeout: 5000 });
        await page.fill("#searchInput", q);
        await page.waitForFunction((qq) => (document.getElementById("searchStatus").textContent || "").indexOf("“" + qq + "”") !== -1, q, { timeout: 5000 });
    }
    // The pure core, for table-driven checks: the first `n` items of a group,
    // as { id, title, planned }.
    async function searchTop(page, q, group, n) {
        return page.evaluate(({ q, group, n }) => {
            const res = searchRun(q);
            const g = res.groups.find(x => x.key === group);
            return (g ? g.items : []).slice(0, n || 1).map(r => {
                const d = r.doc;
                const title = d.type === "lesson" ? d.node.title : d.type === "unit" ? d.unit.title
                    : d.type === "word" ? d.lex.en : d.type === "grammar" ? d.g.name : d.s.name;
                return { id: d.id, title, planned: !!d.planned, ar: d.type === "word" ? d.lex.ar : d.type === "skill" ? d.s.ar : "" };
            });
        }, { q, group, n });
    }

    await check("M24.1: the 🔍 header button and “/” open Search (#search); the main nav stays at six tabs; the empty state offers four examples", async () => {
        const { context, page, pageErrors, consoleErrors, failedRequestUrls } = await freshPage(browser);
        await gotoApp(page);
        assert((await page.$$(".nav-btn")).length === 6, "main nav no longer has exactly six tabs");
        await page.click("#searchToggle");
        await page.waitForSelector("#view-search:not([hidden])", { timeout: 5000 });
        assert(await page.evaluate(() => location.hash === "#search"), "the search view isn't routed at #search");
        assert(await page.evaluate(() => document.activeElement && document.activeElement.id === "searchInput"), "opening search doesn't focus the input");
        assert(await page.evaluate(() => document.getElementById("searchToggle").getAttribute("aria-current") === "page"), "the 🔍 button doesn't mark search as current");
        const chips = await page.$$eval("[data-search-example]", els => els.map(e => e.textContent.trim()));
        assert(JSON.stringify(chips) === JSON.stringify(["past tense", "numbers", "house", "listening"]), `empty-state examples: ${chips.join(", ")}`);
        await page.click('[data-search-example="house"]');
        await page.waitForFunction(() => /“house”/.test(document.getElementById("searchStatus").textContent), null, { timeout: 5000 });
        // "/" from another view, not while typing
        await page.click('.nav-btn[data-view="learn"]');
        await page.waitForSelector("#view-learn:not([hidden])");
        await page.keyboard.press("/");
        await page.waitForSelector("#view-search:not([hidden])", { timeout: 5000 });
        assert(await page.evaluate(() => document.activeElement.id === "searchInput"), "“/” didn't focus the search input");
        await page.fill("#searchInput", "a/b");
        assert(await page.inputValue("#searchInput") === "a/b", "typing “/” in the input was swallowed");
        // Esc clears
        await page.press("#searchInput", "Escape");
        assert(await page.inputValue("#searchInput") === "", "Esc didn't clear the query");
        assert(!!(await page.$("[data-search-example]")), "clearing didn't bring back the empty state");
        // reload on #search lands on the view
        await page.reload({ waitUntil: "load" });
        await page.waitForSelector("#view-search:not([hidden])", { timeout: 5000 });
        // "/" is ignored mid-lesson (a stray key mustn't end the run)
        await page.evaluate(() => startCurriculumLesson("a2-verbal-sentence", "learn"));
        await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
        await page.locator("body").press("/");
        assert(await page.$("#view-search[hidden]"), "“/” left a lesson in progress");
        await page.evaluate(() => exitLesson());
        // "/" is ignored while Settings is open
        await page.click('.nav-btn[data-view="home"]');
        await page.click("#settingsToggle");
        await page.waitForSelector(".modal-overlay", { timeout: 5000 });
        await page.keyboard.press("/");
        assert(await page.$("#view-search[hidden]"), "“/” opened search behind the Settings dialog");
        assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, "search open");
        await context.close();
    });

    await check("M24.1 §6: fixed English queries put the expected result first, with its Arabic", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const table = [
            // [query, group, expected first title (exact) or RegExp, expected Arabic (words/skills)]
            ["house", "words", "house", "بَيْت"],
            ["past tense", "lessons", "The Verbal Sentence: Past Tense & كَانَ"],
            ["possession", "lessons", "Possession — “X of Y”"],
            ["relative clauses", "lessons", "Relative Clauses — الَّذِي / الَّتِي"],
            ["case endings", "lessons", /^The Case System — First Look/],
            ["listening", "skills", "Listening", "الِاسْتِمَاع"],
            ["numbers", "lessons", "Counting 1-10"],
            ["colors", "lessons", "Colours"],
            ["colours", "lessons", "Colours"],
            ["food", "words", "food", "طَعَام"],
            ["verb forms", "lessons", /^Derived Verb Forms — Form II/],
            ["telling time", "lessons", "Telling Time"],
            ["verbal noun", "lessons", "Verbal Nouns (Maṣdar)"],
            ["who", "lessons", "Relative Clauses — الَّذِي / الَّتِي"],
            ["idafa", "lessons", "The Genitive Construct (Iḍāfa)"],
            ["iḍāfa", "lessons", "The Genitive Construct (Iḍāfa)"],
            ["bayt", "words", "house", "بَيْت"],
            ["بيت", "words", "house", "بَيْت"],
            ["بَيْت", "words", "house", "بَيْت"],
            ["posession", "lessons", "Possession — “X of Y”"],          // one-letter typo
            ["radio", "lessons", "A News Bulletin"],                     // M28-B8.2: st:broadcast
            ["interview", "lessons", "A Long Interview"],
            ["discussion", "lessons", "A Discussion: Who Thinks What"],  // st:stance
            ["agree", "grammar", "What the speaker thinks (مَوْقِفُ الْمُتَكَلِّمِ)"],
            ["persuasive", "lessons", "The Whole Paragraph"],             // M28-B8.3: st:argument
            ["although", "grammar", "Granting a point, then answering it (الِاسْتِدْرَاكُ)"],  // st:concession
            ["formal letter", "grammar", "A formal message (الرِّسَالَةُ الرَّسْمِيَّةُ)"],    // st:formal-letter
            ["summary", "lessons", "A Summary, and Checking Your Own Writing"],               // st:summary
        ];
        const fail = [];
        for (const [q, group, want, ar] of table) {
            const [top] = await searchTop(page, q, group, 1);
            const ok = top && (want instanceof RegExp ? want.test(top.title) : top.title === want) && (!ar || top.ar === ar);
            if (!ok) fail.push(`“${q}” → ${group}[0] = ${top ? top.title + " " + top.ar : "(none)"}, expected ${want}${ar ? " " + ar : ""}`);
        }
        // "listening" leads with the Skills group; "house" with Words
        const firstGroup = (q) => page.evaluate((q) => (searchRun(q).groups[0] || {}).key, q);
        if (await firstGroup("listening") !== "skills") fail.push("“listening” doesn't lead with the Skills group");
        if (await firstGroup("house") !== "words") fail.push("“house” doesn't lead with the Words group");
        // the grammar point carries its Arabic term
        const gr = await searchTop(page, "possession", "grammar", 2);
        if (!gr.some(g => g.id === "gr:idafa" && /إِضَافَة/.test(g.title))) fail.push("“possession” doesn't list the iḍāfa grammar point with إِضَافَة");
        // the rendered list agrees with the core: house → بَيْت → Learn it in: First Arabic Words
        await searchFor(page, "house");
        const first = await page.$eval("#searchResults .search-item", el => ({
            ar: (el.querySelector(".search-word-ar") || {}).textContent, link: (el.querySelector(".search-link") || {}).textContent,
            audio: !!el.querySelector(".audio-control") }));
        if (first.ar !== "بَيْت" || !/Learn it in: First Arabic Words/.test(first.link || "") || !first.audio)
            fail.push(`rendered “house” result: ${JSON.stringify(first)}`);
        assert(fail.length === 0, fail.join("\n"));
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });

    await check("M24.1 §4.6: the crosswalk — present perfect's note and the past-tense lesson; adverbs lists all three roles; future tense leads to its lesson; comparatives say “Not in the course yet”", async () => {
        const { context, page, pageErrors, consoleErrors, failedRequestUrls } = await freshPage(browser);
        await gotoApp(page);
        await searchFor(page, "present perfect");
        const note = await page.$eval("#searchResults .search-note", el => el.textContent);
        assert(/Arabic has no separate present perfect/.test(note), `present perfect note: ${note}`);
        const [pp] = await searchTop(page, "present perfect", "lessons", 1);
        assert(pp && pp.title === "The Verbal Sentence: Past Tense & كَانَ", `present perfect → ${pp && pp.title}`);
        const firstGroup = await page.$eval("#searchResults .search-group", el => el.dataset.searchGroup);
        assert(firstGroup === "lessons", `present perfect: first group is ${firstGroup}`);

        const adv = await page.evaluate(() => {
            const res = searchRun("adverbs");
            const ids = (k) => ((res.groups.find(g => g.key === k) || { items: [] }).items).filter(r => r.xw).map(r => r.doc.id);
            return { notes: res.notes.map(n => n.note), grammar: ids("grammar"), lessons: ids("lessons") };
        });
        for (const g of ["gr:maful-fihi", "gr:hal", "gr:maful-mutlaq"]) assert(adv.grammar.includes(g), `adverbs: grammar ${g} missing`);
        const teach = await page.evaluate(() => ["gr:maful-fihi", "gr:hal", "gr:maful-mutlaq"].map(g =>
            CURRICULUM.lessons.filter(l => (l.objectives || []).includes(g)).map(l => l.id)));
        teach.forEach((ids, i) => assert(ids.some(id => adv.lessons.includes(id)), `adverbs: no lesson for role ${i + 1} (${ids.join(", ")})`));
        assert(/no single adverb class/.test(adv.notes.join(" ")), "adverbs: note missing");

        // M28-B14 teaches the future (gr:future, b1-u5 lesson 2), so "future
        // tense" now leads to its grammar point and, first, the lesson that
        // teaches it; the known-gap behaviour is checked on comparatives.
        await searchFor(page, "future tense");
        const fut = await page.evaluate(() => {
            const res = searchRun("future tense");
            const ids = (k) => ((res.groups.find(g => g.key === k) || { items: [] }).items).filter(r => r.xw).map(r => r.doc.id);
            return { grammar: ids("grammar"), lessons: ids("lessons"), text: document.getElementById("searchResults").textContent };
        });
        assert(fut.grammar.includes("gr:future"), `future tense: grammar ${fut.grammar.join(", ")}`);
        assert(fut.lessons[0] === "b1-listening-future", `future tense: lessons ${fut.lessons.join(", ")}, expected b1-listening-future first`);
        assert(!/Not in the course yet/.test(fut.text), "future tense still says “Not in the course yet”");
        await searchFor(page, "comparative");
        const gap = await page.$eval("#searchResults", el => ({ text: el.textContent, buttons: el.querySelectorAll("button").length }));
        assert(/Not in the course yet/.test(gap.text), "comparative: no “Not in the course yet”");
        assert(gap.buttons === 0, `comparative: ${gap.buttons} button(s) on a known gap`);
        assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, "crosswalk");
        await context.close();
    });

    // M28-B8.1 — b2-u4 (Reading the News) is taught now; a C1 unit stands in.
    await check("M24.1: planned content shows “In development” with no Start button (Editorials & Essays, a planned fixture lesson)", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        await searchFor(page, "essays");
        const unit = await page.$eval('#searchResults [data-search-id="c1-u2"]', el => ({
            text: el.textContent, buttons: el.querySelectorAll("button").length, dashed: el.classList.contains("is-planned") }));
        assert(/Editorials, Essays/.test(unit.text) && /In development/.test(unit.text), `essays: ${unit.text}`);
        assert(unit.buttons === 0 && unit.dashed, "a planned unit has a button or isn't marked planned");
        // M28-B18 built the last planned A0–B2 lessons, so the lesson half uses a
        // planned fixture lesson, added to this page's curriculum only; the
        // search index is cleared so it is rebuilt with the fixture in it.
        await page.evaluate(() => {
            CURRICULUM.lessons.push({ id: "qa-planned-lesson", unitId: "a1-u3", order: 99, title: "Zebra Fixture Lesson",
                blurb: "A planned lesson that exists only in this check.", level: "A1", skills: ["vocabulary"],
                objectives: ["lex:pro-01"], status: "planned", source: "generate" });
            searchIndex = null;
        });
        await searchFor(page, "zebra fixture");
        const pl = await page.$eval('#searchResults [data-search-id="qa-planned-lesson"]', el => ({
            text: el.textContent, buttons: el.querySelectorAll("button").length, dashed: el.classList.contains("is-planned") }));
        assert(/In development/.test(pl.text) && pl.buttons === 0 && pl.dashed, `planned lesson: ${pl.text}`);
        // a word the fixture shares with real lessons: the openable ones rank first
        const huwa = await page.evaluate(() => {
            const g = searchRun("huwa").groups.find(x => x.key === "lessons");
            return g ? g.items.map(r => ({ id: r.doc.id, planned: !!r.doc.planned })) : [];
        });
        assert(huwa.some(r => r.id === "a1-pronouns" && !r.planned) && huwa.some(r => r.id === "qa-planned-lesson" && r.planned),
            `"huwa": ${JSON.stringify(huwa)}`);
        assert(huwa.findIndex(r => r.planned) > huwa.map(r => r.planned).lastIndexOf(false), `"huwa": a planned result ranked above an openable one`);
        // openable results rank above planned ones when neither is a crosswalk target
        const order = await page.evaluate(() => {
            const g = searchRun("essays").groups.find(x => x.key === "lessons");
            return g.items.map(r => !!r.doc.planned);
        });
        assert(order.indexOf(false) === -1 || order.indexOf(true) > order.lastIndexOf(false), "a planned result ranked above an openable one");
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });

    // M28-B18 — a1-u3's last two lessons are built as generated lessons
    // (m28b18 scope §5–§6). "Describing Things" has four words, a 4-question
    // quiz and a spelling step; "He, She, They" has a 3-question quiz; each of
    // the five new example sentences carries its own transliteration onto its
    // word card, not the word's.
    await check("M28-B18: “He, She, They” and “Describing Things” are built — their quizzes, the spelling step, each new example's own transliteration on its card, and generated quiz options at or below the lesson's level", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const info = await page.evaluate(() => {
            const out = {};
            for (const id of ["a1-pronouns", "a1-describing"]) {
                const node = CURRICULUM.lessons.find(l => l.id === id);
                const steps = generateLessonSteps(node);
                const quiz = steps.find(s => s.type === "quiz");
                out[id] = {
                    status: node.status, objectives: node.objectives.slice(), blurb: node.blurb,
                    quiz: quiz ? quiz.questions.length : 0,
                    oneRight: !!quiz && quiz.questions.every(q => q.options.filter(o => o.correct).length === 1 && q.options.length >= 3),
                    spell: steps.some(s => s.type === "exercise" && s.title === "Spell it out"),
                    match: steps.some(s => s.type === "exercise" && s.title === "Match the pairs"),
                    cards: steps.filter(s => s.type === "example-set").flatMap(s => s.items)
                        .map(c => ({ word: c.symbolWord, ex: c.examples[0] || null })),
                };
            }
            out.examples = Object.fromEntries(["lex:pro-01", "lex:pro-02", "lex:pro-03", "lex:adj-10", "lex:adj-11"]
                .map(id => [id, LEXEME_BY_ID.get(id).example || null]));
            return out;
        });
        const P = info["a1-pronouns"], D = info["a1-describing"];
        assert(P.status === "available" && D.status === "available", `statuses: ${P.status}, ${D.status}`);
        assert(JSON.stringify(D.objectives) === JSON.stringify(["lex:adj-10", "lex:adj-11", "lex:adj-16", "lex:adj-17"]), `a1-describing objectives: ${D.objectives.join(", ")}`);
        assert(!/In development/.test(D.blurb), `a1-describing blurb: ${D.blurb}`);
        assert(P.quiz === 3 && D.quiz === 4 && P.oneRight && D.oneRight, `quizzes: pronouns ${P.quiz}, describing ${D.quiz}`);
        assert(P.match && D.match, "a lesson lost its match-the-pairs step");
        assert(D.spell && !P.spell, `spelling: describing ${D.spell}, pronouns ${P.spell} (the pronouns are two letters each)`);
        for (const [id, ex] of Object.entries(info.examples)) {
            assert(ex && ex.ar && ex.en && ex.translit, `${id} has no full example: ${JSON.stringify(ex)}`);
            const card = P.cards.concat(D.cards).find(c => c.ex && c.ex.arabic === ex.ar);
            assert(card && card.ex.translit === ex.translit && card.ex.english === ex.en, `${id}: card shows ${JSON.stringify(card && card.ex)}`);
        }
        // the quiz's wrong options come from the lesson's level or below: صَحِيح
        // (B2, "true, correct") never sits next to صَادِق ("truthful"), and every
        // generated lesson still gets three wrong options per question
        const levels = await page.evaluate(() => {
            const bad = [], short = [];
            let truthfulRuns = 0, trueCorrect = 0;
            for (const node of CURRICULUM.lessons.filter(l => l.source === "generate" && l.status === "available")) {
                const lex = node.objectives.map(id => LEXEME_BY_ID.get(id)).filter(Boolean);
                for (let run = 0; run < 4; run++) {
                    const quiz = generateLessonSteps(node).find(s => s.type === "quiz");
                    if (!quiz) continue;
                    for (const q of quiz.questions) {
                        const target = LEXEME_BY_ID.get(q._objectId);
                        if (q.options.length !== 4) short.push(`${node.id}/${target.ar}: ${q.options.length} options`);
                        for (const o of q.options.filter(o => !o.correct)) {
                            const fits = lex.concat(LEXEMES.filter(x => x.topic === target.topic))
                                .some(x => x.en === o.label && levelIndex(x.level) <= levelIndex(node.level));
                            if (!fits) bad.push(`${node.id}/${target.ar}: "${o.label}"`);
                        }
                    }
                }
            }
            const describing = CURRICULUM.lessons.find(l => l.id === "a1-describing");
            for (let run = 0; run < 40; run++) {
                const q = generateLessonSteps(describing).find(s => s.type === "quiz").questions.find(q => q._objectId === "lex:adj-17");
                truthfulRuns++;
                if (q.options.some(o => o.label === "true, correct")) trueCorrect++;
            }
            return { bad, short, truthfulRuns, trueCorrect };
        });
        assert(levels.bad.length === 0, `wrong options above the lesson's level: ${levels.bad.slice(0, 6).join(" | ")}`);
        assert(levels.short.length === 0, `questions short of options: ${levels.short.slice(0, 6).join(" | ")}`);
        assert(levels.truthfulRuns === 40 && levels.trueCorrect === 0, `"true, correct" was offered for صَادِق in ${levels.trueCorrect} of ${levels.truthfulRuns} quizzes`);
        // on screen: the word cards of "He, She, They" show each sentence's own transliteration
        await page.evaluate(() => startCurriculumLesson("a1-pronouns"));
        await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
        await page.locator("#lessonNextBtn").click();
        const shown = await page.locator("#view-lesson").innerText();
        for (const id of ["lex:pro-01", "lex:pro-02", "lex:pro-03"])
            assert(shown.includes(info.examples[id].translit) && shown.includes(info.examples[id].en), `${id}'s example isn't shown with its own transliteration`);
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });

    await check("Word cards: an example sentence shows its own transliteration or none, never the word's, and every sentence on a generated card has one (every generated lesson; on screen in “Colours”)", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const r = await page.evaluate(() => {
            const out = { cards: 0, withOwn: 0, without: 0, wrong: [] };
            for (const node of CURRICULUM.lessons) {
                if (node.status !== "available" || node.source !== "generate") continue;
                const lex = node.objectives.filter(o => o.startsWith("lex:")).map(o => LEXEME_BY_ID.get(o)).filter(Boolean);
                for (const c of generateLessonSteps(node).filter(s => s.type === "example-set").flatMap(s => s.items)) {
                    const l = lex.find(x => x.ar === c.symbolWord);
                    if (!l || !c.examples.length) continue;
                    out.cards++;
                    const own = (l.example && l.example.translit) || "";
                    if (own) out.withOwn++; else out.without++;
                    if (c.examples[0].translit !== own) out.wrong.push(`${node.id} ${l.id}: "${c.examples[0].translit}"`);
                }
            }
            return out;
        });
        assert(r.wrong.length === 0, `sentences showing a transliteration that isn't their own: ${r.wrong.slice(0, 6).join(" | ")}`);
        assert(r.cards >= 144 && r.without === 0, `generated-card sentences without a transliteration of their own: ${r.without} of ${r.cards}`);
        // a sentence without one shows none: take أَحْمَر's away for a moment
        const bare = await page.evaluate(() => {
            const ex = OBJECT_BY_ID.get("lex:col-01").example, keep = ex.translit;
            delete ex.translit;
            try {
                const node = CURRICULUM.lessons.find(l => l.id === "a1-colours");
                const card = generateLessonSteps(node).filter(s => s.type === "example-set").flatMap(s => s.items).find(c => c.symbolWord === "أَحْمَر");
                return card.examples[0].translit;
            } finally { ex.translit = keep; }
        });
        assert(bare === "", `a sentence with no transliteration of its own shows "${bare}"`);
        // on screen: أَحْمَر keeps its own transliteration on the card, and its sentence shows its own
        await page.evaluate(() => startCurriculumLesson("a1-colours"));
        await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
        await page.locator("#lessonNextBtn").click();
        const red = await page.evaluate(() => {
            const card = [...document.querySelectorAll("#view-lesson .harakah-card")]
                .find(el => el.textContent.includes("أَحْمَر") && el.querySelector(".harakah-example"));
            return card ? { name: card.querySelector(".harakah-name").textContent, example: card.querySelector(".harakah-example").textContent } : null;
        });
        assert(red, "no card for أَحْمَر with an example in “Colours”");
        assert(red.name.includes("(aḥmar)"), `the word lost its transliteration: ${red.name}`);
        assert(red.example.includes("(as-sayyāratu ḥamrāʾ)") && !red.example.includes("(aḥmar)"), `the sentence shows: ${red.example}`);
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });

    await check("M24.1: results follow the M28 emphasis (a Quranic-track word hides on the General track, and the reverse)", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const has = (q, id) => page.evaluate(({ q, id }) => searchRun(q).groups.some(g => g.items.some(r => r.doc.id === id)), { q, id });
        assert(await has("prayer niche", "lex:pla-22"), "both: the Quranic-track word is missing");
        assert(await has("letter message", "lex:obj-10"), "both: the General-track word is missing");
        await page.evaluate(() => setEmphasis("general", { silent: true }));
        assert(!(await has("prayer niche", "lex:pla-22")), "general: a Quranic-track word still shows");
        assert(await has("letter message", "lex:obj-10"), "general: the General-track word is missing");
        await page.evaluate(() => setEmphasis("quranic", { silent: true }));
        assert(await has("prayer niche", "lex:pla-22"), "quranic: the Quranic-track word is missing");
        assert(!(await has("letter message", "lex:obj-10")), "quranic: a General-track word still shows");
        // the lesson list filter matches Learn's: every lesson search can return is one Learn shows
        const mismatch = await page.evaluate(() => {
            const res = searchRun("a");   // falls back to every token "a" — and the crosswalk; use a broad word instead
            const broad = searchRun("reading");
            return (broad.groups.find(g => g.key === "lessons") || { items: [] }).items
                .filter(r => r.doc.type === "lesson" && !isVisibleUnderEmphasis(emphasisOfLesson(r.doc.id))).map(r => r.doc.id);
        });
        assert(mismatch.length === 0, `lessons Learn hides came back in search: ${mismatch.join(", ")}`);
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });

    await check("M24.1: open a lesson from search, exit, and land back on search with the query and results intact", async () => {
        const { context, page, pageErrors, consoleErrors, failedRequestUrls } = await freshPage(browser);
        await gotoApp(page);
        await searchFor(page, "past tense");
        await page.click('#searchResults [data-search-lesson="a2-verbal-sentence"].pill');
        await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
        await page.evaluate(() => exitLesson());
        await page.waitForSelector("#view-search:not([hidden])", { timeout: 5000 });
        assert(await page.inputValue("#searchInput") === "past tense", "the query was lost");
        assert(!!(await page.$('#searchResults [data-search-lesson="a2-verbal-sentence"]')), "the results were lost");
        // a word with no lesson opens Vocabulary → Word Bank on that word.
        // M28-B8.2: مِحْرَاب (lex:pla-22) is taught in b2-u5 now; فَجْر is not.
        await searchFor(page, "dawn");
        await page.click('#searchResults [data-search-vocab="lex:tim-64"]');
        await page.waitForSelector("#view-vocabulary:not([hidden])", { timeout: 5000 });
        const sel = await page.evaluate(() => ({ mode, id: selectedVocabId, detail: document.getElementById("wordBankDetail").textContent }));
        assert(sel.mode === "wordbank" && sel.id === "tim-64" && /فَجْر/.test(sel.detail), `Find it in Vocabulary: ${JSON.stringify(sel).slice(0, 200)}`);
        // no result: the message, and Browse Learn works
        await searchFor(page, "zzqxv");
        const none = await page.$eval("#searchResults", el => el.textContent);
        assert(/Nothing matches “zzqxv”\. Try one simpler word/.test(none), `no-result message: ${none}`);
        await page.click("[data-search-learn]");
        await page.waitForSelector("#view-learn:not([hidden])", { timeout: 5000 });
        assertNoErrors(pageErrors, consoleErrors, failedRequestUrls, "search round trip");
        await context.close();
    });

    await check("M24.1: search is read-only — no progress write, no interaction, no daily-goal count, no request leaves the app", async () => {
        const { context, page, pageErrors, externalRequestUrls } = await freshPage(browser);
        await gotoApp(page);
        const snap = () => page.evaluate(() => {
            const o = {};
            for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); }
            return JSON.stringify(o) + "|" + todaysGoalCount();
        });
        await page.click("#searchToggle");
        await page.waitForSelector("#view-search:not([hidden])");
        const before = await snap();
        for (const q of ["house", "adverbs", "present perfect", "listening", "news", "بيت", "posession", "zzqxv"]) {
            await searchFor(page, q);
            const more = await page.$("[data-search-more]");
            if (more) await more.click();
        }
        assert(await snap() === before, "searching changed localStorage or the daily goal");
        assert(externalRequestUrls.length === 0, `search made requests: ${externalRequestUrls.join(", ")}`);
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });

    await check("M24.1 §4.7: everything in the course is findable by its own name — every lesson and unit by title, every word by its English, every grammar point and skill by name", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        const misses = await page.evaluate(() => {
            const out = [];
            const found = (q, id) => searchRun(q).groups.some(g => g.items.some(r => r.doc.id === id));
            CURRICULUM.lessons.forEach(l => { if (!found(l.title, l.id)) out.push(`lesson ${l.id} “${l.title}”`); });
            CURRICULUM.units.filter(u => !CURRICULUM.lessons.some(l => l.unitId === u.id))
                .forEach(u => { if (!found(u.title, u.id)) out.push(`unit ${u.id} “${u.title}”`); });
            LEXEMES.forEach(l => { if (!found(l.en, l.id)) out.push(`word ${l.id} “${l.en}”`); });
            GRAMMAR_POINTS.forEach(g => { if (!found(g.name, g.id)) out.push(`grammar ${g.id}`); });
            SKILLS.forEach(s => { if (!found(s.name, s.id) || !found(s.ar, s.id)) out.push(`skill ${s.id}`); });
            // every crosswalk target resolves to something search can show
            (CONTENT.searchTerms || []).forEach(e => e.targets.forEach(t => {
                if (!searchIndex.byId.has(t) && !CURRICULUM.units.some(u => u.id === t)) out.push(`crosswalk ${e.id} → ${t}`);
            }));
            return out;
        });
        assert(misses.length === 0, `${misses.length} not findable:\n${misses.slice(0, 20).join("\n")}`);
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });

    await check("M24.1: “Show all” reveals the rest of a group and moves focus to the first new result", async () => {
        const { context, page, pageErrors } = await freshPage(browser);
        await gotoApp(page);
        await searchFor(page, "numbers");
        const before = await page.$$eval('[data-search-group="words"] .search-item', els => els.length);
        await page.click('[data-search-more="words"]');
        const after = await page.$$eval('[data-search-group="words"] .search-item', els => els.length);
        const total = await page.evaluate(() => searchRun("numbers").groups.find(g => g.key === "words").items.length);
        assert(before === 4 && after === total && after > before, `words: ${before} → ${after} of ${total}`);
        const focusIn = await page.evaluate((i) => {
            const item = document.querySelectorAll('[data-search-group="words"] .search-item')[i];
            return !!item && item.contains(document.activeElement);
        }, before);
        assert(focusIn, "focus didn't move to the first newly shown result");
        assert(!(await page.$('[data-search-more="words"]')), "the Show all button stayed");
        assert(pageErrors.length === 0, pageErrors.join(" | "));
        await context.close();
    });

    for (const width of BREAKPOINTS) {
        await check(`M24.1: no horizontal overflow on Search at ${width}px (empty, results, crosswalk note, no results)`, async () => {
            const { context, page } = await freshPage(browser);
            await page.setViewportSize({ width, height: 900 });
            await gotoApp(page);
            await page.click("#searchToggle");
            await page.waitForSelector("#view-search:not([hidden])");
            for (const q of ["", "adverbs", "house", "listening", "future tense", "zzqxv"]) {
                if (q) await searchFor(page, q);
                const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
                assert(overflow <= 1, `“${q}” @ ${width}px: horizontal overflow of ${overflow}px`);
            }
            await context.close();
        });
    }

    await check("M24.1: Arabic in search results is tagged (lang=\"ar\" dir=\"rtl\", or isolated inside English)", async () => {
        const { context, page } = await freshPage(browser);
        await gotoApp(page);
        const offenders = [];
        for (const q of ["adverbs", "house", "listening", "possession", "case endings"]) {
            await searchFor(page, q);
            offenders.push(...await page.evaluate(() => {
                const found = [];
                const walker = document.createTreeWalker(document.getElementById("searchResults"), NodeFilter.SHOW_TEXT);
                let node;
                while ((node = walker.nextNode())) {
                    if (!/[؀-ۿ]/.test(node.textContent)) continue;
                    const host = node.parentElement.closest('[lang|="ar"]');
                    if (!host) found.push(node.textContent.trim().slice(0, 40));
                }
                return found;
            }));
        }
        assert(offenders.length === 0, `untagged Arabic: ${offenders.slice(0, 10).join(" | ")}`);
        await context.close();
    });

    await browser.close();

    const failed = results.filter(r => !r.ok);
    console.log("");
    console.log(`${results.length} check(s), ${results.length - failed.length} passed, ${failed.length} failed.`);
    process.exit(failed.length ? 1 : 0);
}

// Run the battery when invoked directly; tools/signed-out-diff.js reuses the
// lesson walker without running it.
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });

module.exports = { walkActiveLessonToCompletion, NAV_VIEWS, pinFlashcard };
