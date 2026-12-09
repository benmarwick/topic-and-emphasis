\name{fatfont_numeral}
\alias{fatfont_numeral}
\title{The outlines of one FatFont numeral}
\usage{
fatfont_numeral(value, family = "cubica", levels = 2)
}
\arguments{
\item{value}{One whole number from 0 up to \code{10^levels - 1}.}
\item{family}{\code{"cubica"}, \code{"rotunda"} or \code{"miguta"}.}
\item{levels}{1, 2 or 3 digits.}
}
\value{
A data frame with one row for each point of each outline: \code{level} (1 for the first
digit), \code{digit}, \code{ring} (one closed outline; with the even-odd rule, an outline
inside another is a hole) and \code{x}, \code{y} in a unit cell, with y upwards. Zero gives
no rows.
}
\description{
Gives the outlines \code{geom_fatfont()} draws for one value, in a cell one unit square. It is
there to test the glyphs, and to draw FatFonts by other means.
}
\examples{
p <- fatfont_numeral(47)
head(p)
# the ink of 47 is close to 47 times the ink of 1
signed <- function(d) sum(d$x * c(d$y[-1], d$y[1]) - c(d$x[-1], d$x[1]) * d$y) / 2
ink <- function(v) {
  p <- fatfont_numeral(v)
  sum(vapply(split(p, p$level), function(l) abs(sum(vapply(split(l, l$ring), signed, 0))), 0))
}
ink(47) / ink(1)
}
