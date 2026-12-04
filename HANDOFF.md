# Handoff: trial 25, the meaning model on equal terms (3 December 2026)

A note for Claude Code on the author's MacBook, picking up from a cloud session. Delete this file before `fair-embed` is merged.

## Read first

- `docs/embedding-fair-trial-plan.md`: the plan. Its candidates, stages, rule for choosing lines, and marks were committed before the fresh set was written, and must not change. It records one read of the fresh set by a stand-in run with MiniLM's own files, before any candidate; the write-up must say so.
- `CLAUDE.md`: the project's standing rules.
- Trials 8 and 10 in `docs/trials/RESULTS.md`, which this trial builds on.

## What exists on this branch

- `tools/trials/fair_embed_trial.py`: fetches the candidates (`--fetch`) and runs the two stages (`--stage 1`, `--stage 2`). It starts its own server on port 8768.
- `tools/trials/scale_trial.py`: gate 4 of trial 10, now with `--against tuned` and `--fresh FILE`. Without them it behaves as it did for trial 10.
- `tools/trials/export_embed.py`: makes and checks ONNX files for a model that has none (likely needed for mdbr-leaf-mt).
- `tools/trials/fair_cases.json`: the fresh held-out set, written blind to `tools/trials/fair_cases_brief.md`, passing `tools/trials/fair_cases_check.js`.
- `tests/fair_embed.test.js`.

## What to do

1. Use a venv of its own, so the others are left alone. In the repository, after `git checkout fair-embed && git pull`:

   ```sh
   uv venv .venv-fe --python 3.12 && source .venv-fe/bin/activate
   uv pip install huggingface_hub playwright
   python -m playwright install chromium
   curl -s "https://datasets-server.huggingface.co/rows?dataset=tabilab/biosses&config=default&split=train&offset=0&length=100" -o ~/biosses.json
   python tools/trials/fair_embed_trial.py --fetch
   ```

   BIOSSES (GPL-3.0) stays outside the repository. Add `.venv-fe/` to `.gitignore` if it is not ignored already.
2. If `--fetch` finds no `onnx/model_quantized.onnx` for mdbr-leaf-mt, export it, and go on only if the record says `export_sound: true`:

   ```sh
   uv pip install torch transformers onnx onnxruntime onnxconverter-common
   python tools/trials/export_embed.py --model MongoDB/mdbr-leaf-mt --name mdbr-leaf-mt
   ```
3. Stage 1, then stage 2, once each, with nothing changed between them. `embed_trial.py` uses Chrome from `CHROME` if set, else Playwright's Chromium. Stage 2 needs WebGPU, which worked on this Mac in trial 10.

   ```sh
   python tools/trials/fair_embed_trial.py --stage 1 --biosses ~/biosses.json
   python tools/trials/fair_embed_trial.py --stage 2
   ```

   A model left out (no 8-bit file, over 60 MB, or a licence the page cannot ship) is recorded with its reason. That is not a failure of the run.
4. Write it up as trial 25 in `docs/trials/RESULTS.md`, in the style of trials 23 and 24: the idea, the models (with sources and revisions from the results files), the cases, the marks fixed beforehand, tables with any miss in bold, what it shows, what it does not show, and the decision. Report MiniLM's lines chosen by the same rule beside its hand-set ones (the results files hold both), whatever the decision. Add a test that checks the write-up's tables against the results files, as `tests/surprise_trial24.test.js` does.
5. If a candidate wins, do not change the page in this branch. Report it, and leave the change to the author's decision and a separate branch.
6. Commit the results files, `docs/trials/fair-embed/`, the write-up and the test to this branch and push. Never commit anything under `model/trial/`.
