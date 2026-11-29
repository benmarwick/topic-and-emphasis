"""Topic & Emphasis from Python. Run from the top of the repository:  python docs/examples/analyse_corpus.py

install once:  pip install "topic-emphasis[embedded,pandas] @ git+https://github.com/benmarwick/topic-and-emphasis#subdirectory=python"
"""
from collections import Counter
from pathlib import Path

import topic_emphasis as te

# 1. Read a folder of texts into a dictionary of identifier to text.
corpus = {p.stem: p.read_text(encoding="utf-8") for p in sorted(Path("docs/examples/corpus").glob("*.txt"))}

# 2. Analyse. Three tables come back, as lists of dictionaries.
res = te.analyse(corpus)
print(res)

# 3. One row for each document.
for d in res.documents:
    print(d["doc_id"], d["n_words"], d["words_per_sentence"], d["flesch_reading_ease"], d["passive_per_1000"], d["notes_total"])

# 4. Which lenses raise the most notes across the corpus?
print(Counter(n["lens_name"] for n in res.notes).most_common())

# 5. The sentences that make a reader wait longest for the main verb.
for s in sorted(res.sentences, key=lambda s: -(s["words_before_main_verb"] or 0))[:5]:
    print(s["doc_id"], s["sentence_id"], s["words_before_main_verb"], s["main_verb"], s["text"][:60])

# 6. With pandas: join notes to sentences by the two keys they share.
try:
    frames = res.to_pandas()
    both = frames["notes"].merge(frames["sentences"][["doc_id", "sentence_id", "n_words"]], on=["doc_id", "sentence_id"])
    print(both.groupby("lens_name")["n_words"].mean().round(1))
except ImportError:
    print("pandas is not installed: skipping the join")

# 7. Save the tables, with a description of every column and a hash of every input.
res.write("results-py")
print("engine", te.version(), "via", res.backend)
