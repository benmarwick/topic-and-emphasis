\name{te_portraits}
\alias{te_portraits}
\alias{te_portrait_data}
\alias{geom_portrait}
\title{Four portraits of the draft}
\usage{
te_portrait_data(x, doc_id = NULL, dark = FALSE)

geom_portrait(data, width = 0.96, square = 0.62)

te_portraits(x, doc_id = NULL, dark = FALSE, base_size = 11)
}
\arguments{
\item{x}{The result of \code{topicemphasis::te_analyse()}, or its \code{sentences} table.}
\item{doc_id}{The documents to draw. By default, all of them, side by side.}
\item{dark}{Use the page's dark colours.}
\item{data}{The result of \code{te_portrait_data()}.}
\item{width}{The width of a bar, as a share of the space for one sentence.}
\item{square}{The width of a square in the link-back and open-notes rows, as a share of the space for one sentence.}
\item{base_size}{The base size of the type.}
}
\value{\code{te_portrait_data()}: a data frame with one row for each sentence and portrait, with its position,
height, colour and opacity. \code{geom_portrait()}: a list of 'ggplot2' layers and scales. \code{te_portraits()}: a
'ggplot2' plot.}
\description{
One mark for each sentence in four rows, with a gap at each paragraph break, as on the page's Overview.
\emph{Length}: a bar as tall as the sentence's words, up to 50; teal is 1 to 12 words, grey 13 to 22, amber 23 to 29,
rose 30 or more. \emph{Wait for verb}: a bar as tall as the words before the main verb, up to 25; amber is 8 or more,
rose 12 or more. \emph{Link back}: a square for how the sentence joins the one before; teal is fluid, amber a late or
far link, rose no link. \emph{Open notes}: pale teal is none, grey one or two, amber three or four, rose five or more.
}
\section{Input}{
\code{sentences}: doc_id, sentence_id, paragraph_id, n_words, words_before_main_verb, link, notes. See \code{\link{te_tables}} for where the tables come from.
}
\section{Limits}{
The portraits show where marks are strong, not why. The notes row counts the page's open notes; each note is a question for the writer, not a fault. The bands are the page's working values.
}
\seealso{\code{\link{te_verb_lines}} and \code{\link{te_draft_line}}, which show length and the wait for the verb in more detail. \code{\link{te_palette}} for the colours and cut-offs. The article "The pictures in depth" (\url{https://benmarwick.github.io/topic-and-emphasis/ggtopicemphasis/articles/pictures-in-depth.html}) shows how to read each picture.}
\examples{
origin <- te_example("origin")
te_portraits(origin, c("origin-1859-introduction", "origin-1872-introduction"))

d <- te_portrait_data(origin, "origin-1859-closing")
head(d)
ggplot2::ggplot() + geom_portrait(d) +
  ggplot2::facet_grid(row ~ ., scales = "free_y", space = "free_y") + theme_te()
}
