# Running the model trials on your own computer

The trials in [RESULTS.md](RESULTS.md) were run where Hugging Face could not be reached, so three kinds of model were never tried: a long-window entailment model, LettuceDetect, and a larger embedding model. This page is the handover for trying them on a computer that can download them. The first has since been run: ModernBERT-base-nli failed its pass marks (trial 4 in RESULTS.md).

## What you need

- Node.js 18 or later, and Python 3.9 or later
- Playwright with its Chromium: `pip install playwright`, then `playwright install chromium`
- The Hugging Face command-line tool, `hf`, to download models (`brew install hf`, or `pip install -U huggingface_hub`)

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

With `--embed-model`, the model takes the place of the page's own before the meaning model is switched on, so every view of the page uses it. Swapping in `all-MiniLM-L6-v2` this way gives exactly the published numbers, which is how the swap was checked.

## What still has to be written

| Model | Why the harness does not run it yet | What to write |
|---|---|---|
| EmbeddingGemma | Its embedding is the model's `sentence_embedding` output, after two dense layers, and it expects a task prefix on every input ("task: sentence similarity \| query: "). The feature-extraction pipeline gives neither. | A loader in `run_trials.py` that uses `AutoModel` and `AutoTokenizer`, adds the prefix, and returns `sentence_embedding`, then sets `MEAN.pipe` as `SWAP_JS` does. |
| Any model that wants "query: " or "search_document: " in front of its input | The page embeds the bare sentence. | The same loader, with the prefix as an option. |
| LettuceDetect | It is a token classifier over a context, a question and an answer, and marks the tokens of the answer that the context does not support. Nothing in the runner does that. | A fourth trial. Use the 16 supporting and contradicting paragraphs of trial 2 as source and restatement. |
| "Said twice" pairs with another embedding model | The page's line between close and not (0.72) belongs to MiniLM's scale and does not carry over. | A fifth trial that is free of scale: a constructed draft with planted restatements, scored by how many planted pairs are among the closest pairs. |

## Pass marks

Set before any of these models was run, and not to be moved afterwards.

| Model | Pass mark |
|---|---|
| A long-window entailment model | Whole paragraph: at least 6 of 8 supports, 6 of 8 contradictions, 7 of 8 unrelated. The same on the long section. |
| LettuceDetect | Flags at least 6 of 8 contradicting restatements and at most 1 of 8 faithful ones. |
| A larger embedding model | On the second set of link pairs: at least 5 of 7 late links, at most 1 of 7 false alarms, at least 5 of 6 fresh starts. |

A model that passes has earned a look at its size, its licence and its speed in a browser. It has not yet earned a place in the page.

## Recording a result

1. Keep each run's file: `docs/trials/results-NAME.json`.
2. Add a section to `RESULTS.md` with the table, what it shows, and the decision. Say which file of the model was used, its size, and where it came from.
3. A failed trial is written up the same way as a passed one.
4. Do not change the page on the strength of a trial until the result is written down and agreed.
5. Never commit anything under `model/trial/`.

## Trials of a generative model

A separate plan asks what a language model run in the browser could add if it were held to picking and labelling, ranks eight jobs for it, and sets the cases, the gates and the pass marks: [local-llm-plan.md](../local-llm-plan.md). Its runner, `tools/trials/run_llm_trials.py`, is not written yet. It would talk to a model served on this computer, so the same setup as above applies, with a local model server in place of the files under `model/trial/`.

## Licences to check before anything is bundled

The repository is MIT, and each model it ships must allow redistribution. EmbeddingGemma is under Google's Gemma terms, which are not an open-source licence. Read a model's licence on its Hugging Face page before proposing to ship it, and record it in the write-up.

## The reading still to do

- The SciARK paper (arXiv 2611.27722) could not be read: arXiv refused the request three times. It bears on the [plan for Toulmin feedback](../toulmin-feedback-plan.md).
- Fine-tuned versions of the Ettin encoders for embedding or entailment, at the 17- and 32-million-parameter sizes.
- Other long-window entailment and zero-shot models with ONNX files, such as the ModernBERT zero-shot and NLI models on Hugging Face.
- Small coreference models that could back the Pointer ledger.
- What people who run small encoders in browsers report: Hugging Face forums, the Transformers.js issue tracker, and discussion threads. The last search covered publications and model cards only.
