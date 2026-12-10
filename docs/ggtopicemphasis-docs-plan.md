# Plan: the documentation of ggtopicemphasis

A review of the package's documentation as it stands at 0.3.0 (repository 0.60.0, 9 December 2026), and a proposal. The aim is two things the docs lack:
- **one clear entry point** for a new user;
- **one deep dive** into everything the package can do.

It builds on [ggtopicemphasis-vignette-plan.md](ggtopicemphasis-vignette-plan.md). It changes that plan in one way: the Darwin study becomes a case study, not the entry point.

## What a reader meets today

| Place | What it is | Length |
|---|---|---|
| README (also the website's home page) | What the package is, install, seven one-line calls, a table of functions, FatFonts | 77 lines, no picture |
| `vignette("ggtopicemphasis")`, the website's "Get started" | *Testing Claims About Darwin's Revisions*: a research article. Six claims from Darwin scholarship, 11 paired Wilcoxon tests with BH adjustment, Fisher and Poisson tests, verdicts, 30 references | 776 lines |
| `articles/darwin-revises-darwin` | A statistical supplement to that article | 272 lines |
| `articles/gallery` | Each picture in light and dark | 114 lines |
| Help pages | Nine Rd files, one per picture family plus style and FatFonts | 16 to 74 lines each |
| `_pkgdown.yml` | A reference index grouped by picture; navbar links to topicemphasis and the web app | good as it is |

The parts are good: the pictures, the data functions, the grouped reference, the Darwin data. The problems are in what comes first and how the depth is spread.

## What is wrong, in order of how much it costs a reader

1. **"Get started" doesn't get anyone started.**
   - **What it is:** a research article.
   - **What comes first:** a 330-word abstract, then 5 sections of literature, then a 50-line chunk of statistics. Only then, at line 133, comes the first picture.
   - **Patchwork:** that first picture needs patchwork.
   - **No plain answer:** nowhere does the page show plainly how to draw a picture of your own text. That answer is in section 9.3, at the end.
2. **The depth is spread across three documents and organised by Darwin's claims, not by the package.**
   - To learn what `te_ladder_data()` returns, a reader has to find it inside Claim 2.
   - To learn what `scale` does, they have to find it in a help page.
   - To learn how to combine pictures, they have to infer it from patchwork calls scattered through the claims.
   - No document walks through one picture from its data to its layers to the whole plot.
3. **Nothing says what each function needs.**
   - **Unstated inputs:** each function needs certain columns: `te_ladder_data()` reads five columns of `terms`, and the mosaics read `subject_kind` or `verb_kind`. That is stated only in error messages.
   - **Data without a codebook:** `te_example("origin")` returns five tables. `chapters` alone has 59 columns, and they have no codebook.
   - **The CSV route is hidden:** using CSV from the command-line tool or Python works, because "true" and "false" are converted, but the only mention is one chunk that is not run.
4. **The README, which is also the website's home page, has no picture.** It is a package of pictures.
5. **Numbers typed into prose and titles.** Some titles and text carry figures typed by hand, not computed: "12 sentences · 81.8% overlap", "Mean 56.2 words", "`10.34` to `9.67`", "`191` to `274`". The rule in the plan is that every figure in prose is computed inline, so that it cannot drift from the data.
6. **The reading check is described as human marking, but no person did it.**
   - **What the text says:** the vignette and the article say "We hand-marked the grammatical subject and main verb of all 95 sentences."
   - **What happened:** the table was filled by a Claude session. The marking page (`tools/reading_check/`, published as *Marking Darwin*) exists so that a person can do it.
   - **Until then:** the text should say who marked them, and the figures 85.3% and 86.3% should not be presented as human agreement.
7. **The register breaks the project's own rules for prose.** `CLAUDE.md` asks for plain words and short sentences, and for a count that says what it counts and what it cannot tell. Three things in the vignette go against this:
   - sentences of 60 words and more;
   - verdict words like "Challenged", "Supported and sharpened", "refutes" and "vindicating";
   - claims stronger than counts of fixed word lists can carry.
8. **Uneven setup.** The vignette draws at `dpi = 120, fig.retina = 1`, which is soft on high-resolution screens. The gallery draws at 144 × 2. Half the vignette's figures are skipped without patchwork, and the text still refers to them.
9. **Thin help pages.**
   - Each example is one line, on the stand-in pair.
   - There is no `\seealso` between related pictures.
   - The package page does not map the family.
   - `te_example()` is documented inside the page for `te_palette()`, under `\docType{data}`.

## The proposed shape

```
README / home   ->  one picture, three lines of code, a strip of seven thumbnails, "Get started"
Get started     ->  vignette("ggtopicemphasis"): 10 minutes, one text, every picture once, your own text
The pictures in depth  ->  one long article: every picture's anatomy, every option, recipes, limits
Case study: Darwin revises Darwin  ->  the research article and its supplement, merged
Reference       ->  as now, with a picture at the head of each group and fuller help pages
```

The gallery goes into the deep dive. Each picture's section there opens with it in light and dark, so there is one fewer place to look.

## 1. README and home page

- **One picture first:** the link ladder of Darwin's closing paragraph, 1859, drawn by `te_ladder(te_example("origin"), "origin-1859-closing")`, saved as `man/figures/README-hero.png` at 1400 × 700.
- **Then install, then three lines of code** that draw it.
- **A strip of seven thumbnails,** one per picture, each linking to its section of the deep dive. Make them with a short script, `data-raw/figures.R`, so they never go stale. The same script makes the 350 × 300 thumbnail for the ggplot2 extensions gallery.
- **Keep:** the sentence "The layers draw. They make no note and change no count."
- **Move:** the table of functions and the FatFonts section to the deep dive. Leave a link to each.
- **Cut** the paragraph on how the tests check the page's geometry down to one sentence with a link. It matters, but not before a reader has seen a picture.

## 2. Get started: `vignettes/ggtopicemphasis.Rmd`

**Title:** "Get started with ggtopicemphasis". It should take 10 minutes to read and build in under 15 seconds.
- **Packages:** no patchwork and no statistics. It uses only ggplot2 and the package.
- **Text:** one real text throughout, Darwin's closing paragraph and Introduction from `te_example("origin")`. It is short, famous and in the public domain.
- **Setup:** one setup chunk with `dpi = 144` and `fig.retina = 2`, and a `fig.alt` on every figure.

| # | Section | What it holds |
|---|---|---|
| 1 | *(opening, no heading)* | Two sentences on what the package does, then the hero ladder and the one line that draws it. |
| 2 | The tables the pictures read | `origin <- te_example("origin")`; `names(origin)`; three columns of `origin$sentences` shown with `head()`. One sentence: the tables come from the Topic & Emphasis rules, by way of `topicemphasis`, the command-line tool or the Python package. |
| 3 | Seven pictures, one text | Each picture once, on the Introduction (1859), one line of code each. Each gets one sentence on the question it asks, in the page's words: *Where the length sits*, *Four portraits*, *Link ladder*, *Topic grid*, *Whose story the draft tells*, *What your sentences do*, *The draft as a line*. No interpretation of Darwin beyond one plain sentence per figure, computed inline. |
| 4 | Three ways to draw each picture | The same ladder three ways: `te_ladder()`; then `ggplot() + geom_rung(d) + geom_word_link(d)` from `d <- te_ladder_data(...)`; then one line of what `d` holds. This is the idea that unlocks the rest of the package, so it gets its own section. |
| 5 | Your own text | Three routes, the first run for real: (a) read the shipped CSVs back with `read.csv()` and draw them, which proves the CSV route works; (b) `topicemphasis::te_analyse()`, not run; (c) the command-line tool and Python, one line each, not run. |
| 6 | Make it yours | `dark = TRUE`; `base_size`; the fonts option; adding `labs()` and `theme()` to a `te_*()` plot. Four short chunks. |
| 7 | Where next | The deep dive, the case study, the reference, the web app. One line each. |

## 3. The deep dive: `vignettes/articles/pictures-in-depth.Rmd`

**Title:** "The pictures in depth". This is the single place for everything the package can do. It is long and meant to be scanned, so it starts with a row of section links.

### The pictures, in the same order as Get started

Each picture gets the same seven parts, so a reader learns the shape once:

1. **The question.** The page's lens and question, and what the picture draws, in two sentences.
2. **How to read it.** One figure annotated with `annotate()`: arrows and labels on the marks themselves, such as "the opening (topic)", "a link back to the sentence before", "a word met earlier, not just before", "a sentence past the 40-word cap". This is the largest gap in today's docs, and the most useful addition.
3. **Light and dark.** The picture both ways. This is the gallery's job, done here.
4. **The data behind it.** `str()` of the `te_*_data()` result, and a table of what each column means. Say where each value comes from in the input: for example, `at = word_index - 0.5` in the ladder's dots.
5. **Built from layers.** The whole `te_*()` plot rebuilt from `ggplot()`, the `geom_*()` layers and the scales and theme it uses, so a reader can change any part. A test checks that the rebuilt plot and `te_*()` give the same layers.
6. **Options.** Every argument with a small example where it changes the picture:
   - `doc_id`, `dark`, `base_size` and `scale`;
   - `by` for the grid;
   - `ncol` for the draft line;
   - `what` and `size` for the mosaics;
   - `width` and `square` for the portraits.
7. **Limits.** What the rules and the picture cannot show:
   - the ladder: the 40-word cap, paragraphs of one sentence left out, synonyms and pronouns not linked;
   - the mosaics: at least 6 sentences, and only two weights of type in R;
   - every picture: a dashed line where no verb was found, and what that means.

   Each working cut-off from `te_cutoffs` is named as the page's own, not a published norm.

### Then the chapters that apply to every picture

- **The input tables.** For each function, the tables and columns it reads (from the `te_need()` calls; listed below). How "true" and "false" from CSV are handled. What happens with several documents: the portraits and the draft line take a vector of `doc_id`s, and the others take one.
- **The style system.**
  - `te_palette()`, with its 13 colours drawn as swatches in light and dark;
  - `te_cutoffs`, as a table with what each value controls;
  - `theme_te()`;
  - the fonts option, with how to install or register the page's faces using `systemfonts`.
- **Putting pictures together.** Facets where a function supports them. patchwork for side by side, as an optional chunk. Small multiples of many documents with `lapply()`. A loop that draws one file per document.
- **Saving.** `ggsave()` sizes that suit each picture: the ladder grows with its sentences, the mosaics with their words. Use `ragg` for PNG and `svglite` for SVG. Embed the fonts.
- **Your own pictures from the data.** The arcs remix from today's vignette, plus one more. For example, the verb lines in polar co-ordinates, or the topic grid as a heat map, to show that the data are the reader's to draw.
- **FatFonts.**
  - the idea: ink in proportion to value;
  - one and two levels;
  - the three faces side by side;
  - when to use them: tables of counts up to 99 at two levels;
  - how to label a FatFont table so a reader can decode it;
  - the credit the licence asks for.
- **How the pictures match the page.** The two tests, in plain words. A side-by-side image of the page's ladder and `te_ladder()` for the same text. The one difference: the mosaics' weights.

### Columns each function reads (from the code)

| Function | `sentences` | `terms` |
|---|---|---|
| `te_draft_line_data()` | doc_id, sentence_id, paragraph_id, n_words | |
| `te_verb_line_data()` | doc_id, sentence_id, paragraph_id, n_words, words_before_main_verb | |
| `te_portrait_data()` | doc_id, sentence_id, paragraph_id, n_words, words_before_main_verb, link, notes | |
| `te_ladder_data()` | sentence_id, paragraph_id, n_words, opening_start, opening_end, close_start, close_end | sentence_id, word_index, in_opening, prev_word_index, seen_before |
| `te_topic_grid_data()` | *(paragraph_id, through the terms)* | sentence_id, grid_rank, before_main_verb |
| `te_mosaic_data("subjects")` | subject, subject_key, subject_kind | |
| `te_mosaic_data("verbs")` | verb_base, verb_kind, verb_passive | |

The same table goes into a new help page (below), so it is in R as well as on the website.

## 4. Case study: Darwin revises Darwin

**Merge** today's vignette and `darwin-revises-darwin.Rmd` into one article, `vignettes/articles/darwin.Rmd`. The research is real work and worth keeping, but as a case study the reader chooses to open.

**Five changes:**
1. **The reading check.**
   - **Until a person has marked the sentences:** say plainly that the "true" readings were filled in by a model, and that no person checked them. Do not call them hand-marked.
   - **When the marks from *Marking Darwin* come back:** replace `data-raw/origin_reading_check.csv` with them, recompute the counts, and say who marked them.
2. **Every figure computed inline,** in titles too. Build titles with `sprintf()` from the data, as some chunks already do.
3. **Plain words.**
   - Sentences under about 30 words.
   - Replace the verdict labels with what the counts show, and what they cannot show. For example: "Shorter in 13 of 15 chapters; the counts cannot say whether the prose became clearer."
   - Keep the tests, but report them as what they are: paired tests on 15 chapter pairs, with the BH adjustment named.
4. **One setup for figures, the same as the other two documents.** Patchwork figures in this article only, with patchwork in Suggests.
5. **References checked once more** against their DOIs, as `CLAUDE.md` asks, since there are 30.

## 5. The help pages

- **A new page, `?te_tables`:** what the pictures read. It holds the table of columns above, how to get the tables from R, the command-line tool or Python, the CSV conversion, and one runnable example that reads the shipped CSVs.
- **A page of its own for `te_example()`.** Move it out of `te_style.Rd`. Give it a `\format` that describes each of the five Darwin tables and their columns, as a codebook. The 59 columns of `chapters` can be grouped (counts, rates per 1,000, notes by lens) rather than listed one by one.
- **The same sections on every picture's page:**
  - **Reading the picture:** what each mark means.
  - **Input:** the columns, with a link to `?te_tables`.
  - **Limits.**
  - **See also:** the other pictures in the same lens set, plus `te_palette()` and the deep dive's section.
- **Examples** that show all three forms (data, layers, plot) on the Darwin data, not only the pair. Keep them fast; each help page's examples should run in under a second.
- **The package page** (`?ggtopicemphasis`): a short map of the seven pictures and the three forms, and links to `vignette("ggtopicemphasis")` and `?te_tables`.
- **Keep them hand-written.** The pages stay hand-written Rd. Do not run `devtools::document()`.

## 6. The website (`_pkgdown.yml`)

- **Navbar:** Get started · Reference · The pictures in depth · Case study: Darwin · topicemphasis · Web app.
- **The reference index:** each group gets a `desc:` with its thumbnail and the page's question. pkgdown renders Markdown and images there. Add `te_tables` and `te_example` to a group called "The tables".
- **Pages:** remove the gallery as a page, with a redirect to the deep dive (pkgdown's `redirects:`), so old links still work.
- **Look:** keep the bslib faces and colours as they are; they already match the page.

## Building it

1. **Write `data-raw/figures.R`:** the hero, the seven thumbnails and the extension-gallery thumbnail. Commit the images it makes.
2. **Write the new README.**
3. **Write Get started** to the table in section 2. Check that it builds in under 15 seconds, without patchwork.
4. **Write the deep dive,** one picture at a time, the ladder first, since it is the hardest to read and gains most from annotation. Add the test that a rebuilt plot matches `te_*()`.
5. **Write `?te_tables` and the new `?te_example`,** then the sections on each help page.
6. **Merge the Darwin documents** into the case study and make the five changes. The reading check waits for the marks from *Marking Darwin*.
7. **Update `_pkgdown.yml`,** with the redirect from the gallery.
8. **Check it:**
   - `R CMD check` passes in CI;
   - every figure has alt text;
   - no figure in prose or in a title is typed by hand, which a reviewer can check by searching the Rmd for digits outside chunks;
   - the site is read once in full as a new user would read it;
   - a fresh reader (an agent given only the rendered Get started) can draw a picture of their own CSV without asking anything.
9. **Release:** `ggtopicemphasis` 0.4.0, with a CHANGELOG entry that names what moved and why.

## Decisions (settled with the author, 9 December 2026)

1. **Get started becomes a short tutorial.** The Darwin study moves to an optional case study article.
2. **Darwin throughout.** Get started and the deep dive draw on `te_example("origin")`, with the closing paragraph and the Introduction. They do not use the stand-in pair.
3. **The gallery folds into the deep dive,** with a redirect from its old address.
4. **The reading check:** say now that a model filled in the "true" readings and no person checked them. Replace them with the author's marks from *Marking Darwin* when those come back.
5. **The case study keeps its academic register and its statistics as they are.**
   - Its p-values and BH-adjusted tests stay unchanged.
   - Of the five changes in section 4, items 3 (plain words) and 5 (the further check of references) are dropped.
   - Items 1 (the reading-check wording), 2 (figures computed inline) and 4 (one figure setup) stay.
   - Add a line to `CLAUDE.md` saying that the Darwin case study is written as a journal article, an exception to the rules for prose, and that every other document keeps them.
6. **Everything else in the plan goes ahead:** the annotated "how to read it" figures, `?te_tables` and the codebook for `te_example()`, and the README hero with its thumbnails.
7. **Who builds it.** This cloud session writes everything and pushes to a branch, `docs-ggte`. CI runs `R CMD check` and renders the vignette, the articles and the figures. The figures are reviewed from CI before merging to main.
