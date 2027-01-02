#!/usr/bin/env node
/* =============================================================================
   a11y-audit.js  —  M14.1 UI baseline: touch-target + contrast audit
   =============================================================================

   DEVELOPMENT / QA-TIME TOOL. Not required by the browser at runtime and
   never fetched or shipped by the app. Audits the *existing* UI against two
   WCAG success criteria across every nav view, both themes, and the six
   breakpoints this project already tests at (320/375/390/768/1024/1280):

     - WCAG 2.5.5 (Target Size, AAA — used here as a baseline floor): every
       interactive control's rendered box is >= 44x44 CSS px.
     - WCAG 1.4.3 (Contrast, AA): text is >= 4.5:1 against its true rendered
       background (large text/UI components >= 3:1).

   Contrast is measured by alpha-compositing each element's own background
   down through its ancestors to the real page backdrop — a raw computed
   rgba() read is not the true rendered color when any layer has alpha < 1,
   which produced a false low-contrast reading earlier in this project's own
   QA history. This audit also waits past this app's 0.3s theme-transition
   CSS before measuring, for the same reason.

   Since M22.3 it also audits the account UI (behind the preview flag until
   M22.6) as dialog surfaces after the views: the Settings Account group
   signed out and signed in (M22.4: with the sync status, "Sync now" and
   "Delete my account"), the sign-in dialog in each mode, one with an error
   showing, and M22.4's sign-out warning and account deletion dialog. Its
   browser context fails the run on any request to *.supabase.co (D6:
   signed out, the app never reaches Supabase; the signed-in surfaces are
   opened without a sync).

   The Vocabulary view is measured on a fixed flashcard, the first in deck
   order with a note, rather than on whichever card the shuffle shows. That
   keeps runs repeatable and the optional note always measured.

   This is advisory QA, not a linter over content or a code path the shipped
   app depends on — see tools/qa-harness.js for the regression battery this
   audit's checks feed into (M14.5).

   Usage
   -----
     node tools/a11y-audit.js
         Runs the full audit and exits 1 if any check fails, 0 otherwise.
         Prints a summary; full detail is written to
         content/m14.1-a11y-review.md by the caller (see that file's header).
     node tools/a11y-audit.js --lang xx-rtl
         M29.1e: the same audit in another language, today the QA
         pseudo-languages xx (longer text) and xx-rtl (longer, right to
         left), which localStorage["learnArabic_langQA"] turns on. Their
         files are written first (build-content.js --pseudo).
     node tools/a11y-audit.js --lang fr
         M29.2a: a draft or live language from content/i18n/languages.json;
         a draft's file is written by --pseudo too, and the QA flag loads it.
   ============================================================================= */

"use strict";

const path = require("path");
const { chromium } = require("playwright");
// Pins the Vocabulary view to one flashcard with a note, so runs are repeatable.
const { pinFlashcard } = require("./qa-harness.js");

const ROOT = path.resolve(__dirname, "..");
// M29.1e — --lang <code>: the language the app is audited in (English by default).
const LANG = (() => { const i = process.argv.indexOf("--lang"); return i !== -1 ? process.argv[i + 1] : "en"; })();
const LANGS = ["xx", "xx-rtl"].concat(require(path.join(ROOT, "content", "i18n", "languages.json")).filter(l => l.status === "draft" || l.status === "live").map(l => l.code));
if (LANG !== "en" && !LANGS.includes(LANG)) { console.error(`a11y-audit: --lang takes ${LANGS.join(", ")} (the QA pseudo-languages, and the draft and live languages), not "${LANG}"`); process.exit(2); }
const APP_URL = "file://" + path.join(ROOT, "index.html");
// The page the seed is written from: every file:// page shares the app's
// storage origin, and manifest.json loads with no scripts.
const SEED_URL = "file://" + path.join(ROOT, "manifest.json");

const BREAKPOINTS = [320, 375, 390, 768, 1024, 1280];
const THEMES = ["light", "dark"];
const NAV_VIEWS = ["home", "learn", "alphabet", "vocabulary", "practice", "progress"];
// M22.3 — the account UI (behind the preview flag until M22.6), audited as
// dialog surfaces after the views. Each opens itself from a fresh state.
const DIALOG_SURFACES = [
    { name: "settings: account (signed out)", root: "#emphasisModal .account-group", open: async (page) => {
        await page.evaluate(() => { openSettings(); });
    } },
    { name: "account dialog (sign in, with an error)", root: "#emphasisModal", open: async (page) => {
        await page.evaluate(() => { openAccountDialog("signin"); document.getElementById("accountError").textContent = "Wrong email or password."; });
    } },
    { name: "account dialog (create account)", root: "#emphasisModal", open: async (page) => {
        await page.evaluate(() => { openAccountDialog("signup"); });
    } },
    { name: "settings: account (signed in)", root: "#emphasisModal .account-group", open: async (page) => {
        await page.evaluate(() => {
            localStorage.setItem("learnArabic_session_v1", JSON.stringify({ access_token: "a11y", refresh_token: "a11y", expires_at: 4102444800, user: { id: "00000000-0000-4000-8000-000000000000", email: "a.learner.with.a.long.address@example.invalid" } }));
            openSettings();
        });
    } },
    // M22.4 — sign-out's warning when the last sync failed (D9), and the
    // account deletion dialog with the box ticked and an error showing (D10).
    { name: "sign-out warning (last sync failed)", root: "#emphasisModal", open: async (page) => {
        await page.evaluate(() => { window.syncPendingSummary = () => ["1 lesson", "12 mastered words", "3 settings and stats"]; openSignOutWarning(); });
    } },
    { name: "delete account dialog (confirmed, with an error)", root: "#emphasisModal", open: async (page) => {
        await page.evaluate(() => {
            openDeleteAccountDialog();
            document.getElementById("deleteConfirm").checked = true;
            document.getElementById("deleteConfirm").dispatchEvent(new Event("change"));
            document.getElementById("deleteError").textContent = "Couldn’t delete your account. Nothing was deleted. Try again in a moment.";
        });
    } },
];
// M24.1 — the Search view (reached from the header 🔍, not the main nav) in
// each of its states, plus the header controls that now carry the 🔍 button.
const searchState = (q, expand) => async (page) => {
    await page.evaluate(({ q, expand }) => {
        setView("search");
        document.getElementById("searchInput").value = q;
        searchExpanded = {};
        renderSearchResults();
        if (expand) { searchExpanded[expand] = true; renderSearchResults({ keepExpanded: true }); }
    }, { q, expand });
};
const SEARCH_SURFACES = [
    { name: "header controls (🔍 ⚙️ 🌙)", root: "header .header-controls", open: async () => {} },
    { name: "search: empty state", root: "#view-search", open: searchState("") },
    { name: "search: adverbs (note, lessons, grammar, words)", root: "#view-search", open: searchState("adverbs") },
    { name: "search: house (words with audio, Learn it in / Find it in Vocabulary)", root: "#view-search", open: searchState("house") },
    { name: "search: listening (skill with Arabic name, every lesson shown)", root: "#view-search", open: searchState("listening", "lessons") },
    { name: "search: editorials (In development)", root: "#view-search", open: searchState("editorials") },   // M28-B8.1: the news unit is taught now
    { name: "search: comparative (Not in the course yet)", root: "#view-search", open: searchState("comparative") },   // M28-B14: the future is taught now
    { name: "search: no results", root: "#view-search", open: searchState("zzqxv") },
];
// M28-B8.2 — a bulletin heard whole (`audioParts`, m28b8 §6.2): the sequence
// control while a part is playing (■ Stop shown, the part's button lit), then
// the same question answered, with every part in its transcript. The audio is
// stubbed to hold each part, so nothing is spoken and the control stays mid-play.
const openBulletin = async (page) => {
    await page.evaluate(() => {
        window.playArabicAudio = () => true;   // holds the part: no onend, so the sequence stays on part 1
        startCurriculumLesson("b2-broadcast-bulletin");
    });
    await page.waitForSelector("#view-lesson:not([hidden])", { timeout: 5000 });
    for (let i = 0; i < 4 && !(await page.locator("#lessonStepBody .audio-sequence").count()); i++) await page.locator("#lessonNextBtn").click();
    await page.locator("#lessonStepBody .audio-sequence > .audio-btn").first().click();
};
const LESSON_SURFACES = [
    { name: "lesson: a bulletin playing part by part", root: "#view-lesson", open: openBulletin },
    { name: "lesson: a bulletin answered (every part in the transcript)", root: "#view-lesson", open: async (page) => {
        await openBulletin(page);
        await page.locator("#lessonStepBody .quiz-opt").first().click();
        await page.waitForSelector("#lessonStepBody .mcq-transcript-part", { timeout: 5000 });
    } },
];
const SUPABASE_RE = /^https:\/\/[^/]*\.supabase\.co\//;
const MIN_TARGET_PX = 44;
const MIN_CONTRAST_NORMAL = 4.5;
const MIN_CONTRAST_LARGE = 3.0;
// WCAG's "large text" cutoff: >=24px, or >=18.66px (14pt) if bold.
const LARGE_TEXT_PX = 24;
const LARGE_TEXT_BOLD_PX = 18.66;

/* Runs in the page: audits every interactive control and text node under
   `rootSelector` (a nav view, or since M22.3 a dialog surface). */
function auditInPage({ MIN_TARGET_PX, MIN_CONTRAST_NORMAL, MIN_CONTRAST_LARGE, LARGE_TEXT_PX, LARGE_TEXT_BOLD_PX, rootSelector }) {
    function parseColor(str) {
        const m = str.match(/rgba?\(([^)]+)\)/);
        if (!m) return null;
        const parts = m[1].split(",").map(s => parseFloat(s.trim()));
        return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
    }
    // Composite `fg` (with alpha) over `bg` (opaque) -> opaque color.
    function composite(fg, bg) {
        const a = fg.a;
        return {
            r: fg.r * a + bg.r * (1 - a),
            g: fg.g * a + bg.g * (1 - a),
            b: fg.b * a + bg.b * (1 - a),
            a: 1,
        };
    }
    // Walk from `el` up through ancestors, compositing every
    // partially/fully-opaque background down onto a base
    // white canvas, so the result is what a viewer actually sees.
    function effectiveBackground(el) {
        const chain = [];
        let node = el;
        while (node) {
            const bg = parseColor(getComputedStyle(node).backgroundColor);
            if (bg && bg.a > 0) chain.push(bg);
            node = node.parentElement;
        }
        chain.reverse(); // outermost first
        let acc = { r: 255, g: 255, b: 255, a: 1 }; // page canvas default
        for (const layer of chain) acc = composite(layer, acc);
        return acc;
    }
    function relLuminance(c) {
        const chan = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
        return 0.2126 * chan(c.r) + 0.7152 * chan(c.g) + 0.0722 * chan(c.b);
    }
    function contrastRatio(c1, c2) {
        const l1 = relLuminance(c1), l2 = relLuminance(c2);
        const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
        return (hi + 0.05) / (lo + 0.05);
    }
    function isVisible(el) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return false;
        const cs = getComputedStyle(el);
        return cs.visibility !== "hidden" && cs.display !== "none";
    }

    const targetFindings = [];
    const activeView = document.querySelector(rootSelector);
    if (activeView) {
        const interactive = activeView.querySelectorAll("button, a[href], [role='button'], input, select");
        for (const el of interactive) {
            if (!isVisible(el)) continue;
            // offsetWidth/offsetHeight (the rounded border-box
            // layout size — what min-width/min-height actually
            // guarantee) rather than getBoundingClientRect,
            // which can read ~1px under a flex item's true
            // layout size inside a scrollable (overflow-x:auto)
            // flex row due to Chromium sub-pixel positioning —
            // a measurement artifact, not a real target-size
            // defect (see UI_BASELINE.md).
            const w = el.offsetWidth, h = el.offsetHeight;
            if (w < MIN_TARGET_PX || h < MIN_TARGET_PX) {
                targetFindings.push({
                    selector: el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.className ? "." + String(el.className).trim().split(/\s+/).join(".") : ""),
                    width: w,
                    height: h,
                    text: (el.textContent || "").trim().slice(0, 30),
                });
            }
        }
    }

    const contrastFindings = [];
    let textNodeCount = 0;
    if (activeView) {
        const walker = document.createTreeWalker(activeView, NodeFilter.SHOW_TEXT, {
            acceptNode: (n) => (n.textContent && n.textContent.trim()) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
        });
        let node;
        // Color emoji render from the font's own embedded
        // palette, not the CSS `color` property — a node that
        // is emoji only (once whitespace is stripped) has no
        // meaningful "text color vs background" contrast to
        // measure, so it's excluded rather than reported as an
        // uncontrollable false positive. A node that mixes an
        // emoji with real text (e.g. "🔀 Shuffle") keeps the
        // real-text portion checked.
        const EMOJI_RE = /\p{Extended_Pictographic}|️|‍/gu;
        while ((node = walker.nextNode())) {
            const el = node.parentElement;
            if (!el || !isVisible(el)) continue;
            textNodeCount++;
            if (node.textContent.replace(EMOJI_RE, "").trim() === "") continue;
            const cs = getComputedStyle(el);
            const fg = parseColor(cs.color);
            if (!fg) continue;
            const bg = effectiveBackground(el);
            const ratio = contrastRatio(fg, bg);
            const fontPx = parseFloat(cs.fontSize);
            const isBold = parseInt(cs.fontWeight, 10) >= 700;
            const isLarge = fontPx >= LARGE_TEXT_PX || (isBold && fontPx >= LARGE_TEXT_BOLD_PX);
            const min = isLarge ? MIN_CONTRAST_LARGE : MIN_CONTRAST_NORMAL;
            if (ratio < min) {
                contrastFindings.push({
                    text: node.textContent.trim().slice(0, 30),
                    ratio: Math.round(ratio * 100) / 100,
                    min,
                    tag: el.tagName.toLowerCase() + (el.className ? "." + String(el.className).trim().split(/\s+/).join(".") : ""),
                });
            }
        }
    }

    return { targetFindings, contrastFindings, targetCount: activeView ? activeView.querySelectorAll("button, a[href], [role='button'], input, select").length : 0, textNodeCount };
}

async function main() {
    if (LANG !== "en") require("child_process").execFileSync(process.execPath, [path.join(__dirname, "build-content.js"), "--pseudo"], { cwd: ROOT, stdio: "ignore" });
    const browser = await chromium.launch({ executablePath: chromium.executablePath() });
    const context = await browser.newContext();
    // M22.3 / D6 — opening the account UI must never reach Supabase.
    const supabaseRequests = [];
    await context.route(SUPABASE_RE, (route) => { supabaseRequests.push(route.request().url()); return route.abort(); });
    const page = await context.newPage();
    // M28 — seed a returning "both" profile so the first-run onboarding overlay
    // never blocks the audit's nav clicks. Emphasis "both" is the default state.
    // Seeded once, from a loaded page, not from an init script: Chromium
    // sometimes gives a document that touches storage while it's being created
    // a private storage area (fix_m22_qa_flakes_scope.md; tools/qa-harness.js
    // seeds the same way). Each load below starts from the profile the app
    // saved, which keeps `onboarded: true`.
    await page.goto(SEED_URL, { waitUntil: "load" });
    await page.evaluate((lang) => {
        localStorage.setItem("learnArabic_progress_v2", JSON.stringify({ onboarded: true, emphasis: "both" }));
        if (lang !== "en") localStorage.setItem("learnArabic_langQA", lang);
    }, LANG);

    const findings = { touchTargets: [], contrast: [] };
    let checkedTargets = 0, checkedText = 0;

    for (const theme of THEMES) {
        for (const width of BREAKPOINTS) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto(APP_URL, { waitUntil: "domcontentloaded" });
            await page.waitForSelector("#view-home:not([hidden])", { timeout: 5000 });
            if (LANG !== "en" && await page.evaluate(() => document.documentElement.lang) !== LANG)
                throw new Error(`the app did not start in ${LANG} (${theme} @ ${width}px)`);
            // Onboarding over a view would block the clicks below and colour what
            // gets measured, so every load must come up as the seeded returning learner.
            const onboarding = await page.evaluate(() => progress.onboarded !== true || !!document.getElementById("emphasisModal"));
            if (onboarding) throw new Error(`the app did not start from the seeded profile (${theme} @ ${width}px): onboarding is showing`);
            if (theme === "dark") {
                await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
                await page.waitForTimeout(350); // past the 0.3s CSS background/color transition
            }

            for (const view of NAV_VIEWS) {
                await page.click(`.nav-btn[data-view="${view}"]`);
                await page.waitForSelector(`#view-${view}:not([hidden])`, { timeout: 5000 });
                if (view === "vocabulary") await page.evaluate(pinFlashcard);

                const result = await page.evaluate(auditInPage, { MIN_TARGET_PX, MIN_CONTRAST_NORMAL, MIN_CONTRAST_LARGE, LARGE_TEXT_PX, LARGE_TEXT_BOLD_PX, rootSelector: ".view:not([hidden])" });

                checkedTargets += result.targetCount;
                checkedText += result.textNodeCount;
                for (const f of result.targetFindings) findings.touchTargets.push({ theme, width, view, ...f });
                for (const f of result.contrastFindings) findings.contrast.push({ theme, width, view, ...f });
            }

            for (const surface of DIALOG_SURFACES) {
                await surface.open(page);
                await page.waitForSelector(surface.root, { timeout: 5000 });
                const result = await page.evaluate(auditInPage, { MIN_TARGET_PX, MIN_CONTRAST_NORMAL, MIN_CONTRAST_LARGE, LARGE_TEXT_PX, LARGE_TEXT_BOLD_PX, rootSelector: surface.root });
                checkedTargets += result.targetCount;
                checkedText += result.textNodeCount;
                const view = surface.name;
                for (const f of result.targetFindings) findings.touchTargets.push({ theme, width, view, ...f });
                for (const f of result.contrastFindings) findings.contrast.push({ theme, width, view, ...f });
                await page.evaluate(() => {
                    closeEmphasisModal();
                    localStorage.removeItem("learnArabic_session_v1");
                });
            }

            for (const surface of SEARCH_SURFACES) {
                await surface.open(page);
                await page.waitForSelector(surface.root, { timeout: 5000 });
                const result = await page.evaluate(auditInPage, { MIN_TARGET_PX, MIN_CONTRAST_NORMAL, MIN_CONTRAST_LARGE, LARGE_TEXT_PX, LARGE_TEXT_BOLD_PX, rootSelector: surface.root });
                checkedTargets += result.targetCount;
                checkedText += result.textNodeCount;
                const view = surface.name;
                for (const f of result.targetFindings) findings.touchTargets.push({ theme, width, view, ...f });
                for (const f of result.contrastFindings) findings.contrast.push({ theme, width, view, ...f });
            }

            // last in each pass: the next width reloads the page, clearing the stub
            for (const surface of LESSON_SURFACES) {
                await surface.open(page);
                await page.waitForSelector(surface.root, { timeout: 5000 });
                const result = await page.evaluate(auditInPage, { MIN_TARGET_PX, MIN_CONTRAST_NORMAL, MIN_CONTRAST_LARGE, LARGE_TEXT_PX, LARGE_TEXT_BOLD_PX, rootSelector: surface.root });
                checkedTargets += result.targetCount;
                checkedText += result.textNodeCount;
                const view = surface.name;
                for (const f of result.targetFindings) findings.touchTargets.push({ theme, width, view, ...f });
                for (const f of result.contrastFindings) findings.contrast.push({ theme, width, view, ...f });
            }
        }
    }

    await browser.close();

    if (LANG !== "en") console.log(`Language: ${LANG} (M29.1e).`);
    console.log(`Checked ${checkedTargets} interactive-control renders and ${checkedText} text-node renders across ${THEMES.length} themes x ${BREAKPOINTS.length} breakpoints x (${NAV_VIEWS.length} views + ${DIALOG_SURFACES.length} account surfaces + ${SEARCH_SURFACES.length} search surfaces + ${LESSON_SURFACES.length} lesson surfaces).`);
    if (supabaseRequests.length) {
        console.log(`Supabase requests while signed out (D6): ${supabaseRequests.length} — ${supabaseRequests.join(", ")}`);
        process.exitCode = 1;
    }
    console.log("");
    if (findings.touchTargets.length) {
        console.log(`Touch-target findings (< ${MIN_TARGET_PX}x${MIN_TARGET_PX}px): ${findings.touchTargets.length}`);
        const seen = new Set();
        for (const f of findings.touchTargets) {
            const key = f.selector + f.text;
            if (seen.has(key)) continue;
            seen.add(key);
            console.log(`  ! [${f.theme} @ ${f.width}px, ${f.view}] ${f.selector} "${f.text}" — ${f.width}x${f.height}px`);
        }
    } else {
        console.log(`Touch targets: clean — every interactive control is >= ${MIN_TARGET_PX}x${MIN_TARGET_PX}px.`);
    }
    console.log("");
    if (findings.contrast.length) {
        console.log(`Contrast findings (below WCAG AA): ${findings.contrast.length}`);
        const seen = new Set();
        for (const f of findings.contrast) {
            const key = f.tag + f.text;
            if (seen.has(key)) continue;
            seen.add(key);
            console.log(`  ! [${f.theme} @ ${f.width}px, ${f.view}] ${f.tag} "${f.text}" — ${f.ratio}:1 (needs ${f.min}:1)`);
        }
    } else {
        console.log("Contrast: clean — every measured text node meets WCAG AA against its true rendered background.");
    }

    if (findings.touchTargets.length || findings.contrast.length) process.exitCode = 1;
    else if (process.exitCode === undefined) process.exitCode = 0;
}

main().catch(e => { console.error(e); process.exit(1); });
