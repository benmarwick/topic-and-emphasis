# Trials of the optional models

What was tried, what it showed, and what was decided. The numbers for trials 1 to 3 are in [results.json](results.json) and come from `tools/trials/run_trials.py`, which drives the page itself with the two models it ships: the meaning model (all-MiniLM-L6-v2, 8-bit) and the entailment model (nli-deberta-v3-xsmall, 8-bit). Trials 4 to 7 try models that the page does not ship. Each has results files of its own, which its section names. Most of the cases are invented texts in `tools/trials/cases.json`. They are small sets, written to answer one question each, and they show what a model can and cannot do here. They are not benchmarks. Trials 3 and 7 also read published corpora, which are kept outside the repository.

Run on 29 November 2026 with version 0.50.0. Trials 4 to 7 were run the same day, on a computer that could download their models.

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

## 5. Does a larger embedding model see the late link, and the fresh start?

**The idea.** Trial 1 failed with the meaning model the page ships. Its pass marks for a larger embedding model were set before one was run. This is that run, with EmbeddingGemma, on the pairs of trial 1.

**The model.** [onnx-community/embeddinggemma-300m-ONNX](https://huggingface.co/onnx-community/embeddinggemma-300m-ONNX) on Hugging Face, at revision `5090578`, a conversion of Google's `embeddinggemma-300m` (300 million parameters). The 8-bit file with its data is 309 MB and was judged; the shipped model's is 23 MB. Its card says that 16 bits are not supported. The full-precision file (1,235 MB) was run to see whether a miss came from the model or from the cut to 8 bits. The page's library (Transformers.js 3.8.1, WebAssembly, one thread) loaded both. Three things were fixed before the second set was read:

- **The embedding.** The model's own `sentence_embedding` output, as its card shows, through `--embed-output sentence_embedding`. At full precision the page reproduced the four similarities printed on the card to four decimal places.
- **The prefix.** `task: sentence similarity | query: ` on every input, which Google's card gives for similarity.
- **The margin.** The 0.19 of trial 1 belongs to the shipped model's scale. `--margin-rule first-set` chooses the margin on the first set alone: the one that catches the most late links, less its false alarms, and the middle of the range where several tie. It gave 0.13 at 8 bits and 0.15 at full precision.

**The result.** The marks are for the second set. A figure in bold misses its mark.

| | pass mark | 8 bits, first set | 8 bits, second set | full precision, second set |
|---|---|---|---|---|
| late links marked as late | at least 5 of 7 | 2 of 6 | **2 of 7** | **2 of 7** |
| front links wrongly marked as late | at most 1 of 7 | 0 of 6 | 0 of 7 | 0 of 7 |
| unrelated sentences marked as late | | 0 of 5 | 0 of 6 | 0 of 6 |
| front links seen as linked | | 6 of 6 | 7 of 7 | 7 of 7 |
| unrelated sentences seen as a fresh start | at least 5 of 6 | 1 of 5 | **0 of 6** | **0 of 6** |

The counts are in [results-embeddinggemma-300m-q8.json](results-embeddinggemma-300m-q8.json) and [results-embeddinggemma-300m-fp32.json](results-embeddinggemma-300m-fp32.json). With the margin left at 0.19, both files marked 0 of 7 late links on the second set ([8 bits](results-embeddinggemma-300m-q8-margin-0.19.json), [full precision](results-embeddinggemma-300m-fp32-margin-0.19.json)).

**What it shows.**

- The larger model does not see the late link either: 2 of 7. The shipped model marked 1 of 7 with its margin of 0.19. Given a margin by the same rule (0.15), it marked 3 of 7, with one false alarm ([results-all-MiniLM-L6-v2-first-set-margin.json](results-all-MiniLM-L6-v2-first-set-margin.json)).
- It is worse at the fresh start. All six unrelated second sentences that could be measured were scored as linked to the sentence before. The shipped model saw three of the six as fresh starts. The line for a fresh start is taken from the draft's own sentences (0.46 here, 0.16 for the shipped model), so the difference in scale between the two models does not explain it. The trial does not show what does.
- It makes no false alarm, and sees every front link as linked (7 of 7, against 6 of 7).
- The cut to 8 bits is not the cause: full precision gives the same counts on the second set.
- The link trial took 24 seconds with the 8-bit file. One run, on one thread of an Apple M5 Pro.

**Licence.** Gemma terms of use, which are not an open-source licence. A newer model, `embeddinggemma-2`, is listed on Hugging Face under Apache-2.0 with ONNX files. Its card reports a text benchmark figure close to this model's (61.36 against 61.15 on the multilingual MTEB), and adds images, video and audio. It has not been run.

**Decision: not shipped.** The model misses two of its three marks, by three late links and by five fresh starts, at 13 times the size of the model in use. The "said twice" pairs were not tried: that trial needs cases and a mark that are free of scale, and neither has been written.

## 6. Does LettuceDetect see a restatement that changes its source?

**The idea.** The Source overlap lens sets a draft against a pasted source. LettuceDetect reads a source and an answer, and marks the tokens of the answer that the source does not support. The proposal was to mark a sentence of the draft that restates the source and changes what it said. The pass mark was set before the model was run.

**The model.** [KRLabsOrg/lettucedect-base-modernbert-en-v1](https://huggingface.co/KRLabsOrg/lettucedect-base-modernbert-en-v1) at revision `bbd7783`, MIT licence, 598 MB of full-precision PyTorch weights. It is published without ONNX files, so it was run in two steps.

- **In Python.** With its authors' package (`lettucedetect` 0.2.3) at its defaults, by `tools/trials/restate_trial.py`. This run was judged first.
- **In the page.** The model was then exported to ONNX for this trial, and three files were read by the page's library (Transformers.js 3.8.1, WebAssembly, one thread) with `tools/trials/restate_page.py`: full precision (599 MB), 16 bits (300 MB) and 8 bits (151 MB). These files were made here and are published nowhere.

**The cases.** Fixed before the run:

- **As written.** The mark names the 16 supporting and contradicting paragraphs of trial 2. For each claim the supporting paragraph is the source. The changed restatement is the contradicting paragraph, which differs from it in its last two sentences. The faithful restatement is the supporting paragraph itself, word for word. This reading is the one judged.
- **Reversed.** The same, with the contradicting paragraph as the source.
- **Reworded.** Sixteen rewordings of the supporting paragraphs, written before the model was installed (`restate` in `tools/trials/cases.json`). Eight keep every fact. Eight change the facts that the contradicting paragraph changes. None shares a run of five words with its source. They are reported apart and are not judged.

A restatement is flagged when the package returns at least one span for it, which it does when some token is more likely than not to be unsupported.

**The result.**

| Flagged, of 8 | changed restatements | faithful restatements |
|---|---|---|
| pass mark | at least 6 | at most 1 |
| in Python: as written (judged) | 8 | 0 |
| in Python: reversed | 8 | 0 |
| in Python: reworded | 8 | **4** |
| in the page, full precision: as written | 8 | 0 |
| in the page, full precision: reworded | 8 | **4** |
| in the page, 8 bits: as written | 7 | 0 |
| in the page, 8 bits: reworded | 7 | **5** |

The 16-bit file gave the same flag as the full-precision file on every restatement. The counts and every span of the Python run are in [results-lettucedect-base-modernbert-en-v1.json](results-lettucedect-base-modernbert-en-v1.json), and the counts in the page in [results-lettucedect-base-modernbert-en-v1-page.json](results-lettucedect-base-modernbert-en-v1-page.json).

**What it shows.**

- It finds a changed fact when the rest of the wording is the source's own. All 8 changed paragraphs were flagged, every span fell in the two changed sentences, and no span fell anywhere else. A copy of the source was never flagged.
- A copy is the easy case, and the mark asked for nothing harder. A writer who uses a source restates it in other words, and the lens is about restatements that share no run of words with the source.
- On rewordings it raises false alarms. Four of the 8 faithful rewordings were flagged. The marked words are mostly a quantity said another way: "seven days" for a week, "twelve months" for a year, "one wire in three" for a third of the wires, "a month" for monthly. In one case it marked a whole sentence that the source supports. One of the four is open to dispute: the rewording says that the monitors recorded "how long they slept", where the source says that sleep was logged, and a strict reader could call that an added detail. That leaves three clear false alarms in eight.
- On the changed rewordings it flagged all 8. In seven the span covers the changed statement. In the eighth it marked only "twelve" and "per", and missed the statement that had been changed.
- So flagged and not flagged do not separate a changed rewording from a faithful one: 8 of 8 against 4 of 8.
- In the page the full-precision and 16-bit files gave the flag that PyTorch gave on all 48 restatements. The 8-bit file gave it on 37 of 48. It still meets the mark as written (7 and 0), and it flags 5 of the 8 faithful rewordings.
- In the page a restatement of five sentences took between half a second and 0.8 seconds on one thread of an Apple M5 Pro, while another trial was using the same computer.

**Decision: it passes the mark as written, and it is not shipped.** The mark was met in Python and in the page, with each of the three files. The rewordings show that the mark was too easy on false alarms: of eight faithful rewordings, four were flagged, and five at 8 bits. Those eight were written for this trial, they are few, and no second reader has checked them. Before this model could earn a place it would need a mark set on rewordings, and to meet it. A second version of the model, `lettucedect-v2-mmbert-base`, is on Hugging Face and has not been run. Nothing in the page was changed.

## 7. Can a small generative model, limited to a label, name the parts of an argument?

**The idea.** The [plan for Toulmin feedback](../toulmin-feedback-plan.md) lists a small generative model in the browser as its last option: Qwen3-1.7B, "held to choosing a label and never writing prose". This trial asks whether that model can say what a passage does in an argument. Its marks are the ones the plan set for a small trained classifier: macro-F1 of at least .70 on PERSUADE essays it has not seen, with counterclaim and rebuttal at .60 or better, in a download of 60 MB or less, and macro-F1 of .60 on 200 hand-labelled sentences of student research writing. The last two were out of reach before the run. The file is 1.43 GB, and no such sentences exist. The most this trial could show was the first.

**The model.** [onnx-community/Qwen3-1.7B-ONNX](https://huggingface.co/onnx-community/Qwen3-1.7B-ONNX) at revision `3231b52`, a conversion of `Qwen/Qwen3-1.7B` (Apache-2.0; the card of the ONNX repository states no licence). Its file for WebGPU is `onnx/model_q4f16.onnx`, 1.43 GB.

- **It does not load as published.** The page's library (Transformers.js 3.8.1) aborts while it builds the session for the one large file. Repacked without loss into a small graph file and a data file, which is the layout the library uses for large models, the same weights load and run. The trial used the repacked file.
- **It needs a graphics adapter.** The file is made for WebGPU, and no other way of running it was tried. Playwright's headless shell has no adapter, so `tools/trials/label_trial.py` starts the full Chromium.
- **It is slow on a long prompt.** It took about 3 milliseconds for each token of the prompt on an Apple M5 Pro: 1.2 seconds for a passage with 425 tokens around it, and 2.3 seconds with a whole essay.

**Limited to a label.** The model reads a prompt with its "thinking" switched off. The script reads the score that the model gives to the first token of each label at the place where its answer would start, and takes the highest. Nothing is sampled and nothing is generated. Two of the runs below were made twice, and all 96 labels and their probabilities came out the same.

**The test sets.** A search of published corpora found no released set that labels warrant, backing and qualifier in English student or academic prose. Those are the elements the Claim tracer asks for. The nearest are web comments with a label for backing and none for warrant (Habernal and Gurevych 2017), German school essays with a layer for warrants (Schaller et al. 2024), and transcripts of class discussions (Olshefski et al. 2020). So this trial says nothing about warrant, backing or qualifier. It used two sets.

- **PERSUADE 2.0** (Crossley et al. 2024; CC BY 4.0 by its README). Essays by pupils in grades 6 to 12, with passages labelled by hand: 15,594 essays in its training file and 10,402 in its test file. Four of its labels were used: claim, evidence, counterclaim and rebuttal. Claim is Toulmin's claim, evidence is his grounds, and the other two belong to his rebuttal. The offsets in the files do not match the essay text, so each passage is found by its words.
- **SKILL-IR-Discourse** (Wolska et al. 2026; CC BY 4.0). Its gold standard: 2,491 sentences of five published articles in international relations, labelled by experts as claim, support, attack or none. This is research prose by scholars, and so the nearest register to hand. It is not student writing.

The texts are read from a folder outside the repository. The results files have ids and labels and no text.

**Choosing the prompt.** Five prompts were scored on 159 passages from the training file, about 40 of each label ([results-Qwen3-1.7B-toulmin-dev.json](results-Qwen3-1.7B-toulmin-dev.json)). They gave the model the whole essay, or the words around the passage, or worked examples as well. Macro-F1 ran from .20 to .28, where guessing gives .25. The rule fixed beforehand took the highest. That prompt was then run once on 200 essays drawn with a fixed seed from the test file, which have 1,356 passages of the four labels.

The chosen prompt begins the model's answer for it with "Label:". After that the model's own first choice was a label in only 95 of the 1,356 test passages. In almost all the rest it began a mark for bold type, and the label was read from the scores beneath that. The way of reading does not explain the result. Another of the five prompts asked a plain question, the model's first choice was a label on all 159 development passages, and it scored .27 against .28.

**The result.** A figure in bold misses its mark.

| 1,356 passages of 200 test essays | pass mark | Qwen3-1.7B | always "claim" | ArguLens, as published |
|---|---|---|---|---|
| macro-F1 | at least .70 | **.34** | .16 | .73 |
| correct | | 50% | 49% | 83% |
| F1 for claim (664 passages) | | .58 | | .81 |
| F1 for evidence (586) | | .45 | | .86 |
| F1 for counterclaim (59) | at least .60 | **.14** | | .60 |
| F1 for rebuttal (47) | at least .60 | **.19** | | .64 |

ArguLens is a 7-billion-parameter model trained on PERSUADE 2.0 (Wang et al., arXiv 2608.17356). Its figures are for sentences of its own test essays, so they are set beside these for scale and are not a like-for-like comparison. The counts are in [results-Qwen3-1.7B-toulmin.json](results-Qwen3-1.7B-toulmin.json).

On research prose there was one prompt, written before it was run, and no sentences were set aside to choose it ([results-Qwen3-1.7B-research.json](results-Qwen3-1.7B-research.json)).

| 800 gold-standard sentences of 5 articles | Qwen3-1.7B | always "claim" |
|---|---|---|
| macro-F1 | .29 | .16 |
| correct | 44% | 49% |
| F1 for claim (388 sentences) | .49 | |
| F1 for support (353) | .44 | |
| F1 for attack (22) | 0 | |
| F1 for none (37) | .24 | |

The same model was also put to the cases of three earlier trials, each with one prompt written before it was run ([trial 2](results-Qwen3-1.7B-nli.json), [trial 6](results-Qwen3-1.7B-restate.json), [trial 3](results-Qwen3-1.7B-moves.json)).

| Earlier trial | pass mark | Qwen3-1.7B |
|---|---|---|
| 2, the whole paragraph: supports, contradicts and unrelated, of 8 | 6, 6 and 7 | **5**, **4** and 8 |
| 2, a long section, whole: the same | 6, 6 and 7 | **1**, **5** and 8 |
| 6, as written: changed and faithful restatements flagged, of 8 | at least 6, at most 1 | 8 and 0 |
| 6, reworded: the same | | **4** and 0 |
| 3, the label of a sentence in an abstract: correct, of 300 | none was set | 51% |

**What it shows.**

- The model cannot name the parts of an argument in a school essay. It is right about as often as a rule that always answers "claim" (50% against 49%). It found 7 of the 59 counterclaims and 8 of the 47 rebuttals.
- It confuses the two common labels with each other. It called 319 of the 586 pieces of evidence a claim, and 219 of the 664 claims evidence.
- The wording of the prompt made little difference. All five prompts scored near guessing on the development passages.
- Research prose was no easier: 44% correct, which is below the 49% of always answering "claim", and none of the 22 attacks was found. The definitions of the four labels in that prompt were written for this trial from the names of the labels. The corpus's own guidelines were not read, so some of the misses may come from that.
- On trial 2 it found support in figures more often than the shipped model (5 of 8 against 1) and contradictions less often (4 of 8 against 7). On the whole paragraph it read two supporting paragraphs as contradicting and one contradicting paragraph as supporting. In the long section it lost the supports (1 of 8).
- On trial 6 its faults are the opposite of LettuceDetect's. It flagged no faithful rewording, where LettuceDetect flagged four. It missed half of the changed rewordings, where LettuceDetect caught all eight.
- On trial 3 it labelled 51% of the sentences, against 42% and 37% for the two shipped models. It called 47 of the 60 conclusions a result.
- The 1,356 passages took 27 minutes. At that rate a draft of 100 sentences would take about two minutes on this computer's graphics card.

**What it does not show.** The model was used as published, with no training. A model trained on these essays does far better, as ArguLens shows, and at four times the size. The model's "thinking" was never switched on. It might label better with it, and it would then write text before each label and take far longer. Only the four labels were tried, and the corpus has seven.

**Decision: not shipped.** The model misses macro-F1 by .36, and counterclaim and rebuttal by more than .40 each. It is 1.43 GB against a limit of 60 MB, it needs WebGPU, and its published file does not load in the page's library. Nothing in the page was changed. Stage 1 of the plan, which uses rules only, does not depend on this result.

## Not run when the marks were set

Three models could not be downloaded where trials 1 to 3 were run, and their pass marks were written down then. All three have since been run: ModernBERT-base-nli (trial 4), EmbeddingGemma (trial 5) and LettuceDetect (trial 6). The marks for the last two are kept here as they were set. [LOCAL.md](LOCAL.md) says how to run the trials on a computer that can download the models.

| Model | For | Pass mark | Result |
|---|---|---|---|
| LettuceDetect (ModernBERT, 4,096 tokens) | Source overlap: a restatement that changes what the source said | on the 16 supporting and contradicting paragraphs of trial 2, used as source and restatement: flag at least 6 of 8 contradicting restatements and at most 1 of 8 faithful ones | Trial 6: met as written, with false alarms on rewordings |
| a larger embedding model (for example EmbeddingGemma, 300 million parameters) | trial 1, and the "said twice" pairs | on trial 1's second set: at least 5 of 7 late links, at most 1 of 7 false alarms, and at least 5 of 6 fresh starts | Trial 5: missed |

Still not run: the "said twice" pairs with a larger embedding model. That trial needs cases and a mark that are free of scale, and neither has been written.

## Newer models looked at, and what each would have to show

Read in November 2026. Four have since been run: ModernBERT-base-nli (trial 4), EmbeddingGemma (trial 5), LettuceDetect (trial 6) and Qwen3-1.7B (trial 7). Sizes are as their publishers state them.

| Model | What is new about it | For this page | Verdict |
|---|---|---|---|
| Ettin encoders (Johns Hopkins and LightOn, 2025; the paper is at ICLR 2026) | A family of ModernBERT-style encoders from 17 million to 1 billion parameters, with an 8,000-token window. The authors report that they beat ModernBERT at every size, and that the 150-million encoder scores 89.2 on MNLI. | The 17- and 32-million sizes are the first long-window encoders as small as the meaning model the page ships. | The most promising line. No ready-made embedding or entailment version was found, so one would have to be trained. Worth a trial when one exists. |
| EmbeddingGemma (Google, 300 million parameters) and Qwen3-Embedding-0.6B | Small embedding models near the top of the public leaderboards for their size; all-MiniLM-L6-v2, which the page uses, now ranks about 150th for English. | A better "closeness", and a window longer than MiniLM's 256 tokens. | Ten to twenty-five times the size of the model in use. A trial has to show that the page's own tasks improve, since leaderboard rank is about retrieval. Pass marks are in the table above. EmbeddingGemma was tried and missed them (trial 5). Qwen3-Embedding-0.6B has not been tried. |
| ModernBERT-base-nli | An entailment model trained from ModernBERT-base, which has an 8,192-token window. Its own configuration gives 2,048. | The claim-against-section check that trial 2 shows the small model cannot do. | Tried, and failed its pass marks (trial 4). 151 MB at 8 bits. |
| LettuceDetect | Marks the spans of an answer that its source does not support. | Source overlap: a restatement that changes what the source said. | Tried (trial 6). It met its mark as written, and it flagged half of the faithful rewordings. As exported here it is 151 MB at 8 bits and 300 MB at 16. |
| Qwen3-1.7B | A small generative model with a 32,768-token window. The file for WebGPU is 1.43 GB, and it had to be repacked before the page's library would load it. | Could label or comment on anything, in principle. | Tried as a labeller of argument parts (trial 7), and it scored little better than always giving the commonest label. Not recommended. It writes text, which this page does not do, and many classroom devices cannot run it. |
| Fine-tuned 7-billion-parameter classifiers for argument roles (ArguLens, 2026) | Macro-F1 of .73 on school essays; weakest on counterclaim and rebuttal. | Feedback on a Toulmin diagram. | Too large for a browser. See [the plan](../toulmin-feedback-plan.md). |

A later plan asks what a generative model could add if the device could carry it and the model were held to picking and labelling, and sets the trial it would have to pass: [local-llm-plan.md](../local-llm-plan.md). Nothing in it has been run.

The best-paper and outstanding-paper lists of ACL 2026 were read for anything that bears on this page. They are about large language models, agents, speech and benchmarks. None offers a small model for discourse, argument, coreference or readability that could run in a browser.

## What the trials say about models for this page

1. The two small models are adequate for what they already do: ranking sentences of one draft by closeness, and labelling a pair of single sentences.
2. They do not stretch to the three new jobs tried here. A link placed late, support worked out from figures, and the role of a sentence are all beyond them.
3. A model earns a place by passing a written test on cases it was not tuned on. Two of the three ideas looked plausible on the first set of cases and failed on the second.
4. The long-window model failed its pass marks too (trial 4). It read past 512 tokens and found support in figures. It also missed contradictions that the small model caught, and read some of them as support.
5. A larger embedding model was no better at the late link and worse at the fresh start (trial 5).
6. A pass mark can be too easy. LettuceDetect met its mark, which tested false alarms on a copy of the source. On faithful rewordings, which were added before it was run, it raised a false alarm in four of eight (trial 6).
7. A small generative model, used as published and limited to a label, cannot name the parts of an argument. It was right as often as always answering "claim", in school essays and in research prose (trial 7).
8. No released corpus was found that labels warrant, backing and qualifier in English student or academic prose. A model for those elements could not be tested until someone labels such a set.
