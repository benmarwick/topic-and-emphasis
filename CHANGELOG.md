# Changelog

## 0.64.3 (2027-01-02)

- **`r/ggtopicemphasis` 0.6.3: the other sources of the Darwin case study checked, and one of its word lists corrected.** 0.64.2 found that all three of the sources then checked had been misreported, so the rest were checked too.
- **Correction: the aesthetic words were not Jiménez-Pazos's words.** The article said that it used her list of 32 terms. It used a list of our own with the same length, which had *striking*, *grand*, *noble* and *charming* in it and left out *prodigious*, *attractive* and others. The counts are now of the 32 terms in Table 1 of her 2022 paper. We count 160 uses in 1859 and 236 in 1872, where she has 165 and 248, and 25 of the 32 terms agree in both editions.
  - The rate still does not rise significantly (10.8 to 12.4 per 10,000 words, p = 0.17; it was 12.8 to 14.3, p = 0.24).
  - **One finding is reversed.** These words do come after the main verb more often than the words of the same sentences do on average: 88% and 87%, against 80% and 79% (p = 0.017 and 0.003). The article had said that they do not.
  - `te_example("origin")` has new values in `aesthetics`, in `chapters` (`aesthetic_count`, `aesthetic_per_10000`) and in `alignment` (`aesthetic`). Nothing else in the tables changed but the engine's version number.
- **Corrections to what other authors are said to have said.**
  - **Disenchantment.** Jiménez-Pazos does not argue that the *Origin* resists disenchantment. She calls it disenchanted in the strict sense, because it explains without the supernatural, and finds its view of nature aesthetically enriched. The verdict is now "No loss; growth not significant".
  - **Nominalization.** Halliday studies only the book's last two paragraphs, and traces the pattern to Newton. He does not say that Darwin helped to form it, and he does not compare editions. The claim is now given as our own question, and its verdict goes from "Qualified" to "Not supported".
  - **The first person.** The claim that Darwin retreated from it is now credited to Bordalejo (2009), who makes it, and to the Darwin Correspondence Project. Beer is cited for what she says about nature as an agent. Kohn's article is about something else.
  - Da (2019) warns about word counts without context. She does not discuss base rates.
  - Sources that could not be read, or that do not bear on the claim, are no longer cited: Banks (2008), Campbell (1975, 1986), Depew (2008), Kohn (1989) and Levine (2011). Where only an abstract was read, the reference says so.
- **The rule engine and the page are the same, and no note went or came.**

## 0.64.2 (2027-01-02)

- **`r/ggtopicemphasis` 0.6.2: corrections to what the Darwin case study says other authors said.** Three of its sources had been cited without being read: Peckham (1959), Mayr (1964) and Vorzimmer (1970). The passages that matter have now been read in scans of the books, and several credits were wrong.
  - **Hedging.** Vorzimmer was cited for the view that the sixth edition is more hedged. He says the reverse: much of the hedging in the fifth edition was gone in the sixth (p. 246). Mayr is the one who says that it grew worse (p. xxiv), and the fall in hedges that we count runs against him. The article no longer credits Vorzimmer with an account of William Thomson, who is not in his index.
  - **Heavier sentences.** Neither Mayr nor Peckham says this. The nearest source is the publisher's text on the back cover of the facsimile that Mayr introduced, and the article now says so. Peckham says that Darwin kept trying to make his style clearer.
  - **Broken flow.** Neither Mayr nor Peckham says this either, and there was no "consensus" to support. The article now gives it as its own conjecture. The test of it is the same, and it still holds.
  - **Confirmed.** Peckham does count about 75 per cent of the sentences as rewritten, and the sixth edition as nearly a third longer (p. 9). His count of dropped sentences, nearly 325, is now given beside the limit on ours.
  - Hoquet (2013) is cited only for the two figures in its published summary. Hoquet (2018), which has not been read, is no longer cited. Barzun (1958) is new.
- **Not read in full.** The introduction to Peckham was read whole. Of Mayr's, pp. xxiii–xxvii were read, and the rest was searched for what it says on style and on revision. Of Vorzimmer, the pages on the fifth and sixth editions and part of the epilogue were read, and the rest was searched. The other sources of the article were not checked again.
- **No count, test or table changed.** The verdict on flow goes from "Supported and sharpened" to "Supported". The rule engine and the page are the same, and no note went or came.

## 0.64.1 (2027-01-02)

- **Correction to 0.64.0: the Darwin case study no longer says how many sentences Darwin dropped.** The author marked 29 of the test sentences and found matches that the pairing rule had missed. Every disputed sentence was then read in its place in both editions, the rule was revised, and it was tested again on 140 new sentences (`docs/trials/RESULTS.md`, trial 27).
  - The rule is right when it calls a sentence kept (30 of 30), rewritten (30 of 30) or added (28 of 30).
  - It is right on only 17 of the 30 that it had called dropped. So 0.64.0 was wrong to say that Darwin dropped 6% of his sentences, and that those were the most hedged. Both claims are gone.
  - The plan asked for all four groups to pass. The article uses the three that did, and says that this departs from the plan.
  - A language model made the final marks, the one that wrote the rule. No person has marked the second test.
- **The main findings stand.** About half of the fall in first-person words (51%) comes from Darwin's old text as he revised it, and half (49%) from new text. Hedges fell inside rewritten sentences in 13 of 15 units. New joins between sentences share a word less often than old ones in 12 of 14.
- **`r/ggtopicemphasis` 0.6.1.** In `te_example("origin")$alignment`, the group `"dropped"` is now `"unmatched"`: no counterpart was found, which does not mean that the sentence was cut. The revised rule pairs a few more sentences.
- **The rule engine and the page are the same, and no note went or came.**

## 0.64.0 (2027-01-02)

- **`r/ggtopicemphasis` 0.6.0: the Darwin case study now pairs the sentences of the two editions.** Each of the 3,814 sentences of 1859 and the 5,013 of 1872 is kept, rewritten, dropped or added. So the article can say where a change came from, which a rate for a whole chapter cannot.
  - **First person.** It fell in 15 of 15 matched units. Half of the fall (50%) comes from Darwin taking the first person out of old sentences as he revised them, and half (49%) from new text that uses it less. This replaces the caution in 0.63.2 that new text alone could explain up to 87% of it.
  - **Hedging.** Hedges fell inside rewritten sentences, in 13 of 15 units. The new sentences are hedged about as often as the 1859 text.
  - **Flow.** Two neighbours share a word 72% of the time where they also stood together in 1859, and 66% of the time where one or both have no counterpart there.
  - **Nominalizations and aesthetic words** show no significant change in old sentences or in new ones.
  - A new picture shows both books whole, one bar for each sentence, coloured by its group.
- **The pairing rule passed a written test before it was used** (`docs/trials/RESULTS.md`, trial 27): 115 of 120 sentences. A language model marked them, the one that wrote the rule, and no person has checked the marks.
- **Correction: section headings had been counted as sentences.** The 1872 source file puts most headings on lines of their own, and 74 of them were read as very short sentences. The 1859 file runs most of them into the text. Headings are now left out of both editions, and the chapter tables were built again.
  - Sentences are shorter in 11 of 15 units, not 13 (p = 0.025, was 0.005).
  - The rise in Flesch reading ease is no longer significant (p = 0.18, was 0.02).
  - Word-sharing between neighbours is still lower in 14 of 15 units (p = 0.002, was 0.001).
  - The verdict on heavier sentences goes from "Challenged" to "Not supported". How far the sentences got shorter depends on how they are paired, and the article says so.
- **New table: `te_example("origin")$alignment`**, one row for each sentence, with its group, its counterparts and its counts. `?te_example` describes it. `tests/origin_alignment.test.js` covers the rule, the marks and the table.
- **The rule engine and the page are the same, and no note went or came.**

## 0.63.2 (2027-01-02)

- **`r/ggtopicemphasis` 0.5.1: corrections to the Darwin case study** (`vignettes/articles/darwin.Rmd`), after a review of the scholarship on comparing editions.
  - **Liepman (1981) was cited for two things her abstract does not say.** She is no longer cited for broken flow or for rising hedging. Her abstract reports a more positive tone in the later editions, and the article now says so. Only the abstract has been read, and the reference says that too.
  - **The defence of the term natural selection is not an 1872 insertion.** Darwin added it in the third edition (1861). The eye passage's overview dates from the fourth (1866). Both dates are from the Online Variorum and are now given. The text analysed is still the 1872 wording.
  - **Chapter VII is new as a chapter, but not all of its text is.** Darwin's own list of additions says that its first part reworks portions of the old Chapter IV. The article and `?te_example` now say what `new_in_1872` means: no counterpart in 1859.
  - **Bordalejo's (2009) counts of change at each revision, and her six kinds of change, are in the introduction.** The figure that three-quarters of the sentences were rewritten is now credited to Peckham and Hoquet, not to her.
  - **The fall in first person comes with a caution.** The 15 matched units hold about 2,829 first-person words in 1859 and 2,755 in 1872, while the units grew by 17%. New text alone could account for up to 87% of the fall in the rate. The article no longer says in its abstract that Darwin retreated from the first person, and its limits say what whole-chapter rates cannot show.
- **No verdict, test or table changed.** The rule engine and the page are the same, and no note went or came.

## 0.63.1 (2026-12-29)

- **The revision receipt no longer counts an untouched sentence as rewritten.** It paired old and new sentences word by word, so a new sentence that began with "The" could be tied to the unchanged sentence after it. The receipt then said one sentence was rewritten and none was added. Whole sentences are now paired first, and only what is left is compared word by word.
  - A sentence that only changed its place was listed as one cut and one added. It is now listed as moved, and its notes no longer go with cut text.
  - The rule for a rewrite is the same: it must keep at least four in ten of the content words.
  - Tested on 2,400 made-up edits to passages of Darwin's *Origin* where the right counts are known. Adding a sentence: right in 287 of 300 before, 300 now. Moving one: 125 before, 300 now. Four edits at once: 288 before, 300 now. A new sentence beside a rewritten one: 271 before, 292 now. Deleting, rewriting, splitting and joining were right before and still are.
  - The 8 still wrong are new sentences that share a content word with the rewritten one beside them. They look the same as a sentence made into two.
  - The portfolio, the list of rewritten sentences and the buried verbs view use the same pairs. `tests/receipt.test.js` covers them.
- **A receipt copied from an earlier version can differ from one made now for the same two texts.** No note went or came.

## 0.63.0 (2026-12-29)

- **Action in verbs: a buried verbs view, off by default.** The button *Show the buried verbs*, above the text, draws this lens's notes another way. The verb inside each noun is in heavy ink and the ending of the noun in light ink ("**investigat**ion"). The verb that says little, such as "was carried out", is in light italics. Where the noun changes the verb, the verb is written beneath: "to decide" under "decision".
  - Only nouns with an open note are drawn this way. A noun that names a known thing is left alone, and so is one whose note has been checked.
  - The main verb is in heavy ink only in a sentence the writer has rewritten, and only when it says what happens. "Be", "have", light verbs, modals and verbs such as "seem" are left plain. A sentence that still stands as it was first given is never marked, nor is a new one put in beside it.
  - The view adds no note and changes none, and it leaves the revision receipt alone. It repeats the lens's mistakes: in Darwin's *Origin* it treats "Selection" and "Extinction" as buried verbs.
- **No note went or came.** The engine now records where the empty verb of each of these notes stands. On the built-in texts, the README and the Darwin passages (495 sentences) every note is the same (`tools/diff_engine.js`). `tests/buried.test.js` covers the view.

## 0.62.1 (2026-12-12)

- **Trial 26, failed: a late-interaction model does not see the late link well enough** (`docs/trials/RESULTS.md`). `mixedbread-ai/mxbai-edge-colbert-v0-17m` (17 million parameters, Apache-2.0), found in FastEmbed's list of models, compares two spans word by word. It ran on trial 1's rule with only the closeness changed.
  - On the second set it caught 4 of 7 late links, against a mark of 5. It met the other two marks: 1 false alarm in 7, and 5 of 6 unrelated sentences seen as fresh starts.
  - Those two marks rest on gaps of a few hundredths, because small words match in every sentence. The pair of words it would name as the link was two small words in 18 of 20 pairs.
  - The script gave trial 1's counts again with all-MiniLM-L6-v2, so it reads the cases as the page does.
  - Where the page divides each sentence is taken from the page (`tools/trials/late_link_spans.py`, `tools/trials/late_link_spans.json`). The scorer is `tools/trials/late_link_colbert.py`, and `tests/colbert_trial26.test.js` checks the table against `docs/trials/results-colbert-mxbai-edge-17m.json`.
- **Nothing in the page or the rule engine changed.** No note went or came.

## 0.62.0 (2026-12-09)

- **`r/ggtopicemphasis` 0.5.0: a FatFonts vignette.** `vignette("fatfonts")`, *FatFonts: numbers you can see*, is a new vignette, built by `R CMD check` and linked from the website's navigation bar and the README. It shows:
  - what a FatFont is, with the ink of each digit measured from its outlines;
  - the two readings of one picture, on a map of Maunga Whau from R's `volcano` data drawn as heights above a stated baseline;
  - the same table as digits, a heat map, digits over a heat map and FatFonts, with what Manteau, Nacenta and Mauderer (2017) and Han and Nacenta (2020) found;
  - open notes by lens in the 1859 chapter openings of Darwin's *Origin*, and why 1872 is not beside them;
  - R's `AirPassengers` at three levels;
  - change from 1859 to 1872 drawn as ink for size and colour for direction, flagged as untested;
  - a numeral histogram of sentence lengths, and why FatFont stem-and-leaf plots mislead;
  - the three faces; how to choose levels and a baseline;
  - the limits: no negatives, zero and missing both blank (shown on R's `airquality` ozone, with missing days marked), square cells, captions and alt text;
  - more ideas, and the credit the glyphs' licence asks for.

  Every number in its prose and alt text is computed. The plan it follows is `docs/fatfonts-vignette-plan.md`.
- **Nothing in the web page or the rule engine changed.** No note went or came.

## 0.61.0 (2026-12-09)

- **`r/ggtopicemphasis` 0.4.0: documentation with one entry point and one deep dive.**
  - **Get started** (`vignette("ggtopicemphasis")`) is now a short tutorial. It covers every picture once on Darwin's Introduction, the three ways to draw each picture (the whole plot, its layers, its data), drawing your own text with the CSV route run for real, and making a picture your own. It needs no statistics and no patchwork.
  - **The pictures in depth**, a new website article. For each picture it gives:
    - the question it asks;
    - a "how to read it" figure with labels on the marks;
    - the picture in light and dark;
    - the data behind it;
    - the picture rebuilt from its layers;
    - its options and its limits.

    It also covers the input tables, the page's style, putting pictures together, saving, drawing your own pictures from the data, FatFonts, and how the pictures are checked against the page. It replaces the gallery, whose address now redirects here.
  - **Case study: Darwin revises Darwin.** The former vignette and its statistical supplement are merged into one website article. It keeps its academic register and its tests, by the author's choice; `CLAUDE.md` records the exception. Every number in its abstract, prose and figure titles is now computed from the data, not typed.
  - **Help pages.**
    - `?te_tables` is new: the columns each picture reads, and how to get the tables from R, the command-line tool or Python.
    - `?te_example` now has its own page, with a description of every column of the five Darwin tables.
    - Every picture's page gains *Input*, *Limits* and *See also* sections, and examples of all three forms on the Darwin data.
    - The package page maps the pictures.
  - **README and website.** The README opens with a link ladder of Darwin's passage on the hive-bee's comb and a row of thumbnails, one per picture. `data-raw/figures.R` makes them, along with the 350 × 300 thumbnail for the ggplot2 extensions gallery. The website's reference index shows each picture's thumbnail and question.
  - **A fix in `te_ladder()`.** The mark for a sentence past 40 words is now drawn as two strokes, not the character "›", which the pdf device cannot draw. Each mark now stays in its own paragraph's panel; before, a ladder of several paragraphs showed every paragraph's marks in every panel.
  - **CI** now builds the package's website on every push, so an article that fails to run fails before it reaches `main`.
- **A correction to 0.60.0.** That entry and the documents of 0.60.0 described the reading check of Darwin's Introduction as hand-marked. A language model filled in the reference readings, and no person has checked them. The case study now says so. The author is marking the 95 sentences with the marking page in `tools/reading_check/`, and the counts will be replaced with those marks.
- **Plans** for the documentation (`docs/ggtopicemphasis-docs-plan.md`) and for a FatFonts vignette (`docs/fatfonts-vignette-plan.md`).
- **Nothing in the web page or the rule engine changed.** No note went or came.

## 0.60.0 (2026-12-09)

- **`r/ggtopicemphasis` 0.3.0: first vignette, Darwin example data, website articles and fonts option.**
  - **Darwin example data (`te_example("origin")`).** Bundles 33 public-domain passages (9,211 words, 271 sentences, 4,056 terms) from the first (1859, Project Gutenberg #1228) and sixth (1872, Project Gutenberg #2009) editions of Charles Darwin's *On the Origin of Species*: the full Introduction, the closing paragraph, and the first prose paragraph of every chapter (including the added 1872 Chapter VII on miscellaneous objections), built reproducibly by `r/ggtopicemphasis/data-raw/origin.R`.
  - **Reading check on Darwin's prose (`data-raw/origin_reading_check.csv`).** Hand-marked all 95 sentences of both Introductions before writing prose: the rule engine agreed on 81 of 95 main verbs (85.3%) and 82 of 95 subjects (86.3%).
  - **Vignette and pkgdown articles.** Added `vignettes/ggtopicemphasis.Rmd` ("Get started with ggtopicemphasis") plus two website-only articles (`vignettes/articles/darwin-revises-darwin.Rmd` and `vignettes/articles/gallery.Rmd`), with alt text on every figure and a colour-vision deficiency check on the palette.
  - **Fonts option and topic-grid fix.** `options(ggtopicemphasis.fonts = c(text = ..., ui = ..., mono = ...))` sets the three font roles across every picture with automatic fallback to generic families via `systemfonts`. Widened `te_topic_grid()`'s label-column margin so long terms fit cleanly at standard figure widths, and updated `man/te_portraits.Rd` to match `geom_portrait()`'s arguments.
  - **Faithfulness tests on Darwin passages.** Added `origin-1859-closing` and `origin-1859-ch01` (both containing sentences over 40 words) to `tools/page_pictures.js` and `tests/testthat/test-pictures.R`, testing the Link ladder's 40-word cap against the page's own geometry.
- **Nothing in the web page or the rule engine changed.**

## 0.59.0 (2026-12-09)

- **First vignette for `r/topicemphasis` (`vignettes/topicemphasis.Rmd`, "Get started with topicemphasis") and bundled `lay_summaries` data set.** Analyses 80 published research abstracts paired with their plain-language summaries (40 *eLife* digests written by editors with authors, 40 *PLOS Biology* and *PLOS Computational Biology* author summaries, 2013–2019, all under Creative Commons Attribution licences; credited in `?lay_summaries` and `inst/COPYRIGHTS`), alongside the page's published reference ranges (`inst/extdata/ranges.json`).
  - **Pre-registered predictions** (fixed in `docs/r-vignette-plan.md` before any text was read): borne out for Flesch reading ease (+34.6 eLife vs +9.3 PLOS), nominalizations in eLife (−26.3, and larger drop than PLOS) and first-person pronouns in eLife (−13.2, median 0); failed or reversed for words per sentence in eLife (+0.5, while PLOS fell −1.9), nominalizations in PLOS (−2.6, 95% CI crosses zero), passives in eLife (+7.0) and median words before the main verb in eLife (+1.5).
  - **The page's own pictures:** renders *Four portraits*, *Where the length sits*, *Topic grid*, *Whose story the draft tells* and *Link ladder* for `elife-34959` when `ggtopicemphasis` is installed.
- **pkgdown sites for both R packages.** `_pkgdown.yml` in `r/topicemphasis` and `r/ggtopicemphasis`, cross-linked and styled in the page's colours and type, built during the GitHub Pages `deploy` job into `/r/` and `/ggtopicemphasis/`. The `r` CI job now installs pandoc and `r/ggtopicemphasis` so `R CMD check` builds and verifies the vignette on every push.
- **Nothing in the web page or the rule engine changed.**

## 0.58.0 (2026-12-08)

- **Six of the page's pictures as ggplot2 layers, in `r/ggtopicemphasis` 0.2.0.** Each comes as a data function (`te_*_data()`), one or more layers (`geom_*()`), and a whole plot (`te_*()`) in the page's colours and type.
  - **Link ladder:** `te_ladder()`, `geom_rung()`, `geom_word_link()`.
  - **Where the length sits:** `te_verb_lines()`, `geom_verb_line()`.
  - **Four portraits of the draft:** `te_portraits()`, `geom_portrait()`, in ink at the page's four strengths.
  - **The draft as a line:** `te_draft_line()`, `geom_draft_line()`.
  - **The topic grid:** `te_topic_grid()`, `geom_topic_grid()`.
  - **Whose story the draft tells** and **What your sentences do:** `te_subjects()`, `te_verbs()`, `geom_word_mosaic()`. The page sets the weight of each word from 300 to 800. R draws two weights, so the upper half of that range is bold, and the count beside each word carries the number.
  - **The page's style:** `te_palette()`, `te_cutoffs`, `theme_te()`, and `te_example()`, a stand-in abstract and summary already analysed, so the help pages run without the API package.
- **New columns in the API's tables, for these pictures.** In `sentences`: `subject_key`, `subject_kind` (writer, pointer, pronoun, action or named), `verb_base`, `verb_kind` (be_have, reporting, light or other) and `verb_passive`, which are the groups the page's two mosaics use. In `terms`: `before_main_verb`, and `grid_rank`, the term's row in the page's topic grid. The lists come from `src/ui.js`, and `tests/geom_data.test.js` checks that they stay the same.
- **Tested against the page.** `tools/page_pictures.js` runs the page's own drawing code on the example pair, and the package's tests compare each data function with what it gives. `tests/geom_data.test.js` checks every colour, cut-off and line width in the package against `src/head.html` and `src/ui.js`. Each picture was also drawn in CI and compared by eye with the page's own drawing of the same text.
- **Nothing in the page or its rules changed.** On 52 texts, every row of `documents` and `notes` and every earlier column of `sentences` and `terms` is identical to 0.57.0. No note went or came. The shared cases gain the new columns.

## 0.57.0 (2026-12-08)

- **A companion R package, `r/ggtopicemphasis`, with its first layer: `geom_fatfont()`.** It draws FatFonts (Nacenta, Hinrichs & Carpendale 2012, <https://doi.org/10.1145/2254556.2254636>): numerals whose ink is in proportion to their value. A table of counts drawn this way reads as numbers up close and as a picture from a distance.
  - **The glyphs.** Cubica, Rotunda and Miguta are drawn from the designers' own outlines, downloaded from fatfonts.org under CC BY-SA 3.0. They are drawn as polygons, so no font is needed and every graphics device gives the same picture.
  - **Ink in proportion.** Each digit's ink is within 2.5% of d units. The next digit down sits in the slot the designers left for it, at a tenth of the area, so every numeral from 1 to 999 is within 5% of its value.
  - **Two typefaces left out.** Gracilia's downloaded digits are not in proportion. FatFont7 is a separate design with no licence stated.
  - **Licence and credit.** The adapted glyphs keep CC BY-SA 3.0 (`inst/COPYRIGHTS`, `data/README.md`). The package code is MIT.
  - **The rebuild script.** `tools/fatfont_glyphs.py` rebuilds the glyph tables from the downloads.
  - **Tests.** `tests/fatfont_glyphs.test.js` checks the glyphs and the licence in Node, and the package's own testthat tests check the layer in R. A new CI job checks the package and keeps a gallery of the three typefaces as an artifact.
- **Nothing in the page, the rules or the three tools changed.**

## 0.56.0 (2026-12-08)

- **A fourth table, `terms`: one row for each content word in each sentence.** For each word it gives its position, whether it stands in the opening or the close, where the same term last stands in the sentence before, and whether it was met earlier. These are the joins the page's Link ladder draws, and they are what the topic grid and the Paragraph ladder are made from. With `include_text = FALSE` or `--no-text`, the word and its stem are left out and every position stays. The command-line tool writes `terms.csv`, `te_analyse()` returns `$terms`, `te.analyse()` returns `.terms`, and the data package describes it with the key `doc_id`, `sentence_id`, `term_id`.
- **Five new columns in `sentences`.** `opening_start`, `opening_end`, `close_start` and `close_end` give the words of the topic and stress positions. `progression` gives where the opening comes from within its paragraph (Daneš 1974): constant, linear, return, named, pronoun or new.
- **Nothing else changed.** The engine is untouched. On 52 texts (the shared cases, a stand-in pair and 46 passages of the repository's documents), every row of `documents` and `notes` and every earlier column of `sentences` is identical to 0.55.0. No note went or came. `tests/api.test.js` checks that each word sits in its sentence and each join points at the same term in the sentence before. The shared cases gain the new table.
- **Why.** The plan for the R package's vignette (`docs/r-vignette-plan.md`) draws the page's own pictures as ggplot2 layers, and the Link ladder and the topic grid need this data.

## 0.55.0 (2026-12-04)

- **What the page has stored, and a button to remove it.** The Guide's section on the models now lists what this browser keeps for the two optional models, read from the browser each time the section opens: each model, kept or not, and its size (23.7 MB and 95.9 MB once both have been used). "Remove the stored models" deletes those files and nothing else. Only files under this page's own `model/` address are touched, since GitHub Pages serves many sites from one address and their storage is shared. A model already switched on stays in use until the tab is closed. The runtime and Harper sit in the browser's ordinary cache, which a page cannot clear, and the panel says so.
- **A slow device is asked, not left to stall.** After the meaning model reads its first sixteen sentences, it estimates how long the rest of the draft will take on this device. If the estimate is over 30 seconds, a working value of this page and not a published norm, it stops and says so in its box, which opens: how many sentences are left, the rate, and the time. The writer can read it anyway, switch the model off, or, where the browser has one, try the graphics processor. It asks once per visit. The rules are complete without the model, and no note changes. `tests/local_models.test.js` covers both, with a stand-in for the browser's storage.

## 0.54.3 (2026-12-03)

- **Trial 25: the meaning model judged on equal terms; all-MiniLM-L6-v2 stays** (`docs/trials/RESULTS.md`; plan in `docs/embedding-fair-trial-plan.md`). Stage 1 read eight candidates on trial 8's nine sets by rank. It gave trial 8's counts again for MiniLM and the five candidates read before. None of the three newer models, mdbr-leaf-mt, mxbai-embed-xsmall-v1 and granite-embedding-small-english-r2, met the marks. Stage 2 chose MiniLM's five lines by the same rule as the candidate's. bge-small-en-v1.5 then met every mark on trial 10's held-out cases, where trial 10 had failed it against MiniLM's hand-set lines. On the fresh set (`tools/trials/fair_cases.json`, written blind to its brief) it missed `MPARA`, `MPAIR` and `NLIMIN`, and its 16-bit WebGPU file still drifts by 0.1312, against a limit of 0.03. Nothing in the page changed. The runner reads a model whose files list a Dense module through its own `sentence_embedding` output (`tools/trials/fair_embed_trial.py`, and `--output` in `tools/trials/scale_trial.py`). `tests/fair_embed_trial25.test.js` checks the write-up's tables against the results files.

## 0.54.2 (2026-12-03)

- **Trial 24, a look afterwards: GPT-2 small, distilgpt2 and the Ettin decoders (17m, 32m, 68m) do no better.** Read with trial 24's method unchanged (`tools/trials/surprise_look.py`). None would have met the marks: the best of their 20 configurations reached 8 of 12 where the news comes early on one test set and 7 on the other, against a mark of 9. The test sets were already spent, so these counts are for the record. `tests/surprise_trial24.test.js` checks the table against `docs/trials/results-surprise-look.json`.

## 0.54.1 (2026-12-03)

- **Trial 24, failed: word surprise does not find the news of a sentence** (`docs/trials/RESULTS.md`; plan in `docs/surprise-model-plan.md`). Nine small Pythia models (14m, 31m and 70m, each at 2.1, 16.8 and 300 billion training tokens) gave each word its surprise, corrected for how the tokenizer marks the start of a word. The configuration chosen beforehand, on the choosing sets, landed on the planted news in 5 and 8 of 12 targets where the news comes early, on two test sets, against a mark of 9. Where the news comes last it landed in 8 and 10, against a mark of 10. No one of the 36 configurations reached 9 of 12 early on either set. The second test set, `news3`, was written blind to its brief and checked by rule (`tools/trials/news3_check.js`). Nothing reaches the page. The runner and its self-test are in `tools/trials/surprise_trial.py`, and `tests/surprise_trial.test.js` and `tests/surprise_trial24.test.js` cover it.

## 0.54.0 (2026-12-02)

- **Assignment links.** The Guide's page for instructors has a form that makes one link for an assignment: its name, what to do, the stages to review, and where the page opens. A student who opens the link sees the assignment at the top of the page, with each stage asked for marked once it is ticked. The link carries plain text only, cut to 80 and 300 characters, and it is kept in the student's browser and taken out of the address. "Remove the assignment" takes it off, and erasing the draft erases it. It changes no note and sets no score. `tests/assign.test.js` covers it.
- **The record to hand in.** The assignment carries a button that saves the revision portfolio as a web page to attach to the assignment, or copies it as text where saving is blocked. The portfolio now begins with the assignment and the stages asked for, each marked reviewed or not, in the web page, the Markdown and the JSON. In Before & after, "Save as a web page to hand in" is the first button.
- **Stage links.** A link ending in `#stage1` to `#stage4` opens the full view at that stage.

## 0.53.0 (2026-12-02)

- **Counts written in words are read as figures** (`docs/trials/RESULTS.md`, trial 23). The engine's new `countSpans` finds a count or a share written in words, such as "nine of the twelve", "two thirds", "twice as", "one in five" or "four in every hundred". It leaves a number word alone, as in "one objection" or "two sides". It feeds the evidence named in a sentence, which the Load map's "Evidence named" row now lights up and the "Wording against evidence" panel counts, and the grounds and warrant cues of the Claim tracer. On the built-in texts and 1,027 sentences of trial text, 20 sentences more count as naming evidence, each with a real count; no note went or came.
- **Claim tracer: the grounds cue reads an observation with no number**, such as "in our plots", "in a national survey" or "those with a mentor were more likely than". On a fourth set of 40 diagrams written without sight of the cues, it asked 6 of 6 grounds with no evidence and 0 of 34 with some. It missed one mark: 5 of 8 sound layouts drew a question, against at least 6. Those questions came from other cues, which the cue of 0.52.0 asks of the same layouts. The author shipped it, and the write-up records the miss. `tests/toulmin.test.js` covers it.

## 0.52.0 (2026-12-02)

- **Claim tracer: evidence in the grounds, and a rebuttal far from the claim** (`docs/toulmin-feedback-plan.md`; `docs/trials/RESULTS.md`, trial 22). The question about evidence in the grounds is now asked only when no grounds sentence names a figure, a source or an observation; one sentence with evidence is enough, and the green row says how many have it. With the meaning model on, a rebuttal far in meaning from the claim draws an observation that asks for no answer, at the lines trial 13 froze (0.24 for the 8-bit file, 0.26 for the 16-bit file); it is a working value of this page. Both were tested on a third set of 40 diagrams written without sight of the cues. The far-rebuttal flag met both marks (0 of 28 real rebuttals flagged, 37 of 40 swapped). The grounds change met two of three and missed one by one (4 of 34 diagrams with evidence asked, against at most 3, where the old cue asked 14); the author shipped it, and the write-up records the miss. The rebuttal's wording check is unchanged. `tests/toulmin.test.js` covers both.
- **Plans closed.** Route S of job 9, the decision model, is closed (`docs/decision-model-plan.md`): its best model met four of six marks at about 2 GB, and nothing is to be built. The SKILL-IR sheet for job 9 is set aside (`docs/trials/LABELLING.md`), since GUM's expert-labelled academic documents served as that job's natural test.

## 0.51.0 (2026-12-02)

- `docs/trials/LOCAL.md`: how to run the trials on a computer that can download the models, with what the runner does as it stands (`--nli-model`, `--embed-model`) and what is still to write. `model/trial/` is ignored by git. `CLAUDE.md` holds the project's working rules for Claude Code, and `tools/diff_engine.js` lists what a change to the rule engine does to the notes.
- **A long-window entailment model on trial** (`docs/trials/RESULTS.md`, trial 4). ModernBERT-base-nli read past 512 tokens and found support that has to be worked out from figures in 5 or 6 paragraphs of 8, where the shipped model found 1. It caught 2 or 3 of 8 contradictions in a long section and read some contradictions as support, so it failed its pass marks with each of three files of its weights. Nothing in the page changed. `tools/trials/nli_cases.py` records the verdict on each case.
- **Three more models on trial** (`docs/trials/RESULTS.md`, trials 5 to 7). EmbeddingGemma, at 13 times the size of the meaning model in use, marked 2 of 7 late links and saw none of 6 fresh starts, so it missed its marks. LettuceDetect met the mark set for it: it flagged all 8 restatements that changed a fact and no copy of the source. It also flagged 4 of 8 faithful rewordings, which were added to the cases before it was run, so it is not shipped. Qwen3-1.7B, limited to choosing a label, was right on 50% of 1,356 passages of school essays (PERSUADE 2.0), against 49% for always answering "claim", and did no better on research prose. Its file for WebGPU is 1.43 GB and had to be repacked before the page's library would load it. Nothing in the page changed.
- For the trials: `run_trials.py` can read a model's own sentence embedding with a prefix (`--embed-output`, `--embed-prefix`), choose the margin of trial 1 on the first set of pairs alone (`--margin-rule first-set`), and run trial 3 by itself. New scripts: `restate_trial.py` and `restate_page.py` (a restatement against its source, in Python and in the page) and `label_trial.py` (a generative model limited to a label, on WebGPU). The Toulmin plan now says what a search for labelled corpora found: none that labels warrant, backing and qualifier in English student or academic prose.
- **Should the page change its meaning model?** A plan (`docs/embedding-model-plan.md`) and its first run (`docs/trials/RESULTS.md`, trial 8). Seven models were set beside all-MiniLM-L6-v2 on nine sets of cases for the jobs the page gives it, against marks set before the run. Two met them: Qwen3-Embedding-0.6B (614 MB, 66 seconds for 200 sentences against 1.2) and bge-small-en-v1.5 (34 MB, 2.5 seconds). The cases are few and were written for the trial, and one set proved unable to tell models apart. No decision was taken and nothing in the page changed. New: `tools/trials/embed_trial.py` and `embed_cases.json`.
- **The fixed lines set again for bge-small-en-v1.5** (`docs/trials/RESULTS.md`, trial 10). With each of the page's lines chosen again on tuning cases, the 8-bit file counted 5 of 20 unrelated sentences as restating a source, where the shipped model counted none, and found 11 of 20 pairs of terms that name one thing, where the shipped model found 16. Its 16-bit file moved the page's check for WebGPU by 0.13, against a limit of 0.03. Not shipped: all-MiniLM-L6-v2 stays, and the choice about Qwen3-Embedding-0.6B is paused.
- A plan for feedback on a writer's Toulmin diagram: `docs/toulmin-feedback-plan.md`. Its first stage is built, and the next line says what it does.
- **Claim tracer: the Toulmin layout now compares and asks.** The writer places sentences in the parts of the layout, and the page says what fixed cues see in them: a figure, a source or an observation in the grounds; a general rule in the warrant; a word of condition, concession or objection in the rebuttal; and terms shared between the parts. Where the writer and the cues differ it asks a question, and takes a reason or “I checked this” as the answer. An empty warrant is prompted with “Since …?” and sentence frames from the optional phrase bank, and an empty rebuttal with “Unless …?”. What the cues saw and what the writer answered are in “Copy the layout as text”. Rules only: no model runs, and no note is made or changed. `tests/toulmin.test.js` covers it.
- **Those cues on diagrams they were not built on** (`docs/trials/RESULTS.md`, trial 11). On 34 diagrams written without sight of the cues, they found a warrant that is really evidence in 6 of 6 and a rebuttal with no answer in 4 of 4. They found grounds about the wrong thing in 0 of 6 and a rebuttal that restates the claim in 1 of 6, and they asked a question of 7 of 8 sound layouts. The checks that compare terms are the ones that miss. Nothing in the page changed. New: `tools/trials/toulmin_stage1_trial.js` and its cases.
- **Claim tracer: the checks that compare terms no longer ask, and the rebuttal has one question.** After trial 11, a warrant that shares no term with the grounds or the claim, and backing that shares none with the warrant, draw an observation that says so, says that it can happen in a sound layout, keeps its question and asks for no answer. The two questions about the wording of a rebuttal are one: “Does the rebuttal name a condition under which the claim fails, or restate the claim?”, asked when the rebuttal has no word of objection, doubt, exception or denial. A bare “if”, “when” or “where” is no longer taken for an exception. **This rework has not passed its test**, and the next line says how it did.
- **The reworked cues on a second set of diagrams** (`docs/trials/RESULTS.md`, trial 12). On 34 diagrams by another writer, written without sight of the cues, they met one mark of four. A rebuttal that restates the claim was asked about in 3 of 6, 4 of 28 real rebuttals were asked the same question, and none of the 8 sound layouts went without a question. Half of the questions came from a cue that was not changed: it asks when a grounds sentence names no figure, source or observation, and this writer placed two grounds sentences with no citation in every diagram. On the same diagrams the reworked cues asked 57 questions and the cues they replaced asked 101. The decision is the author's. New: a second set of cases with its brief, kept copies of the cue code that each trial ran (`tools/trials/toulmin_stage1_cues_trial11.js`, `toulmin_stage1_cues_trial12.js`), and `--cases`, `--diagrams` and `--cues` for the script, which no longer writes over a results file.
- **The meaning model on the Toulmin layout** (`docs/trials/RESULTS.md`, trial 13; stage 2 of the plan). Five ideas were tried with the shipped model, on constructed cases and on the two sets of diagrams: a bridge score for the warrant, the unplaced sentences nearest the grounds, a flag for a rebuttal far from the claim, and closeness as a sign of grounds on a neighbouring claim or of a restated rebuttal. Four missed a mark. The flag for a far rebuttal has not failed, and what it was seen to find is a rebuttal on another subject. Nothing of stage 2 is in the page. New: `tools/trials/toulmin_stage2_trial.py`, `toulmin_stage2_blind.py`, their cases and marks.
- **Claim tracer: guidance for a draft with no objection, and for an objection with no answer.** Three pieces, each working from what the writer placed and typed. None is a cue and none uses a model. The Argument board asks “What would a doubtful reader say, and where do you meet it?” once every paragraph is placed and none is placed as answering an objection; before, a paragraph that qualifies the claim hid the question. An empty Rebuttal box offers the sentences of a paragraph the writer placed as answering an objection, and sentence frames from the optional phrase bank for admitting a limitation (22, from categories 41 and 48), with a link to UEFAP’s page on evaluating other points of view for an objection in another reader’s voice. A rebuttal with no answer named lists the sentence after it first, and shows frames for conceding a point and answering it (14, from category 43), each with a Copy button, because the answer has to be a sentence of the draft. The cue code that trial 12 tested is unchanged. `tests/toulmin.test.js` covers it.
- A plan, paused after its first gate, for a language model that runs in the browser: `docs/local-llm-plan.md`. It ranks eight jobs by what each lens says it cannot do, holds the model to picks and labels that a rule can check, and sets the cases, the gates and the pass marks of the trial that would come before anything is shipped. Nothing in it changes the page.
- **Notes on coreference and decision models in that plan** (`docs/local-llm-plan.md`, added 1 December 2026). What a coreference model would add to the Topic grid and Old → new, and what it would not do; the published state of the art, with encoders still ahead of language models at the same size; what decision ("System One") models are, what has been measured of them, and how jobs 1, 2, 3, 6 and 8 would be put as options to one. A ninth job, who each sentence is about, is proposed with three routes and proposed marks. Nothing is run, no mark of jobs 1 to 8 moves, and the plan stays paused.
- **Cases and a sheet for job 9, who each sentence is about** (proposed in `docs/local-llm-plan.md`). Twelve held-out and four tuning paragraphs in `tools/trials/coref_cases.json`, each with two entities that fit the same pronoun and a planted pronoun that goes to one of them by meaning; the subject of the sentence before owns half of them. `tools/trials/coref_check_cases.js` checks the key by rule, and `tests/coref_cases.test.js` runs it; it found six faults in the first draft of the cases, all mended before any model saw them. `tools/trials/label_sheets_refs.py` draws a sheet of pronouns and pointers from the research corpus for two labellers and counts their agreement; how to label is in `docs/trials/LABELLING.md`. Nothing is drawn or run, and the page does not change.
- **An encoder made for coreference, on trial** (`docs/trials/RESULTS.md`, trial 14). F-coref linked 4 of 12 planted pronouns to their owner, against a mark of 9 and below the 6 of the rule "the subject of the sentence before"; where meaning and the subject before point different ways it was right in none of 6, and it joined 3 of 14 mentions made in other words to their entity. Not to be built. New: `tools/trials/coref_trial.py`, which runs F-coref, LingMess or Maverick and scores the clusters of any route. Two faults of its first scoring, found by reading the clusters, were mended and the run scored again; the write-up gives both counts. LingMess, the larger model of the same package (590 million parameters, 105 seconds for the 12 paragraphs on a processor), linked 5 of 12, again 0 of the 6 where meaning points away from the subject before, and joined 9 of 14 mentions made in other words.
- **A plan for route S of job 9, a decision model** (`docs/decision-model-plan.md`). A small Qwen3.5 model, fine-tuned to answer with one letter, is given the paragraph, one marked pronoun or pointer and the earlier phrases it could refer to, and the page reads the letters' probabilities from one pass. It sets a gate with no training, data whose licences allow the model to ship (GAP, WinoGrande, and the CC BY and CC BY-SA genres of GUM), three tests read once with marks set first (the 12 held-out paragraphs, 24 new ones, and the 18 academic documents of GUM, labelled by experts), and checks for silence, sameness and the browser. Nothing is built or run.
- **Route S, first step: the tests and the runner.** T2, 24 new paragraphs frozen before any training (`tools/trials/coref_cases_t2.json`), checked by rule. T3, 301 questions on every pronoun and pointer in GUM's 18 academic documents (`tools/trials/coref_t3_gum_academic.json`), kept as token numbers with no words. `tools/trials/decision_items.py` builds T3 and the training questions; `tools/trials/decision_trial.py` reads the letters' probabilities from one pass and scores T1, T2 and T3 against the plan's marks. `tests/decision.test.js` checks all three on made-up probabilities. No model has been run.
- **Gate 0 of route S, on trial** (`docs/trials/RESULTS.md`, trial 15). Qwen3.5 at 0.8, 2, 4 and 9 billion parameters, read from one pass with no training, each in the reading that did best on GAP's validation file. No model met a mark. Qwen3.5-9B was right on 10 of the 18 hard cases of T1 and T2 (the encoders: 1 and none), and on 69% of the pronouns and 63% of the pointers of GUM's academic writing, against 41% and 32% for the better rule. It fell one short of each mark for the hard cases, so by the plan's stop rule the cases get a second look before anything is trained. One, t2-22, is at fault. `coref_trial.py` now applies each case file's own mark.
- **A second reading of the 18 hard cases, and training for route S.** The second reading, by the cases' writer at the author's request, settled 16 and set aside t2-16 and t2-22, whose meaning does not decide the pronoun. T2 is now read on 22 cases, with its marks kept in shares (17 of 22, and 7 of 10 hard); both runners leave set-aside cases out, and the verdicts are in the case files. The author kept the ceiling at 9B and decided to go on to training. New: `tools/trials/decision_train.py` (LoRA on one answer letter, settings fixed in the file, the adapter kept by its result on development questions common to every mix); `decision_items.py train` writes `dev-common.jsonl` and can leave GUM out; `decision_trial.py --set file` reads such a file.
- **Route S, trained, on trial** (`docs/trials/RESULTS.md`, trial 16). Qwen3.5-0.8B was trained on three mixes, and GAP, WinoGrande and GUM's CC BY genres did best on the development questions (539 of 661, from 334); 2B was trained on that mix too (555). Read once on the held-out sets, both are level with the untrained 9B on GUM's academic writing. Trained 2B was right on 70% of the pronouns and 76% of the pointers, meeting the pointers' mark. On the 16 hard cases of T1 and T2 it was right on 4, where 9B was right on 9. No trained model meets the other marks, and nothing is built.
- **A line for silence, on trial** (`docs/trials/RESULTS.md`, trial 17; `tools/trials/decision_silence.py`). Chosen on development questions by a rule fixed beforehand (90 in 100 right, at least 100 shown), the line for trained 2B is 0.67. Applied to the saved test results, about 82 in 100 of what it shows on GUM's academic writing are right, against 90 where it was chosen, and it still answers 14 of the 16 hard cases, 3 of them right. Not to be built.
- **A plan for a link model** (`docs/link-model-plan.md`). A copy of the meaning model, trained with `sentence-transformers` on GUM's coreference chains, would be offered as a second model for the Old → new lens and the Topic grid alone, so that no other lens's fixed line has to be set again. In GUM's 18 academic documents, 35 of 433 measured joins open by naming the earlier thing in other words, and 89 are fresh starts: that is the room it has. Its training pairs (about 300 linked, from the CC BY genres), its settings, a stop rule on development documents, the proposed marks and the decisions for the author are set out. Nothing has been trained.
- **Route S with 4B, trained, on trial** (`docs/trials/RESULTS.md`, trial 18). Qwen3.5-4B, trained in bfloat16 on the same mix and settings as 0.8B and 2B, met four of the six marks and missed two narrowly: one hard case of T1 (3 of 6, against 4), and four of T3's linked pronouns (125 of 151, against 129). It was right on 20 of T2's 22 cases and 12 of the 16 hard cases, where the untrained 9B was right on 9 and trained 2B on 4. Its line for silence, chosen by trial 17's rule, is 0.50 and holds back almost nothing. It is not to be built. `tests/decision.test.js` checks the write-up against its files.
- **A rule with no model to hold back route S's answers, on trial** (`docs/trials/RESULTS.md`, trial 19; `tools/trials/decision_holdback.py`). Where two options that fit the pronoun are mentioned between the start of the sentence before and the pronoun, the answer would be held back. Fixed before it was applied, it had to remove wrong answers at twice the rate it hid right ones on GUM's development questions before T3 was read. It held back 136 of 207, and for trained 4B it removed 24 of 30 wrong answers and hid 112 of 177 right ones, so it failed and T3 was not read. The plan's claim that the rule matches the shape of a hard case is corrected.
- **The link model's data** (`tools/trials/link_pairs.py`, `tools/trials/link_h1_gum_academic.json`, `tests/link_model.test.js`). GUM's sentences are divided at the word its parse marks root, and each join is sorted into the plan's six kinds. The CC BY genres give 304 linked and 1,191 unlinked training pairs; the CC BY-SA genres, a second arm, 322 and 905. The pairs hold GUM's words and stay out of git. H1, every join of the 18 academic documents, is kept as names, numbers and kinds: 433 joins, of which 27 open by naming the earlier thing in other words and 85 are fresh starts. A first pass had missed TreeTagger's tags for proper nouns and verbs, and the plan's counts and proposed marks now follow the builder's. A made-up document checks each kind by rule.
- **The link model: decisions, marks, a reader and a trainer** (`docs/link-model-plan.md`, `tools/trials/link_trial.py`, `tools/trials/link_train.py`, `tools/trials/link_parity_dump.py`). The author decided that it is a second model for the link views alone, that the CC BY-SA genres may be trained on for a model that ships, and set the marks: on GUM's academic writing, at least 6 more of the openings linked in other words not read as a fresh start, no more than 4 fewer fresh starts and no more than 5 more of the joins that share a stem read as one; on trial 8's set 3, no more than one below 18 of 28. The reader is a copy in Python of the page's rule for reading a join by meaning. On the page's own vectors for trial 1's pairs it gives the page's kind for all 48 joins, and `tests/link_model.test.js` keeps it so. The page's close starts at the main verb, so the pair builder now divides sentences there too. The trainer and the steps for the trial computer are written. On the trial computer the start model met the page's self-check exactly, and the copy of the rule gave the page's kind for all 48 joins at full precision. After a run of two batches to check the setup, and before any training run, both arms were set to be read on the same development documents, those of all five genres (24 openings in other words and 35 fresh starts that the page reads), so that they can be compared.
- **The link model, trained, on trial** (`docs/trials/RESULTS.md`, trial 20). Two arms were trained on the trial computer, under a minute each. L1, on the CC BY genres, missed the stop rule on the development documents; L2, with the CC BY-SA genres too, met it and was read once on GUM's academic writing. It read 19 of 24 openings linked in other words as linked, one fewer than the shipped model, where the mark asked for 6 more, and the same 20 of 72 fresh starts as fresh. The mark could not have been met: the shipped model already reads 20 of the 24. Where the page fails on GUM is fresh starts, and training on the chains did not change that. The link model is not to be built, and the fourth mark and the export were not run.
- **A plan to test three small long-window entailment models** (`docs/entailment-ettin-plan.md`). A scan of Hugging Face on 2 December 2026 found three entailment models built on the Ettin encoders, of 17 and 32 million parameters with 8,192-token windows: EttinX-nli-xxs, EttinX-nli-xs and finecat-nli-v2-xs. The plan reads them on trial 2's cases with trial 2's marks, and on a second set of 8 claims frozen before any run, adds a mark for contradictions read as support (the fault trial 4 found), and keeps the smallest model that passes both sets. A third set of sentence pairs decides whether one could replace the shipped model. The marks are proposals for the author. Nothing has been run.
- **The entailment plan: decisions, Sets B and C, and the tools** (`docs/entailment-ettin-plan.md`, `tools/trials/nli_cases_b.json`, `tools/trials/nli_check_cases.js`, `tools/trials/export_nli.py`, `tests/entailment.test.js`). The author set the marks, decided that a model that passes is a second model and the default for the check it does better than the shipped model, and asked for finecat to be tested first. Set B, eight new claims with their paragraphs and method text of their own, and Set C, thirty sentence pairs, were written and checked by rule before any model read them. `nli_cases.py` gains `--cases`, `--pairs`, the count of contradictions read as support, and the marks. The export script makes the page's files and checks them against the model in PyTorch. The new model becomes the default for sentence pairs too only if it is right on at least 3 more of Set C's 30 pairs than the shipped model, this plan's own working value.
- **Three small long-window entailment models, on trial** (`docs/trials/RESULTS.md`, trial 21). finecat-nli-v2-xs, EttinX-nli-xs and EttinX-nli-xxs were exported on the trial computer, each full-precision file matching the model in PyTorch, and read in the page on trial 2's cases and on Set B. None met the marks at either precision. On a whole paragraph they found 1 to 4 supports and 1 to 4 contradictions of 8; the two EttinX models read every long section as support, the unrelated ones too, and finecat read 7 of Set B's 8 contradicting sections as support. On single sentences they were right on 24 to 27 of 30 pairs, against 28 for the shipped model. None is to be built, and nothing in the page is changed. The shipped model's readings of Set A, Set B and Set C are kept as the baseline.
- **The first gate of that plan, on constructed cases** (`docs/trials/RESULTS.md`, trial 9). A strong model served on the trial computer was asked only to pick. The links that the rules cannot see and the point of a paragraph met their marks: 13 of 15 late links placed after the verb with no false alarm, and the planted point in 12 of 12 paragraphs. The news of a sentence missed one mark on its first set (8 of 12 where the news comes last), whose cases were at fault, and met both marks on a second set (12 and 11 of 12), so it stays open. New: `tools/trials/run_llm_trials.py`, the cases in `tools/trials/llm_cases.json` and the prompts in `tools/trials/prompts/`. The natural sets, which decide, need two people to label them: `tools/trials/label_sheets.py` draws the sheets and counts the agreement, and `docs/trials/LABELLING.md` says how to label and what is still to settle. Nothing in the page changed.
- **The Guide: jump bar, seven short sections, full workbench and researcher coverage, and live counts.** A jump bar below the Guide search box links to every overview section and lens group. “How the page works” (`#guide-how`) splits its single 4,471-word block into seven focused cards (`#guide-start` to `#guide-phrases`), adds tables for all seven workbench tabs and keyboard shortcuts, adds `#guide-researchers` for the command-line tool, R and Python packages, and MCP server, and lists every non-picture panel and secondary research measure on each lens card. `build.py` and `syncAppNums()` compute word-list, test, tool and model-file counts from disk instead of fixed numbers, and `mcp/guide.json` and `tests/guide.test.js` cover the changes.
- **Figures are counted once and never typed.** Every figure the page states about itself and its data now comes from one function of the build (`figures()` in `build.py`), counted from the files: the sizes of the word lists and optional data, the passages of the validation, and what each optional download fetches. `src/body.html` asks for a figure as `{{fig:key}}` and the build fills it in; `src/ui.js` reads one with `fig()` or `figN()`, and the size of an optional file with `figSize()`, from the path its loader fetches. No call has a typed fallback. `tools/sync_figures.js` holds the README to the same figures (`--write` puts them in), checks `mcp/guide.json`, and fails on a figure typed by hand in `src/` (by its value, or as a number in front of a unit phrase), on a figure or a file the build does not count, and on a figure that begins a sentence. `tests/figures.test.js` runs it and shows that each check catches its fault. Numbers below ten are written as words and larger ones as numerals, with a numeral always in front of a unit, after APA Style (`numWord()`). A download size is now the sum of the files the browser fetches, in whole MB of a million bytes, so some figures changed: the meaning model is 24 MB on the processor or 46 MB on the graphics processor, with 23 MB for the program that runs it, the entailment model 96 MB with its tokenizer, the word norms 10 MB, Harper 21 MB, and the small lists a few KB either way. `tools/fetched_files.py` lists those files again from the page's own requests. The validation's passages read 4,721 everywhere, where two sentences of the page said 4,724, and some twenty counts of list sizes that were typed into lens text and tooltips are now read from the build. Taken out, so that they cannot go stale: the count of sources and of those with a DOI or a link (README), the count of test scripts and of the server's tools (information box, Guide), and the count of lenses the meaning model serves (footer, README).
- **Old → new, by meaning: what it finds on published writing.** The picture's note on its limits now gives what trial 20 found on GUM's academic documents: it finds five in six openings that take up the sentence before in other words, but only one fresh start in four, because a new opening is often still on the same subject. The figures from constructed pairs are gone from the page; they stay in the trials. No note or count changes.

## 0.50.0 (2026-11-29)

- **Beside other writing.** Fourteen counts of the draft are each drawn as a dot on a line: the thin line covers nine in ten of 828 student papers that earned an A (the Michigan Corpus of Upper-level Student Papers, 2009), the heavy line the middle half, with a gap at the median. The Overview has all fourteen, for all papers, for final-year undergraduates or graduates, or for one of 17 disciplines; eight lenses show the one to four lines that bear on them (Voice, Action in verbs, Dense phrases, Hedging, Vocabulary level, Clutter, Signal phrases, Length & rhythm). The papers were counted for the features of Biber (1988) by Brown and Reinhart; the page counts the draft by the same definitions without a tagger, and each count was kept only if it tracked the table on 170 of the same papers (r from .93 to 1.00, means within 4%). Adjectives, adverbs and three other counts failed that check and are not shown. Words in a sentence and Flesch reading ease are set beside the abstracts of 234,978 journal articles (Plavén-Sigray et al. 2017). The card says that a line is what those writers did and is not a target, and warns when a draft is too short for a rate to mean much. Counts only: no note, no change to the receipt.
- **Limits of Simplified Technical English as upright marks.** On the same lines: 20 and 25 words in a sentence, three nouns in a cluster, six sentences in a paragraph (ASD-STE100, Issue 9, 2025), with a fine tick for each sentence or paragraph and a dot on the largest. The text says what the standard is for and that academic prose passes these limits often.
- ***The Writer's Diet*** (Sword 2016) is cited where its five checks are counted: forms of “be” and nominalizations in Action in verbs, prepositions in Dense phrases, “it” and “there” in Clutter, and the first group of lines in the Overview. Adjectives and adverbs are named as the check the page cannot count reliably.
- **Where the length sits** (Load map). Each sentence is a line set on its main verb: words before the verb to the left, the rest to the right, 12 or more before the verb in rose. The card counts the long sentences that carry their length after the verb and those that make the reader wait, and gives the middle sentence of each section. The note on a sentence of more than 35 words now says which kind it is.
- **Pointer ledger** (Old → new). Each sentence that opens with “this”, “it”, “they” or “such”, whether a noun follows, and the nouns in the sentence before that agree with it in number, one dot for each. By rules, with no model. No note.
- **Words set against the size of an effect** (Statistics reporting; these are new notes). “Strongly related” beside r = .21, “a large effect” beside d = 0.25, and “weak” beside r = .62 each raise a question, with the conventions of Cohen (1988) and the caution of Funder and Ozer (2019) that they are rough. A causal verb in a sentence that reports a correlation raises one too, unless the sentence is hedged or names an experiment.
- **List words read by position.** Hedging no longer counts the month of May, “appears in Table 2”, “rather than” or “as soon as possible” as hedges; “however large” is no longer a contrast; “In the first study” and “The first study recruited” are no longer claims to be first. On 5,608 sentences of published prose and the page's examples, five hedge notes went, each on a list word in one of those uses, two more went from “stacked” to “double”, and nothing else changed. Metadiscourse by kind now shows, for each of Hyland's ten kinds, the uses that guide the reader and the uses set aside as content (“First, we …” against “the first study”; “about 300” against “about the policy”; “Consider the case” against “we consider”).
- **Slot graph in the third hint.** For a bare “this”, a stock phrase, or a paragraph joined only by a connective, the hint draws the writer's own words on either side and, between them, the words that could fill the place, joined by fine curves that end in dots: nouns from the sentence before and nouns the draft already uses for an idea, shorter equivalents, or connectives of the same kind sized by how often the draft uses them. After the WordGraph of Riehmann et al. (2011). It shows candidates and writes nothing.
- **Paragraph closes against their openings** (Clutter, with the meaning model): the last sentence of each paragraph against its first, as bars, with the pairs that are close listed and, when the entailment model is loaded, labelled.
- **For researchers: a command-line tool, an R package and a Python package.** `topic-emphasis analyse essays/ --out results/` writes three tidy tables (documents, sentences, notes) as CSV with a Frictionless `datapackage.json`, or as JSON Lines, or the notes as SARIF 2.1.0. `te_analyse()` in R and `te.analyse()` in Python return the same tables as data frames. All three run one JavaScript file built from the page's own engine, so they give the same rows, and one set of shared cases is the expected output for all three test suites. The bundle writes Unicode classes out as ranges, so that it also runs in the V8 engine inside R, which has no Unicode property tables; on 5,905 sentences it gave the same output as the page's own engine. Every document row carries the engine version and a SHA-256 of its text; `--no-text` leaves the words of the corpus out. 1,000 texts of 500 words took 13 seconds. See `docs/researchers.md`, the plan in `docs/researcher-tools-plan.md`, and runnable examples in `docs/examples`. Continuous integration now also tests the tool on two versions of Node, the Python package on two versions of Python with both of its engines, and the R package with `R CMD check`.
- **Trials of the models, with the results written down** (`docs/trials/RESULTS.md`). A mark for a link that arrives after the verb was built, caught one case in seven on pairs it had not been tuned on, and was taken out. The entailment model recognised support that has to be worked out from figures in one paragraph of eight, and sees nothing past 512 tokens, so no check of a claim against a section was built on it. Neither model can label what a sentence of an abstract is doing (37% and 42%, against 20% by chance). The harness and pass marks are in `tools/trials` for the models that could not be downloaded here.
- A plan, not yet built, for feedback on a writer's Toulmin diagram: `docs/toulmin-feedback-plan.md`.
- Sources: 205, 88 with a DOI. New: Sword (2016), the Michigan corpus (2009), Biber (1988), Brown and Reinhart's two packages, ASD-STE100, Cohen (1988), Funder and Ozer (2019), Riehmann et al. (2011).
- The counts in “Beside other writing” and in the researcher tables keep accented letters whole: “café” is one word.

## 0.49.0 (2026-11-29)

- Links that open a lens, a card or the Guide. `#lens-` and the name of a lens in small letters with hyphens opens that lens (`#lens-old-new`, `#lens-length-rhythm`); the name of a card after it opens the lens at that card (`#lens-old-new-link-ladder`), and the name of a view does the same in Meaning views (`#lens-meaning-views-map`). `#guide` opens the Guide, and `#guide-` with the name of a lens opens the Guide at that lens; `#guide-teach` is the page for instructors. A reader who has a draft in the page keeps it. A reader with no draft of their own gets the Guide's example, the short paper on rent caps, so that the card shows what the README's picture of it shows. Such a link does not start the tutorial and does not count as having seen it. The page for instructors lists the new forms.
- README: the line under each picture in the gallery opens its lens at that card, every lens named in the Feature Reference opens that lens, each view of the meaning model opens that view, and every mention of the Guide opens the Guide: 73 links in all. `tests/readme.test.js` checks that each names a lens that exists and that no mention of the Guide is left bare.
- README: the animation of the tutorial opens on a title card for 3.5 seconds (“Tutorial · starts here”), so that a reader who arrives in the middle of the loop can tell where it begins.
- Sources: “Repetition, drawn” is an arc diagram and now credits Wattenberg (2002), and the Topics streamgraph credits Byron & Wattenberg (2008); neither was credited before. The Word Tree reference has its DOI. The list now has 196 sources, 85 with a DOI.
- None of this changes a note or the receipt.

## 0.48.0 (2026-11-27)

- Rules, main verb: a base-form verb just before a clause opened by “what”, “how” or “why” was passed over, and the verb inside that clause was taken as the main verb. “Rent caps limit what landlords may charge” was read with “landlords” as subject and “may” as verb; it is now “caps limit”. “Helps explain why” is read as “helps”. On 5,608 sentences (the page's examples, the readability passages, and 5,514 sentences of published academic prose) four readings changed, each to the right verb, and five notes went, each a false one: three “Noun stack” notes that had taken the verb for a noun, and two notes on a wait for the verb that was not there. No note was added. Eight cases join the main-verb probe, which stands at 38 of 38.
- Meaning views, Map: the dots are grey, as in the page's other plots, and turn rose under the pointer. They were violet, the colour of everything from the meaning model, or four colours by paragraph when no claim was written. Closeness to the claim is now the shade of grey, from faint to strong; with no claim every dot is one grey, and the paragraph is in the tooltip.
- README: the “Added in” sections are gone, and this changelog is the only history. The 80 links to sources that those sections carried and this file did not are now listed under the release each belonged to.
- README, Feature Reference: brought up to date. All 33 lenses are in the tables, with new rows for Overview, Load map, Guide, Meaning views, Before & after and Practice, and a column for the counts and pictures each lens carries above the text. New sections list the optional data and models, and the entailment model. “Working on a draft” gains simple view, the tutorial, opening a file, hints, what is already working, the focus timer and the page for instructors.
- README gallery: Trunk view takes the place of Skeleton read, the Link ladder that of the Paragraph ladder, the typographic view of the parts of each sentence that of the view by word rarity, and Outline with proportions that of Cadence without the words. The figures in three alternative texts follow the corrected rule.
- Guide: its 21 pictures were taken again.

## 0.47.0 (2026-11-27)

- Meaning views, Map: the first time the Map is shown, by choosing its tab or by opening the lens with the Map already chosen, the dots come in one at a time in the order of the sentences. The line of reading order is drawn one join at a time, and each dot appears as the line reaches it. A step is 260 ms, or less for a long draft so that the whole drawing takes no more than about eight seconds; the 24 sentences of the Guide's example take about six. A render that falls inside the drawing picks it up where it would be by then, so typing does not restart it, and a later render does not replay it. “Still pictures” and a device's reduce-motion setting show the whole map at once.
- Map: every dot has a thin white halo (the sheet's own colour in the dark theme, where white would glare), so that overlapping dots and the line can be told apart. To make the halo clean, a dot's closeness to the claim is now a mix of violet and the sheet's colour, not a transparent violet, so one dot no longer shows through another.
- Cadence without the words: a citation in brackets was not counted or drawn, so a draft with eight citations read “0 pairs of brackets”. Each is now drawn as an empty pair and counted.
- Topics: “1 sentences” reads “1 sentence”.
- README gallery: sixteen pictures in four rows of four. The Quilt gives way to the Topics streamgraph, and four are added: the typographic view that sets each word heavier the rarer it is, and Cadence without the words (both after Brath 2020); the sparklines of the Research profile and the slopegraph of Open notes by stage (both after Tufte). Each new picture has an alternative text of 600 characters or more.
- The pictures of the gallery, the 21 of the Guide and the animation of the tutorial are now taken with the page's own typefaces installed (Newsreader, IBM Plex Sans, IBM Plex Mono). Before, they were taken on a machine that could not reach Google Fonts and fell back to other faces, which gave the typographic views two weights instead of five.
- None of this changes a note or the receipt.

## 0.46.3 (2026-11-27)

- README: a Gallery of twelve pictures in four rows of three: Skeleton read, Topic grid, Paragraph ladder; Where the load falls, Abstraction heatmap, Abstract or concrete, calm or charged; Toulmin layout, Hedges against boosters, The draft as a line; Where each rewritten sentence started, and the Quilt and the Map of the meaning views. Each is captured from the real page at three times the screen's resolution, trimmed to what is drawn and set on a canvas of 1600 x 1200, and each has an alternative text of 460 to 880 characters that gives the values in the picture. `tools/make_gallery.py` makes them (`docs/gallery/`).
- Three of the twelve use the Guide's example after a change, and the README says which: four confident words added for Hedges against boosters, and five sentences rewritten for the two pictures of a revision.
- README: the animation of the tutorial holds every step for at least 3.2 seconds, and steps with a task for 4 seconds. It was 1.75 to 2.4 seconds. The animation now runs for 96 seconds; the file is 2.5 MB, as before.
- A new test, `tests/readme.test.js`: the gallery is four rows of three, every picture exists at the stated size, no two alternative texts are the same or shorter than 300 characters, and no step of the animation is shorter than three seconds.
- The page itself is unchanged apart from its version number.

## 0.46.2 (2026-11-27)

- Every card above the text now has one format: a tinted ground, a rule down the left edge and the same padding. An audit of all the lenses on the example draft found two formats before the change, with 34 cards as bare text and 75 as tinted cards; “Wording against evidence” was one of the bare ones. After it, all 109 share one. The stage notices keep their own smaller format, on purpose.
- Load map: “Abstract or concrete, calm or charged” is now a view of “Structure and vocabulary”, chosen from the same row as lexical density, long words, the wait for the verb and word age. The heatmap card links to it. It appears once the word norms are loaded, and offers to load the ratings of arousal if they are missing.
- Hedging: “Hedges against boosters” was not drawn for a draft with no headings and one paragraph, which includes the built-in example. Such a draft is now split into runs of sentences. If the draft has no hedge and no booster from the lists, the card says so. On a phone the two headings above the bars were cut off at the edges; they are shorter there now.
- Wording: the row in “Plainer words” reads “Words per sentence”, not “Words a sentence”, and two strip labels in Load map follow.
- Guide: the 21 pictures were taken again in the new card format.
- None of this changes a note or the receipt.

## 0.46.1 (2026-11-27)

- Fixed: the four pictures of 0.46.0 were not on the public site. The tests passed but the step that publishes to GitHub Pages failed on that commit, so the site stayed at 0.45.0. The workflow now tries that step a second time.
- The abstraction heatmap now sits second in the Load map, and “Hedges against boosters” first in Hedging. Both were under the folded panels, several screens down.
- Hints: the last hint draws on lists the writer has loaded. With the plain-language pairs loaded it names the plainer word (Clutter, Vague & worn words, Vocabulary level, Length & rhythm) or the verb a phrase hides (Action in verbs, Dense phrases). With the shell nouns loaded, a “This what?” note lists the nouns the draft already uses to stand for an idea. Nothing is added when no list is loaded, and no note changes.

## 0.46.0 (2026-11-27)

- Load map: “Abstraction heatmap · optional data”. With the word norms loaded, every sentence is a block, a row for each paragraph, as wide as the sentence is long and darker the more concrete its content words (Brysbaert et al. 2014). The mean rating is written in each block that has room. The shading runs from the most abstract sentence of the draft to the most concrete. Under it: the five most abstract and most concrete sentences, and the most abstract stretch of three.
- One press adds concreteness ratings for 61,758 expressions of two words or more (Muraki et al. 2022, CC BY 4.0, `data/norms/`), so that an expression is rated whole and not word by word.
- Load map: “Abstract or concrete, calm or charged”. Each sentence is a dot, placed by the mean concreteness of its words across and their mean arousal up (Warriner et al. 2013). The axes run only as far as the data, with the lowest, middle and highest values written on each; dashed lines cross at the middle sentence. The sentences in the abstract and charged corner are listed.
- Hedging: “Hedges against boosters”, by section where Section context has found sections, otherwise by paragraph. Hedges are bars to the left and boosters bars to the right, in every 100 words on one scale, each with its value. It uses the page's own two lists, so nothing is loaded. Parts where boosters outnumber hedges are named.
- Clutter, with the plain-language pairs loaded: “If every plainer word were used”. Five small charts join each reading figure of the draft as it stands to the figure for a copy with every plainer word put in: words, words a sentence, Flesch reading ease, Flesch–Kincaid grade and long words. The draft is not changed.
- Every mark in the four pictures has a tooltip and can be reached by keyboard, each picture has a text alternative and a line saying how to read it, values are written on the marks, and nothing depends on colour alone. `tests/pictures.test.js`.
- Each has been run on one constructed draft only.
- Sources linked from the README when it described this release: [Muraki et al. (2022)](https://osf.io/ksypa/).

## 0.45.0 (2026-11-27)

- Hedging, “Metadiscourse by kind”: the starter set of 106 cues is replaced by 478 items from the appendix to Hyland (2005), in his ten categories, read from the book by script (strings and category names only). The CorpusMind file and its AGPL licence are gone from the repository. An item is matched whole and by form, with no wildcard: a bracketed word is optional and a lone “x” stands for one word. The panel says that Hyland checked each item in context by hand and the page cannot.
- Clutter, “Plainer words · optional data”: 332 words and phrases with a plainer substitute, from the United States government's plain-language guidelines (CC0), by way of vale-cli/PlainLanguage (MIT). Action in verbs, “Hidden verbs · optional data”: 148 phrases that hide a verb, with the verb. Both list what is in the draft, with the sentences.
- Signal phrases, “Connectives by sense · optional data”: the 142 connectives of en_dimlex (Das et al. 2018; CC BY-NC-SA 4.0, kept apart), counted per 1,000 words under comparison, contingency, expansion and time, by section where sections were found. Eight of them that are more often prepositions or join two words (“with”, “as”, “and” and others) are set aside and listed under the table. That choice is this page's.
- Old → new, “Pointing back with a noun · optional data”: 959 shell nouns (ycd2016/shellnouns; no licence stated). Counts the sentences that open with “this” or “these” and a shell noun against those that open with a bare “this” and a verb.
- All five load at a press, are counts only, make no note and leave the receipt unchanged. Tests cover each file.
- Not done from the plan: the two-word expressions in the concreteness norms, and irregular participles for Voice. The second would change which passives are found, and so the notes.
- Sources linked from the README when it described this release: [en_dimlex](https://github.com/discourse-lab/en_dimlex).

## 0.44.0 (2026-11-26)

- Claim strength: “Charged words · optional data”. One press loads the ratings of valence, arousal and dominance for 13,915 words (Warriner, Kuperman & Brysbaert 2013), kept in `data/norms/`. The panel counts the words of the draft rated as strongly pleasant, unpleasant or arousing, lists them with their ratings, names the sentences with two or more, and gives the rate by section where Section context has found sections. A word is charged when its valence is in the lowest or highest 4% of the list, or its arousal in the highest 4%; the share is a working value. A capitalised word inside a sentence is taken for a name and left out.
- The same panel can read a copy of the NRC VAD Lexicon v2 (Mohammad 2025) that the reader chooses from their own device. Its terms forbid redistribution, so the lexicon is not in the page or the repository, and a test fails if a file of it is added. The copy is read in the browser and forgotten when the page closes. It adds scores for expressions of more than one word. The credit its terms ask for is shown in the panel and in the About box.
- Hedging: “Metadiscourse by kind · optional data”. One press loads a starter set of 106 cues sorted under the ten categories of Hyland (2005), read from the open-source project CorpusMind and kept apart in `data/lists/` under the GNU AGPL 3. A table gives each kind in every 1,000 words, by section where sections were found, with the cues most used. The cues are not Hyland's own list, so the figures cannot be set beside published ones.
- Both panels are counts only: no note is made and the receipt does not change. `tests/vad.test.js`.
- Not confirmed: the licence the authors gave the Warriner norms (one catalogue lists CC BY 4.0), and the values were read from a third-party copy and not checked against the authors' file.
- Sources linked from the README when it described this release: [Warriner et al. 2013](https://doi.org/10.3758/s13428-012-0314-x) · [Mohammad 2025](https://arxiv.org/abs/2503.23547).

## 0.43.0 (2026-11-26)

- Section context, a new lens (annotate only). It finds the Abstract, Introduction, Literature review, Methods, Results and Discussion from the headings, and each can be corrected; a draft with no headings can be named as an excerpt of one section. It shows a table of counts for each section (sentences with a passive, first person, past tense, hedges and boosters per 100 words, author-first against bracketed citations), a panel on whether an introduction or review joins its sources or lists them, and a panel on the abstract. Notes whose advice depends on the section carry a line that says so: Voice in every section, Hedging in Methods, Results and Discussion, Claim strength in Results and the Abstract, the “source after source” note in an Introduction or Literature review, and Stress position in the Abstract. No note is added, removed or settled, so the receipt is unchanged; a test holds the rule engine free of any reference to sections. The lens is not in the simple view.
- What was checked for it: the figures of Millar et al. (2013) and Leong (2014) against their abstracts, and the scope of Martínez (2001). Other expectations are worded as questions and cite Swales (1990) and Gopen and Swan (1990).
- Reverse outline, paragraphs in another order: with the meaning model on, each join also shows how close in meaning the two paragraphs are, and a line gives the mean for the trial order and for the draft. It is the figure Meaning views, Reorder uses. With the model off the panel is as before, and says what the model would add.
- Guide: “For instructors, on one page”: what the page is, a 20-minute first session, links to share, what to look at afterwards, why it is built this way, and limits.
- Links that open the page set up: `#step1`, `#step2` and `#step3` open the simple view with that step as the goal, and `#tutorial` starts the tutorial.
- Meaning views, Map: the numbers in the dots are larger (15.5 against 11.5), and the dots are larger to hold them.
- `tests/sections.test.js`.

## 0.42.0 (2026-11-26)

- Hints, in both views. A note shows its question and what the rule saw. The advice comes when asked for, in up to three steps: where to look (with the marked words pulsing), what kind of change, and one way to do it (the note's own suggestion, with an invented example where there is one). No hint writes the new sentence. The third is the note's own suggestion, which for some notes names a replacement word, and a one-tap “Preview” stays where a note already had one. The second hint opens after an edit or after 20 seconds, and after two edits that leave a note open the button reads “Stuck? Take a hint”. Both numbers are working values. Asking costs nothing, and the workbench says “Resolved without a hint”. “Show all the advice at once” puts every note back to its full form, and the choice is remembered. Fifteen lenses have a written first hint and thirteen a second; the others fall back on the note's own text.
- What is working. By fixed rule, a sentence is credited with the verb straight after its subject, an opening on a word the sentence before supplied, and a close on something new, each only where no note of that kind is open and the rule can name the words. The workbench lists these and marks any gained during a rewrite. Overview has a panel counting them across the draft and listing the sentences with nothing open and two or more. Such a sentence has a thin line under its number.
- Reverse outline: “Try the paragraphs in another order”. Drag a paragraph or use the arrows. Each join shows the content words the lower paragraph carries over from the upper one, and a line compares the joins that carry nothing with those in the draft. The draft changes only on “Put the draft in this order”; headings stay in place and Undo restores it. The count is of repeated words and cannot judge the argument.
- A workflow, `.github/workflows/ci.yml`, builds the page and runs the tests on every push and pull request, checks that the committed `index.html` is the built page, and on `main` publishes the site to GitHub Pages.
- README: an animation of the tutorial replaces the screenshot. `tools/make_tutorial_gif.py` makes it.
- `tests/hints.test.js` covers the hint tables, the strengths and the reordering of text.

## 0.41.0 (2026-11-26)

- The tutorial ends in the simple view, and that view is kept for the next visit. Its last step says so and names “Show all lenses”. Leaving the first-visit tutorial early also stays in the simple view. Only a tutorial started by hand from the full view and left part-way goes back to the full view.
- Guide, brought up to date with 0.33 to 0.40. “How the page works” has new entries for the simple view, the tutorial, the focus timer and the entailment model. It no longer says the meaning model is the only AI on the page, or that the page has no spelling check: the two optional second opinions (a parser in Subject → verb, Harper in Typing slips) are named. Citations in brackets are listed among the things not counted as words. The list of pictures names the paragraph ladder, “Where the numbers are” and the meaning-model pictures.
- Guide, “With the meaning model on”: Clutter, Claim tracer, Source overlap, Before & after and Meaning views now describe what the entailment model adds; Topic grid describes the steps-in-meaning picture; Meaning views describes Topics as shares along the draft and the Map as made by principal component analysis.
- Guide, limits: Typing slips (Harper), Statistics reporting (GRIM, numbers found by form) and Dense phrases (three-noun runs).
- Guide pictures: all 17 screenshots were made again from the current page, and two were added: the Toulmin layout drawn from filled-in boxes, and the steps in meaning from sentence to sentence. There are now 19.
- Fixed: in current Chrome the Guide’s live pictures came out at full size, not half, and wide ones (the Link ladder, the Paragraph ladder) were cut off on the right. Chrome now takes a percentage width inside a zoomed box after the zoom. The page measures the width and sets it to fit.

## 0.40.0 (2026-11-26)

- Tutorial, a tour before the work. Eleven short stops come before the first note is tackled, each with Next and Back and a count ("Tour 3 of 11"). Six are on the page: where a draft goes in, the text, the count of open notes and the dark sentence numbers, what an underline means, the lens menu, and one lens opened to show what its bold and underlined marks mean (Subject → verb). Five are inside the box where a sentence is rewritten: the box, the sentence bar and its key line, the status light, the rewrite box and its marks, and the parts of a note.
- Tutorial, where the bubble goes. The bubble no longer sits on the thing it is about. For each step it tries, in turn: beside that part on the right, beside it on the left, just under it, just over it, and last a strip along the bottom of the screen. On a touch screen, a step that asks for typing puts it straight under the rewrite box. It follows when the page changes shape (a preview opens, the box grows, the window is resized).
- Tutorial, scrolling. The page is moved once for each step. For every step in the rewrite box, the top of that box comes to the top of the screen (under the lens bar on a narrow screen). The page moves further only when the control to press would otherwise be out of sight. Opening a sentence or a lens no longer scrolls the page on its own while the tutorial runs.
- Tutorial, attention. The part a step is about is lit and the rest of the page is veiled; nothing inside the rewrite box is faded out any more. The lit part pulses, or the one control to press does. With reduced motion asked for, or with "Still pictures" ticked under Reading comfort, the outline stays and does not move.
- Tutorial: after "Preview", the step changes to point at "Make the change". Next is held for half a second on every step, and for longer after a note is cleared. Opening another lens part-way shows a "Back to the tutorial" button in place of hiding the tutorial.
- Checked by a script at six screen sizes (1320×800, 1024×700, 768×900, 390×800, 390×664 and a 391×740 touch screen), by pressing the buttons and by "Show me": at no step does the bubble cover the lit part or the pulsing control, except the bottom strip over the lower part of a box taller than the screen, and the typing steps on a touch screen as described.

## 0.39.0 (2026-11-26)

- Typing slips: "Grammar and spelling, a second check". Harper (harper.js 3.2.0, rule-based, about 20 MB) is loaded by a button from `lib/harper/` and reads each sentence. Its results are listed with its message and suggestions. Left out: spellings of capitalised words, of anything with a digit and of terms used three times or more, and anything inside a citation, code or mathematics. Spelling follows British or American English, chosen from the draft and switchable. No note is made. The unused inlined and slim builds of Harper were removed from the repository.
- Entailment model, five more uses, all optional and labelled as AI. Before & after: each rewritten sentence against the one it replaced. Claim tracer: every sentence close enough in meaning to the claim is read against it and the contradictions listed; each rebuttal is read against the sentence named as its answer. Source overlap: your closest sentences against the source sentences. Meaning views, Abstract & ending: the ending against the opening sentences.
- The entailment model is applied only to pairs at a closeness of 0.30 or more by the meaning model (a working value). On one test draft it called two unrelated sentences contradictions of the claim (closeness 0.07 and 0.08), while the true ones sat at 0.57 and 0.65.
- Tutorial: runs in simple view, on the four notes that view shows, and returns to the full view afterwards if that is where it started. After each note is cleared it stops on a line saying so, and Next is held for a moment. The bubble sits under the thing the step is about, and the page is brought to that place once for each step.
- Old → new, meaning model: the ribbon picture is drawn at the Link ladder's width and row height.
- Simple view: sentence numbers with an open note carry a slow halo, unless reduced motion is asked for.
- Sources linked from the README when it described this release: [Automattic](https://github.com/Automattic/harper).

## 0.38.0 (2026-11-26)

- Fixed: the arc over the sentence bar in the rewrite box was drawn several times too tall and below the bar. A style added in 0.36.0 for a new picture also matched it.
- GRIM (a mean that cannot come from whole-number scores for its sample size) now belongs to Statistics reporting, with its note, its mark and its measure. It was under Mechanical checks.
- Meaning views, Map: the text says how the map is made (principal component analysis, not UMAP or t-SNE). Dot size shows the words in the sentence. With a claim written, dot colour shows closeness to the claim; without one, the paragraph. Numbers in the dots are larger, and there is a key.
- Ladders: more room between the lines.
- Simple view: the rewrite box shows the sentence bar, the status line, the box and the notes. The tabs, the list of marked lenses, the phrase look-up, the meaning-model line and the edit slider are hidden.
- Fingerprints are off in every browser until switched on; an earlier setting is not carried over.
- Tufte is no longer cited on the Overview or on "Where the load falls", which are plain bar charts.
- About box: the entailment model's base, DeBERTa, is named with its MIT licence, and the line of figures says what is carried in the page and what is fetched when used.
- Introduction: a sentence on working in short, focused spells with the focus timer.

## 0.37.1 (2026-11-26)

- Vocabulary level: the two word lists are named wherever they are mentioned: the New General Service List (2,809 everyday words) and the New Academic Word List (957 academic words), both by Browne, Culligan and Phillips.
- Fingerprints are off until switched on. A browser that had them switched on keeps them.
- Paragraph ladder: drawn as the Link ladder is, with the same line weights and spacing, and with the paragraph's last sentence marked in the colour the Link ladder uses for a sentence's close.
- Meaning views, Topics: the strip of colour blocks is gone; the topic shares picture stands in its place. The count of topic changes takes each sentence under its largest topic.

## 0.37.0 (2026-11-26)

- Entailment model, optional and labelled as AI: nli-deberta-v3-xsmall in its 8-bit conversion, about 90 MB, in `model/nli-deberta-v3-xsmall/`, loaded by a button. Clutter, with the meaning model on: each pair of sentences that are close in meaning is read both ways and labelled "they say the same thing", "they contradict each other", "one implies the other" or "related, and not the same". Toulmin layout: each sentence placed in the grounds, warrant or backing is read against the claim. No note is made.
- Meaning views, Topics: "Topic shares, sentence by sentence", a stacked band along the draft. Each sentence is divided among the topics by its closeness to each topic's centre, through a softmax with a working setting of 0.15.
- Meaning model: runs on Transformers.js 3.8.1 from `model/lib-next/`, falling back to `model/lib/`. Two fixed pairs score the same as on 3.0.0 (0.7191 and 0.1499). "Try the graphics processor" loads the half-precision file on WebGPU and keeps it only if those pairs score within 0.03 of their reference; otherwise the page says why and stays on the processor.
- Ladders: joining lines are thinner and the lines they join thicker. The Paragraph ladder no longer clamps long paragraphs at 260 words, which had made several joining lines meet at one point.
- Vocabulary level: the Academic Word List panel defines its ten sublists and a word family.
- Sources linked from the README when it described this release: [nli-deberta-v3-xsmall](https://huggingface.co/Xenova/nli-deberta-v3-xsmall).

## 0.36.1 (2026-11-26)

- Rewrite box: it now shows the marks of the lens you are in, whether or not the sentence has a note there. In Topic position that includes the words the sentence shares with what came before, and in Claim tracer the words of your claim. Before, only lenses with a note on the sentence were marked, plus the subject and verb.
- Rewrite box: it stays where it is on the screen while you type. Before, it moved when the sentence above it wrapped onto another line or the status line grew.
- A sentence coloured only because a note about its whole paragraph is attached to it now says so in its tooltip, and the status line in the rewrite box points to that note under Notes.

## 0.36.0 (2026-11-26)

- Topic grid, meaning model: "meaning steps". One dot for each sentence at its closeness in meaning to the sentence before, on a stem from the 75th-percentile level of all sentence pairs in the draft, with a band down to the median pair. Dots above the line are the sentences the count calls closer than most pairs; a ring is one of those that repeats no word. Gaps are paragraph breaks.
- Load map, "Structure and vocabulary": dots are larger and their size shows a third measure, words before the main verb (lexical density when the wait for the verb is on the upright scale). The value is in each dot's tooltip and the range is in the key.
- Load map, "In the text": pressing a button keeps that button where it was on the screen. Before, the pictures above folded away and the page was left showing something further down.
- Signal phrases: the Academic Formulas List panel defines its core, written and spoken lists, with an example of each.
- Simple view: on devices with a pointer, the notes beside the text are faint until pointed at, focused or selected.

## 0.35.0 (2026-11-26)

- Topic grid: "Paragraph ladder". One line for each paragraph on one scale, the first sentence marked, a gap at each sentence break, a dot for each content word shared with the paragraph before (blue when it is in the first sentence), a ring where nothing carries over, and lists of the paragraphs whose join comes late or not at all. A cold start under a new heading is counted apart.
- Old → new: the Link ladder is in a card, like the boxes above and below it.
- Simple view: the Guide and Practise buttons are shown, and both open without leaving simple view. The Guide lists the Overview and the eight lenses. The heading reads "Three steps to improve your writing, take one at a time".
- Simple view: when a rewrite clears a note, the words that were cut fly off the page (canvas-confetti 1.9.4, carried in the page; a tick when no word was cut). One burst at most every three and a half seconds, none under reduced motion, and a switch in the steps box turns it off. Marking a note as checked does not set it off.
- Workbench: "The one note on this sentence is resolved" where it said "All 1 note ... are".
- Sources linked from the README when it described this release: [Crossley, Kyle & McNamara 2016](https://doi.org/10.3758/s13428-015-0651-7) · [canvas-confetti](https://github.com/catdad/canvas-confetti).

## 0.34.0 (2026-11-26)

- Simple view: a switch in the top row, kept in the browser, and opened by a link ending in `#simple`. Eight lenses (Claim tracer, Reverse outline, Topic position, Stress position, Subject → verb, Action in verbs, Clutter, Length & rhythm) in three steps. Every other lens, the research panels, the pictures, the fingerprints, the optional data and the Guide and Practise buttons are hidden. Notes are listed three at a time, in step order, with the chosen goal's step first. A note carries an invented before-and-after example where one fits its kind of problem. "Try the example" loads a paragraph from a school essay. The tutorial sets simple view aside while it runs. Opening a lens that simple view hides turns simple view off. The rule engine is unchanged and does not know about the view.
- Engine: a citation in parentheses with authors and a year, a year in parentheses, and a numbered citation in square brackets are each read as one token that is not a word, as `\cite{}` and `@key` already were. Sentence lengths, words before the main verb and density no longer count the names and years, and a long citation no longer hides the main verb.
- Subject → verb: "A second reading". compromise 14.21.0, a rule-based parser, is fetched from `lib/` the first time the lens opens. The panel lists the sentences where it and the rules disagree about the main verb and those where the rules found none. No note is made or removed.
- Toulmin layout: with the meaning model on, the offered sentences are ordered by closeness to the claim, and a warrant, backing or rebuttal written in your own words shows the nearest sentence of the draft with its closeness. Each rebuttal takes the sentence that answers it. The layout is drawn as a diagram, and "Copy the layout as text" gives it as plain text.
- The card beside the introduction: hand-drawn brackets, circle and underline (Rough Notation 0.5.1, carried in the page).
- The "About this project" button sits on one line with the three badges.
- Tests: `tests/simple.test.js`. The smoke test reads the page's own script, which is now the last of two.
- Sources linked from the README when it described this release: [Kellogg 2008](https://doi.org/10.17239/jowr-2008.01.01.1) · [Shute 2008](https://doi.org/10.3102/0034654307313795) · [compromise](https://github.com/spencermountain/compromise) · [Rough Notation](https://github.com/rough-stuff/rough-notation).

## 0.33.0 (2026-11-26)

- Dense phrases: runs of exactly three nouns are underlined with dots in the text and make no note; a note still starts at four. The measure reports how many there are. Hohmann et al. (2025) count a "noun chunk" from three nouns up.
- Action in verbs: "What your sentences do" lists the sentences whose main verb is a form of "be" or "have" or a light verb, each opening its sentence. No note.
- Statistics reporting: "Where the numbers are" counts the figures written in digits in each sentence and lists the sentences holding three or more (a working threshold). The years and reference numbers of citations, the numbers of tables, figures and sections, and numbers written as words are not counted. The Load map gains a Numbers row under Argument.
- Comparison values from Hohmann et al. (2025), for abstracts in health and medicine: under 15 words per sentence now (about 29 in the 1960s), in the two sentence-length tooltips; about 31 nouns and 11 verbs per 100 words, in the part-of-speech panel. Given as averages for one kind of text, not as ranges or targets.
- About box: the button is now a text button in the style of the badges beside it. "Corrections and suggestions" opens by saying that fixed rules about language are sometimes wrong and that some misjudgements cannot be fixed. Every item in the Licence list links to the work it names.
- Sources: Hohmann, Barnett, King & Connell (2025) added.
- Sources linked from the README when it described this release: [Hohmann et al. 2025](https://doi.org/10.1007/s11192-025-05353-8).

## 0.32.0 (2026-11-26)

- Claim tracer: "Toulmin layout". Six parts round the claim (grounds, warrant, backing, qualifier, rebuttal). For each, the writer picks sentences from the draft or writes the part in their own words. Candidates are offered by cue: sentences naming a source or a figure for grounds and backing, sentences with a word of contrast or limitation for the rebuttal, hedging words found in the claim for the qualifier. The warrant has no candidates, because it cannot be found by rule. A table sets out how the paragraphs feed the claim. Stored in this browser, kept with a set-aside draft, reset by a new draft. No notes.
- Boxes: in every lens that shows the text, every captioned box above the text starts folded, with a triangle that glows twice when the lens opens (not under reduced motion). An opened box stays open for the visit. Lenses with no text of their own (Load map, Before & after, Practice, Guide) are not folded, nor is the Meaning views panel.
- Text box: "Quiet drafting" hides the live counts and stops the Analyse button pulsing while a draft is being written.
- Sources: Reed & Rowe (2005) and Silvia (2019) added.
- Sources linked from the README when it described this release: [Reed & Rowe 2005](https://doi.org/10.1007/s10503-005-4416-9).

## 0.31.1 (2026-11-26)

- Focus timer: while it runs or is paused, the button in the top row shows the time ("Focus timer on · 24:59").
- Research measure boxes and the Research profile have a triangle that points right when folded and down when open.
- Load map: the two rows from the meaning model are on the scale from 0 to 1 that the other lenses use, as 1 minus the closeness they report. They were on a scale of 0 to 100.

## 0.31.0 (2026-11-26)

- Tutorial: while it runs, the header, the lens list, the notes column, the panels and the buttons are faded to about a seventh, and so are the sentences and the parts of the rewrite box that the step does not use. Nothing is switched off, and the fade lifts at the last step.
- Meaning model, reviewed lens by lens. Added: two rows in the Load map ("Jump in meaning", "Far from your claim"), two typographic mappings ("Closeness to your claim", "Jumps in meaning"), and in Clutter the pairs of sentences standing apart that score 0.72 or more, as candidates for a point made twice. All are counts and pictures; none makes a note. Tried and left out: the closest pair of paragraphs as a candidate for merging (an introduction and a discussion score high for good reason).
- Guide: 17 screenshots of pictures the example cannot draw by itself, each labelled with what it needs (a revised draft, optional data, the meaning model). `tools/make_guide_shots.py` makes them from the real page and writes `data/guide/shots.json`, which `build.py` reads.
- Load map: "In the text" is now the last panel, with its explanation above its controls, so that the mapping buttons sit directly above the text. "Flip to plain text" is a link in the row of buttons above the text.
- Stage panels: the text no longer touches the coloured rule on the left.
- Header cards: ten more quotations, all by women and all checked against the source text: Wollstonecraft (two), George Eliot (three), Austen, Mary Shelley, Alcott, Dickinson and Woolf. Nine works added to the sources.

## 0.30.0 (2026-11-26)

- Guide: a section "Where the pictures are" lists the 16 lenses that draw the draft and counts their 29 pictures; each lens entry shows its pictures as half-size examples. The examples are drawn by the lens code itself from a fixed example draft (`guidePics`), so they cannot drift from the real thing. Overview and Load map now have Guide entries. Pictures that need a revised draft, loaded data or the meaning model are not shown as examples.
- Old → new: the Link ladder is one full-width picture a paragraph, with dots and rings more than twice the size, a halo round each, and a tooltip on each dot and ring naming the word and where it was last used. Under it: what to aim for, the sentences whose link comes late, and the sentences into which no word carries over, each as a chip that opens the sentence.
- Subject → verb: the subject has a single underline and the main verb a double one, with separate entries in the key. Each tooltip names the word and its partner and says how far apart they are.
- Research measure boxes start folded, showing the title, the sources and the headline figure. An opened box stays open for the visit.
- Focus timer: patterns of 12 + 3, 25 + 5 and 50 + 10 minutes, and "Until I stop", which counts up and sizes the break to the time worked (5, 8 or 10 minutes). After four rounds in a row it offers twenty minutes. The panel summarises Biwer et al. (2023), Smits et al. (2025), Albulescu et al. (2022), Sword (2016) and Cirillo (2018), all added to the sources.
- Header cards: sixteen quotations from public-domain works, each checked word for word against the Project Gutenberg text and linked to it, beside the twelve paraphrases of later sources. Nine works added to the sources. The labels under the three places now describe what readers do there, so that they hold for a quoted sentence that breaks the rule.
- Tooltips: the five that showed one of the writer's sentences without quotation marks (the Overview strip, the Link ladder, the move strip, the meaning map, and the chips under “Wording against evidence”) now quote it on its own line.
- Header: the article title in the subtitle links to the article; "Nothing uploaded" reads "Nothing leaves your device"; the paragraph beginning "You do not need to settle every note" is set like the paragraphs round it.
- Overview: the second "The draft at a glance" panel is renamed "Four portraits of the draft".
- Sources linked from the README when it described this release: [Biwer et al. 2023](https://doi.org/10.1111/bjep.12593) · [Smits et al. 2025](https://doi.org/10.3390/bs15070861) · [Albulescu et al. 2022](https://doi.org/10.1371/journal.pone.0272460) · [Sword 2016](https://doi.org/10.1080/1360144X.2016.1210153).

## 0.29.0 (2026-11-26)

- Tutorial: a button in the top row starts it at any time. It now walks through five notes on the built-in example (spare words, subject and verb, a passive to keep, an action in a noun, the close of a sentence) and reads the state of the draft, so it keeps its place if the writer goes off the path. Each step has "Show me". A draft of the writer's own is set aside before an example replaces it, and "Back to my draft" restores it.
- Built-in example: a seventh sentence, a passive that keeps its topic first, so that one of the five notes is settled by "I checked this" and not by rewriting. `tests/tutorial.test.js` checks that the example raises exactly the five notes and that the tutorial's rewrites clear them.
- Focus timer: 10, 15, 25 or 45 minutes, pause and stop, an optional chime, a five-minute break, a count of rounds done today. The countdown is a small panel in the corner; at the end it reports open notes, sentences changed and words, before and after. It survives a reload.
- Text box: live counts as a draft is typed or pasted (words, sentences, paragraphs, words per sentence, longest sentence, sentences of 30 words or more, longest wait for a verb, notes waiting).
- "Analyse" is green while the text box is open, and pulses once there is text to analyse. No pulse under reduced motion.
- "Clean view" moved from the line of counts to the row of buttons above the text. "Fingerprints" has a switch there too, and fingerprints now show in every lens that shows the text, not only the Overview.
- Overview: the Research profile starts folded.
- Load map: the sentence under the scatter now counts the sentences in the top right of the picture (above the middle on both scales), then says how many of those are in the highest quarter on both. Before, it reported only the second figure, which read as wrong when dots sat in the top right.
- Load map, Typographic view: links to load the part-of-speech lexicon and the word norms from inside the lens. "Words free to move" is now the starting state; "Words held in place" is the option.
- Header: the twelve sentences beside the title each state an idea from a cited source in the page's own words, with a link to the reference. None is a quotation. The test checks that none raises a note.

## 0.28.0 (2026-11-26)

- Topic grid: "Cohesion map" after Lachner, Backfisch & Nückles (2018). Up to 22 repeated terms on a ring, joined where a sentence uses both; groups joined to nothing else are drawn in amber and named. Cited authors are left out.
- Claim tracer: "Argument board". The writer labels each paragraph (supports, qualifies, answers an objection, background); the page draws the claim with a line from each paragraph and asks up to five questions about the shape. Stored in this browser; reset by a new draft.
- Signal phrases: "The reader's skim" after Fok et al. (2023): the sentences with a signalled move only, the count of unsignalled sentences between them, and the share of sentences and words a skimming reader meets.
- Term tracker: "Words that mark out each part" after Collins, Viégas & Wattenberg (2009): up to 11 words a column by log-likelihood, alphabetical, weight by score, a line where neighbouring columns share a word. Columns are sections under headings (two to six), or thirds of the draft; a second mode sets the starting draft against the draft now.
- Mechanical checks: "Where each source is cited": sources by paragraphs, matched by first author and year, by number or by citation key; the 40 most cited are drawn.
- All five are counts and pictures. None makes a note or changes the revision receipt.
- Information button at the upper right, opening a box with author, citation (with a copy button), where to send corrections, licences and details of how the page works. The version and date are read from CITATION.cff at build time.
- Stage buttons: the marks in the Overview text now follow the stage, as the notes and the lens list already did. Their tooltips say what a click does and which lenses the stage holds.
- Tooltips: every button, select, switch and summary now has one. Controls without a written tooltip get one from a table of rules when first pointed at.
- Rule fix: "this paper aims to", "this study seeks to", "we aim" and similar are now read as stating an aim.
- Sources linked from the README when it described this release: [Lachner, Backfisch & Nückles 2018](https://doi.org/10.1007/s11423-018-9571-4) · [Chang, Lin & Hwang 2025](https://doi.org/10.3389/feduc.2025.1672105) · [Fok et al. 2023](https://arxiv.org/abs/2205.04561) · [Chang et al. 2023](https://arxiv.org/pdf/2302.07302).

## 0.27.0 (2026-11-26)

- Length & rhythm: "The draft as a line", a sentence drawing after Posavec. Segment length is the word count, a right turn at each full stop, colour by length band, a dot at each new paragraph, the starting draft behind.
- Term tracker: "Word tree" for any of the twelve most used terms or a selected term, in either direction, up to six words a branch and sixty uses, with single-child runs merged.
- Dense phrases: "Phrase net" for "X of Y", "X and Y" and "X is Y", found by pattern over the word stream, drawn as rows and arcs in a fixed order; up to 28 words.
- Rule-based counts; no notes.

## 0.26.0 (2026-11-26)

After Brath & Banissi (2016). Rule-based; no notes.

- Action in verbs: "What your sentences do", a mosaic of main verbs in four groups, weight by count, italic when mostly passive.
- Topic position: "Whose story the draft tells", a mosaic of grammatical subjects in five groups. Subjects are merged by stem; a head word that cannot be a subject is left out and counted.
- Term tracker: "Term index, in type": repeated terms in alphabetical order, weight by use, small capitals for claim words, italics for terms confined to one paragraph.
- Load map, typographic view: two more mappings (the parts of each sentence; load by sentence), a button to flip to plain text, and for weight mappings an option to hold every word in place by drawing weight as stroke.
- `E.isNom` and `E.verbBase` are exported.
- Sources linked from the README when it described this release: [Brath & Banissi (2016)](https://doi.org/10.1016/j.sheji.2016.05.003).

## 0.25.0 (2026-11-26)

Five pictures made of the text itself, after Brath (2020) and Brath & Banissi (2016). Rule-based counts; no notes.

- Topic position: "How your sentences open", a stem-and-leaf plot of words (the first word of a sentence as the stem, the next three words as a leaf), for stems that open two or more sentences.
- Term tracker: "Repetition, drawn", arcs joining successive uses of a content word within a paragraph, the three most repeated coloured and named, up to nine words a paragraph.
- Length & rhythm: "Cadence without the words": one square a sentence shaded by length, and the punctuation of each sentence alone (marks inside brackets left out), with counts of commas, semicolons, colons, dashes, brackets and questions.
- Reverse outline: "Outline with proportions": one line a paragraph, with a chosen quantity set into the line as a length of heavy type on a common scale.
- Sources linked from the README when it described this release: [Brath & Banissi (2016)](https://doi.org/10.1016/j.sheji.2016.05.003).

## 0.24.0 (2026-11-26)

Measures in and beside the text. None makes a note or changes the receipt.

- Overview: a fingerprint of six cells beside each sentence (length, wait for the verb, lexical density, long words, new words, nouns from verbs), shaded by rank within the draft, the top fifth in red. A link in "The draft at a glance" hides it.
- Workbench: a Profile tab. Each measure for the open sentence on the draft's range, with the draft's middle, the sentence's rank, where it started if rewritten, and the lens to open.
- Subject → verb: a trunk view. Openers, interruptions and comma-set asides are drawn lighter (above reading contrast); a count of sentences with more than half their words outside the trunk. With the meaning model on, each part is graded by the closeness of the sentence without it to the whole (0.95 or more lightest, 0.88 or more lighter, otherwise left dark and dotted), and sentences whose trunk alone is under 0.85 are listed. Skipped above 250 sentences.
- Load map: facets by paragraph (words, syntax, cohesion, stance), grouped under headings; the scatter gains wait for the verb and part-of-speech density as upright scales and a line from where each rewritten sentence started.
- Load map: a typographic view. Words set by one measure at a time: how common (word lists, or Zipf frequency when norms are loaded), new or repeated, syllables (letter-spacing), part of speech (with the lexicon), age learned and concreteness (with the norms). The text shows in the Load map only while this view is on.
- `E.wordTier`. Newsreader is now requested as a variable font, weights 300 to 800.
- Sources linked from the README when it described this release: [Oelke et al. (2012)](https://doi.org/10.1109/TVCG.2011.266) · [Keim & Oelke (2007)](https://doi.org/10.1109/VAST.2007.4389004) · [Gu et al. (2024)](https://arxiv.org/abs/2401.10873) · [Graesser et al. 2011](https://doi.org/10.3102/0013189X11413260) · [Brath & Banissi 2016](https://doi.org/10.1016/j.sheji.2016.05.003).

## 0.23.0 (2026-11-26)

Three additions to the optional meaning model. All are labelled as coming from the model, and none makes a note or changes the receipt.

- Old → new: a given-new ribbon. The opening of each sentence (up to the main verb) and its close are embedded as spans of their own, and each opening is compared with the close and the opening of the sentence before. Kinds: picks up the last close, keeps the last opening, near both, reaches further back, a fresh start, a pointing word, not measured. A fresh start is an opening no closer to the sentence before than three in four unrelated pairs of spans in the same draft.
- Reverse outline: a strip of dots, one row a paragraph, and a table of up to five sentences that sit furthest below the middle of their own paragraph.
- Meaning views, Abstract & ending: the claim and the early sentences that signal a gap or an aim, joined to the sentences of the last paragraph that score 0.50 or more against them.
- Embedding work rises to about three texts a sentence; the spans are skipped above 400 sentences.
- Tried and not built, with the test results recorded in the reply that proposed them: a paragraph-split detector, a citation-to-claim check, and a synthesis-versus-summary measure.

## 0.22.0 (2026-11-26)

- Optional part-of-speech lexicon: `data/pos/brill-lexicon.txt`, 53,883 lower-case words from github.com/words/brill (MIT; the lexicon of the Brill tagger, Brill 1992), each with the classes it can take, most likely first. `tools/make_pos.js`.
- Subject → verb: a panel listing sentences where the rules' main verb has no verb reading in the lexicon, and sentences where the rules found no main verb and the lexicon has a likely finite verb.
- Dense phrases: lexical density by part of speech, the share of nouns, lexical verbs, adjectives and adverbs, and nouns per lexical verb.
- Read after the analysis by `E.pos`; no note, mark or receipt changes. `tests/pos.test.js`.
- Sources linked from the README when it described this release: [Brill 1992](https://doi.org/10.3115/974499.974526) · [words/brill](https://github.com/words/brill).

## 0.21.0 (2026-11-26)

- The Academic Keyword List (Paquot 2010; CC BY 4.0) is built in: `data/lists/akl.json`, `src/akl.txt`. Vocabulary level reports the share of running words that are AKL nouns, verbs, adjectives or adverbs, by class, the words used most, and the list's multi-word entries found. Single function words on the list are not counted. The source page states 930 words; its table holds 928, which is what is stored.
- Four lists from github.com/words (MIT) are built in and only counted: hedges (Hedging, with the words this page's own rule does not mark), weasels and buzzwords (Vague & worn words), fillers (Clutter). Function words and particles on the weasel and filler lists are skipped when counting.
- None of these raises a note. MCP `research_profile` gains `academic_keyword_list` and `crowd_word_lists`. `tools/make_wordlists.py`, `tests/akl.test.js`.
- Looked at and not added, from the same organisation: `spache` (a children's reading list), `profanities` and `cuss`, the AFINN sentiment lists, `moby` (a 25 MB thesaurus), `wordnet`, `an-array-of-english-words` (a 3 MB spelling list), `brill` (a part-of-speech lexicon), and the code packages for readability formulas, stemming, phonetics and string distance, which the page already covers with its own rules.
- Sources linked from the README when it described this release: [Paquot 2010](https://uclouvain.be/en/research-institutes/ilc/cecl/the-academic-keyword-list-akl) · [github.com/words](https://github.com/words).

## 0.20.0 (2026-11-26)

Nine checks after Pat Thomson's revision strategies (Kamler & Thomson 2014; Thomson 2023; the blog *patter*). Each reads a surface cue and asks a question; thresholds are working values.

- Paragraph jobs: "Source after source" (three or more sentences, and six in ten, open with a cited author); "Your own work appears only in the last sentence"; "The paragraph ends on someone else's words". A panel counts sentences led by a cited author against sources in brackets (Swales 1990).
- Mechanical checks: five or more sources in one bracket (author and year, numbered, or keyed).
- Hedging: two hedges and a limit on the claim's reach in one sentence; the stacked-hedge advice mentions reach.
- Term tracker: an abstract term (-isation, -ism, -ivity, -icity, -ality) used three times or more, off both word lists, and never explained (Flower & Hayes 1977); a panel of reporting verbs and repeated sentence openers.
- Old → new: a paragraph that opens with a general additive and repeats no content word from the end of the paragraph before.
- Signal phrases: the share of sentences that talk about the text itself, underlined, with no note (Hyland 2005; Haag 2021).
- Voice: a paragraph of four or more sentences in which three in four are passive with no agent.
- MCP `research_profile` gains `citations_by_form`, `signposting`, `reporting_words` and `repeated_sentence_openers`. `tests/patter.test.js`.
- Sources linked from the README when it described this release: [patter](https://patthomson.net/category/academic-writing/).

## 0.19.1 (2026-11-26)

A review of the documentation against the code. No rule changed.

- Corrected statements that had gone stale: that the Academic Formulas List is not included (it is optional data since 0.18.0), that the page fetches only its typefaces (optional data and the meaning model are fetched on request), that nothing leaves the page (the phrase look-up sends the words you select), that no wording resource is part of the page (the phrase bank is), and that there is "no dictionary" (there is no spelling dictionary; there are word lists).
- "About this tool" now lists every built-in list (adds the science-jargon list and the CMUdict syllable counts) and every optional file, with its licence position.
- Guide: the portfolio paragraph lists what the portfolio now holds and how it is saved; Unpack the noun mentions the possessive; the Load map description names its five argument strips.
- README: installation says what a saved copy lacks; the tests are listed; the 0.10 to 0.19 section is retitled; the source count is 124, not 67; the CLEAR run used 4,721 passages; lens name "Dense phrases"; MCP and licence sections cover the new data.
- Citations: Coxhead (2000) gains its DOI; Ure (1971) and Halliday (1985) are linked where they are cited; lens source lists gain Simpson-Vlach & Ellis (Signal phrases), Tufte (Overview, Before & after), Johansson (Dense phrases), the CMU Pronouncing Dictionary (Length & rhythm), and Plavén-Sigray et al. and the four word-norm papers (Vocabulary level).

## 0.19.0 (2026-11-26)

- Signal phrases, order of moves: notes for a gap signalled before the context (introduction, paper) and, in an abstract, for a method before the aim, a result before the method, and an implication before the result. The existing note for an aim before the gap is unchanged.
- Signal phrases, position of moves: notes for a paper whose aim is first signalled late or which signals no closing move near the end, an introduction that does not end on its aim, and an abstract that does not close on a finding.
- Signal phrases: the moves as rows, one column a sentence; for an introduction the rows are Swales's three moves.
- These apply only when the kind of text is chosen. `tests/moves.test.js`.
- Sources linked from the README when it described this release: [AcaWriter](https://github.com/uts-cic/acawriter) · [Knight et al. 2020](https://doi.org/10.17239/jowr-2020.12.01.06).

## 0.18.0 (2026-11-26)

- `data/lists/awl.json` and `data/lists/afl.json`: the Academic Word List (570 headwords, ten sublists, families) and the Academic Formulas List (607 formulas with list, rank, frequency per million in speech and writing, and formula teaching worth), as word strings and numbers only. Loaded by one button in Vocabulary level and in Signal phrases; a pasted copy still works.
- The formulas table shows frequency per million in speech and in writing beside the teaching worth.
- `data/taxonomy/uefap-functions.json`: the names and groups of UEFAP's rhetorical functions, with this project's tagging of the phrase bank's groups. The Phrases tab has a Function filter, and each group shows its function.
- The Section filter in the Phrases tab now responds when changed.
- `tools/make_lists.py` rebuilds the lists and cross-checks the formulas against a second transcription. `tests/lists.test.js`.

## 0.17.0 (2026-11-26)

- Vocabulary level: a panel that reads your own copy of the Academic Word List and reports the draft's running words on it, by sublist, with the words marked in the text.
- Signal phrases: a panel that reads your own copy of the Academic Formulas List and reports the formulas the draft uses, by list (core, written, spoken) and by formula teaching worth, with the mean worth of those used.
- Neither list is shipped: neither has an open licence. A copy is pasted in, or read from `data/lists/` on a self-hosted page, and is kept in the browser only.
- Engine: `E.parseWordList`, `E.parseFormulas`, `research.awl`, `research.afl`. These add marks and counts and never a note. `tests/ownlists.test.js`.
- Reference added: Coxhead 2000.
- Sources linked from the README when it described this release: [Coxhead 2000](https://www.wgtn.ac.nz/__data/assets/pdf_file/0020/1626131/Coxhead-2000.pdf) · [Simpson-Vlach & Ellis 2010](https://public.websites.umich.edu/~ncellis/NickEllis/Publications_files/AFL_paper_AppLinxPrepub.pdf).

## 0.16.0 (2026-11-26)

- Phrases tab in the workbench: about 590 sentence frames in 57 groups, by paper section, by search, or by the paragraph's job and the move the sentence signals. Each blank is a choice; "Put in the box" adds the frame at the cursor.
- The frames are optional data in `data/phrases/` (GPL-3.0-or-later, from nashamri/academic-phrases, made from Wallwork's "Useful Phrases" with the permission of Springer Nature and the author). They are not compiled into the page. `tools/make_phrases.py` rebuilds the file.
- Notes that link to the Phrasebank and UEFAP also open the matching frames.
- References rechecked: MICUSP is now cited as the corpus itself (University of Michigan 2009); added Cotos, Huffman & Link 2020 on the Research Writing Tutor, Wallwork 2016, and the academic-phrases package.
- Guide: what the Research Writing Tutor and AcaWriter do, and what this page does and does not share with them.
- `tests/phrases.test.js`.
- Sources linked from the README when it described this release: [Wallwork 2016](https://doi.org/10.1007/978-3-319-26094-5) · [academic-phrases](https://github.com/nashamri/academic-phrases) · [Cotos, Huffman & Link 2020](https://doi.org/10.17239/jowr-2020.12.01.07).

## 0.15.0 (2026-11-26)

- Notes that link to the Academic Phrasebank now also link to the matching rhetorical-function page of UEFAP.
- Workbench: "Check a phrase in other people's writing" sends up to eight selected words to SkELL or Linggle, or copies them for Ludwig. Nothing else leaves the page.
- Guide: "Where to find wording", covering phrase collections, books, corpora of published and student writing, how much of a stock phrase may be reused, and tools that read moves.
- Twelve new references, among them Swales & Feak 2012, Glasman-Deal 2020, Graff & Birkenstein 2024, Baisa & Suchomel 2014, Boisson et al. 2013, Römer & O'Donnell 2011, Alsop & Nesi 2009, Cotos et al. 2015 and Davis & Morley 2015.
- Sources linked from the README when it described this release: [Academic Phrasebank](https://www.phrasebank.manchester.ac.uk/) · [UEFAP's rhetorical functions](https://www.uefap.org/writing-functions-introduction/) · [SkELL](https://skell.sketchengine.eu/) · [Baisa & Suchomel 2014](https://nlp.fi.muni.cz/raslan/2014/12.pdf) · [Linggle](https://linggle.com/) · [Boisson et al. 2013](https://aclanthology.org/P13-4024/) · [Ludwig](https://ludwig.guru/) · [Alsop & Nesi 2009](https://doi.org/10.3366/E1749503209000227) · [Swales & Feak 2012](https://doi.org/10.3998/mpub.2173936) · [Glasman-Deal 2020](https://doi.org/10.1142/q0232) · [Cotos, Huffman & Link 2015](https://doi.org/10.1016/j.jeap.2015.05.004) · [Knight et al. 2020](https://doi.org/10.17239/jowr-2020.12.01.06).

## 0.14.1 (2026-11-26)

- The pictures draw themselves in once on arriving at a lens or a new text: bars rise, links are drawn, rows settle. Nothing replays while you type.
- The subject-to-verb arc moves from its old shape to its new one as you edit, glows amber from eight words apart and pulses slowly from twelve. When subject and verb meet, both flash once.
- A soft glow marks links that land in the opening, falling lines in the slopegraph, and the selected sentence in the skyline.
- "Still pictures (no animation)" under Reading comfort. The device's reduce-motion setting is also respected.

## 0.14.0 (2026-11-26)

- Overview: "The draft at a glance", a strip with one column a sentence, length above the line and open notes below.
- Load map: rows for open notes, claim words, evidence named in the sentence, strong wording and hedges.
- Old → new: the link ladder, a small picture for each paragraph that joins every repeated word to where it stood in the sentence before.
- Skeleton read: openings and closes in two aligned columns.
- Paragraph jobs: a paragraph map with length, claim words and point.
- Claim strength and Hedging: a table of wording against evidence named in the sentence.
- Before & after: a slopegraph of open notes by stage, start to now.
- Workbench: an arc from the subject to its verb, with a mark for each comma, bracket or dash inside the gap.
- Engine: per-sentence series for hedges, strong wording, evidence and claim words. `tests/series.test.js`.

## 0.13.0 (2026-11-26)

- Export, in Before & after and from a new "Export" button above the draft: the current text as a Word file with each open note as a margin comment on the words it points at, as a Word file with no comments, or as a plain file that keeps the format you opened.
- The .docx is written in the browser with no library (`E.docx`): a stored ZIP of document, styles and comments parts.
- Revision portfolio: adds the reverse outline (main claim, each paragraph's job, stated point and opening words) and the notes still open, by lens and for the sentences with the most; saves as a web page or Markdown, and prints (save as PDF from the print window).
- Saving inside the Claude viewer goes through its downloads capability; where no file can be saved the page offers copying.
- The name of an opened file is remembered and used for the files saved.
- `tests/docx.test.js`.

## 0.12.0 (2026-11-26)

- Unpack the noun: in the workbench, the "action is in a noun" note carries a template with three blanks (who or what, did what, to what). The verb takes the tense of the verb it replaces, the object comes from the words after the noun, and the actor is left for the writer unless the sentence names one after "by" or as a possessive. Words that are not carried over are listed. A preview shows which notes the change would clear.
- Rearrange: pieces that bring in a word the draft has not used before are marked "new"; "move to start" joins "move to end"; an interruption stays in one piece even when it holds a list; and a table sets the sentence before your moves against the sentence now (opening, subject-to-verb distance, close).
- Notes about a subject far from its verb, a weak close, new before old, and a late backward link have a button that opens Rearrange, with the interruption already picked where there is one.
- Subject and verb: a list inside an opening phrase ("with tenants, landlords and officials, the council …") no longer hides the subject.
- "undertake" is now a known verb.
- `tests/unpack.test.js`.

## 0.11.0 (2026-11-26)

- Four stages of revising: Claim strength and Hedging move from stage 1 to a new stage 4, Calibration.
- Each stage button shows its open notes; "I have reviewed this stage" ticks it and outlines the next; a "Next" button leads on. Nothing is locked.
- One line of advice when a stage 3 or 4 lens is opened while stage 1 is unreviewed and has open notes. It can be dismissed.
- The portfolio records which stages were reviewed and in what order.

## 0.10.0 (2026-11-26)

- Open a file or drag one onto the page: .docx (unpacked in the browser, no library), .md, .qmd, .Rmd, .tex, .txt.
- Blocks that are not prose are set aside and labelled: YAML settings, code, displayed equations, layout markup, block quotations and the reference list. Inline code, inline maths, web addresses and LaTeX references are not words. Markdown and LaTeX headings are section boundaries. Quarto cross-references (@fig-x) are not citations.
- Mechanical checks: the reference list against the author-and-year citations in the text.
- Three stages of revising (Argument, Flow, Polish) above the lens list.
- Before & after: a revision portfolio, copied as Markdown or JSON, with a reflection box.
- Stress position: a short bracketed aside at the end is set aside; more weak endings.
- `tests/blocks.test.js`.

## 0.9.3 (2026-11-26)

- Old → new: a noun that points back after "this", "these" or "such" ("this decline", "these findings") now counts as old, and a new research box counts sentences that point back with a noun and those that use a bare "this" (Wulff, Römer & Swales 2012; Crossley et al. 2017).
- Topic grid: the strip above each paragraph has a label of its own for "this + noun", apart from a pronoun alone.
- The "This what?" note offers nouns drawn from the sentence before, starting with its action as a noun ("trust declined" gives "this decline").

## 0.9.2 (2026-11-26)

- Subject → verb: about 170 more verbs for writing about people and institutions; rules for words that can be a noun or a verb ("results show", "levels support", "changes in policy design influence"); a base-form verb is matched to a plural subject across "of" and "in" phrases; a sentence left with no verb gets a second look; a relative clause with no "that" ("the sensation he felt was ...") and a what-clause subject no longer take the main verb.
- Passive voice: adjectives that look like participles are set aside ("were interested in", "is related to", "is based on", "is very limited", "was unaffected").
- `tests/probe.test.js`: 82 hard sentences for these rules, with a floor the scores may not fall below.
- No tagger was added. On the probe, two JavaScript taggers did no better on the main verb than the rules now do.

## 0.9.1 (2026-11-26)

- Load map: pointing at a bar shows its whole sentence with the words behind that bar marked (the words before the verb, the content words, the long words, the new words, the nouns made from verbs). Tapping a bar pins the same view under the map.
- Load map: the tooltip on each dot of the scatter gives the whole sentence.

## 0.9.0 (2026-11-26)

- New lens, Load map: small-multiple strips of six measures by sentence, a structure-and-vocabulary scatter with range-frame axes, and a paragraph table with sparklines.
- Lexical density for the draft, each paragraph and each sentence, in Phrase load, the Research profile and the MCP profile.
- Research profile grouped under Structure, Vocabulary and density, Cohesion, and Stance and care, with a sparkline beside eight of its figures. Before-and-after figures are now matched by name.
- Sources linked from the README when it described this release: [Jenset (2026)](https://communities.springernature.com/posts/the-myth-of-the-unreadable-humanities-and-social-sciences) · [Johansson 2008](https://journals.lub.lu.se/LWPL/article/view/2273).

## 0.8.1 (2026-11-26)

- Citation keys in the style of pandoc, Quarto and R Markdown (`@Marwick2026`, `[@a; @b, p. 4]`, `-@a`) and LaTeX `\cite` commands are read as citations. A bracketed key is not counted as words, and a key is never taken for a term.
- Fix: a page or chapter reference inside a citation ("p. 4", "pp. 12-15", "ch. 2") no longer ends the sentence.

## 0.8.0 (2026-11-26)

- Readability formulas now run on cleaned text (citations, numbers and abbreviations dropped, hyphenated words split); the figures for the text as typed are shown beside them.
- Syllable counts: a better spelling rule plus 1,961 exceptions from the CMU Pronouncing Dictionary (`src/syllables.txt`, rebuilt by `tools/make_syllables.js`).
- Vocabulary level: general science jargon (Plavén-Sigray et al. 2017).
- Word norms: sentences with the hardest vocabulary; age of acquisition leads the panel.
- Guide: "What the counts track", from `tests/validation/clear.js` run on the CLEAR corpus.
- Sources linked from the README when it described this release: [Plavén-Sigray et al. (2017)](https://doi.org/10.7554/eLife.27725) · [CMU Pronouncing Dictionary](https://github.com/cmusphinx/cmudict) · [Lee & Lee (2023)](https://aclanthology.org/2023.bea-1.1) · [Crossley et al. 2023](https://doi.org/10.3758/s13428-022-01802-x).

## 0.7.1 (2026-11-26)

- Mechanical checks: a note on a view given to nobody in particular ("some argue", "it is widely believed", "is said to") when the sentence cites no source.
- Vague & worn words: notes on vague degree words (largely, quite, mostly, substantially) and comment words (interestingly, surprisingly, importantly).
- "Weasel words" now finds the five lenses that cover them, in the lens search and in the Guide.
- Readability reference values recorded from textstat and quanteda.textstats.

## 0.7.0 (2026-11-26)

- Length & rhythm: Coleman-Liau, Gunning Fog, LIX and Dale-Chall beside the existing formulas.
- Vocabulary level: running-word coverage by the two word lists, and optional word norms (concreteness, age of acquisition, prevalence, frequency) loaded on request from `data/norms/`.
- Topic grid: thematic progression above each paragraph, and referential distance and persistence for each term.
- Signal phrases: transition profile, common academic word sequences by function, repeated four-word runs.
- Hedging: boosters and reader-engagement markers. Claims & evidence: promotional adjectives. Worn & vague: excess-vocabulary words.
- Numbers & tense: the GRIM test, as a question.
- Before & after: each rewrite labelled as wording only, content added, content removed or both; the receipt counts each kind.
- All of the above in the MCP `research_profile`.
- `tests/readability/`: fixed passages, a regression test, and scripts to record reference values from textstat and quanteda.textstats.
- `data/`: third-party lists and norms with their sources and licences.
- Sources linked from the README when it described this release: [Coleman & Liau 1975](https://doi.org/10.1037/h0076540) · [Anderson 1983](https://www.jstor.org/stable/40031755) · [Dale & Chall 1948](https://www.jstor.org/stable/1473169) · [Mac et al. 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9856555/) · [Nation 2006](https://www.wgtn.ac.nz/__data/assets/pdf_file/0018/1626120/2006-How-large-a-vocab.pdf) · [Brysbaert et al. 2014](https://doi.org/10.3758/s13428-013-0403-5) · [Kuperman et al. 2012](https://doi.org/10.3758/s13428-012-0210-4) · [Brysbaert et al. 2019](https://doi.org/10.3758/s13428-018-1077-9) · [Brysbaert & New 2009](https://doi.org/10.3758/BRM.41.4.977) · [van Heuven et al. 2014](https://doi.org/10.1080/17470218.2013.850521) · [Daneš 1974](https://www.coli.uni-saarland.de/~korbay/Courses/esslli04/Scans/danes74.pdf) · [Givón 1983](https://doi.org/10.1075/tsl.3) · [Connor & Farmer 1990](https://doi.org/10.1017/CBO9781139524551.013) · [Barzilay & Lapata 2008](https://doi.org/10.1162/coli.2008.34.1.1) · [Biber, Conrad & Cortes 2004](https://doi.org/10.1093/applin/25.3.371) · [Simpson-Vlach & Ellis 2010](https://public.websites.umich.edu/~ncellis/NickEllis/Publications_files/AFL_paper_AppLinxPrepub.pdf) · [Hyland 2005](https://doi.org/10.1177/1461445605050365) · [Millar, Batalo & Budgell 2022](https://doi.org/10.1001/jamanetworkopen.2022.28676) · [Kobak et al. 2025](https://doi.org/10.1126/sciadv.adt3813) · [Brown & Heathers 2017](https://doi.org/10.1177/1948550616673876) · [Benoit et al. 2018](https://doi.org/10.21105/joss.00774).

## 0.6.0 (2026-11-25)

- MCP server (`mcp/server.js`) with six tools, so an agent can use the rule engine as a tutor, a grader's aid, or for batch analysis. No dependencies.
- `mcp/guide.json`, the lens descriptions as data, and a script to regenerate it.

## 0.5.0 (2026-11-25)

- Guide: every lens on one searchable page, with its marks, research measure, meaning-model additions, limits and sources in full.
- A search box above the list of lenses.
- Choosing a lens moves the page to the top of the working space.
- The three badges (rules or model, offline, nothing uploaded) sit at the top right of the page.

## 0.4.0 (2026-11-25)

- New lens, Meaning views, drawn from the optional meaning model: Thread, Quilt, Topics, Map, Reorder, Ask, Abstract & ending, and Drills.
- Two live gauges under the rewrite box: closeness to the sentence before, and to the claim.

## 0.3.0 (2026-11-25)

The optional meaning model now also works in four more lenses.

- Claim tracer: the sentence that states the claim most directly, and how close each paragraph is to the claim.
- Source overlap: the sentences closest in meaning to a source sentence, and the parts of the source the draft says least about.
- Term tracker: the closest pairs in meaning among the draft's terms.
- Before & after: how far each rewritten sentence has moved from the one it replaced.

## 0.2.0 (2026-11-25)

- Optional meaning model, off by default: a small sentence-embedding model (all-MiniLM-L6-v2) that runs in the browser from the files in `model/`.
- Topic grid: sentences linked in meaning only, closeness between neighbouring paragraphs, and the weakest join.
- Reverse outline: the central sentence of each paragraph, and the sentence that best carries a stated point.
- The header says "no AI" only while the model is off.

## 0.1.0 (2026-11-25)

First version in this repository.

- 26 lenses in six groups, from the argument down to typing slips, plus an overview, a before-and-after view and practice drills.
- A workbench for rewriting each sentence in place, with previews of suggested changes, undo, and a revision receipt.
- A research profile of 17 counts drawn from published work on cohesion, vocabulary, syntax, readability and mechanical errors.
- Your own word list, and overlap with a pasted source.
- A standalone `index.html` built from the pieces in `src/` by `build.py`, and a smoke test for the rule engine.
