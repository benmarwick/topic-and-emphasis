# Plan: three small long-window entailment models, on trial

A plan, with the tests that decide it. Written on 2 December 2026. On the same day the author set the marks below, decided that a model that passes is added as a second model and is the default for the check it does better than the shipped model, and asked for finecat to be tested first. Sets B and C, their rules, the export script and the runner's options are written. **All three have since been run, and none passed** ([trial 21](trials/RESULTS.md)): at 8 bits and at full precision, on both sets, they found few supports and lost most contradictions, and the two EttinX models read every long section as support. None is to be built.

Three entailment models built on the Ettin encoders appeared after the trials were planned. The model scan of 2 December 2026 found them. Each is a fraction of the size of the model the page ships, and each reads 8,192 tokens where the shipped model reads 512. This plan tests whether any of them can do the job two models have failed: weighing a claim against a whole paragraph, or a long section ([trials 2 and 4](trials/RESULTS.md); job 6 of the [plan for a local language model](local-llm-plan.md)).

## The short answer

1. **The job.** Say whether a paragraph or a section supports a claim, contradicts it, or is about something else. The shipped model found 1 of 8 supports and saw nothing past 512 tokens (trial 2). ModernBERT-base-nli, at 151 MB, found 6 of 8 supports but lost contradictions: 4 of 8 on the paragraph and 3 of 8 in the long section, at 8 bits (trial 4).
2. **The three models.** EttinX-nli-xxs (17M parameters), EttinX-nli-xs (32M) and finecat-nli-v2-xs (32M). At 8 bits each would be roughly 20 to 35 MB, against 87 MB for the shipped model. Only the first has a browser copy already. The other two have to be exported.
3. **The test.** Trial 2's cases, with its marks, and a second set of 8 claims written and frozen before any of the three is run. Eight cases of a kind is small, and trial 2's cases have now been read by two models, so a pass has to hold on both sets.
4. **How a winner is chosen.** A model passes only if it meets every mark on both sets. If more than one passes, the smallest is kept. This rule is fixed now, so that no model is chosen for scoring a little higher on the tests.
5. **What it would be.** A second entailment model, opt-in, and the default for the new check of a claim against a section, which the shipped model cannot do. The shipped model stays the default for the page's sentence-pair uses, unless the new model does better on a third set of sentence pairs; then it becomes the default there too.
6. **What it cannot show.** Constructed cases are not student drafts. Thirty-two claims cannot pin down a rate. The publishers' benchmark figures are their own.

## The three models

| | EttinX-nli-xxs | EttinX-nli-xs | finecat-nli-v2-xs |
|---|---|---|---|
| Publisher | dleemiller | dleemiller | dleemiller |
| Start model | jhu-clsp/ettin-encoder-17m | jhu-clsp/ettin-encoder-32m | jhu-clsp/ettin-encoder-32m |
| Parameters | 16.9M | 32M | 32M |
| Window | 8,192 tokens | 8,192 | documents up to 8k in training |
| Licence | MIT | MIT | Apache 2.0 |
| Trained on | AllNLI with a larger model's scores (`dleemiller/all-nli-distill`) | the same | FineCat-NLI-Reason, 2.05M pairs from NLI, fact-checking and long-document sets, with a 27B model's scores |
| MNLI mismatched (publisher) | 80.5 | 83.8 | 81.8 |
| SNLI test (publisher) | 87.0 | 88.2 | 88.5 |
| ANLI round 1 (publisher) | not given | 27.8, in finecat's own table | 58.9 |
| Browser copy | `onnx-community/EttinX-nli-xxs-ONNX`, for Transformers.js | none: export here | none: export here |
| Label order (card) | contradiction, entailment, neutral | the same | entailment, neutral, contradiction |

The EttinX models do a little better on MNLI. finecat does far better on ANLI, whose cases were written to defeat models, and it was trained on long documents. That is the kind of difference trial 4 turned on, so all three are run.

**Licences to read before anything ships, not before a test.** The weights are MIT or Apache 2.0. AllNLI includes SNLI (CC BY-SA 4.0) and MultiNLI, as does the training data of the shipped model. FineCat-NLI-Reason gathers many sets, and each set's licence, and the terms of the 27B teacher, have to be read before finecat could ship.

## The tests

### Set A: trial 2's cases

Eight claims, each with three paragraphs of five sentences: one whose figures support the claim, one that contradicts it and says so, and one on another subject (`tools/trials/cases.json`, `nli`). Each paragraph is read whole, sentence by sentence, and as a long section with 660 words of method text in front, through `run_trials.py --only nli --nli-model trial/NAME`, as trials 2 and 4 read them. The marks are trial 2's, set before ModernBERT-base-nli was run: at least 6 of 8 supports, 6 of 8 contradictions and 7 of 8 unrelated, read whole, on the paragraph and on the long section.

### Set B: eight new claims, frozen first

Eight new claims, written in the same way and frozen before any of the three models is run. They are kept in a new file, `tools/trials/nli_cases_b.json`, and checked by rule:

- five sentences to each paragraph;
- the supporting paragraph carries the claim's direction only in its figures;
- the contradicting paragraph says the effect was absent or reversed;
- the unrelated paragraph shares the setting but not the subject.

No claim of Set A is reused or reworded. The long section uses method text of its own, of about the same length as Set A's, so that a model cannot learn Set A's text. The same marks apply.

### A mark trial 4 showed was missing

ModernBERT-base-nli read three contradicting inputs as support at 8 bits. Trial 2's marks did not count that. Proposed: on each set, no more than one of the 16 contradicting inputs (8 paragraphs, 8 long sections) read as support.

### Set C: sentence pairs, to decide the default there

The page now uses its entailment model on pairs of single sentences: the Claim tracer, the "said twice" pairs in Clutter, repetitions, and the opening against the ending. Set C is 30 pairs in the register the page reads, 10 that entail, 10 that contradict and 10 neither, written and frozen with Set B (`tools/trials/nli_cases_b.json`, `pairs`). It is read for a model that passes Sets A and B, and for the shipped model. The new model becomes the default for the sentence-pair uses only if it is right on at least 3 more of the 30 than the shipped model. A difference of one or two in 30 is within chance. This line is this plan's own working value, set with the author's decision and before any reading.

### What else is recorded

- **The window.** Each model's configuration (`max_position_embeddings`) and its tokenizer's limit. Trial 4 found a model whose configuration said 2,048 where its card said 8,192. The longest input here is about 820 tokens, so the trial shows nothing about longer sections, and the write-up says so.
- **Labels.** Each model's labels as its configuration names them. The runner takes the first three letters of each label, so a configuration with generic names (`LABEL_0`) is mapped from the card, and the write-up says so.
- **The cut to 8 bits.** As in trial 4, the 8-bit file is judged. If it misses a mark, the full-precision file is run to see whether the model or the cut is at fault. Each file is judged by itself.
- **Speed and size.** Seconds for the 24 long sections on one thread, and each file's size.

## The gates, in order

0. **Decisions.** Taken by the author on 2 December 2026: the marks below; a model that passes is a second model and the default for the check it does better; finecat is tested first, before its data's licences are read.
1. **Set B and Set C written, checked by rule, and committed** before any of the three models runs.
2. **The files.** EttinX-nli-xxs from its onnx-community copy. EttinX-nli-xs and finecat exported to ONNX and cut to 8 bits on the trial computer. For each export, the verdicts of the ONNX files are compared with the model in PyTorch on Set A's 24 paragraphs. If a full-precision file disagrees with PyTorch on any paragraph, the export is at fault and is not judged.
3. **The page loads each file.** With its own library (Transformers.js 3.8.1, WebAssembly, one thread), as it loaded ModernBERT-base-nli in trial 4.
4. **Set A, then Set B, each read once,** for each model at 8 bits, finecat first, then EttinX-nli-xs, then EttinX-nli-xxs. `nli_cases.py` keeps every verdict and its probabilities, counts the contradictions read as support, and says whether the marks are met. The order does not change the decision rule: all three are read.
5. **The decision rule.** A model passes if it meets every mark on both sets. If more than one passes, the smallest is kept. If none passes, the write-up says which mark each missed.
6. **Set C,** for the model kept and for the shipped model, to decide the default for the sentence-pair uses.
7. **Write-up.** A trial of its own in `docs/trials/RESULTS.md`, passed or failed, with the three models side by side.

## The marks

Set by the author on 2 December 2026, before any run.

| Set | Measure | Mark |
|---|---|---|
| A and B | Supports found, read whole, of 8: paragraph and long section | at least 6 on each |
| A and B | Contradictions found, read whole, of 8: paragraph and long section | at least 6 on each |
| A and B | Unrelated given no verdict, read whole, of 8: paragraph and long section | at least 7 on each |
| A and B | Contradicting inputs read as support, of 16 | no more than 1 |
| C | Sentence pairs right, of 30 | at least 3 more than the shipped model, for the new model to be the default for sentence pairs |

Sentence by sentence is reported, with no mark, as in trial 4.

**What these counts can and cannot tell.** On 8 cases, a miss by one could be chance, and trial 4's write-up said so. Asking for a pass on two sets of 8 makes a pass by chance much less likely. It also means a good model can fail on one unlucky case.

## How it would enter the page

Only after a pass, and only if the author says so.

- A new check, "Does this section support the claim?", in the Claim tracer, labelled as AI, with the new model as its default. It answers with counts and the passage it read, as a question to the writer. It never creates a note and never changes the revision receipt.
- A second switch and download, of about 20 to 35 MB. Its tooltip says what it is, what it was tested on, and what it cannot tell.
- The shipped model stays the default for the sentence-pair uses unless the new model is right on at least 3 more of Set C's 30 pairs. If it is, it becomes the default there too, and the shipped model remains a choice.

## What has to be written

| File | Where it runs | What it does |
|---|---|---|
| `tools/trials/nli_cases_b.json` | here | Sets B and C, written before any run. Written. |
| `tools/trials/nli_check_cases.js` | here and in CI | The rules that Sets B and C must meet. Written; no problems found. |
| `tools/trials/export_nli.py` | the Mac | Exports a model to ONNX, cuts it to 8 bits, and compares its verdicts with PyTorch on Set A's inputs. Written. |
| `nli_cases.py` | the Mac | Gains `--cases` to read Set B and its own method text, `--pairs` to read Set C, the count of contradictions read as support, and the marks. Written. |
| `tests/entailment.test.js` | here and in CI | Sets B and C meet their rules; the checker catches broken cases; the runner's marks are the author's. Written; the write-up's tables are added after the run. |

The models go under `model/trial/`, which git ignores. No model file is committed unless the author asks.

## Order of work

1. The author sets the marks and the decisions. Done on 2 December 2026.
2. Write Sets B and C and their rules, here, and commit them. Done on 2 December 2026, before any model read them.
3. Write the export script and the runner's options, here. Done.
4. On the Mac: download the three models, export two, run gates 2 to 4.
5. Apply the decision rule. Write up.

## Decisions

1. **The marks**, as in the table above (the author, 2 December 2026).
2. **A second model,** the default for the check it does better than the shipped model (the author, 2 December 2026). Set C decides whether that includes the sentence-pair uses.
3. **finecat first,** before the licences of its data and teacher are read; they are read only if it passes (the author, 2 December 2026).

## Sources

Read on 2 December 2026. The figures are the publishers' own.

- dleemiller, [EttinX-nli-xxs](https://huggingface.co/dleemiller/EttinX-nli-xxs), [EttinX-nli-xs](https://huggingface.co/dleemiller/EttinX-nli-xs) and [finecat-nli-v2-xs](https://huggingface.co/dleemiller/finecat-nli-v2-xs), model cards on Hugging Face.
- [onnx-community/EttinX-nli-xxs-ONNX](https://huggingface.co/onnx-community/EttinX-nli-xxs-ONNX), listed by the Hugging Face Hub API.
- Weller, O., Ricci, K., Marone, M., Chaffin, A., Lawrie, D., & Van Durme, B. (2026). Seq vs Seq: An open suite of paired encoders and decoders. ICLR 2026 (poster). arXiv:2507.11412. The Ettin encoders the three models start from.
- Nie, Y., Williams, A., Dinan, E., Bansal, M., Weston, J., & Kiela, D. (2020). Adversarial NLI: A new benchmark for natural language understanding. *Proceedings of ACL 2020*, 4885–4901. https://doi.org/10.18653/v1/2020.acl-main.441
- [Trials 2 and 4](trials/RESULTS.md).
