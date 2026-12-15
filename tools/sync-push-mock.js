/* =============================================================================
   sync-push-mock.js  —  M22.4/M22.5: an in-memory stand-in for public.sync_push
   =============================================================================

   DEVELOPMENT / QA-TIME TOOL, never shipped. tools/qa-harness.js serves it
   through a Playwright route as POST /rest/v1/rpc/sync_push, so the M22.4
   checks can run the sync loop without the live project.

   It is ported from supabase/sync.sql and supabase/sync_events.sql (the
   server's merge rules, scope §4.1, and M22.5's event cursor, plan §7.0),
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
     - gives each new event the next `seq` (one counter for every learner, as
       an identity column does), in (hlc, event_id) order;
     - stores a snapshot sent with `base_hlc` only on top of the latest one;
     - trims events older than 30 days covered by the latest snapshot (by
       covers_seq when it has one, otherwise by HLC);
     - returns every field and set item, and either (since_seq) events with
       seq > since_seq, paged, or (no since_seq) events above since_hlc / the
       latest snapshot; event timestamps come back in Postgres's JSON form
       ("2026-12-14T22:45:21.12+00:00"), as `to_jsonb(timestamptz)` writes
       them in a UTC session.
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

// to_jsonb(timestamptz) in a UTC session: microseconds, trailing zeros dropped.
function pgTimestamp(ts) {
    const d = new Date(ts);
    if (isNaN(d.getTime())) throw new SqlError("22007", `invalid input syntax for type timestamp with time zone: "${ts}"`);
    const iso = d.toISOString().slice(0, -1);   // drop the Z
    const [whole, frac] = iso.split(".");
    const f = (frac || "").replace(/0+$/, "");
    return whole + (f ? "." + f : "") + "+00:00";
}

function createSyncServer() {
    const users = new Map();
    let nextSeq = 1;   // an identity column: one sequence for every learner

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
        let seq = nextSeq;
        for (const inc of Array.isArray(p.fields) ? p.fields : []) mergeFieldRow(fields, inc);
        for (const inc of Array.isArray(p.set_items) ? p.set_items : []) mergeItemRow(items, inc);
        const incoming = (Array.isArray(p.events) ? p.events : []).slice()
            .sort((a, b) => (a.hlc < b.hlc ? -1 : a.hlc > b.hlc ? 1 : a.event_id < b.event_id ? -1 : a.event_id > b.event_id ? 1 : 0));
        for (const e of incoming) {
            checkText(e.event_id, 1, 400, "event_id"); checkHlc(e.hlc, "hlc"); checkText(e.device_id, 1, 200, "device_id");
            const ts = pgTimestamp(e.ts);
            if (e.payload === null || e.payload === undefined) throw new SqlError("23502", 'null value in column "payload"');
            if (!events.has(e.event_id)) events.set(e.event_id, { seq: seq++, event_id: e.event_id, hlc: e.hlc, device_id: e.device_id, ts: ts, payload: e.payload });
        }
        const latestOf = (list) => list.reduce((m, s) => (m === null || s.as_of_hlc > m.as_of_hlc ? s : m), null);
        let stored = null;
        const snap = p.snapshot;
        if (snap && typeof snap === "object" && !Array.isArray(snap)) {
            const cur = latestOf(snapshots);
            const curHlc = cur ? cur.as_of_hlc : null;
            const base = ("base_hlc" in snap) ? (typeof snap.base_hlc === "string" ? snap.base_hlc : null) : undefined;
            if (base !== undefined && (curHlc !== base || (curHlc !== null && !(snap.as_of_hlc > curHlc)))) {
                stored = false;
            } else {
                checkHlc(snap.as_of_hlc, "as_of_hlc");
                if (snap.body === null || snap.body === undefined) throw new SqlError("23502", 'null value in column "body"');
                const covers = (typeof snap.covers_seq === "number") ? Math.round(snap.covers_seq) : null;
                if (covers !== null && covers < 0) throw new SqlError("23514", 'check constraint on "covers_seq" violated');
                snapshots.push({ as_of_hlc: snap.as_of_hlc, covers_seq: covers, body: snap.body });
                stored = true;
            }
        }
        const latest = latestOf(snapshots);
        if (latest !== null) {
            const cutoffTs = Date.now() - 30 * 24 * 3600 * 1000;
            for (const [id, e] of events) {
                const old = new Date(e.ts).getTime() < cutoffTs;
                const covered = latest.covers_seq !== null && latest.covers_seq !== undefined ? e.seq <= latest.covers_seq : e.hlc <= latest.as_of_hlc;
                if (old && covered) events.delete(id);
            }
        }
        // Commit: the push applied whole.
        st.fields = fields; st.items = items; st.events = events; st.snapshots = snapshots;
        nextSeq = seq;
        const out = {
            fields: [...fields.values()].map(r => ({ field: r.field, value: r.value, hlc: r.hlc, device_id: r.device_id })),
            set_items: [...items.values()].map(r => ({ set: r.set, item: r.item, present: r.present, hlc: r.hlc, device_id: r.device_id })),
        };
        if (typeof p.since_seq !== "number") {
            const cutoff = greatest(typeof p.since_hlc === "string" ? p.since_hlc : "", latest ? latest.as_of_hlc : "");
            out.events = [...events.values()].filter(e => e.hlc > cutoff).sort((a, b) => (a.hlc < b.hlc ? -1 : 1))
                .map(e => ({ event_id: e.event_id, hlc: e.hlc, device_id: e.device_id, ts: e.ts, payload: e.payload }));
            out.snapshot = latest ? { as_of_hlc: latest.as_of_hlc, body: latest.body } : null;
            return out;
        }
        const since = Math.max(Math.round(p.since_seq), 0);
        const lim = Math.min(Math.max(typeof p.events_limit === "number" ? Math.round(p.events_limit) : 1000, 1), 5000);
        const after = [...events.values()].filter(e => e.seq > since).sort((a, b) => a.seq - b.seq);
        out.events = after.slice(0, lim).map(e => ({ seq: e.seq, event_id: e.event_id, hlc: e.hlc, device_id: e.device_id, ts: e.ts, payload: e.payload }));
        out.events_more = after.length > lim;
        const known = typeof p.snapshot_hlc === "string" ? p.snapshot_hlc : "";
        out.snapshot = latest
            ? (latest.as_of_hlc > known
                ? { as_of_hlc: latest.as_of_hlc, covers_seq: latest.covers_seq, body: latest.body }
                : { as_of_hlc: latest.as_of_hlc, covers_seq: latest.covers_seq })
            : null;
        out.snapshot_stored = stored;
        return out;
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
    /* Stored events (seq order) and snapshots (oldest first), for assertions. */
    function events(uid) { return [...stateOf(uid).events.values()].sort((a, b) => a.seq - b.seq); }
    function snapshots(uid) { return stateOf(uid).snapshots.slice(); }
    function drop(uid) { users.delete(uid); }

    return { push, seed, rows, events, snapshots, drop };
}

module.exports = { createSyncServer, SqlError };
