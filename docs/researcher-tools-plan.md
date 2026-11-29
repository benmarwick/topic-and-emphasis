# Plan: a command-line tool, and R and Python packages

Written before the work, and kept as the record of what was decided and why. The result is described for users in [researchers.md](researchers.md).

## The need

A researcher with 2,000 essays cannot paste them into a text box. They work in R or Python, in an IDE or a notebook, and they need their analysis to be repeatable by someone else. They want tables.

## Goals

1. Analyse any number of texts without the browser.
2. Give back tidy tables that join cleanly: documents, sentences, notes.
3. Give the same numbers on the command line, in R and in Python.
4. Make every run repeatable and checkable: same input, same bytes; version and input hashes recorded.
5. Add no burden to the web page, and no second copy of the rules to maintain.

Not goals: the optional AI layers (meaning model, entailment model), the pictures, anything that needs a network, and a hosted web API. A server would mean sending student texts somewhere, which the page has never done.

## Decisions

| Question | Decision | Why |
|---|---|---|
| Where do the rules live? | In `src/engine.js` only. A build step wraps it, with the word lists and the table shaping, into one file: `api/topic-emphasis.bundle.js`. | One engine. A port to R or Python would drift from the page within a release. |
| Where is a table shaped? | Once, in JavaScript (`api/core.js`). The wrappers only convert types. | Column names, order, rounding and missing values are then identical everywhere. |
| How does R run it? | The V8 package. | It embeds a JavaScript engine, so the user installs one R package and needs no Node.js. |
| How does Python run it? | mini-racer (embedded V8) when installed, else Node.js as one child process for the whole batch. | Works with no system dependency for most users, and still works where a wheel for mini-racer is missing. |
| What goes in? | Files, folders, CSV, JSON Lines, standard input; in R and Python, vectors and data frames with `doc_id` and `text`. | The Text Interchange Formats corpus shape is what readtext, quanteda and tidytext already produce. |
| What comes out? | Three tables, as CSV or JSON Lines, with a Frictionless `datapackage.json`; the notes also as SARIF 2.1.0. | CSV opens anywhere. The data package makes the columns self-describing. SARIF lets the notes flow into tools that already show analysis results on text. |
| What makes a run checkable? | `engine_version` and `text_sha256` in every document row; no dates, no random numbers. SHA-256 is computed inside the bundle. | The hash is then the same in all three languages, with no extra dependency. |
| What about texts that cannot be shared? | `--no-text` and `include_text = FALSE` drop every word of the corpus from the output. | Student writing is often under ethics restrictions. |
| How is it distributed? | From the GitHub repository: `git clone` for the command line, `remotes::install_github(subdir=)` for R, `pip install git+...#subdirectory=python` for Python. | No registry accounts are needed to start, and a tag pins a version. Publishing to npm, CRAN or PyPI can follow without changing the code. |
| What if an embedded engine lacks something? | The first run in continuous integration showed that the V8 inside R has no Unicode property tables, so `\p{L}` is a syntax error there. The build now writes those classes out as code point ranges from a file kept in the repository (`api/unicode-ranges.json`). | The bundle then needs only the core of the language. On 5,905 sentences the bundle and the page's own engine gave the same output. |
| How are versions kept in step? | `CITATION.cff` is the source. The build stamps `package.json`, `DESCRIPTION` and `_version.py`. | One number to change at a release. |

## Testing, efficiently

- **One set of expected output.** `tests/golden/input.jsonl` holds a few short invented texts chosen to raise many kinds of note and to include non-ASCII characters. `tests/golden/expected.json` is what the bundle gives for them. The Node, R and Python test suites all compare against that one file, so a difference between languages is a failing test.
- **Stale copies fail.** `tests/api.test.js` rebuilds the bundle in memory and compares it with the three copies on disk, and checks that the four version numbers agree.
- **A bare engine.** The bundle is run in an empty JavaScript context, with no Node.js or browser objects, which is what V8 in R and Python provide.
- **The command line as a user meets it.** The test runs the real tool on a temporary folder: sorted order, two runs byte for byte, CSV with quoted line breaks, standard input, SARIF structure, exit statuses for mistakes.
- **Continuous integration.** Three jobs beside the page's own: Node (two versions), Python (oldest and newest supported, with both engines), and R (`R CMD check`). The page is deployed when its own tests pass, so a failure in a wrapper cannot stop a fix to the page from going out.

## Layout

```
api/core.js                      the table shaping
api/topic-emphasis.bundle.js     built: lists + engine + core
cli/topic-emphasis.js            the command-line tool
package.json                     makes `topic-emphasis` installable with npm
r/topicemphasis/                 the R package
python/                          the Python package
tests/golden/                    shared cases
tests/api.test.js                Node tests
tools/build_api.py               builds the bundle, copies it, stamps versions
docs/researchers.md              the guide
docs/examples/                   runnable examples: shell, R, Python, Quarto
```

## Later, if there is demand

- Publish to npm, PyPI and CRAN or R-universe.
- A `--jobs` option to analyse in parallel. One document is independent of the next, so this is safe; it was left out because 1,000 texts of 500 words each took 13 seconds on one core when this was written.
- The optional word norms (concreteness, age of acquisition) as extra columns when the user supplies the files.
- A Parquet writer in the R and Python wrappers.
