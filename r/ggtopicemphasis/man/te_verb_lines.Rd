\name{te_verb_lines}
\alias{te_verb_lines}
\alias{te_verb_line_data}
\alias{geom_verb_line}
\title{Where the length sits}
\usage{
te_verb_line_data(x, doc_id = NULL, dark = FALSE)

geom_verb_line(data, linewidth = 1.125)

te_verb_lines(x, doc_id = NULL, dark = FALSE, base_size = 11)
}
\arguments{
\item{x}{The result of \code{topicemphasis::te_analyse()}, or its \code{sentences} table.}
\item{doc_id}{The document to draw. \code{te_verb_lines()} draws one, by default the first.}
\item{dark}{Use the page's dark colours.}
\item{data}{The result of \code{te_verb_line_data()}.}
\item{linewidth}{The width of each line; the default is the page's 3.2 pixels.}
\item{base_size}{The base size of the type.}
}
\value{\code{te_verb_line_data()}: a data frame with one row for each part of each line. \code{geom_verb_line()}: a
list of 'ggplot2' layers and scales. \code{te_verb_lines()}: a 'ggplot2' plot.}
\description{
Every sentence as one line, set on its main verb, as on the page's Load map. The words a reader must hold before
the verb run to the left, in ink, and in rose when there are 12 or more; the verb and what follows run to the right,
in grey. A sentence in which no main verb was found is drawn whole, dashed. A gap is a paragraph break. The subtitle
counts the long sentences (23 words or more) by where their length sits, as the page does.
}
\section{Input}{
\code{sentences}: doc_id, sentence_id, paragraph_id, n_words, words_before_main_verb. See \code{\link{te_tables}} for where the tables come from.
}
\section{Limits}{
The verb is where the rules found it; an inverted sentence, or a long clause set in before the verb, may be read wrongly. The rose cut-off of 12 words is the page's working value, not a published norm.
}
\seealso{\code{\link{te_portraits}}, whose second row shows the same wait as a bar. \code{\link{te_palette}} for the colours and cut-offs. The article "The pictures in depth" (\url{https://benmarwick.github.io/topic-and-emphasis/ggtopicemphasis/articles/pictures-in-depth.html}) shows how to read each picture.}
\examples{
origin <- te_example("origin")
te_verb_lines(origin, "origin-1859-closing")

# the same, from its data and layer
d <- te_verb_line_data(origin, "origin-1859-closing")
head(d)
ggplot2::ggplot() + geom_verb_line(d) + theme_te()
}
