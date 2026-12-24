# Reference: word frequency from the app's own Arabic text

**File:** `app-frequency.tsv`. Columns: `rank`, `word`, `count`, `in_lexicon`.

**Source:** the app's own Arabic text: the `unvowelled`, `bare` and `ar` fields in `content/texts.json` and `content/lexemes.json`, plus lexicon `example` sentences. Nothing external is used, so there is no third-party licence. It falls under the project's own terms.

**Made from the source:** every Arabic-letter-only token of at least two letters, counted across 843 strings. The result is 797 distinct words from 1,631 tokens.
**Limitation:** this is a small corpus, so the list is short and mostly reflects what the app already teaches. It is not a general frequency list.
**`in_lexicon`:** `yes` when the word's bare form matches a lexicon `ar` entry (marks removed; أ/إ/آ to ا; ى to ي; ة to ه).

**Status:** candidate reference only, unglossed. Words are not added to the lexicon without authored glosses and your verification (M28-B13 §4).
