"""The Python package against the shared cases in tests/golden: the same rows as the command-line tool and the R package."""
import json
from pathlib import Path

import pytest

import topic_emphasis as te

GOLD = Path(__file__).parent / "golden"
DOCS = [json.loads(line) for line in (GOLD / "input.jsonl").read_text(encoding="utf-8").splitlines() if line.strip()]
WANT = json.loads((GOLD / "expected.json").read_text(encoding="utf-8"))
BACKENDS = te.backends()


def test_an_engine_is_available():
    assert BACKENDS, "no JavaScript engine: install Node.js or mini-racer"


@pytest.mark.parametrize("backend", BACKENDS)
def test_same_rows_as_the_other_two_languages(backend):
    res = te.analyse(DOCS, backend=backend)
    assert res.engine_version == WANT["engine_version"] == te.version()
    for t in ("documents", "sentences", "notes", "terms"):
        assert getattr(res, t) == WANT[t], t


@pytest.mark.parametrize("backend", BACKENDS)
def test_the_same_text_gives_the_same_rows(backend):
    a, b = te.analyse(DOCS, backend=backend), te.analyse(DOCS, backend=backend)
    assert (a.documents, a.sentences, a.notes, a.terms) == (b.documents, b.sentences, b.notes, b.terms)


def test_ways_to_give_texts():
    one = te.analyse("The data were collected in 2019.")
    assert [d["doc_id"] for d in one.documents] == ["doc1"] and one.documents[0]["n_words"] == 6
    assert [d["doc_id"] for d in te.analyse(["One sentence here.", "Another one here."]).documents] == ["doc1", "doc2"]
    assert [d["doc_id"] for d in te.analyse({"x": "One sentence here.", "y": "Another one here."}).documents] == ["x", "y"]
    assert [d["doc_id"] for d in te.analyse([("p", "One sentence here."), ("q", "Another one here.")]).documents] == ["p", "q"]
    assert [d["doc_id"] for d in te.analyse(["One sentence here."], ids=[7]).documents] == ["7"]
    with pytest.raises(ValueError):
        te.analyse([("a", "One."), ("a", "Two.")])
    with pytest.raises(ValueError):
        te.analyse("One.", kind="poem")


def test_columns_follow_the_schema_and_text_can_be_left_out():
    res = te.analyse(DOCS)
    for t in ("documents", "sentences", "notes", "terms"):
        rows = getattr(res, t)
        assert rows and list(rows[0]) == res.columns(t), t
    bare = te.analyse(DOCS, include_text=False)
    assert "text" not in bare.sentences[0] and "marked_text" not in bare.notes[0]
    assert "word" not in bare.terms[0] and "term" not in bare.terms[0] and "word" not in bare.columns("terms")
    assert [{k: v for k, v in r.items() if k not in ("word", "term")} for r in res.terms] == bare.terms
    assert "text" not in bare.columns("sentences")
    assert bare.documents == res.documents


def test_hash_ties_a_row_to_its_text():
    import hashlib

    res = te.analyse(DOCS)
    for d, row in zip(DOCS, res.documents):
        assert row["text_sha256"] == hashlib.sha256(d["text"].encode("utf-8")).hexdigest()


def test_write(tmp_path):
    out = te.analyse(DOCS).write(tmp_path / "results")
    assert sorted(p.name for p in out.iterdir()) == ["datapackage.json", "documents.csv", "notes.csv", "sentences.csv", "terms.csv"]
    pkg = json.loads((out / "datapackage.json").read_text(encoding="utf-8"))
    assert [r["name"] for r in pkg["resources"]] == ["documents", "sentences", "notes", "terms"]
    head = (out / "documents.csv").read_text(encoding="utf-8").splitlines()[0].split(",")
    assert head == [f["name"] for f in pkg["resources"][0]["schema"]["fields"]]
    assert len((out / "documents.csv").read_text(encoding="utf-8").splitlines()) == len(DOCS) + 1


def test_pandas_if_installed():
    pd = pytest.importorskip("pandas")
    frames = te.analyse(DOCS).to_pandas()
    assert isinstance(frames["notes"], pd.DataFrame) and len(frames["documents"]) == len(DOCS)
    assert list(frames["sentences"].columns)[:3] == ["doc_id", "sentence_id", "paragraph_id"]
