# Running the model trials on your own computer

The trials in [RESULTS.md](RESULTS.md) were run where Hugging Face could not be reached, so three kinds of model were never tried: a long-window entailment model, LettuceDetect, and a larger embedding model. This page is the handover for trying them on a computer that can download them. All three have since been run, and a small generative model as well: see trials 4 to 7 in RESULTS.md.

## What you need

- Node.js 18 or later, and Python 3.9 or later
- Playwright with its Chromium: `pip install playwright`, then `playwright install chromium`
- The Hugging Face command-line tool, `hf`, to download models (`brew install hf`, or `pip install -U huggingface_hub`)
- For a model that runs on WebGPU (`label_trial.py`): nothing more. The script starts the full Chromium that Playwright installs, which has a graphics adapter; the headless shell that `run_trials.py` uses has none.
- For LettuceDetect in Python (`restate_trial.py`): `pip install lettucedetect`, which brings PyTorch. Keep it in an environment of its own, outside the repository.

## First, reproduce what is published

```sh
git clone https://github.com/benmarwick/topic-and-emphasis
cd topic-and-emphasis
python3 -m http.server 8767 &          # the page, served from the repository
python3 tools/trials/run_trials.py --only link --out /tmp/check.json
```

The numbers printed should match `docs/trials/results.json`. If they do, the setup is sound. Trial 3 also needs the PubMed RCT sentences: `git clone --depth 1 https://github.com/Franck-Dernoncourt/pubmed-rct` somewhere outside the repository, then pass `--pubmed /path/to/pubmed-rct/PubMed_20k_RCT`.

## Where a trial model goes

Put each one in `model/trial/NAME/`. That folder is ignored by git, so a model on trial cannot be committed or deployed by accident. The page loads models with Transformers.js 3.8.1 (`model/lib-next`) from local files only, and expects the usual layout:

```
model/trial/NAME/config.json
model/trial/NAME/tokenizer.json            (and the other tokenizer files)
model/trial/NAME/onnx/model_quantized.onnx     for --nli-dtype q8 or --embed-dtype q8
model/trial/NAME/onnx/model_fp16.onnx          for fp16;  onnx/model.onnx for fp32
```

```sh
hf download OWNER/REPO --local-dir model/trial/NAME
```

Look at the repository's file list first. Many hold several versions of the weights, and only one is needed.

## What runs as it stands

| Trial | Command | Works for |
|---|---|---|
| 2: a claim against a paragraph and a long section | `python3 tools/trials/run_trials.py --only nli --nli-model trial/NAME --out docs/trials/results-NAME.json` | Any sequence-classification model whose labels begin "ent", "con", "neu". If the 8-bit file gives nonsense, try `--nli-dtype fp16` or `fp32`: 8-bit ModernBERT exports are reported to be fragile. |
| 1: fresh starts and late links | `python3 tools/trials/run_trials.py --only link --embed-model trial/NAME --embed-pooling mean --out docs/trials/results-NAME.json` | An embedding model that works through the feature-extraction pipeline with mean or CLS pooling and no prefix on its input (`--embed-pooling cls` for the BGE and Arctic families). |
| 3: the label of a sentence | add `--only moves --pubmed PATH` to either | the same models |
| 5: EmbeddingGemma on trial 1 | `python3 tools/trials/run_trials.py --only link --embed-model trial/NAME --embed-dtype q8 --embed-output sentence_embedding --embed-prefix "task: sentence similarity \| query: " --margin-rule first-set --out docs/trials/results-NAME-q8.json` | A model that gives its sentence embedding as an output of its own and wants a prefix on its input. `--margin-rule first-set` chooses the margin on the first set of pairs alone, since 0.19 belongs to the shipped model's scale. |
| 6: a restatement against its source, in Python | `python tools/trials/restate_trial.py --model model/trial/NAME --out docs/trials/results-NAME.json` | LettuceDetect, with its authors' package. |
| 6: the same in the page | `python3 tools/trials/restate_page.py --model trial/NAME --dtype q8,fp16,fp32 --reference docs/trials/results-NAME.json --out docs/trials/results-NAME-page.json` | A token-classification model with ONNX files in `model/trial/NAME/onnx/`. LettuceDetect is published without them: `python tools/trials/prepare_models.py export --model model/trial/NAME` writes them. |
| 8: another meaning model beside the shipped one | `python3 tools/trials/embed_trial.py --model trial/NAME --pooling mean --baseline docs/trials/results-embed-all-MiniLM-L6-v2-one-at-a-time.json --serve yes --biosses PATH/rows.json --out docs/trials/results-embed-NAME.json`, with the server on port 8768 | Any embedding model the page's library can read, by the mean, the first token, the last token or an output of its own, with or without a prefix. The [plan](../embedding-model-plan.md) has the sets and the marks. |
| 10: resetting the fixed lines and checking 16-bit WebGPU (gate 4) | `python3 tools/trials/scale_trial.py --model trial/NAME --pooling cls --out docs/trials/results-scale-NAME.json`, with the server on port 8768 | An embedding model with `onnx/model_quantized.onnx`, `onnx/model_fp16.onnx` and `onnx/model.onnx` in `model/trial/NAME/`. Starts the full Chromium for WebGPU. |
| 11: the cues of the Toulmin layout | `node tools/trials/toulmin_stage1_trial.js --cues tools/trials/toulmin_stage1_cues_trial11.js --out FILE` | The cue code of stage 1 as trial 11 ran it, from a kept copy, on the diagrams of `toulmin_stage1_cases.json`. Needs Node and nothing else. Without `--cues` the script reads the cue code out of `src/ui.js` as it is now. It will not write over a results file that is already there. The diagrams were written from `toulmin_stage1_brief.md` by a writer that had not seen the cues, and they are spent, because the cues were then reworked in the light of the result. |
| 12: the reworked cues on a second set | `node tools/trials/toulmin_stage1_trial.js --cues tools/trials/toulmin_stage1_cues_trial12.js --cases tools/trials/toulmin_stage1_cases_2.json --out FILE` | The cue code as trial 12 ran it, on the 34 diagrams of the second set. Add `--diagrams tools/trials/toulmin_stage1_cases.json` for the record of tuning on the first set, and give `toulmin_stage1_cues_trial11.js` to `--cues` for the cues of trial 11 on the second set. The second set was written from `toulmin_stage1_brief_2.md`, and it is spent too. |
| 13: the meaning model on the Toulmin layout | `python3 tools/trials/toulmin_stage2_trial.py --set tuning --out FILE`, then the same with `--set heldout --from-tuning` and the tuning file. `python3 tools/trials/toulmin_stage2_blind.py run --set 1 --out FILE`, and the same with `--set 2` | The shipped meaning model in the page, with Playwright. The first script is the earlier run on constructed cases (`toulmin_stage2_cases.json`), and `--modes q8,q8_single,fp16,fp16_single` gives the effect of the batch. The second runs the formulas of that run, unchanged, on the two sets of diagrams. It checks its own sha256 against `toulmin_stage2_marks.json` and will not write over a results file, so the two records in `docs/trials/` are run again only under another name. `node tools/trials/toulmin_stage2_check_cases.js` checks the constructed cases by rule. |
| 7: a generative model limited to a label | `python3 tools/trials/label_trial.py toulmin --persuade PATH --split test --variant NAME --out docs/trials/results-NAME-toulmin.json`, and the same with `nli`, `restate` or `moves` | A text-generation model that the page's library can load on WebGPU. The file of Qwen3-1.7B has to be repacked first, or the library aborts: `python tools/trials/prepare_models.py repack --src model/trial/Qwen3-1.7B --dst model/trial/Qwen3-1.7B-ext`. The scores of the five prompts are gathered by `prepare_models.py prompts`. |

With `--embed-model`, the model takes the place of the page's own before the meaning model is switched on, so every view of the page uses it. Swapping in `all-MiniLM-L6-v2` this way gives exactly the published numbers, which is how the swap was checked.

## What still has to be written

| Model | Why the harness does not run it yet | What to write |
|---|---|---|
| "Said twice" pairs with another embedding model | Written since, as sets 1 and 2 of trial 8 (`tools/trials/embed_trial.py`). The page's line between close and not (0.72) belongs to MiniLM's scale, so the count there is of planted pairs among the closest. | Nothing more for this. |
| The later gates of the language-model trial | `run_llm_trials.py` stops an answer at 6,000 tokens unless told otherwise. In trial 9 a model that thinks ran out twice before it answered. | Give `--max-tokens` a higher figure, or switch the model's thinking off, and say which. A higher figure is no cure: the second reading of job 1 allowed 16,000 tokens and one answer still ran out. |

## Pass marks

Set before any of these models was run, and not to be moved afterwards.

| Model | Pass mark | Result |
|---|---|---|
| A long-window entailment model | Whole paragraph: at least 6 of 8 supports, 6 of 8 contradictions, 7 of 8 unrelated. The same on the long section. | Trial 4: missed by ModernBERT-base-nli. |
| LettuceDetect | Flags at least 6 of 8 contradicting restatements and at most 1 of 8 faithful ones. | Trial 6: met as written. It flags half of the faithful rewordings, which the mark did not test. |
| A larger embedding model | On the second set of link pairs: at least 5 of 7 late links, at most 1 of 7 false alarms, at least 5 of 6 fresh starts. | Trial 5: missed by EmbeddingGemma. |
| A classifier of argument parts (from the [plan for Toulmin feedback](../toulmin-feedback-plan.md)) | Macro-F1 of at least .70 on PERSUADE essays it has not seen, with counterclaim and rebuttal at .60 or better, in a download of 60 MB or less; and .60 on 200 hand-labelled sentences of student research writing. | Trial 7: missed by Qwen3-1.7B on the first. The second cannot be run until such sentences are labelled. |

A model that passes has earned a look at its size, its licence and its speed in a browser. It has not yet earned a place in the page.

## Recording a result

1. Keep each run's file: `docs/trials/results-NAME.json`.
2. Add a section to `RESULTS.md` with the table, what it shows, and the decision. Say which file of the model was used, its size, and where it came from.
3. A failed trial is written up the same way as a passed one.
4. Add a block to `tests/trials.test.js` that checks the new section against its results files.
5. Do not change the page on the strength of a trial until the result is written down and agreed.
6. Never commit anything under `model/trial/`.
7. Keep the texts of a corpus outside the repository. A results file has ids, labels and counts.

## Corpora used, and where they are

| Corpus | For | Where | Licence |
|---|---|---|---|
| PERSUADE 2.0 (Crossley et al. 2024) | Trial 7: the role of a passage in a school essay | The Google Drive links in the README of `github.com/scrosseye/persuade_corpus_2.0`. The test file is a zip with a password, which the README gives. | CC BY 4.0, by that README |
| SKILL-IR-Discourse (Wolska et al. 2026) | Trial 7: the role of a sentence in a research article | `doi.org/10.5281/zenodo.17380680`, one zip of 8 MB | CC BY 4.0 |
| BIOSSES (Soğancıoğlu, Öztürk and Özgür 2017) | Trial 8: closeness as five experts marked it | The dataset `tabilab/biosses` on Hugging Face, 100 rows | GPL-3.0 |
| PubMed 200k RCT, the 20k files (Dernoncourt and Lee 2017) | Trial 3 | `github.com/Franck-Dernoncourt/pubmed-rct`, folder `PubMed_20k_RCT` | None stated in the repository |

## Trials of a generative model

A separate plan asks what a language model run in the browser could add if it were held to picking and labelling, ranks eight jobs for it, and sets the cases, the gates and the pass marks: [local-llm-plan.md](../local-llm-plan.md). Its runner, `tools/trials/run_llm_trials.py`, is written for jobs 1 to 3 on their constructed cases (`tools/trials/llm_cases.json`), with the prompts in `tools/trials/prompts/`. It talks to a model served on this computer in the OpenAI chat format, so it needs a local model server (LM Studio, Ollama or the llama.cpp server) in place of the files under `model/trial/`, and Node for the page's rule engine. Nothing else is installed, and no text leaves the computer.

```sh
python3 tools/trials/run_llm_trials.py --server http://127.0.0.1:1234/v1 --model NAME-AS-SERVED --name NAME --set tuning --out /tmp/tuning.json
python3 tools/trials/run_llm_trials.py --server http://127.0.0.1:1234/v1 --model NAME-AS-SERVED --name NAME --set heldout \
    --weights FOLDER-OF-THE-MODEL --source WHERE-IT-CAME-FROM --licence ITS-LICENCE --out docs/trials/results-llm-NAME.json
```

Change a prompt on the tuning set only, and read the held-out set once. Still to write: the cases for job 5, and arm C. The sheets for the two labellers of each natural set are drawn by `tools/trials/label_sheets.py draw`, which puts them in a folder outside the repository, and [LABELLING.md](LABELLING.md) says how to fill them in and what the author has to settle first. `label_sheets.py agree` counts how far the two agree. The runner has arm D (`--arms A,B,D`: three sampled runs and the checks), which belongs to the third gate and has not been run.

## Job 9: coreference, route E

The cases are in `tools/trials/coref_cases.json`, and `tools/trials/coref_trial.py` runs an encoder made for coreference on them. On the trial computer, in the repository:

```sh
python3 -m venv .venv-coref && source .venv-coref/bin/activate      # Python 3.11 to 3.13
pip install "fastcoref @ git+https://github.com/shon-otmazgin/fastcoref"
python -m spacy download en_core_web_sm
python tools/trials/coref_trial.py --backend fcoref --set tuning  --dump docs/trials/coref-clusters-f-coref-tuning.json
python tools/trials/coref_trial.py --backend fcoref --set heldout --dump docs/trials/coref-clusters-f-coref-heldout.json --out docs/trials/results-coref-f-coref.json
```

`--backend lingmess` runs the larger model of the same package the same way. The mark is on the held-out set: the planted pronoun right in at least 9 of 12. `.venv-coref/` and `.venv-dm/` are ignored by git.

## Job 9: a decision model, route S, gate 0

The plan is [decision-model-plan.md](../decision-model-plan.md). Gate 0 asks Qwen3.5 as it comes, with no training, and reads the letters' probabilities from one pass. On the trial computer, in the repository, in a new Terminal tab:

```sh
uv venv --python 3.12 .venv-dm
source .venv-dm/bin/activate
uv pip install torch accelerate "transformers @ git+https://github.com/huggingface/transformers"
git clone https://github.com/amir-zeldes/gum model/trial/gum
git -C model/trial/gum checkout 1d999e5a0327ecb83015007774f6a9be23ecbc41
for m in Qwen3.5-0.8B Qwen3.5-2B Qwen3.5-4B; do
  python tools/trials/decision_trial.py --set t1-tuning --backend hf --model Qwen/$m --chat --out docs/trials/results-decision-$m-t1-tuning.json
done
```

Then, once each and with nothing changed, `--set t1`, `--set t2` and `--set t3 --gum model/trial/gum`, with `--out docs/trials/results-decision-NAME-SET.json` and `--save docs/trials/decision-probs-NAME-SET.json`. `--chat` is fixed for these models before any run: they are the instruct models, and the chat template is read with thinking off. `model/trial/` is ignored by git, so the GUM folder stays out of the repository. `--limit 20` times a run on 20 items first.

## Job 9: a decision model, route S, training

In `.venv-dm`, in the repository:

```sh
uv pip install peft pandas pyarrow
hf download allenai/winogrande --repo-type dataset --revision refs/convert/parquet --include "winogrande_l/*" --local-dir model/trial/winogrande
python tools/trials/decision_items.py train --no-gum --gum model/trial/gum --gap model/trial/gap --out model/trial/decision-data-gap
python tools/trials/decision_items.py train --no-gum --gum model/trial/gum --gap model/trial/gap --winogrande $(find model/trial/winogrande -name "*.parquet" | sort) --out model/trial/decision-data-gap-wg
python tools/trials/decision_items.py train --gum model/trial/gum --gap model/trial/gap --winogrande $(find model/trial/winogrande -name "*.parquet" | sort) --out model/trial/decision-data-all
python tools/trials/decision_train.py --model Qwen/Qwen3.5-0.8B --data model/trial/decision-data-gap --limit 500 --name timing-0.8B
```

The last line is a timing run on 500 questions. It keeps no adapter and prints how long the whole run would take. Then train each mix, and read each adapter on the common development questions:

```sh
for D in gap gap-wg all; do python tools/trials/decision_train.py --model Qwen/Qwen3.5-0.8B --data model/trial/decision-data-$D --name 0.8B-$D; done
```

The files are found inline, not through a variable, because zsh, the Mac's shell, does not split a variable into several file names. WinoGrande's `winogrande_l` has 10,234 training questions. For a long run, put `caffeinate -i` before the command, so that the Mac does not sleep until it ends. A first run of Qwen3.5-4B in float32 slowed from about 5 seconds to 5 or 10 minutes an update after 130 updates, most likely when the Mac ran short of memory. It was stopped at update 200, after 10 hours, and is not used. Train 4B with `--dtype bfloat16`; the trainer prints the graphics memory in use every 10 updates. The mixes are GAP alone; GAP and WinoGrande; and GAP, WinoGrande and GUM's CC BY genres. `model/trial/` is ignored by git, so the data and adapters stay out of the repository; the records of the runs go to `docs/trials/train-decision-*.json`.

## The link model (docs/link-model-plan.md)

A venv of its own, so that `.venv-dm` is left as it is. In the repository, after `git pull`:

```sh
uv venv .venv-st --python 3.12
source .venv-st/bin/activate
uv pip install sentence-transformers
python tools/trials/link_trial.py --set selfcheck --out docs/trials/results-link-start-selfcheck.json
python tools/trials/link_trial.py --set parity --out docs/trials/results-link-start-parity.json
python tools/trials/link_pairs.py pairs --gum model/trial/gum --out model/trial/link-data
python tools/trials/link_train.py --data model/trial/link-data --gum model/trial/gum --arm L1 --limit 64 --name smoke
```

The first two lines of Python are gates 1 and 2 of the plan's checks: the start model against the page's own self-check, and the copy of the page's rule against the page's own kinds on trial 1's pairs. Each prints `"within": true` or `"passes": true` when it passes. The pair builder prints its counts, which should be those in the plan. The last line is a short run on two batches, to check the setup; its record goes to `model/trial/`, and nothing is kept. If all of that works, train the two arms:

```sh
caffeinate -i python tools/trials/link_train.py --data model/trial/link-data --gum model/trial/gum --arm L1 --name L1
caffeinate -i python tools/trials/link_train.py --data model/trial/link-data --gum model/trial/gum --arm L2 --name L2
```

Each prints, after each pass, how many development openings it reads right, and at the end whether the stop rule is met. Each writes `docs/trials/train-link-NAME.json`, and the model it keeps goes to `model/trial/link-models/NAME`. Nothing is read on the held-out sets until those two records have been looked at.

## Licences to check before anything is bundled

The repository is MIT, and each model it ships must allow redistribution. EmbeddingGemma is under Google's Gemma terms, which are not an open-source licence. Read a model's licence on its Hugging Face page before proposing to ship it, and record it in the write-up.

## The reading still to do

- SciARK is the corpus of Fergadis et al. (2021), sentences of research abstracts labelled as claim or evidence. The number given for it here before, arXiv 2611.27722, belongs to another paper (Korkmaz and del Rio Chanona 2026, on reasoning models and scientific argument), which does not mention it. Neither has been tried. See the [plan for Toulmin feedback](../toulmin-feedback-plan.md).
- Fine-tuned versions of the Ettin encoders for embedding or entailment, at the 17- and 32-million-parameter sizes.
- Other long-window entailment and zero-shot models with ONNX files, such as the ModernBERT zero-shot and NLI models on Hugging Face.
- Small coreference models that could back the Pointer ledger.
- What people who run small encoders in browsers report: Hugging Face forums, the Transformers.js issue tracker, and discussion threads. The last search covered publications and model cards only.
