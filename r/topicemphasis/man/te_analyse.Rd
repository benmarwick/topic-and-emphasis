\name{te_analyse}
\alias{te_analyse}
\alias{te_analyze}
\alias{print.te_result}
\title{Analyse one text or many}
\usage{
te_analyse(x, ids = NULL, claim = NULL, kind = NULL, include_text = TRUE)

te_analyze(x, ids = NULL, claim = NULL, kind = NULL, include_text = TRUE)

\method{print}{te_result}(x, ...)
}
\arguments{
\item{x}{A character vector, one text in each element (its names, if it has
them, become the identifiers), or a data frame with the columns \code{doc_id}
and \code{text}. The data frame form is the corpus format of the rOpenSci Text
Interchange Formats, so a corpus read with \pkg{readtext} or held by
\pkg{quanteda} or \pkg{tidytext} can be passed as it is.}

\item{ids}{Identifiers, if \code{x} does not carry them. Default:
\code{doc1}, \code{doc2}, and so on.}

\item{claim}{The central claim, in one sentence, for the Claim tracer notes.
It is applied to every document.}

\item{kind}{\code{"abstract"}, \code{"intro"} or \code{"paper"}: the kind of
text, so that missing moves are noted.}

\item{include_text}{\code{FALSE} leaves the words of the texts out of the
tables.}

\item{...}{Not used.}
}
\value{
A list of class \code{te_result} with four data frames and the version of
the engine:
\describe{
\item{documents}{One row for each document: lengths, readability formulas,
rates in every 1,000 words, and the number of notes in each lens.}
\item{sentences}{One row for each sentence: where it sits, its length, the
words before its main verb, its main verb and subject, and how it links to the
sentence before, where its opening and close fall, and where its opening comes from.}
\item{notes}{One row for each note: the lens, what the rule found, the marked
words, the question put to the writer, the explanation and one way to revise.}
\item{terms}{One row for each content word in each sentence: its position, whether
it stands in the opening or the close, and where the same term stands in the
sentence before. These are the joins the page's Link ladder draws.}
}
Use \code{\link{te_schema}} for a description of every column.
}
\description{
Runs the fixed rules of the Topic & Emphasis web page over the texts. Nothing
leaves the computer, no model is involved, and the same text always gives the
same rows.
}
\details{
Offsets (\code{start}, \code{end}) count from 0 in UTF-16 code units, as
JavaScript counts. In R, \code{substring()} counts characters from 1, so for
text with emoji or other characters outside the basic plane use the
\code{text} and \code{marked_text} columns and not the offsets.

The counts are descriptions. None is a score, and the notes are questions for
a writer, so a higher or lower number of notes does not rank texts by quality.
}
\examples{
\donttest{
essays <- c(
  a = "The data were collected in 2019. This shows a decline.",
  b = "Rents rose. However, moves fell, which may possibly suggest a link."
)
res <- te_analyse(essays)
res
res$documents[, c("doc_id", "n_words", "flesch_reading_ease", "notes_total")]
table(res$notes$lens)

# a corpus as a data frame (Text Interchange Formats)
corpus <- data.frame(doc_id = c("x", "y"), text = unname(essays))
te_analyse(corpus, include_text = FALSE)$sentences
}
}
