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
\examples{
te_draft_line(te_example())
}
