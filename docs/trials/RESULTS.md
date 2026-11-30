# Trials of the optional models

What was tried, what it showed, and what was decided. The numbers for trials 1 to 3 are in [results.json](results.json) and come from `tools/trials/run_trials.py`, which drives the page itself with the two models it ships: the meaning model (all-MiniLM-L6-v2, 8-bit) and the entailment model (nli-deberta-v3-xsmall, 8-bit). Trials 4 to 10 try models that the page does not ship, and trial 11 tries the cues of the Toulmin layout, which use no model. Each has results files of its own, which its section names. Most of the cases are invented texts in the case files of `tools/trials/` (`cases.json`, `embed_cases.json`, `llm_cases.json`, `scale_cases.json` and `toulmin_stage1_cases.json`). They are small sets, written to answer one question each, and they show what a model can and cannot do here. They are not benchmarks. Trials 3, 7 and 8 also read published corpora, which are kept outside the repository.

Run on 29 November 2026 with version 0.50.0. Trials 4 to 11 were run the same day, on a computer that could download their models.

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

**Decision: not shipped.** The model misses two of its three marks, by three late links and by five fresh starts, at 13 times the size of the model in use. The "said twice" pairs were not tried in this trial. They have since been tried, on cases and a count that are free of scale (trial 8).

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

## 8. Should the page change its meaning model?

**The idea.** Replace all-MiniLM-L6-v2 with Qwen3-Embedding-0.6B, or with a model nearer its own size. The [plan](../embedding-model-plan.md) lists nine sets of cases for the jobs the page gives its meaning model, each counted in a way that is free of the model's scale. The author set the marks before any candidate was run. No loss: on each of sets 1 to 8 a candidate is no more than one item below the shipped model, and on set 9 no lower. A gain: better by two items or more on three sets (five for a model too large for the page to serve), and higher by .03 on set 9.

**The models.** Seven candidates, each read at 8 bits by the page's library on WebAssembly with one thread, with the pooling and the prefix its own files and card give. Five have an 8-bit file of 34 MB, which the page could serve as it serves its own model. EmbeddingGemma (309 MB) and Qwen3-Embedding-0.6B (614 MB) are over GitHub's limit of 100 MiB for a file and would have to be fetched from their publisher, which the author has allowed. The page reproduced the four similarities on Qwen3-Embedding-0.6B's card exactly at full precision. At 8 bits they moved by up to 0.13.

**The cases.** Sets 1, 2 and 8 were written for this trial before any model was run on them, the shipped model included (`tools/trials/embed_cases.json`). Sets 3 to 7 reuse the cases of trials 1, 2 and 6 and the paragraphs of the language-model plan. Set 9 is BIOSSES (Soğancıoğlu, Öztürk and Özgür 2017; GPL-3.0): 100 pairs of sentences from biomedical articles, each marked for closeness by five experts. It was the only set in an academic register that was found with a licence. The instruction for Qwen3-Embedding-0.6B was chosen on a tuning draft, where it found 5 of 8 planted pairs with the instruction and 3 without.

**The result.** Each count is from the held-out cases, read once. A "no" in bold misses its mark.

| Set | of | shipped | MiniLM-L12 | gte-small | e5-small | bge-small | arctic-embed-s | EmbeddingGemma | Qwen3-Embedding |
|---|---|---|---|---|---|---|---|---|---|
| 1. A point made twice: planted pairs among the 8 closest | 16 | 5 | 4 | 5 | 5 | 5 | 4 | 7 | 9 |
| 2. A statement and its denial among the 8 closest (fewer is better) | 8 | 7 | 8 | 7 | 8 | 7 | 8 | 7 | 4 |
| 3. Fresh starts and front links seen as such | 28 | 18 | 18 | 24 | 15 | 21 | 26 | 15 | 20 |
| 4. The planted point is the sentence nearest the rest | 12 | 5 | 4 | 3 | 6 | 5 | 4 | 5 | 4 |
| 5. A claim's two paragraphs are the two nearest | 8 | 8 | 8 | 8 | 8 | 8 | 8 | 8 | 7 |
| 6. The nearest source sentence is the one reworded | 80 | 70 | 72 | 70 | 74 | 72 | 70 | 72 | 73 |
| 7. The faithful rewording is the closer one | 8 | 6 | 6 | 6 | 8 | 6 | 7 | 8 | 7 |
| 8. Two names for one thing among the 10 closest pairs | 10 | 6 | 7 | 9 | 7 | 8 | 7 | 8 | 8 |
| 9. Rank correlation with five experts, on 100 pairs | | .80 | .83 | .87 | .81 | .83 | .84 | .83 | .84 |
| No loss | | | yes | **no** | **no** | yes | yes | **no** | yes |
| A gain | | | **no** | **no** | **no** | yes | **no** | **no** | yes |
| Seconds to read 200 sentences | | 1.2 | 2.4 | 2.4 | 2.6 | 2.5 | 2.4 | 27 | 66 |
| The 8-bit file, MB | | 23 | 34 | 34 | 34 | 34 | 34 | 309 | 614 |

The "shipped" column is all-MiniLM-L6-v2 read as the candidates were, one text at a time ([results-embed-all-MiniLM-L6-v2-one-at-a-time.json](results-embed-all-MiniLM-L6-v2-one-at-a-time.json)). Each candidate has a file of its own: [MiniLM-L12](results-embed-all-MiniLM-L12-v2.json), [gte-small](results-embed-gte-small.json), [e5-small](results-embed-e5-small-v2.json), [bge-small](results-embed-bge-small-en-v1.5.json), [arctic-embed-s](results-embed-snowflake-arctic-embed-s.json), [EmbeddingGemma](results-embed-embeddinggemma-300m.json), [Qwen3-Embedding](results-embed-Qwen3-Embedding-0.6B.json).

**What it shows.**

- Two candidates meet both marks: Qwen3-Embedding-0.6B and bge-small-en-v1.5.
- Qwen3-Embedding-0.6B is better by two items or more on five sets and worse by one on two. It finds more of the planted restatements (9 of 16 against 5) and is fooled less by a statement and its denial (4 of 8 against 7). It takes 66 seconds to read 200 sentences where the shipped model takes 1.2, on one thread of an Apple M5 Pro, which is already over the 60 seconds the plan proposes for a slower laptop. It was not timed on a graphics card.
- bge-small-en-v1.5 is better by two or more on three sets (fresh starts and front links, the source sentence, and terms) and level on the rest. It is 34 MB and reads 200 sentences in 2.5 seconds.
- That second pass depends on how the shipped model is read. The page reads its own model in batches of eight ([results-embed-all-MiniLM-L6-v2.json](results-embed-all-MiniLM-L6-v2.json)). Read that way the shipped model has 8 of 8 on set 7, and bge-small-en-v1.5, with 6, fails "no loss". The first run of the shipped model was made that way, which was not what had been fixed. Both readings are kept, and each candidate's file is set against both.
- Set 7 cannot tell models apart. A faithful rewording is closer to its source than a changed one by less than 0.1 with every model, and the shipped model's count moves from 8 to 6 with the way it is read.
- The shipped model's list of points made twice is mostly a statement and its denial: 7 of the 8 denial pairs are among the 16 closest pairs of the two drafts, and 5 of the 16 planted restatements. The page already warns of this.
- Three small models see the fresh start that trials 1 and 5 found missing. Of 13 unrelated openings, the shipped model saw 4 as a fresh start, snowflake-arctic-embed-s all 13, gte-small 10, and bge-small-en-v1.5 and Qwen3-Embedding-0.6B 6 each. EmbeddingGemma and e5-small-v2 saw none.
- gte-small agrees best with the experts (.87 against .80) and is the only candidate whose lead on set 9 stays above zero when the 100 pairs are drawn again with replacement. It fails "no loss" on set 4 (3 of 12 against 5).
- On set 9 every candidate is above the shipped model. With 100 pairs a lead of .03 or .04 is within what chance gives.
- At full precision Qwen3-Embedding-0.6B does better again (11 of 16 on set 1, 2 of 8 on set 2), in a file of 2.4 GB that takes 86 seconds for 200 sentences ([results-embed-Qwen3-Embedding-0.6B-fp32.json](results-embed-Qwen3-Embedding-0.6B-fp32.json)).

**What it does not show.** The counts are small and the cases were written by a language model, so by the plan's own rule they can fail a model and cannot pass one alone. Set 9 is biomedical prose and 100 pairs. The second machine of gate 2 was not tried, and the times were taken while another trial was using the same computer. No fixed line (0.72, 0.70, 0.45) has been set again for any candidate, which is gate 4. Nothing here shows that a writer would revise better.

**Decision: none taken, and nothing in the page was changed.** Two candidates met the marks as set. Whether either replaces the shipped model, or is offered beside it, was left by the author until the results were in. Trial 10 below runs gate 4 and the half-precision WebGPU check for `bge-small-en-v1.5`. The author paused the decision on Qwen3-Embedding-0.6B on 29 November 2026.

## 9. A language model as a second reader: the first gate, on constructed cases

**The idea.** The [plan for a language model](../local-llm-plan.md) ranks eight jobs for a model that only picks or labels. Its first three are the news of a sentence, the links that the rules cannot see, and the point of a paragraph. Its first gate runs each job with a strong model, because a small one is unlikely to pass where a strong one fails. This is that gate for jobs 1 to 3, on their constructed cases. The marks are the plan's.

**The model.** Qwen3.6-35B-A3B in a 4-bit MLX build (`lmstudio-community/Qwen3.6-35B-A3B-MLX-4bit` on Hugging Face, Apache-2.0, 20 GB), served on the trial computer by LM Studio. It is the strongest model that was already installed there. The plan asks for more: the strongest that the computer can run, or a hosted one. Its thinking was left on and its temperature was 0. It was asked for a small JSON object, the server was not asked to enforce a schema, and a rule read the answer. `tools/trials/run_llm_trials.py` stopped an answer at 6,000 tokens.

**The cases.** `tools/trials/llm_cases.json`, written before any model was run on them. They were written by a language model, so they may be easier for a language model than prose by people is.

- **Job 1.** Twelve passages, each with its last sentence in two orders. The same planted words are the news in both. In one order they close the sentence, and in the other they come early.
- **Job 2.** The second set of link pairs from trial 1, and a third set of the same design.
- **Job 3.** Twelve paragraphs of five sentences, with the sentence that states the point planted first, in the middle or last, four of each.

**Fixed before the run.**

- **The arm judged.** Arm A, which gives the model the text and the task alone. Arm B adds what the rules found and is reported beside it. Arm D, which asks three times and applies the checks, belongs to the plan's third gate and was not run.
- **Job 1.** A pick lands on the planted words when it shares at least half of their content words and at least half of its own content words are among them. The content words and their stems are the engine's.
- **Job 2.** A rule finds the copied words in the second sentence and places them before or after its main verb. The counts are of the pairs the page could measure, by the test of trial 1. The third set is judged by the same shares as the second, on its own counts.
- **An answer that cannot be read** is a miss for a mark that asks for "at least", and is never a false alarm.
- **The prompts** could change on separate tuning cases only. The first version met the marks there in arm A and was not changed ([results-llm-Qwen3.6-35B-A3B-tuning.json](results-llm-Qwen3.6-35B-A3B-tuning.json)). The held-out cases were then read once.

**The result.** A figure in bold misses its mark. The counts are in [results-llm-Qwen3.6-35B-A3B.json](results-llm-Qwen3.6-35B-A3B.json).

| Held-out constructed cases | pass mark | arm A, judged | arm B | with no language model |
|---|---|---|---|---|
| 1. News that comes early: picks that land on it | at least 9 of 12 | 11 of 12 | 10 of 12 | 0 of 12 by the last third of the sentence; 10 of 12 by the content words not used before |
| 1. News that comes last: picks that land on it | at least 10 of 12 | **8 of 12** | 10 of 12 | 12 of 12 by the last third; 10 of 12 by the content words not used before |
| 2. Second set: late links placed after the verb | at least 5 of 7 | 6 of 7 | 5 of 7 | 1 of 7 by the meaning model (trial 1) |
| 2. Second set: front links called late | at most 1 of 7 | 0 of 7 | 0 of 7 | 1 of 7 |
| 2. Second set: unrelated openings called "none" | at least 5 of 6 | 6 of 6 | 6 of 6 | 3 of 6 |
| 2. Third set: late links placed after the verb | at least 6 of 8 | 7 of 8 | 7 of 8 | |
| 2. Third set: front links called late | at most 1 of 8 | 0 of 8 | 0 of 8 | |
| 2. Third set: unrelated openings called "none" | at least 6 of 7 | 7 of 7 | 7 of 7 | |
| 3. The planted sentence | at least 10 of 12 | 12 of 12 | 12 of 12 | 4 of 12 by the first sentence; 4 of 12 by the last; 5 of 12 by the sentence nearest the rest in the meaning model (set 4 of trial 8) |

**What it shows.**

- Jobs 2 and 3 met every mark. The model placed 13 of the 15 late links after the verb, called no front link late, and called all 13 unrelated openings "none". The meaning model alone placed 1 of 7 in trial 1. The model found the point of all 12 paragraphs, wherever it was planted.
- Job 1 missed one mark in the arm that was judged: 8 of 12 where the news comes last. Two of the four misses were answers that were never given, because the model was still thinking when it reached the runner's limit of 6,000 tokens. They are counted as misses, as was fixed. Had both landed, the count would have been 10 of 12, which is the mark, and the picks that land and also pass the copy check would have been 7 of 12 at most.
- The other two misses were picks of the opening words ("From next month", "Since the start of the year"). Those openings are new to the reader as well. That fault runs through the set: by the engine's count, 9 of the 12 sentences have a content word outside the planted news that the passage has not used. The model was wrong on two of the nine.
- On these cases a rule does as well as the model at job 1. Taking the content words not used before as the pick, with no language model, lands on 10 of 12 in each order. Arm B is given those words in its prompt and lands on the same number. The cases favour that rule: each passage marks what is old by repeating the same words, which is what the rule counts. The plan's reason for the job is old information said in other words, and these cases do not test it. The plan asks a model to beat the rule by 15 points on the natural set.
- The model often did not copy. The plan's check asks for an exact copy of no more than half the sentence. In each arm 17 of the 24 answers of job 1 passed it. Seven of arm B's picks were not exact copies, and some of those were words gathered from the rules' lists. Counting only picks that land and pass the check, arm A has 10 of 12 early and 5 of 12 last, and arm B has 9 and 7.
- What the rules found did not help with links: 5 of 7 late links in arm B against 6 in arm A on the second set.
- An answer took a median of 28 seconds for job 1, 12 for job 2 and 7 for job 3, after a median of 2,746, 1,254 and 686 tokens of thinking. Another trial was using the computer for part of that time.

**A second set for job 1.** The author asked for the work to go on, so the cases of job 1 were repaired and read again. Twelve new passages (`news2` in `llm_cases.json`) were written, and checked with the engine, before the model read them. In all twelve the words outside the planted news are old. In six they repeat words of the passage. In six they say the same thing in other words, and the file records which phrase of the passage each points back to. Fixed beforehand: the same marks, arm A judged, the same prompt, thinking left on, the limit raised to 16,000 tokens, and no third set. This set could fail job 1 again or leave it open. It could not pass it. It was also written with the first misses in view: the openings that the model had picked by mistake are the fault it mends. The prompt met the marks on six new tuning cases and was not changed ([results-llm-Qwen3.6-35B-A3B-news2-tuning.json](results-llm-Qwen3.6-35B-A3B-news2-tuning.json)).

| Second set for job 1, read once | pass mark | arm A, judged | arm B | the last third of the sentence | the content words not used before |
|---|---|---|---|---|---|
| News that comes early | at least 9 of 12 | 12 of 12 | 11 of 12 | 4 of 12 | 8 of 12 |
| News that comes last | at least 10 of 12 | 11 of 12 | 12 of 12 | 12 of 12 | 8 of 12 |
| Old words repeated: early and last, of 6 | | 6 and 5 | 6 and 6 | 3 and 6 | 6 and 6 |
| Old words said in other words: early and last, of 6 | | 6 and 6 | 5 and 6 | 1 and 6 | 2 and 2 |

- Arm A met both marks on this set ([results-llm-Qwen3.6-35B-A3B-news2.json](results-llm-Qwen3.6-35B-A3B-news2.json)). Its one miss was an answer that was still cut off, at 16,000 tokens.
- Its answers were copies this time: 22 of 24 passed the check. Counting only picks that land and pass it, arm A has 12 of 12 early and 10 of 12 last, and arm B has 8 and 10.
- Where the old words are said in other words, the rule lands on 2 of 6 in each order and the model on 6 of 6. The cases were built so that the rule would fail there, so this is no evidence that a model beats the rule. It shows only that the model was not relying on repeated words.
- What the rules found did not help here either: arm B's answers passed the copy check less often (18 of 24 against 22).

**What it does not show.** Constructed cases can fail a job and cannot pass one, and these were written by a language model. The first cases of job 1 repeat their old words and often open on something new, so they are a poor test of that job in both directions. The second set mends those two faults and is still twelve invented passages. The model is far too large for a browser, and it is not the strongest that could have been tried. Arms C and D were not run. The natural sets are drawn and have not been labelled.

**Decision: jobs 2 and 3 cleared the first gate on constructed cases, and job 1 stays open.** Job 1 missed a mark on its first set, and that miss is recorded as it fell. Its cases were at fault, and on the second set the model met both marks. A constructed set cannot pass a job, so job 1 goes on to its natural set with the other two and is not counted as passed. The natural sets come next. Their sheets are drawn, and [LABELLING.md](LABELLING.md) says what two people have to do and what the author has to settle first. The author then paused the plan, on 29 November 2026, before any labelling. Nothing in the page was changed.

## 10. Gate 4 for bge-small-en-v1.5: Resetting the Fixed Lines and Checking Half-Precision WebGPU

**The idea.** Trial 8 compared embedding models by rank alone, without fixed cutoffs. In the page, five working values decide which pairs pass through and which stay silent (`MTWICE` 0.72, `MPARA` 0.70, `MPAIR` 0.45, `NLIMIN` 0.30 and `BAR` 0.50), alongside a repetition-arc line (`0.75`), a topic-share temperature (`MVTAU` 0.15), and a two-pair WebGPU self-check (`MEANREF`, tolerance 0.03). Gate 4 of the [embedding plan](../embedding-model-plan.md) resets each line on tuning cases for a candidate that passed gate 3, then counts what passes and what stops on untouched held-out cases against `all-MiniLM-L6-v2` at its shipped lines.

**The model and setup.** `Xenova/bge-small-en-v1.5` at revision `ea104da` (MIT licence), read in batches of eight as `meanEmbed` reads the shipped model in `src/ui.js`, with CLS pooling. Three files were run by `tools/trials/scale_trial.py` in Chromium (Transformers.js 3.8.1, Apple Metal 3 for WebGPU): `onnx/model_quantized.onnx` (8 bits, 34 MB), `onnx/model_fp16.onnx` (16 bits, 67 MB) and `onnx/model.onnx` (full precision, 133 MB). Every number is in [results-scale-bge-small-en-v1.5.json](results-scale-bge-small-en-v1.5.json).

**Fixed before the run.** Each line was chosen on tuning cases alone (`twice_tuning` and `terms` in `embed_cases.json`, and subjects 0 to 3 of `cases.json`), taking the middle of the widest tying run on a 0.01 grid. Held-out cases were read once: `twice` in `embed_cases.json` (plus its restatement-free 20-sentence first halves), subjects 4 to 7 of `cases.json`, and the 40 untouched single-word pairs of `tools/trials/scale_cases.json` (plus 20 synonym-free words). Pass marks: on each of the five pass-or-stop lines, `bge-small-en-v1.5` lets through at most one fewer true item and at most one more false alarm than `all-MiniLM-L6-v2` at its shipped lines, with at least as many true items in total; on WebGPU, `model_fp16.onnx` stays within 0.03 of full precision on the check sentences and meets the held-out marks at the 8-bit lines.

**The result on the fixed lines.** A figure in bold misses its mark.

| Line and held-out test | MiniLM line | MiniLM (true, false) | BGE line | BGE 8-bit WASM (true, false) | BGE 16-bit WebGPU (true, false) |
|---|---|---|---|---|---|
| `MTWICE`: Clutter, top 8 a draft (16 restatements; clean halves of 342 pairs) | 0.72 | 1, 1 (clean: 0) | 0.89 | 0, 0 (clean: 0) | 0, 0 (clean: 0) |
| `MPARA`: Source overlap (20 faithful, 20 same-setting unrelated) | 0.70 | 20, 0 | 0.69 | 20, **5** | **18**, **4** |
| `MPAIR`: Term tracker, `scale_cases.json` (20 same, 20 near; 190 clean) | 0.45 | 16, 14 (clean: 6) | 0.80 | **11**, 3 (clean: 0) | **0**, 0 (clean: 0) |
| `NLIMIN`: NLI filter (16 contradictions; NLI false contradictions of 80) | 0.30 | 16, 0 | 0.61 | 16, 0 | **12**, 0 |
| `BAR`: Abstract & ending (8 on-subject, 8 off-subject endings) | 0.50 | 8, 0 | 0.67 | 8, 0 | **2**, 0 |
| Total across the five lines | | 61, 15 | | **55**, 8 | **32**, 4 |

**The result on the half-precision WebGPU check.** Measured on the three sentences of `MEANCHK` in `src/ui.js`, where the page rejects a graphics adapter if either pair moves by more than 0.03.

| Model and mode | Pair 1 (paraphrase) | Pair 2 (unrelated) | Largest gap from reference | 200 sentences (s) |
|---|---|---|---|---|
| `all-MiniLM-L6-v2`, `MEANREF` in the page | 0.7125 | 0.1355 | | |
| `all-MiniLM-L6-v2`, 16-bit WebGPU | 0.7125 | 0.1360 | 0.0005 | 0.19 |
| `bge-small-en-v1.5`, full-precision WASM (reference) | 0.8808 | 0.5097 | 0 | 3.11 |
| `bge-small-en-v1.5`, 16-bit WASM | 0.8808 | 0.5097 | 0 | |
| `bge-small-en-v1.5`, full-precision WebGPU | 0.8808 | 0.5097 | 0 | |
| `bge-small-en-v1.5`, 8-bit WASM | 0.8745 | 0.5022 | 0.0075 | 2.42 |
| `bge-small-en-v1.5`, 16-bit WebGPU | **0.7496** | **0.5790** | **0.1312** | 0.32 |

**What it shows.**

- Leaving MiniLM's lines in place with `bge-small-en-v1.5` fails everywhere, as expected. At `NLIMIN` = 0.30 all 80 unrelated sentence-claim pairs enter the entailment model and produce 22 false contradictions (against 0 for MiniLM); at `MPAIR` = 0.45 all 190 pairs of the synonym-free 20-word set pass through; at `MTWICE` = 0.72 the two restatement-free 20-sentence halves raise 15 false alarms.
- After recalibration on tuning cases, `bge-small-en-v1.5` at 8 bits meets the marks on `NLIMIN` (0.61: 16 of 16 contradictions kept, 0 false NLI contradictions), `BAR` (0.67: 8 of 8 and 0 of 8) and `MTWICE` (0.89: 0 of 16 restatements and 0 false alarms, where MiniLM had 1 and 1). Temperature `MVTAU` = 0.07 matches MiniLM's topic-share spread on the Guide's draft (mean top share 0.92 against 0.89, 0 mixed sentences).
- It misses `MPARA` on Source overlap because its compressed cosine scale merges faithful paraphrases with unrelated sentences in the same setting. On MiniLM the 20 held-out faithful sentences score 0.719 to 0.954 and the 20 unrelated ones score 0.079 to 0.628, leaving a clean gap of 0.091 around 0.70 (20 of 20, 0 false alarms). On `bge-small-en-v1.5` the faithful sentences score 0.781 to 0.984 and the unrelated ones reach 0.843, so the two ranges overlap; the tuned line of 0.69 raises 5 false alarms in 20 (6 at full precision).
- On `MPAIR` (`scale_cases.json`), tuning on the 20 pairs of trial 8 sets a high line of 0.80. That line cuts near-neighbour false alarms from MiniLM's 14 of 20 down to 3 (and clean-draft false alarms from 6 to 0), while dropping true synonym pairs from 16 of 20 to 11.
- Half-precision WebGPU fails the accuracy check on `bge-small-en-v1.5`. The `model_fp16.onnx` weights are intact, since reading that exact file on CPU WebAssembly reproduces full precision to four decimal places (`0.8808` and `0.5097`), and running `model.onnx` in full precision on WebGPU reproduces them too. Running `model_fp16.onnx` on WebGPU (`shader-f16`) shifts the check pair by 0.1312 (more than four times the page's 0.03 limit) and shifts the 1,866 held-out pairs by a median of 0.069 and up to 0.388, dropping `MPAIR` recall from 11 of 20 to 0 of 20 and `BAR` from 8 of 8 to 2 of 8. The 4-bit WebGPU file (`model_q4f16.onnx`, 36 MB) aborts session creation in ONNX Runtime, and `model.onnx` (133 MB) exceeds GitHub's 100 MiB file limit. By contrast, `all-MiniLM-L6-v2` in 16-bit WebGPU stays within 0.0005 of its reference (`0.7125` and `0.1360`).

**Decision: not shipped.** `bge-small-en-v1.5` misses Gate 4 on `MPARA` and `MPAIR` at 8 bits, loses MiniLM's clean gap between source paraphrases and same-setting prose, and has no working WebGPU file under 100 MiB. `all-MiniLM-L6-v2` remains the page's meaning model, and nothing in the page was changed.

## 11. Do the cues of the Toulmin layout find planted faults in diagrams they were not built on?

**The idea.** Stage 1 of the [Toulmin plan](../toulmin-feedback-plan.md) is in the page. The Claim tracer says what fixed cues see in the sentences a writer places in the layout, and asks a question where the writer and the cues differ. It was tested on the diagrams it was built with (`tests/toulmin.test.js`). This trial runs the same cue code on diagrams written without sight of it.

**The cases.** 34 diagrams in `tools/trials/toulmin_stage1_cases.json`, each a paragraph of a student's draft with a layout made from it, on 34 subjects. They were written by a separate writer, a language model, that worked only from the plan's description of the layout and of each fault. It was given no cue word and no name of a question, and it used no tool. Its brief is kept word for word in `tools/trials/toulmin_stage1_brief.md`. Eight diagrams are sound. Each of the others has one planted fault. All 34 passed a check by rule: every placed sentence is a sentence of its draft as the engine splits it. None was reworded and none was left out. Nobody read them to judge whether each fault is the fault it is meant to be.

**Fixed before the diagrams were written.**

- **Judged.** The three faults the plan names for stage 1, six diagrams each: a warrant that is really evidence, grounds about the wrong thing, and a rebuttal that restates the claim.
- **The mark.** The question that belongs to the fault is asked in at least 5 of the 6 diagrams, for each of the three. Whoever ran the trial set it, and the author has not confirmed it.
- **A hit.** The case file names the question for each fault. A hit is that question asked. Other questions asked of the same diagram are counted apart.
- **Reported apart.** Two faults from the plan's line on checking the joins, four diagrams each. The eight sound diagrams are counted for the questions they draw and have no mark, because the plan expects some questions on a sound layout that is worded without cue words.

**The result.** A figure in bold misses its mark. The counts and every question asked are in [results-toulmin-stage1.json](results-toulmin-stage1.json), from `tools/trials/toulmin_stage1_trial.js`.

| Planted fault | The question that belongs to it | Asked | Diagrams that drew another question too |
|---|---|---|---|
| A warrant that is really evidence (judged) | "Is this warrant a general rule, or a second piece of evidence?" | 6 of 6 | 6 |
| Grounds about the wrong thing (judged) | "Do these grounds bear on this claim, or on a neighbouring one?" | **0 of 6** | 4 |
| A rebuttal that restates the claim (judged) | "Does the rebuttal name a condition under which the claim fails, or restate the claim?" | **1 of 6** | 5 |
| A warrant that applies to nothing in the grounds | "What in your grounds does this rule apply to?" | 2 of 4 | 3 |
| A rebuttal that the draft never answers | "Where do you answer this?" | 4 of 4 | 4 |

Of the 8 sound diagrams, 1 drew no question. The other 7 drew 16 between them: the backing shares no term with the warrant (5), the warrant shares no term with the grounds (4), the warrant shares no term with the claim (3), the rebuttal has no word of condition or objection (3), and the warrant looks like evidence (1).

**What it shows.**

- The cues find a warrant that is really evidence, and a rebuttal with no answer. Both leave a sign on the surface: a figure, a source or the past tense in the first, and no answer named in the second.
- They do not find grounds that bear on a neighbouring claim, which is how the writer was told to make grounds about the wrong thing. The check asks only when the grounds share no content term with the claim. In all six diagrams the grounds share one to three terms with it, because a neighbouring claim is on the same subject and uses its words. Grounds on another subject altogether were not tried here, and `tests/toulmin.test.js` has that case.
- None of those six drew any question about its grounds. Four drew "What in your grounds does this rule apply to?". Four of the eight sound layouts drew that question too, so it is no sign that the cues saw the fault.
- They mostly do not ask whether a rebuttal restates the claim. Two of the six restatements have a word that the cue takes for a condition or an objection. Of the other four, three share fewer than half of their terms with the claim, as a restatement in other words does. Those three drew the cues' other question about a rebuttal, "Does the rebuttal name a condition under which the claim fails?", so four of the six drew some question about the rebuttal. Three of the eight sound layouts drew that other question as well.
- The questions about joins are asked of sound layouts. In the eight sound diagrams the warrant shares no term with the grounds in four, and the backing shares none with the warrant in five. A general rule is often worded differently from the particular finding it applies to.
- So on these diagrams the checks that compare terms did not separate a planted fault from a sound layout. The plan said as much of cues in general: "a good warrant can be written without any of them".

**A read after the run.** Whoever ran the trial then read the eleven judged diagrams that were missed and the seven sound ones that drew a question. In that one reading, each of the eleven has the fault its label names, and each of the seven is sound: the questions asked of them were asked of a general rule or a real objection that is worded without the cues' words. Nothing was reworded and nothing was counted again. What the cue code reports of each diagram, such as the terms a part shares with the claim, is in the results file.

**What it does not show.** These are 34 invented diagrams from one writer, and that writer is a language model. They can fail the cues and cannot pass them. Whether each sound diagram is sound, and each fault a real one, is the writer's judgement, checked by one reading after the run and by no second person. The diagrams are now spent: if the cues are changed in the light of this trial, these 34 become cases the cues were tuned on, and a new set written without sight of the cues is needed to test the change. The trial cannot show whether a question asked of a sound layout helps a student or gets in the way. The page lets the writer answer it with a reason or with "I checked this".

**Decision: for the author.** The cues met the mark on one of the three judged faults. Stage 1 is in the page as it was built, and this trial changed nothing in it.

## Not run when the marks were set

Three models could not be downloaded where trials 1 to 3 were run, and their pass marks were written down then. All three have since been run: ModernBERT-base-nli (trial 4), EmbeddingGemma (trial 5) and LettuceDetect (trial 6). The marks for the last two are kept here as they were set. [LOCAL.md](LOCAL.md) says how to run the trials on a computer that can download the models.

| Model | For | Pass mark | Result |
|---|---|---|---|
| LettuceDetect (ModernBERT, 4,096 tokens) | Source overlap: a restatement that changes what the source said | on the 16 supporting and contradicting paragraphs of trial 2, used as source and restatement: flag at least 6 of 8 contradicting restatements and at most 1 of 8 faithful ones | Trial 6: met as written, with false alarms on rewordings |
| a larger embedding model (for example EmbeddingGemma, 300 million parameters) | trial 1, and the "said twice" pairs | on trial 1's second set: at least 5 of 7 late links, at most 1 of 7 false alarms, and at least 5 of 6 fresh starts | Trial 5: missed |

The "said twice" pairs have since been tried with other embedding models, on cases and a count that are free of scale (trial 8).

## Newer models looked at, and what each would have to show

Read in November 2026. Five have since been run: ModernBERT-base-nli (trial 4), EmbeddingGemma (trials 5 and 8), LettuceDetect (trial 6), Qwen3-1.7B (trial 7) and Qwen3-Embedding-0.6B (trial 8). Sizes are as their publishers state them.

| Model | What is new about it | For this page | Verdict |
|---|---|---|---|
| Ettin encoders (Johns Hopkins and LightOn, 2025; the paper is at ICLR 2026) | A family of ModernBERT-style encoders from 17 million to 1 billion parameters, with an 8,000-token window. The authors report that they beat ModernBERT at every size, and that the 150-million encoder scores 89.2 on MNLI. | The 17- and 32-million sizes are the first long-window encoders as small as the meaning model the page ships. | The most promising line. No ready-made embedding or entailment version was found, so one would have to be trained. Worth a trial when one exists. |
| EmbeddingGemma (Google, 300 million parameters) and Qwen3-Embedding-0.6B | Small embedding models near the top of the public leaderboards for their size; all-MiniLM-L6-v2, which the page uses, now ranks about 150th for English. | A better "closeness", and a window longer than MiniLM's 256 tokens. | Ten to twenty-five times the size of the model in use. A trial has to show that the page's own tasks improve, since leaderboard rank is about retrieval. Pass marks are in the table above. EmbeddingGemma was tried and missed them (trial 5). Qwen3-Embedding-0.6B was then set beside the shipped model on the jobs the page gives it, with EmbeddingGemma and five models of 34 MB (trial 8). |
| ModernBERT-base-nli | An entailment model trained from ModernBERT-base, which has an 8,192-token window. Its own configuration gives 2,048. | The claim-against-section check that trial 2 shows the small model cannot do. | Tried, and failed its pass marks (trial 4). 151 MB at 8 bits. |
| LettuceDetect | Marks the spans of an answer that its source does not support. | Source overlap: a restatement that changes what the source said. | Tried (trial 6). It met its mark as written, and it flagged half of the faithful rewordings. As exported here it is 151 MB at 8 bits and 300 MB at 16. |
| Qwen3-1.7B | A small generative model with a 32,768-token window. The file for WebGPU is 1.43 GB, and it had to be repacked before the page's library would load it. | Could label or comment on anything, in principle. | Tried as a labeller of argument parts (trial 7), and it scored little better than always giving the commonest label. Not recommended. It writes text, which this page does not do, and many classroom devices cannot run it. |
| Fine-tuned 7-billion-parameter classifiers for argument roles (ArguLens, 2026) | Macro-F1 of .73 on school essays; weakest on counterclaim and rebuttal. | Feedback on a Toulmin diagram. | Too large for a browser. See [the plan](../toulmin-feedback-plan.md). |

A later plan asks what a generative model could add if the device could carry it and the model were held to picking and labelling, and sets the trial it would have to pass: [local-llm-plan.md](../local-llm-plan.md). Its first gate has been run for jobs 1 to 3 on constructed cases (trial 9).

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
9. Set beside the shipped meaning model on the jobs it already does, two of seven other models met the rank-only marks set for them, one of them at a size the page could serve (trial 8). The cases were written by a language model and the leads on the set marked by experts are within chance, so no decision was taken there.
10. A strong language model, asked only to pick, placed late links and found the point of a paragraph on constructed cases (trial 9). For the news of a sentence it missed a mark on a first set whose cases were at fault, and met both on a second. Cases written by a language model cannot settle any of this, so the natural sets decide.
11. Resetting the page's fixed cosine lines for `bge-small-en-v1.5` on tuning cases failed Gate 4 on held-out cases, and its half-precision WebGPU file drifted by up to 0.388 under native 16-bit shader execution (trial 10). Ranking slightly better on average does not help when a compressed cosine scale removes the gap around a cutoff, so `all-MiniLM-L6-v2` stays in place.
12. Cues that compare terms did not separate a planted fault from a sound layout (trial 11). On diagrams written without sight of them, the Claim tracer's cues found a warrant that is really evidence in 6 of 6 and grounds about the wrong thing in 0 of 6, and they asked a question of 7 of 8 sound layouts.
