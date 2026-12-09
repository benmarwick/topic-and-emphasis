\name{te_palette}
\alias{te_palette}
\alias{te_cutoffs}
\alias{theme_te}
\alias{te_example}
\docType{data}
\title{The page's colours, cut-offs, theme and example tables}
\usage{
te_palette(dark = FALSE)

te_cutoffs

theme_te(base_size = 11, base_family = NULL, dark = FALSE)

te_example(which = c("pair", "origin"))
}
\arguments{
\item{dark}{Use the page's dark colours.}
\item{base_size, base_family}{The base size and family of the type, as in \code{ggplot2::theme_void()}. When \code{base_family} is \code{NULL}, \code{theme_te()} reads \code{getOption("ggtopicemphasis.fonts")["ui"]} and falls back to \code{"sans"}.}
\item{which}{Which bundled example to load: \code{"pair"} (the default) for a short stand-in abstract and plain-language summary, or \code{"origin"} for 39 passages and full-book chapter summaries from the 1st (1859) and 6th (1872) editions of Charles Darwin's \emph{On the Origin of Species}.}
}
\format{\code{te_cutoffs} is a list of the page's working values: \code{length_bands} (12, 22 and 29 words),
\code{length_cap} (50), \code{wait_bands} (8 and 12 words before the main verb), \code{wait_cap} (25),
\code{long_sentence} (23), \code{ladder_cap} (40), \code{grid_terms} (14), \code{grid_wide} (40) and
\code{mosaic_weight} (300 to 800).}
\value{
\code{te_palette()}: a named vector of the page's colours (\code{bg}, \code{sheet}, \code{ink}, \code{ink2},
\code{ink3}, \code{line}, \code{chip}, \code{amber}, \code{blue}, \code{rose}, \code{teal}, \code{violet},
\code{olive}). \code{theme_te()}: a 'ggplot2' theme on the page's sheet colour. \code{te_example("pair")}: a list with
the \code{sentences} and \code{terms} tables of a stand-in pair of texts, an abstract and its plain-language
summary written for this package. \code{te_example("origin")}: a list with \code{documents}, \code{chapters}, \code{sentences}, \code{terms} and
\code{aesthetics} tables for 39 passages (33 framing passages plus 6 canonical scholarly case-study passages),
chapter-level document summaries for all 31 full chapters and introductions, and sentence-level positions of 32
aesthetic-emotional terms from Darwin (1859, 1872).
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
\section{Darwin example data}{
\code{te_example("origin")} holds the Introduction, the closing paragraph, the first prose paragraph of every
chapter, and six canonical case-study passages (\code{kind = "case_study"}: the Eye in 1859 and 1872, the
Hive-Bee comb in 1859, Mivart's rebuttal in 1872, and Darwin's 1872 defence of the Natural Selection metaphor)
in \code{documents}, \code{sentences}, and \code{terms}, together with chapter-level document summaries for every
full chapter and Introduction (\code{chapters}, 31 rows covering all 149,000 words of 1859 and 191,000 words of 1872)
and token-level main-verb positions of 32 aesthetic-emotional terms (\code{aesthetics}) from the 1st edition
(1859, 14 chapters, Project Gutenberg ebook #1228) and the 6th edition (1872, 15 chapters including the added
Chapter VII on miscellaneous objections, Project Gutenberg ebook #2009) of Charles Darwin's
\emph{On the Origin of Species} (public domain). Background on Darwin's revisions across editions is documented in
Barbara Bordalejo's Online Variorum of Darwin's \emph{Origin of Species}
(\url{https://darwin-online.org.uk/Variorum/Introduction.html}).
}
\examples{
te_palette()
te_cutoffs$length_bands
ex <- te_example()
head(ex$sentences[, c("doc_id", "sentence_id", "n_words", "words_before_main_verb", "link")])
origin <- te_example("origin")
head(origin$documents[, c("doc_id", "edition", "n_sentences", "n_words")])
}
\keyword{datasets}
