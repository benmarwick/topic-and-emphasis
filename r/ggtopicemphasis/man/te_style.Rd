\name{te_palette}
\alias{te_palette}
\alias{te_cutoffs}
\alias{theme_te}
\alias{te_example}
\docType{data}
\title{The page's colours, cut-offs and theme}
\usage{
te_palette(dark = FALSE)

te_cutoffs

theme_te(base_size = 11, base_family = "sans", dark = FALSE)

te_example()
}
\arguments{
\item{dark}{Use the page's dark colours.}
\item{base_size, base_family}{The base size and family of the type, as in \code{ggplot2::theme_void()}.}
}
\format{\code{te_cutoffs} is a list of the page's working values: \code{length_bands} (12, 22 and 29 words),
\code{length_cap} (50), \code{wait_bands} (8 and 12 words before the main verb), \code{wait_cap} (25),
\code{long_sentence} (23), \code{ladder_cap} (40), \code{grid_terms} (14), \code{grid_wide} (40) and
\code{mosaic_weight} (300 to 800).}
\value{
\code{te_palette()}: a named vector of the page's colours (\code{bg}, \code{sheet}, \code{ink}, \code{ink2},
\code{ink3}, \code{line}, \code{chip}, \code{amber}, \code{blue}, \code{rose}, \code{teal}, \code{violet},
\code{olive}). \code{theme_te()}: a 'ggplot2' theme on the page's sheet colour. \code{te_example()}: a list with
the \code{sentences} and \code{terms} tables of a stand-in pair of texts, an abstract and its plain-language
summary written for this package.
}
\description{
The pictures in this package use the colours and cut-offs of the Topic & Emphasis page, read from its style sheet
and its code. A test in the source repository checks that each value here is the page's own. The cut-offs are the
page's working values, not published norms.
}
\examples{
te_palette()
te_cutoffs$length_bands
ex <- te_example()
head(ex$sentences[, c("doc_id", "sentence_id", "n_words", "words_before_main_verb", "link")])
}
\keyword{datasets}
