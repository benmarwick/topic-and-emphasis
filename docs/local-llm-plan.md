# Plan: a language model that runs in the page

A proposal for discussion, with the trial it would have to pass. Nothing in it has been built into the page. Written on 29 November 2026, against version 0.50.0.

**Paused by the author on 29 November 2026,** after the first gate. Nothing more is to be run until it is taken up again. Three things are waiting: the six answers in [trials/LABELLING.md](trials/LABELLING.md), a second labeller, and then the labelling itself. The sheets for the labellers are kept as they were drawn.

**Added on 1 December 2026:** notes on coreference and on decision models, with a ninth job proposed. They are in their own section below, and change none of the marks.

**Since it was written.** The constructed cases for jobs 1 to 3, their prompts and the runner exist, and the first gate has been run on them with a strong model served on the trial computer. Jobs 2 and 3 met their marks on constructed cases. Job 1 missed one of its two on a first set whose cases were at fault, and met both on a second set that mends them, so it stays open. That is trial 9 in the [trial results](trials/RESULTS.md). Trial 7 had already run a model of the size this plan calls the floor, Qwen3-1.7B, with no training and with nothing from the rules or the entailment models in its prompt. On the paragraphs of trial 2 it found 5, 4 and 8 of 8, which is below the marks of job 6. Its file for WebGPU would not load in the page's library until it was repacked. Job 1 was also tried by a second route, word surprise from small Pythia models, with marks fixed beforehand ([plan](surprise-model-plan.md)). It failed on the two test sets, and is trial 24. The natural sets have not been labelled. Their sheets are drawn from the gold standard of SKILL-IR-Discourse, and [trials/LABELLING.md](trials/LABELLING.md) lists what this plan leaves open about them: what counts as agreement for each job, how a mark counts once items are left out, and how far back "not used before" looks.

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
- **6. A claim against a paragraph.** Two entailment models have now failed this job. The one the page ships found 1 of 8 supports (trial 2). ModernBERT-base-nli found 6 and lost contradictions: 4 of 8 on the paragraph and 3 of 8 in a long section, at 8 bits (trial 4). The two err in opposite directions, which makes this the plainest case for a pairing: the model is given both verdicts and answers with one of three labels. Typed gaps after Ji et al. (the evidence contradicts the claim, is not enough, or skips a step) come only if the three labels pass. Ranked low because the best published system for the typed version agrees with people only weakly, and because the second entailment model is a download of 151 MB before any language model is added. Three small entailment models with 8,192-token windows have appeared since (17 to 32 million parameters); they were tested on this job and none passed ([trial 21](trials/RESULTS.md); [entailment-ettin-plan.md](entailment-ettin-plan.md)).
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

## Added on 1 December 2026: coreference and decision models

These notes come from a demonstration seen on 1 December 2026 and from reading on two kinds of model. They run nothing and change nothing above. The marks of jobs 1 to 8 stay as they were set. The plan is still paused.

### What the demonstration showed

William Mattingly posted a picture of the Wikipedia article on Fridugisus, read by a model named entity-coref-qwen3.5-4b-v4. The post says: "Turns out, system one models can do coreference resolution (when finetuned)! More coming soon on this". This is the post as quoted to us; the post itself could not be read from here. No results, weights or method have been published as of this note.

The picture gives every phrase that names one person or thing the same number. It joins "Fridugisus", "An Anglo-Saxon", "he", "him", "his" and "the author" as entity 1, and "Alcuin" and "his teacher" as entity 4. It draws arcs from each mention back to the one it was joined to. It counts 376 words, 21 entities, 68 mentions and 19 pronouns, none of them before the name it stands for. The text was read in three overlapping windows, in 6 seconds, on hardware not stated.

It is mostly right on easy text, and some errors can be seen:

- "the Book of Genesis" and "the Bible" are one entity, though one is part of the other.
- "De nihilo et tenebris", the title of the treatise, is a different entity from the treatise.
- Two phrases carry two overlapping numbers, which are hard to read.
- What follows "was" ("a monk, teacher, and writer", "a deacon") is counted as a mention. Some schemes count these and some do not, and the count of mentions changes with the scheme.
- "This is, however, improbable" is not marked. Like most coreference models, it does not follow a "this" that points to an idea.

### Coreference: what it would add to the page

Coreference is a model's answer to "which phrases name the same thing?". It is a second way to do job 2, with a model made for the task, and it reaches further than job 2.

- **Old → new and the Topic grid.** Both say that "a synonym or a pronoun counts as new". With coreference the grid could follow entities, so that "Fridugisus", "he" and "the author" are one row, and a pronoun that refers back would count as old.
- **Whose story each sentence tells.** Gopen and Swan ask that the topic position hold the person or thing the sentence is about. A count could say, for example: "In 14 of 24 sentences the topic position holds entity 1; in 6 it holds entity 4." The writer decides whether that is the story they meant to tell.
- **A pronoun before its name.** The demonstration's own count. The page has no count of it now.
- **A picture.** Arcs from each mention to the one it joins, as in the demonstration. The page already draws arcs of this kind in the slot graph.

It would not do three things:

- **The vague "this".** A "this" that points to an idea is not followed by most coreference models. The pointer ledger's rules stay as they are.
- **A pronoun with two possible owners.** When Alcuin and Fridugisus are both "he", the model picks one and gives no sign of doubt.
- **A note.** Like every optional layer, it would give counts and a picture, and never a note or a change to the receipt.

Research prose is harder than a Wikipedia life. Its entities are methods, samples, results and ideas, and a phrase such as "this approach" or "these samples" refers back without a name. Coreference models are trained mostly on news, conversation, fiction and Wikipedia. On text unlike what they were trained on, every model loses a great deal: a Maverick model's mention F1 fell from 0.85 on its own kind of text to 0.40 on another (Gatti, Martinelli & Navigli 2026). The best score found for coreference across scientific papers (SciCo) is 30.5 (Martinelli, Gatti & Navigli 2025), which is a harder task than coreference within one draft.

### Coreference: the state of the art, December 2026

The figures are CoNLL F1, the average of three standard measures of coreference, as each paper reports them. They are published results on public test sets, not this page's measurements.

| Setting | Best result found | How |
|---|---|---|
| English news and conversation (OntoNotes) | 86.0 | ImCoref-CeS: an encoder finds and groups the mentions, and GPT-4 checks and splits the groups. Each document takes 2 to 5 minutes (Luo et al. 2025, preprint). |
| The same, an encoder alone | 84.3 | ImCoref, on DeBERTa-large with 531 million parameters. Maverick, on which it builds, reaches 83.6 with about 500 million (Martinelli, Barba & Navigli 2024). |
| The same, a generative model | 83.3 | Link-Append, with 13 billion parameters (as reported by Grenander, Cohen & Steedman 2025). |
| The same, GPT-4 prompted | 62.9; 88.4 when given the mentions | Le and Ritter, as reported by Grenander, Cohen & Steedman and by Luo et al. Finding the mentions is where large models fail, not joining them. |
| Fiction (LitBank) | 81.8 | ImCoref-CeS with DeepSeek-R1 as the checker. ImCoref alone: 79.7. |
| Nineteen languages (CorefUD 1.4, CRAC 2026) | 77.11 | The CorPipe ensemble, an encoder system, first again. The best language model (Gemma-3-27B, fine-tuned) reached 74.32, third overall, and took 30 hours to read the development set on two large graphics cards (Bourgois, Seminck & Poibeau 2026, preprint). The gap was 12.8 points a year earlier. |
| Small and fast (OntoNotes) | 78.5 | F-coref, distilled from a larger model; 2,800 documents in 25 seconds on one graphics card; MIT licence (Otmazgin, Cattan & Goldberg 2022). |

What these add up to:

- At the same size, an encoder beats a generative model on both accuracy and speed (Porada, Zou & Cheung, preprint). A 1.5-billion-parameter encoder matched an 11-billion-parameter generative one.
- Language models are closing the gap and have not closed it.
- The best system pairs the two. The encoder does the finding and grouping, and the large model only checks. This is the pattern this plan already follows: one part finds, another checks.

### Decision models ("System One" models)

A decision model is a language model with a small scoring head in place of its text output. It reads the input once and gives a probability for each option it is offered: one of several choices, yes or no, or a level on a scale. It writes no text. The name is from Kahneman's fast "System 1" thinking, set against the slow, reasoning "System 2" of chat models. It came into wide use with TypeSafe AI's Jev in September 2026. None of the sources read here says who coined it.

What has been measured:

- **Training.** Unsloth fine-tunes Qwen3.5 (0.8, 2 and 4 billion parameters), Llama 3.2 3B and Gemma 4 E4B into decision models with 4-bit LoRA and a small head. On Qwen3.5-0.8B, accuracy on its own set of typed decisions rose from 36% to 73%, and on BANKING77 from 7% to 74% (Unsloth documentation).
- **Only the head is not enough.** Training a head on a frozen model recovered almost none of the gain. The fine-tuning has to reach the model itself (Chen, Zhang et al. 2026, preprint).
- **Speed.** On Gemma-4-31B, the median time to a decision fell from 7.38 seconds with reasoning to 40.6 milliseconds (the same paper).
- **Accuracy against reasoning.** On System1-Arena, Jev was right in 72.6% of decisions and Decision-2.0-Vega-27B in 73.0%, against 81.1% for Claude Opus 5.5 with reasoning. Jev's median time was 0.32 seconds against about 2.3 (Chen, Liu et al. 2026, preprint).
- **Span tasks.** None of these sources tests a task that picks words out of a text, such as naming entities or coreference. The demonstration above is the first sign that one can.

Almost all of this is from vendors' documents and preprints posted in October and November 2026. None of it has been peer-reviewed, and most speed figures are the vendors' own.

### What decision models would change in this plan

Jobs 1, 2, 3, 6 and 8 already ask for a pick or a label. A decision model gives that answer in the form the plan wants, with three gains over a model asked for JSON:

1. **One pass, no writing.** Much faster than a generated answer.
2. **The same answer each time.** Nothing is sampled. The check "asked three times" in *How the three parts fit* would not be needed for a decision model, and arm D would test only the other checks.
3. **A probability for silence.** The page could show a mark only when the probability of the top option is high enough, and stay silent otherwise. The line would be this page's own working value, set on the tuning set, not a published norm.

How each job would be put as options:

| Job | The options |
|---|---|
| 2 Links | The three earlier sentences the meaning model finds nearest, and "none" |
| 3 Point | The paragraph's sentence numbers, and "none" |
| 6 Support | supports, contradicts, neither |
| 8 Second reader | The verbs the rules see as candidates for the main verb |
| 1 News | The groups of content words in the sentence. The rules would have to offer these groups, and the engine does not group words into phrases now. |
| 9 Who the sentence is about (below) | For each mention, the entities found so far, and "new" |

What it costs:

- **Training.** The first gate used a strong model with no training. A decision model has to be fine-tuned, and that needs labelled data with a licence that allows it. The licences of the coreference sets would have to be checked first. OntoNotes is distributed by the LDC under its own licence.
- **The browser.** Unsloth saves a decision model only in its own formats. Neither ONNX nor GGUF is mentioned. A decision model would need its own export to ONNX, head included, before Transformers.js could run it. The coreference encoders above need the same: their scoring step is not one of Transformers.js's ready-made tasks, and would have to be written in JavaScript.
- **Size.** A Qwen3.5-0.8B decision model at 4 bits is far smaller than a 4-billion-parameter generative model, and still larger than the two models the page ships. Whether it loads on the laptop of gate 4 has to be measured.

### Job 9, proposed: who each sentence is about

The writer would see, in the Topic grid, rows that follow entities instead of words, and a count of whose story the topic positions tell. The question: "Is this whose story you meant to tell here?" Optional, labelled AI, counts and a picture only.

**Three routes, run as arms of one trial:**

| Route | What | For | Against |
|---|---|---|---|
| E Encoder | F-coref, or a model of the Maverick family (ImCoref, xCoRe) | The strongest evidence. Fixed, and the same on every device. | About 500 million parameters for the Maverick family. The scoring step has to be written in JavaScript. Licences to check. |
| S Decision model | Qwen3.5-0.8B or 2B, fine-tuned to choose an entity for each mention | Probabilities, one pass, the shape this plan wants for its other jobs | Unproven on research prose. The demonstration used 4 billion parameters and has published no results. Has to be trained and exported. |
| G Generative | A model held to a pick, as in jobs 1 to 3 | No training | The weakest evidence for coreference (62.9 for GPT-4 prompted). The heaviest. |

**What exists (1 December 2026).** The constructed cases are written: 12 held-out paragraphs and 4 for tuning, in `tools/trials/coref_cases.json`, checked by rule with `tools/trials/coref_check_cases.js` and `tests/coref_cases.test.js`. Each planted pronoun fits both A and B, and the rule "the subject of the sentence before" owns 6 of the 12, by the page's own main verb. The sheet for the natural set can be drawn with `tools/trials/label_sheets_refs.py`, and [trials/LABELLING.md](trials/LABELLING.md) says how to label it. Nothing has been drawn or labelled. Route E has been run with two models on the constructed cases (trial 14 in the [trial results](trials/RESULTS.md)). F-coref and the larger LingMess linked 4 and 5 of 12 planted pronouns to their owner, against a mark of 9 and below the 6 of the rule "the subject of the sentence before". Neither was right once where meaning pointed away from that subject. LingMess joined 9 of 14 mentions made in other words to their entity, and F-coref 3. `tools/trials/coref_trial.py` runs route E and scores the clusters of any route. Route S, a decision model, has a plan of its own: [decision-model-plan.md](decision-model-plan.md). It was run through trials 15 to 19 and closed on 2 December 2026: the best model met four of six marks at about 2 GB, and nothing is to be built. A smaller step for the Old → new lens and the Topic grid, a copy of the meaning model trained on GUM's coreference chains to see an opening that links back in other words, has one too: [link-model-plan.md](link-model-plan.md).

**Proposed cases and marks.** These are proposals. They are not part of the paused trial and would be set, and then frozen, only if this job is taken up.

- **Labellers.** Two people link each pronoun and each phrase such as "this method" or "these samples" to the entity it names, or to none. If they agree on fewer than two in three, the job is too unclear to test and is dropped.
- **Constructed set, held out.** 12 paragraphs, each with two entities of the same kind, so that a pronoun could go either way, and with links by synonym, by pronoun and by a phrase such as "this approach". Each route must link at least 9 of 12 planted pronouns correctly.
- **Natural set, held out.** 30 paragraphs of research prose whose licence allows it.
  - Pronouns: of those a route links, at least 85 in 100 linked as both labellers linked them.
  - Phrases such as "this method": linked as the labellers linked them in at least two in three.
  - A route has to beat, by 15 points, the page's own stem matching and "the subject of the sentence before".
- **For comparison only.** CoNLL F1 on the natural set, for each route, so that the result can be set beside published ones. It is not a mark.
- **Device.** As gate 4. The size of each file is recorded. A route that does not load on the 8 GB laptop is reported and not offered.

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
6. Whether to take up job 9, and with which of its three routes.
7. Whether the plan should ask for decision models, which have to be trained, where until now it asked only for a pick from a model as it comes.

## Sources

Ji et al. was read in full, from the PDF. The others were read on the publisher's page or on arXiv, and an entry marked "abstract only" was read no further than that. Preprints are marked.

- Aggarwal, P., Madaan, A., Anand, A., et al. (2024). AutoMix: Automatically mixing language models. *Advances in Neural Information Processing Systems 37*. https://doi.org/10.52202/079017-4164 (abstract only)
- Bastani, H., Bastani, O., Sungu, A., Ge, H., Kabakcı, Ö., & Mariman, R. (2025). Generative AI without guardrails can harm learning: Evidence from high school mathematics. *Proceedings of the National Academy of Sciences, 122*(26), e2422633122. https://doi.org/10.1073/pnas.2422633122 (abstract only)
- Bi, R., Wei, S., & Zhou, Y. (2026). Prober.ai: Gated inquiry-based feedback via LLM-constrained personas for argumentative writing development. arXiv:2605.05598. Preprint.
- Bourgois, A., Seminck, O., & Poibeau, T. (2026). Closing the gap at CRAC 2026: Two-stage adaptation for LLM-based multilingual coreference resolution. arXiv:2605.16984. Preprint.
- Buddarapu, V. N., Babalola, D., & Lynch, C. (2026). Scalable argumentative writing support: The efficacy of small open-source models in K-12 writing instruction. *Proceedings of the 19th International Conference on Educational Data Mining*, 765–769. https://doi.org/10.5281/zenodo.21040119
- Chen, T., Liu, X., An, R., Wang, Z., & Zhou, M. (2026). System1-Arena: Which decisions can be left to System 1? arXiv:2610.21244. Preprint.
- Chen, Z., Zhang, Y., Wei, J., Yin, J., & Zhang, D. (2026). Large decision models: Repurposing large language models as single-pass decision makers. arXiv:2610.15501. Preprint.
- Christenson, J., de Langis, K., Hayati, S. A., & Kang, D. (2026). Effects of varying LLM access on essay writing behavior. *Proceedings of the 21st Workshop on Innovative Use of NLP for Building Educational Applications*, 685–701. https://aclanthology.org/2026.bea-1.48.pdf
- Chrome for Developers. The Prompt API. https://developer.chrome.com/docs/ai/prompt-api (read 29 November 2026, for the hardware it needs and the schema constraint)
- Coyne, S., Galvan-Sosa, D., Spring, R., Shimmei, M., Zock, M., Sakaguchi, K., & Inui, K. (2026). How well does AI-generated feedback work? Intrinsic and extrinsic evaluation across more than 20,000 EFL essay drafts. arXiv:2607.14591. Preprint.
- Du, X., Feng, J., Zou, Y., Xu, W., Ma, J., Zhang, W., Liu, S., Peng, X., & Lou, Y. (2026). Reducing false positives in static bug detection with LLMs: An empirical study in industry. arXiv:2601.18844. Preprint.
- Gatti, B., Martinelli, G., & Navigli, R. (2026). Interpretable coreference resolution evaluation using explicit semantics. *Proceedings of the 64th Annual Meeting of the Association for Computational Linguistics (Volume 1: Long Papers)*, 45854–45872. https://aclanthology.org/2026.acl-long.2126/ (read on arXiv: 2605.10627)
- Grenander, M., Cohen, S. B., & Steedman, M. (2025). Efficient seq2seq coreference resolution using entity representations. arXiv:2510.14504. Preprint.
- Hou, Z., Ciuba, A., & Li, X. (2025). Improving LLM-based automatic essay scoring with linguistic features. *Proceedings of the Innovation and Responsibility in AI-Supported Education Workshop*, PMLR 273, 41–65. https://proceedings.mlr.press/v273/hou25a.html
- Ji, Y., Li, Z., Ji, H., & He, D. (2026). StepGap: A hybrid NLI-LLM checker for step-level evidence-gap detection in multi-hop question answering. arXiv:2605.24733. Preprint.
- Jia, Q., Cui, J., Xi, R., Liu, C., Rashid, P., Li, R., & Gehringer, E. (2024). On assessing the faithfulness of LLM-generated feedback on student assignments. *Proceedings of the 17th International Conference on Educational Data Mining*, 491–499. https://doi.org/10.5281/zenodo.12729868
- Luo, K., Bai, Y., Si, S., et al. (2025). ImCoref-CeS: An improved lightweight pipeline for coreference resolution with LLM-based checker-splitter refinement. arXiv:2510.10241. Preprint.
- Manakul, P., Liusie, A., & Gales, M. (2023). SelfCheckGPT: Zero-resource black-box hallucination detection for generative large language models. *Proceedings of the 2023 Conference on Empirical Methods in Natural Language Processing*, 9004–9017. https://doi.org/10.18653/v1/2023.emnlp-main.557 (abstract only)
- Martinelli, G., Barba, E., & Navigli, R. (2024). Maverick: Efficient and accurate coreference resolution defying recent trends. *Proceedings of the 62nd Annual Meeting of the Association for Computational Linguistics (Volume 1: Long Papers)*, 13380–13394. https://doi.org/10.18653/v1/2024.acl-long.722 (abstract only)
- Martinelli, G., Gatti, B., & Navigli, R. (2025). xCoRe: Cross-context coreference resolution. *Proceedings of the 2025 Conference on Empirical Methods in Natural Language Processing*. https://aclanthology.org/anthology-files/pdf/emnlp/2025.emnlp-main.1737.pdf
- Mattingly, W. (2026). Post on X. https://x.com/wjb_mattingly/status/2127430219459899610 (not read here; its text and picture were passed on by the author of this plan)
- Novák, M., Konopík, M., Nedoluzhko, A., Popel, M., Pražák, O., Sido, J., Straka, M., Žabokrtský, Z., & Zeman, D. (2026). Findings of the fifth shared task on multilingual coreference resolution: Expanding datasets for long-range entities. *Proceedings of the CODI-CRAC 2026 Workshop*. https://doi.org/10.18653/v1/2026.codi-1.21 (abstract only)
- Otmazgin, S., Cattan, A., & Goldberg, Y. (2022). F-coref: Fast, accurate and easy to use coreference resolution. *Proceedings of the 2nd Conference of the Asia-Pacific Chapter of the Association for Computational Linguistics and the 12th International Joint Conference on Natural Language Processing: System Demonstrations*, 48–56. https://doi.org/10.18653/v1/2022.aacl-demo.6 (abstract and model card)
- Pamay Arslan, T., Erol, E., & Eryiğit, G. (2026). CorefInst: Leveraging LLMs for multilingual coreference resolution. *Transactions of the Association for Computational Linguistics, 14*. https://aclanthology.org/2026.tacl-1.4.pdf
- Phung, T., Pădurean, V.-A., Singh, A., Brooks, C., Cambronero, J., Gulwani, S., Singla, A., & Soares, G. (2024). Automating human tutor-style programming feedback: Leveraging GPT-4 tutor model for hint generation and GPT-3.5 student model for hint validation. *Proceedings of the 14th Learning Analytics and Knowledge Conference*. https://doi.org/10.1145/3636555.3636846
- Porada, I., Zou, X., & Cheung, J. C. K. A controlled reevaluation of coreference resolution models. arXiv:2404.00727. Preprint.
- Ruan, C. F., Qin, Y., Parthasarathy, A. R., et al. (2024). WebLLM: A high-performance in-browser LLM inference engine. arXiv:2412.15803. Preprint. (abstract only)
- Song, Y., Krishna, K., Bhatt, R., Gimpel, K., & Iyyer, M. (2024). GEE! Grammar error explanation with large language models. *Findings of the Association for Computational Linguistics: NAACL 2024*, 754–781. https://doi.org/10.18653/v1/2024.findings-naacl.49 (abstract only)
- Tang, L., Laban, P., & Durrett, G. (2024). MiniCheck: Efficient fact-checking of LLMs on grounding documents. *Proceedings of the 2024 Conference on Empirical Methods in Natural Language Processing*, 8818–8847. https://doi.org/10.18653/v1/2024.emnlp-main.499 (abstract only)
- Unsloth. Train your own decision model with Unsloth. https://unsloth.ai/docs/basics/train-your-own-decision-model-with-unsloth (read 1 December 2026)
- Xu, C., Xu, Y., Wang, S., Liu, Y., Zhu, C., & McAuley, J. (2024). Small models are valuable plug-ins for large language models. *Findings of the Association for Computational Linguistics: ACL 2024*, 283–294. https://doi.org/10.18653/v1/2024.findings-acl.18 (abstract only)

That other browser makers opposed the Prompt API, and that the model behind it may change, is from a news report ([Tech Times, 16 May 2026](https://www.techtimes.com/articles/316729/20260516/google-ships-chrome-prompt-api-over-objections-mozilla-apple-w3c-microsoft.htm)) and has not been checked against the makers' own statements.

That the name "System One" came into wide use with Jev, and the figures for Jev, are from a vendor's documentation ([Tokios, System One models](https://docs.tokios.com/concepts/system-one-models), read 1 December 2026) and from [The Hitchhiker's Guide to System 1 Models](https://arxiv.org/pdf/2610.33775) (arXiv:2610.33775, preprint), which calls the speed figures the vendor's own.
