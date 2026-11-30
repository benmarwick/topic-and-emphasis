# Plan: a language model that runs in the page

A proposal for discussion, with the trial it would have to pass. Nothing in it has been built into the page. Written on 29 November 2026, against version 0.50.0.

**Paused by the author on 29 November 2026,** after the first gate. Nothing more is to be run until it is taken up again. Three things are waiting: the six answers in [trials/LABELLING.md](trials/LABELLING.md), a second labeller, and then the labelling itself. The sheets for the labellers are kept as they were drawn.

**Since it was written.** The constructed cases for jobs 1 to 3, their prompts and the runner exist, and the first gate has been run on them with a strong model served on the trial computer. Jobs 2 and 3 met their marks on constructed cases. Job 1 missed one of its two on a first set whose cases were at fault, and met both on a second set that mends them, so it stays open. That is trial 9 in the [trial results](trials/RESULTS.md). Trial 7 had already run a model of the size this plan calls the floor, Qwen3-1.7B, with no training and with nothing from the rules or the entailment models in its prompt. On the paragraphs of trial 2 it found 5, 4 and 8 of 8, which is below the marks of job 6. Its file for WebGPU would not load in the page's library until it was repacked. The natural sets have not been labelled. Their sheets are drawn from the gold standard of SKILL-IR-Discourse, and [trials/LABELLING.md](trials/LABELLING.md) lists what this plan leaves open about them: what counts as agreement for each job, how a mark counts once items are left out, and how far back "not used before" looks.

It takes as given what the question assumed: the writer's device has the bandwidth and the power to run a generative language model in the browser, so that no text leaves the device.

## The short answer

1. **The highest-value jobs are the ones the lenses already say they cannot do.** Which words carry the news of a sentence. Whether an opening links back by a synonym or a pronoun. Which sentence carries the point of a paragraph. Each is a limit printed in the Guide today.
2. **In each of those jobs the model's whole answer is a pick or a label**: a sentence number, words copied from the draft, or one word from a short list. It writes no prose, so on this plan's reading the page keeps its rule that it writes nothing for the writer.
3. **The model earns its place only as the middle of three parts.** The rules and the two small models say where to look and what they found. The model answers. Rules then check the answer and decide whether it is shown. Prior work finds the gain in that pairing, and finds small models weak when they write feedback alone.
4. **Nothing ships until it passes the trial below** on cases it was not tuned on. None of the studies read for this plan tested the three jobs ranked first. The ranking is a judgement from fit and from neighbouring tasks, and the trial is the evidence.

## What stays as it is

- The notes come from the rules. The same text gives the same notes. A language model makes no note, removes none, and never changes the revision receipt.
- What the model gives is optional, labelled as AI, and shown as a mark, a count or a picture, with a question for the writer. The writer can answer "I meant this", as everywhere else in the page.
- The page works without it. Nothing is downloaded and nothing runs until the writer asks.
- No draft text leaves the device.
- Every control has a tooltip, every lens keeps its question header, and nothing is called a score.

## How this sits with the earlier plans

The [trial results](trials/RESULTS.md) show what the page's two small models cannot do: place a link that arrives late, weigh support that has to be worked out from figures, or label what a sentence is doing. Trial 4 has since shown that a larger encoder trades one fault for another: ModernBERT-base-nli found the support and lost the contradictions. The same write-up set Qwen3-1.7B aside because it writes text and many classroom devices cannot run it. The [Toulmin plan](toulmin-feedback-plan.md) listed a small generative model, held to choosing a label, as option E, and did not recommend it: heavy, and at odds with the rule that the page does not generate text. This plan removes the weight by assumption. On the rule, it takes a pick or a label to be within it, because nothing the model wrote is shown as prose. That reading is the first decision listed at the end. One job below (job 7) would have the model write a question. It is ranked low and needs a decision of its own.

## What prior work measured

| Pattern | Study | What was measured | What it cannot tell us |
|---|---|---|---|
| Small models pick well and write feedback poorly | Buddarapu, Babalola & Lynch (2026) | On 1,000 school essays, models of about 4 and 8 billion parameters found a named part of an essay as well as GPT-4o did (0.85 and 0.87 against 0.82, by closeness to the labelled part). The best of them was rated 3.37 of 5 for feedback a pupil could act on, against 4.97 for a large model. A model of 2 billion parameters failed at the picking (0.22). | The feedback was judged by GPT-4o, not by teachers. School essays. |
| What rules found, put in the prompt | Phung et al. (2024); Song et al. (2024); Hou, Ciuba & Li (2025) | Hints on programs were correct in 66 to 85 of 100 with the model alone, and in 82 to 93 when the prompt also held the failing test and a fix. GPT-4 alone explained 41% of grammar errors; with the edits extracted first, 92 to 96% were found and explained. Ten counted features in the prompt lifted a 7-billion-parameter model's agreement with essay markers from .454 to .492. | The first two used GPT-4. The third still fell short of a small trained classifier (.545). |
| A small model's verdict, put in the prompt | Xu et al. (2024); Ji et al. (2026) | A large model given a small trained model's label and confidence improved on the small model and was steadier than the large model prompted alone. A 7-billion-parameter checker given an entailment model's output reached F1 .626; without it, .582. | Neither is about feedback on writing. |
| A check after the model, and silence when it fails | Phung et al. (2024) | A second, weaker model had to solve the task from the hint. The hints then shown were correct in 95 to 98 of 100, against 92 for human tutors. Hints were shown for 73 to 88 of 100 cases. | Programming, where a hint can be tested by running it. |
| A small model as the checker | Tang, Laban & Durrett (2024); Jia et al. (2024) | A 770-million-parameter model matched GPT-4 at checking a statement against a document, at one four-hundredth of the cost. In feedback written for students, about a quarter of the sentences were not true to the student's work, and an entailment model off the shelf was poor at finding them (macro-F1 58; 70 to 72 after training). | The authors of the second say no checker was reliable enough to use. |
| A hybrid that can be taken apart | Ji et al. (2026) | An entailment model and a large model in a fixed decision tree. Removing any part made it worse. With the large model alone, three of four parts made it better when removed: they had been hiding one another's errors. Balanced accuracy was 60.6 for the hybrid and 44.4 for the large model alone. | Steps in question answering, not prose. The two did not differ reliably on the headline F1 (72.0 and 70.1), and the hybrid's agreement with people was low (kappa .28). |
| The small model first, the large one when needed | Aggarwal et al. (2024) | Cost fell by more than half at similar quality. | General question answering. |
| Rules flag, a model filters | Du et al. (2026, preprint) | A model removed 94 to 98% of a code checker's false alarms. It dropped real faults too (recall .75 to .88). | Code, in one company. |

What is known about students:

- Unguarded help can harm learning. School pupils with plain GPT-4 did 48% better in practice and 17% worse on a later test without it; a tutor version with safeguards largely avoided the loss (Bastani et al. 2025).
- Wording a comment with a model made it clearer and no more correct. Across 144,790 comments on 20,255 drafts, model-written comments said what was wrong and why far more often than templates did (0.98 to 0.99 against 0.28), and were right about as often (0.92 to 0.96), because the errors came from the detection step that fed all of them. Half of the students never opened the comments (Coyne et al. 2026, preprint).
- Limited help may keep the work the writer's own. Of students held to three prompts and short answers, 62.5% said they would hand the essay in as their own work, against 25% of those with unlimited use (Christenson et al. 2026; 24 students in three groups, and no reliable difference in marks).
- Questions that wait for the writer's answer have been built and not yet tested (Bi, Wei & Zhou 2026, preprint).

**What this adds up to.** Give a small model picking and labelling, not commenting. Give it what the rules found. Check what comes back, by rule where that is possible. Build it so that each part can be removed and measured. Expect it to stay silent often, which costs nothing here because the rule's note stands.

## The applications, ranked

Each was weighed on five questions. Does it answer something the rules cannot? Is it near the centre of what the page is for? Is the answer a pick or a label that a rule can check? Is there evidence that a model of browser size can do that kind of job? Does the writer still do the revising?

| # | Job | The lens, and the limit it states today | The model's whole answer |
|---|---|---|---|
| 1 | The news of a sentence | Stress position: "It cannot tell whether what you ended on is the point you meant to stress." | Words copied from the sentence |
| 2 | Links the rules cannot see | Old → new: "A synonym or a pronoun counts as new." Topic grid: "Two sentences can be tightly connected and share no word." | An earlier sentence's number and words copied from the opening, or "none" |
| 3 | The point of a paragraph | Reverse outline: "It does not judge whether the point is a good one." | A sentence number, or "none" |
| 4 | A teacher for a small classifier | Signal phrases: "a move made in other words is not seen." Also the roles in the Claim tracer's Toulmin layout. | Labels, made once and offline. No language model runs in the page. |
| 5 | Two words for one thing | Term tracker: "The lens cannot know that two different words name one thing until you tell it." | Pairs from the draft's own list of terms |
| 6 | A claim against a paragraph | Claim strength: "The lens cannot read your evidence." | supports, contradicts or neither |
| 7 | A question in the writer's own terms | Any note | One question. The only job in which the model writes. |
| 8 | A second reader of subject and verb | Subject → verb: "A long or unusual sentence can be misread, so check which words are marked before acting on a note." | One word copied from the sentence |

Jobs 1 to 4 are the highest value. Jobs 5 to 8 are worth a trial after them.

### 1. The news of a sentence

- **What the writer would see.** In Stress position, a fine violet line under the words a second reader took as the news of each sentence, and a count such as "In 9 of 24 sentences those words are in the last third." The question: "Is this what you meant to stress? If it is, could it close the sentence?"
- **The pairing.** The rules give the main verb, the last third of the sentence, and which content words are new by stem. The model picks. A rule checks that the pick is copied exactly from this sentence, is no more than half of it, and comes back the same when asked again.
- **Why it ranks first.** It is the question the page is named for. The rules cannot answer it. The writer is the only judge of the answer, so the mark can only ever be a question.
- **The risk.** In good prose the news is already last, so "the last third" is a strong guess with no model at all. The model has to beat that guess where the news comes early, and not raise doubts where it comes last.

### 2. Links the rules cannot see

- **What the writer would see.** In the Link ladder and the Topic grid, a dashed violet join where the opening of a sentence refers back with no shared word, and a count such as "4 of the 9 openings the rules call new link back by meaning." The question: "Would a reader see this link as fast as you do? Would the earlier word serve?"
- **The pairing.** The rules give the openings with no repeated stem, and the main verb, so that a link can be placed before or after it. The meaning model gives the three nearest earlier sentences. The model picks one of them and the linking words, or "none". A rule checks the copy and the number.
- **Why it ranks second.** Old before new is the page's other centre. Trial 1 showed that the meaning model alone cannot do this: it caught one late link in seven.
- **The risk.** The meaning model often took unrelated short openings as linked (4 of 5 and 3 of 6). A language model may do the same.

### 3. The point of a paragraph

- **What the writer would see.** In Reverse outline, where the writer has typed the point of a paragraph, a violet dot at the sentence a second reader took as the point: "You wrote the point as … A second reader found it in sentence 4 of 6. Is that where you want it?" The writer predicts and then compares, as in stage 1 of the Toulmin plan.
- **The pairing.** Three unlike readers. The rules match the words of the typed point by stem. The meaning model finds the sentence nearest the typed point. The model picks. Where all three agree the page says so. Where they differ, the difference is the question.
- **Why it ranks third.** The standard is the writer's own statement. Picking a part of a text is the kind of job that small models did as well as large ones in Buddarapu et al.
- **The risk.** Some good paragraphs have no single sentence that states the point, so "none" must be an allowed answer and must not read as a fault.

### 4. A teacher for a small classifier

A large model labels sentences once, offline. A small classifier learns from those labels and ships like the two models the page has now: fixed, tens of megabytes, the same on every device, with no generative model in the browser. Two jobs fit: what a sentence is doing (the rules label 73 of 300 sentences and are right in 63% of those), and the role of a sentence in an argument (stage 3 of the Toulmin plan). In Ji et al. a student model trained this way kept 87% of its teacher's F1.

- **Why it ranks fourth.** It is the most dependable route and it works on a phone. It ranks below the first three only because it adds labels for pictures, and they add answers to the page's central questions.
- **The risk.** The classifier copies its teacher's mistakes. It must pass on sentences labelled by people, not on its teacher's labels.

### 5 to 8, in brief

- **5. Two words for one thing.** The model proposes pairs from the draft's list of terms that may name one thing. The writer confirms or rejects each in the Term tracker, which already has the control for it. Cheap and low in risk. Lower in value because the writer usually knows.
- **6. A claim against a paragraph.** Two entailment models have now failed this job. The one the page ships found 1 of 8 supports (trial 2). ModernBERT-base-nli found 6 and lost contradictions: 4 of 8 on the paragraph and 3 of 8 in a long section, at 8 bits (trial 4). The two err in opposite directions, which makes this the plainest case for a pairing: the model is given both verdicts and answers with one of three labels. Typed gaps after Ji et al. (the evidence contradicts the claim, is not enough, or skips a step) come only if the three labels pass. Ranked low because the best published system for the typed version agrees with people only weakly, and because the second entailment model is a download of 151 MB before any language model is added.
- **7. A question in the writer's own terms.** For any note, the model words one question about this sentence. The prior evidence is the strongest of all eight (Phung et al.; Song et al.; Coyne et al.), and all of it comes from large models. It is the only job in which the page would show words a model wrote, which the page has never done. If built: one question, a fixed shape, any quoted words an exact copy from the draft, no wording the writer could paste in, and the note's own question shown whenever a check fails.
- **8. A second reader of subject and verb.** Where the model and the rules mark different verbs, the note carries a line: "A second reader marks a different verb. Check which words are marked." The note is not removed or changed. The use of two unlike readers that disagree is to say where to be careful.

### Not to build

- Rewriting a sentence, or offering replacement wording (Bastani et al.).
- A grade or a mark for the draft.
- Hiding, ranking or filtering the rules' notes by model. It drops true findings (Du et al.) and it would change the receipt.
- Free comment on the draft. About a quarter of such sentences are not true to the work (Jia et al.), and small models write them in general terms (Buddarapu et al.).
- A chat box.

## How the three parts fit

```
rules and small models  →  the prompt: the sentence, its neighbours, and what was found
language model          →  a pick or a label, in a fixed shape
rules                   →  copied exactly? number in range? label on the list? the same again?
page                    →  a mark and a question, labelled AI; or nothing
```

- **The shape is fixed.** The answer is a small JSON object. Chrome's built-in model accepts a schema as a constraint. Whether the other routes can be held to one is for gate 4 to find out, and a rule checks the shape in any case.
- **Asked three times.** With sampling on, an answer the model is unsure of tends to change from one run to the next (Manakul, Liusie & Gales 2023). The model is asked three times, and an answer is kept only if it comes back each time. This triples the work, so arm D of the trial has to show that it earns its cost.
- **Silence is the fallback.** An answer that fails a check is not shown. The lens reads as it does today.
- **The answer is kept.** It is stored against a hash of the text, the prompt and the model file, so the writer sees the same mark on a second look. A sentence that changes is asked again.
- **It runs apart from the page.** In a worker, a paragraph at a time, and only for the lens that is open.
- **A draft is not an instruction.** The draft goes into the prompt, and a pasted source may hold a line that reads as an order. With a pick or a label checked by rule, the worst outcome is a wrong pick. With written output it is worse, which is one more reason job 7 ranks low.

## Where it would run

| Route | What it needs | For | Against |
|---|---|---|---|
| The browser's own model (Chrome's Prompt API, Gemini Nano) | Chrome on a desktop with 22 GB of free disk, and either more than 4 GB of graphics memory or 16 GB of memory and four cores | No download by the page: the browser fetches its own model. The output can be held to a schema. | Not on phones. It shipped in desktop Chrome in May 2026 over the objections of other browser makers, so it cannot be counted on elsewhere. The model can change with the browser, so the marks could change with it. |
| A model the writer downloads, run by Transformers.js | WebGPU, and a file of one to several gigabytes | The library is already in `model/lib-next`. The page chooses the model, so the model that passed the trial is the model that runs. | A large download. GitHub takes no file over 100 MB and no Pages site over 1 GB, so the model could not be served with the page as the two small models are. It would come from its publisher: the page's first request to another site. |
| WebLLM or wllama | WebGPU, or the processor alone, which is slow | WebLLM reports up to about 80% of the speed of the same model run outside a browser (Ruan et al. 2024). | Another library to ship and keep. |
| The writer's own assistant, through `mcp/server.js` | An assistant that speaks MCP | It exists today. The rules are the assistant's tool, and by default it is given the questions only. A large model's quality with nothing to download. | The text goes wherever that assistant runs. It is outside the page. |

## Trial spec

### Rules of the trial

1. The pass marks are set here, before any run, and do not move afterwards. They are this page's own working values, not published norms.
2. Each job has a tuning set, on which the prompt may be changed, and a held-out set, written or labelled before the run, on which nothing is changed afterwards.
3. There are two kinds of held-out case. Constructed cases are invented text with the answer planted. They are cheap and can show a failure. Natural cases are published prose labelled by two people working apart. The natural set decides, because invented cases are written by someone who knows the answer, and cases written with a language model's help may be easy for a language model.
4. People first. If the two labellers agree on fewer than two items in three, the job is too unclear to test and is dropped. Items they disagree on are reported and left out of the mark.
5. Each job is run against its baselines and in the four arms below.
6. The prompts are part of the method. They are committed in `tools/trials/prompts/`. Each result records the model file's name, size, source, licence and SHA-256.
7. Natural text is kept only as far as its licence allows. Otherwise the set holds references and labels, and not the words.
8. A failed trial is written up in `docs/trials/RESULTS.md` in the same way as a passed one.

### The gates, in order

1. **Ceiling.** Run the job with the strongest model the trial computer can run, or with a hosted model, since the cases hold no student's draft. If a strong model fails the marks, a small one is unlikely to pass. The job is dropped and written up.
2. **Size.** Run the same cases with models a browser could hold: the browser's own model, one of about 4 billion parameters at 4 bits, and one near 2 billion to find the floor. A pass goes on to gate 3. A fail sends the job to the teacher route (job 4), where the classifier must pass the same marks.
3. **Parts.** Run the four arms. Keep only the parts that help.
4. **Device.** Run it in the page on two machines.
5. **Write-up and decision.** Only then is a card designed, with its tooltip, its question header, and its limits in the Guide.

### Cases and pass marks

| Job | Constructed set, held out | Natural set, held out | It must beat |
|---|---|---|---|
| 1 News | 12 passages, each with its target sentence in two orders. News early: the pick lands on the planted words in at least 9 of 12. News last: at least 10 of 12. | 60 sentences with the two before each. The pick shares at least half of the content words both labellers marked, in at least 48 of 60. | "The last third of the sentence", and "the content words not used before", by 15 points on the natural set. |
| 2 Links | The second set of trial 1 and a third of the same design: at least 5 in 7 late links placed after the verb, at most 1 in 7 front links called late, at least 5 in 6 unrelated openings called "none". These are the marks already set for a larger embedding model. | 60 pairs of neighbouring sentences that link with no shared stem, and 30 that do not link. The linking words found in at least 48 of 60. "None" in at least 26 of 30. | The meaning model's closeness alone. |
| 3 Point | 12 paragraphs with the point planted first, in the middle or last, four of each: at least 10 of 12. | 40 paragraphs. The same sentence as the labellers, or "none" where they said none, in at least 30 of 40. | The first sentence, the last sentence, and the sentence nearest the paragraph's average by the meaning model, by 15 points. |
| 4 Teacher | None. | Moves: the 300 sentences of trial 3, at least 75% right and no label below 60%. Roles: the marks of stage 3 in the Toulmin plan. A file of 60 MB or less. | The rules (63% of the 73 they label) and the meaning model with 20 examples (42%). |
| 5 Terms | A draft with 10 planted pairs that name one thing and 10 near pairs that do not: at least 7 found, at most 2 wrongly proposed. | None. | The meaning model's closeness of the two terms. |
| 6 Support | The 24 paragraphs of trial 2, whole and in the long section: at least 6 of 8 supports, 6 of 8 contradictions, 7 of 8 unrelated. These are the marks set in trial 2, which ModernBERT-base-nli failed in trial 4. Two entailment models have now been read on these cases, so any rule that combines their verdicts is tested on a second set of 8 claims, written before the run. | None until the constructed set passes. | The shipped entailment model (1, 7 and 8 of 8 on the paragraph) and ModernBERT-base-nli at 8 bits (6, 4 and 8). |
| 7 Question | None. | 100 notes from texts not used in tuning, read by two judges who are not told which question is the model's. Of the questions shown: at least 9 in 10 true to the draft and to the note, and none with wording a writer could paste in. A question shown for at least 60 of the 100 notes. Preferred to the note's fixed question in at least 59 of 100 pairs (48 of 80, or 37 of 60, if fewer are shown). | The note's own fixed question. |
| 8 Second reader | The 38 sentences of the main-verb probe: at least 36 as the key has them. | 100 sentences with the main verb marked by a person. Where the model and the rules differ, the model is right in at least two cases of three. If they differ on fewer than 10, the job is not worth building. | None. |

**What these counts can and cannot tell.** They are small. Nine of twelve is consistent with a true rate anywhere from about one half to nine in ten. Forty-eight of sixty is consistent with about two thirds to nine in ten. So a constructed set can fail a job and cannot pass one alone. A pass on the natural set earns a place as an optional, labelled layer. It does not earn a note. The preference marks in job 7 (59 of 100, 48 of 80, 37 of 60) are the smallest counts that coin-tossing would give less than one time in twenty.

### The four arms

| Arm | What it has |
|---|---|
| A | The model is given the sentence, its neighbours and the task |
| B | A, and what the rules found |
| C | B, and what the small models found |
| D | C, and the checks after the answer: exact copy, number in range, and the same answer on three sampled runs |

A part stays only if the held-out figures are better with it than without it, or the false alarms fewer. All four arms are reported. If arm A does as well as arm D, the pairing has added nothing for that job, and the write-up says so.

### Device and sameness

Run in the page, in a worker, on the trial computer and on a laptop with 8 GB of memory and no separate graphics card. Working values, the page's own:

- One job on the Guide's example of 24 sentences finishes in under 60 seconds, and the page answers the writer throughout.
- On one device, three passes over the same text show the same mark for at least 95 of 100 items.
- Agreement between the two devices is reported. No mark is set for it.
- If the second machine cannot run the model, the page has to say so before it offers the download.

### What has to be written

- `tools/trials/llm_cases.json`: the constructed sets, tuning and held-out, for jobs 1, 3 and 5, and a third set of link pairs for job 2.
- `tools/trials/prompts/`: one prompt for each job.
- `tools/trials/run_llm_trials.py`: takes what the rules found from the page's engine, as `run_trials.py` does; sends each prompt to a server on the same computer that speaks the OpenAI chat format (Ollama, the llama.cpp server and LM Studio each offer one); applies the checks; writes `docs/trials/results-llm-NAME.json`.
- A sheet for the two labellers of each natural set.
- For gate 4 only, a loader in the page that reads from `model/trial/`, which git ignores.

[LOCAL.md](trials/LOCAL.md) says how the trials are run on a computer that can download models.

### What a pass does not show

It does not show that students revise better or learn more. Bastani et al. found that help which raised performance during the task lowered it afterwards. That is a question for a classroom comparison, and this trial cannot stand in for one.

## Order of work

1. Agree the marks in this plan.
2. Write the constructed cases for jobs 1 to 3 and the runner. Run the ceiling gate.
3. Label the natural sets for the jobs that passed it. This is the main cost: 190 items for jobs 1 to 3, each labelled twice.
4. Run the size gate, then the arms, then the device gate.
5. Write up every job, passed or failed.
6. Job 4 can go on beside these, since it shares the sentences of trial 3.

## Decisions needed

1. Whether a pick or a label from a generative model is within the rule that the page does not generate text. The plan assumes it is.
2. Whether to run the trial, and which of jobs 1 to 4 to take first.
3. Whether the page may ever show a question that a model wrote (job 7). That would change the rule.
4. Whether the page may fetch a model from another site when the writer asks for it. It would be the first such request the page makes.
5. Who the second labeller is.

## Sources

Ji et al. was read in full, from the PDF. The others were read on the publisher's page or on arXiv, and an entry marked "abstract only" was read no further than that. Preprints are marked.

- Aggarwal, P., Madaan, A., Anand, A., et al. (2024). AutoMix: Automatically mixing language models. *Advances in Neural Information Processing Systems 37*. https://doi.org/10.52202/079017-4164 (abstract only)
- Bastani, H., Bastani, O., Sungu, A., Ge, H., Kabakcı, Ö., & Mariman, R. (2025). Generative AI without guardrails can harm learning: Evidence from high school mathematics. *Proceedings of the National Academy of Sciences, 122*(26), e2422633122. https://doi.org/10.1073/pnas.2422633122 (abstract only)
- Bi, R., Wei, S., & Zhou, Y. (2026). Prober.ai: Gated inquiry-based feedback via LLM-constrained personas for argumentative writing development. arXiv:2605.05598. Preprint.
- Buddarapu, V. N., Babalola, D., & Lynch, C. (2026). Scalable argumentative writing support: The efficacy of small open-source models in K-12 writing instruction. *Proceedings of the 19th International Conference on Educational Data Mining*, 765–769. https://doi.org/10.5281/zenodo.21040119
- Christenson, J., de Langis, K., Hayati, S. A., & Kang, D. (2026). Effects of varying LLM access on essay writing behavior. *Proceedings of the 21st Workshop on Innovative Use of NLP for Building Educational Applications*, 685–701. https://aclanthology.org/2026.bea-1.48.pdf
- Chrome for Developers. The Prompt API. https://developer.chrome.com/docs/ai/prompt-api (read 29 November 2026, for the hardware it needs and the schema constraint)
- Coyne, S., Galvan-Sosa, D., Spring, R., Shimmei, M., Zock, M., Sakaguchi, K., & Inui, K. (2026). How well does AI-generated feedback work? Intrinsic and extrinsic evaluation across more than 20,000 EFL essay drafts. arXiv:2607.14591. Preprint.
- Du, X., Feng, J., Zou, Y., Xu, W., Ma, J., Zhang, W., Liu, S., Peng, X., & Lou, Y. (2026). Reducing false positives in static bug detection with LLMs: An empirical study in industry. arXiv:2601.18844. Preprint.
- Hou, Z., Ciuba, A., & Li, X. (2025). Improving LLM-based automatic essay scoring with linguistic features. *Proceedings of the Innovation and Responsibility in AI-Supported Education Workshop*, PMLR 273, 41–65. https://proceedings.mlr.press/v273/hou25a.html
- Ji, Y., Li, Z., Ji, H., & He, D. (2026). StepGap: A hybrid NLI-LLM checker for step-level evidence-gap detection in multi-hop question answering. arXiv:2605.24733. Preprint.
- Jia, Q., Cui, J., Xi, R., Liu, C., Rashid, P., Li, R., & Gehringer, E. (2024). On assessing the faithfulness of LLM-generated feedback on student assignments. *Proceedings of the 17th International Conference on Educational Data Mining*, 491–499. https://doi.org/10.5281/zenodo.12729868
- Manakul, P., Liusie, A., & Gales, M. (2023). SelfCheckGPT: Zero-resource black-box hallucination detection for generative large language models. *Proceedings of the 2023 Conference on Empirical Methods in Natural Language Processing*, 9004–9017. https://doi.org/10.18653/v1/2023.emnlp-main.557 (abstract only)
- Phung, T., Pădurean, V.-A., Singh, A., Brooks, C., Cambronero, J., Gulwani, S., Singla, A., & Soares, G. (2024). Automating human tutor-style programming feedback: Leveraging GPT-4 tutor model for hint generation and GPT-3.5 student model for hint validation. *Proceedings of the 14th Learning Analytics and Knowledge Conference*. https://doi.org/10.1145/3636555.3636846
- Ruan, C. F., Qin, Y., Parthasarathy, A. R., et al. (2024). WebLLM: A high-performance in-browser LLM inference engine. arXiv:2412.15803. Preprint. (abstract only)
- Song, Y., Krishna, K., Bhatt, R., Gimpel, K., & Iyyer, M. (2024). GEE! Grammar error explanation with large language models. *Findings of the Association for Computational Linguistics: NAACL 2024*, 754–781. https://doi.org/10.18653/v1/2024.findings-naacl.49 (abstract only)
- Tang, L., Laban, P., & Durrett, G. (2024). MiniCheck: Efficient fact-checking of LLMs on grounding documents. *Proceedings of the 2024 Conference on Empirical Methods in Natural Language Processing*, 8818–8847. https://doi.org/10.18653/v1/2024.emnlp-main.499 (abstract only)
- Xu, C., Xu, Y., Wang, S., Liu, Y., Zhu, C., & McAuley, J. (2024). Small models are valuable plug-ins for large language models. *Findings of the Association for Computational Linguistics: ACL 2024*, 283–294. https://doi.org/10.18653/v1/2024.findings-acl.18 (abstract only)

That other browser makers opposed the Prompt API, and that the model behind it may change, is from a news report ([Tech Times, 16 May 2026](https://www.techtimes.com/articles/316729/20260516/google-ships-chrome-prompt-api-over-objections-mozilla-apple-w3c-microsoft.htm)) and has not been checked against the makers' own statements.
