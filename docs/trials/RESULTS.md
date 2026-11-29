# Trials of the optional models

What was tried, what it showed, and what was decided. The numbers below are in [results.json](results.json) and come from `tools/trials/run_trials.py`, which drives the page itself with the two models it ships: the meaning model (all-MiniLM-L6-v2, 8-bit) and the entailment model (nli-deberta-v3-xsmall, 8-bit). The cases are invented texts in `tools/trials/cases.json`. They are small sets, written to answer one question each, and they show what a model can and cannot do here. They are not benchmarks.

Run on 29 November 2026 with version 0.50.0.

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

**Pass marks for a long-window model.** `run_trials.py --nli-model NAME` runs the same cases with any sequence-classification model placed in `model/NAME`. A model such as ModernBERT-base-nli (an 8,192-token window, about 150 MB at 8 bits) earns a place only if it gets at least 6 of 8 supports, 6 of 8 contradictions and 7 of 8 unrelated on the whole paragraph, and holds those figures on the long section. That model could not be downloaded in the environment where these trials were run, so it has not been tried.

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

## Not run here

These need files that could not be downloaded where the trials were run. The pass marks are set for all three. The runner tries another entailment model (`--nli-model`) or another embedding model (`--embed-model`) as it stands; LettuceDetect and EmbeddingGemma each need a loader that has not been written. [LOCAL.md](LOCAL.md) says how to run them on a computer that can download the models, and what is still to write.

| Model | For | Pass mark |
|---|---|---|
| ModernBERT-base-nli (8,192 tokens) | trial 2, long sections | as stated under trial 2 |
| LettuceDetect (ModernBERT, 4,096 tokens) | Source overlap: a restatement that changes what the source said | on the 16 supporting and contradicting paragraphs of trial 2, used as source and restatement: flag at least 6 of 8 contradicting restatements and at most 1 of 8 faithful ones |
| a larger embedding model (for example EmbeddingGemma, 300 million parameters) | trial 1, and the "said twice" pairs | on trial 1's second set: at least 5 of 7 late links, at most 1 of 7 false alarms, and at least 5 of 6 fresh starts |

## Newer models looked at, and what each would have to show

Read in November 2026. None has been run here. Sizes are as their publishers state them.

| Model | What is new about it | For this page | Verdict |
|---|---|---|---|
| Ettin encoders (Johns Hopkins and LightOn, 2025; the paper is at ICLR 2026) | A family of ModernBERT-style encoders from 17 million to 1 billion parameters, with an 8,000-token window. The authors report that they beat ModernBERT at every size, and that the 150-million encoder scores 89.2 on MNLI. | The 17- and 32-million sizes are the first long-window encoders as small as the meaning model the page ships. | The most promising line. No ready-made embedding or entailment version was found, so one would have to be trained. Worth a trial when one exists. |
| EmbeddingGemma (Google, 300 million parameters) and Qwen3-Embedding-0.6B | Small embedding models near the top of the public leaderboards for their size; all-MiniLM-L6-v2, which the page uses, now ranks about 150th for English. | A better "closeness", and a window longer than MiniLM's 256 tokens. | Ten to twenty-five times the size of the model in use. A trial has to show that the page's own tasks improve, since leaderboard rank is about retrieval. Pass marks are in the table above. |
| ModernBERT-base-nli | An entailment model with an 8,192-token window. | The claim-against-section check that trial 2 shows the small model cannot do. | Trial first. About 150 MB. |
| LettuceDetect | Marks the spans of an answer that its source does not support. | Source overlap: a restatement that changes what the source said. | Trial first. About 300 MB at 16 bits. |
| Qwen3-1.7B | A small generative model with a 32,768-token window; the browser build is 1.14 GB and needs WebGPU. | Could label or comment on anything, in principle. | Not recommended. It writes text, which this page does not do, and many classroom devices cannot run it. |
| Fine-tuned 7-billion-parameter classifiers for argument roles (ArguLens, 2026) | Macro-F1 of .73 on school essays; weakest on counterclaim and rebuttal. | Feedback on a Toulmin diagram. | Too large for a browser. See [the plan](../toulmin-feedback-plan.md). |

The best-paper and outstanding-paper lists of ACL 2026 were read for anything that bears on this page. They are about large language models, agents, speech and benchmarks. None offers a small model for discourse, argument, coreference or readability that could run in a browser.

## What the trials say about models for this page

1. The two small models are adequate for what they already do: ranking sentences of one draft by closeness, and labelling a pair of single sentences.
2. They do not stretch to the three new jobs tried here. A link placed late, support worked out from figures, and the role of a sentence are all beyond them.
3. A model earns a place by passing a written test on cases it was not tuned on. Two of the three ideas looked plausible on the first set of cases and failed on the second.
