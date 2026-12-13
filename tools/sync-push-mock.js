/* =============================================================================
   sync-push-mock.js  —  M22.4: an in-memory stand-in for public.sync_push
   =============================================================================

   DEVELOPMENT / QA-TIME TOOL, never shipped. tools/qa-harness.js serves it
   through a Playwright route as POST /rest/v1/rpc/sync_push, so the M22.4
   checks can run the sync loop without the live project.

   It is ported from supabase/sync.sql (the server's merge rules, scope §4.1),
   NOT from index.html's mergeField/mergeItem, so QA compares two independent
   implementations. Like the SQL it:
     - inserts a row it hasn't seen as it is;
     - for quizBest / onboarded / nudgeLastShown / streak compares VALUES with
       SQL's NULL semantics (a comparison with a JSON null keeps the stored
       row; onboarded with a null on both sides would violate NOT NULL);
     - otherwise keeps the higher HLC, ties to the larger device_id;
     - add-only sets ignore a second write; the other sets keep the newer
       clock per item, tombstones included;
     - applies a whole push or nothing (one transaction);
     - returns every field and set item, and events above since_hlc / the
       latest snapshot.
   Device-ID ties compare with JavaScript's `>`, which matches the database's
   en_US.UTF-8 collation for IDs of one fixed format (supabase/README.md).

   The QA check "M22.4 — the sync_push mock passes the shared cases" runs
   supabase/testing/sync_cases.json through it, as the SQL runner does.
   ============================================================================= */

"use strict";

const ADD_ONLY_SETS = ["practiceLessonsCompleted", "objectsIntroduced", "nudgesDismissed"];
const SET_NAMES = ["lessonsCompleted", "mastered"].concat(ADD_ONLY_SETS);
const HLC_RE = /^[0-9]{15}\.[0-9]{6}$/;

class SqlError extends Error {
    constructor(code, message) { super(message); this.code = code; }
}

// `jsonb #>> '{}'`: the scalar as text; JSON null (or absent) is SQL NULL.
function scalarText(v) {
    if (v === null || v === undefined) return null;
    if (typeof v === "string") return v;
    if (typeof v === "number" || typeof v === "boolean") return String(v);
    return JSON.stringify(v);
}
function asNumeric(t) {
    if (t === null) return null;
    if (!/^\s*[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?\s*$/.test(t)) throw new SqlError("22P02", `invalid input syntax for type numeric: "${t}"`);
    return Number(t);
}
function asBoolean(t) {
    if (t === null) return null;
    const x = t.trim().toLowerCase();
    if (["true", "t", "yes", "y", "on", "1"].includes(x)) return true;
    if (["false", "f", "no", "n", "off", "0"].includes(x)) return false;
    throw new SqlError("22P02", `invalid input syntax for type boolean: "${t}"`);
}
function asInt(t) {
    if (t === null) return null;
    if (!/^\s*[-+]?\d+\s*$/.test(t)) throw new SqlError("22P02", `invalid input syntax for type integer: "${t}"`);
    return parseInt(t, 10);
}
// `jsonb ->> 'key'`: NULL unless v is an object with that key.
function field(v, key) {
    return (v && typeof v === "object" && !Array.isArray(v) && key in v) ? scalarText(v[key]) : null;
}
// SQL three-valued logic.
const gt = (a, b) => (a === null || b === null) ? null : a > b;
const eq = (a, b) => (a === null || b === null) ? null : a === b;
const and = (a, b) => (a === false || b === false) ? false : (a === null || b === null) ? null : true;
const or = (a, b) => (a === true || b === true) ? true : (a === null || b === null) ? null : false;
const greatest = (a, b) => (a > b ? a : b);

function checkText(v, min, max, what) {
    if (typeof v !== "string") throw new SqlError("23502", `null value in column "${what}"`);
    if (v.length < min || v.length > max) throw new SqlError("23514", `check constraint on "${what}" violated`);
}
function checkHlc(v, what) {
    if (typeof v !== "string") throw new SqlError("23502", `null value in column "${what}"`);
    if (!HLC_RE.test(v)) throw new SqlError("23514", `check constraint on "${what}" violated: ${v}`);
}

function createSyncServer() {
    const users = new Map();

    function stateOf(uid) {
        if (!users.has(uid)) users.set(uid, { fields: new Map(), items: new Map(), events: new Map(), snapshots: [] });
        return users.get(uid);
    }

    function mergeFieldRow(fields, inc) {
        const name = inc.field;
        checkText(name, 1, 200, "field");
        if (!("value" in inc) || inc.value === undefined) throw new SqlError("23502", 'null value in column "value"');
        checkHlc(inc.hlc, "hlc");
        checkText(inc.device_id, 1, 200, "device_id");
        const ival = inc.value, ihlc = inc.hlc, idev = inc.device_id;
        const cur = fields.get(name);
        if (!cur) { fields.set(name, { field: name, value: ival, hlc: ihlc, device_id: idev }); return; }
        let nv, nhlc, ndev, wins;
        const devByHlc = ihlc >= cur.hlc ? idev : cur.device_id;
        if (name === "quizBest") {
            nv = gt(asNumeric(scalarText(ival)), asNumeric(scalarText(cur.value))) === true ? ival : cur.value;
            nhlc = greatest(ihlc, cur.hlc); ndev = devByHlc;
        } else if (name === "onboarded") {
            const b = or(asBoolean(scalarText(cur.value)), asBoolean(scalarText(ival)));
            if (b === null) throw new SqlError("23502", 'null value in column "value"');
            nv = b; nhlc = greatest(ihlc, cur.hlc); ndev = devByHlc;
        } else if (name === "nudgeLastShown") {
            nv = gt(scalarText(ival), scalarText(cur.value)) === true ? ival : cur.value;
            nhlc = greatest(ihlc, cur.hlc); ndev = devByHlc;
        } else if (name === "streak") {
            const il = field(ival, "lastStudied"), cl = field(cur.value, "lastStudied");
            wins = or(gt(il, cl), and(eq(il, cl), gt(asInt(field(ival, "streak")), asInt(field(cur.value, "streak")))));
            nv = wins === true ? ival : cur.value;
            nhlc = greatest(ihlc, cur.hlc);
            ndev = wins === true ? idev : cur.device_id;
        } else {
            wins = ihlc > cur.hlc || (ihlc === cur.hlc && idev > cur.device_id);
            nv = wins ? ival : cur.value; nhlc = wins ? ihlc : cur.hlc; ndev = wins ? idev : cur.device_id;
        }
        fields.set(name, { field: name, value: nv, hlc: nhlc, device_id: ndev });
    }

    function mergeItemRow(items, inc) {
        const set = inc.set;
        if (!SET_NAMES.includes(set)) throw new SqlError("23514", `check constraint on "set_name" violated: ${set}`);
        checkText(inc.item, 1, 300, "item_id");
        checkHlc(inc.hlc, "hlc");
        checkText(inc.device_id, 1, 200, "device_id");
        const key = set + "\u0000" + inc.item;
        const cur = items.get(key);
        if (ADD_ONLY_SETS.includes(set)) {
            if (!cur) items.set(key, { set, item: inc.item, present: true, hlc: inc.hlc, device_id: inc.device_id });
            return;   // on conflict do nothing
        }
        const present = asBoolean(scalarText(inc.present));
        if (present === null) throw new SqlError("23502", 'null value in column "present"');
        const row = { set, item: inc.item, present, hlc: inc.hlc, device_id: inc.device_id };
        if (!cur) { items.set(key, row); return; }
        if (inc.hlc > cur.hlc || (inc.hlc === cur.hlc && inc.device_id > cur.device_id)) items.set(key, row);
    }

    /* sync_push(p) for learner `uid`; throws SqlError like the function does. */
    function push(uid, p) {
        if (!uid) throw new SqlError("42501", "sync_push requires an authenticated user");
        p = p || {};
        const st = stateOf(uid);
        const fields = new Map(st.fields), items = new Map(st.items), events = new Map(st.events);
        const snapshots = st.snapshots.slice();
        for (const inc of Array.isArray(p.fields) ? p.fields : []) mergeFieldRow(fields, inc);
        for (const inc of Array.isArray(p.set_items) ? p.set_items : []) mergeItemRow(items, inc);
        for (const e of Array.isArray(p.events) ? p.events : []) {
            checkText(e.event_id, 1, 400, "event_id"); checkHlc(e.hlc, "hlc"); checkText(e.device_id, 1, 200, "device_id");
            if (!events.has(e.event_id)) events.set(e.event_id, { event_id: e.event_id, hlc: e.hlc, device_id: e.device_id, ts: e.ts, payload: e.payload });
        }
        if (p.snapshot && typeof p.snapshot === "object" && !Array.isArray(p.snapshot)) {
            checkHlc(p.snapshot.as_of_hlc, "as_of_hlc");
            snapshots.push({ as_of_hlc: p.snapshot.as_of_hlc, body: p.snapshot.body });
        }
        const latest = snapshots.reduce((m, s) => (m === null || s.as_of_hlc > m ? s.as_of_hlc : m), null);
        if (latest !== null) {
            const cutoffTs = Date.now() - 30 * 24 * 3600 * 1000;
            for (const [id, e] of events) if (new Date(e.ts).getTime() < cutoffTs && e.hlc <= latest) events.delete(id);
        }
        // Commit: the push applied whole.
        st.fields = fields; st.items = items; st.events = events; st.snapshots = snapshots;
        const cutoff = greatest(typeof p.since_hlc === "string" ? p.since_hlc : "", latest || "");
        const snap = snapshots.slice().sort((a, b) => (a.as_of_hlc < b.as_of_hlc ? 1 : -1))[0] || null;
        return {
            fields: [...fields.values()].map(r => ({ field: r.field, value: r.value, hlc: r.hlc, device_id: r.device_id })),
            set_items: [...items.values()].map(r => ({ set: r.set, item: r.item, present: r.present, hlc: r.hlc, device_id: r.device_id })),
            events: [...events.values()].filter(e => e.hlc > cutoff).sort((a, b) => (a.hlc < b.hlc ? -1 : 1)),
            snapshot: snap,
        };
    }

    /* Rows as stored, for seeding (a case's `start`) and for assertions. */
    function seed(uid, rows) {
        const st = stateOf(uid);
        for (const r of rows.fields || []) st.fields.set(r.field, { field: r.field, value: r.value, hlc: r.hlc, device_id: r.device_id });
        for (const r of rows.set_items || []) st.items.set(r.set + "\u0000" + r.item, { set: r.set, item: r.item, present: r.present, hlc: r.hlc, device_id: r.device_id });
    }
    function rows(uid) {
        const st = stateOf(uid);
        return { fields: [...st.fields.values()], set_items: [...st.items.values()] };
    }
    function drop(uid) { users.delete(uid); }

    return { push, seed, rows, drop };
}

module.exports = { createSyncServer, SqlError };
