# Topic & Emphasis: notes for Claude Code

A single-page web app that marks a pasted draft with rule-based notes so that students revise their own writing (after Gopen & Swan 1990). Live at https://benmarwick.github.io/topic-and-emphasis/. Author and copyright holder: Ben Marwick. MIT.

## Layout

- `src/engine.js` the rule engine (`E`). `src/ui.js` the interface. `src/head.html` the CSS. `src/body.html` the markup.
- `build.py` builds `index.html` from `src/`. CI fails if the committed `index.html` is not the built page.
- `api/core.js` + `tools/build_api.py` build `api/topic-emphasis.bundle.js`, which the command-line tool (`cli/`), the R package (`r/topicemphasis`) and the Python package (`python/`) all run. Copies live in the two packages; `tests/golden` is the shared expected output.
- `mcp/` the MCP server. `mcp/export_guide.py` writes `mcp/guide.json` from the built page.
- `model/` the two optional models and Transformers.js. `model/trial/` is for models on trial and is ignored by git.
- `data/` third-party lists and norms, each with its own licence (`data/README.md`).
- `tests/*.js` plain Node scripts, no dependencies. `tools/trials/` trials of the optional models; `docs/trials/` their results.

## Rules that hold

- The core feedback is deterministic and rule-based. The same text gives the same notes.
- Optional layers (the meaning model, the entailment model, word norms, optional lists, reference ranges) are labelled, opt-in, and counts or pictures only. They never create a note and never change the revision receipt.
- A rule change that alters notes must be tested and reported: what changed, how many, and whether each change is right. `node tools/diff_engine.js BEFORE.js [texts...]` lists every note that went or came and every sentence read differently. The built-in texts are short, so add long texts of your own.
- A model, mark or threshold ships only after it passes a written test on cases it was not tuned on. Failed trials are written up in `docs/trials/RESULTS.md`.
- Be plain about working values: say when a threshold is this page's own and not a published norm.
- Citations: prefer books and journal articles to blog posts. Check every citation. Never invent a DOI; list a source without one if it cannot be confirmed.
- Do not reproduce passages from in-copyright books or articles. Counts and statistics only.
- Openly licensed texts (CC BY and the like) may ship whole, with the credit their licence asks for: the authors, the source and the licence, as `data/corpora/` and `?lay_summaries` do.
- The NRC VAD Lexicon must never be in the repository (`tests/vad.test.js` fails if it is).
- Every control has a tooltip. Every lens set keeps its question header.
- The CHANGELOG is the only history. The README carries no release notes.
- Do not commit model files, or anything under `model/trial/`, unless asked.

## Build and test

```sh
python3 build.py                                   # index.html
python3 mcp/export_guide.py                        # mcp/guide.json (needs Playwright and Chrome; set CHROME if it is not found)
python3 tools/build_api.py                         # the bundle and its copies, and the version stamps
node tools/sync_figures.js                         # every stated figure is the one the build counts (--write puts the README's in)
for t in tests/*.js; do node "$t" || break; done   # all must pass
(cd python && PYTHONPATH=src python3 -m pytest -q)
```

If a rule changes what the tables hold, regenerate the shared cases:
`node cli/topic-emphasis.js analyse tests/golden/input.jsonl --format json --quiet > tests/golden/expected.json && python3 tools/build_api.py`

## Releasing

`CITATION.cff` holds the version. Bump it, run `python3 build.py`, `tools/build_api.py` and `node tools/sync_figures.js --write` (which puts the version into the two citation strings of the README), regenerate the shared cases and `node tools/page_pictures.js > r/ggtopicemphasis/tests/testthat/golden/page_pictures.json` (it names the version), and add an entry at the top of `CHANGELOG.md`. Commit, push to `main`, and check that every CI job passes.

## Writing in the page and the docs

Plain words, short sentences. A note is a question for the writer. A count says what it counts and what it cannot tell. Nothing is called a score.

One exception, by the author's choice: the ggtopicemphasis case study, `vignettes/articles/darwin.Rmd`, is written as a journal article and keeps its academic register and its statistics. Every number in it is still computed, not typed. Every other document keeps the rules above.
