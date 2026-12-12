#!/usr/bin/env node
/* =============================================================================
   sync-cases-to-sql.js  —  M22.2: the server runner for the shared sync cases
   =============================================================================

   DEVELOPMENT / QA-TIME TOOL. Never shipped or fetched by the app.

   Reads supabase/testing/sync_cases.json (m22_implementation_scope.md §4.6)
   and writes one DO block, in the style of supabase/testing/sync_push_test.sql,
   that runs every case through the live `sync_push`:

     - each case gets its own throwaway learner (an auth.users row);
     - the case's starting rows are inserted as that learner, under RLS;
     - each push is one sync_push call, in order;
     - a final sync_push('{}') returns the stored state, which must equal
       the case's expected rows (and daily totals, where given).

   The block ALWAYS ends by raising an exception, so everything it wrote,
   including the auth.users rows, is rolled back. It is safe to run against
   the live project, as `postgres`, in the SQL editor or with psql. Read the
   result from the error message:
       SYNC_CASES PASS 11/11 (all changes rolled back)
       SYNC_CASES FAIL 10/11 ... with a FAIL line for each failed case

   The client runner for the same cases is the "M22.2 — shared sync cases"
   check in tools/qa-harness.js.

   Usage
   -----
     node tools/sync-cases-to-sql.js [cases.json] > sync_cases_test.sql
   ============================================================================= */

"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const DEFAULT_CASES = path.join(ROOT, "supabase", "testing", "sync_cases.json");
const HLC_RE = /^[0-9]{15}\.[0-9]{6}$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function fail(msg) {
    process.stderr.write("sync-cases-to-sql: " + msg + "\n");
    process.exit(1);
}

/* A SQL string literal. Case data is ours, but quote it properly anyway. */
function lit(s) {
    return "'" + String(s).replace(/'/g, "''") + "'";
}

function jsonLit(v) {
    return lit(JSON.stringify(v)) + "::jsonb";
}

/* Rows sorted the way the generated SQL sorts the response: by code unit,
   which is what `collate "C"` gives for these ASCII names. */
const byKey = (...keys) => (a, b) => {
    for (const k of keys) {
        if (a[k] < b[k]) return -1;
        if (a[k] > b[k]) return 1;
    }
    return 0;
};

function checkFieldRow(where, r) {
    if (!r || typeof r.field !== "string" || !r.field) fail(`${where}: field row needs a "field"`);
    if (!("value" in r)) fail(`${where}: field row "${r.field}" needs a "value"`);
    if (!HLC_RE.test(r.hlc || "")) fail(`${where}: field row "${r.field}" has a bad hlc "${r.hlc}"`);
    if (typeof r.device_id !== "string" || !r.device_id) fail(`${where}: field row "${r.field}" needs a "device_id"`);
}

function checkItemRow(where, r) {
    if (!r || typeof r.set !== "string" || typeof r.item !== "string" || !r.item) fail(`${where}: set-item row needs "set" and "item"`);
    if (typeof r.present !== "boolean") fail(`${where}: set-item row "${r.set}/${r.item}" needs a boolean "present"`);
    if (!HLC_RE.test(r.hlc || "")) fail(`${where}: set-item row "${r.set}/${r.item}" has a bad hlc "${r.hlc}"`);
    if (typeof r.device_id !== "string" || !r.device_id) fail(`${where}: set-item row "${r.set}/${r.item}" needs a "device_id"`);
}

function validate(doc) {
    if (!doc || !Array.isArray(doc.cases) || !doc.cases.length) fail("no cases found");
    const ids = new Set();
    doc.cases.forEach((c, i) => {
        const where = `case ${i + 1} (${c && c.id})`;
        if (!c || typeof c.id !== "string" || !c.id) fail(`case ${i + 1}: needs an "id"`);
        if (ids.has(c.id)) fail(`${where}: duplicate id`);
        ids.add(c.id);
        const start = c.start || {};
        (start.fields || []).forEach(r => checkFieldRow(where + " start", r));
        (start.set_items || []).forEach(r => checkItemRow(where + " start", r));
        if (!Array.isArray(c.pushes) || !c.pushes.length) fail(`${where}: needs at least one push`);
        c.pushes.forEach((p, j) => {
            (p.fields || []).forEach(r => checkFieldRow(`${where} push ${j + 1}`, r));
            (p.set_items || []).forEach(r => checkItemRow(`${where} push ${j + 1}`, r));
        });
        const exp = c.expected;
        if (!exp || !Array.isArray(exp.fields) || !Array.isArray(exp.set_items)) fail(`${where}: "expected" needs "fields" and "set_items" arrays`);
        exp.fields.forEach(r => checkFieldRow(where + " expected", r));
        exp.set_items.forEach(r => checkItemRow(where + " expected", r));
        Object.keys(exp.daily_totals || {}).forEach(d => {
            if (!ISO_DATE_RE.test(d) || !Number.isInteger(exp.daily_totals[d])) fail(`${where}: bad daily_totals entry ${d}`);
        });
    });
}

function caseBlock(c, n) {
    const L = [];
    const label = `${c.id}`.replace(/'/g, "''");
    const start = c.start || {};
    const want = {
        fields: c.expected.fields.slice().sort(byKey("field")),
        set_items: c.expected.set_items.slice().sort(byKey("set", "item")),
    };

    L.push(`    -- ${n}. ${c.id}${c.kind ? ` (${c.kind})` : ""}`);
    if (c.about) L.push(`    --    ${c.about}`);
    L.push(`    total := total + 1;`);
    L.push(`    begin`);
    L.push(`        uid := gen_random_uuid();`);
    L.push(`        reset role;`);
    L.push(`        insert into auth.users (id, email) values (uid, ${lit(`sync-case-${n}@example.invalid`)});`);
    L.push(`        perform set_config('request.jwt.claims', json_build_object('sub', uid)::text, true);`);
    L.push(`        set local role authenticated;`);
    for (const r of start.fields || []) {
        L.push(`        insert into public.progress_fields (user_id, field, value, hlc, device_id)`);
        L.push(`            values (uid, ${lit(r.field)}, ${jsonLit(r.value)}, ${lit(r.hlc)}, ${lit(r.device_id)});`);
    }
    for (const r of start.set_items || []) {
        L.push(`        insert into public.progress_set_items (user_id, set_name, item_id, present, hlc, device_id)`);
        L.push(`            values (uid, ${lit(r.set)}, ${lit(r.item)}, ${r.present}, ${lit(r.hlc)}, ${lit(r.device_id)});`);
    }
    for (const p of c.pushes) {
        const payload = {};
        if (p.fields) payload.fields = p.fields;
        if (p.set_items) payload.set_items = p.set_items;
        L.push(`        perform public.sync_push(${jsonLit(payload)});`);
    }
    L.push(`        r := public.sync_push('{}');`);
    L.push(`        got := jsonb_build_object(`);
    L.push(`            'fields', coalesce((select jsonb_agg(f order by (f->>'field') collate "C")`);
    L.push(`                from jsonb_array_elements(r->'fields') f), '[]'::jsonb),`);
    L.push(`            'set_items', coalesce((select jsonb_agg(s order by (s->>'set') collate "C", (s->>'item') collate "C")`);
    L.push(`                from jsonb_array_elements(r->'set_items') s), '[]'::jsonb));`);
    L.push(`        want := ${jsonLit(want)};`);
    L.push(`        if got is distinct from want then`);
    L.push(`            raise exception 'expected %, got %', want, got;`);
    L.push(`        end if;`);
    const totals = c.expected.daily_totals || {};
    for (const day of Object.keys(totals).sort()) {
        L.push(`        select coalesce(sum((f->'value'->>'count')::int), 0) into n`);
        L.push(`            from jsonb_array_elements(r->'fields') f`);
        L.push(`            where f->>'field' like 'dailyProgress/%' and f->'value'->>'date' = ${lit(day)};`);
        L.push(`        if n <> ${totals[day]} then`);
        L.push(`            raise exception 'daily total for ${day}: expected ${totals[day]}, got %', n;`);
        L.push(`        end if;`);
    }
    L.push(`        passed := passed + 1;`);
    L.push(`        report := report || E'\\n  ok ${n} ${label}';`);
    L.push(`    exception when others then`);
    L.push(`        report := report || E'\\n  FAIL ${n} ${label}: ' || sqlerrm;`);
    L.push(`    end;`);
    return L.join("\n");
}

function main() {
    const file = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_CASES;
    let doc;
    try { doc = JSON.parse(fs.readFileSync(file, "utf8")); }
    catch (e) { fail(`cannot read ${file}: ${e.message}`); }
    validate(doc);

    const rel = path.relative(ROOT, file) || file;
    const out = [];
    out.push(`-- ============================================================================`);
    out.push(`-- Shared sync cases, server runner. GENERATED by tools/sync-cases-to-sql.js`);
    out.push(`-- from ${rel} (${doc.cases.length} cases); do not edit by hand.`);
    out.push(`--`);
    out.push(`-- Run as \`postgres\` on a database with schema.sql and sync.sql applied: the`);
    out.push(`-- live project (SQL editor or psql), or a local Postgres with mock_auth.sql`);
    out.push(`-- applied first. One DO block that ALWAYS ends by raising an exception, so`);
    out.push(`-- everything it wrote is rolled back, including its auth.users rows. Read the`);
    out.push(`-- result from the error message:`);
    out.push(`--     SYNC_CASES PASS ${doc.cases.length}/${doc.cases.length} (all changes rolled back)`);
    out.push(`-- ============================================================================`);
    out.push(`do $$`);
    out.push(`declare`);
    out.push(`    uid uuid;`);
    out.push(`    r jsonb;`);
    out.push(`    got jsonb;`);
    out.push(`    want jsonb;`);
    out.push(`    n int;`);
    out.push(`    passed int := 0;`);
    out.push(`    total int := 0;`);
    out.push(`    report text := '';`);
    out.push(`begin`);
    doc.cases.forEach((c, i) => { out.push(caseBlock(c, i + 1)); out.push(""); });
    out.push(`    reset role;`);
    out.push(`    raise exception 'SYNC_CASES % %/% (all changes rolled back)%',`);
    out.push(`        case when passed = total then 'PASS' else 'FAIL' end, passed, total, report;`);
    out.push(`end`);
    out.push(`$$;`);
    process.stdout.write(out.join("\n") + "\n");
}

main();
