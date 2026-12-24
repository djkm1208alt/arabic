# Reference: Modern Standard Arabic word frequency (top 6,000)

**File:** `reference-msa-frequency.tsv`. Columns: `rank`, `word`, `count`, `in_lexicon`.

**Source:** CAMeL Lab Arabic Frequency Lists, MSA list (`MSA_freq_lists.tsv`, release v1.0).
Repository: https://github.com/CAMeL-Lab/Camel_Arabic_Frequency_Lists
**License:** Attribution-ShareAlike 4.0 International (CC BY-SA 4.0). Any derived list must carry the same license.
**Citation requested by the maintainers:** Inoue et al., 2021, *CamelBERT* (ACL Arabic NLP Workshop).

**Made from the source:** the first 6,000 rows with Arabic-letter-only words, at least two letters, in the source's order (highest count first). The `count` is the source's token count, not a learner rating.
**`in_lexicon`:** `yes` when the word's bare form (no marks; أ/إ/آ folded to ا; ى to ي; ة to ه) matches an `ar` entry in `content/lexemes.json`. 338 of the 6,000 match.

**Status:** these are candidate words only. They have no glosses and are not in the lexicon. Each one needs an authored English gloss and your verification before it can be added (M28-B13 §4). Words that are function words or fragments (for example و, في) need review, not automatic use.
