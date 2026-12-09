# ggtopicemphasis

Layers for [ggplot2](https://ggplot2.tidyverse.org/) that draw the pictures of the
[Topic & Emphasis](https://benmarwick.github.io/topic-and-emphasis/) web page from the tables its rules
write. The layers draw. They make no note and change no count.

```r
remotes::install_github("benmarwick/topic-and-emphasis", subdir = "r/ggtopicemphasis", build_vignettes = TRUE)
```

Read `vignette("ggtopicemphasis")` or visit the [package website](https://benmarwick.github.io/topic-and-emphasis/ggtopicemphasis/) for a tour of every picture on Charles Darwin's *On the Origin of Species* (1859 and 1872), a full edition comparison, and a gallery. See [topicemphasis](https://benmarwick.github.io/topic-and-emphasis/r/) for the companion package that computes the tables in R.

## The page's pictures

Each picture comes three ways:
- a data function, `te_*_data()`, that turns the tables into the page's geometry;
- one or more `geom_*()` functions that draw it in the page's colours, line widths and cut-offs;
- a `te_*()` function that gives the whole plot.

Give each function the result of `topicemphasis::te_analyse()`. `te_example()` gives the tables of a stand-in pair of texts, an abstract and its plain-language summary.

```r
library(ggtopicemphasis)
res <- te_example()            # or topicemphasis::te_analyse(texts)
te_portraits(res)              # Four portraits of the draft
te_verb_lines(res, "summary")  # Where the length sits
te_ladder(res, "summary")      # Link ladder
te_draft_line(res)             # The draft as a line
te_topic_grid(res, "summary")  # Topic grid
te_subjects(res, "summary")    # Whose story the draft tells
te_verbs(res, "summary")       # What your sentences do
```

| Picture on the page | Functions |
|---|---|
| *Four portraits of the draft* (Overview) | `te_portrait_data()`, `geom_portrait()`, `te_portraits()` |
| *Where the length sits* (Load map) | `te_verb_line_data()`, `geom_verb_line()`, `te_verb_lines()` |
| *Link ladder* (Old → new) | `te_ladder_data()`, `geom_rung()`, `geom_word_link()`, `te_ladder()` |
| *The draft as a line* (Length & rhythm) | `te_draft_line_data()`, `geom_draft_line()`, `te_draft_line()` |
| Topic grid (Topic grid) | `te_topic_grid_data()`, `geom_topic_grid()`, `te_topic_grid()` |
| *Whose story the draft tells*, *What your sentences do* | `te_mosaic_data()`, `geom_word_mosaic()`, `te_subjects()`, `te_verbs()` |

`te_palette()`, `te_cutoffs` and `theme_te()` hold the page's colours, its working cut-offs and its sheet; `dark = TRUE` gives the dark colours. A test in the repository checks every colour, cut-off and line width against `src/head.html` and `src/ui.js`.

Another test compares each data function, on the example pair, with geometry worked out from the engine's own analysis by `tools/page_pictures.js`. That script runs the page's own code where it can, `sdPath()` for the draft as a line. So a picture here sits where the page puts it.

One thing differs from the page. The mosaics show how often a word heads a sentence by the weight of its type, which the page varies from 300 to 800. R draws text in two weights, so the lower half of that range is plain and the upper half bold. The count beside each word, as on the page, carries the number.

The ladder, the grid and the mosaics need the columns that came in topicemphasis 0.58.0.

## geom_fatfont()

FatFonts (Nacenta, Hinrichs & Carpendale 2012) are numerals whose ink is in proportion to their value:
a 2 has twice the ink of a 1, and in 47 the 7 sits in a space the designers left in the 4, at a tenth of
its area. A table of counts drawn this way reads as numbers up close and as a picture from a distance.

```r
library(ggplot2)
library(ggtopicemphasis)
counts <- expand.grid(lens = c("Topic", "Stress", "Flow"), paragraph = 1:6)
counts$n <- c(3, 12, 7, 0, 25, 9, 41, 2, 18, 66, 5, 30, 8, 14, 99, 1, 47, 22)
ggplot(counts, aes(paragraph, lens, label = n)) +
  geom_fatfont(family = "cubica") +   # or "rotunda", "miguta"
  coord_fixed() +
  labs(caption = "FatFonts: fatfonts.org")
```

The digits are the designers' own outlines, drawn as polygons, so no font is needed and every graphics
device gives the same picture. In the downloaded files, each digit's ink is within 2.5% of d units, and
every numeral from 1 to 999 is within 5% of its value; the tests check this.

The glyphs are by Miguel Nacenta, Uta Hinrichs and Sheelagh Carpendale (<http://fatfonts.org/>), under
CC BY-SA 3.0, and the designers ask that work made with them mention fatfonts.org. The package code is MIT.
See `inst/COPYRIGHTS`.

Nacenta, M., Hinrichs, U., & Carpendale, S. (2012). FatFonts: Combining the symbolic and visual aspects of
numbers. *Proceedings of AVI '12*, 407–414. <https://doi.org/10.1145/2254556.2254636>
