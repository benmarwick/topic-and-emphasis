"""Topic & Emphasis for corpus research.

Runs the same fixed rules as the web page https://benmarwick.github.io/topic-and-emphasis/ over any number of texts
and returns three tidy tables: one row for each document, one for each sentence, one for each note.
Nothing leaves your computer, no model is involved, and the same text always gives the same rows.

    >>> import topic_emphasis as te
    >>> res = te.analyse({"a": "The data were collected in 2019. This shows a decline.", "b": "Rents rose."})
    >>> len(res.documents), res.documents[0]["doc_id"]
    (2, 'a')
    >>> sorted(res.to_pandas())            # needs pandas   # doctest: +SKIP
    ['documents', 'notes', 'sentences']
"""
from __future__ import annotations

import csv
import io
import json
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, Iterable, List, Mapping, Optional, Tuple, Union

from . import _engine
from ._engine import EngineError
from ._version import __version__

__all__ = ["analyse", "analyze", "schema", "version", "backends", "Result", "EngineError", "__version__"]

Texts = Union[str, Mapping[str, str], Iterable[Any]]
TABLES = ("documents", "sentences", "notes", "terms")


def _corpus(texts: Texts, ids: Optional[Iterable[Any]]) -> List[Dict[str, str]]:
    """Turn what the caller gave into [{doc_id, text}], in the order given."""
    if isinstance(texts, str):
        pairs: List[Tuple[Any, Any]] = [(None, texts)]
    elif isinstance(texts, Mapping):
        pairs = list(texts.items())
    elif hasattr(texts, "columns") and "text" in getattr(texts, "columns"):  # a pandas or polars data frame with doc_id and text (a TIF corpus)
        cols = list(texts.columns)
        tx = list(texts["text"])
        pairs = list(zip(list(texts["doc_id"]) if "doc_id" in cols else [None] * len(tx), tx))
    else:
        pairs = []
        for x in texts:
            if isinstance(x, str):
                pairs.append((None, x))
            elif isinstance(x, Mapping):
                pairs.append((x.get("doc_id"), x["text"]))
            else:
                a, b = x
                pairs.append((a, b))
    if ids is not None:
        ids = list(ids)
        if len(ids) != len(pairs):
            raise ValueError(f"{len(ids)} ids for {len(pairs)} texts")
        pairs = [(i, t) for i, (_, t) in zip(ids, pairs)]
    docs = [{"doc_id": f"doc{n + 1}" if i is None else str(i), "text": "" if t is None else str(t)} for n, (i, t) in enumerate(pairs)]
    seen: set = set()
    for d in docs:
        if d["doc_id"] in seen:
            raise ValueError(f'two documents share the identifier "{d["doc_id"]}"')
        seen.add(d["doc_id"])
    return docs


@dataclass
class Result:
    """Four tables as lists of dictionaries, in a fixed column order."""

    documents: List[Dict[str, Any]]
    sentences: List[Dict[str, Any]]
    notes: List[Dict[str, Any]]
    engine_version: str
    include_text: bool = True
    backend: str = field(default="", repr=False)
    terms: List[Dict[str, Any]] = field(default_factory=list)

    def __repr__(self) -> str:
        return (f"<topic_emphasis.Result: {len(self.documents)} documents, {len(self.sentences)} sentences, "
                f"{len(self.notes)} notes, {len(self.terms)} terms, engine {self.engine_version}>")

    def columns(self, table: str) -> List[str]:
        """The column names of a table, in order."""
        return [f["name"] for f in schema(include_text=self.include_text)["resources"][TABLES.index(table)]["schema"]["fields"]]

    def to_pandas(self) -> Dict[str, Any]:
        """The four tables as pandas data frames (needs pandas)."""
        import pandas as pd

        return {t: pd.DataFrame(getattr(self, t), columns=self.columns(t)) for t in TABLES}

    def to_polars(self) -> Dict[str, Any]:
        """The four tables as polars data frames (needs polars)."""
        import polars as pl

        return {t: pl.DataFrame(getattr(self, t), schema=self.columns(t), infer_schema_length=None) for t in TABLES}

    def to_csv(self, table: str) -> str:
        """One table as CSV text, the same bytes as the command-line tool writes."""
        cols = self.columns(table)

        def cell(v: Any) -> str:
            if v is None:
                return ""
            if isinstance(v, bool):
                return "true" if v else "false"
            s = str(v)
            return '"' + s.replace('"', '""') + '"' if any(c in s for c in '",\n\r') else s

        return ",".join(cols) + "\n" + "".join(",".join(cell(r.get(c)) for c in cols) + "\n" for r in getattr(self, table))

    def write(self, directory: Union[str, Path]) -> Path:
        """Write documents.csv, sentences.csv, notes.csv, terms.csv and a datapackage.json that describes them."""
        d = Path(directory)
        d.mkdir(parents=True, exist_ok=True)
        for t in TABLES:
            with open(d / f"{t}.csv", "w", encoding="utf-8", newline="") as fh:  # newline="" keeps line ends as written; Path.write_text takes it only from Python 3.10
                fh.write(self.to_csv(t))
        pkg = schema(include_text=self.include_text)
        pkg["inputs"] = [{"doc_id": r["doc_id"], "sha256": r["text_sha256"]} for r in self.documents]
        (d / "datapackage.json").write_text(json.dumps(pkg, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        return d


def analyse(
    texts: Texts,
    ids: Optional[Iterable[Any]] = None,
    *,
    claim: Optional[str] = None,
    kind: Optional[str] = None,
    include_text: bool = True,
    backend: str = "auto",
) -> Result:
    """Analyse one text or many.

    texts         a string; a list of strings; a dict of identifier to text; an iterable of (identifier, text) pairs or
                  of dicts with "doc_id" and "text"; or a data frame with the columns doc_id and text
    ids           identifiers, if texts does not carry them. Default: doc1, doc2, ...
    claim         the central claim, for the Claim tracer notes (applied to every document)
    kind          "abstract", "intro" or "paper": the kind of text, so that missing moves are noted
    include_text  False leaves the words of the texts out of the tables
    backend       "auto", "embedded" (mini-racer) or "node" (Node.js)
    """
    if kind not in (None, "", "abstract", "intro", "paper"):
        raise ValueError('kind must be "abstract", "intro" or "paper"')
    docs = _corpus(texts, ids)
    eng = _engine.get(backend)
    out = eng.call({"op": "batch", "docs": docs, "options": {"claim": claim or "", "kind": kind or "", "include_text": bool(include_text)}})
    return Result(out["documents"], out["sentences"], out["notes"], out["engine_version"], bool(include_text), eng.name, out["terms"])


analyze = analyse


def schema(*, include_text: bool = True, backend: str = "auto") -> Dict[str, Any]:
    """The columns of every table, as a Frictionless Data Package descriptor."""
    key = (include_text,)
    if key not in _schema_cache:
        _schema_cache[key] = _engine.get(backend).call({"op": "schema", "options": {"include_text": include_text}})["datapackage"]
    return json.loads(json.dumps(_schema_cache[key]))


_schema_cache: dict = {}


def version() -> str:
    """The version of the rule engine inside this package."""
    return __version__


def backends() -> List[str]:
    """The JavaScript engines that can be used here, best first."""
    return _engine.available()
