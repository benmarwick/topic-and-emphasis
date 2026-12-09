# Topic & Emphasis for researchers

The web page reads one draft at a time. This guide is for reading many: a class set of essays, a corpus of abstracts, every chapter of a thesis. The same fixed rules run from a command line, from R and from Python, and give back four tidy tables that you can join, model and plot in the tools you already use.

- **Nothing leaves your computer.** There is no server and no network call.
- **No model is involved.** The rules are the page's deterministic rule engine. The optional meaning model and entailment model are not part of these tools.
- **The same text always gives the same rows**, byte for byte, in all three languages. Each document row carries the engine version and a SHA-256 of its text, so a result can be tied to its input.

The counts are descriptions, and the notes are questions for a writer. A higher or lower number of notes does not rank texts by quality. Read [What the tables cannot tell you](#what-the-tables-cannot-tell-you) before you model anything.

## Quick start

### Command line

Needs [Node.js](https://nodejs.org/) 18 or later, and nothing else.

```sh
git clone --depth 1 https://github.com/benmarwick/topic-and-emphasis
cd topic-and-emphasis
node cli/topic-emphasis.js analyse docs/examples/corpus --out results
```

`results/` now holds `documents.csv`, `sentences.csv`, `notes.csv` and a `datapackage.json` that describes every column. To have the command on your path as `topic-emphasis`, run `npm install -g .` in the cloned folder.

```sh
topic-emphasis analyse essays/ --out results/                  # a folder, at any depth
topic-emphasis analyse draft.txt                               # one file: the documents table, as CSV, on standard output
cat draft.txt | topic-emphasis analyse - --table notes --format jsonl
topic-emphasis analyse corpus.csv --id-col id --text-col body --out results/
topic-emphasis analyse essays/ --format sarif > notes.sarif    # the notes as SARIF 2.1.0
topic-emphasis analyse essays/ --no-text --out results/        # leave the words of the texts out
topic-emphasis schema                                          # every column, as a Frictionless Data Package
topic-emphasis --help
```

| Input | Read as |
|---|---|
| `file.txt`, `file.md` | one document; its identifier is the path as you gave it |
| a folder | every `.txt` and `.md` file inside it, at any depth, in sorted order (change the endings with `--ext`) |
| `file.csv` | one document for each row; name the columns with `--id-col` and `--text-col` (defaults `doc_id` and `text`) |
| `file.jsonl`, `file.ndjson` | one JSON object on each line, with the same two fields |
| `-` | standard input, as one document with the identifier stdin |

As a guide to speed, 1,000 texts of 500 words each took 13 seconds on one core. Exit status is 0 when done, 1 when an input could not be read, and 2 when the command was not understood. Progress goes to standard error, so standard output is safe to pipe.

### R

```r
# install.packages("remotes")
remotes::install_github("benmarwick/topic-and-emphasis", subdir = "r/topicemphasis")

library(topicemphasis)
essays <- c(a = "The data were collected in 2019. This shows a decline.",
            b = "Rents rose. However, moves fell, which may possibly suggest a link.")
res <- te_analyse(essays)
res$documents[, c("doc_id", "n_words", "flesch_reading_ease", "notes_total")]
table(res$notes$lens_name)
te_write(res, "results")
```

`te_analyse()` takes a character vector, or a data frame with the columns `doc_id` and `text`. That data frame is the corpus format of the rOpenSci [Text Interchange Formats](https://docs.ropensci.org/tif/), so a corpus read with readtext, or held by quanteda or tidytext, goes in as it is. The package runs the engine in the V8 package, so Node.js is not needed.

### Python

```sh
pip install "topic-emphasis[embedded] @ git+https://github.com/benmarwick/topic-and-emphasis#subdirectory=python"
```

```python
import topic_emphasis as te

res = te.analyse({"a": "The data were collected in 2019. This shows a decline.",
                  "b": "Rents rose. However, moves fell, which may possibly suggest a link."})
res.documents[0]["flesch_reading_ease"]
frames = res.to_pandas()          # {"documents": DataFrame, "sentences": ..., "notes": ...}
res.write("results")
```

`te.analyse()` takes a string, a list of strings, a dictionary of identifier to text, pairs of `(identifier, text)`, or a pandas or polars data frame with `doc_id` and `text`. The `embedded` extra installs mini-racer, a V8 engine that runs inside Python. Without it the package uses Node.js if it finds it on your path. With uv: `uv add "topic-emphasis[embedded] @ git+https://github.com/benmarwick/topic-and-emphasis#subdirectory=python"`.

Runnable examples for all three, on a small invented corpus, are in [docs/examples](examples): [analyse.sh](examples/analyse.sh), [analyse_corpus.R](examples/analyse_corpus.R), [analyse_corpus.py](examples/analyse_corpus.py) and a Quarto notebook, [analyse_corpus.qmd](examples/analyse_corpus.qmd).

## The four tables

Each table is tidy: one row for one thing, one column for one variable. They join on `doc_id`, and on `doc_id` with `sentence_id`.

### documents: one row for each document

| Column | What it holds |
|---|---|
| `doc_id` | the identifier you gave |
| `engine_version` | the version of the rules that made the row |
| `text_sha256` | SHA-256 of the text as UTF-8 |
| `n_paragraphs`, `n_sentences`, `n_words` | lengths; headings, lists, tables and reference lists are set aside |
| `words_per_sentence`, `longest_sentence_words` | sentence length |
| `flesch_reading_ease`, `flesch_kincaid_grade`, `smog_grade`, `gunning_fog_grade`, `coleman_liau_grade`, `ari_grade`, `lix` | readability formulas, on the cleaned text |
| `median_words_before_main_verb`, `max_words_before_main_verb`, `sentences_12_or_more_before_verb` | how long a reader waits for the verb |
| `passive_per_1000`, `nominalization_per_1000`, `be_main_verb_per_1000`, `preposition_per_1000` | rates in every 1,000 words, counted the way pseudobibeR counts Biber's (1988) features |
| `possibility_modal_per_1000`, `seem_appear_per_1000`, `downtoner_per_1000`, `amplifier_per_1000`, `first_person_per_1000` | stance, counted the same way |
| `conjunct_per_1000`, `it_per_1000`, `existential_there_per_1000`, `mattr_100`, `mean_word_length` | linking, pronouns and vocabulary, counted the same way |
| `mtld`, `lexical_density_pct`, `on_common_word_lists_pct` | vocabulary |
| `connectives_per_1000`, `connectives_additive`, `connectives_contrastive`, `connectives_causal`, `connectives_temporal` | connectives by kind |
| `neighbours_sharing_a_word_pct`, `given_content_words_pct` | cohesion by repeated words |
| `hedges_per_1000`, `boosters_per_1000` | the page's own lists |
| `noun_stacks`, `preposition_chains`, `passives_with_no_agent` | phrase load and voice |
| `sentences_over_20_words`, `sentences_over_25_words`, `longest_noun_run`, `longest_paragraph_sentences` | counts against the limits that ASD-STE100 sets |
| `notes_total` | notes raised, in every lens |
| `notes_sv`, `notes_topic`, `notes_stress`, ... | notes in each lens, one column for each |

### sentences: one row for each sentence

| Column | What it holds |
|---|---|
| `doc_id`, `sentence_id`, `paragraph_id` | where the sentence sits, counting from 1 |
| `start`, `end` | offsets in the document, from 0 |
| `n_words`, `words_before_main_verb` | length, and the wait for the verb |
| `main_verb`, `subject` | as the rules found them |
| `subject_key`, `subject_kind` | the subject as the page groups it in *Whose story the draft tells*: writer, pointer, pronoun, action (a noun made from a verb) or named |
| `verb_base`, `verb_kind`, `verb_passive` | the main verb in its base form, its group in *What your sentences do* (be_have, reporting, light or other), and whether it is passive |
| `passives`, `hedges`, `boosters`, `citations` | counts in the sentence |
| `link` | how it joins the sentence before by repeated words: start, fluid, inverted, outofsync or disconnected |
| `progression` | where its opening comes from within the paragraph (Daneš 1974): constant, linear, return, named, pronoun or new; empty for the first sentence of a paragraph |
| `opening_start`, `opening_end`, `close_start`, `close_end` | the words of the opening (topic position) and the close (stress position), counting words from 1 |
| `opens_with_pointer`, `pointer_named` | a sentence that opens with This, It or They, and whether a noun follows |
| `longest_noun_run`, `tense`, `notes` | more counts |
| `text` | the sentence; left out with `--no-text` or `include_text = FALSE` |

### notes: one row for each note

| Column | What it holds |
|---|---|
| `doc_id`, `note_id`, `sentence_id`, `paragraph_id` | where the note sits |
| `lens`, `lens_name` | the lens that raised it |
| `finding` | what the rule found |
| `severity` | 2 for a note, 3 for one the page ranks first |
| `about_paragraph` | true when the note is about the whole paragraph |
| `start`, `end`, `marked_text` | the marked words, if the note marks any |
| `question`, `explanation`, `advice` | the question put to the writer, why the rule fired, and one way to revise |

### terms: one row for each content word in each sentence

| Column | What it holds |
|---|---|
| `doc_id`, `sentence_id`, `term_id`, `paragraph_id` | where the word sits; `term_id` counts the content words of the sentence from 1 |
| `word_index` | its position in the sentence, counting words from 1 |
| `in_opening`, `in_close` | whether it stands in the opening or the close |
| `prev_word_index` | where the same term last stands in the sentence before; empty if it is not there. This is the join the page's Link ladder draws |
| `seen_before` | whether the term was met in an earlier sentence, or is a noun named by "this" or "these" |
| `before_main_verb` | whether the word comes before the main verb, where readers look for the topic |
| `grid_rank` | the term's row in the page's topic grid (nouns in two or more sentences, up to fourteen, in order of first use); empty for words the grid does not chart |
| `word`, `term` | the word as written, and the rough stem the rules match on; left out with `--no-text` or `include_text = FALSE` |

The terms table is what the topic grid, the Link ladder and the Paragraph ladder are drawn from. Without the text it keeps every position and flag, so those pictures can still be drawn. The companion R package [ggtopicemphasis](../r/ggtopicemphasis) draws them, and the page's other pictures, as ggplot2 layers.

`topic-emphasis schema`, `te_schema()` and `te.schema()` return the full list, with a type and a description for every column.

**Offsets** count UTF-16 code units, as JavaScript does. For text with emoji or other characters outside the basic plane, Python and R count differently, so use `text` and `marked_text` and not the offsets.

## Reproducible research

- **Report the engine version.** Rules change between versions, and counts can change with them. It is in every document row and in `datapackage.json`. Cite the software with the [CITATION.cff](../CITATION.cff) in the repository.
- **Pin the version.** Install from a tag or a commit: `remotes::install_github("benmarwick/topic-and-emphasis@v0.50.0", subdir = "r/topicemphasis")`, or `...topic-and-emphasis@v0.50.0#subdirectory=python` for pip.
- **Keep the hashes.** `text_sha256` lets a reader check that your table came from the text you say it did, without your sharing the text.
- **Share tables without texts.** `--no-text` and `include_text = FALSE` leave every word of the corpus out of the output. The counts are unchanged.
- **Outputs carry no date and no random number.** Two runs on the same input write the same bytes, so the output can be kept under version control and compared with `diff`.

## Standards the tools follow

| For | Standard |
|---|---|
| a corpus as a data frame | [Text Interchange Formats](https://docs.ropensci.org/tif/) (rOpenSci): `doc_id`, then `text` |
| the shape of the tables | tidy data ([Wickham 2014](https://doi.org/10.18637/jss.v059.i10)) |
| describing the tables | [Frictionless Data Package](https://datapackage.org/) with a Table Schema: `datapackage.json` |
| the notes as analysis results | [SARIF 2.1.0](https://docs.oasis-open.org/sarif/sarif/v2.1.0/sarif-v2.1.0.html) (OASIS) |
| files | CSV as RFC 4180, in UTF-8; [JSON Lines](https://jsonlines.org/) |
| citing the software | [CITATION.cff](../CITATION.cff) |
| the command line | the usual conventions: `--help`, `--version`, standard input and output, exit status, progress on standard error |
| Python packaging | `pyproject.toml` (PEP 517 and 621), a `src` layout, type hints with `py.typed` (PEP 561) |
| R packaging | a standard package with testthat (3rd edition) and `R CMD check` in continuous integration |

## What the tables cannot tell you

- **A note is a question, not an error.** "12 words before the main verb" asks the writer whether that wait is intended. Skilled writers break every one of these rules on purpose. Do not use `notes_total` as a score.
- **The rules use no parser and no tagger.** The main verb, the subject and every part of speech are found by word lists and position. The [validation notes](../tests/validation) and the Guide in the page say how well each count tracks judged reading ease, and where it fails.
- **Rates need length.** A rate in every 1,000 words moves a long way on one word in a short text, and `mattr_100` is empty under 100 words.
- **English only.** The word lists and the rules are for English prose. Accented letters are kept, but nothing is known about other languages.
- **Genre matters.** A methods section is rightly heavier in passives than an essay. Compare like with like.
- **The fourteen "counted the way pseudobibeR counts" columns** were checked against pseudobibeR's figures on 170 papers of the Michigan Corpus of Upper-level Student Papers (correlations of .93 to 1.00; see [data/README.md](../data/README.md)). They are close to that tagger-based tool and are not the same thing.

## How it is built

One JavaScript file, `api/topic-emphasis.bundle.js`, holds the word lists, the rule engine (`src/engine.js`, the same file the web page runs) and the table shaping (`api/core.js`). The command-line tool loads it with Node.js. The R package runs it in V8. The Python package runs it in mini-racer or hands it to Node.js. The build writes the Unicode classes the engine uses (letters, digits, capitals) out as explicit ranges, because the V8 engine inside R has no Unicode property tables; a test checks that the bundle and the page's own engine give the same output. Because all three run the same file, they cannot drift apart, and one set of shared cases in `tests/golden` is the expected output for all three test suites. `python3 tools/build_api.py` rebuilds the bundle and copies it into the two packages; the tests fail if a copy is stale. The design, and the choices behind it, are set out in [researcher-tools-plan.md](researcher-tools-plan.md).

The same engine is also available to AI agents through the [MCP server](../mcp/server.js) in the repository.
