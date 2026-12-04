# Plan: the meaning model, on equal terms

A plan to settle whether any small embedding model should replace all-MiniLM-L6-v2, the page's meaning model. Written on 3 December 2026 against version 0.54.2, after the author asked whether nothing newer could do better. Everything in it was fixed before any model was run on the fresh cases. It builds on the [embedding plan](embedding-model-plan.md) and its trials 8 and 10.

## Why again

- **Trial 8** set seven candidates beside MiniLM on nine sets of cases, each counted in a way that does not depend on any model's scale. Two candidates met its marks: bge-small-en-v1.5, and Qwen3-Embedding-0.6B, which is too slow for the page.
- **Trial 10** set bge-small-en-v1.5's five fixed lines again on tuning cases and tested them on held-out cases. It failed. But it judged the candidate against MiniLM at MiniLM's **hand-set** lines, chosen when the page was built. MiniLM did not have its lines chosen by the same rule on the same cases. That is the one place the earlier trials did not put the two models on equal terms.
- **Three newer small models** have appeared since trial 8 and have never been read: mdbr-leaf-mt, mxbai-embed-xsmall-v1 and granite-embedding-small-english-r2.

## The models

Every candidate has an open licence and an 8-bit file of 60 MB or less that the page's library can load. Its pooling and any prefix are taken from its own files: the pooling from `1_Pooling/config.json`, and a prefix only if `config_sentence_transformers.json` names a default prompt. Nothing about a model is tuned.

| Model | Size | Licence | Read before |
|---|---|---|---|
| all-MiniLM-L6-v2 (shipped) | 22M, 23 MB | Apache-2.0 | the baseline |
| **mdbr-leaf-mt** (MongoDB, November 2025) | 23M | Apache-2.0 | never |
| **mxbai-embed-xsmall-v1** (Mixedbread; MiniLM-L6 retrained with AnglE) | 24M, 24 MB | Apache-2.0 | never |
| **granite-embedding-small-english-r2** (IBM, August 2025; ModernBERT) | 47M | Apache-2.0 | never |
| bge-small-en-v1.5 | 33M, 34 MB | MIT | trials 8 and 10 |
| gte-small | 33M, 34 MB | MIT | trial 8 |
| e5-small-v2 | 33M, 34 MB | MIT | trial 8 |
| snowflake-arctic-embed-s | 33M, 34 MB | Apache-2.0 | trial 8 |
| all-MiniLM-L12-v2 | 33M, 34 MB | Apache-2.0 | trial 8 |

A model whose 8-bit file is over 60 MB, or has no ONNX file the page can load, is left out and the reason recorded. If one of the new models has only PyTorch weights, `tools/trials/export_embed.py` exports it and checks the export against PyTorch before it is read. Qwen3-Embedding-0.6B and EmbeddingGemma are left out on size, as trial 8 found.

## Stage 1: the nine sets, by rank

Every candidate reads trial 8's nine sets with `tools/trials/embed_trial.py`, unchanged: one text at a time on WebAssembly. MiniLM is read the same way, on the same computer, in the same run. The marks are trial 8's, as the author set them:

- **No loss:** on each of sets 1 to 8, no more than one item below MiniLM; on set 9, no lower.
- **A gain:** better by two items or more on three sets, and higher by .03 on set 9.

A candidate needs both to go on to stage 2. These cases have been read before by MiniLM and five of the candidates. Nothing is tuned on them, so they stay fair to every model, but they are not new. Stage 2 is where the decision is made.

## Stage 2: every model's lines chosen the same way

For each candidate that passes stage 1, `tools/trials/scale_trial.py` runs gate 4 with two changes, both fixed here:

1. **MiniLM's lines are chosen by the same rule.** For each of the five lines that decide what passes and what is held back (`MTWICE`, `MPARA`, `MPAIR`, `NLIMIN`, `BAR`), the rule is unchanged from trial 10: on the tuning cases alone, the middle of the widest run of best-scoring lines on a grid of 0.01. MiniLM's lines are chosen by it too, and the candidate is judged against MiniLM at those lines (`--against tuned`). MiniLM at its hand-set lines is reported beside them.
2. **A fresh held-out set.** Besides trial 10's held-out cases, both models read `tools/trials/fair_cases.json`. It was written for this trial by a writer that saw only `tools/trials/fair_cases_brief.md`, after this plan was committed, and checked by `tools/trials/fair_cases_check.js` before any model read it. It has the same shapes and counts as the held-out cases of trial 10: four subjects (claim, supporting, contradicting and unrelated paragraphs, and a faithful rewording), two drafts of 40 sentences with 8 restatements, 8 near pairs and 4 denials each, and 20 pairs of terms for one thing and 20 near pairs.

**The marks of stage 2** are trial 10's, now against MiniLM at its own tuned lines. They must hold on **both** held-out sets:

- On each of the five lines, the candidate at 8 bits lets through at most one fewer true item, and at most one more false alarm, than MiniLM.
- Across the five lines, it lets through at least as many true items as MiniLM.
- For Clutter, at most one more false alarm than MiniLM on the halves of the drafts with no restatement.
- The 16-bit file on WebGPU stays within 0.03 of full precision on the page's own check sentences. MiniLM meets this today.

**One read before the run.** On 3 December 2026, after `fair_cases.json` passed its check and before any candidate read it, a stand-in run read it once with MiniLM's own files, to check that `scale_trial.py` could read the new file. That run showed MiniLM's counts on the fresh set at its re-tuned lines. Nothing in this plan, the lines' rule, the marks or the cases was changed after it. The write-up should say so.

## The decision

A candidate replaces MiniLM only if it passes stage 1 and every mark of stage 2. If more than one does, the one with more true items and fewer false alarms in total on the fresh set is chosen, then the smaller file. If none does, MiniLM stays, and this trial says it won on equal terms. Either way it is written up as trial 25.

A change would then go through the page's usual steps: the five lines set in `src/ui.js` to the winner's tuned values, the two lines with no pass mark (`MVARC`, `MVTAU`) set by trial 10's rules, `MEANREF` taken from its full-precision file, and `tools/diff_engine.js` run on long texts. Nothing in the rule-based notes depends on the meaning model, so no note may change.

## What it does not show

The cases are invented, except BIOSSES in set 9, so they can fail a model and cannot prove one good. Small counts mean that a difference of one or two items can be chance. The trial says nothing about whether writers revise better with one model or another.

## Running it

On a computer that can download models, with Playwright and Chromium, from the top of the repository:

```sh
python3 tools/trials/fair_embed_trial.py --fetch          # downloads each candidate into model/trial/ (ignored by git)
python3 -m http.server 8768 &
python3 tools/trials/fair_embed_trial.py --stage 1 --biosses PATH/TO/biosses.json
python3 tools/trials/fair_embed_trial.py --stage 2
```

Stage 1 writes `docs/trials/results-fair-embed-stage1.json`, and one file per model under `docs/trials/fair-embed/`. Stage 2 runs only the models stage 1 passed, and writes `docs/trials/results-fair-embed-stage2.json`. BIOSSES (GPL-3.0) is kept outside the repository, as in trial 8.
