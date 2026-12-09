\encoding{UTF-8}
\name{topicemphasis-package}
\alias{topicemphasis-package}
\alias{topicemphasis}
\docType{package}
\title{Topic & Emphasis for corpus research}
\description{
Counts and notes on the structure of prose, as tidy tables. The package runs
the fixed rules of the Topic & Emphasis web page
(\url{https://benmarwick.github.io/topic-and-emphasis/}) over any number of
texts. Start with \code{\link{te_analyse}}. The data set
\code{\link{lay_summaries}} holds 160 published texts to try it on.
}
\section{Published ranges}{
\code{system.file("extdata", "ranges.json", package = "topicemphasis")} is the
page's own table of where a count sits in published writing: percentiles of
Flesch reading ease and of words in a sentence for the abstracts of 234,978
journal articles of 2006 to 2015 (Plavén-Sigray et al., 2017), and of fourteen
counts for 828 student papers that earned an A in the Michigan Corpus of
Upper-level Student Papers (MICUSP). It holds summary figures only. The
abstract figures come from MIT-licensed tables. The Regents of the University
of Michigan hold the copyright in MICUSP, which is free for study, research and
teaching; commercial use needs their permission. The ranges show what those
writers did. They are not targets.
}
\references{
Gopen, G. D., & Swan, J. A. (1990). The science of scientific writing.
\emph{American Scientist}, 78(6), 550-558.

Biber, D. (1988). \emph{Variation across speech and writing}. Cambridge
University Press. \doi{10.1017/CBO9780511621024}

Plavén-Sigray, P., Matheson, G. J., Schiffler, B. C., & Thompson, W. H.
(2017). The readability of scientific texts is decreasing over time.
\emph{eLife}, 6, e27725. \doi{10.7554/eLife.27725}

Michigan Corpus of Upper-level Student Papers. (2009). Ann Arbor, MI: The
Regents of the University of Michigan.
}
\keyword{package}
