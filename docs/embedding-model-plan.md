# Plan: should the page change its meaning model?

A proposal, with the experiment that would decide it. Written on 29 November 2026, against version 0.50.0. The author answered its four questions the same day, and they are recorded under "Decisions made". What was then fixed before any model was run is under "Fixed before the run".

The question was whether to replace all-MiniLM-L6-v2, the meaning model the page ships, with Qwen3-Embedding-0.6B.

## The short answer

1. **Nobody has compared them on the page's own jobs.** Trial 5 put one larger model, EmbeddingGemma, to one job. No model has been set beside all-MiniLM-L6-v2 on the rest.
2. **Hosting comes before quality.** The smallest file of Qwen3-Embedding-0.6B that the page could load is 568 MB. GitHub blocks any file over 100 MiB, so the page could not serve it as it serves its two models now. The model would have to be fetched from its publisher, which would be the first request the page makes to another site. That is a decision, and it may settle the question before any run.
3. **"Replace" needs two things.** A gain on the jobs the page uses the model for, large enough to pay for 27 times the download. And no loss on any of them.
4. **The experiment below measures both**, on nine sets of cases, with all-MiniLM-L6-v2 as the baseline and every measure free of scale. Most of the cases already exist.
5. **Smaller candidates are worth an arm.** Several embedding models have an 8-bit file of 34 MB, which the page could serve as it serves its own. If a gain is there to be had, it may be had at that size.

## Where the page is now

The meaning model turns a sentence into a vector, and the page compares vectors. This is what it does with them, from the page's own descriptions.

| Lens | What the model gives | A fixed line on the model's scale |
|---|---|---|
| Clutter | Pairs of sentences that are not neighbours and are close in meaning, as candidates for a point made twice | 0.72 |
| Old → new | Whether an opening picks up the close or the opening of the sentence before, or starts fresh | None: the line is taken from the draft's own sentences |
| Topic grid | Sentences with no repeated word that are close to the sentence before; how close each paragraph is to the one before | None: the line is taken from the draft's own sentences |
| Reverse outline | The sentence of each paragraph closest to the rest, and the one furthest | None: a ranking |
| Claim tracer | The sentence that states the claim most directly; how close each paragraph is to the claim; the sentence nearest a warrant, backing or rebuttal the writer typed | None: a ranking |
| Source overlap | The writer's sentences closest to a sentence of a pasted source | 0.70 |
| Rewrites | How close each rewritten sentence is to the one it replaced | None: a ranking |
| Term tracker | Pairs of terms that may be two names for one thing | 0.45 |
| Meaning views, and the picture of the opening against the ending | Pictures of closeness across the draft | Two more working values, 0.5 and 0.15 |

The fixed lines belong to all-MiniLM-L6-v2. Another model puts its closeness on another scale: in trial 5 the draft's own line for a fresh start was 0.16 with all-MiniLM-L6-v2 and 0.46 with EmbeddingGemma on the same sentences. So a new model cannot be dropped in. Each fixed line would have to be set again.

## What a change would cost

| Model | 8-bit file | Served with the page? | Licence | How the embedding is taken |
|---|---|---|---|---|
| all-MiniLM-L6-v2 | 23 MB | Yes, as now | Apache-2.0 | The mean of the token vectors |
| Qwen3-Embedding-0.6B | 614 MB, or 568 MB for WebGPU | No | Apache-2.0 | The vector of the last token, with an instruction in front of the text |
| EmbeddingGemma | 309 MB | No | Gemma terms | An output of its own, with a task prefix |
| bge-small-en-v1.5, gte-small, e5-small-v2, snowflake-arctic-embed-s, all-MiniLM-L12-v2 | 34 MB each | Yes | To be read for each | Varies; to be read from each card |

- **File size.** GitHub's documentation says: "GitHub blocks files larger than 100 MiB." No file of Qwen3-Embedding-0.6B is under that.
- **Site size.** It also says that a published GitHub Pages site may be no larger than 1 GB and has a soft bandwidth limit of 100 GB a month. The repository's model files come to 217 MB today. At 614 MB a download, 100 GB is about 160 downloads a month. At 23 MB it is about 4,300.
- **Time and memory in the page** are not known for any of the candidates. Gate 2 measures them.
- **The fixed lines.** Five working values would have to be set again and tested.

## The experiment

### Rules

1. The marks are set before any run and do not move afterwards. They are this page's own working values, not published norms. The ones below are proposals, for the author to set.
2. Like for like. Each model is read at the precision the page would ship, by the page's own library, on WebAssembly with one thread. A second reading on WebGPU is reported apart.
3. Every measure is free of scale: a count of planted items among the closest, an order, or a rank correlation. No fixed line is used to compare models.
4. Each job has cases for choosing settings (the instruction or prefix, the pooling) and held-out cases that are read once.
5. A constructed set can fail a model and cannot pass one. The sets labelled by people decide.
6. The embedding model is a setting of the runner, so that the same cases serve as the baselines of jobs 2, 3 and 5 in the [plan for a language model](local-llm-plan.md), which are "the meaning model's closeness alone".
7. A failed trial is written up in `docs/trials/RESULTS.md` in the same way as a passed one.

### The gates, in order

0. **Hosting.** A decision and not a measurement. If the page may not fetch a model from another site, Qwen3-Embedding-0.6B and EmbeddingGemma stop here, and the experiment is run for the 34 MB candidates alone.
1. **The same model.** The card of the ONNX build prints four similarities for two questions and two passages (0.7646, 0.1414, 0.1355, 0.6000). The page has to reproduce them at full precision before any other figure is trusted. The 8-bit figures are then recorded beside them. Trial 5 did the same for EmbeddingGemma.
2. **Cost on a device.** Time and peak memory to embed the Guide's example of 24 sentences and a draft of 200, on the trial computer and on a laptop with 8 GB of memory and no separate graphics card. Proposed marks: 200 sentences in under 60 seconds on the second machine, and the page answers the writer throughout. all-MiniLM-L6-v2 is timed the same way, for comparison.
3. **Quality.** The nine sets below, against all-MiniLM-L6-v2.
4. **The fixed lines.** For a model that passes gate 3, each line is set on tuning cases and tested on held-out ones: the pairs it lets through and the pairs it stops, counted against what all-MiniLM-L6-v2 does at its own line.
5. **Write-up and decision.**

### The jobs, the cases and the measures

| # | Job in the page | Cases | Measure | Written? |
|---|---|---|---|---|
| 1 | A point made twice (Clutter) | Three drafts of about 40 sentences, one for tuning and two held out. Each has 8 planted pairs that restate one another and are not neighbours, and 8 near pairs on the same subject that make different points. | Of the 8 closest pairs that are not neighbours, how many are planted | No |
| 2 | The same, and its known fault | In each of those drafts, 4 pairs of a statement and its denial | How many of the 4 are among the 8 closest. Fewer is better. | No |
| 3 | A fresh start, and an opening that links (Old → new) | The second and third sets of link pairs (`link_heldout` in `cases.json`, `link_third` in `llm_cases.json`) | Unrelated openings seen as a fresh start, and front links seen as linked, by the page's own test | Yes |
| 4 | The sentence closest to the rest (Reverse outline) | The 12 paragraphs with a planted point (`point` in `llm_cases.json`) | How often the sentence nearest the average of the other sentences is the planted one. That is the page's own test. | Yes |
| 5 | The paragraph nearest a claim (Claim tracer) | The 8 claims and 24 paragraphs of trial 2 | For how many claims its two paragraphs are the two nearest of the 24 | Yes |
| 6 | The source sentence a restatement comes from (Source overlap) | The 16 rewordings of trial 6 (`restate`), each sentence set against the 40 sentences of the 8 sources | How often the nearest source sentence is the one it rewords | Yes |
| 7 | How far a rewrite has moved (Rewrites) | The same rewordings | In how many of the 8 pairs the faithful rewording is closer to the source than the changed one | Yes |
| 8 | Two names for one thing (Term tracker) | 10 pairs of terms that name one thing and 10 near pairs that do not: job 5 of the language-model plan | How many of the 10 closest pairs are planted | No |
| 9 | Closeness as people judge it | A published set of sentence pairs with similarity marked by people, such as the test part of the STS benchmark. Its licence is to be read before it is fetched. A set in an academic register is wanted as well and has not been found. | Rank correlation with the people's marks | No |

Sets 3 to 7 can be run as soon as a runner is written. Sets 1, 2 and 8 have to be written first, and before any candidate is run on them.

### Proposed marks

For the author to set. Two questions are kept apart.

- **No loss.** On each of sets 1 to 8 the candidate's count is no more than one item below all-MiniLM-L6-v2's, and on set 9 its correlation is no lower.
- **A gain.** On set 9 the correlation is higher by at least .03. On sets 1 to 8 it is better by two items or more on at least three sets.
- **To replace.** Both of the above, the cost marks of gate 2, and the hosting decision. For a model that cannot be served with the page, a larger gain should be asked: better on at least five of sets 1 to 8.
- **To offer as a second choice.** A gain with a loss on one job, or a pass at a cost the second machine cannot meet. The page would keep all-MiniLM-L6-v2 and let the writer ask for the other.

**What these counts can and cannot tell.** They are small. Six of eight is consistent with a true rate anywhere from about a third to nearly all. A difference of one item between two models is noise. That is why the marks ask for two items on several sets, and why the gain is asked of set 9, which has more than a thousand pairs. Set 9 is general prose and not academic writing, so it cannot decide alone either.

### What has to be written

- `tools/trials/embed_cases.json`: the three drafts for sets 1 and 2, and the term pairs for set 8. Written.
- `tools/trials/embed_trial.py`: reads a model by name, pooling, prefix and precision, as `run_trials.py` already can; scores the nine sets; writes `docs/trials/results-embed-NAME.json`. Written. `run_trials.py` has the loader for the mean, for the first token and for a model's own embedding output. Taking the vector of the last token is a setting of the page's library and has not been tried here.
- The instruction for Qwen3-Embedding-0.6B. Its card asks for one in front of a question and none in front of a passage. The page compares a sentence with a sentence, so the instruction, and whether both sides are given it, has to be chosen on the tuning cases.
- A fetch of set 9, after its licence is read.

### What a pass does not show

It does not show that a writer revises better with the new model. It shows that the pictures the page already draws would rest on closeness that agrees more often with planted answers and with people's marks. A leaderboard rank does not show that either: the public rankings are mostly about search, and trial 5 found that a model ranked far above all-MiniLM-L6-v2 was no better at the late link and worse at the fresh start.

## Decisions made

By the author, on 29 November 2026, before any candidate was run.

1. **Hosting.** The page may fetch a model from its publisher when the writer asks for it. So the large models stay in as candidates.
2. **The marks.** As proposed above. They are now set and do not move.
3. **The candidates.** Qwen3-Embedding-0.6B, EmbeddingGemma, and the five models of 34 MB.
4. **Set 9.** A set in an academic register was to be looked for first. One was found: BIOSSES (Soğancıoğlu, Öztürk and Özgür 2017), 100 pairs of sentences from biomedical research articles, each marked from 0 to 4 by five experts, under GPL-3.0. It is small, so a difference of .03 in correlation on it is within what chance gives. Two others were found and are not used: CORD19STS (Guo et al. 2020), 13,710 pairs from the COVID-19 research literature marked by crowd workers, whose repository states no licence; and a set of 50 pairs from computer science (Chandrasekaran and Mago 2020), for which no download was found. The STS benchmark was not fetched.

Whether a pass means replacing all-MiniLM-L6-v2 or offering a second choice was left until the results are in.

## Fixed before the run

- **How each model is read.** At 8 bits, by the page's library on WebAssembly with one thread, one text at a time. The pooling and the prefix are the model's own, from its files and its card.

| Model | Pooling | In front of every text |
|---|---|---|
| all-MiniLM-L6-v2, as shipped | mean | nothing |
| all-MiniLM-L12-v2 | mean | nothing |
| gte-small | mean | nothing |
| e5-small-v2 | mean | `query: `, which its card gives for similarity |
| bge-small-en-v1.5 | first token | nothing |
| snowflake-arctic-embed-s | first token | nothing |
| EmbeddingGemma | its own embedding output | `task: sentence similarity \| query: `, as in trial 5 |
| Qwen3-Embedding-0.6B | last token | chosen on the tuning cases, between nothing and `Instruct: Retrieve semantically similar text.\nQuery:` on every text. The one that finds more planted pairs in the tuning draft of set 1 is used, and nothing if they tie. |

- **One count for each set.** Sets 1 and 2 are summed over the two held-out drafts, so they are of 16 and of 8. Set 3 is the unrelated openings seen as a fresh start added to the front links seen as linked, over both sets of pairs. Set 6 is of the 80 sentences of the 16 rewordings. Set 8 ranks every pair of the 40 terms, leaving out pairs that share their first four letters, as the page does.
- **Better and worse.** A higher count is better on every set but set 2, where a lower one is.
- **Which models the page could serve.** The five of 34 MB. For them a gain needs three sets. Qwen3-Embedding-0.6B and EmbeddingGemma need five.
- **Set 9.** BIOSSES, by rank correlation (Spearman) between the closeness and the mean of the experts' marks.
- **The cases for sets 1, 2 and 8** were written before any candidate was run, and all-MiniLM-L6-v2 was not run on them first either.

## What the run found

The held-out sets were read once on 29 November 2026, and the result is trial 8 in [RESULTS.md](trials/RESULTS.md). Two candidates met both rank-only marks against the shipped model read the same way: Qwen3-Embedding-0.6B, at 614 MB and 66 seconds for 200 sentences (already over the 60-second limit on the trial computer), and bge-small-en-v1.5, at 34 MB and 2.5 seconds. Gate 4 and the half-precision WebGPU check were then run for `bge-small-en-v1.5` (`tools/trials/scale_trial.py`, trial 10 in [RESULTS.md](trials/RESULTS.md)): at lines chosen on tuning cases, `bge-small-en-v1.5` missed on `MPARA` (5 false alarms in 20 against 0) and `MPAIR` (11 of 20 true pairs against 16), and its 16-bit file failed the WebGPU self-check by 0.1312 against the 0.03 limit. `all-MiniLM-L6-v2` stays in place.

## Paused

The author paused the decision on 29 November 2026. No choice has been made on Qwen3-Embedding-0.6B: it is neither to replace all-MiniLM-L6-v2 nor to be offered beside it for now. Work on offering it in the page had gone as far as a set of questions to the author. Nothing in the page was changed for it, and that work is not to be taken up again until the author says so. Trial 10's finding on bge-small-en-v1.5 stands as written: not shipped.

## A trained copy, for the link views

On 2 December 2026 a different route was planned: keep all-MiniLM-L6-v2 for every lens, and train a copy of it, offered as a second model, for the Old → new lens and the Topic grid only. Its training pairs come from GUM's coreference chains. The plan, its data and its tests are in [link-model-plan.md](link-model-plan.md). It was trained and failed ([trial 20](trials/RESULTS.md)): it changed almost nothing on GUM's academic writing.

## Order of work

1. Decide gate 0.
2. Set the marks.
3. Write the drafts and the term pairs, and the runner.
4. Run gate 1 and gate 2 for each candidate that gate 0 leaves in.
5. Run sets 3 to 7, which exist, then sets 1, 2, 8 and 9.
6. Write up every candidate, passed or failed.

## Decisions needed

1. Whether the page may fetch a model from another site when the writer asks for it. This is decision 4 of the language-model plan. Without it, only the 34 MB candidates can be tried.
2. The marks.
3. Whether a pass means replacing all-MiniLM-L6-v2 or offering a second choice.
4. Whether the 34 MB candidates are run.

## Sources

Read on 29 November 2026.

- GitHub Docs. About large files on GitHub. https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github
- GitHub Docs. GitHub Pages limits. https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- Model card of `Qwen/Qwen3-Embedding-0.6B` on Hugging Face, for its licence, its size and how its embedding is taken.
- Model card and file list of `onnx-community/Qwen3-Embedding-0.6B-ONNX`, for the file sizes and the four similarities.
- File lists of `Xenova/bge-small-en-v1.5`, `Xenova/gte-small`, `Xenova/e5-small-v2`, `Xenova/all-MiniLM-L12-v2` and `Snowflake/snowflake-arctic-embed-s`, for the size of each 8-bit file. Their cards have not been read.
- [Trial 5](trials/RESULTS.md), for EmbeddingGemma.
