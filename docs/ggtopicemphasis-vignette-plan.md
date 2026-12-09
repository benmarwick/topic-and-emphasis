# Plan: a vignette for ggtopicemphasis

A plan for the first vignette of `ggtopicemphasis`, written on 9 December 2026 against version 0.2.0. It covers:
- what the best vignettes for ggplot2 extensions do;
- the text the vignette reads;
- the figures, in order;
- the look;
- the steps to ship it.

The vignette for `topicemphasis` has its own plan, [r-vignette-plan.md](r-vignette-plan.md). The two are meant to be read side by side:
- **`topicemphasis`'s vignette asks a question of a corpus,** and its pictures support the answer.
- **This one is about the pictures,** and a real text gives them something to show.

## What the package has now

- **Six of the page's pictures,** each in three forms:
  - a data function (`te_*_data()`);
  - one or more layers (`geom_*()`);
  - a whole plot (`te_*()`).
  The six are the Link ladder, Where the length sits, Four portraits, The draft as a line, the topic grid, and the two word mosaics (*Whose story the draft tells* and *What your sentences do*).
- **`geom_fatfont()`:** numerals whose ink is in proportion to their value, in three typefaces.
- **The page's style:** `te_palette()`, `te_cutoffs`, `theme_te()`.
- **One example:** `te_example()`, a short abstract and summary already analysed. It is a stand-in written for the repository, not a published text.
- **Tests against the page's own geometry.** `tools/page_pictures.js` runs the page's drawing code, and `tests/geom_data.test.js` checks colours, cut-offs and line widths against `src/head.html` and `src/ui.js`.
- **Hand-written documentation, no roxygen.** `NAMESPACE` and every Rd file are written by hand.
- **Not yet available:** no vignette, no pkgdown site, not on CRAN.
- **Dependencies.** It needs only ggplot2, grid, stats and utils. It does not need `topicemphasis`, because it reads the tables, wherever they came from.

## What the best vignettes for graphics packages do

From the sources at the end. The ten points in the other plan still hold: teach a task, real data that ships with the package, run all the code, quick builds, plain metadata, cite and end with the session, plain words. These are the points that are particular to a package of pictures.

1. **Open with the picture the package exists to draw.** ggrepel's "Getting started" puts `geom_text()` and `geom_text_repel()` side by side before anything else, so the reader sees the problem and the fix at once. Here, the first figure is the Link ladder of a real paragraph.
2. **Give the family a map.** ggdist opens its slabinterval vignette with a roadmap figure: every shortcut geom, drawn, beside the one meta-geom it comes from. Here, one small table lists the six pictures, the page's question each belongs to, and the tables each needs.
3. **Keep "Get started" short, and put the depth in articles.** patchwork has one short "Getting started" and separate guides: assembly, layout, annotation, multipage. ggridges has an introduction and a separate gallery. Here: a "Get started" of about 15 minutes, a long article on one text, and a gallery.
4. **A gallery of real data stories.** ggridges' gallery takes each picture from a real data set, with its code. It is the page people bookmark, and where the extension gallery's thumbnail comes from.
5. **Set the look once, in the setup chunk.** ggdist sets `theme_set(theme_ggdist())` at the top of each vignette, so every figure matches. Here the `te_*()` functions are already themed. The setup chunk sets the graphics device and figure size once, and nothing after it changes them.
6. **Alt text on every figure.** knitr's `fig.alt` chunk option sets alt text apart from the caption. pkgdown asks for it on every plot in a vignette. The page already writes alt text for its gallery (see the README), so the vignette should be as good. Alt text is written from the figure's own data, with inline R, so it cannot drift.
7. **Expect readers on the website.** R Packages (ch. 17) prefers vignettes read on the package's website to `browseVignettes()`. pkgdown calls them "articles". Most readers of a package that is not on CRAN will meet it there.
8. **Show the principle behind each mark.** Wilke's principle of proportional ink, and his redundant coding: say a thing twice, in colour and in shape, so a legend is rarely needed. The pictures already follow both. The topic grid's filled dot or ring says the same as its colour, and FatFonts are proportional ink made into a numeral. Saying so tells a reader why the pictures look as they do.
9. **Be findable.** The ggplot2 extensions gallery lists an extension with a thumbnail of 350 by 300 pixels, made to look good on a retina screen. The gallery article makes that thumbnail.

## The text: Darwin revises Darwin

The pictures need a real text. For the vignette to show what they are for, it should be one the writer revised. Darwin's *On the Origin of Species* has both:
- it is scientific prose;
- it went through six editions in Darwin's lifetime, and he revised each one himself;
- all are in the public domain.

Bordalejo's online variorum counts about 2,250 changes in sentences and more than 15,000 changes in words or phrases across the six British editions, from 1859 to 1872.

The first edition (1859) and the sixth (1872) are both on Project Gutenberg, as ebooks #1228 and #2009. Darwin's revision is real, public and free to ship. No student draft, no in-copyright paper, and no invented text could show the same.

**What is taken, by rule, before any picture is drawn:**
- the Introduction, whole, in both editions;
- the closing paragraph of the book ("It is interesting to contemplate an entangled bank…"), in both editions;
- the first paragraph of each chapter, in both editions, matched by title. The 1872 edition adds a chapter, "Miscellaneous Objections to the Theory of Natural Selection"; it is kept, and marked as new.

That is about 12,000 words in all. The rule is written in the script before it runs, and every passage taken is listed.

**A reading check, before any prose is written.** The rules were built for present-day scientific English. Darwin writes long sentences joined by semicolons, and some of his grammar is old. Before the vignette says anything about his sentences:
- mark by hand the main verb and its subject in every sentence of the Introduction (about 60 sentences, in each edition);
- count how often the rules agree;
- report the count in the vignette's section on what the pictures cannot tell;
- if the rules miss more than one main verb in four, use the chapter openings and the closing paragraph alone, which are shorter, and say why.

**Every figure in the prose is computed inline** with `` `r ...` ``, so the text cannot drift from the code. No claim about Darwin's revision is written before the code that measures it has run.

**The data ships with the package,** so the vignette needs neither `topicemphasis` nor a network connection:
- `inst/extdata/origin_sentences.csv`, `origin_terms.csv` and `origin_documents.csv`, with the text, since it is in the public domain;
- read by `te_example("origin")`. `te_example()` with no argument keeps returning the example it returns now;
- made by `r/ggtopicemphasis/data-raw/origin.R`, which is already in `.Rbuildignore`. The script:
  1. fetches the two ebooks;
  2. strips Project Gutenberg's header and footer;
  3. takes the passages by the rule above;
  4. runs `topicemphasis::te_analyse()`;
  5. keeps the columns the pictures use.

  It needs the network, so it runs on a computer that has it, not in CI.
- A test checks that the CSVs match what the script would write, from a stored hash of each passage.
- The help page for `te_example()` credits the two editions, the Gutenberg ebook numbers and the variorum.

## The vignette: "Get started with ggtopicemphasis"

`vignettes/ggtopicemphasis.Rmd`, so that pkgdown gives it the "Get started" link.
- **Length and build:** about 15 minutes to read, and under 20 seconds to build.
- **Size:** ten figures, and the page under 2 MB.
- **What it uses:** ggplot2 and the package. It also uses patchwork where two figures sit side by side, with `eval = requireNamespace("patchwork", quietly = TRUE)`, so it still builds without it.

Each picture gets a section headed by the question the page asks, in the page's own words. Check every heading against `GNAME` and the lens names in `src/ui.js` before writing it. Each section follows the same order:
1. one sentence on what the picture draws;
2. the one line of code;
3. the figure;
4. one sentence, computed inline, on what to look for in it;
5. one sentence on what it cannot tell.

The fixed order is part of the elegance: a reader learns the shape once.

| # | Section | Figure | Text | What it shows |
|---|---|---|---|---|
| 1 | *(opening, before any heading)* | `te_ladder()` | the closing paragraph, 1859 | The hero image. Five sentences as rungs; each repeated word a dot joined to the same word in the sentence before; the openings in blue. One sentence under it says what a rung is. |
| 2 | The six pictures | a table, no figure | | The map (point 2 above): picture, the page's question, the function, the tables it needs. |
| 3 | Where does the length of each sentence sit? | `te_verb_lines()` | the Introduction, 1859 | Each sentence a line set on its main verb. Darwin's long sentences mostly put their length after the verb, where readers can carry it; the count of those that do not is given inline. |
| 4 | Four portraits of the draft | `te_portraits()` | the Introduction, 1859 and 1872 | The two editions side by side, one column each. What the reader sees is what Darwin changed, sentence by sentence, without reading a word. |
| 5 | Does each sentence start from what the reader knows? | `te_ladder()` | the closing paragraph, 1859 and 1872 (patchwork) | The hero again, beside its revision. The 1860 edition added "by the Creator" to the last sentence, and 1872 keeps it. The ladder shows whether the revision changed what each sentence picks up. |
| 6 | Which terms does the draft keep using? | `te_topic_grid()` | the Introduction, 1872 | "species", "variation", "selection" across the sentences: filled where a term stands before the main verb, as the topic. |
| 7 | Whose story does the draft tell? | `te_subjects()` | all chapter openings, 1859 | Every subject, set as a word. Is it a book about "we", about "species", or about "natural selection"? |
| 8 | What do the sentences do? | `te_verbs()` | the same | The main verbs. How much is "be" and "have", and how much is action? |
| 9 | The draft as a line | `te_draft_line(ncol = 5)` | every chapter opening, 1859 | Fifteen small multiples, one shape per chapter: a book's fingerprint. After Posavec's *Writing Without Words*, which the vignette credits. |
| 10 | Numbers you can see | `geom_fatfont()` | notes by lens and chapter, 1859 | A table of counts that is also a heat map. Show the one-level digits first, then two levels. |
| 11 | Make them yours | three short figures | | (a) `te_portraits(dark = TRUE)`. (b) A layer in a plot of the reader's own: `geom_verb_line()` with `facet_wrap(~ edition)`. (c) A remix from a data function: the ladder's links drawn as arcs with `geom_curve()` from `te_ladder_data()`, to show that the data are theirs to draw. |

Then, with no figures:
- **Your own tables.** The tables can come from `topicemphasis::te_analyse()`, the command-line tool or the Python package, read back from CSV. Give one chunk of each, not run.
- **How the pictures are checked against the page.** Two sentences on the tests. Then one image, made by `tools/` and stored in `vignettes/`: the page's own Link ladder and `te_ladder()` for the same text, side by side.
- **What the pictures cannot tell.** The reading check's counts. A picture shows where words sit, not whether the sentence is good. The rules read present-day English best. The ladder stops at 40 words, the page's own cap, and several of Darwin's sentences pass it. Nothing in a picture is a score.
- **References and the session.**

## The articles, on the website only

Each goes in `vignettes/articles/`, which is left out of the package build, so they may be longer and slower than a vignette. They still run offline from the shipped data.

1. **"Darwin revises Darwin."** The whole of section 4 of the plan above, at length. Every passage in both editions, with the pictures in pairs. One question per section, answered by counts computed inline:
   - Where did the sentences grow?
   - Which openings changed what they pick up?
   - Did the subjects shift from "we" to "natural selection"?

   It ends with the reading check in full. It is the showpiece: a famous revision, read as pictures.
2. **Gallery.** Every `te_*()` function and every layer, each drawn on three texts, in light and in dark, with the code folded under it. It is ggridges' gallery, for this package. The thumbnail for the ggplot2 extensions gallery is cut from it.
3. **"1859: two openings"** (optional, for delight). Darwin's Introduction and the first chapter of Dickens's *A Tale of Two Cities*, published the same year, drawn as lines side by side. Dickens's first sentence is one famous long run. It could add a few more first chapters in the public domain: Austen (1813), Melville (1851), Woolf (1925, in the public domain in the United States). It would be a small homage to Posavec's *First Chapters* drawings. It must:
   - credit her;
   - copy none of her images;
   - say plainly that the rules were built for scientific prose, so this is play.

## The look

- **The page's faces.** The pictures should be set in Newsreader, IBM Plex Sans and IBM Plex Mono, as the page is. Today the package names the generic families (`serif`, `sans`, `mono`), so a reader gets their system's defaults.
  - **The fix:** one option, `options(ggtopicemphasis.fonts = c(text = "Newsreader", ui = "IBM Plex Sans", mono = "IBM Plex Mono"))`. Every picture would read it, and it would fall back to the generic families when a face is not installed. It is a small API change, with a test and a CHANGELOG line.
  - **In CI and the pkgdown build:** fetch the three faces from the Google Fonts repository on GitHub, register them with `systemfonts`, and draw with `ragg`. The website's figures then match the page.
- **One device and one size for every figure.**
  - The device and resolution: `dev = "ragg_png"`, `dpi = 144` and `fig.retina = 2`.
  - The size: `fig.width = 7` and `out.width = "100%"`. Each picture sets only its height, from its own content, through a small helper in the setup chunk.
- **The page's colours, checked.** Before release, simulate the three common colour-vision deficiencies on each figure (with `colorspace`, at build time only, and not a dependency). Report whether the ladder's blue and rose, and the grid's teal, stay apart. Where they do not, the shapes already carry the difference (point 8); say so.
- **The website,** if the author wants one:
  - `_pkgdown.yml` in `r/ggtopicemphasis`, built by the deploy job and served at `benmarwick.github.io/topic-and-emphasis/ggtopicemphasis/`;
  - Bootstrap 5, with `bslib` set to the page's faces and colours;
  - a reference index grouped by picture;
  - the hero image on the home page.
- **Prose.** The page's rules hold: plain words, short sentences, a note is a question, a count says what it counts and what it cannot tell, and nothing is called a score. Every section heading is the page's own question.

## Building it

1. **The author decides** the questions below.
2. **Write `data-raw/origin.R` before reading any of the texts closely.** Write the rule for the passages into the script. Run it on a computer with network access. Commit the CSVs and the list of passages.
3. **Run the reading check.** Mark the Introduction by hand, count, and write the counts down before any prose.
4. **Add `te_example("origin")` and the fonts option,** with their tests and help pages. These are hand-written Rd files; do not run `devtools::document()`.
5. **Add one Darwin passage to the faithfulness tests.** Pick one with sentences over 40 words, so the ladder's cap is tested. Regenerate `page_pictures.json` with `tools/page_pictures.js`. Compare the six pictures by eye with the page's own drawing of that passage.
6. **Write the vignette:**
   - add `knitr` and `rmarkdown` to Suggests, with `VignetteBuilder: knitr`, and `patchwork` to Suggests;
   - give every figure its `fig.alt`, computed from the data;
   - `R CMD check` in the `r-geoms` CI job builds it on every push, and setup-pandoc is already there.
7. **Write the articles,** the gallery first, since the extension gallery's thumbnail and the README's hero come from it.
8. **Check it:**
   - `R CMD check` passes in CI;
   - the vignette builds in under 20 seconds and its page is under 2 MB;
   - nothing reaches the network during the build;
   - every figure has alt text;
   - the colour check is done;
   - the vignette is read once in full, rendered, as a reader would see it;
   - a second reader, a fresh agent given only the rendered page and the section above on what the best vignettes do, lists anything unclear before release.
9. **Release:** bump `ggtopicemphasis` to 0.3.0 and the repository version, with a CHANGELOG entry. If wanted, submit the package to the ggplot2 extensions gallery with the 350 by 300 thumbnail.

## Decisions for the author

1. **Darwin as the text,** with the first and sixth editions. The other choice is the eLife and PLOS pairs, if the other plan ships them.
2. **The articles:** "Darwin revises Darwin" and the gallery, and whether to add "1859: two openings".
3. **Two small API additions:** `te_example("origin")` and the fonts option.
4. **A pkgdown site** for this package, and whether `topicemphasis` gets one too, so the two link to each other.
5. **patchwork in Suggests.**

## Later

- **Tooltips on the website:** pass the cursor over a rung of the ladder to read its sentence (ggiraph). It is delightful on a website, but it is another dependency and only for the articles.
- **The vignette, read by the package.** At release, a script runs the vignette's own prose through `topicemphasis` and draws it as a line, as the last figure. A test fails when the drawing is stale. Charming, and the first thing to cut if time is short.

## What it will not show

- **Darwin is one writer, revising for readers of the 1860s.** The pictures show what he changed, not what makes a sentence good today.
- **The rules were built for present-day scientific English.** The reading check says how well they read Darwin, and the vignette reports it.
- **The pictures make no note and change no count.** They draw the tables.

## Sources

- Bordalejo, B. (2009). Introduction to the Online Variorum of Darwin's *Origin of Species*. Darwin Online. https://darwin-online.org.uk/Variorum/Introduction.html
- Darwin, C. (1859). *On the Origin of Species by Means of Natural Selection*. London: John Murray. Project Gutenberg ebook #1228. https://www.gutenberg.org/ebooks/1228
- Darwin, C. (1872). *The Origin of Species by Means of Natural Selection*, 6th ed. London: John Murray. Project Gutenberg ebook #2009. https://www.gutenberg.org/ebooks/2009
- Kay, M. *Slab + interval stats and geoms*, ggdist vignette. https://mjskay.github.io/ggdist/articles/slabinterval.html
- Pedersen, T. L. patchwork: *Getting started* and the guides. https://patchwork.data-imaginist.com
- Slowikowski, K. *Getting started with ggrepel*. https://cran.r-project.org/web/packages/ggrepel/vignettes/ggrepel.html
- Wilke, C. O. *Gallery of ggridges examples*. https://cran.r-project.org/web/packages/ggridges/vignettes/gallery.html
- Wilke, C. O. (2019). *Fundamentals of Data Visualization*. O'Reilly. Chapters 17 (the principle of proportional ink) and 20 (redundant coding). https://clauswilke.com/dataviz/
- Wickham, H., & Bryan, J. (2023). *R Packages*, 2nd ed., ch. 17, Vignettes. https://r-pkgs.org/vignettes.html
- Hill, A., Dervieux, C., & Xie, Y. (2021). New in knitr: improved accessibility with image alt text. https://posit.co/blog/knitr-fig-alt
- pkgdown. *Accessibility*. https://rdrr.io/cran/pkgdown/f/vignettes/accessibility.Rmd
- ggplot2 extensions gallery, and how to submit an extension. https://exts.ggplot2.tidyverse.org/gallery/ and https://github.com/ggplot2-exts/gallery
- Posavec, S. (2006). *Writing Without Words*. https://www.stefanieposavec.com/writing-without-words
- Nacenta, M., Hinrichs, U., & Carpendale, S. (2012). FatFonts: combining the symbolic and visual aspects of numbers. *Proceedings of the International Working Conference on Advanced Visual Interfaces (AVI '12)*, 407–414. https://doi.org/10.1145/2254556.2254636 (as cited in the help page for `geom_fatfont()`)
