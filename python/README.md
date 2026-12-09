# topic-emphasis

Counts and notes on the structure of prose, as tidy tables. This package runs the fixed rules of the
[Topic & Emphasis](https://benmarwick.github.io/topic-and-emphasis/) web page over any number of texts and returns
four tables: one row for each document, one for each sentence, one for each note, one for each content word.

Nothing leaves your computer, no model is involved, and the same text always gives the same rows.

```sh
pip install "topic-emphasis[embedded] @ git+https://github.com/benmarwick/topic-and-emphasis#subdirectory=python"
```

```python
import topic_emphasis as te

res = te.analyse({"a": "The data were collected in 2019. This shows a decline.",
                  "b": "Rents rose. However, moves fell, which may possibly suggest a link."})
print(res)                                   # <topic_emphasis.Result: 2 documents, 4 sentences, ... notes, engine 0.50.0>
res.documents[0]["flesch_reading_ease"]
frames = res.to_pandas()                     # needs pandas
res.write("results")                         # documents.csv, sentences.csv, notes.csv, terms.csv, datapackage.json
```

The `embedded` extra installs mini-racer, a JavaScript engine that runs inside Python. Without it the package uses
Node.js 18 or later, if it is on your path.

The full guide, with every column explained and the limits of the counts, is at
<https://github.com/benmarwick/topic-and-emphasis/blob/main/docs/researchers.md>.

The counts are descriptions and the notes are questions for a writer. Neither is a score.

MIT licence. The word lists inside the engine keep their own licences; see `data/README.md` in the repository.
