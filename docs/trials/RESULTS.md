# Trials of the optional models

What was tried, what it showed, and what was decided. The numbers for trials 1 to 3 are in [results.json](results.json) and come from `tools/trials/run_trials.py`, which drives the page itself with the two models it ships: the meaning model (all-MiniLM-L6-v2, 8-bit) and the entailment model (nli-deberta-v3-xsmall, 8-bit). Trials 4 to 10 try models that the page does not ship. Trials 11, 12, 22 and 23 try the cues of the Toulmin layout, which use no model, and trial 13 tries the shipped meaning model on that layout. Trial 27 tests a rule that pairs the sentences of two editions, and uses no model. Each has results files of its own, which its section names. Most of the cases are invented texts in the case files of `tools/trials/` (`cases.json`, `embed_cases.json`, `llm_cases.json`, `scale_cases.json`, `toulmin_stage1_cases.json`, `toulmin_stage1_cases_2.json` and `toulmin_stage2_cases.json`). They are small sets, written to answer one question each, and they show what a model can and cannot do here. They are not benchmarks. Trials 3, 7 and 8 also read published corpora, which are kept outside the repository.

Run on 29 November 2026 with version 0.50.0. Trials 4 to 13 were run the same day, on a computer that could download their models.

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

**Decision: for the author.** The cues met the mark on one of the three judged faults. Stage 1 is in the page as it was built, and this trial changed nothing in it. The author then asked for the checks that compare terms to be reworked, and trial 12 tests that rework.

## 12. Do the reworked cues of the Toulmin layout pass on a second set of diagrams?

**The idea.** Trial 11 found that the checks that compare terms did not separate a planted fault from a sound layout. The author asked for those checks to be reworked. The rework was made in the light of trial 11, so the 34 diagrams of that trial became cases it was tuned on. This trial runs the reworked cues once on a second set, written without sight of any cue.

**What was reworked.**

- **The joins of the warrant and of the backing.** A warrant that shares no content term with the grounds or with the claim, and backing that shares none with the warrant, drew three questions. They now draw an observation. It says what was seen and that it can happen in a sound layout, it keeps the question, and it asks for no answer. It is not counted among the open questions.
- **The wording of the rebuttal.** Two questions became one. The first build asked whether a rebuttal restates the claim when the two shared half of their terms, and asked a second question of a rebuttal with no word of condition, concession or objection. The rework asks "Does the rebuttal name a condition under which the claim fails, or restate the claim?" of a rebuttal that has no word of objection, doubt, exception or denial. It adds "could", "might", "may" and "would", words of denial such as "not", and verbs of saying to the words it reads, and it no longer takes a bare "if", "when" or "where" for an exception. This goes past the comparing of terms, because the list of words changed too.
- **Left as it was.** The question about grounds that share no term with the claim. It asked nothing in trial 11 and still catches grounds on another subject. Every other cue was left as well.

On the 34 diagrams of trial 11 the reworked cues ask the rebuttal's question of 6 of 6 restatements and of 0 of 28 real rebuttals, and 7 of the 8 sound layouts draw no question ([results-toulmin-stage1-rework-tuning.json](results-toulmin-stage1-rework-tuning.json)). That is a record of tuning and not a test.

**The cases.** 34 diagrams in `tools/trials/toulmin_stage1_cases_2.json`, on 34 subjects that the first set did not use, in the same six kinds and the same numbers of each. The writer was a language model started for this one job, and a different model from the writer of the first set. It read the brief of the first set, word for word, with one paragraph added that names the 34 subjects already taken (`tools/trials/toulmin_stage1_brief_2.md`). The first writer had its brief as its whole prompt and used no tool. This writer was handed the brief as a file, and the record of its run shows one use of a tool, the read of that file. All 34 diagrams passed the check by rule, so none was sent back and none was left out. Before the run, whoever ran the trial saw the first diagram, at the top of the writer's message, and the list of the 34 subjects. The cue code was already fixed by its sha256, and nothing else of the set was read.

**Fixed before the diagrams were written.** All of it is in the head of the case file, with the sha256 of the cue code. The results file records that the code that ran is the code that was fixed.

- **Judged.** Two faults, six diagrams each, with a mark of 5 of 6: a warrant that is really evidence, whose code the rework did not change, and a rebuttal that restates the claim.
- **Two marks on staying quiet.** At least 6 of the 8 sound layouts draw no question at all. At most 3 of the 28 diagrams whose rebuttal is a real one are asked the question that belongs to a restatement. Trial 11 had no mark of this kind.
- **Not expected.** Grounds that bear on a neighbouring claim. The rework does not try to find them, and the case file said so before the run. The count has no mark.
- **Reported apart.** A warrant that applies to nothing in the grounds, which now draws an observation and no question, and a rebuttal that the draft never answers, whose code was not changed.
- **Who set the marks.** Whoever ran the trial. The author has not confirmed them.

**The result.** A figure in bold misses its mark. The counts and every question asked are in [results-toulmin-stage1-set2.json](results-toulmin-stage1-set2.json), from `tools/trials/toulmin_stage1_trial.js`.

| What was counted | Mark | Reworked cues |
|---|---|---|
| A warrant that is really evidence is asked "Is this warrant a general rule, or a second piece of evidence?" (judged) | at least 5 of 6 | 5 of 6 |
| A rebuttal that restates the claim is asked "Does the rebuttal name a condition under which the claim fails, or restate the claim?" (judged) | at least 5 of 6 | **3 of 6** |
| Sound layouts that draw no question | at least 6 of 8 | **0 of 8** |
| Real rebuttals that are asked the question that belongs to a restatement | at most 3 of 28 | **4 of 28** |
| Grounds about the wrong thing are asked "Do these grounds bear on this claim, or on a neighbouring one?" | none | 4 of 6 |
| A warrant that applies to nothing in the grounds draws the observation on its joins | none | 3 of 4 |
| A rebuttal that the draft never answers is asked "Where do you answer this?" | none | 4 of 4 |

The 8 sound layouts drew 9 questions between them: a grounds sentence names no figure, source or observation (6), the grounds share no term with the claim (1), the claim has no qualifier (1), and the rebuttal has no word of objection or doubt (1).

**Beside the cues of trial 11, on the same diagrams.** This comparison was not planned before the run. It was made after it, from a kept copy of the cue code that trial 11 ran (`tools/trials/toulmin_stage1_cues_trial11.js`). That code had not been run on these diagrams either. Its counts are in [results-toulmin-stage1-set2-cues-of-trial-11.json](results-toulmin-stage1-set2-cues-of-trial-11.json).

| On the 34 diagrams of the second set | Cues of trial 11 | Reworked cues |
|---|---|---|
| Questions asked in all | 101 | 57 |
| Restatements asked the question that belongs to them | 0 of 6 | 3 of 6 |
| Restatements asked any question about the wording of the rebuttal | 5 of 6 | 3 of 6 |
| Real rebuttals asked a question about their wording | 19 of 28 | 4 of 28 |
| Sound warrants asked about their joins | 9 of 24 | 0 of 24 |
| Diagrams asked about the join of the backing | 9 of 34 | 0 of 34 |
| Diagrams asked about a figure, source or observation in the grounds | 29 of 34 | 29 of 34 |
| Sound layouts that draw no question | 0 of 8 | 0 of 8 |

**What it shows.**

- **The reworked cues met one of their four marks.** The mark they met is on code the rework did not change.
- **A list of words does not find a restated rebuttal.** Three of the six restatements have a word that the cue reads as doubt, exception or denial, among them "not", "would not" and "may". Four real rebuttals were asked the question. Each states its objection flatly, as another cause, an exception or a finding that points the other way, with no such word. `tests/toulmin.test.js` had pinned both limits before the run, on sentences made up for it.
- **A restated rebuttal has now been missed in three ways.** By shared terms: 1 of 6 in trial 11, and 0 of 6 on this set with the same code. By a list of words: 3 of 6 here. By closeness in meaning: 3 of 6 and then 1 of 6 at the page's line of 0.72 ([trial 13](#13-does-the-meaning-model-see-the-joins-of-a-toulmin-layout)).
- **Half of the questions on this set come from a cue the rework did not touch.** The cue for grounds asks when a grounds sentence names no figure, source or observation. It asked nothing on the first set, and it asked 29 of the 34 diagrams here, 6 of the 8 sound ones among them. The two sets differ in how their grounds were written. Every diagram of the first set places one grounds sentence, and all 34 cite a source. Every diagram of the second places two, and none of the 68 cites one. The cue sees a figure or an observation in 30 of the 68. With that one question left out, 5 of the 8 sound layouts would draw none. That count was made after the run and is not a mark.
- **The question about grounds on another subject is no find.** It was asked of 4 of the 6 diagrams whose grounds are about the wrong thing, and of 4 of the 28 others. It asks of each grounds sentence apart, and this set has two in every diagram.
- **The observation on the warrant is shown on sound warrants too.** It was shown on 3 of the 4 planted rules about something else and on 9 of the 24 sound warrants. Four planted diagrams are too few to say that it tells the two apart.
- **The rework asks fewer questions than the cues it replaces.** On the same 34 diagrams it asked 57 against 101, and it asked 4 of 28 real rebuttals about their wording against 19 of 28. The cues of trial 11 asked 5 of 6 restatements some question about their wording, while asking 19 of 28 real rebuttals one as well.

**A read after the run.** Whoever ran the trial then read the six restatements, the four real rebuttals that were asked, and the one warrant that is evidence and was missed. In that one reading each is what its label says. The missed warrant is a second finding stated in the present tense with no figure and no source, so the cue saw a general rule. Nothing was reworded and nothing was counted again.

**What it does not show.**

- These are 34 invented diagrams from one writer, and that writer is a language model. They can fail the cues and cannot pass them. Whether each fault is the fault it is meant to be is the writer's judgement, checked for eleven diagrams by one reading and by no second person.
- The two sets differ in more than their subjects. Another model wrote the second, it was handed its brief as a file and not as its prompt, and it placed two grounds sentences where the first placed one. The fall from the first set to the second cannot be put down to the rework alone. Part of it is that the rework was tuned on the first writer's habits, which is what a second set is for.
- The mark on sound layouts counted every question, and it was set after a first set on which the cue for grounds never asked. The trial cannot say what the rework alone did to sound layouts beyond the count given above.
- The second set is now spent as well. A further change to the cues needs a third.
- The trial cannot show whether an observation that asks for no answer helps a student, or whether a question asked of a sound layout gets in the way.

**Decision: for the author.** The reworked cues met one of their four marks, on code that was not changed, so the rework has not passed its test. It is in the page as it was tested. The cues it replaced missed their marks in trial 11 and ask more questions of the same diagrams. Three things are now known and are the author's to act on: no rule or model tried here finds a restated rebuttal, the checks that compare terms are no sign of a fault, and the cue for grounds asks of nearly every layout once a writer places two grounds sentences without a citation. The choices are to keep the rework, to go back to the first build, or to stop asking about the wording of a rebuttal.

## 13. Does the meaning model see the joins of a Toulmin layout?

**The idea.** Stage 2 of the [Toulmin plan](../toulmin-feedback-plan.md) adds the meaning model's view of a layout, as an optional layer labelled as AI. The plan names three ideas. Trial 11 suggested two more, and both were written down before any model was run on them.

1. A bridge score for the warrant: is it close in meaning to both the grounds and the claim, or to one only?
2. The sentences a writer did not choose that are nearest the chosen grounds, as sentences that might be grounds too.
3. A flag when the rebuttal is far from the claim.
4. From trial 11: are grounds that bear on a neighbouring claim further from the claim than sound grounds are?
5. From trial 11: is a rebuttal that restates the claim closer to it than a real rebuttal is?

Nothing was built into the page. The model is the one the page ships, `all-MiniLM-L6-v2`, embedded inside the built page in batches of eight, as `meanEmbed` does it.

**Two runs.** The ideas were tried twice, on different cases.

- **An earlier run on constructed cases.** Another worker left `tools/trials/toulmin_stage2_cases.json`, `tools/trials/toulmin_stage2_trial.py` and four results files on 29 November 2026, with no write-up. There are 8 tuning cases and 12 held-out cases. Each has a claim and two grounds. Each has six warrants: a bridge in other words, a bridge in the same words, a rule about the grounds only, a rule about the claim only, an unrelated rule, and the bridge turned round to say the opposite. Each has two planted grounds with no figure and no source among six unchosen sentences. Each has four rebuttals: on the point in other words, on the point in the same words, on a neighbouring matter, and unrelated. The same worker wrote the cases, the formulas and the marks, so the cases were not written blind. The run is reported here as it was made.
- **A run on diagrams written without sight of any code.** Set 1 is the 34 diagrams of trial 11 (`tools/trials/toulmin_stage1_cases.json`). Set 2 is the second set, written to the same brief on other subjects for trial 12 (`tools/trials/toulmin_stage1_cases_2.json`). Its diagrams did not exist when the marks and the formulas were fixed, and it was read once, after the lines chosen on set 1 had been written into the marks file. The runner is `tools/trials/toulmin_stage2_blind.py`.

**What could be checked of the earlier run.**

- A re-run of its runner gave every closeness score of the four results files again, with a largest difference of 0.0, and the same formulas, lines and verdicts.
- The marks are in the case file. That file was last changed at 21:57, about three minutes before the first results file was written. The order of events rests on those file times and on nothing else.
- The tuning results were written by a slightly earlier state of the runner. They lack one comparison block that the runner now writes. Every number is the same.
- A check by rule (`tools/trials/toulmin_stage2_check_cases.js`) agrees with what the case file says of its cases. In all 20 cases the bridge in other words shares no stem with the grounds or the claim. All 40 planted grounds have no figure and no source. In 2 of the 12 held-out cases the rule about the grounds only shares no stem with the grounds.
- The held-out set has been read at least twice, once for each of two models. It is spent for any change to a formula.

**Fixed before the run on the blind diagrams.** All of it is in `tools/trials/toulmin_stage2_marks.json`, with the sha256 of the runner. Whoever ran the trial set the marks, and the author has not confirmed them.

- **The formulas and lines.** Taken unchanged from the earlier tuning run, one set for each model file. For the quantised file the warrant is a bridge when its lower closeness is at least 0.23 and its two closenesses differ by at most 0.10, and a rebuttal is far below 0.24. For the half-precision file the bridge test uses partial closeness (a floor of 0.32 and a partial closeness of at least 0.12), and a rebuttal is far below 0.26.
- **The file that decides.** The quantised file, because the page loads it unless the writer asks for the graphics processor. The half-precision file is reported beside it.
- **Idea 1.** Sound warrants are those of the sound diagrams and of the diagrams whose only fault is in the rebuttal (18 a set). Marks: at least 14 of 18 accepted as a bridge, at most 1 of the 4 planted rules about something else accepted, and at most 1 of 34 swapped warrants accepted.
- **Idea 3.** Marks: at most 3 of the 28 real rebuttals flagged as far, and at least 31 of 34 swapped rebuttals flagged.
- **Swapped pairs.** Each diagram is given the warrant, and the rebuttal, of the diagram 17 places on in the file. Every diagram has a subject of its own, so the swapped sentence is on another subject. Nobody chose a pair by reading it.
- **Idea 4.** One statistic, the closeness of the grounds to the claim, flagged below a line. The line is chosen on set 1 by a rule and tested on set 2. Marks: at least 5 of 6 grounds about the wrong thing flagged, and at most 3 of 28 sound grounds flagged. If the line misses those marks on set 1, where it was chosen, the idea has failed.
- **Idea 5.** The closeness of the rebuttal to the claim, flagged at or above a line. Line a is the page's own 0.72 (`MTWICE`), set before either set existed. Line b is chosen on set 1 by the same rule and tested on set 2. Marks: at least 5 of 6 restatements flagged, and at most 3 of 28 real rebuttals flagged.
- **Idea 2 was not run on the blind sets.** Every diagram of set 1 has one grounds sentence and one sentence left unplaced, so there is nothing to rank, and set 2 was written to the same brief.
- **A verdict.** An idea fails if it misses a mark in the earlier held-out run, or on either blind set, in the file that decides. Otherwise it has not failed. A blind set cannot lift an idea that the earlier run failed. The blind sets have no warrant about the claim only or the grounds only, and no rebuttal on a neighbouring matter, so they test less than the earlier run did.

**The result of the earlier run, on its 12 held-out cases.** A figure in bold misses its mark. From [results-toulmin-stage2-all-MiniLM-L6-v2.json](results-toulmin-stage2-all-MiniLM-L6-v2.json).

| Idea | What was counted | Mark | Quantised file | Half-precision file |
|---|---|---|---|---|
| 1. Bridge | The bridge in other words scores above the three rules that are no bridge | at least 10 of 12 | **5** | **5** |
| | The bridge in other words is accepted | at least 9 of 12 | **8** | 9 |
| | The bridge in the same words is accepted | at least 10 of 12 | **5** | 12 |
| | A rule about the grounds only is accepted | at most 2 of 12 | 1 | 0 |
| | A rule about the claim only is accepted | at most 2 of 12 | **4** | **10** |
| | An unrelated rule is accepted | 0 of 12 | 0 | 0 |
| 2. Unchosen sentences | Cases with a planted ground among the two nearest of six | at least 10 of 12 | **6** | **5** |
| | Planted grounds among the two nearest | at least 16 of 24 | **6** | **5** |
| 3. Rebuttal far from the claim | An unrelated rebuttal is flagged | 12 of 12 | 12 | 12 |
| | A rebuttal on a neighbouring matter is flagged | at least 8 of 12 | 8 | 8 |
| | A rebuttal on the point, in other words, is flagged | at most 2 of 12 | 0 | 0 |
| | A rebuttal on the point, in the same words, is flagged | at most 1 of 12 | 0 | 0 |

The bridge turned round to say the opposite was accepted in 6 of 12 by the quantised file and in 9 of 12 by the half-precision file. It had no mark.

**The result on the blind diagrams.** A figure in bold misses its mark. From [results-toulmin-stage2-blind-set1.json](results-toulmin-stage2-blind-set1.json) and [results-toulmin-stage2-blind-set2.json](results-toulmin-stage2-blind-set2.json).

| Idea | What was counted | Mark | Set 1, quantised | Set 1, half precision | Set 2, quantised | Set 2, half precision |
|---|---|---|---|---|---|---|
| 1. Bridge | Sound warrants accepted | at least 14 of 18 | **6** | **5** | **9** | **10** |
| | Planted rules about something else accepted | at most 1 of 4 | **2** | 0 | 0 | 0 |
| | Swapped warrants accepted | at most 1 of 34 | 1 | 0 | **2** | 1 |
| 3. Rebuttal far from the claim | Real rebuttals flagged | at most 3 of 28 | 0 | 0 | 3 | **4** |
| | Swapped rebuttals flagged | at least 31 of 34 | 33 | 33 | 31 | 31 |
| 4. Grounds on a neighbouring claim | Grounds about the wrong thing flagged, at the line chosen on set 1 (0.49 and 0.51) | at least 5 of 6 | 5 | 5 | **4** | **4** |
| | Sound grounds flagged | at most 3 of 28 | **5** | **6** | **11** | **11** |
| 5. Rebuttal that restates the claim | Restatements flagged at the page's line of 0.72 | at least 5 of 6 | **3** | **3** | **1** | **0** |
| | Real rebuttals flagged at 0.72 | at most 3 of 28 | 3 | 3 | 1 | 1 |
| | Restatements flagged at the line chosen on set 1 (0.69 and 0.70) | at least 5 of 6 | **4** | **4** | **2** | **2** |
| | Real rebuttals flagged at that line | at most 3 of 28 | 3 | 3 | 1 | 1 |

Reported apart, with the quantised file. On set 1, 4 of the 6 warrants that are really evidence were accepted as a bridge, and none of the 6 warrants in the diagrams whose grounds are about the wrong thing. On set 2 it was 5 of 6 and none of 6. None of the 6 restatements of either set was flagged as far from the claim.

**What it shows.**

- **The bridge score fails, in both runs.** In the earlier run a rule about the claim only was accepted in 4 of 12 by the quantised file and in 10 of 12 by the half-precision file, and the bridge in other words scored highest in 5 of 12. On set 1 the frozen formula accepted 6 of 18 sound warrants and 2 of the 4 planted rules about something else. On set 2 it accepted 9 of 18 sound warrants and 2 of 34 swapped ones.
- **A sound warrant is closer to the claim than to the grounds.** In 17 of the 18 sound diagrams of set 1 the warrant is closer to the claim than to the grounds: 0.44 against 0.31 on average. A score that asks for closeness to both, in balance, turns most sound warrants away: 11 of the 18 fail the balance test. One reading, not tested here, is that a general rule is worded like the claim it licenses and unlike the particular finding it applies to.
- **The nearest unchosen sentences are mostly not the planted grounds.** In the earlier run a planted ground was among the two nearest of six in 6 of 12 cases, against a mark of 10. In the other 6 both places went to a rebuttal, a sentence of background, an implication or a note on method. The rebuttal on the point was the nearest sentence of all in 6 of the 12.
- **The flag for a far rebuttal has not failed, and it met three marks with nothing to spare.** In the earlier run it met its four marks, one of them exactly: 8 of 12 rebuttals on a neighbouring matter, against a mark of 8. Four of those 8 scored within 0.04 below the line of 0.24, and the quantised file moved a score by up to 0.038 with its batch (see below). In another order of sentences the count could fall under the mark. On set 1 no real rebuttal was flagged (0 of 28) and 33 of 34 swapped rebuttals were. The lowest real rebuttal scored 0.29, which is 0.05 above the line. The swapped rebuttal that was not flagged came from a diagram on a subject close to its claim's (community gardens and neighbourhood ties). On set 2 the quantised file met both marks exactly: it flagged 3 of 28 real rebuttals, against a mark of at most 3, and 31 of 34 swapped ones, against a mark of at least 31. The lowest real rebuttal of set 2 scored 0.15. The half-precision file flagged 4 of the 28 real rebuttals there and missed that mark. It is not the file that decides.
- **Closeness does not find grounds that bear on a neighbouring claim.** Such grounds are a little further from the claim on average (0.45 against 0.58 for sound grounds). Of the 168 pairs of one ground about the wrong thing and one sound ground, the wrong one is the further in 139. The ranges overlap from 0.34 to 0.58. No line meets both marks on set 1: any line that flags 5 of the 6 also flags at least 5 of the 28 sound grounds (6 with the half-precision file), from the rows of the results file. On set 2 the line chosen on set 1 flagged 4 of the 6, and 11 of the 28 sound grounds.
- **Closeness does not find a rebuttal that restates the claim.** The six restatements score from 0.45 to 0.86, and three real rebuttals score 0.79 or more. One reading, not tested here, is that a real objection to a claim uses the claim's words. The page's line of 0.72 flags 3 of 6 restatements. No line meets both marks on set 1: a line that flags at most 3 real rebuttals flags at most 4 of the 6 restatements, and a line that flags 5 of the 6 flags 10 of the 28 real rebuttals (8 with the half-precision file). On set 2 the page's line flagged 1 of the 6 restatements and the line chosen on set 1 flagged 2.
- **A score from the quantised file moves with the batch a sentence is in.** On the 8 tuning cases, embedding one sentence at a time and not in eights moved 24 of 136 closeness scores by more than 0.02, and the largest move was 0.038 ([results-toulmin-stage2-all-MiniLM-L6-v2-batching.json](results-toulmin-stage2-all-MiniLM-L6-v2-batching.json)). The tuning rule then picked another bridge formula. The half-precision file moved by 0.0001 at most. A line set to two decimal places on the quantised file is finer than the file can give.

**What it does not show.**

- These are invented cases. They can fail an idea and cannot pass it. "Has not failed" for the far rebuttal is not a pass.
- What the far-rebuttal flag was seen to find on the blind diagrams is a rebuttal on another subject altogether, made by swapping. That is the easy case. The blind sets have no rebuttal on a neighbouring matter, and the only test of that is the earlier run, at exactly its mark. The trial cannot show whether a student ever places such a rebuttal, or whether the flag would help.
- The words of set 1 had been read, for trial 11, before the marks for this run were set. No model had been run on them.
- Four planted rules about something else are a weak count. The mark of 14 of 18 lets nearly one sound warrant in four be turned away.
- The unchosen-sentences idea had no blind test. The earlier run planted grounds with no figure and no source, which is the hard case and the one where the meaning model would add to the cues of stage 1.
- The half-precision file was run on WebAssembly. The page runs it on the graphics processor, where a score can differ in the second decimal place.
- Both blind runs embedded their sentences in the page as it was built with the reworked cues of trial 12 in it. The rework changed the cue code of the Toulmin layout and nothing of the meaning model. Each results file records the sha256 of the built page.
- The two blind sets were written by different models, and set 2 places two grounds sentences in every diagram where set 1 places one. A difference between the sets cannot be put down to the subjects alone.
- One model. The earlier worker also ran `bge-small-en-v1.5` (results-toulmin-stage2-bge-small-en-v1.5.json), and a re-run gave the same numbers. In its held-out run all three ideas missed a mark, the far rebuttal among them (10 of 12 unrelated and 3 of 12 on a neighbouring matter flagged). The choice of model is paused, and nothing here bears on it.

**Decision: for the author.** The bridge score, the nearest unchosen sentences, closeness as a sign of grounds about the wrong thing, and closeness as a sign of a restated rebuttal each missed a mark, and are not to be built as they are. The flag for a rebuttal far from the claim has not failed. It met its marks in the earlier run and on both blind sets with the file that decides. Three were met with nothing to spare: the mark on a rebuttal about a neighbouring matter in the earlier run (8 of 12 against a mark of 8), with half of the flagged cases inside the noise of the quantised file, and both marks on set 2 (3 of 28 against at most 3, and 31 of 34 against at least 31). The half-precision file missed one mark on set 2. Whether a flag that has only been seen to find a rebuttal on another subject is worth a place in the page is for the author to decide. This trial changed nothing in the page.

## 14. Does an encoder made for coreference know whose a pronoun is?

**The idea.** Job 9 of the [plan for a language model](../local-llm-plan.md), proposed on 1 December 2026: the Topic grid would follow entities and not words, so that "Mr Haddad", "the Arabic specialist" and "he" are one row. Its route E is an encoder made for coreference. Two were tried, both from the package fastcoref (MIT): F-coref (`biu-nlp/f-coref`; Otmazgin, Cattan & Goldberg 2022), small and fast, at 78.5 CoNLL F1 on OntoNotes as its authors report it, and LingMess (`biu-nlp/lingmess-coref`), the larger model F-coref was distilled from, which reports 590 million parameters.

**The cases.** `tools/trials/coref_cases.json`: 12 held-out paragraphs and 4 for tuning, written by a language model before any model was run on them. Each has two people or things of the same kind that fit the same pronoun, and then a pronoun that grammar lets go to either and meaning gives to one. In 6 of the 12 its owner is named in the subject of the sentence before, and in 6 the other one is. So the rule "the subject of the sentence before" is right on 6 of 12 by design. Every case is checked by rule with the page's own engine (`tools/trials/coref_check_cases.js`, run by `tests/coref_cases.test.js`).

**The mark,** set in the plan before the run: the planted pronoun linked to its owner in at least 9 of 12 held-out paragraphs.

**How it was run.** On the trial computer, processor only, with `tools/trials/coref_trial.py --backend fcoref` and then `--backend lingmess`. Each paragraph was given whole. The 12 held-out paragraphs took 4.1 seconds with F-coref and 105 seconds with LingMess. Nothing was tuned: for each model the tuning set was run first, and the held-out set once.

**Results** ([results-coref-f-coref.json](results-coref-f-coref.json), [results-coref-lingmess.json](results-coref-lingmess.json); the clusters each found are in [coref-clusters-f-coref-heldout.json](coref-clusters-f-coref-heldout.json) and [coref-clusters-lingmess-heldout.json](coref-clusters-lingmess-heldout.json)):

| Held-out, 12 planted pronouns | F-coref | LingMess | The subject of the sentence before |
|---|---|---|---|
| linked to the owner | **4** | **5** | 6 |
| linked to the other one | 6 | 7 | 6 |
| linked to both | 0 | 0 | 0 |
| linked to neither | 2 | 0 | 0 |
| where the owner is in the subject before | 4 of 6 | 5 of 6 | 6 of 6 |
| where the other one is | **0 of 6** | **0 of 6** | 0 of 6 |
| sided with whoever is in the subject before | 9 of 12 | 11 of 12 | 12 of 12 |

**Both missed the mark,** with 4 and 5 of 12 against 9, and both did worse than the rule they were meant to beat. Every pronoun either got right is one the rule gets right too. Where meaning and the subject before point different ways, neither was right once in six: F-coref went with the subject before or linked the pronoun to something else, and LingMess went with the subject before every time. The larger model is closer to the rule, not to the meaning.

The two pronouns F-coref linked to neither are telling. In coref-09 it joined "They had spent two years in pots" to "deer", and in coref-12 it joined "They were therefore given half the dose" to "some" in "some felt dizzy". Both are the nearest plural before the pronoun. LingMess linked both to one of the pair. Its one pronoun not given to the subject before, in coref-02, went to the nearer man: "He had found the dates" was joined to "his colleague" just before it, though only the other man had dated any letters.

**The other links.** For every mention of the key other than the planted pronoun: is it in one cluster with the first naming of its entity?

| How the mention names its entity | F-coref, held-out | F-coref, tuning | LingMess, held-out | LingMess, tuning |
|---|---|---|---|---|
| repeats a word of it ("The rapid test" after "a rapid test on a nasal swab") | 15 of 16 | 5 of 5 | 16 of 16 | 5 of 5 |
| a pointer ("These postmarks") | 10 of 12 | 2 of 4 | 10 of 12 | 1 of 4 |
| a synonym, sharing no stem ("The fee" for "a congestion charge") | 3 of 14 | 1 of 7 | 9 of 14 | 3 of 7 |
| another pronoun | 2 of 7 | 6 of 7 | 4 of 7 | 5 of 7 |

F-coref joins words that repeat, and it mostly misses links made in other words. Those are the links the page's stem matching cannot see, and they are what the job is for. LingMess joins more of them, 9 of 14 held-out. That is the one gain of the larger model, and it did not carry over to the pronouns.

**Tuning sets** ([results-coref-f-coref-tuning.json](results-coref-f-coref-tuning.json), [results-coref-lingmess-tuning.json](results-coref-lingmess-tuning.json)): F-coref 1 of 4 right, 1 linked to both, 2 to neither; LingMess 2 of 4 right, 1 wrong, 1 linked to both.

**A fault in the first scoring, mended before this write-up.** The runner first said who a cluster was by every mention in it, other pronouns included, and it matched a returned span to the first mention of the key that it overlapped. Reading the clusters showed both to be wrong. In coref-09 a second pronoun that the key gives to the owner made the link to "deer" count as right. In coref-08 the span "The city's" took the place of "The city's inspector". The first scoring gave 4 right, 5 wrong, 1 to both and 2 to neither. With both faults mended it gives 4 right, 6 wrong and 2 to neither, scored again from the same clusters. Each fault was found by reading what the model returned, not by a test, and a check of the runner on made-up clusters (12, 6 and 0 of 12 for perfect clusters, the subject rule, and none) did not catch them.

**What it does not show.**

- These are invented cases, written by a language model, and they can fail a model and not pass one. The planted pronouns are the hard case by design: half of them go against the subject before.
- Two models of one family, trained on OntoNotes. The Maverick family scores higher on OntoNotes and was not run. Its code and models are CC BY-NC-SA 4.0, so it can be trialled and not shipped with this page.
- 590 million parameters and 105 seconds on a processor for 12 short paragraphs would be too heavy for the page in any case.
- Research prose by people has not been tried. Its sheet can be drawn (`tools/trials/label_sheets_refs.py`) and has not been.

**Decision: for the author.** Neither is to be built into the page. As tried here, neither adds anything to a rule the page could write itself for the pronouns, and a larger model of the same family was no better on them. LingMess joined links made in other words that F-coref missed, at a size the page cannot carry. Whether to try a model of the Maverick family, or the decision-model route, is open. No model of either was downloaded for this trial.

## 15. Does a language model, read from one pass, know whose a pronoun is? Gate 0 of route S

**The idea.** Route S of job 9 ([decision-model-plan.md](../decision-model-plan.md)). The model is given the paragraph up to the end of the sentence with the pronoun or pointer marked in brackets, and lettered options: the people or things it could refer to, then "none of these". The model reads this once. The probabilities of the option letters at the next position are read, and nothing is generated. Gate 0 asks Qwen3.5 (0.8, 2, 4 and 9 billion parameters; Apache 2.0) with no training, to find the floor that training must raise and a ceiling the cases must allow.

**The sets.** T1: the 12 held-out paragraphs of trial 14. T2: 24 new paragraphs written and frozen before any run, 12 where the pronoun's owner is named in the subject of the sentence before and 12 where it is not (`tools/trials/coref_cases_t2.json`). T3: 301 questions on every pronoun (177) and pointer (124) in GUM's 18 academic documents, labelled by GUM's annotators (`tools/trials/coref_t3_gum_academic.json`). T1 and T2 were written by a language model, Claude. In all three, the options for T1 and T2 come from the key (stage A).

**The marks,** set in the plan before any run. T1: at least 9 of 12, and 4 of the 6 where the owner is not the subject before. T2: at least 18 of 24, and 8 of those 12. T3: of the pronouns a model links, 85 in 100 linked as GUM links them; pointers right in two in three; and a share right 15 points above both the rule "the subject of the sentence before" and the rule "the nearest option that fits". **Gate 0's stop rule:** if the strongest model tried is right on fewer than 10 of 12 on T1, or on fewer than 5 of its 6 hard cases, the cases get a second look before any model is trained.

**How it was read.** On the trial computer (Apple silicon, 48 GB, its graphics processor), with `tools/trials/decision_trial.py` and Hugging Face `transformers` from its main branch.

**A first reading in the chat form, and why it was changed.** The setting fixed before any run was the chat template with thinking off. In that form little of the next-token probability fell on the option letters: 5 to 18 in 100 for Qwen3.5-0.8B, and half of one in 100 for 4B on the tuning paragraphs. The models would rather begin a sentence ("Based…", "The…", "To…"). Qwen3.5-0.8B, read that way, chose "A" for 226 of 301 T3 questions. So three readings were compared on GAP's validation file (Webster et al. 2018), which is development data and in none of the tests: plain text ending "Answer:", the chat form, and the chat form with the reply begun as "Answer:". Each model is then read in the setting that was right most often there. Qwen3.5-0.8B's held-out sets had already been read in the chat form, so they were read twice, and both readings are given.

| GAP validation, 454 questions (random choice between the two names: about 43%) | Plain | Chat | Chat, reply begun |
|---|---|---|---|
| Qwen3.5-0.8B | 266 | 266 | **305** |
| Qwen3.5-2B | 266 | 284 | **345** |
| Qwen3.5-4B | 382 | **386** | 373 |
| Qwen3.5-9B | **398** | 385 | 388 |

**Results** (`results-decision-*.json` in this folder; the probabilities are in `decision-probs-*.json`):

| | T1 right | T1 hard cases | T2 right | T2 hard cases | T3 pronouns right | T3 pronouns, right of those linked | T3 pointers right |
|---|---|---|---|---|---|---|---|
| Mark | 9 of 12 | 4 of 6 | 18 of 24 | 8 of 12 | | 85% | 67% |
| Qwen3.5-0.8B, chat (first reading) | 3 | 0 | 4 | 1 | 23% | 23% | 20% |
| Qwen3.5-0.8B, reply begun | 5 | 3 | 8 | 2 | 41% | 41% | 42% |
| Qwen3.5-2B, reply begun | 3 | 0 | 9 | 1 | 53% | 53% | 53% |
| Qwen3.5-4B, chat | 5 | 0 | 12 | 5 | 60% | 66% | 54% |
| **Qwen3.5-9B, plain** | **9** | **3** | **19** | **7** | **69%** | **71%** | **63%** |
| F-coref (trial 14) | 4 | 0 | 13 | 1 | | | |
| LingMess (trial 14) | 5 | 0 | 11 | 0 | | | |
| The subject of the sentence before | 6 | 0 | 12 | 0 | 27% | | 32% |
| The nearest option that fits | | | | | 41% | | 24% |

"Hard cases" are those where the owner is not named in the subject of the sentence before: 6 in T1, 12 in T2.

**No model met a mark, and the stop rule applies.** The strongest, Qwen3.5-9B, was right on 9 of 12 in T1 with 3 of the 6 hard cases, and on 19 of 24 in T2 with 7 of the 12. That is one short of each mark for the hard cases, and short of the ceiling the stop rule asks for (10 of 12, and 5 of 6).

**What it shows all the same.**

- **Size helps with meaning, and the encoders show none.** On the 18 hard cases of T1 and T2 together: Qwen3.5-9B was right on 10, 4B on 5, 2B on 1, and 0.8B on 5 with the reply begun. F-coref was right on 1 and LingMess on none. The encoders of trial 14 follow the subject of the sentence before; 9B does not always.
- **On research prose by people,** 9B beats both rules by far: 69% of pronouns right against 41% for the better rule, and 63% of pointers against 32%. 4B and 9B are the first to beat both rules by 15 points on both kinds. Both are still short of the marks of 85% and 67%.
- **When 9B is sure, it is mostly right.** At a top probability of 0.8 or more it would answer 116 of T3's 301 questions, and 103 of those (89%) are right. 4B at 0.9 or more would answer 78, with 65 right (83%). These lines were read on T3 and are not chosen. The plan chooses the line on development data.
- **Speed.** T3's 301 questions took 22 seconds with 0.8B, 30 with 2B, 66 with 4B and 91 with 9B. On a Mac, transformers runs Qwen3.5's new layers on a slower fallback.

**A second look at the cases.** Six of the 18 hard cases were missed by every model, the encoders included: coref-01 and coref-07 of T1, and t2-06, t2-12, t2-22 and t2-23. Read again by their writer:

- **t2-22 is at fault.** "She had worked for the firm for twenty years before the case" was meant for the factory's lawyer, but "the firm" can as well be a law firm, which fits either lawyer. Meaning does not decide it.
- **coref-01 needs knowledge of the field.** "It had learned the noise of the training years along with the signal" is the random forest only if the reader knows what over-fitting is.
- **The other four look fair.** In t2-12, "they asked the welders how to lift it" rules the welders out, and 9B still chose them. In t2-23, "her afternoon lessons" names the afternoon teacher, and 9B chose the morning teacher, the subject before. In coref-07 and t2-06 the answer follows from the sentence before by one step.

A second look by the cases' own writer is weak. The plan asks for one before any model is blamed, so these six, and the other twelve, should be read by someone who did not write them.

**What it does not show.**

- These are models as they come. Nothing was trained, which is the point of gate 0.
- Qwen3.5-9B is the strongest model this computer ran; it is not a strong model by the standards of the plan's ceiling. A larger model, given the same prompts, might clear the stop rule.
- Stage A gives the options from the key. On a student's draft, the options would have to come from an encoder or the page's rules.
- The share of probability on the letters stayed low in every setting chosen (0.2 to 5 in 100 on the held-out sets). The decision is the letter ranked highest among those offered, which is how the plan reads it, but the models were not answering in the form asked.

**Decision: for the author.** By the plan's stop rule, nothing is trained until the cases have had a second look, and t2-22 is mended or set aside. The results also point to the next step if the route goes on: train on GAP and WinoGrande, and see whether that moves 2B or 4B toward what 9B does as it comes.

**The second reading, and the author's decision (1 December 2026).** The author asked the cases' writer for the second reading, kept the ceiling at Qwen3.5-9B, and decided to go on to training. The reading put one question to each of the 18 hard cases: does the paragraph's meaning settle whom the pronoun names, and is it the owner the key gives? The verdicts and reasons are in the two case files, under `second_reading`.

- **Settled, as the key says:** 14 cases.
- **Settled, but leaning on knowledge or on one inference:** coref-01, which needs knowing what over-fitting is, and t2-06. Both are kept.
- **Not settled, and set aside:** t2-22 ("the firm") and t2-16. In t2-16, "He had insisted on that room, since the lender's contract forbade daylight" fits the museum's curator, who keeps to the contract, as well as the lender's. The first look missed it.

T2 is now read without the two cases set aside: 22 cases, 10 of them hard. The marks keep their shares, rounded up: at least 17 of 22, and 7 of the 10 hard cases. Read again from the saved probabilities, gate 0 on T2 comes to:

| T2 without t2-16 and t2-22 | Right | Hard cases |
|---|---|---|
| Mark | 17 of 22 | 7 of 10 |
| Qwen3.5-9B, plain | 18 | 6 |
| Qwen3.5-4B, chat | 12 | 5 |
| Qwen3.5-2B, reply begun | 9 | 1 |
| Qwen3.5-0.8B, reply begun | 8 | 2 |
| F-coref | 13 | 1 |
| LingMess | 11 | 0 |

9B now meets the first mark on T2 and is still one short on the hard cases. On T1 nothing changes. The stop rule would still hold training back, and the author has decided to go on all the same.

## 16. Does training teach a small model whose a pronoun is? Route S, trained

**The idea.** Gate 0 (trial 15) found that Qwen3.5 does better with size, and that the largest tried, 9B, is far too big for a page. This trial asks whether training brings a small model toward what 9B does as it comes. The question and its reading are those of trial 15.

**How it was trained.** `tools/trials/decision_train.py`, with LoRA on every linear layer, teaching the model to answer the one prompt with one letter. The settings were fixed in the file before any run: rank 16, learning rate 2e-4, 8 questions to an update, one pass. Only the answer's letter is learned. It ran on the trial computer's graphics processor.

**Three mixes, chosen between on development questions.** Qwen3.5-0.8B was trained on three mixes of questions. Each was read every 150 updates on `dev-common.jsonl`, the same 661 development questions for every mix: GAP's validation file (454) and the dev partition of GUM's court, news and interview documents (207). None of them is in a test. The adapter that did best there was kept.

| Qwen3.5-0.8B, trained on | Questions | Development questions right (661) | GAP (454) | GUM dev (207) |
|---|---|---|---|---|
| nothing | | 334 (51%) | 264 | 70 |
| GAP | 2,000 | 499 (75%) | 388 | 111 |
| GAP and WinoGrande | 12,234 | 463 (70%) | 379 | 84 |
| **GAP, WinoGrande and GUM's CC BY genres** | 13,448 | **539 (82%)** | 382 | **157** |

WinoGrande, the set built so that only meaning gives the answer, made the model worse on GUM's questions, and its checks swung up and down as it trained. GUM's own kind of question is what raised GUM's development questions, from 34% to 76%. The last mix was chosen, and Qwen3.5-2B was trained on it too: 555 of 661 at its best check, from 318 before training. Training took 61 minutes for 0.8B and 96 minutes for 2B. LoRA trains 11 million of 0.8B's 763 million parameters, and 17 million of 2B's 1.9 billion.

**The held-out sets, read once,** in the plain form the models were trained in (`results-decision-0.8B-all-*.json`, `results-decision-2B-all-*.json`). T2 is the 22 cases left after the second reading.

| | T1 right | T1 hard | T2 right | T2 hard | T3 pronouns right | T3 pronouns, right of linked | T3 pointers right |
|---|---|---|---|---|---|---|---|
| Mark | 9 of 12 | 4 of 6 | 17 of 22 | 7 of 10 | | 85% | 67% |
| Qwen3.5-0.8B, untrained, reply begun | 5 | 3 | 8 | 2 | 41% | 41% | 42% |
| **Qwen3.5-0.8B, trained** | **5** | **1** | **10** | **1** | **71%** | **70%** | **65%** |
| Qwen3.5-2B, untrained, reply begun | 3 | 0 | 9 | 1 | 53% | 53% | 53% |
| **Qwen3.5-2B, trained** | **8** | **2** | **13** | **2** | **70%** | **69%** | **76%** |
| Qwen3.5-9B, untrained (trial 15) | 9 | 3 | 18 | 6 | 69% | 71% | 63% |
| The better of the two rules | 6 | 0 | 12 | 0 | 41% | | 32% |

**On research prose by people, training worked.** Both trained models are level with the untrained 9B on GUM's academic writing. The 2B model is right on 70% of the pronouns and 76% of the pointers, at a fifth of 9B's size. Its pointers meet their mark of two in three, the first result of any route to meet a mark of job 9 on prose by people. Its pronouns, at 69% of those it links, are well short of 85%. The models also learned the form of the answer: almost all of the next-token probability now falls on the offered letters, where in trial 15 it was 0.2 to 5 in 100.

**On the hard cases, training did not work.** Of the 16 hard cases of T1 and T2, where meaning points away from the subject of the sentence before, trained 2B was right on 4 (untrained, 1), trained 0.8B on 2 (untrained, 5), and untrained 9B on 9. Where the owner is the subject before, trained 0.8B was right on 13 of 18 and trained 2B on 17. They learned the pattern of ordinary prose, in which a pronoun most often names what the sentence before was about. They did not learn to set that pattern aside when the meaning says otherwise.

**When the trained 2B is sure, it is mostly right.** Read from the saved probabilities, on T3:

| Trained 2B, top probability | Pronouns shown | of which right | Pointers shown | of which right |
|---|---|---|---|---|
| 0.8 or more | 113 of 177 | 96 (85%) | 83 of 124 | 73 (88%) |
| 0.9 or more | 84 | 76 (90%) | 64 | 57 (89%) |
| 0.95 or more | 52 | 48 (92%) | 41 | 37 (90%) |

These lines were read on T3 and were not chosen. The plan chooses the line for silence on development questions. A line chosen there, and then applied to T3's saved probabilities with no new reading, is the next step.

**What it does not show.**

- The hard cases are written by a language model, and there are 16 of them. On 16 cases, 4 right is consistent with a true rate from about one in ten to one half.
- Each mix was trained once, with one seed. The swings of the checks while training on WinoGrande show that one run can mislead.
- One pass of training, and one set of settings, all fixed before any run. Another setting might do better, and choosing one would need development data, not these tests.
- Stage A: the options still come from the key.
- Nothing has been run in a browser. Qwen3.5-2B is still far larger than the two models the page ships.

**Decision: for the author.** Neither trained model meets the marks for T1 or T2, or for T3's pronouns, so neither is to be built into the page. Trained 2B is the first model to meet a mark of job 9 on prose by people, for pointers, and it is mostly right when it is sure. Open: choosing a line for silence on development data and applying it to T3; training 4B; and data that teaches the hard cases, which neither GAP, WinoGrande nor GUM seems to.

## 17. Does a line for silence, chosen on development questions, hold on the tests?

**The idea.** In trial 16, trained 2B was right on about 90 in 100 of the T3 questions it was sure of. But those lines were read on T3 itself. The plan says to choose a line for the top probability on development questions, then apply it to the tests' saved results, and here that is done. Below the line the page would show nothing.

**The rule,** fixed in `tools/trials/decision_silence.py` before any line was chosen: the lowest line from 0.50 to 0.99, in steps of 0.01, at which at least 90 in 100 of the development questions shown are right and at least 100 are shown. The development questions are `dev-common.jsonl` (trial 16), read with each trained model (`results-decision-*-dev-common.json`). The line was then applied to the saved results of T1, T2 and T3. Nothing was read again.

**Results** (`results-silence-0.8B-all.json`, `results-silence-2B-all.json`):

| Trained model | Line | Development questions shown | T3 pronouns shown | T3 pronouns linked, right | T3 pointers shown | Hard cases of T1 and T2 shown |
|---|---|---|---|---|---|---|
| Qwen3.5-0.8B | 0.69 | 524 of 661 (90%) | 114 of 177, 81% right | 81% | 71 of 124, 83% right | 12 of 16, 2 right |
| Qwen3.5-2B | 0.67 | 574 of 661 (90%) | 131 of 177, 82% right | 82% | 104 of 124, 83% right | 14 of 16, 3 right |

**The line did not hold.** On the development questions, 90 in 100 of those shown are right, by the rule. On GUM's academic writing it is about 82 in 100 for both models, and of the pronouns trained 2B links, 82 in 100 are right, against a mark of 85. Two thirds of the development questions are GAP's, from Wikipedia, on which the models do better than on academic prose. A line set there is too low for academic writing.

**On the hard cases, silence does almost nothing.** Trained 2B still answers 14 of the 16 hard cases at its line, and 3 of those 14 answers are right. It is sure of itself when it is wrong. A line on the model's own probability cannot tell these cases apart.

**What it does not show.** One rule for the line, with one set of development questions, mostly from Wikipedia. Development questions of academic prose that is in no test might set a better line. GUM has no more academic documents. A line from T3 itself would only be a reading of the test.

**Decision: for the author.** Silence chosen this way is not to be built. If the route goes on, the line has to be set on development questions of the same kind of prose as the tests, and the hard cases need another check than the model's own probability. The rule in point 5 of option 3 in the plan is one: hold back a mark where two entities that fit the same pronoun are named in the sentence before.

## 18. Does a larger model, trained the same way, learn the hard cases? Route S, 4B trained

**The idea.** In trial 16, training brought Qwen3.5-0.8B and 2B level with the untrained 9B on GUM's academic writing, but not on the hard cases. This trial trains Qwen3.5-4B on the same mix, with the same settings, and reads the same held-out sets once.

**How it was trained.** As in trial 16, on GAP, WinoGrande and GUM's CC BY genres (13,448 questions), with one change: the weights were held in bfloat16, which takes half the memory of float32. A first run in float32 slowed to 5 to 10 minutes an update after about 130 updates, as the trial computer ran short of memory, and was stopped. The run in bfloat16 took 2 hours 47 minutes for 1,681 updates, using about 10 GB of graphics memory. It is a different setting from trial 16's, and its record says so (`train-decision-4B-all-bf16.json`). On the 661 development questions it was right on 518 before training and on 592 (90%) at its best check, update 1,200, which was kept. Trained 0.8B and 2B were right on 539 and 555.

**The held-out sets, read once,** in the plain form (`results-decision-4B-all-bf16-*.json`):

| | T1 right | T1 hard | T2 right | T2 hard | T3 pronouns right | T3 pronouns, right of linked | T3 pointers right |
|---|---|---|---|---|---|---|---|
| Mark | 9 of 12 | 4 of 6 | 17 of 22 | 7 of 10 | | 85% | 67% |
| Qwen3.5-4B, untrained, chat (trial 15) | 5 | 0 | 12 | 5 | 60% | 66% | 54% |
| **Qwen3.5-4B, trained** | **9** | **3** | **20** | **9** | **84%** | **83%** | **74%** |
| Qwen3.5-2B, trained (trial 16) | 8 | 2 | 13 | 2 | 70% | 69% | 76% |
| Qwen3.5-9B, untrained (trial 15) | 9 | 3 | 18 | 6 | 69% | 71% | 63% |
| The better of the two rules | 6 | 0 | 12 | 0 | 41% | | 32% |

**Four marks met, two missed, both narrowly.** Trained 4B meets both marks of T2 (20 of 22, and 9 of the 10 hard cases), T1's mark for all cases (9 of 12), and T3's mark for pointers (74%). It misses T1's mark for the hard cases by one (3 of 6, against 4). It misses T3's mark for pronouns by four questions: it is right on 125 of the 151 pronouns it links, and the mark needs 129. It is the first model of any route to meet the marks of T2, and the best yet on GUM's academic writing: 12 points above the untrained 9B on the pronouns it links.

**On the hard cases, size did what training alone did not.** Of the 16 hard cases of T1 and T2, trained 4B was right on 12, where untrained 9B was right on 9 and trained 2B on 4. On 16 cases, 12 right is consistent with a true rate from about one half to nine in ten. The two sets do not agree: 3 of 6 on T1, 9 of 10 on T2. Of the T1 cases, 9B was right on two that trained 4B missed (coref-05 and coref-11). Where the owner is the subject of the sentence before, trained 4B was right on 17 of 18.

**When trained 4B is sure, it is mostly right.** Read from the saved probabilities, on T3:

| Trained 4B, top probability | Pronouns shown | of which right | Pointers shown | of which right |
|---|---|---|---|---|
| 0.8 or more | 122 of 177 | 115 (94%) | 88 of 124 | 75 (85%) |
| 0.9 or more | 96 | 92 (96%) | 72 | 64 (89%) |

These lines were read on T3 and were not chosen. By trial 17's rule, fixed before, the line is chosen on the development questions, and for trained 4B it is 0.50, the lowest the rule tries: at that line 584 of the 642 development questions shown are right (91%) (`results-silence-4B-all-bf16.json`). Applied to T3, it holds back 16 of 301 questions, of which 8 were right. Of the pronouns shown and linked, 120 of 142 are right, just under 85 in 100. It holds back none of the 16 hard cases. As in trial 17, a line set on development questions that are mostly from Wikipedia is too low for academic writing.

**What it does not show.**

- The hard cases are written by a language model, and there are 16 of them, and the two sets disagree.
- One run, with one seed, in bfloat16. The checks while training went up and down by as much as 23 questions of 661.
- Stage A: the options still come from the key.
- Nothing has been run in a browser. Qwen3.5-4B has about 4 billion parameters. At 4 bits its weights alone would be about 2 GB, far beyond what the page loads now.

**Decision: for the author.** By the plan, a model that misses a mark is not built, and the marks are not moved after a reading, so trained 4B is not to be built. It is the closest any model has come: one hard case short on T1 and four questions short on T3's pronouns. What is open: whether route S goes on to option 3 of the plan (a rule that holds back where two entities fit, antecedent switching, KnowRef); and whether a model of this size could ever be offered, which is a question of hosting before it is one of marks.

## 19. Does a rule that needs no model hold back the answers route S gets wrong?

**The idea.** Trials 16 to 18 found the trained models sure of themselves on the hard cases, so a line on their own probability cannot find those cases. Option 3 of the plan proposed a rule that needs no model: hold back the answer wherever two options that fit the pronoun are both mentioned close before it, which was thought to be the shape of a hard case. It is applied to the saved results, with nothing read again.

**The rule,** fixed in `tools/trials/decision_holdback.py` before it was applied: count the options that fit the target (as in the rule "the nearest option that fits": person and number for he and she, not a person for it, plural for they) and are mentioned in any way between the start of the sentence before and the target. Hold back where there are two or more. **What decides it,** fixed with the rule: first the 207 GUM questions of the development set. If the rule does not remove wrong answers at at least twice the rate it hides right ones there, T3 is not read. GAP's development questions are left out, since GAP gives every pronoun two names that fit, by design.

**Results on the development questions** (`results-holdback-*.json`):

| Trained model | Held back | Wrong answers removed | Right answers hidden | Right of those shown |
|---|---|---|---|---|
| Qwen3.5-0.8B | 136 of 207 | 42 of 51 (82%) | 94 of 156 (60%) | 62 of 71 |
| Qwen3.5-2B | 136 of 207 | 39 of 44 (89%) | 97 of 163 (60%) | 66 of 71 |
| Qwen3.5-4B | 136 of 207 | 24 of 30 (80%) | 112 of 177 (63%) | 65 of 71 |

**The rule failed at development, so T3 was not read.** It removes most wrong answers, but it hides about three in five right ones, far from the twice-the-rate it needed. The 71 answers it leaves are right 87 to 93 times in 100, but that is a third of the questions. In GUM's court, news and interview writing, two things that fit the same pronoun, mentioned just before it, are the ordinary case, not a sign of a hard one.

**Nor is it the shape of the hard cases.** On the saved results of trained 4B, the rule holds back 1 of T1's 6 hard cases and 1 of T2's 10, and in both sets it hides only right answers (3 on T1, 6 on T2). In most of the hard cases of T2 only one of the pair is mentioned in the sentence before; the other comes earlier. The plan's statement that the rule matches "exactly the shape of a hard case" was wrong, and is corrected there.

**What it does not show.** One rule, with no setting tried. A rule on another cue, such as two candidates that are both subjects, was not tried, and choosing one now would be choosing on these results.

**Decision: for the author.** The rule is not to be built. What remains of option 3 needs training: antecedent switching, then KnowRef once its licence is confirmed.

## 20. Does a copy of the meaning model, trained on GUM's chains, see links made in other words? The link model

**The idea.** The Old → new lens and the Topic grid read a link by meaning when the rules see none. Trials 1, 5 and 8 found that reading weak. The plan (`docs/link-model-plan.md`) trains a copy of all-MiniLM-L6-v2 with `sentence-transformers` on pairs from GUM's coreference chains: an opening that names something from the sentence before in other words, against parts of the same document that name nothing in common. It would be a second model, for those two lenses alone.

**How it was tested.** Everything was fixed before training: the six kinds of join (`link_pairs.py`), a copy in Python of the page's rule for reading a join (`link_trial.py`), the settings, a stop rule on development documents, and the author's marks. On the trial computer the start model met the page's self-check exactly, and the copy of the rule gave the page's kind for all 48 joins of trial 1's pairs. Two arms were trained for four passes each, under a minute apiece: L1 on GUM's CC BY genres (316 linked and 1,286 unlinked pairs), L2 on those and the CC BY-SA genres (651 and 2,260).

**Development** (`train-link-L1.json`, `train-link-L2.json`), on the dev documents of all five genres:

| | Openings in other words read as linked (of 24) | Fresh starts read as fresh (of 35) | Right (of 59) |
|---|---|---|---|
| Start model | 16 | 9 | 25 |
| L1, best pass | 17 | 10 | 27 |
| L2, best pass | 17 | 13 | 30 |

L1 missed the stop rule (2 more right, against 3). L2 met it, with 5 more, and was read once on the held-out sets.

**H1, GUM's 18 academic documents, read once** (`results-link-start-h1.json`, `results-link-L2-h1.json`). Of the joins the page reads:

| | Kind 3, in other words, read as linked (of 24) | Kind 6, no link, read as a fresh start (of 72) | Kind 1, shares a stem, read as a fresh start (of 174) | Kind 5, late, read as a fresh start (of 36) | Topic grid: kind 3 close (of 27) | Topic grid: kind 6 close (of 85) |
|---|---|---|---|---|---|---|
| Start model | 20 | 20 | 7 | 10 | 11 | 22 |
| L2 | **19** | **20** | **6** | **9** | **12** | **21** |
| Mark | at least 26 | at least 16 | no more than 12 | | | |

**The link model failed its first mark, and changed almost nothing.** It saw 19 of the 24 openings linked in other words as linked, one fewer than the start model, where the mark asked for 6 more. It read the same number of fresh starts as fresh, 20 of 72, and one fewer of the joins that share a stem. The second and third marks were met only because nothing moved. Of 433 joins, 56 were read as a different kind, nearly all from one linked kind to another (a chain from the close, a shared topic, or both). Whether a join was read as a fresh start changed for 20 of them, in both directions: 1 opening in other words came right and 2 went wrong; 3 fresh starts came right and 3 went wrong. The fourth mark, on the page's own pairs, was not read, since the trial had already failed.

**H2, the test documents of the training genres,** gave the same picture: 23 of 24 openings in other words read as linked by both models, and 3 and 4 of 27 fresh starts read as fresh.

**The mark could not have been met.** The start model already saw 20 of H1's 24 openings in other words as linked, so at most 4 more were possible, and the mark asked for 6. The mark was set before the start model was read on H1, as the plan requires, and on the development documents it saw 16 of 24, which left room for 8. The weakness this trial was built to fix is not where the page fails on GUM.

**Where the page does fail is fresh starts.** Both models read only 20 of the 72 openings that share nothing with the sentence before as fresh starts. The line is drawn from the draft's own unrelated parts, three quarters of the way up, so an opening as unrelated as those would fall below it about three times in four. GUM's openings with no link fall below it about one time in four. An opening that names nothing from the sentence before is still, most often, on the same subject. GUM's coreference marks which things are named again, not whether the writer has changed the subject, and the meaning model reads the subject. Training on the chains did not change that.

**What it does not show.**

- One setting, one seed, and a few hundred linked pairs. A larger set of pairs, or another loss, might do more. Choosing either now would be choosing on these results.
- GUM's kinds come from its coreference and its parse, not from readers judging given and new.
- It says nothing about the model on student drafts.

**Decision: for the author.** By the plan the link model is not to be built, and the marks are not moved after a reading. What the trial does show is that, on GUM, the page's reading by meaning finds links made in other words about five times in six, and misses fresh starts about three times in four. If the fresh-start mark is worth pursuing, it needs a measure of a change of subject, which GUM's chains do not give.

## 21. Do three small long-window entailment models weigh a claim against a paragraph? The Ettin models

**The idea.** Trials 2 and 4 found that neither the shipped entailment model nor ModernBERT-base-nli can say, from a whole paragraph or a long section, whether it supports a claim, contradicts it, or is about something else. A scan of Hugging Face on 2 December 2026 found three entailment models built on the Ettin encoders, of 17 and 32 million parameters, each with a window far past the shipped model's 512 tokens. The plan (`docs/entailment-ettin-plan.md`) reads them on trial 2's cases (Set A) and on eight new claims written and checked before any of them was run (Set B), with the author's marks.

**The files.** EttinX-nli-xs and finecat-nli-v2-xs were exported to ONNX and cut to 8 bits on the trial computer (`tools/trials/export_nli.py`); EttinX-nli-xxs came from its onnx-community copy. Each full-precision file gave the verdicts of the model in PyTorch on all 48 of trial 2's inputs, so no export is at fault. The 8-bit files gave the same verdict on 43, 42 and 43 of the 48 (finecat, EttinX-nli-xs, EttinX-nli-xxs), and are 32.4, 32.4 and 17.1 MB, against 87 MB for the shipped model. Each configuration names its labels and gives a window of 7,999 tokens; the longest input here is 819. The page loaded them as it loads its own models (Transformers.js 3.8.1, WebAssembly, one thread). The files were judged at 8 bits, and, since every 8-bit file missed a mark, read again at full precision, by the rule fixed before the run.

**Results**, read whole, as supports, contradictions and unrelated found, each of 8 (`results-NAME-cases*.json`). The mark is at least 6, 6 and 7 on each, and no more than 1 contradiction read as support on each set.

| | Set A, paragraph | Set A, long section | Set B, paragraph | Set B, long section | Contradictions read as support, Set A (of 16) | Set B (of 16) |
|---|---|---|---|---|---|---|
| The shipped model, 8 bits | 1, 7, 8 | 0, 0, 8 | 1, 7, 8 | 0, 0, 8 | 0 | 0 |
| finecat-nli-v2-xs, 8 bits | 2, 2, 8 | 1, 2, 8 | 4, 4, 8 | 5, 1, 5 | 4 | 10 |
| finecat-nli-v2-xs, full precision | 2, 3, 8 | 1, 2, 8 | 4, 4, 8 | 3, 0, 6 | 2 | 9 |
| EttinX-nli-xs, 8 bits | 4, 3, 8 | 8, 0, 0 | 4, 3, 8 | 8, 0, 0 | 11 | 10 |
| EttinX-nli-xs, full precision | 3, 2, 8 | 8, 0, 0 | 3, 2, 8 | 8, 0, 0 | 9 | 10 |
| EttinX-nli-xxs, 8 bits | 3, 2, 7 | 8, 0, 0 | 4, 1, 8 | 8, 0, 0 | 10 | 11 |
| EttinX-nli-xxs, full precision | 1, 3, 7 | 8, 0, 4 | 2, 4, 8 | 8, 0, 3 | 9 | 9 |

**No model passes, at either precision, on either set.** finecat, tested first, found 1 to 5 of 8 supports and 0 to 4 contradictions, and on Set B's long sections it read 7 of the 8 contradictions as support. The two EttinX models read every long section as support, the unrelated ones too, at 8 bits: 8 supports, no contradictions and no unrelated, on both sets. At full precision EttinX-nli-xxs left 3 or 4 unrelated sections alone, and nothing else changed. On the paragraph alone the three found 1 to 4 supports and 1 to 4 contradictions, where the shipped model finds 1 and 7. The window is long, and what the models make of it is not: About 660 words of method text in front of a contradicting paragraph turns most of their verdicts into support.

**On single sentences they are nearly as good as the shipped model.** As a check that the labels are read the right way round, each model read Set C's 30 sentence pairs: finecat 27 and 26 (full precision and 8 bits), EttinX-nli-xs 27 and 24, EttinX-nli-xxs 25 and 24, against 28 for the shipped model. So the fault is not in the files or the labels. These models were trained and tested mostly on pairs of sentences; a claim set against a paragraph, or a section, is another task, and trial 4 found the same of a model five times the size.

**What it does not show.** Sixteen claims, written for these trials, are not student drafts. One run of each file. The plan's second rule, choosing among models that pass, was not needed. The licences of finecat's training data and teacher were not read, since it did not pass.

**Decision: none of the three is to be built.** Job 6 of the plan for a local language model, a claim against a paragraph, has now been failed by five entailment models of 17 million to 150 million parameters. No check of a claim against a section is built, and nothing in the page is changed.

## 22. Do two changes to the Toulmin layout pass on a third set of diagrams?

**The idea.** On 2 December 2026 the author decided three questions left open after trials 12 and 13. The check on a rebuttal's wording stays as it is. The question about evidence in the grounds is asked only when no grounds sentence names a figure, a source or an observation. And a rebuttal far in meaning from the claim draws an observation, with the meaning model on, at the lines trial 13 froze (0.24 for the 8-bit file, 0.26 for the 16-bit file). Both changes were to be tested before they ship, on diagrams written without sight of the cues.

**The cases.** 40 diagrams in `tools/trials/toulmin_stage1_cases_3.json`, on subjects the first two sets did not use. The brief (`tools/trials/toulmin_stage1_brief_3.md`) is the second set's with four changes: 40 items; the 68 subjects already taken; a seventh kind, six diagrams whose grounds give no evidence; and one grounds sentence in about half the diagrams and two or three in the others. The writer, a language model started for this one job, read the brief and no other file, and the record of its run shows one tool, that read. The brief still said "34 objects" in one line, a slip from the second set's; the writer took the count of kinds, 40, and said so. All 40 diagrams passed the check by rule. The marks and the hash of the changed cue code were committed before any diagram was written.

**The marks**, set by whoever ran the trial before the set was written: grounds that give no evidence are asked about it in at least 5 of 6; diagrams whose grounds carry some evidence are asked in at most 3 of 34; at least 6 of the 8 sound layouts draw no question; and the far-rebuttal flag keeps trial 13's shares, which for this set are at most 3 of 28 real rebuttals and at least 37 of 40 swapped ones, in the 8-bit file. Each change ships only if it meets its own marks.

**The result.** A figure in bold misses its mark (`results-toulmin-stage1-set3.json`, `results-toulmin-stage2-blind-set3.json`).

| What was counted | Mark | Changed cues | Cues now in the page (not planned; made after the run) |
|---|---|---|---|
| Grounds that give no evidence, asked about it | at least 5 of 6 | 6 of 6 | 6 of 6 |
| Grounds that carry some evidence, asked about it | at most 3 of 34 | **4 of 34** | 14 of 34 |
| Sound layouts that draw no question | at least 6 of 8 | 6 of 8 | 4 of 8 |
| Questions asked in all | | 43 | 53 |
| Far rebuttal, 8-bit file: real rebuttals flagged | at most 3 of 28 | 0 of 28 | |
| Far rebuttal, 8-bit file: swapped rebuttals flagged | at least 37 of 40 | 37 of 40 | |

The 16-bit file flagged no real rebuttal and 38 of 40 swapped ones. The six real rebuttals of the new kind, which the marks file leaves out, were not flagged, nor was any restatement.

**The far-rebuttal flag met both marks, one with nothing to spare.** The three swapped rebuttals it missed came from diagrams on close subjects, and one scored 0.249, just above the line. The lowest real rebuttal scored 0.31. As in trial 13, what it has been seen to find is a rebuttal on another subject altogether.

**The grounds change missed one mark, by one.** It asked about evidence in 4 of the 34 diagrams whose grounds carry some. In each, the cue could not read the evidence that is there: a count in words ("nine had a mass per metre below the median", "about four times as many plastic fibres"), or an observation with no number ("the forest floor ahead of the front still had a thick layer of leaf litter"). On the same set the cue now in the page asked 14 of the 34 and left 4 of the 8 sound layouts without a question.

**Reported, with no mark.** The code for the other cues was not changed. A warrant that is evidence was asked about in 6 of 6. A restated rebuttal was asked about in 6 of 6, and 6 of the 34 real rebuttals were asked the same question. Grounds about the wrong thing drew their question in 1 of 6. A warrant about something else drew its observation in 4 of 4, and an unanswered rebuttal its question in 4 of 4.

**What it does not show.** Forty invented diagrams from one writer, a language model. They can fail the cues and cannot pass them. Whether each fault is the fault it is meant to be is the writer's judgement, checked by nobody. This set is now spent for any change to these cues.

**Decision: by the author.** The far-rebuttal observation met its marks and enters the page. The grounds change missed one mark by one; the author decided to ship it anyway, since on this set it does better than the cue it replaces on every count, and this write-up records the miss. The rule set beforehand said it would not ship, and that is the rule this decision sets aside.

## 23. Does the grounds cue, taught to read counts in words, pass on a fourth set of diagrams?

**The idea.** Trial 22 found the cue for grounds blind to two kinds of evidence: a count written in words ("nine had a mass per metre below the median", "four times as many") and an observation with no number. On 2 December 2026 the author asked for both to be read, here and in other lenses where they bear. The engine gained `countSpans`, which finds a count or a share written in words ("nine of the twelve", "two thirds", "twice as", "one in five", "four in every hundred") and leaves a number word alone ("one objection", "two sides", "one of the most"). It feeds the grounds and warrant cues and the engine's series of evidence named in a sentence, which the Load map, the suggestion chips of the Claim tracer and the paragraph chain table read. The grounds cue also reads an observation with no number: a phrase such as "in our plots" or "in a national survey", or a comparison ("those with a mentor were more likely than"). The code was tuned on the third set, where it asked none of the 34 diagrams with evidence (`results-toulmin-stage1-set3-counts-tuning.json`). That run is a record of the tuning, not a test.

**What else changes.** On the built-in texts and two long texts of trial material (1,027 sentences), 20 sentences now count as naming evidence, each with a real count in words ("half as much sediment", "about three quarters of participants", "four in every hundred tenants"). `tools/diff_engine.js` finds no note gone or added and no sentence read differently, and the shared cases of `tests/golden` do not change.

**The cases.** 40 diagrams in `tools/trials/toulmin_stage1_cases_4.json`, on subjects none of the first three sets used. The brief (`tools/trials/toulmin_stage1_brief_4.md`) is the third set's with three changes: the 108 subjects already taken; the FORMAT line mended to 40 objects; and a line asking that the evidence in the grounds take varied forms, among them a count or a share written out in words and an observation with or without a number. The writer, a language model started for this one job, read the brief and no other file, and the record of its run shows one tool, that read. All 40 diagrams passed the check by rule. The marks and the hash of the cue code were committed before the set was written, and the set was committed before it was run.

**The marks**, those of trial 22, set before the set was written: grounds that give no evidence are asked about it in at least 5 of 6; diagrams whose grounds carry some evidence are asked in at most 3 of 34; at least 6 of the 8 sound layouts draw no question. The change ships only if it meets all three.

**The result.** A figure in bold misses its mark (`results-toulmin-stage1-set4.json`; the cue of 0.52.0 on the same set, run after, in `results-toulmin-stage1-set4-cues-of-0.52.0.json`).

| What was counted | Mark | Changed cues | Cues of 0.52.0 (not planned; run after) |
|---|---|---|---|
| Grounds that give no evidence, asked about it | at least 5 of 6 | 6 of 6 | 6 of 6 |
| Grounds that carry some evidence, asked about it | at most 3 of 34 | 0 of 34 | 1 of 34 |
| Sound layouts that draw no question | at least 6 of 8 | **5 of 8** | 5 of 8 |
| Questions asked in all | | 34 | 35 |

**The miss is not from this change.** The three sound layouts that drew a question drew it from cues this change did not touch: whether the grounds bear on the claim, whether the claim is qualified, and the wording of the rebuttal. The cue of 0.52.0 asks the same three. The changed code asked no sound layout about evidence and read no sound warrant as evidence.

**The set tests the change only a little.** The two codes ask differently of one diagram in 40. Its grounds say "In a national survey, most members of the public said they would trust the police more", and only the new code reads that as an observation. Most grounds in this set also carry a citation or a figure in digits, which both codes read. Sentence by sentence, the new code reads 43 of the 53 grounds sentences of the 34 diagrams with evidence as naming some, and the code of 0.52.0 reads 41. Of the 10 it still does not read, some hold a count or a measure in words that `countSpans` does not take ("When I asked twelve friends who rent in our city about their plans, nine named housing costs", "stayed at twenty degrees"), and some a first-person observation ("In video clips I watched", "which I visited during a cold spell"). None of these changed a question, since another grounds sentence of each diagram carried evidence, but they lower the count in the row that says how many grounds sentences name evidence.

**Reported, with no mark.** A warrant that is evidence was asked about in 5 of 6, as with the cue of 0.52.0. A restated rebuttal was asked about in 6 of 6, and 7 of the 34 real rebuttals were asked the same question. Grounds about the wrong thing drew their question in 0 of 6. A warrant about something else drew its observation in 3 of 4, and an unanswered rebuttal its question in 4 of 4.

**What it does not show.** Forty invented diagrams from one writer, a language model. They can fail the cues and cannot pass them. Whether each fault is the fault it is meant to be is the writer's judgement, checked by nobody. This set is now spent for any change to these cues.

**Decision: by the author.** The change missed one mark by one, through cues it did not change, and does as well as or better than the cue of 0.52.0 on every count. The author decided to ship it, and this write-up records the miss. The rule set beforehand said it would not ship, and that is the rule this decision sets aside. The 10 grounds sentences still not read are to be taken up later, tested on a fresh set.

## 24. Does word surprise from a small language model find the news of a sentence? Job 1, by a second route

**The idea.** Job 1 of the [plan for a language model](../local-llm-plan.md) asks for the words that carry the news of a sentence. A language model gives each word a probability, and surprise is minus the log of it. The trial asks whether the content word, or run of content words, that a small model finds most surprising is the planted news. The marks, the method, the arms and the runner (`tools/trials/surprise_trial.py`) were committed before any run, in [the plan](../surprise-model-plan.md). Nothing in the method changed between the two stages, and the runner's hash is in both results files.

**The models.** Nine arms: Pythia 14m, 31m and 70m (EleutherAI, Apache-2.0), each at three checkpoints (`step1000`, `step8000`, `step143000`). Each arm has two scores (`S`, surprise in context; `D`, surprise in context less surprise without the passage) and two picks (the one most surprising content word; that word with the content words beside it that are at least as surprising as the sentence's median). That is 36 configurations. The run was on a CPU, at about 0.1 to 0.3 seconds per target sentence.

**The cases.** Stage 1, choosing, on 24 passages of the three earlier sets (`news_tuning`, `news2_tuning`, `news`), 48 targets. Stage 2, the test, on `news2` (12 passages, written to mend trial 9's fault) and `news3` (12 passages, written blind to its brief by a fresh writer after the plan was committed and checked by rule). Each passage has its target in two orders, with the news last or early.

**The marks**, fixed beforehand: on **each** test set, the chosen configuration's pick lands on the news in at least 9 of 12 targets where the news comes early, and at least 10 of 12 where it comes last. Only the configuration chosen on stage 1 can pass.

**The choice.** `70m|step8000|D|phrase` (the 70m model at 16.8 billion training tokens, the score that takes away what the passage already gave, the phrase pick). On the choosing passages it landed 10 early and 12 last, of 24.

**The result.** A figure in bold misses its mark (`results-surprise-test.json`). The two baselines use no model.

| Set | Mark, news early | Mark, news last | Chosen: early | Chosen: last | Last third of the sentence (early, last) | Words not used before (early, last) |
|---|---|---|---|---|---|---|
| news2 | at least 9 of 12 | at least 10 of 12 | **5 of 12** | **8 of 12** | 4, 12 | 8, 8 |
| news3 | at least 9 of 12 | at least 10 of 12 | **8 of 12** | 10 of 12 | 0, 12 | 8, 8 |

**What it shows.** The chosen configuration missed three of the four marks, so it fails. The one mark it met, news last on `news3`, is met by the baseline of taking the last third of the sentence, which lands 12 of 12 there and on `news2`. That baseline lands 4 and 0 of 12 where the news comes early, so the chosen configuration is ahead of it there (5 and 8), but not by enough for the mark. The other baseline, the content words the passage has not used, reaches 8 and 8 on both sets: above the chosen configuration on `news2` (early 8 against 5, last 8 against 8) and level with it on `news3` early. The most surprising content word of the 70m model falls at a median of 0.44 of the way along the sentence when the news is early and 0.75 when it is last, so it follows the end of the sentence more than the news. The other eight arms, counted on the test sets and not eligible to pass, do no better on the news-early mark: the best of all 36 configurations reaches 8 of 12 early on each set, below the mark of 9.

**What it does not show.** That no language model finds the news. These are nine small Pythia models, one family, with a pick and two scores fixed in advance, and 24 invented passages. A bigger or different model, or a different way of reading its probabilities, is not tested. The result also says nothing about surprise as a picture for the writer, only about its use as a finder of the news.

**Decision: a fail.** Word surprise from these models does not replace or add to the rule-based finder of the news, and nothing reaches the page. The plan's next step, the natural set labelled by two people, is not earned by this route. The 36 configurations' counts on both sets are in the results file.

**A look afterwards at the models trial 24 did not read** (`results-surprise-look.json`, from `tools/trials/surprise_look.py`). The author asked on 3 December 2026 for the three kinds of model left out to be tried: GPT-2 small (the best fit to reading times in Shain et al. 2024), distilgpt2, and the Ettin decoders, whose last phase of training included scientific papers. The script imports the trial's arithmetic, scores and picks unchanged, and records the runner's hash. The test sets had already been read, so none of these could pass; the counts are for the record. For each model the table gives the configuration trial 24's rules would have chosen on the choosing sets, and its counts on the test sets. A figure in bold is below the mark.

| Model | Size | Would have chosen | news2 early (9) | news2 last (10) | news3 early (9) | news3 last (10) |
|---|---|---|---|---|---|---|
| GPT-2 small | 124M | D, phrase | **7** | **9** | **7** | **8** |
| distilgpt2 | 82M | D, phrase | **5** | **7** | **7** | **8** |
| Ettin decoder 17m | 17M | D, phrase | **6** | **4** | **6** | **8** |
| Ettin decoder 32m | 32M | D, phrase | **5** | **7** | **7** | **7** |
| Ettin decoder 68m | 68M | D, phrase | **5** | **7** | **6** | **7** |

None would have met the marks. The best of any of their 20 configurations on the test sets reached 8 of 12 early and 9 last on news2, and 7 early and 8 last on news3, so all are below the early mark on both sets, as the nine Pythia arms were. GPT-2 small, the best fit to reading times in the literature, did no better than the Pythia models. Every tokenizer marks the start of a word, so the correction applies to each. Trial 24's conclusion covers these models too.

## 25. Should a small embedding model replace the meaning model, judged on equal terms?

**The idea.** Trial 10 failed bge-small-en-v1.5 at gate 4, but it judged the candidate's lines, chosen by a rule on tuning cases, against all-MiniLM-L6-v2 at the lines set by hand when the page was built. MiniLM never had its lines chosen by the same rule. Three small models have also appeared since trial 8. The [plan](../embedding-fair-trial-plan.md) puts every model on equal terms: the nine sets of trial 8 by rank (stage 1), then, for any candidate that passes, gate 4 with MiniLM's five lines chosen by the same rule, judged on trial 10's held-out cases and on a fresh set (stage 2). The candidates, the stages, the rule and the marks were committed before the fresh set was written. Both stages were run once, on 3 December 2026, on an Apple M5 Pro, with nothing changed between them.

**The models.** Eight candidates, each read at 8 bits by the page's library (Transformers.js 3.8.1). Three are new: mdbr-leaf-mt (`MongoDB/mdbr-leaf-mt at 1ed41b2`), mxbai-embed-xsmall-v1 (`mixedbread-ai/mxbai-embed-xsmall-v1 at e6ac24e`) and granite-embedding-small-english-r2 (`onnx-community/granite-embedding-small-english-r2-ONNX at 1dc7835`, with its pooling from `ibm-granite/granite-embedding-small-english-r2`). All three are Apache-2.0, and each took its pooling and prefix from its own files: mean, mean and the first token, with no prefix, since none names a default prompt. The other five are the files trial 8 read, at the revisions it recorded. None was left out. mdbr-leaf-mt ships its own 8-bit ONNX file, so nothing had to be exported.

**One change to the runner, made before any candidate was read.** mdbr-leaf-mt ends in a Dense layer, a projection from 384 to 1,024 dimensions listed in its `modules.json`. Its ONNX file holds that layer as a second output, `sentence_embedding`, and its model card says to use that output with the page's library. As committed, `tools/trials/fair_embed_trial.py` would have pooled the token states and skipped the projection, which is not the model as trained. On the author's decision, the runner now reads a model whose `modules.json` lists a Dense module through its own `sentence_embedding` output, and `tools/trials/scale_trial.py` gained the `--output` option that `embed_trial.py` already had. In a check before the run, on the page's three check sentences at 8 bits, the projection moved the cosine of the unrelated pair from 0.494 to 0.415. No other candidate has a Dense module, and the plan's candidates, stages, rule, marks and cases are unchanged. The runner also now records the commit fetched for the three new models.

**One read before the run.** As the plan records, a stand-in run read the fresh set once with MiniLM's own files after the set passed its check, to see that `scale_trial.py` could read it. That run showed MiniLM's counts on the fresh set at its lines chosen by the rule, before any candidate read the set. Nothing was changed after it.

**The marks**, fixed beforehand. Stage 1, trial 8's: no more than one item below MiniLM on each of sets 1 to 8 and no lower on set 9 (no loss), and better by two items or more on three sets and higher by .03 on set 9 (a gain). Stage 2, trial 10's, now against MiniLM at its own lines chosen by the rule, on **both** held-out sets: on each of the five lines, at most one fewer true item and at most one more false alarm at 8 bits; at least as many true items in all; for Clutter, at most one more false alarm on the halves of the drafts with no restatement; and the 16-bit file on WebGPU within 0.03 of full precision on the page's check sentences.

**Stage 1: the nine sets, by rank.** Every model was read one text at a time on WebAssembly, MiniLM in the same run (`results-fair-embed-stage1.json`, with one file per model in `fair-embed/`). A "no" in bold misses its mark.

| Set | of | MiniLM-L6 (shipped) | mdbr-leaf-mt | mxbai-xsmall | granite-small-r2 | bge-small | gte-small | e5-small | arctic-embed-s | MiniLM-L12 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1. A point made twice: planted pairs among the 8 closest | 16 | 5 | 5 | 5 | 1 | 5 | 5 | 5 | 4 | 4 |
| 2. A statement and its denial among the 8 closest (fewer is better) | 8 | 7 | 6 | 7 | 8 | 7 | 7 | 8 | 8 | 8 |
| 3. Fresh starts and front links seen as such | 28 | 18 | 20 | 18 | 28 | 21 | 24 | 15 | 26 | 18 |
| 4. The planted point is the sentence nearest the rest | 12 | 5 | 4 | 5 | 6 | 5 | 3 | 6 | 4 | 4 |
| 5. A claim's two paragraphs are the two nearest | 8 | 8 | 8 | 8 | 8 | 8 | 8 | 8 | 8 | 8 |
| 6. The nearest source sentence is the one reworded | 80 | 70 | 70 | 69 | 69 | 72 | 70 | 74 | 70 | 72 |
| 7. The faithful rewording is the closer one | 8 | 6 | 7 | 8 | 6 | 6 | 6 | 8 | 7 | 6 |
| 8. Two names for one thing among the 10 closest pairs | 10 | 6 | 8 | 6 | 9 | 8 | 9 | 7 | 7 | 7 |
| 9. Rank correlation with five experts, on 100 pairs (BIOSSES) | | .796 | .818 | .827 | .863 | .835 | .873 | .810 | .837 | .827 |
| No loss | | | yes | yes | **no** | yes | **no** | **no** | yes | yes |
| A gain | | | **no** | **no** | **no** | yes | **no** | **no** | **no** | **no** |
| Seconds to read 200 sentences | | 0.98 | 1.00 | 1.01 | 2.54 | 1.91 | 1.99 | 2.22 | 2.04 | 1.97 |
| The 8-bit file, MB | | 23 | 23 | 24 | 52 | 34 | 34 | 34 | 34 | 34 |

Only bge-small-en-v1.5 went on to stage 2.

**Stage 2: every model's lines chosen the same way.** Each line is the middle of the widest run of best-scoring values on a grid of 0.01, on the tuning cases alone (`results-fair-embed-stage2.json`; every count in `fair-embed/results-scale-bge-small-en-v1.5.json`).

| Lines | `MTWICE` | `MPARA` | `MPAIR` | `NLIMIN` | `BAR` |
|---|---|---|---|---|---|
| All-MiniLM-L6-v2, set by hand when the page was built | 0.72 | 0.70 | 0.45 | 0.30 | 0.50 |
| All-MiniLM-L6-v2, chosen by the rule | 0.73 | 0.55 | 0.75 | 0.22 | 0.42 |
| bge-small-en-v1.5, chosen by the rule | 0.89 | 0.69 | 0.80 | 0.61 | 0.67 |

In both tables below, each cell gives true items let through and false alarms. The candidate is judged against the second column, MiniLM at its lines chosen by the rule, and a figure in bold misses its mark. The first column, MiniLM at its hand-set lines, is reported beside it and was trial 10's comparison.

**On trial 10's held-out cases.**

| Line and test | MiniLM, hand-set lines | MiniLM, lines by the rule | bge, 8 bits on WebAssembly | bge, 16 bits on WebGPU |
|---|---|---|---|---|
| `MTWICE`: Clutter, top 8 a draft (16 restatements; clean halves) | 1, 1 (clean: 0) | 1, 1 (clean: 0) | 0, 0 (clean: 0) | 0, 0 (clean: 0) |
| `MPARA`: Source overlap (20 faithful, 20 unrelated) | 20, 0 | 20, 4 | 20, 5 | **18**, 4 |
| `MPAIR`: Term tracker (20 same, 20 near) | 16, 14 | 5, 2 | 11, 3 | **0**, 0 |
| `NLIMIN`: NLI filter (16 contradictions; false contradictions of 80) | 16, 0 | 16, 1 | 16, 0 | **12**, 0 |
| `BAR`: Abstract & ending (8 on-subject, 8 off-subject) | 8, 0 | 8, 1 | 8, 0 | **2**, 0 |
| Total across the five lines | 61, 15 | 50, 9 | 55, 8 | **32**, 4 |

**On the fresh set** (`tools/trials/fair_cases.json`, the same shapes and counts).

| Line and test | MiniLM, hand-set lines | MiniLM, lines by the rule | bge, 8 bits on WebAssembly | bge, 16 bits on WebGPU |
|---|---|---|---|---|
| `MTWICE`: Clutter, top 8 a draft (16 restatements; clean halves) | 0, 4 (clean: 2) | 0, 3 (clean: 2) | 0, 0 (clean: 0) | 0, 0 (clean: 0) |
| `MPARA`: Source overlap (20 faithful, 20 unrelated) | 1, 0 | 12, 0 | 16, **2** | **10**, **3** |
| `MPAIR`: Term tracker (20 same, 20 near) | 17, 16 | 6, 0 | 11, **4** | **0**, 0 |
| `NLIMIN`: NLI filter (16 contradictions; false contradictions of 80) | 15, 1 | 16, 2 | **13**, 0 | **13**, 1 |
| `BAR`: Abstract & ending (8 on-subject, 8 off-subject) | 8, 0 | 8, 1 | 8, 0 | **5**, 1 |
| Total across the five lines | 41, 21 | 42, 6 | 48, 6 | **28**, 5 |

**The half-precision WebGPU check**, on the three sentences of `MEANCHK` in `src/ui.js`.

| Model and mode | Pair 1 (paraphrase) | Pair 2 (unrelated) | Largest gap from reference |
|---|---|---|---|
| bge-small-en-v1.5, full precision on WebAssembly (reference) | 0.8808 | 0.5097 | 0 |
| bge-small-en-v1.5, 16 bits on WebGPU | **0.7496** | **0.5790** | **0.1312** |
| All-MiniLM-L6-v2, 16 bits on WebGPU (`MEANREF` 0.7125, 0.1355) | 0.7125 | 0.1360 | 0.0005 |

**What it shows.**

- Stage 1 repeated trial 8 exactly. MiniLM and the five candidates read before gave the same count on all nine sets, from 8-bit files with the same hashes. bge-small-en-v1.5's pass here is trial 8's pass again, not new evidence.
- None of the three new models passed stage 1. mdbr-leaf-mt met "no loss" (one item below MiniLM on set 4), but was better by two only on sets 3 and 8, and higher by .022 on set 9, short of .03. mxbai-embed-xsmall-v1, which its makers retrained from MiniLM-L6, gave MiniLM's count on six of the eight sets and was better by two only on set 7. granite-embedding-small-english-r2 saw all 28 fresh starts and front links and agreed with the experts at .863, but it found 1 of the 16 planted restatements where MiniLM found 5, which fails "no loss". At 52 MB it is also the largest file and the slowest model in the trial.
- On trial 10's held-out cases, judged on equal terms, bge-small-en-v1.5 at 8 bits met every mark: 55 true items and 8 false alarms, against 50 and 9 for MiniLM at its lines chosen by the rule. Its own counts and lines are trial 10's to the item. The difference is MiniLM's side. At its lines chosen by the rule MiniLM lets through 11 fewer true items than at its hand-set lines, all of them on `MPAIR`, where the rule chose 0.75 in place of 0.45 and 5 of the 20 pairs of terms for one thing got through, where 16 had at the hand-set line. Trial 10's fail at 8 bits on these cases came from comparing against the hand-set lines.
- On the fresh set it missed three of the five lines at 8 bits: `MPARA` (2 false alarms where MiniLM had none), `MPAIR` (4 where MiniLM had none) and `NLIMIN` (13 of 16 contradictions let through where MiniLM let all 16 through). It let through more true items in all (48 against 42), so it fails on the lines, not on the total.
- The 16-bit file on WebGPU fails as it did in trial 10: the check pair moves by 0.1312, more than four times the page's limit of 0.03, and on both held-out sets the 16-bit file misses four of the five lines. MiniLM on WebGPU stays within 0.0005 of `MEANREF`.
- Reported, with no mark: on the fresh set, MiniLM at the hand-set `MPARA` of 0.70 let through 1 of the 20 faithful rewordings, where trial 10's held-out cases had 20 of 20. At the line chosen by the rule, 0.55, it let through 12. At the hand-set `MPAIR` of 0.45 it let through 16 of the 20 near pairs of terms. These are counts on one writer's cases, and no line of the page changes because of them.

**What it does not show.** The cases are invented, except BIOSSES in set 9, so they can fail a model and cannot prove one good. The fresh set comes from one writer, a language model, and is now spent for this question. With counts this small, a difference of one or two items can be chance. The three new models were judged by rank alone: by the plan, a model that fails stage 1 never has its lines chosen, so how they would do at lines of their own is not known. The trial says nothing about whether writers revise better with one model or another.

**Decision: all-MiniLM-L6-v2 stays.** No candidate passed every mark, which is the plan's rule for keeping it. bge-small-en-v1.5, the only candidate to reach stage 2, failed three lines of the fresh set and the WebGPU check. Nothing in the page was changed.

## 26. Does a late-interaction model see the link that arrives after the verb?

**The idea.** The page's meaning model gives a span of text one vector. A late-interaction (ColBERT) model gives every word a vector, and two spans are as close as their words are to their best partners on the other side. Such a model might see a link wherever it sits in the sentence, and could name the two words that make it. The model was found in FastEmbed's list of models in December 2026.

**The model.** `mixedbread-ai/mxbai-edge-colbert-v0-17m` at revision `592c641`: 17 million parameters, a vector of 48 numbers for each token, English, Apache-2.0. FastEmbed lists its ONNX file at 68 MB. It was read in Python through PyLate, at full precision, on GitHub's servers, because Hugging Face cannot be reached where the page is built. No browser file was tried.

**The method.** Trial 1's rule, as the page runs it, with one change: how close two spans are. The closeness of two spans is the mean of each word's best match on the other side, taken both ways and averaged. The lines, the kinds and the mark are the page's (`src/ui.js`). Where the page divides each sentence was taken from the page (`tools/trials/late_link_spans.py`). The margin was chosen on the first set by run_trials.py's rule. Two readings were run: each span read on its own, as the page reads spans, and each sentence read whole, with the words of each span taken from it. Which reading would be judged was fixed before the second set was scored: the one with more late links caught less false alarms on the first set.

The same script, with all-MiniLM-L6-v2 at full precision in place of the late-interaction model, gave trial 1's counts on the second set again: 1 of 7 late links, 1 of 7 false alarms, 3 of 6 fresh starts, 6 of 7 front links seen as linked. So the script reads the cases as the page does.

**The result.** The marks are for the second set, with the reading on its own, which was judged. A figure in bold misses its mark.

| | pass mark | MiniLM, this script | on its own, first set | on its own, second set | read whole, second set |
|---|---|---|---|---|---|
| late links marked as late | at least 5 of 7 | 1 of 7 | 4 of 6 | **4 of 7** | 0 of 7 |
| front links wrongly marked as late | at most 1 of 7 | 1 of 7 | 1 of 6 | 1 of 7 | 0 of 7 |
| unrelated sentences marked as late | | 0 of 6 | 0 of 5 | 1 of 6 | 0 of 6 |
| front links seen as linked | | 6 of 7 | 3 of 6 | 6 of 7 | 6 of 7 |
| unrelated sentences seen as a fresh start | at least 5 of 6 | 3 of 6 | 4 of 5 | 5 of 6 | 5 of 6 |
| the margin, chosen on the first set | | 0.20 | 0.01 | 0.01 | 0.30 |

The counts are in [results-colbert-mxbai-edge-17m.json](results-colbert-mxbai-edge-17m.json).

**What it shows.**

- It misses the first mark by one late link. It meets the other two, and it is the first model to see 5 of 6 unrelated sentences as fresh starts.
- The meeting is weaker than it looks. Every closeness falls between 0.85 and 0.98, because small words such as "the" and "a" match their like in any sentence at about 0.99. The gaps the mark reads are 0.014 to 0.045, and the margin chosen was 0.01, the lowest the rule tries. No other margin did as well on the first set.
- The fresh-start line, taken from the draft, sits at 0.96. It catches unrelated sentences, and it also catches linked ones: 3 of the 7 late links and 1 of the 7 front links fell below it in the second set, and 5 of the 6 late links in the first.
- The two words it would name are almost never the link. In 18 of the 20 pairs of the second set, the closest pair of words was two small words ("the" and "a", "of" and "a").
- Read whole, it sees no late link at all. Each word of an opening carries the meaning of its whole sentence, so the opening is as close to the sentence before as the close is.
- Leaving out small words might help. That idea came from the second set, so it would need a third set written before it is run.

**Decision: not shipped.** It misses a mark, its two met marks rest on gaps of a few hundredths, and the words it would name are not the link.

## 27. Can a rule pair the sentences of two editions of Darwin's *Origin*?

**The idea.** The Darwin case study of `ggtopicemphasis` compared whole chapters of 1859 and 1872. A chapter's rate can fall because Darwin rewrote old sentences, dropped them, or added new ones, and the rate cannot say which. So each sentence of one edition is paired with its counterpart in the other, and sorted into kept, rewritten, dropped or added. This trial uses no model to do the pairing. It is here because the rule had to pass a written test before its groups were used.

**The plan** is in [origin-alignment-plan.md](origin-alignment-plan.md). It was written before the rule, with the four groups, the test, the pass marks and the questions to be asked.

**The rule** is `align()` in `r/ggtopicemphasis/data-raw/origin_align.js`. Two sentences are kept if they have the same words in the same order. Any others are scored by the weight of the words they share, rare words counting for more, over the weight of the shorter sentence. Less is asked of two sentences that stand where the order of the book puts them. The cut-offs are this project's own.

**First test, and why it was not enough.** 120 sentences were drawn at random, 30 from each group the rule made. A language model (Claude) marked them on a sheet that showed the five most similar sentences of the other edition. It is the model that wrote the rule. By those marks the rule was right on 115 of 120 and met every pass mark, and version 0.64.0 used it.

Then the author marked 29 of the sentences, in random order, without seeing the rule's answers. He and the rule agreed on 18. All 11 differences went one way: he had found a match, and the rule had not.

| | the author agrees | by the marks after reading in place |
|---|---|---|
| called rewritten | 11 of 11, with the same partner each time | 11 of 11 |
| called dropped | 4 of 12 | 8 of 12 |
| called added | 3 of 6 | 6 of 6 |

Each disputed sentence was read again in its place in both editions. In four of the 11 the rule was wrong. In the other seven, the sentence he had picked was the later version of a different sentence, which the marking page did not show him. A second look on the page could not be used, because a note added to it was badly worded and read as the opposite of what it meant. The model did the rest of the marking.

Reading in place also showed what the sheet had missed. The plan had promised the sentences on either side, and the sheet left them out. All the sentences called dropped or added were read again that way. Eight of the 30 called dropped turned out to be rewritten, so the rule was right on 22, and the pass mark is 24. **The first rule does not pass.**

**Second rule, second test.** Three things were added for the causes seen among the misses: a sentence folded into its neighbour's counterpart, a small gap between two pairs, and a passage that moved within its chapter. The plan for the new test was written first. 120 new sentences were drawn, and 20 more from the pairs that only the new rule makes. The same model marked each one in its place, before the rule's answers were opened.

| | pass mark | first test, final marks | second test |
|---|---|---|---|
| called kept | 24 of 30 | 30 | 30 |
| called rewritten | 24 of 30 | 30 | 30 |
| called added | 24 of 30 | 30 | 28 |
| called dropped | 24 of 30 | 22 | **17** |
| all 120 | 90% | 112 (93.3%) | **105 (87.5%)** |
| the 90 not called kept | 85% | 82 (91.1%) | **75 (83.3%)** |
| pairs only the new rule makes | 16 of 20 | | 19 |

**What it shows.**

- When the rule pairs two sentences, it is right. When it says that a sentence of 1872 is new, it is nearly always right.
- When it finds no partner for a sentence of 1859, that is right only about half the time. The others were reworked heavily, or folded into the sentence beside them. Darwin cut fewer sentences than the rule suggests.
- The marks are a model's, and the model wrote the rule. No person has marked the second test. A few of the marks were close calls.
- On the texts the article uses, 134 of the 140 sentences of the second test occur with the same words, and the rule gives all 134 the answer it gave in the test.
- No sentence of the 1872 Chapter VII is paired with one of 1859, at the main cut-offs or with every cut-off a third lower.

**One thing was added after the plan: section headings are left out.** The two Gutenberg files set them differently. The 1859 file runs most of them into the first sentence of a section. The 1872 file puts most of them on lines of their own, where the rule engine read 74 of them as very short sentences. That was a fault in the published chapter figures too, and it made the 1872 sentences look shorter and less linked than they are. The headings are now left out of both editions and every table was built again. Each group holds the same number of sentences either way.

**Decision: three groups are used, and the fourth is not.** The plan said that all the groups must pass or none is used. This departs from it. Kept, rewritten and added passed in both tests, and the article uses them. "Dropped" failed in both. The table now calls it "unmatched", the article makes no claim about what Darwin cut, and unmatched sentences are counted with rewritten ones as old text. The choice was made after the results were seen, and the article says that it departs from the plan. The findings on voice, hedging and flow hold with every cut-off a third lower and a third higher. The finding on sentence length does not.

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
| Ettin encoders (Johns Hopkins and LightOn, 2025; the paper is at ICLR 2026) | A family of ModernBERT-style encoders from 17 million to 1 billion parameters, with an 8,000-token window. The authors report that they beat ModernBERT at every size, and that the 150-million encoder scores 89.2 on MNLI. | The 17- and 32-million sizes are the first long-window encoders as small as the meaning model the page ships. | The most promising line. In December 2026 three entailment models built on them were found: EttinX-nli-xxs (17 million parameters, with a browser copy), EttinX-nli-xs and finecat-nli-v2-xs (32 million each). They were tested on the marks of trial 2 and none passed (trial 21). |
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
13. A rule tuned on one writer's diagrams did not pass on another's (trial 12). The cues of the Claim tracer, reworked after trial 11, met every mark on the 34 diagrams they were reworked on and one mark of four on a second set from another model: a restated rebuttal was asked about in 3 of 6, and no sound layout of 8 went without a question. They asked 57 questions of that set where the cues they replaced asked 101.
14. The meaning model does not see the joins of a Toulmin layout (trial 13). A bridge score for the warrant accepted 6 and then 9 of 18 sound warrants. Closeness did not find grounds on a neighbouring claim or a rebuttal that restates the claim. Only the flag for a rebuttal far from the claim has not failed, and what it was seen to find is a rebuttal on another subject. With trials 11 and 12, a restated rebuttal has been missed by shared terms, by a list of words and by closeness.
15. Two encoders made for coreference, F-coref and the larger LingMess, linked 4 and 5 of 12 planted pronouns to their owner, against a mark of 9 and below the 6 of the rule "the subject of the sentence before" (trial 14). Where meaning pointed away from the subject before, neither was right once in six. LingMess joined 9 of 14 mentions made in other words to their entity, where F-coref joined 3.
16. Qwen3.5, read from one pass with no training, met no mark of route S (trial 15). The largest tried, 9B, was right on 10 of the 18 cases where meaning points away from the subject of the sentence before, where the encoders were right on 1 and none, and on 69% of the pronouns of GUM's academic writing, against 41% for the better rule. It fell one short of each mark for the hard cases, so by the plan's stop rule the cases get a second look before anything is trained; one of them, t2-22, is at fault.
17. Trained on GAP, WinoGrande and GUM, Qwen3.5-0.8B and 2B became level with the untrained 9B on GUM's academic writing (trial 16). Trained 2B was right on 70% of the pronouns and 76% of the pointers, the first result to meet a mark of job 9 on prose by people (pointers). But on the 16 cases where meaning points away from the subject of the sentence before, it was right on 4, where 9B was right on 9. Training taught the common pattern, not the exception.
18. A line for silence chosen on development questions, mostly Wikipedia, was too low for academic prose: 90 in 100 right where it was chosen, about 82 in 100 on GUM's academic writing (trial 17). Trained 2B still answered 14 of the 16 hard cases at its line, with 3 right. The model is sure of itself when it is wrong.
19. Trained the same way, Qwen3.5-4B met four of the six marks of route S and missed two narrowly: one hard case of T1, and four of T3's 151 linked pronouns (trial 18). It was right on 12 of the 16 hard cases, where untrained 9B was right on 9 and trained 2B on 4, and on 83% of the pronouns it linked in GUM's academic writing. Size helped where training alone had not. It is still far too large for the page.
20. A rule with no model, holding back route S's answer wherever two options that fit are mentioned just before the pronoun, failed at development (trial 19). On GUM's development questions it removed most wrong answers but hid about three in five right ones. Two candidates that fit, close before a pronoun, are the ordinary case in attested prose, and most of the hard cases do not have that shape.
21. A copy of the meaning model trained on GUM's coreference chains changed almost nothing on GUM's academic writing (trial 20). The shipped model already reads 20 of 24 openings that link back in other words as linked; the trained one read 19, against a mark of 26. Both read only 20 of 72 openings with no link as fresh starts: an opening that names nothing from the sentence before is most often still on the same subject, and the meaning model reads the subject.
22. Three small entailment models built on the Ettin encoders, with windows of 7,999 tokens, failed trial 2's marks on two sets of claims at both precisions (trial 21). On a whole paragraph they found few supports and lost most contradictions; the two EttinX models read every long section as support, the unrelated ones too. On single sentences they were nearly as good as the shipped model. A long window is not the same as reading a section.
23. On a third set of 40 diagrams written blind, the far-rebuttal flag met both its marks (0 of 28 real rebuttals, 37 of 40 swapped), and asking about evidence only when no grounds sentence has any met two of three, missing by one: 4 of 34 diagrams with evidence were asked, where the cue it replaces asked 14 (trial 22). The author shipped both. The four misses are evidence the cue cannot read: counts in words, and observations with no number.
24. Judged on equal terms, with MiniLM's lines chosen by the same rule as the candidate's, bge-small-en-v1.5 met every mark on trial 10's held-out cases and missed three of five lines on a fresh set; its 16-bit WebGPU file still drifts by 0.1312 (trial 25). Trial 10's fail at 8 bits came from comparing against MiniLM's hand-set lines, and the fresh set fails it again. Three newer small models (mdbr-leaf-mt, mxbai-embed-xsmall-v1, granite-embedding-small-english-r2) did not pass the rank marks of trial 8. All-MiniLM-L6-v2 stays.
25. A late-interaction model, which compares spans word by word, caught 4 of 7 late links against a mark of 5, and saw 5 of 6 unrelated sentences as fresh starts (trial 26). Its closeness is crowded between 0.85 and 0.98, because small words match everywhere, and the pair of words it would name as the link was two small words in 18 of 20 pairs.
