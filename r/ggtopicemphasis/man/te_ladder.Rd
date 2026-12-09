\name{te_ladder}
\alias{te_ladder}
\alias{te_ladder_data}
\alias{geom_rung}
\alias{geom_word_link}
\title{The link ladder}
\usage{
te_ladder_data(x, doc_id = NULL)

geom_rung(data, dark = FALSE, scale = 1)

geom_word_link(data, dark = FALSE, scale = 1)

te_ladder(x, doc_id = NULL, dark = FALSE, base_size = 11)
}
\arguments{
\item{x}{The result of \code{topicemphasis::te_analyse()}: the ladder needs both the \code{sentences} and the
\code{terms} tables.}
\item{doc_id}{The document to draw; by default the first.}
\item{dark}{Use the page's dark colours.}
\item{data}{The result of \code{te_ladder_data()}.}
\item{scale}{Multiplies the widths of lines and the sizes of dots. At 1 they match the page's when a word is about
16 pixels wide.}
\item{base_size}{The base size of the type.}
}
\value{\code{te_ladder_data()}: a list of data frames (\code{rungs}, \code{opening}, \code{close}, \code{links},
\code{dots}, \code{labels}). \code{geom_rung()} and \code{geom_word_link()}: lists of 'ggplot2' layers.
\code{te_ladder()}: a 'ggplot2' plot.}
\description{
One rung for each sentence, on one scale of words (up to 40), as on the page's Old to new lens. The opening of each
sentence is blue and its close rose. Each content word that the sentence before also used is a dot, joined by a line
to where that word stood: blue when it lands in the opening, so that the sentence starts from something the reader
has just met, and grey when it comes later. A hollow dot is a word used earlier in the draft, but not in the
sentence before. There is one picture for each paragraph of two or more sentences.

The ladder counts repeated words only. A link made by a synonym, a pronoun or "this" with no noun is not drawn.
}
\examples{
te_ladder(te_example(), doc_id = "summary")
}
