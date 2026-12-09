\name{geom_fatfont}
\alias{geom_fatfont}
\alias{GeomFatfont}
\title{Numerals whose ink is in proportion to their value (FatFonts)}
\usage{
geom_fatfont(mapping = NULL, data = NULL, stat = "identity", position = "identity", ...,
  family = "cubica", levels = 2, gap = 0.06, width = NULL, height = NULL,
  na.rm = FALSE, show.legend = NA, inherit.aes = TRUE)
}
\arguments{
\item{mapping, data, stat, position, show.legend, inherit.aes, na.rm, ...}{As in other
'ggplot2' layers.}
\item{family}{The FatFont typeface: \code{"cubica"} (square, the darkest, and the best
for tables), \code{"rotunda"} or \code{"miguta"} (both round).}
\item{levels}{How many digits a numeral has: 1 (0 to 9), 2 (0 to 99) or 3 (0 to 999).
Each digit after the first is drawn at a tenth of the area of the one before.}
\item{gap}{The share of each cell left blank round the numeral, so that neighbouring
numerals do not touch. It shrinks every numeral alike, so the ink stays in proportion.}
\item{width, height}{The size of each cell in data units. By default, the smallest
distance between values of \code{x} and of \code{y}, as \code{geom_tile()} uses.}
}
\value{A 'ggplot2' layer.}
\description{
Draws FatFonts (Nacenta, Hinrichs and Carpendale 2012): numerals whose ink is in
proportion to the value they show. A 2 has twice the ink of a 1, and in a two-level
numeral the units digit sits in a space the designers left in the tens digit, at a
tenth of its area, so the ink of 47 is 47 units. A table of counts drawn this way can be
read as numbers up close and as a picture from a distance.
}
\section{Aesthetics}{
\code{geom_fatfont()} understands \code{x}, \code{y} and \code{label} (required: the value to
draw, a whole number from 0 up), \code{colour} (the ink) and \code{alpha}.
}
\details{
The digits are the designers' own outlines, drawn as polygons, so no font needs to be
installed and every graphics device gives the same picture. Each numeral is drawn square,
centred in its cell, as large as the cell allows. Zero is drawn as blank space, as the
designers intended.

Values are drawn as whole numbers: decimals are rounded, values above the largest number
the levels allow are drawn as that number, and negative values are not drawn, each with a
warning. A value under 10 drawn with \code{levels = 2} is a small digit in the middle of
its cell, because its ink is a tenth of the ink of the same digit in the tens place. If
your values run from 0 to 9, use \code{levels = 1}.

The ink of a value is in proportion to the value itself, so FatFonts suit counts and
percentages. To show a narrow range more clearly, rescale the values first, and say so on
the chart.

The glyphs are under CC BY-SA 3.0, and the designers ask that work made with them mention
fatfonts.org, for example in a caption. See \code{system.file("COPYRIGHTS", package =
"ggtopicemphasis")}.
}
\references{
Nacenta, M., Hinrichs, U., & Carpendale, S. (2012). FatFonts: Combining the symbolic and
visual aspects of numbers. In \emph{Proceedings of the International Working Conference on
Advanced Visual Interfaces (AVI '12)}, 407--414. \doi{10.1145/2254556.2254636}
}
\seealso{\code{\link{fatfont_numeral}} for the outlines of one numeral.}
\examples{
library(ggplot2)
counts <- expand.grid(lens = c("Topic", "Stress", "Flow"), paragraph = 1:6)
counts$n <- c(3, 12, 7, 0, 25, 9, 41, 2, 18, 66, 5, 30, 8, 14, 99, 1, 47, 22)
ggplot(counts, aes(paragraph, lens, label = n)) +
  geom_fatfont() +
  coord_fixed() +
  labs(caption = "FatFonts: fatfonts.org") +
  theme_minimal()

# round typefaces, one digit
ggplot(data.frame(x = 1:9, y = 1, v = 1:9), aes(x, y, label = v)) +
  geom_fatfont(family = "rotunda", levels = 1) +
  coord_fixed()
}
