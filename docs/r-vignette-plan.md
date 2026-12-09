# Plan: a vignette for the R package

A plan for the first vignette of `topicemphasis`, written on 8 December 2026 against version 0.55.0. It covers what good vignettes do, the texts to use, the analyses to run, and the steps to ship it. The predictions in "The analyses" were written before any of the texts was read, and are not to be changed once the texts are in.

## What the package has now

- **Five functions.** `te_analyse()` (also spelled `te_analyze()`), `te_version()`, `te_schema()` and `te_write()`, with a print method. They return three tidy tables: `documents` (79 columns), `sentences` (20) and `notes` (15).
- **Help pages, a README and a test file.** The tests check the package against the shared cases in `tests/golden`.
- **No vignette, no pkgdown site and no example data.** The nearest thing is `docs/examples/analyse_corpus.R` (and its `.qmd` twin), which CI runs. It reads three short essays written for the repository, not real texts.
- **Not on CRAN.** People install it with `remotes::install_github()`, which does not build vignettes unless asked. Most readers will meet the vignette on a website or in the repository, not through `vignette()`.
- **Fast.** The engine read 46 texts of abstract length (9,279 words) in under a second through the command-line tool, start-up included. A corpus of 160 short texts should take a few seconds in R.

## What good vignettes do

From the sources listed at the end, these are the points that shape this plan.

1. **Teach a task, not a list of functions.** A vignette is the guide for a reader who does not yet know which function they need (Wickham & Bryan, ch. 17). The reader should finish having done one real piece of work.
2. **Say who it is for and what they need to know first** (rOpenSci, 1.7). Here, that is basic R and data frames. No knowledge of linguistics or of the web page is assumed.
3. **Go from simple to advanced.** Start with one text and end with a corpus (rOpenSci, 1.7).
4. **Use real, small, licensed data that ships with the package.** The reader can then run every line offline. Bioconductor asks for executed code on data that exercises the package, and its reviewers find a "real-enough" example nearly always exists (Morgan, 2019, on bioc-devel). rOpenSci asks that example data be redistributed with proper attribution.
5. **Run all the code when the vignette is built.** A vignette that runs is a test of the package. Precompute only code that needs the network, credentials or a long run (Ooms, 2019). This one needs none of these, so nothing is precomputed. The script that fetches the texts stays out of the package.
6. **Keep the build quick and the files small.** CRAN and Bioconductor both watch build time and size. Bioconductor caps a single file at 5 MB.
7. **Keep the metadata plain.** The title matches `\VignetteIndexEntry{}`, with no date field. Use `collapse = TRUE` and `comment = "#>"`. Name the vignette after the package, so pkgdown gives it the "Get started" link (Wickham & Bryan, ch. 17; rOpenSci, 1.8).
8. **Cite the methods and the data, and end with the session.** Bioconductor asks for references and `sessionInfo()`.
9. **Write it like any other text the reader must follow.** Use a beginner's mind and short sentences. Explain each step before the code. Put no figure in the prose that the code does not compute (Wickham & Bryan, ch. 17; Williams & Bizup). The page's own rule applies too: a count says what it counts and what it cannot tell, and nothing is called a score.
10. **Version the documentation with the code.** Build and check it in CI on every push (Lee, 2018, rule 6).

## The texts: research abstracts and their plain-language summaries

The vignette asks one real question of real texts:

> *When scientists, or the editors who work with them, rewrite a research abstract for the public, what happens to its sentences?*

The question fits the package. Gopen and Swan wrote about how sentences meet a reader's expectations, and a plain-language summary is the same content rewritten for a different reader.

Two published sets of pairs exist, and both are openly licensed:

- **eLife abstracts and eLife digests.** Since 2012 most eLife research papers have carried a digest. Editors write it with the authors, for readers outside the field (King, Pewsey & Shailes, 2017). eLife says outright that a digest's style "should also be more active and engaging than the passive and formal style that is characteristic of most scientific articles". That is a claim the counts can test. All eLife articles are CC BY 4.0, and the whole corpus is on GitHub as XML (`elifesciences/elife-article-xml`).
- **PLOS abstracts and PLOS author summaries.** In PLOS Biology and PLOS Computational Biology, the authors write a summary of 150 to 200 words for non-specialists. PLOS articles are CC BY 4.0.

The pairs give a two-by-two design, abstract or summary within each paper, with eLife against PLOS. The journal also tells us who wrote the summary: professional editors at eLife, the authors themselves at PLOS. The two cannot be pulled apart here, and the vignette says so.

Earlier work measured these texts with readability formulas only. Goldsack et al. (2022) found eLife digests much easier by Flesch–Kincaid grade than their abstracts (10.9 against 15.6), while PLOS author summaries were barely easier (14.8 against 15.0). Stricker et al. (2020) found the same direction in psychology, with summaries longer than abstracts. Readability formulas count word and sentence length. This package can also show where the subject and verb sit, whether sentences link, and what was turned into nouns. The vignette can say something those studies could not.

### The sample

- **40 eLife pairs and 40 PLOS pairs**, so 160 texts and about 40,000 words. Effects this large show plainly at that size, and the data stays small: about 250 KB of text, less when compressed in `data/`.
- **The frame.** eLife: research articles from 2013 to 2019 that carry a digest. PLOS: PLOS Biology and PLOS Computational Biology research articles from 2013 to 2019 that carry an author summary.
- **The draw.** At random, with a seed fixed in the script, and spread across the years. An article is set aside only by rules written in the script before the draw: a structured abstract, an abstract or summary under 80 words, or mathematics in the text. Every article drawn is listed, with the reason for any set aside.
- **What is kept for each text.** `doc_id`, `article`, `journal`, `kind` (`abstract` or `summary`), `writer` (`authors` or `editors`), `year`, `doi`, `title`, `authors`, `licence` and `text`.
- **Cleaning.** Text only. Drop the inline DOI lines that older eLife XML adds to each digest, and keep everything else as published.
- **Licence and credit.** A row in `data/README.md` names CC BY 4.0 and the source. The help page for the data set (`?lay_summaries`) lists every article with its authors and DOI, which is the credit CC BY asks for.

**A decision for the author.** CLAUDE.md says, "Do not reproduce passages from in-copyright books or articles. Counts and statistics only." These texts are in copyright but licensed for reuse under CC BY 4.0. `data/` already ships CC BY material on the same terms. I recommend shipping the texts, and adding a line to CLAUDE.md that openly licensed texts may ship with their credit.

If the author would rather not ship them, the fallback is this: ship the three tables made with `include_text = FALSE`, with the `text_sha256` of each input, and keep the script that rebuilds them from the source. The vignette then loses its live `te_analyse()` call on the corpus and the sentences it quotes. It gains a worked example of sharing tables without texts, which the package was built for.

## The analyses

The vignette is `vignettes/topicemphasis.Rmd`, titled "Get started with topicemphasis". It should take a reader 20 to 30 minutes and build in under 15 seconds. It uses base R and the package, and nothing else beyond `knitr` and `rmarkdown`. Every figure in its prose is computed inline with `` `r ...` ``, so the text cannot drift from the code.

1. **What the package does, and what it does not.** In one paragraph: the three tables; the fixed rules, so the same text gives the same rows; no parser, no tagger and no model; English only. Then what the reader needs, and an install chunk that is not run.
2. **The texts.** Load `lay_summaries`, show the first rows with the text cut short, and count the pairs by journal. Say in two sentences where the texts come from and under what licence.
3. **One pair, read closely.** Analyse one eLife abstract and its digest. Print the result and show each table, a few columns at a time. Take the abstract's sentence with the longest wait for the main verb, show it with its subject and verb, and show the note it raised, with its question. The point to make: a note is a question for the writer, not an error.
4. **The whole corpus.** Run `te_analyse(lay_summaries)` and join `documents` to the data set by `doc_id`. Compute the difference within each paper, summary minus abstract, for the six counts below. Show them as a dot plot of the differences, one panel for each count, eLife and PLOS side by side. Under it, give `wilcox.test(paired = TRUE, conf.int = TRUE)` for each journal: the median difference with its 95% interval. Say that the predictions were written down before the texts were read, and link to this plan.
5. **Where the formulas and the sentences disagree.** Plot each paper's change in Flesch reading ease against its change in words before the main verb. Pick out the papers where the summary reads "easier" by the formula but makes the reader wait longer for the verb, and show one such sentence. The point: a formula counts word and sentence length, not structure.
6. **Linking sentences.** Use the `link` column of `sentences` to set the share of sentences that pick up where the last one left off (`fluid`), or that share no word with it (`disconnected`), by kind and journal, in a table of proportions. This is Gopen and Swan's topic position, counted. No prediction is made here, so the section is labelled exploratory.
7. **The notes.** Count notes per 1,000 words by lens, kind and journal, and show the five lenses that move most between abstract and summary. Join `notes` to `sentences` to read two of the questions in full.
8. **Results others can check.** Show `engine_version`, `text_sha256`, `include_text = FALSE`, and `te_write()` with the `datapackage.json` it writes, then how to pin a version when installing.
9. **What the counts cannot tell.** The limits from `docs/researchers.md`, short: notes are questions, the rules use word lists and position, rates need length, genre matters. Add what this design cannot separate: writer from journal, and editing from rewriting.
10. **References and the session.** The papers, the data's licence and `sessionInfo()`.

### The page's own pictures, drawn from the tables

The plots above are the ordinary kind. The page has pictures of its own, and several of them can be drawn from the three tables exactly as the page draws them. They are what make this package different from a readability counter, so the vignette should show them.

| Picture in the page | Drawn from | Can the package draw it? |
|---|---|---|
| *Four portraits of the draft* (Overview): one mark per sentence for length, link back, wait for the verb and open notes, with gaps between paragraphs | `sentences`: `n_words`, `link`, `words_before_main_verb`, `notes`, `paragraph_id` | Yes, exactly |
| *Where the length sits* (Load map): each sentence a line set on its main verb, with the words before the verb to the left | `sentences`: `n_words`, `words_before_main_verb` | Yes, exactly |
| *Cadence without the words* (Length & rhythm): a square for each sentence, sized by length | `sentences`: `n_words`, `paragraph_id` | Yes |
| *Beside other writing* (Overview): each count a dot on a line drawn from published texts | `documents`, with `data/norms/ranges.json`: percentiles for 234,978 journal abstracts (Plavén-Sigray et al., 2017) and 828 student papers that earned an A (MICUSP) | Yes, if the package ships a copy of `ranges.json`. It holds percentiles only, from MIT sources, and is not in the bundle now. |
| *Research profile* (Overview) | `documents` | Yes, as a table |
| Thematic progression above each paragraph (Topic grid) | `sentences`: `link` | In part: the kind of link, not the terms |
| The topic grid itself, the *Cohesion map*, the *Paragraph ladder* | the terms of each sentence | No. The tables do not hold the terms. A `terms` table would be a change to the API, with new shared cases. |
| *Argument board*, *Toulmin layout*, *Paragraph map* | the writer's own choices in the page | No |
| The meaning views, and the Load map's optional norms | the optional model and data | No. These stay in the page, by design. |

**Where they go in the vignette.**
- **Section 3 (one pair):** the four portraits of the abstract and of the digest, side by side, then *Where the length sits* for the same two texts. A reader sees at once what the rewrite did to each sentence.
- **Section 4 (the corpus):** *Beside other writing*. Each of the 160 texts is a dot for reading ease and for words in a sentence, set against the band the 234,978 published abstracts make. The bands are what those writers did, and the vignette says they are not targets, as the page does.
- **Section 6 (linking):** a strip of link kinds for one pair, the way the Topic grid marks openings.

**How they are drawn.** As ggplot2 layers, set out in "ggplot2 geoms for the page's pictures" below. That section replaces an earlier proposal of three base-graphics functions.

### The predictions, fixed now

Each is a direction for the median difference within a paper, summary minus abstract. One counts as borne out if the 95% interval excludes zero in that direction.

| Count | eLife digest against abstract | PLOS author summary against abstract | Why |
|---|---|---|---|
| `flesch_reading_ease` | higher | higher, by less than eLife | Goldsack et al. (2022); Stricker et al. (2020) |
| `words_per_sentence` | lower | lower, by less than eLife | the same studies |
| `nominalization_per_1000` | lower | lower, by less than eLife | plain-language guidance against hidden verbs |
| `passive_per_1000` | lower | no prediction | eLife's stated aim, quoted above |
| `median_words_before_main_verb` | lower | no prediction | Gopen and Swan: put the subject and verb early |
| `first_person_per_1000` | **lower** | no prediction | Abstracts say "we"; digests usually speak of "Tung et al." Plain is not the same as personal. |

"By less than eLife" is tested by comparing the two journals' differences with `wilcox.test()`, unpaired. Whatever the outcome, every prediction is reported, and the vignette says plainly which ones held. A prediction that fails stays in the vignette. It shows readers that the counts can surprise.

## Building it

1. **The author decides** on the licence question above, on the ggplot2 geoms and where they live, and on whether there should be a pkgdown site (step 7).
2. **Write the sampling script before reading any texts.** `r/topicemphasis/data-raw/lay_summaries.R` fetches the two corpora, draws the sample with a fixed seed, applies the rules for setting articles aside, and writes `data/corpora/lay_summaries.jsonl` and a record of the draw. `data-raw/` goes in `.Rbuildignore`. The script names the exact JATS elements it reads; the digest is believed to be `<abstract abstract-type="executive-summary">`, and that is to be checked on the first file. It runs on a computer with network access, as the model trials do.
3. **Check the draw by rule** with a small Node or R checker: 40 pairs from each journal, every licence field CC BY 4.0, every DOI resolving to the right journal, no text under 80 words, no structured abstract. This runs before any count is looked at.
4. **Package the data.** `data/lay_summaries.rda` (compressed with xz), an Rd page that lists every article with its credit, and `LazyData: true`. A test checks that the `.rda` matches the JSONL. `tools/build_api.py` also copies `data/norms/ranges.json` into `inst/extdata/`, as it copies the bundle, and the tests fail if the copy is stale. The JSONL sits in the repository's `data/` so that the Python package and the command-line examples can use the same texts later.
5. **Draw the pictures** with the ggplot2 geoms below (if the author agrees to them and to the `terms` table). Render each next to the page's own drawing of the same text, and compare them by eye before the vignette uses them.
   - **Done, 9 December 2026.** The pair is chosen by rule: the first eLife paper the draw used, elife-34959 (2018), with a 7-sentence abstract and a 21-sentence digest.
   - **All seven pictures were drawn with `ggtopicemphasis` 0.2.0** and set beside the page's own drawing of the same text: Four portraits, Where the length sits, the Link ladder, The draft as a line, the topic grid, and the two word mosaics.
   - **The marks agree.** Each portrait cell, each verb line, each rung, dot, ring and join of the ladder, each turn of the line and each cell of the grid matches. The two mosaics give the same words, counts and italics.
   - **Both refuse the same case.** For the abstract, `te_verbs()` declines, with a message, to draw *What your sentences do* from five verbs. The page does not draw it either.
   - **Two differences, both known:**
     - The mosaics have two weights of type, not the page's range.
     - The topic grid sizes its label column by a rule of thumb. With 21 columns at 8 inches, the longest label ("pericentriolar", 14 letters) runs past the column into the grid. The vignette should give the grid a wider figure. A real fix measures the labels in physical units, a change to `ggtopicemphasis`.
   - **The subject mosaic shows the rules' misses plainly** ("known", "feed" and a surname as subjects). The vignette should say so where it shows it.
6. **Write the vignette.** Add `knitr` and `rmarkdown` to Suggests and `VignetteBuilder: knitr`. Add `r-lib/actions/setup-pandoc` to the R job in CI, so `R CMD check` builds the vignette on every push. Replace the invented essays in `docs/examples/` with a pointer to the vignette, or keep them for the shell and Python examples.
7. **A website, if wanted.** `_pkgdown.yml` in `r/topicemphasis`, built by the deploy job into `r/` beside the web page. It would be served at `benmarwick.github.io/topic-and-emphasis/r/`, which gives the vignette a link that readers without the package can open. The README's install line gains `build_vignettes = TRUE`.
8. **Check it.**
   - `R CMD check` passes in CI.
   - The vignette builds in under 15 seconds.
   - The built package stays under 1 MB.
   - Nothing reaches the network during the build.
   - The vignette is read once in full in its rendered form, as a reader would see it.
   - A second reader, a fresh agent given only the rendered page and this plan's section on what good vignettes do, lists anything unclear before release.
9. **Release** as usual, with the vignette and data named in the CHANGELOG, and the results of the predictions stated there in one line.

## ggplot2 geoms for the page's pictures

Added on 8 December 2026, at the author's request. It replaces the three base-graphics functions proposed above.

Researchers who use R mostly draw with ggplot2. The page's pictures would serve them best as layers they can facet, recolour and combine with their own. ggplot2's official way to extend it is a new `Stat` or `Geom`: a `ggproto` object that inherits from ggplot2's own and overrides a few methods. ggplot2 4.0 adds `make_constructor()` to write the `geom_*()` and `stat_*()` functions.

### The geoms

| Function | The page's picture | Takes | Needs new data? |
|---|---|---|---|
| `geom_rung()` and `geom_word_link()`, with `te_ladder()` to put them together | *Link ladder* (Old → new): one rung for each sentence, the opening in blue and the close in rose, each repeated word a dot joined to the same word in the sentence before | `sentences` and `terms` | **Yes**: a `terms` table and four columns of `sentences` (below) |
| `geom_verb_line()` | *Where the length sits*: each sentence a line set on its main verb, rose where 12 or more words come first | `sentences` | No |
| `stat_sentence()` with `geom_col()` and `geom_tile()`, and `te_portraits()` | *Four portraits of the draft*: one mark for each sentence, a gap at each paragraph break | `sentences` | No |
| `geom_cadence()` | *Cadence without the words* | `sentences` | No |
| `geom_published_band()` | *Beside other writing*: the 5th to 95th percentiles of published abstracts or of student papers that earned an A, as a band behind the dots | `documents`, and a copy of `ranges.json` | No |
| `scale_fill_length()`, `scale_fill_wait()`, `scale_fill_link()`, `scale_fill_notes()`, `theme_te()` | the page's colours and cut-offs: 12, 22 and 29 words; 8 and 12 before the verb; the five link kinds | | No |

**More of the page's pictures, by value.** Added the same evening, after a survey of every picture the page draws. Each is judged on three things: whether only this page draws it, whether it shows something a researcher can use, and what it costs.

| Function | The page's picture | Takes | Value |
|---|---|---|---|
| `geom_draft_line()` | *The draft as a line* (Length & rhythm): each sentence a run as long as its word count, turning right at every full stop, after Posavec's *Writing Without Words* | `sentences` | **High.** No new data, and a striking small multiple: 160 texts as 160 shapes, faceted by kind and journal. |
| `geom_topic_grid()` | the topic grid (Topic grid): each term used in two or more sentences, by sentence, marked where it stands in the opening (Kinnunen et al. 2012) | `terms` | **High.** It is the page's own lens, and the `terms` table makes it cheap. |
| `geom_word_weight()`, with `te_subjects()` and `te_verbs()` | *Whose story the draft tells* and *What your sentences do* (Topic position, Action in verbs): every subject, or every main verb, set as a word, larger the more sentences it heads (Brath & Banissi 2016) | `sentences`: `subject`, `main_verb` | **High** for this corpus: abstracts tell the story of "findings" and "association", summaries of "trees" and "streets". No new data. Shows the rules' misses plainly, which the help page must say. |
| `te_load_strips()` | *Where the load falls* (Load map): the portraits' strips for any measure, such as passives, hedges, noun runs or citations | `sentences` | Medium. It is `te_portraits()` with a choice of rows, so the cost is small. |
| `geom_paragraph_ladder()` | *Paragraph ladder* (Topic grid): one rung for each paragraph, joined where it takes up a word from the paragraph before | `terms` | Medium. Needs whole papers to show much, not abstracts. |
| `te_openings()` | *How your sentences open* (Topic position): a stem-and-leaf plot made of words, one stem for each word that opens more than one sentence | `sentences`: `text` | Medium. Charming, but it needs the text, so not with `include_text = FALSE`. |
| `stat_cohesion_ring()` | *Cohesion map* (Topic grid): the main terms round a ring, joined when a sentence uses both | `terms` | Low. ggraph already draws networks well; a stat that gives the pairs is enough. |

**`geom_fatfont()`, from outside the page.** Added on 8 December at the author's request. It draws FatFonts (Nacenta, Hinrichs & Carpendale 2012), numerals whose ink is in proportion to their value, so a table of counts reads both as numbers and as a heat map. It suits a matrix of notes by lens and paragraph, or a few percentages for each document.

The one R package for FatFonts is ggFatFonts (Chen Pan and Miguel Nacenta, on GitHub, not on CRAN). It is not a ggplot2 geom. It builds whole plots, draws each digit with `geom_text()` in a font registered through `windowsFonts()`, and so works only on Windows with the three typefaces installed.

A geom here would draw each digit as polygons, with no font, so it works on every graphics device and gives the same picture every time. A test (`12-fat-numerals.png`) drew single-stroke digits with the stroke weight that makes digit d ink d units of area, the method the paper describes for its Gracilia type. The measured ink came out at 7% to 62% in steps of one unit, as intended. One level (0 to 9) reads well.

Two levels (0 to 99) need a blank square kept in each tens digit for the units digit. Cut into stroke digits, that square breaks the 1 and the 4. The paper's own types solve this by being drawn around the square.

**A decision for the author:** the route for two levels.
- **Use the authors' typefaces**, traced to polygons. Their licence must be confirmed first. A 2012 news report called them open source and free to download, but names no licence.
- **Design our own digits** with paths that run around a central square.

Until then, `geom_fatfont()` can ship with one level, and a `levels` argument kept for later.

**Built, 8 December 2026 (0.57.0).** The author downloaded the glyphs from fatfonts.org. They are CC BY-SA 3.0, and the designers ask for a mention of fatfonts.org.
- **Three typefaces.** Cubica, Rotunda and Miguta are drawn from the designers' own outlines. Each digit's ink is within 2.5% of d units, and every numeral up to 999 is within 5% of its value.
- **Nesting works as designed.** The SVGs mark the slot for the next digit down, and no child digit lands on its parent's ink.
- **Gracilia is left out.** Its downloaded digits are not in proportion.
- **FatFont7 is left out.** It is a separate design by Richard Wheeler, not in proportion and with no licence stated.
- **Where it lives.** `geom_fatfont()` is the first layer of `r/ggtopicemphasis`, with one, two or three levels.

**Built, 8 December 2026 (0.58.0).** Six of the page's pictures are now in `r/ggtopicemphasis` 0.2.0: the Link ladder (`te_ladder()`, `geom_rung()`, `geom_word_link()`), Where the length sits (`te_verb_lines()`, `geom_verb_line()`), Four portraits (`te_portraits()`, `geom_portrait()`), The draft as a line (`te_draft_line()`, `geom_draft_line()`), the topic grid (`te_topic_grid()`, `geom_topic_grid()`), and the two word mosaics (`te_subjects()`, `te_verbs()`, `geom_word_mosaic()`).
- **One data function for each picture.** Each `te_*_data()` gives the positions and colours as a data frame, so a reader can draw them another way.
- **The page's own geometry is the test.** `tools/page_pictures.js` runs the page's own code (`bandOf`, `sdPath`, `MOSW` from `src/ui.js`) on the example pair, and the R tests compare each data function with it. `tests/geom_data.test.js` checks the colours, cut-offs, line widths and the portraits' four strengths against `src/head.html` and `src/ui.js`.
- **Compared by eye.** Each picture was drawn in CI and set beside the page's own drawing of the same text.
- **Where R cannot match the page.** The mosaics vary the weight of the type from 300 to 800 on the page; R draws two weights, so the upper half is bold and the count beside each word carries the number. A plot's text does not grow with the plot, so the topic grid's label column is sized by a rule of thumb.
- **Not built:** `stat_sentence()` (the portraits use `te_slot()` instead), `geom_cadence()`, `geom_published_band()`, the `scale_fill_*()` functions, and the medium and low rows of the second table.

**Left out.** Each is left out for one of three reasons:
- **New data or licensed data.** The *Phrase net* would need a table of word pairs joined by one small word. The *Abstraction heatmap* needs norms that may not be redistributed.
- **Text styling that plain ggplot2 cannot do.** The *Outline with proportions*, the *Trunk view* and *Openings and closes, side by side* would need ggtext or marquee.
- **Ordinary charts.** *Hedges against boosters*, *Wording against evidence* and *The Writer's Diet* are bars that `geom_col()` already draws. The vignette gives a few lines of code for each instead.

Mock-ups: `9-draft-as-a-line.png`, `10-topic-grid.png` and `11-whose-story.png`.

`stat_sentence()` is the piece the others share. It turns `sentence_id` and `paragraph_id` into a position with a gap at each paragraph break, as the page draws. `te_ladder()` and `te_portraits()` return ordinary ggplot objects, so a reader can add `facet_wrap(~ doc_id)` or `theme()` to them.

Every geom takes the tables, not a `te_result`, so it works on tables from the command-line tool or the Python package read back from CSV. The geoms draw. They make no note and change no count.

### The data the ladder needs

The ladder joins each content word to the same word in the sentence before, and marks each sentence's opening and close. The engine works all of this out for the page, but the three tables do not carry it. The addition, made once in `api/core.js`, would reach the command-line tool and both packages:

- **A fourth table, `terms`:** one row for each content word in each sentence.
  - It holds `doc_id`, `sentence_id`, `paragraph_id`, `word_index` (its position in the sentence, counting words from 1), `in_opening`, `in_close`, `prev_word_index` (where the same word stands in the sentence before, empty if it is not there) and `seen_before` (used earlier, but not in the sentence before).
  - It also holds `word` and `term` (the word as written, and the form the rules match on).
  - With `include_text = FALSE`, `word` and `term` are left out. The positions and flags stay, so the ladder can still be drawn without a word of the text.
- **Five columns in `sentences`:** `opening_start`, `opening_end`, `close_start` and `close_end` in words, and `progression`. `progression` is the page's thematic progression: same topic, from the close, back to an earlier topic, new, and so on.

This changes the schema and the shared cases. It changes no note, which `tools/diff_engine.js` should confirm, and it gets the usual version bump and CHANGELOG entry. It also makes two more of the page's pictures possible later: the topic grid itself (terms by sentence) and the *Paragraph ladder*.

### Where the geoms live

**A decision for the author.** The choices are a companion package, `r/ggtopicemphasis`, or the geoms inside `topicemphasis` with ggplot2 added to Imports. I recommend the companion package:
- `topicemphasis` keeps its two dependencies, jsonlite and V8. ggplot2 brings about twenty more.
- The geoms need only the tables, which any of the three tools can write.

The companion would import ggplot2 and grid, suggest `topicemphasis` and `vdiffr`, and live and release beside the core package in this repository. The vignette planned above would then draw its pictures with these geoms. It would load them only when they are installed (`eval = requireNamespace("ggtopicemphasis")`), so the core package still checks without them.

### Testing them

R is not installed in the cloud workspace, so the R job in CI is the test bed:

- **Data tests.** `layer_data()` on the shared cases gives the positions the page draws for the same text. A small Node script writes the page's own positions for those cases, from the ladder and portrait code in `src/ui.js`, as the expected values.
- **Picture tests.** `vdiffr` snapshots of each geom on two real texts.
- **A gallery to look at.** CI saves a PNG of each geom as a build artifact, and each one is checked by eye against the page's own drawing before release.

### Mock-ups

`8-link-ladder.png` (8 December) draws the ladder from the engine's own data for a stand-in pair, as `geom_rung()` and `geom_word_link()` would. Plots 1 to 7 show the others. They were made in Python, since R is not installed here.

## Later: a second article, before and after peer review

eLife now publishes reviewed preprints that authors revise after peer review: a version 1, then a revised version 2. Pairs of abstracts before and after revision are the closest thing in the open literature to what the web page asks students to do. An article for the website only, not shipped with the package, could ask which counts move when authors revise under review. First check that both versions' abstracts can be fetched in bulk, and under what licence. It is left out of the first vignette to keep that one short.

## What it will not show

- **Real, but not a sample of science.** The texts come from two biomedical journals. The results describe these texts, not scientific writing at large.
- **The design cannot separate who writes the summary from where it appears.**
- **Counts describe sentences.** They do not show that a reader understood more, as Stricker et al. (2020) note for readability formulas.

## Sources

Practice:

- Wickham, H., & Bryan, J. (2023). *R Packages* (2nd ed.). O'Reilly. Chapter 17, "Vignettes": <https://r-pkgs.org/vignettes.html>
- rOpenSci software review editorial team. (2026). *rOpenSci Packages: Development, Maintenance, and Peer Review* (version 1.0.0). Zenodo. Sections 1.7 and 1.8: <https://devguide.ropensci.org/pkg_building>
- Bioconductor. *Bioconductor Package Contributions*, chapter "Documentation": <https://contributions.bioconductor.org/docs.html>
- Lee, B. D. (2018). Ten simple rules for documenting scientific software. *PLOS Computational Biology*, 14(12), e1006561. <https://doi.org/10.1371/journal.pcbi.1006561>
- Ooms, J. (2019, December 8). How to precompute package vignettes or pkgdown articles. rOpenSci blog: <https://ropensci.org/blog/2019/12/08/precompute-vignettes/>
- Morgan, M. (2019, November 26). Re: Submitting a package with heavy data and vignette. bioc-devel mailing list: <https://stat.ethz.ch/pipermail/bioc-devel/2019-November/015838.html>
- Williams, J. M., & Bizup, J. *Style: Lessons in Clarity and Grace*. Pearson. Recommended in Wickham & Bryan, ch. 17.

Texts and earlier studies:

- Gopen, G. D., & Swan, J. A. (1990). The science of scientific writing. *American Scientist*, 78(6), 550–558. <https://www.americanscientist.org/node/924>
- King, S. R. F., Pewsey, E., & Shailes, S. (2017). Plain-language summaries of research: An inside guide to eLife digests. *eLife*, 6, e25410. <https://doi.org/10.7554/eLife.25410>
- Goldsack, T., Zhang, Z., Lin, C., & Scarton, C. (2022). Making science simple: Corpora for the lay summarisation of scientific literature. In *Proceedings of the 2022 Conference on Empirical Methods in Natural Language Processing* (pp. 10589–10604). Association for Computational Linguistics. <https://doi.org/10.18653/v1/2022.emnlp-main.724>
- Plavén-Sigray, P., Matheson, G. J., Schiffler, B. C., & Thompson, W. H. (2017). The readability of scientific texts is decreasing over time. *eLife*, 6, e27725. <https://doi.org/10.7554/eLife.27725> (the source of the abstract bands in `ranges.json`)
- Stricker, J., Chasiotis, A., Kerwer, M., & Günther, A. (2020). Scientific abstracts and plain language summaries in psychology: A comparison based on readability indices. *PLOS ONE*, 15(4), e0231160. <https://doi.org/10.1371/journal.pone.0231160>
- eLife: all articles CC BY 4.0, corpus as XML on GitHub: <https://developers.elifesciences.org>
