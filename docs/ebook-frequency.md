# Reference: Modern Arabic word frequency from the Arabic E-Book Corpus (top 6,000)

**File:** `ebook-frequency.tsv`. Columns: `rank`, `word`, `count`, `in_lexicon`.

**Source:** The Arabic E-Book Corpus, Språkbanken Text, Gothenburg (`arabic-ebooks.xml.bz2`, sentence-scrambled XML, 2025-09-12).
Download page: https://spraakbanken.gu.se/en/resources/arabic-ebooks
DOI: https://doi.org/10.23695/xwz6-jv19
Corpus description: Hallberg, A. (2025), "An 81-million-word multi-genre corpus of Arabic books", *Data in Brief* 60, 111456, https://doi.org/10.1016/j.dib.2025.111456
**Licence:** CC BY 4.0 (attribution required; derived lists may be used under the same terms).
**Caution:** the corpus README says it contains personal data (names of copyright holders and public figures). The frequency list holds only words, not names of people, but keep that in mind when you publish.

**Made from the source:** 63.8 million tokens counted, after removing diacritics and folding أ/إ/آ to ا; Arabic-letter-only tokens of at least two letters; 1.03 million distinct forms. The top 6,000 are listed. `count` is the number of occurrences in the corpus.
**`in_lexicon`:** `yes` when the word's bare form matches a lexicon `ar` entry (marks removed; أ/إ/آ to ا; ى to ي; ة to ه).

**Status:** candidate reference only, unglossed. Words are not added to the lexicon without authored glosses and your verification (M28-B13 §4). Function words (في، من، على...) need review before any use.
