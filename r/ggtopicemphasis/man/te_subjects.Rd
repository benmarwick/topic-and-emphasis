\name{te_subjects}
\alias{te_subjects}
\alias{te_verbs}
\alias{te_mosaic_data}
\alias{geom_word_mosaic}
\title{Whose story the draft tells, and what its sentences do}
\usage{
te_mosaic_data(x, doc_id = NULL, what = c("subjects", "verbs"))

geom_word_mosaic(items, dark = FALSE, size = 1)

te_subjects(x, doc_id = NULL, dark = FALSE, base_size = 11, size = 1)

te_verbs(x, doc_id = NULL, dark = FALSE, base_size = 11, size = 1)
}
\arguments{
\item{x}{The result of \code{topicemphasis::te_analyse()}, or its \code{sentences} table.}
\item{doc_id}{The document to draw; by default the first.}
\item{what}{Subjects or main verbs.}
\item{items}{The result of \code{te_mosaic_data()}.}
\item{dark}{Use the page's dark colours.}
\item{size}{Multiplies the size of the type in the mosaic.}
\item{base_size}{The base size of the title and caption.}
}
\value{\code{te_mosaic_data()}: a data frame with one row for each word, its group, count, weight and the sentences
it heads. \code{geom_word_mosaic()}: a 'ggplot2' layer. \code{te_subjects()} and \code{te_verbs()}: 'ggplot2' plots.}
\description{
Every subject, or every main verb, set as a word in its group, as on the page's Topic position and Action in verbs
lenses, in the manner of a typographic mosaic (Brath and Banissi 2016). Subjects fall into five groups: I and we,
pointing words, other pronouns, actions named as things, and people and things named. Main verbs fall into four:
be and have, reporting, light verbs, and other actions. A word is heavier the more sentences it heads, and the small
figure is its count; a verb is in italics when most of its uses are passive. The words wrap to the width of the
plot.

The page varies the weight of the type from 300 to 800. R draws text in two weights, so the lower half of that range
is drawn plain and the upper half bold; the count beside each word carries the number. The subject and the main verb
are the ones the rules found, with no parser, so a misread sentence puts a word in the wrong place.
}
\references{
Brath, R., & Banissi, E. (2016). Using typography to expand the design space of data visualization.
\emph{She Ji: The Journal of Design, Economics, and Innovation}, 2(1), 59--87. \doi{10.1016/j.sheji.2016.05.003}
}
\section{Input}{
For subjects, \code{sentences}: subject, subject_key, subject_kind. For verbs: verb_base, verb_kind, verb_passive. See \code{\link{te_tables}} for where the tables come from.
}
\section{Limits}{
R draws two weights of type, so the upper half of the page's range is bold; the count beside each word carries the number. A document needs six or more subjects, or verbs, to draw. The mosaics inherit the rules' misses: a subject or verb the rules did not find is not shown.
}
\seealso{\code{\link{te_topic_grid}}, which shows where the draft's recurring nouns stand. \code{\link{te_palette}} for the colours and cut-offs. The article "The pictures in depth" (\url{https://benmarwick.github.io/topic-and-emphasis/ggtopicemphasis/articles/pictures-in-depth.html}) shows how to read each picture.}
\examples{
origin <- te_example("origin")
te_subjects(origin, "origin-1859-introduction")
te_verbs(origin, "origin-1859-introduction")

d <- te_mosaic_data(origin, "origin-1859-introduction", "subjects")
head(d)
ggplot2::ggplot() + geom_word_mosaic(d) + theme_te()
}
