# Plan: a decision model for job 9

A plan for route S of job 9 in the [plan for a language model](local-llm-plan.md): who each sentence is about. Written on 1 December 2026, after trial 14.

**Closed on 2 December 2026.** Route S was run through trials 15 to 19. The best result, Qwen3.5-4B trained, met four of six marks and missed two narrowly (trial 18), and it is about 2 GB at 4 bits, far beyond what the page loads. The rule with no model failed at development (trial 19). The trained adapters and the copy of GUM on the trial computer have been deleted. Nothing is to be built. The rest of this plan is kept as the record of what was planned and tried; antecedent switching and KnowRef, the steps left in option 3, were not run.

## What exists

As of 1 December 2026. Nothing has been trained or run on a model.

- **T2** is written and frozen: 24 paragraphs in `tools/trials/coref_cases_t2.json`, 12 each way, each of it, they, he and she planted six times. It is checked by rule, as T1 is (`COREF_CASES=tools/trials/coref_cases_t2.json node tools/trials/coref_check_cases.js`). The checker found eight faults in its first draft: two links mislabelled, and six sentences in which the page found no main verb, all with an irregular past such as "froze", "slept" or "flew". All were mended before any model saw them. They were written by a language model, the same that wrote T1.
- **T3** is built: 301 questions from GUM's 18 academic documents, 177 on pronouns and 124 on pointers, in `tools/trials/coref_t3_gum_academic.json`. 78 answer "none of these". 45 were left out: 35 whose entity was not among the 7 nearest, and 10 whose entity was named before only outside the paragraph or only by a pronoun. The file keeps token and entity numbers, and no words; the runner rebuilds the questions from GUM at the commit the file names. On T3 the rule "the subject of the sentence before" is right on 27% of the pronouns and 32% of the pointers, and the rule "the nearest option that fits" on 41% and 24%.
- **The runner**, `tools/trials/decision_trial.py`, reads the letters' probabilities with Hugging Face `transformers` or MLX, and scores T1, T2 and T3 against the marks below. It has been checked on made-up probabilities only (`tests/decision.test.js`).
- **The training questions**, `tools/trials/decision_items.py train`, are built from GUM's CC BY genres and GAP, with WinoGrande when it is downloaded. Built from GUM and GAP alone they come to 3,214 for training and 661 for checking.
- **Settings fixed before any run:** the prompt shown below; the options shuffled by each item's id, with "none of these" last; the chat template, with thinking off, for the Qwen3.5 instruct models.
- **A setting changed after the first reading (1 December 2026).** In the chat form only 0.5 to 8 in 100 of the next-token probability fell on the option letters, because the models would rather begin a sentence. Three readings were then compared on GAP's validation file, which is development data: plain text, the chat form, and the chat form with the reply begun as "Answer:". Qwen3.5-0.8B was right on 266, 266 and 305 of 454; Qwen3.5-4B on 382, 386 and 373. From here each model is read in the setting that was right most often on GAP's validation file: 0.8B with the reply begun, 4B in the chat form. Qwen3.5-0.8B's held-out sets had already been read once in the chat form, so they are read twice, and the write-up gives both readings.

- **Gate 0 has been run** (trial 15 in the [trial results](trials/RESULTS.md)). No model met a mark. Qwen3.5-9B, the strongest tried, was right on 9 of 12 in T1 and 19 of 24 in T2, with 3 of 6 and 7 of 12 hard cases, and on 69% of T3's pronouns. That is below the ceiling the stop rule asks for, so nothing is trained until the cases have had a second look. One case, t2-22, is at fault.

- **After gate 0 (1 December 2026).** The author asked for the second reading from the cases' writer, kept the ceiling at Qwen3.5-9B, and decided to go on to training although the stop rule was not met. The second reading set aside t2-16 and t2-22, whose meaning does not settle the pronoun. T2 is read on the 22 left, and its marks keep their shares: 17 of 22, and 7 of 10 hard cases.
- **Training, as the author decided it.** The plan said to train 0.8B first and 2B only if 0.8B passed T1 and T2. After gate 0, where 0.8B was the weakest model and 9B the strongest, the point is to see whether training moves a small model toward 9B. So 0.8B and 2B are both trained, and 4B if there is time. The trainer is `tools/trials/decision_train.py`. Its settings are fixed before any run and written in the file. Trained models are read in the plain form they are trained in. A mix is chosen by its result on `dev-common.jsonl`, which is the same development questions for every mix. The held-out sets are read once, with the chosen adapter of each size.

- **Training has been run** (trial 16). Of three mixes tried on 0.8B, GAP with WinoGrande and GUM's CC BY genres did best on the development questions, and 2B was trained on it too. Read once on the held-out sets, trained 2B was right on 70% of T3's pronouns and 76% of its pointers. That meets the pointers' mark and is level with the untrained 9B. But it was right on only 4 of the 16 hard cases of T1 and T2. No trained model meets the marks for T1, T2 or T3's pronouns.
- **The line for silence and 4B have been run** (trials 17 and 18). A line chosen on the development questions was too low for academic writing, for every trained model. Trained 4B, in bfloat16, met four of the six marks: both of T2's (20 of 22, and 9 of 10 hard cases), T1's for all cases, and T3's for pointers. It missed T1's hard cases by one (3 of 6) and T3's pronouns by four questions (125 of 151 linked, against 129). It was right on 12 of the 16 hard cases, against 9 for the untrained 9B. By the plan it is not to be built, and at about 4 billion parameters it is far too large for the page. Next in the order: the rule in point 5.
- **The rule in point 5 has been run** (trial 19). It failed at development: on GUM's 207 development questions it held back 136, removing about 80 in 100 of trained 4B's wrong answers but hiding about 60 in 100 of its right ones, so T3 was not read. Next in the order: antecedent switching.

How to run gate 0 and training is in [LOCAL.md](trials/LOCAL.md).

## Option 3: data for the hard cases (1 December 2026)

Trial 16 found that training on GAP, WinoGrande and GUM raised a small model to the level of the untrained 9B on GUM's academic writing, but not on the hard cases of T1 and T2, where the meaning points away from the subject of the sentence before. This section plans what to try next. Nothing in it has been run.

**What the literature says.** Porada and Cheung (2024) set Winograd-like sets against pronouns from attested text. Winograd-like sets are pairs of constructed sentences in which word cues do not decide the pronoun.

- **A split between the two kinds.** A supervised coreference system (Maverick) did best on attested pronouns: 0.96 on OntoNotes and 0.88 on GAP. A prompted large model (Llama 3.1 70B) did best on the constructed sets: 0.82 on WSC 273 against 0.71, and 0.80 on Pronominal WinoGrande against 0.60.
- **Training on puzzles did not carry over.** A Llama 3.1 8B fine-tuned on WinoGrande and DPR widened the gap on attested data.
- **An ensemble did best on both.** Their best results came from using the supervised system when the pronoun's entity is mentioned more than twice, and the prompted model otherwise.

Trials 14 to 16 show the same split. The hard cases of T1 and T2 are constructed in the Winograd way, and T3 is attested.

**What follows for this plan.**

1. **T3 decides,** as the plan already says. A gain on the hard cases that costs T3 is a loss. Any new data must leave T3 no more than 2 points lower on pronouns or on pointers, while it raises the hard cases.
2. **More Winograd-like data is not the next step.** WinoGrande already made the model worse on GUM's development questions (trial 16), and Porada and Cheung found the same direction on attested data.
3. **The data to try is attested text with the cues taken away:**
   - **KnowRef.** Emami et al. (2019) collected over 8,000 passages of Wikipedia and Reddit text. Each has a pronoun and two candidates that gender and number cannot tell apart. Coreference systems did far worse on it than people. KnowRef is the one Winograd-like set on which the supervised system beat the prompted model, perhaps because it is attested text. A larger version, KnowRef-60K, is mirrored on Hugging Face with the licence given as CC BY 4.0. That licence has to be confirmed at the source before use. Text taken from Reddit may not allow it, so only the Wikipedia passages may be usable.
   - **Antecedent switching.** Emami et al. (2019) also swapped the two candidates' names in a passage, so that a model cannot lean on which name it has seen more often. They report this gave the best result then published on GAP. It can be applied to GAP and GUM questions with no new data.
4. **Not to use:** DPR (Rahman and Ng 2012), whose licence is not stated; and new constructed paragraphs in the style of T1 and T2. A model trained on them would learn the template, and T1 and T2 would no longer test anything.
5. **An ensemble, in the page's own terms.** The page cannot carry a 9B model. But it can stay silent where the trained model is weakest. Trial 16 found trained 2B often wrong and sure of itself on the hard cases. A rule could hold back a mark wherever two entities of the same kind, which fit the same pronoun, are both named in the sentence before. That was thought to be the shape of a hard case, and trial 19 found it is not: in most hard cases of T2 only one of the pair is in the sentence before. It needs no model, and it would be tested on T3 by how many of T3's wrong answers it removes and how many right ones it hides.

**Order.** First the line for silence (option 1). Then 4B (option 2). Then the rule in point 5, on the saved results, with no new reading. Then antecedent switching on the training mix. Then KnowRef, once its licence is confirmed. Each step is read on dev-common.jsonl to choose it, and on the held-out sets once.

## Why this route, and what it has to show

Trial 14 ran two encoders made for coreference on the constructed cases. F-coref linked 4 of 12 planted pronouns to their owner and LingMess 5, against a mark of 9. The rule "the pronoun means the subject of the sentence before" gets 6. Where meaning points away from that subject, neither encoder was right once in six. They follow the subject, or the nearest word that fits, and not the meaning.

A decision model is put a different question. It is not asked to find every mention and group them. It is given the paragraph, one pronoun or pointer marked in it, and a short list of earlier phrases it could refer to, and it answers with a probability for each choice. The pronoun is read in the light of the whole paragraph. Whether a small model, fine-tuned for this, uses that light where the encoders did not is the one thing this route has to show.

It has to show it in this order:

1. **Meaning, not position.** It beats the subject rule where the owner is not the subject of the sentence before. This is where both encoders scored 0 of 6.
2. **Research prose by people.** It meets the plan's marks on academic writing labelled by experts, not only on paragraphs a language model wrote.
3. **A size the page can carry.** It runs in the browser, gives the same answer each time, and the compressed file chooses as the full one does.

If it fails the first, it stops there.

## The question the model is asked

```
Paragraph: … Dr Okafor recruited the patients in Lagos, and Dr Lindqvist, in her lab in Uppsala, analysed their blood.
The Lagos clinician kept a waiting list of three hundred. [She] had expected half that number when she opened the clinic.

Who or what does [She] refer to?
A. Dr Okafor
B. Dr Lindqvist
C. the patients
D. none of these
Answer:
```

- **The answer is read, not written.** The model reads the prompt once. The page takes the probabilities it gives to the letters A, B, C and D at the next position, and nothing is generated. A model trained to answer with one letter is a decision model read this way. A trained head over the same letters is the other way to build one. This plan starts with the letters, because a plain language model can be trained with tools that run on a Mac, and exported the way such models already are.
- **The options are shuffled** in training, so that the model cannot learn that the answer is usually A.
- **"None of these" is always an option.** "It is clear that" refers to nothing, and the plan counts a link made where there is none as a fault.
- **Where the options come from** is the second hard part, after the choice itself. GPT-4 scored 62.9 when it had to find the mentions itself and 88.4 when it was given them (Luo et al. 2025, preprint). So the trial separates the two, in three stages:
  - **Stage A: options from the key.** The candidates are the entities the key names. This tests the choice alone.
  - **Stage B: options from an encoder.** LingMess found mentions well in trial 14: it joined 16 of 16 repeated names. Its mentions become the options, and the decision model makes the choice the encoder got wrong. This is the pattern of the best published English system, in which an encoder finds and a large model checks (Luo et al. 2025).
  - **Stage C: options from the page's rules.** The noun heads the engine already finds, with the words before them, for a route with no second model in the page.

## Gate 0: no training

Before anything is trained, ask models as they come.

| Run | Model | Why |
|---|---|---|
| Ceiling | The strongest model the trial computer can reach, given the same prompt | If a strong model cannot do it with the options given, the cases or the task are at fault, and nothing small will do it. |
| Floor | Qwen3.5-0.8B, 2B and 4B, letters read from one pass | What fine-tuning has to add. |

Run on the 4 tuning paragraphs first, then once on the 12 held-out ones, with stage A options.

- **Stop if** the ceiling run is right on fewer than 10 of 12, or on fewer than 5 of the 6 where the owner is not the subject before. The cases would then need a second look before any model is blamed.
- **Go on** to training whatever the small models score, since they are the floor.

These lines are this plan's own, set before any run.

## Training data

Only data whose licence allows a model trained on it to be shipped with an MIT page.

| Set | What it gives | Size | Licence |
|---|---|---|---|
| GAP (Webster et al. 2018) | A pronoun, two names, and which one it is, or neither. From Wikipedia. | 2,000 train, 454 development, 2,000 test | Apache 2.0 |
| WinoGrande (Sakaguchi et al. 2020) | A sentence with a blank, two options, and the one that meaning picks. Made so that word statistics do not give it away. | up to 40,398 train, 1,267 development | CC BY 4.0 |
| GUM (Zeldes 2017), every genre whose text is CC BY or CC BY-SA, academic writing left out | Coreference over whole documents, with pronouns, phrases like "this approach", and names in other words. Used to make questions as above, from the annotated chains. | to be counted | Annotations CC BY 4.0. Texts by genre: academic, court and Wikinews CC BY; biographies and WikiVoyage CC BY-SA. |

- **Left out:** the genres of GUM whose text is CC BY-NC-SA (essays, fiction, letters, podcasts, wikiHow) and the Reddit texts, which are for non-commercial use only. OntoNotes, which is under the LDC's licence. Maverick's models, which are CC BY-NC-SA.
- **GUM's academic writing is kept out of training,** because it is the natural test set below.
- **No item of a test set is used to train,** and no prompt or setting is chosen on one. Settings are chosen on the development parts of GAP and WinoGrande and on the 4 tuning paragraphs.
- **Mixes to compare:** GAP alone, GAP and WinoGrande, and all three. WinoGrande is the set built so that only meaning gives the answer.

## The tests

Each is read once, after the settings are fixed.

| Test | What | Mark | It must beat |
|---|---|---|---|
| T1 | The 12 held-out constructed paragraphs of trial 14 | At least 9 of 12, and at least 4 of the 6 where the owner is not the subject before | The subject rule (6 of 12, 0 of 6) and LingMess (5 of 12, 0 of 6) |
| T2 | 24 new constructed paragraphs, to the same brief, written and frozen before any training: 12 where the owner is the subject before and 12 where it is not | At least 18 of 24, and at least 8 of the 12 where the owner is not the subject before | The same two |
| T3 | GUM's academic writing: 18 documents, coreference labelled by trained annotators, text and labels CC BY 4.0. Every pronoun and every this, these or those with an earlier mention in the same paragraph. | The plan's marks for job 9: of the pronouns it links, at least 85 in 100 linked as the annotators linked them; pointer phrases linked as they did in at least two in three | By 15 points: the subject rule, and "the nearest earlier phrase that fits". LingMess on the same items is reported beside it. |
| For comparison only | GAP test; WinoGrande development | None | Published results |

- **T1 has been read,** by the two encoders of trial 14, and was written by a language model that knows its answers. That is why T2 exists. T2 should be written by someone who has not seen the training data. If it is written by a language model, the write-up says so.
- **T3 is the test that decides.** It is the only research prose by people with labels made by experts and a licence that allows it. It is labelled to GUM's own scheme, which links more kinds of mention than the plan's sheet does. Only the pronouns and pointer phrases are counted.
- **The SKILL-IR sheet** (`tools/trials/label_sheets_refs.py`) stays as a second natural test, if it is labelled. T3 does not need two new labellers, because its labels already exist.
- **These counts are small.** On 12 items, 9 is consistent with a true rate from about one half to nine in ten. A pass on T1 or T2 alone is not a pass.

## What else is measured

- **Each part on its own.** Stage A against stage B options. With and without the paragraph before the sentence. Trained against untrained. Each data mix. A part that does not help on the development data is dropped, and the write-up says so.
- **A probability for silence.** On the development data, choose the lowest probability for the top choice at which at least 9 in 10 of the choices shown are right. On T3, report how many items that leaves shown and how many of those are right. The line is this page's own working value.
- **Sameness.** Two passes over the same text give the same probabilities. The file compressed for the browser (4 bits) picks the same option as the full one on at least 98 in 100 of T3's items, and moves no more than 2 in 100 across the line for silence. Trial 10 found a compressed file drifting enough to move a fixed line, so this is checked and not assumed.

## Tools and computers

| Step | Where | With | To check first |
|---|---|---|---|
| Gate 0 | The trial computer | Hugging Face `transformers` on Apple's graphics processor (MPS), reading the letters' probabilities from one forward pass | Qwen3.5 needs a `transformers` newer than most releases; its model card asks for the main branch. |
| Training, first choice | The trial computer | LoRA with `mlx-lm` (Apple's MLX), training the model to answer with one letter | That the installed `mlx-lm` loads Qwen3.5. The mlx-community account publishes Qwen3.5 models, and LoRA adapters for Qwen3.5-0.8B trained with MLX have been published. |
| Training, second choice | The trial computer, or a rented NVIDIA GPU | `transformers` and `peft` with a classification head; or Unsloth's decision models | Unsloth needs an NVIDIA GPU. The MLX port called mlx-tune is a community project, not Unsloth's, and lists no classification trainer. |
| Size | Start with 0.8B. Try 2B only if 0.8B passes T1 and T2. 4B is for gate 0 only. | | How much memory the trial computer has. |
| Browser | The page | An ONNX export of the merged model, run by Transformers.js on WebGPU, reading the letters from one pass | `onnx-community/Qwen3.5-0.8B-Text-ONNX` exists, and a webml-community demo runs Qwen3.5 0.8B, 2B and 4B on WebGPU. Which Transformers.js version it needs, and whether a fine-tuned model exports the same way, are not yet known. The page ships Transformers.js 3.8.1. |

Before a long run, time 500 training items, and write down how long the whole run would take.

Qwen3.5 has a new kind of layer (Gated DeltaNet, three of every four layers) and a vision encoder. The text-only export is the one to try. Its size at 4 bits is to be measured, and it would be far larger than the two models the page ships.

## What can be done where

- **Here, in the cloud:**
  - the converters from GAP, WinoGrande and GUM to questions in the shape above;
  - T3's items from GUM, whose files are on GitHub, which this workspace can reach;
  - the runner, which reads probabilities from any model and scores them, tested on made-up probabilities;
  - T2, if a language model is to write it.
- **On the trial computer:** downloading the models and the two Hugging Face sets, gate 0, training, export, and the browser test.
- **Only the author:** who writes T2, whether to go on after gate 0, and whether the route may ever reach the page.

## Order of work

1. Write T2 and freeze it. Build T3 from GUM. Write the converters and the runner. Check every case by rule, as `coref_check_cases.js` does.
2. Gate 0 on the tuning paragraphs, then T1, with stage A options.
3. Build the training questions. Time 500 items, then train 0.8B on GAP alone and on GAP with WinoGrande.
4. Read T1, T2 and T3 once, with stage A and then stage B options. Stop if the first thing to show fails.
5. If it passes: GUM's other genres in the mix, then 2B, then stage C.
6. Export, then the gates for sameness and the browser.
7. Write up every step in `docs/trials/RESULTS.md`, passed or failed.

## Decisions needed

1. Whether to start at all, given that two encoders failed and this route needs training.
2. Who writes T2: you, a second person, or a language model, said plainly in the write-up.
3. Whether GUM's academic writing may serve as the natural test for job 9, in place of labelling the SKILL-IR sheet first. It is labelled already, by experts, and its licence allows it.
4. How much memory the trial computer has. That decides whether 2B can be trained there.

## Sources

- Emami, A., Trichelair, P., Trischler, A., Suleman, K., Schulz, H., & Cheung, J. C. K. (2019). The KnowRef coreference corpus: Removing gender and number cues for difficult pronominal anaphora resolution. *Proceedings of the 57th Annual Meeting of the Association for Computational Linguistics*, 3952–3961. https://doi.org/10.18653/v1/P19-1386 (abstract only)
- Porada, I., & Cheung, J. C. K. (2024). Solving the challenge set without solving the task: On Winograd schemas as a test of pronominal coreference resolution. *Proceedings of the 28th Conference on Computational Natural Language Learning*, 489–506. https://doi.org/10.18653/v1/2024.conll-1.38
- Rahman, A., & Ng, V. (2012). Resolving complex cases of definite pronouns: The Winograd schema challenge. *Proceedings of the 2012 Joint Conference on Empirical Methods in Natural Language Processing and Computational Natural Language Learning*, 777–789. (Not used; its licence is not stated.)
- Luo, K., Bai, Y., Si, S., et al. (2025). ImCoref-CeS: An improved lightweight pipeline for coreference resolution with LLM-based checker-splitter refinement. arXiv:2510.10241. Preprint. (For GPT-4 with and without the mentions given, and for the pattern of an encoder that finds and a large model that checks.)
- Sakaguchi, K., Le Bras, R., Bhagavatula, C., & Choi, Y. (2020). WinoGrande: An adversarial Winograd Schema Challenge at scale. *Proceedings of the AAAI Conference on Artificial Intelligence, 34*(05), 8732–8740. https://doi.org/10.1609/aaai.v34i05.6399. Data: CC BY 4.0, as its dataset card states.
- Webster, K., Recasens, M., Axelrod, V., & Baldridge, J. (2018). Mind the GAP: A balanced corpus of gendered ambiguous pronouns. *Transactions of the Association for Computational Linguistics, 6*, 605–617. https://doi.org/10.1162/tacl_a_00240. Data: Apache 2.0, as its dataset card states.
- Zeldes, A. (2017). The GUM corpus: Creating multilayer resources in the classroom. *Language Resources and Evaluation, 51*(3), 581–612. https://doi.org/10.1007/s10579-016-9343-x. Licences by genre are in the corpus's `LICENSE.md`, read on 1 December 2026. It has 18 documents of academic writing with coreference.
- Qwen3.5-0.8B model card (Qwen, 2026): Apache 2.0, hybrid Gated DeltaNet and attention layers. https://huggingface.co/Qwen/Qwen3.5-0.8B
- mlx-tune on PyPI (community project, Apache 2.0): https://pypi.org/project/mlx-tune/
- Trial 14 in [the trial results](trials/RESULTS.md), and routes and marks for job 9 in [the plan for a language model](local-llm-plan.md).
