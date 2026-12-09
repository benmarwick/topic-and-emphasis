\name{te_topic_grid}
\alias{te_topic_grid}
\alias{te_topic_grid_data}
\alias{geom_topic_grid}
\title{The topic grid}
\usage{
te_topic_grid_data(x, doc_id = NULL, by = c("auto", "sentence", "paragraph"))

geom_topic_grid(data, dark = FALSE, scale = 1)

te_topic_grid(x, doc_id = NULL, by = c("auto", "sentence", "paragraph"),
  dark = FALSE, base_size = 11)
}
\arguments{
\item{x}{The result of \code{topicemphasis::te_analyse()}: the grid needs both the \code{sentences} and the
\code{terms} tables.}
\item{doc_id}{The document to draw; by default the first.}
\item{by}{Columns for sentences or for paragraphs. \code{"auto"}, as on the page, uses paragraphs beyond 40
sentences.}
\item{dark}{Use the page's dark colours.}
\item{data}{The result of \code{te_topic_grid_data()}.}
\item{scale}{Multiplies the sizes of the marks.}
\item{base_size}{The base size of the type.}
}
\value{\code{te_topic_grid_data()}: a list of \code{cells}, \code{rows} and \code{cols}. \code{geom_topic_grid()}: a
list of 'ggplot2' layers. \code{te_topic_grid()}: a 'ggplot2' plot.}
\description{
The terms the draft keeps using, sentence by sentence, as on the page's Topic grid lens. The rows are the page's own
grid terms: nouns used in two or more sentences, up to fourteen, in order of first use, matched by their stems. A
filled teal dot marks a sentence where the term comes before the main verb, where readers look for the topic; an open
grey ring, one where it comes only after, as news. A rule marks the first sentence of each paragraph.
}
\examples{
te_topic_grid(te_example(), doc_id = "summary")
}
