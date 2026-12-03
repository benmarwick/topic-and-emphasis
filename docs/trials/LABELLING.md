# Labelling the natural sets

The [plan for a language model](../local-llm-plan.md) lets its constructed cases fail a job and not pass one. What decides is prose by people, labelled by two people working apart. This page is for those two people. **The plan is paused.** The author paused it on 29 November 2026, before any labelling. The sheets are kept as they were drawn, and the rest of this page says how to take the work up again.

The sheets are ready. Nobody has labelled them, and no model has been run on these items for these jobs. Trial 7 read 800 sentences of the same corpus for another job, labelling each as claim, support, attack or none.

## What has been drawn

| Job | Items | What a labeller does |
|---|---|---|
| 1. The news of a sentence | 60 sentences, each with the two before it | Copies the words of the sentence that are its news |
| 2. Links the rules cannot see | 150 pairs of neighbouring sentences that share no content word by stem | Says whether the second refers back to the first in other words, and copies the words that do it, or writes "none" |
| 3. The point of a paragraph | 40 paragraphs of four to eight sentences | Gives the number of the sentence that states the point, or "none" |

- **The source.** The gold standard of SKILL-IR-Discourse (Wolska et al. 2026; CC BY 4.0): five published articles in international relations, already split into paragraphs and sentences.
- **Its limits.** Five articles, one field, written by scholars. It is research prose and not student writing. Results are to be given for each article as well as for all five.
- **The draw.** By rule and by a seed, the same number from each article, with `tools/trials/label_sheets.py draw`. Nobody chose an item by reading it. Only items the page's rules can measure were drawn: a main verb is found, and for a pair the test of trial 1 is met.
- **Job 2 has more items than the plan asks for.** The plan wants 60 pairs that link and 30 that do not. Which pairs link is for the labellers to say, so 150 were drawn. The first 60 that both call a link and the first 30 that both call "none" are used, in the drawn order. If fewer than 30 are called "none", the write-up says how many there were, and none are made up.
- **Where things are.** The sheets have the words of the articles, so they are in a folder outside the repository. `label_sheets.py draw` will not write over a sheet that is already there. [natural-sets.json](natural-sets.json) says where each item is in the corpus and has no text.

## How to label

Each labeller has a file for each job: `news-labeller-A.csv`, `links-labeller-A.csv` and `point-labeller-A.csv`, and the same with B. Fill in the last column and change nothing else. Work alone. Do not talk about an item with the other labeller until both sheets are done.

- **Job 1.** Read the two sentences and then the sentence after them. Some words of that sentence tell the reader something the two sentences did not. Copy those words exactly, as one unbroken run, and no more than half of the sentence. If you cannot choose, leave the cell empty.
- **Job 2.** Read the two sentences. If the second refers back to something in the first by a synonym, a paraphrase or a pronoun, copy from the second sentence the words that do the referring. If the second is about something else, write "none".
- **Job 3.** Read the paragraph. If one sentence states its point, the claim that the others support, explain or lead up to, write its number. If no single sentence does, write "none".

There is no right answer to look up. Where a case is hard, give your reading. A hard case on which two careful readers differ is a result, and it is counted as one.

## How agreement is counted

`tools/trials/label_sheets.py agree` reads the two sheets. The plan drops a job on which the two labellers agree on fewer than two items in three. Items they disagree on are reported and left out of the mark.

The plan does not say what agreement is for each job, or how a mark is counted once items are left out. These are proposals, and they are for the author to set before anyone labels.

| Question the plan leaves open | Proposal |
|---|---|
| Job 1: when do two labellers agree? | When the content words they share are at least half of each one's. The words "both marked" are the shared ones, and a model's pick is right when it has at least half of them. |
| Job 2: when do they agree? | When both write "none", or both copy words that share at least half of their content words. |
| Job 3: when do they agree? | When both give the same number, or both write "none". |
| What of an item that a labeller leaves empty? | It counts as not agreed, so a hard item is not lost from the two in three. `label_sheets.py agree` counts it that way and says how many there were. |
| How does a mark such as 48 of 60 count when items are left out? | As the same share of the items that are left: four in five for job 1, 48 in 60 and 26 in 30 for job 2, three in four for job 3, rounded up. |
| The rule "content words not used before" has to be beaten. Before, over how much text? | The two sentences shown with the item, since that is all a labeller or a model sees. The count over the whole article up to that sentence is reported beside it. |

## What happens next

1. The author sets the six answers above, and names the second labeller.
2. Both label: three sheets each, 250 items in all for each labeller.
3. `label_sheets.py agree` counts the agreement. A job below two in three is dropped and written up.
4. Only then is a model run on the items, by the gates of the plan.

## Job 9, proposed: who each sentence is about

Job 9 was added to the plan on 1 December 2026. **Its sheet was set aside on 2 December 2026, and nothing was drawn:** GUM's academic documents, already labelled by experts, served as its natural test (T3 of route S), and route S has been closed. The tools and the guide below are kept in case the sheet is wanted later. Its sheet can be drawn, and nothing has been drawn. Drawing needs the folder of SKILL-IR-Discourse, which is on the trial computer and not in the repository:

```sh
python3 tools/trials/label_sheets_refs.py draw --skill-ir FOLDER --sheets FOLDER-OUTSIDE-THE-REPOSITORY --avoid docs/trials/natural-sets.json --out docs/trials/natural-sets-refs.json
```

- **The draw.** 30 paragraphs of four to eight sentences, the same number from each article, by rule and by a seed. No paragraph drawn for jobs 1 to 3 is drawn again.
- **The words to read.** In each paragraph a rule finds every third-person pronoun (it, they, he, she and their other forms) and every this, these or those. When the next word is not a function word, it is read with it, as in "these samples". "That" is left out, since it is most often not a pointer. The rule only says which words are read; it decides no answer.
- **The sheet.** One row for each of those words, in `refs-labeller-A.csv` and `refs-labeller-B.csv`. The file named by `--out` says where each item is, and keeps no words of the articles but the pronoun or pointer.
- **Its limits.** As for jobs 1 to 3: five articles, one field, written by scholars. A mention with no pronoun or pointer, such as "the method", is not read.

### How to label job 9

Read the whole paragraph first. Then, for each row, find the words to read in the sentence given, and the one meant when they come more than once.

- If they refer to a person or a thing that the paragraph names, copy the words where the paragraph **first** names it, and not a pronoun.
- If what they refer to is named only before the paragraph, write "before".
- If they point to an idea, an event or a whole sentence and not to a person or a thing, as in "This is improbable", write "idea".
- If they refer to nothing, as in "it is clear that", or do not point back, as in "this year", write "none".

### What the plan leaves open for job 9

| Question | Proposal |
|---|---|
| When do two labellers agree? | When both write the same one of before, idea and none, or both copy words that share at least half of each one's content words. `label_sheets_refs.py agree` counts it this way. |
| What of "idea"? | It is reported, and left out of the mark. Coreference models do not follow a pointer to an idea, and the page's pointer ledger already asks about it. |
| What is a route right on? | On an item both labellers agree on, a route is right when it links the words to a mention of the same entity, read as the labellers' copy, or when it links nothing where both wrote before or none. |
| Pronouns and pointers apart? | Yes. The plan sets a mark for each, so each is counted on its own. |

