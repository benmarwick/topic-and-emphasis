# topicemphasis

Counts and notes on the structure of prose, as tidy tables. This package runs the fixed rules of the
[Topic & Emphasis](https://benmarwick.github.io/topic-and-emphasis/) web page over any number of texts and returns
four data frames: one row for each document, one for each sentence, one for each note, and one for each content word.

Nothing leaves your computer, no model is involved, and the same text always gives the same rows.

```r
remotes::install_github("benmarwick/topic-and-emphasis", subdir = "r/topicemphasis", build_vignettes = TRUE)

library(topicemphasis)
res <- te_analyse(c(a = "The data were collected in 2019. This shows a decline.",
                    b = "Rents rose. However, moves fell, which may possibly suggest a link."))
res
res$documents[, c("doc_id", "n_words", "flesch_reading_ease", "notes_total")]
te_write(res, "results")
```

For a full worked analysis of 80 published abstracts and their plain-language summaries (`lay_summaries`), read `vignette("topicemphasis")` or the [package website](https://benmarwick.github.io/topic-and-emphasis/r/). The companion package [ggtopicemphasis](https://benmarwick.github.io/topic-and-emphasis/ggtopicemphasis/) draws the web page's own pictures from these tables as ggplot2 layers.

`te_analyse()` also takes a data frame with the columns `doc_id` and `text`, the corpus format of the
rOpenSci Text Interchange Formats.

The full guide, with every column explained and the limits of the counts, is at
<https://github.com/benmarwick/topic-and-emphasis/blob/main/docs/researchers.md>.

The counts are descriptions and the notes are questions for a writer. Neither is a score.
