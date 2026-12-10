# Plan: a vignette on FatFonts

A plan for `vignette("fatfonts")` in `ggtopicemphasis`, written on 9 December 2026. It covers:
- what the research says FatFonts are good and bad at;
- a ranked list of uses to show;
- the parts every version of the vignette needs.

## What FatFonts are, and what the evidence says

**What they are.** FatFonts (Nacenta, Hinrichs & Carpendale 2012) are numerals whose ink is in proportion to their value. A 2 has twice the ink of a 1. In a two-level numeral, the units digit sits inside a space the designers left in the tens digit, at a tenth of its area. A grid of them reads as exact numbers up close and as a grey image from a distance.

**What the designers propose.** The paper sets out six design goals: legibility, familiarity, readability, spatial precision, dynamic range and resolution. It shows three example scenarios. The authors' own summary lists histograms, inline numbers and maps. Maps are the main showcase: an elevation map of Sicily where one can trace a low route across the island by reading the heights where they sit. The paper also shows how to draw a narrow range of values, such as 36 to 65, by drawing them above a baseline.

**What the studies found.**
- **Manteau, Nacenta & Mauderer (2017)** compared two colour scales, a tooltip that shows the value on demand, and FatFonts. They ran three tasks: reading a value, comparing two values, and finding the highest or lowest. FatFonts were faster and more accurate for reading and comparing. For finding the extremes they were accurate but the slowest.
- **Han & Nacenta (2020)** compared plain digits, a diverging colour scale, a tooltip, digits over colour, and FatFonts on locating values, finding extremes and clustering. They concluded that hybrid colour-and-digit displays could serve well wherever spatial resolution and speed are not the main concern.
- **Ji's thesis (University of Victoria)** reviews these studies and reaches the same reading.

**Where FatFonts sit among other ideas.**
- **Tufte's micro/macro readings** (*Envisioning Information*, 1990): one display that serves the overview and the detail. Tufte says of stem-and-leaf plots that "the same ink serves more than one information purpose".
- **Brath & Banissi (2016)** place FatFonts in a wider design space of type that carries data.
- **Jansen's thesis on physical visualisation** uses FatFonts as the example of a display that is a heat map from far away and numbers from close up, so that by moving, viewers switch between two readings.
- **Tables and graphs.** FatFonts sit in the old argument between the two:
  - Tufte (2001, p. 56): tables usually do better for 20 numbers or fewer.
  - Gelman, Pasarica & Dodhia (2002): turn tables into graphs.
  - Gelman (2011): why tables are better than graphs.
  - Cox (2008): the zone between tables and graphs.
  - Wainer (2016): how to design a better table.

  A FatFont table is one answer to that argument: a table that is also a graph.

**In use.** Few uses outside research have been documented. One survey of micro visualisations found a map in *Die ZEIT Magazin* of average age across Germany's regions.

## What makes a use a good one

From the evidence and the design of the glyphs, a use suits FatFonts when:
1. **The values are whole numbers of something, from zero up:** counts, percentages, heights above a stated baseline. Ink in proportion to value has no meaning for a negative number or on a log scale.
2. **Both readings matter:** the exact value of a cell, and the shape of the whole. If only the shape matters, a heat map is quicker. If only the values matter, a table is.
3. **Position carries meaning:** a map, a matrix, a calendar, a table whose rows and columns are ordered. This is where the paper's goal of spatial precision pays off.
4. **The range fits:** 0 to 9 at one level, 0 to 99 at two, 0 to 999 at three. A narrow range far from zero is drawn above a baseline, and the chart says so.
5. **Zero means none.** A FatFont zero is blank. So is a missing value, unless the chart marks missing values some other way.

## The uses, ranked

Ranked on four things, in this order:
- how well the use fits the five points above;
- how firmly it rests on the literature;
- whether its data ship with R or the package, so the vignette builds offline;
- how well it ties to Topic & Emphasis and how much it delights.

| Rank | Use | Data | Why it ranks here |
|---|---|---|---|
| 1 | **An elevation map: Maunga Whau** | `datasets::volcano`, 87 × 61 heights in metres (94 to 195) | The paper's own showcase, on R's best-known grid. It shows both readings at once: the crater from a distance, each height up close. The range does not start at zero, so it teaches the baseline: draw metres above the lowest point and say so. A task for the reader: find the lowest way out of the crater by reading the numbers. Coarsen to about 29 × 20 cells so the digits are legible. |
| 2 | **Where a draft needs work: notes by lens and paragraph** | `te_example("origin")`, Darwin's Introduction in 1859 and 1872 | The package's own data. Small counts from 0 up, in an ordered matrix where finding the largest cell is the task: the reading the studies found FatFonts good at. Two panels, one per edition, show where the open notes moved. |
| 3 | **A year-by-month table at three levels: air passengers** | `datasets::AirPassengers`, 1949 to 1960, 104 to 622 thousand | The classic time series as a table. The trend and the summer peaks show from a distance, and every exact number is legible. It is the natural place to show three levels. |
| 4 | **Signed change: size in ink, direction in colour** | `te_example("origin")$chapters`: change per chapter, 1859 to 1872, in a few measures | Our own extension, not the designers'. Ink carries the size of a change and the page's blue and rose carry its direction, so negative values are handled honestly. Shown with the caution that no study has tested this. |
| 5 | **A numeral histogram of sentence length** | `te_example("origin")$sentences`, bins of 5 words × edition | The paper's suggested histogram. Each bin's count is drawn as a FatFont, so the row reads as a histogram and as a frequency table. Pair it with why a stem-and-leaf with FatFont leaves would mislead: the ink would add up the units digits, not count the values. |
| 6 | **A contingency table beside a mosaic plot** | `datasets::HairEyeColor`, summed over sex (counts up to about 120: check the range when building) | Friendly's mosaic display and a FatFont table of the same counts, side by side. Both encode count by area. The FatFont keeps the numbers. A short use on a classic data set. |
| 7 | **A FatFont margin beside a picture of prose** | `te_example("origin")`, one passage | Per-sentence counts (words, links back, notes) set as FatFonts in a column beside `te_verb_lines()` or `te_ladder()`: Tufte's word-sized graphics, in this package's own pictures. Delightful, and it shows `geom_fatfont()` working as a layer in another plot. |
| 8 | **A tile map of the states** | `datasets::state.x77`, for example days of frost (0 to 188) at three levels, on a 50-tile grid typed into the vignette | The *Die ZEIT* use: one number per region on a map. Lower, because the grid of tiles has to be written out, and a tile map distorts geography. |
| 9 | **A reorderable matrix of shared terms** | `te_example("origin")$terms`: sentences in which two terms both appear, Introduction 1859 | Bertin's reorderable matrix, with seriation by a simple ordering. On theme, but the counts are small and the gain over a heat map is unproven. |
| 10 | **The trap of zero and missing: a calendar of ozone** | `datasets::airquality`, ozone by day, May to September | Used as a warning rather than a showcase. Zero and missing are both blank, so missing days are marked with a dot. The section on limits draws it once, before and after the fix. |

## The parts every version needs

These are not ranked; the vignette needs them all.

1. **What a FatFont is.** The ten digits at one level, with the ink of each measured from the outlines and printed under it, so the reader sees that a 4 has twice the ink of a 2. Then 47 at two levels, then 589 at three.
2. **Two readings of one display.** The ranked use 1 shown twice: as a thumbnail, where it reads as a grey picture, and at full size, where it reads as numbers. This is the idea in one figure.
3. **Four ways to show one table.** The same small field as plain digits, a colour heat map, digits over colour, and FatFonts, after Han & Nacenta (2020). Then two sentences on what their study and Manteau et al. (2017) found for each task. This is how a reader decides when to use FatFonts and when not to.
4. **The three faces.** Cubica, Rotunda and Miguta side by side. One sentence on each: Cubica is the most legible at small sizes, Rotunda the softest from a distance, Miguta the most compact. Check those claims by eye before writing them; they are hypotheses, not findings.
5. **Choosing the levels and the range.** One, two or three levels; a baseline for a narrow range, stated on the chart; why never a log scale.
6. **Limits.**
   - No negative values.
   - Zero and missing are both blank.
   - Cells must be square and large enough to read.
   - A FatFont table needs a caption to be decoded, as any graph does.
   - A reader who can't see the image needs the table itself, so give it in alt text or below the figure.
7. **Credit.** The glyphs are by Nacenta, Hinrichs and Carpendale, CC BY-SA 3.0, and the designers ask for a mention of fatfonts.org on work made with them. Every figure's caption carries it.

## The vignette's shape

`vignettes/fatfonts.Rmd`, a real vignette, so it is in the package and works offline.
- **Length and build:** about 12 minutes to read, and under 20 seconds to build.
- **What it uses:** ggplot2 and the package, plus patchwork for the two side-by-side figures, with `eval = requireNamespace("patchwork")`.
- **Which uses to include:** the seven parts above and the top five ranked uses. Uses 6 to 10 go to a short "More ideas" section at the end, one figure each, or into the deep dive if space runs out.
- **Register:** the plain-words rules of `CLAUDE.md`.

**Order:** what a FatFont is → two readings → the volcano → four ways to show one table → notes by lens → air passengers at three levels → signed change → the numeral histogram → the three faces → levels and range → limits (with the ozone calendar) → more ideas → credit and references.

## Building it

1. **Measure the ink of each glyph from the outlines** with `fatfont_numeral()`, and check that the ink of each digit is in proportion to its value. The package tests already do this, so the vignette reports their numbers.
2. **Draw the volcano at three coarsenings,** and choose the one where both readings work at the page's width.
3. **Write the vignette.** Every number in the prose is computed inline, and every figure has alt text. The alt text for each FatFont table gives its range and where its extremes are.
4. **Check that the claims about the faces hold by eye,** and rewrite them if they don't.
5. **Check every reference** (below) for its DOI. List without one any that cannot be confirmed.
6. **Release** with the docs work, as part of `ggtopicemphasis` 0.4.0.

## Sources

Checked against a search on 9 December 2026. A DOI is listed only where one was found.

- Brath, R., & Banissi, E. (2016). Using typography to expand the design space of data visualization. *She Ji*, 2(1), 59–87. https://doi.org/10.1016/j.sheji.2016.05.003
- Brath, R., & Banissi, E. (2015). Using text in visualizations for micro/macro readings. London South Bank University (workshop paper).
- Cox, N. J. (2008). Speaking Stata: Between tables and graphs. *The Stata Journal*, 8(2), 269–289.
- Gelman, A. (2011). Why tables are really much better than graphs. *Journal of Computational and Graphical Statistics*, 20(1), 3–7.
- Gelman, A., Pasarica, C., & Dodhia, R. (2002). Let's practice what we preach: Turning tables into graphs. *The American Statistician*, 56(2), 121–130.
- Han, H. L., & Nacenta, M. A. (2020). The effect of visual and interactive representations on human performance and preference with scalar data fields. *Proceedings of Graphics Interface 2020*. https://graphicsinterface.org/wp-content/uploads/gi2020-23.pdf
- Jansen, Y. (2014). *Physical and tangible information visualization* (PhD thesis). Université Paris Sud.
- Ji, Y. *Reading numeric data tables: Viewer behavior and the effect of visual aids* (thesis). University of Victoria.
- Manteau, C., Nacenta, M., & Mauderer, M. (2017). Reading small scalar data fields: Color scales vs. detail on demand vs. FatFonts. *Proceedings of Graphics Interface 2017*, 50–56. https://doi.org/10.20380/GI2017.07
- Nacenta, M., Hinrichs, U., & Carpendale, S. (2012). FatFonts: Combining the symbolic and visual aspects of numbers. *Proceedings of AVI '12*, 407–414. https://doi.org/10.1145/2254556.2254636
- Tufte, E. R. (1990). *Envisioning information*. Graphics Press. (Chapter 2, "Micro/macro readings".)
- Tufte, E. R. (2001). *The visual display of quantitative information* (2nd ed.). Graphics Press.
- Wainer, H. (2016, March 31). Extracting sunbeams from cucumbers: How to design a better table. *Significance*.
- Friendly, M. (1994). Mosaic displays for multi-way contingency tables. *Journal of the American Statistical Association*, 89(425), 190–200.
- Micro visualisations (thesis website): https://thesis.microvis.info/ (for the *Die ZEIT Magazin* map).
