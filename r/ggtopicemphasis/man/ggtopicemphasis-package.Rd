\name{ggtopicemphasis-package}
\alias{ggtopicemphasis}
\alias{ggtopicemphasis-package}
\docType{package}
\title{Pictures of prose for 'ggplot2', after 'Topic & Emphasis'}
\description{
Layers for 'ggplot2' that draw the pictures of the Topic & Emphasis web page from the
tables its rules write (\url{https://benmarwick.github.io/topic-and-emphasis/}), in the page's
own colours and cut-offs. The layers draw; they make no note and change no count.
}
\section{The pictures}{
Each picture comes three ways: a whole plot (\code{te_*()}), the layers it is built from (\code{geom_*()}), and
the data behind it (\code{te_*_data()}).
\tabular{ll}{
\strong{Picture} \tab \strong{Help page} \cr
Where the length sits \tab \code{\link{te_verb_lines}} \cr
Four portraits of the draft \tab \code{\link{te_portraits}} \cr
Link ladder \tab \code{\link{te_ladder}} \cr
Topic grid \tab \code{\link{te_topic_grid}} \cr
Whose story the draft tells; what your sentences do \tab \code{\link{te_subjects}} \cr
The draft as a line \tab \code{\link{te_draft_line}} \cr
FatFonts \tab \code{\link{geom_fatfont}} \cr
}
}
\section{Getting started}{
\code{vignette("ggtopicemphasis")} draws every picture once, on Darwin's \emph{On the Origin of Species}.
\code{\link{te_tables}} lists the columns each picture reads, \code{\link{te_example}} gives tables to try, and
\code{\link{te_palette}} holds the page's colours and cut-offs.
}
\author{Ben Marwick. The FatFonts glyphs are by Miguel Nacenta, Uta Hinrichs and Sheelagh
Carpendale (\url{http://fatfonts.org/}), under CC BY-SA 3.0.}
\keyword{package}
