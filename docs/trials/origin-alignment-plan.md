# Trial 27: pairing the sentences of two editions of Darwin's *Origin*

Written on 2 January 2027, before the rule existed and before any result was seen.

## Why

The Darwin case study compares whole chapters of 1859 and 1872. A rate can fall because Darwin rewrote old sentences, cut them, or added new ones. Chapter rates cannot tell these apart. To tell them apart, each 1859 sentence must be paired with its 1872 version, if it has one.

## The four groups

A sentence is what the rule engine reads as a sentence.

- **Kept**: a sentence of the other edition has the same words in the same order. Punctuation, capitals and hyphens may differ.
- **Rewritten**: it is not kept, but a sentence of the other edition says the same thing, in whole or in a clear part, and recognisably reuses its wording. A sentence split in two, or two joined in one, counts as rewritten.
- **Dropped** (1859 only): no 1872 sentence meets either test.
- **Added** (1872 only): no 1859 sentence meets either test.

Two sentences on the same topic that share only its terms are not a pair. The pair may stand in another chapter, because Darwin moved passages.

## The test

1. Cut-offs are set by looking at Chapters I and II only.
2. The rule is then fixed. From the other chapters, the Introduction and Chapter VII of 1872, 120 sentences are drawn at random with a fixed seed: 30 from each group the rule makes. Rewritten ones are drawn half from each edition.
3. The sheet shows each sentence in a shuffled order, with its neighbours and the closest sentences of the other edition, found by a different measure from the rule's. It does not show the rule's answer.
4. A language model (Claude) marks the sheet by the definitions above, before the answers are opened. No person has marked it. The same model wrote the rule, so this is a weaker test than a person's marking, and every report of it must say so.
5. Where pages of Bordalejo's Online Variorum can be read, the marks are checked against them.

## The pass marks

- Agreement on all 120 sentences: at least 90%.
- Agreement in each of the four groups the rule makes: at least 80% (24 of 30).
- Agreement on the 90 sentences the rule did not call kept: at least 85%. Kept sentences are nearly certain to be right, so the first mark alone would be too easy.

All three must be met. If any is missed, the split is not used in the article. The result is written up in `RESULTS.md` and the article keeps its caution about whole-chapter rates.

## What is asked of the groups, if the rule passes

Each question is answered for the 15 matched units, with Chapter VII of 1872 left out, and then again with it in.

1. **Personal voice (Claim 4).** Of the first-person words of 1859, how many were lost in rewritten sentences, and how many went with dropped ones? How many came in with added ones? Is the rate within rewritten pairs lower in 1872? Is the rate in added sentences lower than in the 1859 text?
2. **Flow (Claim 2).** Does a sentence share a content word with the one before it less often where the join is new (one or both of the two sentences were added) than where the join is old (the two stood together in 1859)?
3. **Length (Claim 1).** Are rewritten sentences shorter in 1872 than in 1859? How many were split? Are added sentences shorter than the 1859 text?
4. **Hedging (Claim 5).** Is the rate of hedges within rewritten pairs lower in 1872? Is the rate in added sentences lower than in the 1859 text?
5. **Nominalization (Claim 3) and aesthetic words (Claim 6).** The same two questions, to see whether the flat totals hide opposite shifts.

The tests are paired by chapter, since sentences in one chapter are not independent: a Wilcoxon signed-rank test on the 15 chapter differences, with Benjamini-Hochberg adjustment across all the tests made. Each total is also split into parts that add up to the whole change. Everything is repeated with the cut-off for "rewritten" set lower and higher, and a result that depends on the cut-off is reported as such.

## Second version, written on 2 January 2027 before the new rule was run on any new sentence

The first rule met its pass marks on a language model's marks. Then the author marked 29 of the sentences, and every disputed sentence was read again in its place in both editions. By the corrected marks the rule is right on 22 of the 30 sentences it calls dropped, and the pass mark is 24. So the first rule does not pass, and the groups it made are not to be used.

**What the new rule adds.** The 120 sentences of the first test and Chapters I and II are now used up: they may be read to build the rule, and no later figure may be taken from them as a test. Three things are added, each for a cause seen among the misses.

1. *Folded in.* A sentence with no partner may be joined to the partner of the sentence next to it, if it shares enough with the words there that its neighbour does not account for.
2. *Small gaps.* Where two paired sentences have at most two sentences between them in each edition, an unpaired sentence on each side needs less in common.
3. *Same chapter.* A pair that stands in the same chapter but out of place needs less in common than a pair in another chapter.

**The new test.** New sentences are drawn at random with a fixed seed from the same chapters as before, leaving out the 120 already used: 30 called kept, 30 rewritten, 30 dropped and 30 added. A further 20 are drawn from the pairs that only the new rule makes, to see whether those are right. That sample is reported by itself and has its own pass mark of 80% (16 of 20).

**How they are marked.** Each sentence is read in its place: the sentences around it, all the sentences of the other edition that stand between its paired neighbours and some beyond, and the five most similar sentences anywhere. The first sheet showed only the most similar sentences, and not even the neighbours that this plan had promised, and that is how misses were missed. A language model (Claude) marks them, the same that wrote the rule. The sheet does not show the rule's answer, but the layout can hint at it. So this test is weaker than a person's marking, and every report says so.

**Pass marks.** The same three as before, and the one for the new pairs. All four must be met, or the groups are taken out of the article.
