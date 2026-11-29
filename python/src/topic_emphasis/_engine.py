"""Run the JavaScript bundle. Two ways, with the same result: an embedded V8 engine (mini-racer), or Node.js."""
from __future__ import annotations

import json
import os
import shutil
import subprocess
from pathlib import Path
from typing import Any, Optional

_JS = Path(__file__).parent / "js"
BUNDLE = _JS / "topic-emphasis.bundle.js"
RUNNER = _JS / "runner.js"


class EngineError(RuntimeError):
    """The JavaScript engine could not be started, or it failed."""


class _Embedded:
    """V8 inside the Python process. Needs the optional package mini-racer.

    A new engine is started for each call and closed when the call returns. Recent versions of mini-racer run the
    engine on a thread of its own, and an engine left open can keep Python from exiting.
    """

    name = "embedded"
    _WRAP = (
        "function __te(s){var q=JSON.parse(s);"
        "return JSON.stringify(q.op==='schema'?{fields:TopicEmphasis.fields,datapackage:TopicEmphasis.datapackage(q.options||{}),version:TopicEmphasis.version}"
        ":TopicEmphasis.batch(q.docs,q.options||{}));}"
    )

    def __init__(self) -> None:
        try:
            from py_mini_racer import MiniRacer  # type: ignore[import-not-found]
        except ImportError as e:  # pragma: no cover - depends on the environment
            raise EngineError('The embedded engine needs mini-racer: pip install "topic-emphasis[embedded]"') from e
        self._new = MiniRacer
        self._src = BUNDLE.read_text(encoding="utf-8")

    def call(self, request: dict) -> Any:
        ctx = self._new()
        try:
            ctx.eval(self._src)
            ctx.eval(self._WRAP)
            return json.loads(ctx.call("__te", json.dumps(request, ensure_ascii=False)))
        finally:
            close = getattr(ctx, "close", None)
            if callable(close):
                try:
                    close()
                except Exception:  # pragma: no cover - closing is best effort
                    pass
            del ctx


class _Node:
    """Node.js as a child process: one process for the whole batch."""

    name = "node"

    def __init__(self, node: Optional[str] = None) -> None:
        self._node = node or os.environ.get("TOPIC_EMPHASIS_NODE") or shutil.which("node")
        if not self._node:
            raise EngineError(
                "No JavaScript engine was found. Install Node.js 18 or later, "
                'or the embedded engine: pip install "topic-emphasis[embedded]"'
            )

    def call(self, request: dict) -> Any:
        p = subprocess.run(
            [self._node, str(RUNNER)],
            input=json.dumps(request, ensure_ascii=False).encode("utf-8"),
            capture_output=True,
            check=False,
        )
        if p.returncode != 0:
            raise EngineError("The engine failed: " + p.stderr.decode("utf-8", "replace")[:2000])
        return json.loads(p.stdout.decode("utf-8"))


_cache: dict = {}


def available() -> list:
    """The engines that can be used here, best first."""
    out = []
    try:
        import py_mini_racer  # type: ignore[import-not-found]  # noqa: F401

        out.append("embedded")
    except ImportError:
        pass
    if os.environ.get("TOPIC_EMPHASIS_NODE") or shutil.which("node"):
        out.append("node")
    return out


def get(backend: str = "auto"):
    """Return an engine: "auto" (embedded if installed, else Node.js), "embedded" or "node"."""
    if backend not in ("auto", "embedded", "node"):
        raise ValueError('backend must be "auto", "embedded" or "node"')
    if backend == "auto":
        found = available()
        if not found:
            raise EngineError(
                "No JavaScript engine was found. Install Node.js 18 or later, "
                'or the embedded engine: pip install "topic-emphasis[embedded]"'
            )
        backend = found[0]
    if backend not in _cache:
        _cache[backend] = _Embedded() if backend == "embedded" else _Node()
    return _cache[backend]
