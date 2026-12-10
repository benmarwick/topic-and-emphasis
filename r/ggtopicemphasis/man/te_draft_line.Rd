\name{te_draft_line}
\alias{te_draft_line}
\alias{te_draft_line_data}
\alias{geom_draft_line}
\title{The draft as a line}
\usage{
te_draft_line_data(x, doc_id = NULL, dark = FALSE)

geom_draft_line(data, dark = FALSE, scale = 1)

te_draft_line(x, doc_id = NULL, dark = FALSE, base_size = 11, ncol = NULL)
}
\arguments{
\item{x}{The result of \code{topicemphasis::te_analyse()}, or its \code{sentences} table.}
\item{doc_id}{The documents to draw. By default, all of them, one small picture each.}
\item{dark}{Use the page's dark colours.}
\item{data}{The result of \code{te_draft_line_data()}.}
\item{scale}{Multiplies the widths of lines and the sizes of the marks.}
\item{base_size}{The base size of the type.}
\item{ncol}{The number of columns when several documents are drawn.}
}
\value{\code{te_draft_line_data()}: a data frame with one row for each sentence's run. \code{geom_draft_line()}: a
list of 'ggplot2' layers. \code{te_draft_line()}: a 'ggplot2' plot.}
\description{
The whole draft as one line, as on the page's Length and rhythm lens, after Stefanie Posavec's \emph{Writing Without
Words}. Each sentence is a straight run as long as its word count, and the line turns right at every full stop, so the
shape is the pacing of the draft. A run's colour is its length: teal 1 to 12 words, ink 13 to 22, amber 23 to 29,
rose 30 or more. The open circle is the start, the square the end, and a small dot each new paragraph.
}
\section{Input}{
\code{sentences}: doc_id, sentence_id, paragraph_id, n_words. See \code{\link{te_tables}} for where the tables come from.
}
\section{Limits}{
The line shows length and rhythm only: two drafts with the same sentence lengths draw the same line. Keep \code{coord_equal()} when drawing it yourself, so that a run's length on screen matches its word count.
}
\seealso{\code{\link{te_portraits}}, whose first row shows the same lengths as bars. \code{\link{te_palette}} for the colours and cut-offs. The article "The pictures in depth" (\url{https://benmarwick.github.io/topic-and-emphasis/ggtopicemphasis/articles/pictures-in-depth.html}) shows how to read each picture.}
\examples{
origin <- te_example("origin")
te_draft_line(origin, "origin-1859-introduction")

# several documents give small multiples
ids <- c("origin-1859-ch01", "origin-1859-ch02", "origin-1859-ch03", "origin-1859-ch04")
te_draft_line(origin, ids, ncol = 2)

d <- te_draft_line_data(origin, "origin-1859-closing")
ggplot2::ggplot() + geom_draft_line(d) +
  ggplot2::coord_equal() + theme_te()
}
