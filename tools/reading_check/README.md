# The reading check for Darwin's Introduction

The marking page for step 3 of `docs/ggtopicemphasis-vignette-plan.md`. You mark by hand the subject and main verb of every sentence in the Introduction, 1859 and 1872, and the counts of agreement with the rules go in the vignette.

1. `extract.py` takes the Introduction from Project Gutenberg's ebooks #1228 (1859) and #2009 (1872). It uses the GITenberg mirrors on GitHub, joins wrapped lines into paragraphs and writes `--` as an em dash.
2. `node cli/topic-emphasis.js analyse intro.jsonl --format json --quiet > intro_analysis.json` gives the rules' readings.
3. `build_data.py` splits each sentence into words, keeps one copy of each sentence that is the same in both editions, and finds the words the rules took as subject and main verb.
4. Then put the data in `template.html` at `__DATA__`.

The two editions have 95 sentences between them, 23 of which are word for word the same in both, so 72 sentences are marked. The page hides the rules' readings until every sentence is marked.
