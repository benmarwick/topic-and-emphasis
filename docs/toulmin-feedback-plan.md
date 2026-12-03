# Plan: feedback on a writer's Toulmin diagram

A proposal for discussion. Stage 1 has since been built, on 29 November 2026: the Claim tracer now sets the sentences a writer places beside what fixed cues see in them, and asks a question where the two differ. Stage 2 has been tried and not built, and stage 3 has not been started. The last section says what the trials found.

## Where the page is now

In the Claim tracer, a writer states a claim, then picks sentences from the draft, or types their own, for four elements: grounds, warrant, backing and rebuttal. The page draws the layout and copies it as text. It asks the question that belongs to each element. It does not say anything about the choices. That was the page when this plan was written, and stage 1 has changed it.

## What feedback would help a student

The useful feedback is about relations, because a Toulmin element is a role and not a kind of sentence. The same sentence is grounds for one claim and a claim in need of grounds elsewhere. So the questions a tutor asks are these:

1. Do these grounds bear on this claim, or on a neighbouring one?
2. Does the warrant join the two? A warrant has to mention what the grounds are about and what the claim is about.
3. Is the warrant a general rule, or a second piece of evidence?
4. Does the rebuttal name a condition under which the claim fails, and does the draft answer it?
5. Is the claim qualified as far as the grounds allow, and no further?

A label of "right" or "wrong" on each sentence would not teach that, and no model available to this page can give one reliably.

## What the candidate models can do

| Candidate | What it is | What is known | Fit |
|---|---|---|---|
| PERSUADE corpus (Crossley et al. 2022; version 2.0, 2024) | Over 25,000 essays by pupils in grades 6 to 12, annotated for seven elements: lead, position, claim, counterclaim, rebuttal, evidence, concluding statement. The scheme is a simplified Toulmin model. Version 2.0 is released under CC BY 4.0 with a training file and a test file. | It has no labels for warrant, backing or qualifier, which are the elements students find hardest. School essays, not research writing. | Training data for claim, evidence, counterclaim and rebuttal only. Used as the test set of [trial 7](trials/RESULTS.md). |
| ArguLens (Wang et al., arXiv 2608.17356) | An open system (Apache 2.0) trained on PERSUADE 2.0. A 7-billion-parameter model labels each sentence as claim, data, counterclaim or rebuttal; a 14-billion-parameter model writes the feedback. | Accuracy 82.6%, macro-F1 .73. F1 is .81 for claim and .86 for data, and .60 for counterclaim and .64 for rebuttal. Most errors confuse claim with data. No evidence yet that students benefit. | Far too large for a browser. Its weakest classes are the ones a student most needs help with. |
| Habernal and Gurevych (2017) | A modified Toulmin scheme and 340 annotated web documents (90,000 tokens). | The authors call the task "feasible but challenging". Web discourse, not academic prose. | A scheme to learn from. Too small and too far in register to train on. |
| SKILL-IR-Discourse (Wolska et al., LREC 2026) | 190 scholarly articles in international relations (about 1.5 million tokens), annotated for argumentation, rhetoric and domain content. From the group at Weimar whose WordGraph the slot graph follows. | A corpus, with no released model that could be found. Its findings matter here: most argument structures are simple premise and conclusion pairs, fewer than half of claims have explicit evidence, and counter-arguments are rare. Five of the articles are a gold standard labelled by experts, sentence by sentence, as claim, support, attack or none. Released under CC BY 4.0. | The nearest register to student research writing. Its gold standard was the second test set of trial 7. |
| DARIUS (Schaller et al., LREC-COLING 2024) | 4,589 essays by 1,839 German secondary school students, annotated in several layers, one of which marks claims and warrants. | German, and school essays. | The only large student corpus found with a label for warrants. Not usable for an English page as it is. |
| Discussion Tracker (Olshefski et al., LREC 2020) | Transcripts of 29 discussions of literature in high school English classes, with each move labelled as claim, evidence or explanation. | Speech, and not writing. The explanation is the nearest thing to a warrant in an English corpus of students' reasoning. | A source of ideas for what a warrant looks like in students' words. Not a test set for prose. |
| SciARK (Fergadis et al. 2021) | Abstracts of research articles on six of the United Nations' sustainable development goals, with the sentences that state a claim or give evidence labelled. Its authors trained BERT-based classifiers on it. | Two labels only: nothing for warrant, backing or rebuttal. The repository states no licence. The arXiv number given for it here before (2611.27722) belongs to another paper, which does not mention it. | A check of claim against evidence in research prose. Not tried. |
| Qwen3-1.7B | A small generative model: 1.7 billion parameters, 32,768-token context, Apache 2.0. | The file for WebGPU is a 1.43 GB download; it has no fallback for devices without WebGPU, and it had to be repacked before the page's library would load it. Tried in trial 7, limited to a label and with no training: macro-F1 of .34 on PERSUADE essays against a mark of .70, and right as often as always answering "claim". | Possible on a good laptop, out of reach for many classroom devices. It writes text, which this page has so far never done. As published it cannot label the parts of an argument. |
| The page's own two models | See [trials/RESULTS.md](trials/RESULTS.md). | With no training, they label the role of a sentence correctly 37% and 42% of the time, against 20% by chance. The entailment model misses support that has to be worked out from figures (1 of 8). | Not usable for labelling. Usable for closeness. |

A search of published corpora in November 2026 found none that labels warrant, backing and qualifier in English student or academic prose and is released. Habernal and Gurevych left warrant and qualifier out of their scheme. Any model for those elements would therefore need a labelled set to be made first.

## Options

**A. Rules only.** For each element, the page reports what it can see in the chosen sentences and asks a question. Grounds: is there a number, a source or an observation in it (the engine already marks these)? Warrant: is it a general statement, in the present tense, with no figure of its own? Does it share a term with the grounds and a term with the claim? Rebuttal: is there a condition or a concession ("unless", "although", "critics")? Qualifier: does the claim carry a hedge, and do the grounds? This needs no download and behaves the same every time. Its limit is that it reads cues, and a good warrant can be written without any of them.

**B. The meaning model, as a second opinion.** With the model the writer has already loaded: is the warrant close in meaning to both the grounds and the claim (a bridge), or to one only? Which sentences that were not chosen are closest to the chosen grounds, and might be grounds too? Is the rebuttal about the claim at all? These are closeness scores, labelled as AI, and they make no note.

**C. The entailment model.** Do the grounds and the warrant together entail the claim? The trial says no: this model cannot weigh multi-sentence support. Not recommended.

**D. A trained role classifier.** Train a small encoder on PERSUADE, mapped to grounds, claim and rebuttal, and ship it as an optional download. This needs a training run, a test on academic prose, and a check of the corpus's terms. It would still say nothing about warrant or backing.

**E. A small generative model in the browser.** Qwen3-1.7B, held to choosing a label and never writing prose. Heavy, and at odds with the page's rule that it does not generate text. Tried in trial 7, where it failed. What such a model could do if the weight were no obstacle, and the trial it would have to pass, are in [local-llm-plan.md](local-llm-plan.md).

## Recommendation

Build A, then B, and test D on paper before deciding anything about it.

**Stage 1: make the diagram an exercise (rules only).**

- Predict, then compare. The writer assigns each chosen sentence to an element. The page then shows what its cues see, element by element, as counts and questions: "Two of your three grounds name a figure or a source. What would a doubtful reader accept in the third?" Where the writer and the cues differ, the page asks the writer to say why, and takes "I checked this" as an answer, as it does everywhere else.
- Ask for the missing piece. An empty warrant gets the prompt "Since …?" and the sentence frames the phrase bank already holds for giving reasons. An empty rebuttal gets "Unless …?".
- Check the joins. Warrant shares no term with the grounds: "What in your grounds does this rule apply to?" Rebuttal is never answered later in the draft: "Where do you answer this?"
- Keep a record. The copy-as-text layout gains the page's observations, so a tutor can see the student's reasoning and the page's.
- Test it on constructed diagrams with known faults: a warrant that is really evidence, grounds about the wrong thing, a rebuttal that is a restatement.

**Stage 2: add the meaning model's view (optional, labelled as AI).** The bridge score for the warrant, the unchosen sentences nearest the grounds, and a flag when the rebuttal is far from the claim. Each with a written test on constructed cases, and shipped only if it passes on cases it was not tuned on. Two of three ideas in the last round of trials failed exactly that test.

**Stage 3: decide about a trained classifier with evidence.** Offline, train a small encoder on PERSUADE and measure it twice: on held-out PERSUADE essays, and on 200 hand-labelled sentences from student research writing. Ship it only if macro-F1 is at least .70 on the first and .60 on the second, with counterclaim and rebuttal at .60 or better, in a download of 60 MB or less. If it fails, the page stays with stages 1 and 2. The 200 hand-labelled sentences do not exist yet. Until they do, the gold standard of SKILL-IR-Discourse is the nearest check on research prose, with labels of its own (claim, support, attack).

## Risks

- **Authority.** A student may take a model's label as the answer. Feedback is therefore given as what the page can see, and as a question.
- **Register.** The only large labelled corpus is of school essays. A classifier trained on it may misread research prose.
- **Roles are relations.** Any method that labels one sentence at a time will miss that.
- **Size.** Each added model is a download. The page works without any of them, and that must stay true.

## Decisions

Stage 1 was built on 29 November 2026, and `tests/toulmin.test.js` covers it on constructed diagrams. Its cues were then run on 34 diagrams written without sight of them ([trial 11](trials/RESULTS.md)). They found a warrant that is really evidence in 6 of 6, grounds about the wrong thing in 0 of 6 and a rebuttal that restates the claim in 1 of 6, and they asked a question of 7 of 8 sound layouts. Those 34 diagrams are now spent: a change to the cues made in the light of that trial needs a new set, written without sight of the cues, to test it.

The author then asked for the checks that compare terms to be reworked. The joins of the warrant and of the backing became observations that ask for no answer, and the two questions about the wording of a rebuttal became one, asked when the rebuttal has no word of objection, doubt, exception or denial. On a second set of 34 diagrams by another writer ([trial 12](trials/RESULTS.md)) the rework met one mark of four: it asked about 3 of 6 restated rebuttals and about 4 of 28 real ones, and no sound layout of 8 went without a question, mostly because the cue for grounds, which was not changed, asks whenever a grounds sentence names no figure, source or observation. The rework is in the page as it was tested and has not passed its test. It asked 57 questions of that set where the first build asked 101.

Stage 2 was tried and not built ([trial 13](trials/RESULTS.md)). The bridge score for the warrant, the unplaced sentences nearest the grounds, and closeness as a sign of grounds on a neighbouring claim or of a restated rebuttal each missed a mark. The flag for a rebuttal far from the claim has not failed, and what it was seen to find is a rebuttal on another subject altogether.

On 2 December 2026 the author decided all three:

- **The rebuttal's wording.** The rework stays as it is.
- **The cue for grounds.** It asks only when no grounds sentence names a figure, a source or an observation. One sentence with evidence is enough.
- **The far rebuttal.** It enters the page as an observation, with the meaning model on, labelled as AI, asking for no answer, at the lines frozen in trial 13 (0.24 for the 8-bit file, 0.26 for the 16-bit file).

Both changes are tested before they ship, on a third set of diagrams written without sight of the cues (`tools/trials/toulmin_stage1_cases_3.json`, to the brief in `tools/trials/toulmin_stage1_brief_3.md`). The marks were fixed before the set was written: grounds that give no evidence are asked about it in at least 5 of 6; diagrams whose grounds carry some evidence are asked in at most 3 of 34; at least 6 of 8 sound layouts draw no question; and the far-rebuttal flag keeps trial 13's marks. Each change was to ship only if it met its own marks. In [trial 22](trials/RESULTS.md) the far-rebuttal observation met both of its marks. The grounds change met two of three and missed the third by one (4 of 34 diagrams with evidence asked, against at most 3), where the cue it replaces asked 14. The author shipped both, and the write-up records the miss. After that trial the cue was taught to read a count written in words ("nine of the twelve", "two thirds", "twice as") and an observation with no number ("in our plots", "more likely than"). On a fourth set written without sight of the cues ([trial 23](trials/RESULTS.md)) it asked 6 of 6 grounds with no evidence and 0 of 34 with some, but 5 of 8 sound layouts drew a question, against at least 6. Those questions came from other cues, which the cue of 0.52.0 also asks. The author shipped it in 0.53.0, and the write-up records the miss. Still not read: a count or a measure in words that `countSpans` does not take ("I asked twelve friends … nine named", "twenty degrees") and a first-person observation ("in video clips I watched"). Any change for these is to be tested on a fresh set.
