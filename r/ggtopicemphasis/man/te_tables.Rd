\name{te_tables}
\alias{te_tables}
\title{The tables the pictures read}
\description{
Every picture in this package reads plain data frames: the \code{sentences} and \code{terms} tables that the
Topic & Emphasis rules write. Give a function a list that holds them, such as the result of
\code{topicemphasis::te_analyse()}, or a list you build from CSV files written by the command-line tool or the
Python package. The pictures that need only \code{sentences} also take that table alone.
}
\section{Where the tables come from}{
\itemize{
\item In R, with the companion package: \code{topicemphasis::te_analyse(texts)}.
\item From the command line: \code{topic-emphasis analyse drafts/ --out results/}, then read
\code{results/sentences.csv} and \code{results/terms.csv} with \code{read.csv()}.
\item From Python: \code{topic_emphasis.analyse(texts).write("results/")}, then read the CSV files as above.
\item To try the pictures without any of these: \code{\link{te_example}()}.
}
Tables read back from CSV hold \code{"true"} and \code{"false"} as text; the pictures read them as logical values.
}
\section{The columns each picture reads}{
\tabular{lll}{
\strong{Function} \tab \strong{From \code{sentences}} \tab \strong{From \code{terms}} \cr
\code{te_verb_line_data()} \tab doc_id, sentence_id, paragraph_id, n_words, words_before_main_verb \tab \cr
\code{te_portrait_data()} \tab doc_id, sentence_id, paragraph_id, n_words, words_before_main_verb, link, notes \tab \cr
\code{te_ladder_data()} \tab sentence_id, paragraph_id, n_words, opening_start, opening_end, close_start, close_end \tab
sentence_id, word_index, in_opening, prev_word_index, seen_before \cr
\code{te_topic_grid_data()} \tab doc_id, sentence_id, paragraph_id \tab sentence_id, grid_rank, before_main_verb \cr
\code{te_mosaic_data("subjects")} \tab subject, subject_key, subject_kind \tab \cr
\code{te_mosaic_data("verbs")} \tab verb_base, verb_kind, verb_passive \tab \cr
\code{te_draft_line_data()} \tab doc_id, sentence_id, paragraph_id, n_words \tab \cr
}
The whole-plot function of each picture reads the same columns as its data function. A missing column stops the
function with a message that names it. The ladder, the topic grid and the mosaics need columns that came in
topicemphasis 0.58.0.
}
\section{One document or several}{
\code{te_portraits()}, \code{te_draft_line()} and the data functions for the verb lines, the portraits and the draft
line take several documents through \code{doc_id}. The other pictures draw one document; by default the first.
}
\seealso{\code{\link{te_example}} for tables to try; \code{vignette("ggtopicemphasis")} to start.}
\examples{
# The tables the package ships, read back from CSV as the command-line tool writes them
dir <- system.file("extdata", package = "ggtopicemphasis")
mine <- list(sentences = read.csv(file.path(dir, "origin_sentences.csv")),
             terms = read.csv(file.path(dir, "origin_terms.csv")))
te_draft_line(mine, "origin-1859-closing")
}
