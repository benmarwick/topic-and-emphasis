#!/bin/sh
# Topic & Emphasis on the command line. Run from the top of the repository:  sh docs/examples/analyse.sh
set -e
TE="node cli/topic-emphasis.js"

# 1. A folder of texts in, three CSV files and a datapackage.json out.
$TE analyse docs/examples/corpus --out results

# 2. One table on standard output, to pipe onward. Here: the five longest waits for a main verb.
$TE analyse docs/examples/corpus --table sentences --format jsonl --quiet |
  node -e 'const rows=require("fs").readFileSync(0,"utf8").trim().split("\n").map(JSON.parse);
           rows.sort((a,b)=>(b.words_before_main_verb||0)-(a.words_before_main_verb||0));
           rows.slice(0,5).forEach(r=>console.log(r.words_before_main_verb, r.doc_id, r.text.slice(0,60)));'

# 3. The notes as SARIF 2.1.0, for tools that read the results of a static analysis.
$TE analyse docs/examples/corpus --format sarif --quiet > results/notes.sarif

# 4. Without the words of the texts, for a corpus you may not share.
$TE analyse docs/examples/corpus --no-text --out results-no-text --quiet

# 5. What every column means.
$TE schema > results/schema.json
echo "done: see results/"
