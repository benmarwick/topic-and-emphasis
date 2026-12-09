# Topic & Emphasis from R. Run from the top of the repository:  Rscript docs/examples/analyse_corpus.R
# install once:  remotes::install_github("benmarwick/topic-and-emphasis", subdir = "r/topicemphasis", build_vignettes = TRUE)
# For a full worked example on 80 published papers, see vignette("topicemphasis")
# (r/topicemphasis/vignettes/topicemphasis.Rmd or https://benmarwick.github.io/topic-and-emphasis/r/).
library(topicemphasis)

# 1. Read a folder of texts into a corpus: a data frame with doc_id and text (the Text Interchange Formats).
files <- list.files("docs/examples/corpus", pattern = "\\.txt$", full.names = TRUE)
corpus <- data.frame(
  doc_id = tools::file_path_sans_ext(basename(files)),
  text = vapply(files, function(f) paste(readLines(f, encoding = "UTF-8", warn = FALSE), collapse = "\n"), ""),
  stringsAsFactors = FALSE
)

# 2. Analyse. Three data frames come back.
res <- te_analyse(corpus)
print(res)

# 3. One row for each document.
print(res$documents[, c("doc_id", "n_words", "words_per_sentence", "flesch_reading_ease", "passive_per_1000", "notes_total")])

# 4. Which lenses raise the most notes across the corpus?
print(sort(table(res$notes$lens_name), decreasing = TRUE))

# 5. The sentences that make a reader wait longest for the main verb.
s <- res$sentences[order(-res$sentences$words_before_main_verb), ]
print(head(s[, c("doc_id", "sentence_id", "words_before_main_verb", "main_verb", "text")], 5))

# 6. Join notes to sentences by the two keys they share.
both <- merge(res$notes, res$sentences[, c("doc_id", "sentence_id", "n_words")], by = c("doc_id", "sentence_id"))
print(aggregate(n_words ~ lens_name, data = both, FUN = mean))

# 7. Save the tables, with a description of every column and a hash of every input.
te_write(res, "results-r")
cat("engine", te_version(), "\n")
