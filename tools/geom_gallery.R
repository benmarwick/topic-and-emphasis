# Draw each geom of r/ggtopicemphasis to a PNG, so a person can compare it with the page's own picture.
#   Rscript tools/geom_gallery.R OUT_DIR       (CI keeps OUT_DIR as the artifact "geom-gallery")
args <- commandArgs(trailingOnly = TRUE)
out <- if (length(args)) args[1] else "gallery"
dir.create(out, showWarnings = FALSE, recursive = TRUE)
library(ggplot2)
library(ggtopicemphasis)
set.seed(1)
grid <- expand.grid(col = 1:20, row = 1:8)
grid$v <- round(pmin(99, pmax(0, 50 + 35 * sin(grid$col / 3) * cos(grid$row / 2) + rnorm(nrow(grid), 0, 6))))
for (f in c("cubica", "rotunda", "miguta")) {
  p <- ggplot(grid, aes(col, row, label = v)) + geom_fatfont(family = f) + coord_fixed() +
    labs(title = paste("geom_fatfont(family = \"", f, "\")", sep = ""), caption = "FatFonts: fatfonts.org") + theme_void()
  ggsave(file.path(out, paste0("fatfont-", f, ".png")), p, width = 9, height = 4.5, dpi = 200, device = ragg::agg_png)
  p1 <- ggplot(data.frame(x = 1:9, y = 1, v = 1:9), aes(x, y, label = v)) + geom_fatfont(family = f, levels = 1) + coord_fixed() + theme_void()
  ggsave(file.path(out, paste0("fatfont-", f, "-digits.png")), p1, width = 9, height = 1.4, dpi = 200, device = ragg::agg_png)
}
cat("wrote", length(list.files(out)), "pictures to", out, "\n")
