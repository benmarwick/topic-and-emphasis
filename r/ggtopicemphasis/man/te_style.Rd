\name{te_palette}
\alias{te_palette}
\alias{te_cutoffs}
\alias{theme_te}
\docType{data}
\title{The page's colours, cut-offs and theme}
\usage{
te_palette(dark = FALSE)

te_cutoffs

theme_te(base_size = 11, base_family = NULL, dark = FALSE)
}
\arguments{
\item{dark}{Use the page's dark colours.}
\item{base_size, base_family}{The base size and family of the type, as in \code{ggplot2::theme_void()}. When \code{base_family} is \code{NULL}, \code{theme_te()} reads \code{getOption("ggtopicemphasis.fonts")["ui"]} and falls back to \code{"sans"}.}
}
\format{\code{te_cutoffs} is a list of the page's working values: \code{length_bands} (12, 22 and 29 words),
\code{length_cap} (50), \code{wait_bands} (8 and 12 words before the main verb), \code{wait_cap} (25),
\code{long_sentence} (23), \code{ladder_cap} (40), \code{grid_terms} (14), \code{grid_wide} (40) and
\code{mosaic_weight} (300 to 800).}
\value{
\code{te_palette()}: a named vector of the page's colours (\code{bg}, \code{sheet}, \code{ink}, \code{ink2},
\code{ink3}, \code{line}, \code{chip}, \code{amber}, \code{blue}, \code{rose}, \code{teal}, \code{violet},
\code{olive}). \code{theme_te()}: a 'ggplot2' theme on the page's sheet colour.
}
\description{
The pictures in this package use the colours and cut-offs of the Topic & Emphasis page, read from its style sheet
and its code. A test in the source repository checks that each value here is the page's own. The cut-offs are the
page's working values, not published norms.
}
\section{Typefaces}{
Every picture reads \code{options(ggtopicemphasis.fonts = c(text = ..., ui = ..., mono = ...))} and falls back to
the generic families (\code{"serif"}, \code{"sans"}, \code{"mono"}) whenever an entry is unset or not installed on
the system (checked via \pkg{systemfonts} when installed). To match the Topic & Emphasis web page when those faces
are installed or registered, set
\code{options(ggtopicemphasis.fonts = c(text = "Newsreader", ui = "IBM Plex Sans", mono = "IBM Plex Mono"))}.
}
\seealso{\code{\link{te_example}} for tables to try the pictures on; \code{\link{te_tables}} for the columns each picture reads.}
\examples{
te_palette()
te_cutoffs$length_bands
te_palette(dark = TRUE)[["sheet"]]
}
\keyword{datasets}
