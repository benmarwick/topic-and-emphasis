# Trials of the optional models

What was tried, what it showed, and what was decided. The numbers for trials 1 to 3 are in [results.json](results.json) and come from `tools/trials/run_trials.py`, which drives the page itself with the two models it ships: the meaning model (all-MiniLM-L6-v2, 8-bit) and the entailment model (nli-deberta-v3-xsmall, 8-bit). Trial 4 puts the cases of trial 2 through the same runner with a model that the page does not ship, and its numbers are in files of their own. The cases are invented texts in `tools/trials/cases.json`. They are small sets, written to answer one question each, and they show what a model can and cannot do here. They are not benchmarks.

Run on 29 November 2026 with version 0.50.0. Trial 4 was run the same day, on a computer that could download its model.

## 1. Can the meaning model see a link that arrives after the verb?

**The idea.** Readers expect a sentence to open on something they already hold. A sentence can link back to the one before and still open on something new, with the link placed after its main verb. The page already compares each opening with the sentence before. The proposal was to mark a sentence whose part after the verb is much closer to the sentence before than its opening is.

**The cases.** Eight first sentences, each followed by one of three second sentences: one that opens on the first sentence's close (front), one that carries the same link after its verb (late), and one on another subject (unrelated). A second set of eight was written after the margin had been chosen on the first, and before the rule was run on it.

| | pairs the margin was set on | pairs written afterwards |
|---|---|---|
| late links marked as late | 3 of 6 | **1 of 7** |
| front links wrongly marked as late | 0 of 6 | 1 of 7 |
| unrelated sentences marked as late | 0 of 5 | 0 of 6 |
| front links seen as linked | 6 of 6 | 6 of 7 |
| unrelated sentences seen as a fresh start | 1 of 5 | 3 of 6 |

Counts are of the pairs that could be measured. A pair cannot be measured when the rules find no main verb to divide the sentence at.

**Decision: not shipped.** On pairs it had not been tuned on, the mark caught one late link in seven and raised one false alarm in seven. That is no better than chance, so the page does not show it. The two figures it was built from are still recorded, so the trial can be rerun when a better model is tried.

**A limit found on the way.** Unrelated second sentences were often scored as linked: 4 of 5 and 3 of 6. Their openings were one or two words ("Granite", "A sonnet"), which gives the model little to go on. The page's note on the fresh-start mark now says so.

## 2. Can the entailment model weigh a claim against a paragraph, or a longer section?

**The idea.** Set the claim of an abstract against a paragraph of the body, and say whether the paragraph supports it, contradicts it, or is about something else. For a multi-paragraph section the text is longer than the 512 tokens this model reads.

**The cases.** Eight claims, each with three paragraphs of five sentences: one whose figures support the claim, one that contradicts it and says so, and one on another subject. Each was tried whole, then sentence by sentence (the strongest verdict in any sentence decides), then with 660 words of neutral method text in front, so that the deciding sentence lies past the model's window.

| Correct, of 8 | supports | contradicts | unrelated |
|---|---|---|---|
| the whole paragraph (about 80 tokens) | **1** | 7 | 8 |
| sentence by sentence | 0 | 7 | 4 |
| a long section, whole (cut at 512 tokens) | 0 | **0** | 8 |
| a long section, sentence by sentence | 0 | 7 | 4 |

**What it shows.**

- The model recognises a flat contradiction ("had no effect") and does not invent a relation where there is none.
- It does not recognise support that has to be worked out from figures. "Rose from four to nine in every hundred" was read as neither supporting nor contradicting "increased how often tenants moved". Seven of eight supporting paragraphs were missed.
- Past 512 tokens it sees nothing. Every contradiction in the long section was missed when the section was read whole.
- Reading sentence by sentence brings the contradictions back, and costs false verdicts on unrelated text (4 of 8), because one stray sentence is enough to decide.

**Decision.** No "claim against section" check is built on this model. The existing uses stay as they are: pairs of single sentences, where the page already says the model can be wrong.

**Pass marks for a long-window model.** `run_trials.py --nli-model NAME` runs the same cases with any sequence-classification model placed in `model/NAME`. A model such as ModernBERT-base-nli (an 8,192-token window, about 150 MB at 8 bits) earns a place only if it gets at least 6 of 8 supports, 6 of 8 contradictions and 7 of 8 unrelated on the whole paragraph, and holds those figures on the long section. That model could not be downloaded in the environment where these trials were run. It has since been run on a computer that could download it, and it did not pass: see trial 4. The 8,192 tokens are the window of the model it was trained from; its own configuration gives 2,048.

## 3. Can a model label what a sentence of an abstract is doing?

**The idea.** Label each sentence as background, objective, methods, results or conclusions, so that the page could show the shape of a section. Three ways were compared on 300 sentences from structured medical abstracts (60 of each label; the PubMed 200k RCT set of Dernoncourt and Lee 2017, 20k test file), each sentence read on its own.

| Method | Correct |
|---|---|
| chance | 20% |
| the page's rules, where they gave a label (73 of 300 sentences) | 63% |
| the page's rules, over all 300 | 15% |
| the entailment model with no examples ("This sentence reports a result of the study.") | 37% |
| the meaning model with 20 examples of each label (nearest average) | 42% |

**What it shows.** Neither model is close to useful. The rules are right more often than either when they speak, and they speak for one sentence in four. Published classifiers trained on this data reach about nine in ten, and they read each sentence with its neighbours, which none of these three does.

**Decision.** No model-made labels for moves. The Signal phrases lens keeps its rules, which mark only what a phrase signals.

## 4. Does a long-window entailment model pass the marks of trial 2?

**The idea.** Trial 2 ended with pass marks for an entailment model that reads past 512 tokens, and named ModernBERT-base-nli. This is that run: the same 8 claims and 24 paragraphs, through the same runner (`--nli-model trial/ModernBERT-base-nli`). Before it, trials 1 and 2 were run again with the shipped models to check the setup, and every number came out as published.

**The model.** [onnx-community/ModernBERT-base-nli-ONNX](https://huggingface.co/onnx-community/ModernBERT-base-nli-ONNX) on Hugging Face, at revision `257f45d`. Its card says that it is an automatic ONNX conversion of [tasksource/ModernBERT-base-nli](https://huggingface.co/tasksource/ModernBERT-base-nli). The page loaded it as it loads its own models: Transformers.js 3.8.1, WebAssembly, one thread. Three files of its weights were run.

| File | Size | Counts |
|---|---|---|
| `onnx/model_quantized.onnx` (8 bits) | 151 MB | [results-ModernBERT-base-nli-q8.json](results-ModernBERT-base-nli-q8.json) |
| `onnx/model_fp16.onnx` (16 bits) | 300 MB | [results-ModernBERT-base-nli-fp16.json](results-ModernBERT-base-nli-fp16.json) |
| `onnx/model.onnx` (full precision) | 599 MB | [results-ModernBERT-base-nli-fp32.json](results-ModernBERT-base-nli-fp32.json) |

The 8-bit file is the one that the pass marks describe ("about 150 MB at 8 bits"), so it was judged first. One rule was fixed before the first run. If the 8-bit file missed a mark, the full-precision file would be run to see whether the model or the cut to 8 bits was at fault, and each file would be judged by itself. The 16-bit file was added after the 8-bit result was in. For comparison, the 8-bit file of the shipped model is 87 MB.

**The result.** A figure in bold misses its mark.

| Correct, of 8 | supports | contradicts | unrelated |
|---|---|---|---|
| pass mark, for the whole paragraph and for the long section | 6 | 6 | 7 |
| 8 bits: the whole paragraph (up to 87 tokens) | 6 | **4** | 8 |
| 8 bits: a long section, whole (up to 819 tokens, none cut) | 6 | **3** | 8 |
| 8 bits: sentence by sentence | 1 | 4 | 6 |
| full precision: the whole paragraph | **5** | 6 | 8 |
| full precision: a long section, whole | 6 | **2** | 8 |
| full precision: sentence by sentence | 1 | 6 | 5 |
| the shipped model, from trial 2: the whole paragraph | 1 | 7 | 8 |

The 16-bit file gave the same verdict as the full-precision file on every paragraph and every long section, so its counts are the same. The verdict on each case, with the three probabilities behind it, is in [results-ModernBERT-base-nli-cases.json](results-ModernBERT-base-nli-cases.json), written by `tools/trials/nli_cases.py`.

**What it shows.**

- The model reads past 512 tokens. In a long section the paragraph that decides comes after about 730 tokens of method text, and all three files still found 6 of 8 supports there. The shipped model's input stops at 512 tokens, before the paragraph and before the claim.
- It finds support that has to be worked out from figures: 6 of 8 paragraphs at 8 bits and 5 of 8 at full precision, where the shipped model found 1. Two supporting paragraphs were missed by every file, short and long. Both give two figures and leave the direction of the difference unsaid ("the sorghum took 210 millimetres of water and the wheat took 640"). One other paragraph does the same and was read correctly, so this describes the two misses and may not be their cause.
- It loses contradictions that the shipped model caught. On the paragraph the shipped model caught 7 of 8; this model caught 4 at 8 bits and 6 at full precision. With the method text in front it caught 3 and 2. At full precision, six of the eight contradicting sections were read as neither supporting nor contradicting.
- It read some contradictions as support. Of the 16 contradicting inputs (8 paragraphs and 8 long sections), the 8-bit file read three as supporting the claim, and the full-precision and 16-bit files read one. "The planted streets were no cooler than the bare ones" was read as support for "Street trees lowered summer temperatures" (full precision, probability .66). "The yearly figure stayed at four in every hundred" was read as support for "increased how often tenants moved" (8 bits, .84). The shipped model made no such reading. Read whole, no supporting paragraph was taken for a contradiction by any file.
- Read whole, no unrelated paragraph or section was given a verdict: 8 of 8 with every file.
- The cut to 8 bits does not explain the result. The 8-bit and full-precision files disagree on 8 of the 48 paragraphs and long sections. The 8-bit file was right in two of the eight, the full-precision file in two, and neither in four. The 16-bit file agrees with full precision on all 48.
- Sentence by sentence is no better. Every file found 1 of 8 supports and read two supporting paragraphs as contradictions, and each gave a verdict on 2 or 3 of the 8 unrelated paragraphs. The runner does not read the sentences of the long section again, since the text in front bears on no claim.
- With the 8-bit file, the 24 long sections took 73 seconds on one thread of an Apple M5 Pro, about 3 seconds each. That figure comes from a single run.

**The window.** The model it was trained from, ModernBERT-base, is documented with a window of 8,192 tokens. This model's own configuration gives 2,048 (`max_position_embeddings`), and its card gives no figure. In the page nothing cuts the input: the tokenizer's limit is unset, and 6,000 words came back as 6,004 tokens. The longest input in this trial was 819 tokens, so the trial shows nothing about longer sections.

**Licence.** The card of the ONNX repository states no licence. The model it was converted from, and ModernBERT-base, are both Apache-2.0.

**Decision: not shipped.** No file of this model meets the pass marks. The 8-bit file is short on contradictions by two on the paragraph and by three on the long section. The full-precision and 16-bit files are short on supports by one on the paragraph, and on contradictions by four on the long section. Eight cases of each kind is a small set, and a miss by one could be chance. Misses by three and four are harder to put down to it. No "claim against section" check is built on this model, and nothing in the page was changed.

## Not run here

These need files that could not be downloaded where trials 1 to 3 were run. ModernBERT-base-nli was on this list and has since been run (trial 4). The pass marks are set for the two that remain. The runner tries another entailment model (`--nli-model`) or another embedding model (`--embed-model`) as it stands; LettuceDetect and EmbeddingGemma each need a loader that has not been written. [LOCAL.md](LOCAL.md) says how to run them on a computer that can download the models, and what is still to write.

| Model | For | Pass mark |
|---|---|---|
| LettuceDetect (ModernBERT, 4,096 tokens) | Source overlap: a restatement that changes what the source said | on the 16 supporting and contradicting paragraphs of trial 2, used as source and restatement: flag at least 6 of 8 contradicting restatements and at most 1 of 8 faithful ones |
| a larger embedding model (for example EmbeddingGemma, 300 million parameters) | trial 1, and the "said twice" pairs | on trial 1's second set: at least 5 of 7 late links, at most 1 of 7 false alarms, and at least 5 of 6 fresh starts |

## Newer models looked at, and what each would have to show

Read in November 2026. ModernBERT-base-nli has since been run (trial 4); the others have not. Sizes are as their publishers state them.

| Model | What is new about it | For this page | Verdict |
|---|---|---|---|
| Ettin encoders (Johns Hopkins and LightOn, 2025; the paper is at ICLR 2026) | A family of ModernBERT-style encoders from 17 million to 1 billion parameters, with an 8,000-token window. The authors report that they beat ModernBERT at every size, and that the 150-million encoder scores 89.2 on MNLI. | The 17- and 32-million sizes are the first long-window encoders as small as the meaning model the page ships. | The most promising line. No ready-made embedding or entailment version was found, so one would have to be trained. Worth a trial when one exists. |
| EmbeddingGemma (Google, 300 million parameters) and Qwen3-Embedding-0.6B | Small embedding models near the top of the public leaderboards for their size; all-MiniLM-L6-v2, which the page uses, now ranks about 150th for English. | A better "closeness", and a window longer than MiniLM's 256 tokens. | Ten to twenty-five times the size of the model in use. A trial has to show that the page's own tasks improve, since leaderboard rank is about retrieval. Pass marks are in the table above. |
| ModernBERT-base-nli | An entailment model trained from ModernBERT-base, which has an 8,192-token window. Its own configuration gives 2,048. | The claim-against-section check that trial 2 shows the small model cannot do. | Tried, and failed its pass marks (trial 4). 151 MB at 8 bits. |
| LettuceDetect | Marks the spans of an answer that its source does not support. | Source overlap: a restatement that changes what the source said. | Trial first. About 300 MB at 16 bits. |
| Qwen3-1.7B | A small generative model with a 32,768-token window; the browser build is 1.14 GB and needs WebGPU. | Could label or comment on anything, in principle. | Not recommended. It writes text, which this page does not do, and many classroom devices cannot run it. |
| Fine-tuned 7-billion-parameter classifiers for argument roles (ArguLens, 2026) | Macro-F1 of .73 on school essays; weakest on counterclaim and rebuttal. | Feedback on a Toulmin diagram. | Too large for a browser. See [the plan](../toulmin-feedback-plan.md). |

A later plan asks what a generative model could add if the device could carry it and the model were held to picking and labelling, and sets the trial it would have to pass: [local-llm-plan.md](../local-llm-plan.md). Nothing in it has been run.

The best-paper and outstanding-paper lists of ACL 2026 were read for anything that bears on this page. They are about large language models, agents, speech and benchmarks. None offers a small model for discourse, argument, coreference or readability that could run in a browser.

## What the trials say about models for this page

1. The two small models are adequate for what they already do: ranking sentences of one draft by closeness, and labelling a pair of single sentences.
2. They do not stretch to the three new jobs tried here. A link placed late, support worked out from figures, and the role of a sentence are all beyond them.
3. A model earns a place by passing a written test on cases it was not tuned on. Two of the three ideas looked plausible on the first set of cases and failed on the second.
4. The long-window model failed its pass marks too (trial 4). It read past 512 tokens and found support in figures. It also missed contradictions that the small model caught, and read some of them as support.
