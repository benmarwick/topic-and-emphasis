# ggtopicemphasis

Layers for [ggplot2](https://ggplot2.tidyverse.org/) that draw the pictures of the
[Topic & Emphasis](https://benmarwick.github.io/topic-and-emphasis/) web page from the tables its rules write.
The layers draw. They make no note and change no count.

<img src="man/figures/README-hero.png" alt="A link ladder of Darwin's 1859 passage on the hive-bee's comb: one grey rung per sentence in two paragraphs, each with a blue opening and a rose close, and blue lines joining repeated words to the sentence above, running down the second paragraph." width="100%">

```r
remotes::install_github("benmarwick/topic-and-emphasis", subdir = "r/ggtopicemphasis")

library(ggtopicemphasis)
origin <- te_example("origin")          # Darwin's On the Origin of Species, 1859 and 1872, already analysed
te_ladder(origin, "origin-1859-hive")   # the picture above
```

## Seven pictures

Each picture asks the question the page asks, and each comes three ways: a whole plot (`te_*()`), the layers it is
built from (`geom_*()`), and the data behind it (`te_*_data()`).

<table>
<tr>
<td width="25%"><a href="https://benmarwick.github.io/topic-and-emphasis/ggtopicemphasis/articles/pictures-in-depth.html#where-the-length-sits"><img src="man/figures/thumb-verb-lines.png" alt="Where the length sits"></a><br><b>Where the length sits</b><br><code>te_verb_lines()</code></td>
<td width="25%"><a href="https://benmarwick.github.io/topic-and-emphasis/ggtopicemphasis/articles/pictures-in-depth.html#four-portraits-of-the-draft"><img src="man/figures/thumb-portraits.png" alt="Four portraits of the draft"></a><br><b>Four portraits of the draft</b><br><code>te_portraits()</code></td>
<td width="25%"><a href="https://benmarwick.github.io/topic-and-emphasis/ggtopicemphasis/articles/pictures-in-depth.html#link-ladder"><img src="man/figures/thumb-ladder.png" alt="Link ladder"></a><br><b>Link ladder</b><br><code>te_ladder()</code></td>
<td width="25%"><a href="https://benmarwick.github.io/topic-and-emphasis/ggtopicemphasis/articles/pictures-in-depth.html#topic-grid"><img src="man/figures/thumb-topic-grid.png" alt="Topic grid"></a><br><b>Topic grid</b><br><code>te_topic_grid()</code></td>
</tr>
<tr>
<td><a href="https://benmarwick.github.io/topic-and-emphasis/ggtopicemphasis/articles/pictures-in-depth.html#whose-story-the-draft-tells"><img src="man/figures/thumb-subjects.png" alt="Whose story the draft tells"></a><br><b>Whose story the draft tells</b><br><code>te_subjects()</code></td>
<td><a href="https://benmarwick.github.io/topic-and-emphasis/ggtopicemphasis/articles/pictures-in-depth.html#what-your-sentences-do"><img src="man/figures/thumb-verbs.png" alt="What your sentences do"></a><br><b>What your sentences do</b><br><code>te_verbs()</code></td>
<td><a href="https://benmarwick.github.io/topic-and-emphasis/ggtopicemphasis/articles/pictures-in-depth.html#the-draft-as-a-line"><img src="man/figures/thumb-draft-line.png" alt="The draft as a line"></a><br><b>The draft as a line</b><br><code>te_draft_line()</code></td>
<td><a href="https://benmarwick.github.io/topic-and-emphasis/ggtopicemphasis/articles/pictures-in-depth.html#fatfonts"><img src="man/figures/thumb-fatfont.png" alt="FatFonts"></a><br><b>FatFonts</b><br><code>geom_fatfont()</code></td>
</tr>
</table>

## Where to go next

- **[Get started](https://benmarwick.github.io/topic-and-emphasis/ggtopicemphasis/articles/ggtopicemphasis.html)**, or `vignette("ggtopicemphasis")`: every picture once, on one text, and how to draw your own.
- **[The pictures in depth](https://benmarwick.github.io/topic-and-emphasis/ggtopicemphasis/articles/pictures-in-depth.html)**: how to read each picture, the data behind it, every option, and its limits.
- **[FatFonts: numbers you can see](https://benmarwick.github.io/topic-and-emphasis/ggtopicemphasis/articles/fatfonts.html)**, or `vignette("fatfonts")`: numerals whose ink is in proportion to their value, what they are good for, and where not to use them.
- **[Case study: Darwin revises Darwin](https://benmarwick.github.io/topic-and-emphasis/ggtopicemphasis/articles/darwin.html)**: six claims about Darwin's revisions, tested with these pictures.
- `?te_tables`: the columns each picture reads, and how to get them from R, the command-line tool or Python.
- [topicemphasis](https://benmarwick.github.io/topic-and-emphasis/r/), the companion package that writes the tables in R.

The pictures are checked against the page's own drawing code by tests in the
[repository](https://github.com/benmarwick/topic-and-emphasis). The FatFonts glyphs are by Miguel Nacenta, Uta Hinrichs and
Sheelagh Carpendale (<http://fatfonts.org/>), under CC BY-SA 3.0; the package code is MIT. See `inst/COPYRIGHTS`.
