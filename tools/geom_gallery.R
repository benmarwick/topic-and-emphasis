# Draw each picture of r/ggtopicemphasis to a PNG, so that a person can set it beside the page's own.
#   Rscript tools/geom_gallery.R OUT_DIR       (CI keeps OUT_DIR as the artifact "geom-gallery")
args <- commandArgs(trailingOnly = TRUE)
out <- if (length(args)) args[1] else "gallery"
dir.create(out, showWarnings = FALSE, recursive = TRUE)
library(ggplot2)
library(ggtopicemphasis)
save <- function(p, name, w, h) ggsave(file.path(out, paste0(name, ".png")), p, width = w, height = h, dpi = 200, device = ragg::agg_png)
ex <- te_example()
save(te_portraits(ex), "portraits", 9, 3.2)
save(te_verb_lines(ex, doc_id = "abstract"), "verb-lines-abstract", 7, 2.6)
save(te_verb_lines(ex, doc_id = "summary"), "verb-lines-summary", 7, 4)
save(te_ladder(ex, doc_id = "abstract"), "ladder-abstract", 7, 3.2)
save(te_ladder(ex, doc_id = "summary"), "ladder-summary", 7, 7)
save(te_draft_line(ex), "draft-line", 8, 4.5)
save(te_draft_line(ex, dark = TRUE), "draft-line-dark", 8, 4.5)
save(te_topic_grid(ex, doc_id = "summary"), "topic-grid-summary", 8, 5)
save(te_subjects(ex, doc_id = "summary"), "subjects-summary", 7, 3.4)
save(te_verbs(ex, doc_id = "summary"), "verbs-summary", 7, 3.4)
set.seed(1)
grid <- expand.grid(col = 1:20, row = 1:8)
grid$v <- round(pmin(99, pmax(0, 50 + 35 * sin(grid$col / 3) * cos(grid$row / 2) + rnorm(nrow(grid), 0, 6))))
for (f in c("cubica", "rotunda", "miguta")) {
  save(ggplot(grid, aes(col, row, label = v)) + geom_fatfont(family = f) + coord_fixed() +
         labs(title = paste0("geom_fatfont(family = \"", f, "\")"), caption = "FatFonts: fatfonts.org") + theme_te(),
       paste0("fatfont-", f), 9, 4.5)
}
cat("wrote", length(list.files(out)), "pictures to", out, "\n")
