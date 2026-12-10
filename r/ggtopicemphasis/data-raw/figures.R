# The pictures for the README and the website's home page, made from the package itself so they never go stale.
#   Rscript data-raw/figures.R            (run from r/ggtopicemphasis, with the package installed)
# Writes man/figures/README-hero.png, one thumbnail for each of the seven pictures (man/figures/thumb-*.png), and the
# 350 x 300 thumbnail that the ggplot2 extensions gallery asks for (man/figures/gallery-thumbnail.png).
library(ggplot2)
library(ggtopicemphasis)

out <- "man/figures"
dir.create(out, showWarnings = FALSE, recursive = TRUE)
png <- function(p, name, w, h, dpi = 200) {
  ggsave(file.path(out, paste0(name, ".png")), p, width = w, height = h, dpi = dpi, device = ragg::agg_png, bg = te_palette()[["sheet"]])
}
origin <- te_example("origin")
intro <- "origin-1859-introduction"
hive <- "origin-1859-hive"

# The hero: Darwin's 1859 passage on the hive-bee's comb, as a link ladder.
png(te_ladder(origin, hive) +
      labs(title = "Link ladder: Darwin on the hive-bee's comb, 1859",
           subtitle = "Each rung is a sentence. Blue: its opening. A dot joined upward: a word the sentence before used."),
    "README-hero", 7, 6.2)

# One thumbnail for each picture, and one for FatFonts: no titles, so they read at a small size.
bare <- theme(plot.title = element_blank(), plot.subtitle = element_blank(), plot.caption = element_blank())
thumbs <- list(
  "verb-lines" = te_verb_lines(origin, intro) + bare,
  "portraits" = te_portraits(origin, c("origin-1859-introduction", "origin-1872-introduction")) + bare,
  "ladder" = te_ladder(origin, hive) + bare,
  "topic-grid" = te_topic_grid(origin, "origin-1859-ch01") + bare,
  "subjects" = te_subjects(origin, intro) + bare,
  "verbs" = te_verbs(origin, intro) + bare,
  "draft-line" = te_draft_line(origin, intro) + bare
)
set.seed(1859)
ff <- expand.grid(col = 1:8, row = 1:6)
ff$v <- round(pmin(99, pmax(0, 50 + 40 * sin(ff$col / 2.2) * cos(ff$row / 1.8) + stats::rnorm(nrow(ff), 0, 5))))
thumbs[["fatfont"]] <- ggplot(ff, aes(col, row, label = v)) + geom_fatfont(family = "rotunda") + coord_fixed() + theme_te()
for (k in names(thumbs)) png(thumbs[[k]], paste0("thumb-", k), 4, 3, dpi = 150)

# The ggplot2 extensions gallery: 350 x 300 pixels, made to look good on a retina screen, so drawn at twice that.
png(te_ladder(origin, hive) + bare, "gallery-thumbnail", 3.5, 3, dpi = 200)

cat("wrote", length(list.files(out, pattern = "png$")), "pictures to", out, "\n")
