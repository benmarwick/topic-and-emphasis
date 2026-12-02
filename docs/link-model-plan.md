# Plan: a link model, trained to see an opening that links back in other words

A plan, with the training and the tests that decide it. Written on 2 December 2026. On the same day the author decided that it is a second model, that the CC BY-SA genres may be trained on for a model that ships, and set the marks below. **It has since been trained and tested, and it failed** ([trial 20](trials/RESULTS.md)). L2 passed the stop rule on the development documents; on GUM's academic writing it read 19 of 24 openings linked in other words as linked, one fewer than the shipped model, against a mark of 6 more, and read the same 20 of 72 fresh starts. The shipped model already reads most links made in other words; where it fails is fresh starts, and training on GUM's chains did not change that. It is not to be built.

The idea is to take all-MiniLM-L6-v2, the meaning model the page ships, and train a copy of it with the `sentence-transformers` library. The training pairs would come from the coreference chains of GUM. The copy would learn one thing: that an opening which names, in other words, something the sentence before named is linked to that sentence.

## The short answer

1. **What it is for.** The Old → new lens and the Topic grid. Today a synonym counts as new by the rules, and the meaning model is the only second reading. Trials 1, 5 and 8 found that it misses most late links. They also found that it scores many unrelated short openings as linked.
2. **What it would be.** A second small model, opt-in, used only by those two lenses. Every other lens keeps all-MiniLM-L6-v2 and its fixed lines. That avoids what sank bge-small-en-v1.5 in trial 10: setting every fixed line again.
3. **How much it could help is bounded.** In GUM's 18 academic documents there are 433 joins within a paragraph that the page could measure. 27 of them open by naming the earlier thing in other words. 85 are fresh starts. That is the room: about 6 joins in 100 to gain, and about 20 in 100 to get right as fresh starts.
4. **The data is thin.** The CC BY genres of GUM give about 300 linked pairs in other words to train on (42 from openings and 274 from mentions), and 55 to develop on. Adding the CC BY-SA genres nearly doubles that. This is small. So the settings are fixed beforehand, there is a stop rule on the development set, and the academic documents are read once.
5. **The cost** is 23 MB more at 8 bits, the same speed as now (it is the same model, with new weights), and one more switch.
6. **What it cannot do.** It compares parts of sentences, so it cannot say which words link. It cannot resolve "it" or "this": the page leaves openings with no content word to the rules, and job 9 is about those. It is not a way to the hard cases of job 9.

## Where the page is now

The Old → new lens divides each sentence at its main verb. It compares the opening of each sentence with the close and with the opening of the sentence before (`src/ui.js`, the block that begins "given and new, by meaning").

- **The line for a fresh start comes from the draft.** The page compares each opening with the closes of the sentences 3 to 12 before it. It takes the point three quarters of the way up those scores. An opening below that line, for both parts of the sentence before, is a fresh start, unless it is closer to an earlier sentence of the paragraph ("reaches further back").
- **Two fixed values remain.** When a draft gives fewer than 8 such scores, the line is 0.30. A second line, for the close, is 0.45 in the same case. "Near both" means the two scores are within 0.05 of each other. All three belong to all-MiniLM-L6-v2's scale.
- **An opening with no content word** ("This", "It") is marked "a pointing word", and the rules read it.
- **The Topic grid** turns "no link" into "meaning only" when a whole sentence sits closer to the one before than three quarters of all the pairs of sentences in the draft. That line too is taken from the draft.

What the trials found with the shipped model:

| Trial | Cases | What it found |
|---|---|---|
| 1 | Constructed pairs, second set | 1 of 7 late links marked as late; 3 of 6 unrelated openings seen as a fresh start. The late-link mark was removed. |
| 5 | The same pairs | EmbeddingGemma, 13 times the size, did no better: 2 of 7 late links, 0 of 6 fresh starts. |
| 8 | Set 3: fresh starts and front links | 18 of 28 for the shipped model. Of 13 unrelated openings, it saw 4 as a fresh start. |
| 10 | Fixed lines | bge-small-en-v1.5 failed gate 4 on two fixed lines, and its half-precision file failed the WebGPU check. |

So the fault is known and has two sides: an opening linked in other words is often not seen as linked, and a short unrelated opening is often seen as linked. Neither a larger general model nor a different small one fixed it. A model trained on this job might.

## Why a fine-tuned copy, and why a second model

- **A copy of the same model** keeps the tokenizer, the size, the speed, the library and the way the vector is taken (the mean of the token vectors). Only the weights change.
- **A second model, not a replacement.** Training moves the whole scale. Replacing all-MiniLM-L6-v2 would mean testing again every fixed line in the page: 0.72 (Clutter), 0.70 (Source overlap), 0.45 (Term tracker), 0.30 (which sentences the entailment model reads), 0.50 and 0.15 (the meaning views), and the WebGPU self-check. The link views use a line taken from the draft, so they need only the three small fixed values above to be set again.
- **The cost of the second model** is one more download of 23 MB, made only when the writer asks for it.

## The data

### Where it comes from

GUM, at the commit the other trials use (`1d999e5a0327ecb83015007774f6a9be23ecbc41`). Its annotations are CC BY 4.0. Each genre's texts carry their own licence.

| Use | Genres | Licence of the texts | Documents |
|---|---|---|---|
| Training and development | court, news, interview | CC BY | 57: 45 train, 6 dev, 6 test, by GUM's own partition |
| A second arm only, if the author allows | bio, voyage | CC BY-SA | 38: 30 train, 4 dev, 4 test |
| Held out, read once | academic | CC BY | all 18, whatever GUM's partition |
| Not used | essays, fiction, letters, podcasts, wikiHow (NC); Reddit (restricted); conversation, speech, textbook, vlog (not listed) | | |

GUM's test partition of the training genres is kept out of training too, and is read once as a second held-out set in another register.

### What a join is

The same unit as the page. Two sentences in a row within one paragraph. The second has a main verb that is not its first word (GUM's own parse: the word marked `root`). The opening is the words before that verb, and the close is the verb and the words after it, as the page divides a sentence. A join is left out if the second sentence starts a new paragraph or has no such verb.

Each join falls in one of six kinds, in this order:

1. **Shares a stem.** The opening shares a content-word stem with the sentence before (the first five letters of a noun, proper noun, verb other than be or have, adjective or number of four letters or more). The rules already see these.
2. **No content word.** The opening has none of those words. The page marks it "a pointing word".
3. **Links in other words.** The opening holds a mention, not a pronoun or a bare pointer, of something mentioned in the sentence before.
4. **Links by a pronoun only.** The opening has content words, but its only link is a pronoun.
5. **Late link.** The opening does not link, and the close does.
6. **No link.** Neither part mentions anything from the sentence before. A fresh start.

The counts, by GUM's partition, from `tools/trials/link_pairs.py` (`manifest.json` for the training genres, `tools/trials/link_h1_gum_academic.json` for the academic documents):

| Genres | Partition | 1 shares a stem | 2 no content word | 3 other words | 4 pronoun only | 5 late | 6 no link |
|---|---|---|---|---|---|---|---|
| court, news, interview | train | 248 | 468 | 45 | 132 | 105 | 257 |
| | dev | 21 | 59 | 9 | 13 | 13 | 26 |
| | test | 29 | 38 | 12 | 14 | 18 | 20 |
| bio, voyage | train | 200 | 177 | 91 | 88 | 45 | 133 |
| | dev | 13 | 8 | 16 | 14 | 6 | 18 |
| | test | 20 | 20 | 14 | 22 | 10 | 14 |
| academic | all | 187 | 74 | 27 | 21 | 39 | 85 |

The rule for stems is close to the page's but is not the same code. GUM's XML is tagged with TreeTagger's tags, in which a proper noun is NP and a verb other than be or have is VV; a first pass that missed both counted 35 academic joins of kind 3 and 89 of kind 6, and these counts replace it.

### The training pairs

Two kinds of pair, both labelled 1 (linked) or 0 (not linked).

- **Openings.** For each join of kind 3: the opening and the part of the sentence before that holds the mention, labelled 1. For each join of kind 6: the opening against each part of the sentence before, labelled 0. 42 linked and 446 unlinked pairs in the CC BY training documents.
- **Mentions.** Two mentions of one thing that share no content-word stem, are not pronouns, and are one to three sentences apart, in either part of a sentence. The part holding the later mention and the part holding the earlier one, labelled 1. There are 262 such pairs in the CC BY training documents and 43 in dev. For each, three unlinked pairs: the same part against a part of a sentence 3 to 12 before it in the same document that mentions nothing it mentions. That is where the page draws its line for a fresh start, so these are the pairs the model must learn to keep apart.

A part with no letters in it, such as "?" in a transcript, is not paired, and a pair is written once. Pairs of kinds 1, 2, 4 and 5 are not trained on. Kind 1 the rules already see. Kinds 2 and 4 need the reader to resolve a pronoun, which this model cannot do. Kind 5 is reported, not trained.

In all, 316 linked and 1,286 unlinked training pairs from the CC BY genres, and 55 linked and 208 unlinked for development. The CC BY-SA arm adds 335 linked and 974 unlinked for training. No text is written into the repository: the pair builder writes its files under `model/trial/link-data/`, which git ignores, and the held-out set is kept as document names and word positions, rebuilt from GUM when the trial runs.

### A risk in the data

A model that pulls every mention of a document's main subject together will also raise the draft's own line for a fresh start, since that line is drawn from sentences 3 to 12 back, which often name the same subject. It would gain nothing. The unlinked pairs are drawn from that same distance for this reason, and the test reads the page's own line from the draft, so this effect is counted and not hidden.

## Training

Fixed before any run. These are this page's own working values, not tuned on any test.

| Setting | Value | Why |
|---|---|---|
| Start from | `sentence-transformers/all-MiniLM-L6-v2`, full precision | The source of the shipped files |
| Library | `sentence-transformers` 6.x (6.3.0 was released on 11 November 2026, by the release mirror; confirmed at install) | The model's own library |
| Loss | `CoSENTLoss` on the labelled pairs | It teaches that every linked pair in a batch should be closer than every unlinked one. The page's test is an order within one draft, so batches are drawn within one document. |
| Batches | Up to 32 pairs, all from one document, documents in an order shuffled with seed 20261201 | So that the order learnt is the order within a draft, as the page uses it |
| Learning rate | 2e-5, AdamW, warm-up over the first 10% of updates, then a linear fall to 0 | The library's usual values for a model of this size |
| Passes | Up to 4 over the training pairs, read on dev after each, the best kept | |
| Longest input | 128 tokens | An opening or a close is short |
| The vector | Mean of the token vectors, normalized, as now | Unchanged |

**The arms.** L1: the CC BY genres. L2: L1 and the CC BY-SA genres, which the author allowed on 2 December 2026. Whichever of the two does better on the development documents is the one read on the held-out sets; the other is not read there. If L1 fails the stop rule, one more arm may be tried, with `MultipleNegativesRankingLoss` and one unlinked pair from the same document as its hard negative. The write-up says so if that arm is used.

**Where it runs.** On the trial computer, a Mac with Apple silicon, in a venv of its own (`.venv-st`, Python 3.12, with `sentence-transformers`, `torch`, `onnx`, `onnxruntime` and `optimum`), so as not to disturb `.venv-dm`. On this data one pass should take minutes. It should not run while the 4B decision model is training, since both would use the graphics processor's memory.

## The tests

### The measure

For each join, the trial reads it as the page does: each part's closeness, the line taken from the same document's sentences 3 to 12 back, three quarters of the way up, and the same rule for "reaches further back". Of the joins the page reads, one of kind 3 is right if it is not read as a fresh start, and one of kind 6 is right if it is. The page does not read a join whose sentence, or the sentence before, has no opening or a close of fewer than two words ("na"), and that depends on the parse, not on the model: of H1's joins it reads 24 of the 27 of kind 3, 72 of the 85 of kind 6 and 174 of the 187 of kind 1. The trial (`link_trial.py`) copies the page's rule into Python. **A parity check comes first,** on trial 1's pairs as the page itself divides them (`link_parity_dump.py` writes `link_parity.json`). On the page's own vectors the copy gives the page's kind for all 48 joins and the same line, run on 2 December 2026. On the Mac, with the start model at full precision where the page reads at 8 bits, it must give the page's kind for every join but at most one.

### The gates, in order

0. **Decisions.** Taken by the author on 2 December 2026: a second model; the CC BY-SA arm may be shipped; the marks below.
1. **The same model.** Before training, the start model read by the trial must reproduce the shipped model's closeness on the page's self-check sentences (`MEANREF`) within 0.03, the page's own tolerance for that check.
2. **Development.** GUM's dev partition of all five training genres, the same documents for both arms: 25 openings of kind 3 and 44 of kind 6, of which the page reads 24 and 35. (Before the first run it was the arm's own genres; on 2 December 2026, after a run of two batches to check the setup and before any training run, it was made the same for both, so that the two arms can be compared.) **Stop rule:** if the best pass is not right on at least 3 more of the dev openings than the start model, with no more than 1 fewer fresh starts, the held-out sets are not read. The trial is written up as failed at development.
3. **Held out, read once.**
   - **H1, GUM academic.** All 433 joins. The mark is on kinds 3 and 6.
   - **H2, GUM test partition** of the training genres: 12 openings of kind 3 and 20 of kind 6. Too small for a mark. Reported.
   - **H1 as the Topic grid reads it.** The same joins of kinds 3 and 6, whole sentence against whole sentence, with the grid's own line from the document. The model is trained on parts of sentences, so this is reported, with no mark.
   - **H3, the page's constructed pairs.** Set 3 of trial 8 (fresh starts and front links), read through the page itself with `run_trials.py --embed-model`, as trial 8 read every candidate.
4. **The page's file.** The trained model exported to ONNX at 8 bits, as the shipped file is, and at 16 bits for WebGPU. On 200 dev pairs, the 8-bit closeness is within 0.03 of full precision, and the same is measured for the shipped model for comparison. The 16-bit file passes a self-check of its own within 0.03 on WebGPU, as trial 10 tested bge-small-en-v1.5. Its size is about 23 MB at 8 bits.
5. **Write-up and decision.** A trial of its own in `docs/trials/RESULTS.md`, passed or failed.

### The marks

Set by the author on 2 December 2026, before any run. The start model is not run on H1 first. `link_trial.py --marks` applies them to two readings of H1.

| Set | Measure | Mark |
|---|---|---|
| H1 | Openings of kind 3 not read as a fresh start, of 27 (24 read) | At least 6 more than the start model |
| H1 | Openings of kind 6 read as a fresh start, of 85 (72 read) | No more than 4 fewer than the start model |
| H1 | Openings of kind 1 read as a fresh start, of 187 (174 read) | No more than 5 more than the start model: the rules see these, and the model should not lose them |
| H3 | Fresh starts and front links, of 28 | No more than one below the shipped model's 18 |
| Gate 4 | Drift at 8 bits and on WebGPU | Within 0.03 |

Kinds 4 and 5 are reported, with no mark.

**What these counts can and cannot tell.** They are small. On 24 joins, a difference of 3 or 4 between two models is within chance, which is why the mark asks for 6: if the trained model loses none that the start model had, a gain of 6 would come by chance about 2 times in 100. GUM's academic documents are published research and teaching texts, not student drafts. One seed is run, so the spread between training runs is not known.

### If the author wants it to replace all-MiniLM-L6-v2

Then it must also pass every mark of the [plan for the meaning model](embedding-model-plan.md): "no loss" on its nine sets, and gate 4, setting each fixed line on tuning cases and testing it on held-out ones. The nine sets can be read at no cost and are reported either way. This plan does not propose a replacement.

## How it would enter the page

Only after a pass, and only if the author says so.

- A switch beside the meaning model: "Read links with the link model". Its tooltip says what it is trained on, that it is 23 MB more, and that it changes only the meaning readings of Old → new and the Topic grid.
- It is labelled and opt-in. It gives counts and pictures only. It never creates a note and never changes the revision receipt.
- Its own three small fixed values (the line for a draft with fewer than 8 scores, the line for the close, and the band for "near both") are set on the dev documents before the held-out read, and the page says they are working values.
- The Guide's text on the limit of the fresh-start mark is rewritten from the trial's result.
- The model's card, in its folder, names GUM (Zeldes 2017) and the start model, with their licences.

## What has to be written

| File | Where it runs | What it does |
|---|---|---|
| `tools/trials/link_pairs.py` | Here | Reads GUM; sorts joins into the six kinds; writes the training and dev pairs and a manifest under `model/trial/link-data/`; writes `tools/trials/link_h1_gum_academic.json` with names and positions and no text |
| `tools/trials/link_train.py` | The Mac | Trains one arm; keeps the best pass on dev; writes `docs/trials/train-link-NAME.json` |
| `tools/trials/link_trial.py` | The Mac | The parity check, the self-check, the dev measure, H1 and H2, and the marks; writes `docs/trials/results-link-NAME-SET.json` |
| `tools/trials/link_parity_dump.py` | Here | The page's own division, kinds and vectors for trial 1's pairs, in `link_parity.json` and `link_parity_vectors.json` |
| `tools/trials/link_export.py` | The Mac | ONNX at 8 and 16 bits, and the drift at 8 bits. To be written once a model passes the stop rule |
| `tests/link_model.test.js` | Here and in CI | H1 holds no text; the counts match the manifest; the tables in the write-up match the results files |
| `.gitignore` | | `.venv-st/` |

H3 and the WebGPU check are run here on the exported files, staged from the Mac. No model file is committed unless the author asks.

## What a pass does not show

It does not show that writers revise better with it. It shows that the Old → new and Topic grid readings would agree more often with GUM's annotators about which openings link back. GUM marks coreference, not the given-and-new judgement of Gopen and Swan. The two are close for this job, and not the same.

## Order of work

1. The author sets the decisions and the marks. Done on 2 December 2026.
2. Write `link_pairs.py`, `link_trial.py`, `link_train.py` and their test, here, and check the copy of the page's rule on the page's own vectors. Done on 2 December 2026; the counts above are the builder's.
3. The author builds `.venv-st` on the Mac and runs the parity check and gate 1 (`docs/trials/LOCAL.md`).
4. Train L1 and L2. Read dev. Apply the stop rule to the better arm.
5. If it passes: H1 and H2 once, then export, H3 and gate 4.
6. Write up, passed or failed.

## Decisions

1. **Second model or replacement.** A second model, opt-in, for the link views only (the author, 2 December 2026).
2. **The CC BY-SA genres.** A model trained on bio and voyage may be shipped (the author, 2 December 2026). The model's card then carries their licence.
3. **The marks**, as in the table above (the author, 2 December 2026).
4. **Model files.** Whether a model that passes may be committed (about 23 MB at 8 bits and 45 MB at 16 bits).
5. **More data, later.** LitBank (Bamman, Lewke and Mansoor 2020), 100 works of fiction with coreference, could add pairs. Its licence has not been read, and fiction is far from academic prose. Not proposed for now.

## Sources

Read on 2 December 2026.

- Gopen, G. D., & Swan, J. A. (1990). The science of scientific writing. *American Scientist*, 78(6), 550–558.
- Zeldes, A. (2017). The GUM corpus: Creating multilayer resources in the classroom. *Language Resources and Evaluation*, 51(3), 581–612. https://doi.org/10.1007/s10579-016-9343-x
- Reimers, N., & Gurevych, I. (2019). Sentence-BERT: Sentence embeddings using Siamese BERT-networks. *Proceedings of EMNLP-IJCNLP 2019*, 3982–3992. https://doi.org/10.18653/v1/D19-1410
- Bamman, D., Lewke, O., & Mansoor, A. (2020). An annotated dataset of coreference in English literature. *Proceedings of LREC 2020*. Preprint: arXiv:1912.01140. For its size: 100 works, 210,532 tokens, 29,103 mentions.
- The `sentence-transformers` repository, https://github.com/huggingface/sentence-transformers, for what it needs (Python 3.10 or later, PyTorch 2.2 or later) and its ONNX extra. The release mirror on SourceForge, for version 6.3.0 of 11 November 2026.
- [Trials 1, 5, 8 and 10](trials/RESULTS.md), and the [plan for the meaning model](embedding-model-plan.md).
