# ggtopicemphasis

Layers for [ggplot2](https://ggplot2.tidyverse.org/) that draw the pictures of the
[Topic & Emphasis](https://benmarwick.github.io/topic-and-emphasis/) web page from the tables its rules
write. The layers draw. They make no note and change no count.

```r
remotes::install_github("benmarwick/topic-and-emphasis", subdir = "r/ggtopicemphasis")
```

## geom_fatfont()

FatFonts (Nacenta, Hinrichs & Carpendale 2012) are numerals whose ink is in proportion to their value:
a 2 has twice the ink of a 1, and in 47 the 7 sits in a space the designers left in the 4, at a tenth of
its area. A table of counts drawn this way reads as numbers up close and as a picture from a distance.

```r
library(ggplot2)
library(ggtopicemphasis)
counts <- expand.grid(lens = c("Topic", "Stress", "Flow"), paragraph = 1:6)
counts$n <- c(3, 12, 7, 0, 25, 9, 41, 2, 18, 66, 5, 30, 8, 14, 99, 1, 47, 22)
ggplot(counts, aes(paragraph, lens, label = n)) +
  geom_fatfont(family = "cubica") +   # or "rotunda", "miguta"
  coord_fixed() +
  labs(caption = "FatFonts: fatfonts.org")
```

The digits are the designers' own outlines, drawn as polygons, so no font is needed and every graphics
device gives the same picture. In the downloaded files, each digit's ink is within 2.5% of d units, and
every numeral from 1 to 999 is within 5% of its value; the tests check this.

The glyphs are by Miguel Nacenta, Uta Hinrichs and Sheelagh Carpendale (<http://fatfonts.org/>), under
CC BY-SA 3.0, and the designers ask that work made with them mention fatfonts.org. The package code is MIT.
See `inst/COPYRIGHTS`.

Nacenta, M., Hinrichs, U., & Carpendale, S. (2012). FatFonts: Combining the symbolic and visual aspects of
numbers. *Proceedings of AVI '12*, 407–414. <https://doi.org/10.1145/2254556.2254636>
