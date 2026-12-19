/* =============================================================================
   search-terms.js  —  M24.1 validator for content/search-terms.json
   =============================================================================
   The search crosswalk maps English grammar words Arabic doesn't share
   ("present perfect", "adverb", "infinitive") onto the grammar points,
   lessons, units or words that are their closest Arabic equivalent — or,
   with an empty `targets`, records an honest known gap ("future tense").

   Entry shape:
     { "id": "st:<slug>",
       "terms":   ["present perfect", "have done"],   // English, ≥1
       "targets": ["gr:verbal-sentence"],              // any content id
       "note":    "English explanation (optional)" }

   Rules (every one is a hard build error):
     - id is a unique string starting "st:"
     - terms is a non-empty array of non-empty strings; a term (lower-cased,
       spaces collapsed) belongs to exactly one entry across the whole file
     - targets is an array; every target resolves to a known id (a learning
       object, a curriculum lesson, or a curriculum unit — planned ones too)
     - an entry with no targets must carry a note (it's a known gap, and the
       note is what the learner reads)
     - note, when present, is a non-empty string

   Pure — no I/O. Used by tools/build-content.js and tools/lint-fixtures.js.
   Node built-ins only.
   ============================================================================= */
"use strict";

function normTerm(t) {
    return String(t).toLowerCase().replace(/\s+/g, " ").trim();
}

/* entries: the parsed JSON array; knownIds: a Set of every id a target may name.
   Returns { errors: [...], gaps: [ {id, terms, note} ] }. */
function validateSearchTerms(entries, knownIds) {
    const errors = [];
    const gaps = [];
    if (!Array.isArray(entries)) return { errors: ["search-terms.json: expected a JSON array"], gaps };
    const seenIds = new Set();
    const termOwner = new Map();
    entries.forEach((e, i) => {
        const where = e && typeof e.id === "string" && e.id ? e.id : `search-terms.json[${i}]`;
        if (!e || typeof e !== "object" || Array.isArray(e)) { errors.push(`searchterm ${where}: expected an object`); return; }
        if (typeof e.id !== "string" || !e.id.startsWith("st:")) errors.push(`searchterm ${where}: id must be a string starting "st:"`);
        else if (seenIds.has(e.id)) errors.push(`searchterm ${where}: duplicate id`);
        else seenIds.add(e.id);

        if (!Array.isArray(e.terms) || !e.terms.length) errors.push(`searchterm ${where}: terms must be a non-empty array`);
        else e.terms.forEach(t => {
            if (typeof t !== "string" || !normTerm(t)) { errors.push(`searchterm ${where}: every term must be a non-empty string`); return; }
            const n = normTerm(t);
            const owner = termOwner.get(n);
            if (owner && owner !== where) errors.push(`searchterm ${where}: term "${n}" is already claimed by ${owner}`);
            else termOwner.set(n, where);
        });

        if (!Array.isArray(e.targets)) errors.push(`searchterm ${where}: targets must be an array (empty for a known gap)`);
        else e.targets.forEach(id => {
            if (typeof id !== "string" || !knownIds.has(id)) errors.push(`searchterm ${where}: target "${id}" does not resolve`);
        });

        if ("note" in e && (typeof e.note !== "string" || !e.note.trim())) errors.push(`searchterm ${where}: note must be a non-empty string`);
        if (Array.isArray(e.targets) && !e.targets.length) {
            if (typeof e.note !== "string" || !e.note.trim()) errors.push(`searchterm ${where}: an entry with no targets is a known gap and must carry a note`);
            else gaps.push({ id: e.id, terms: e.terms || [], note: e.note });
        }
    });
    return { errors, gaps };
}

module.exports = { validateSearchTerms, normTerm };
