# geom_fatfont(): the glyphs keep ink in proportion to value, and the layer draws on any device.

signed <- function(d) sum(d$x * c(d$y[-1], d$y[1]) - c(d$x[-1], d$x[1]) * d$y) / 2
ink <- function(v, family, levels) {
  p <- fatfont_numeral(v, family = family, levels = levels)
  if (!nrow(p)) return(0)
  sum(vapply(split(p, p$level), function(l) abs(sum(vapply(split(l, l$ring), signed, 0))), 0))
}

test_that("the glyph files are complete", {
  dir <- system.file("glyphs", package = "ggtopicemphasis")
  p <- utils::read.csv(file.path(dir, "fatfont_polygons.csv"))
  s <- utils::read.csv(file.path(dir, "fatfont_slots.csv"))
  for (f in c("cubica", "rotunda", "miguta")) {
    expect_setequal(unique(p$digit[p$family == f]), 1:9)
    expect_setequal(s$digit[s$family == f], 0:9)
  }
  expect_true(all(p$x >= -0.01 & p$x <= 1.01 & p$y >= -0.01 & p$y <= 1.01))
  expect_true(file.exists(system.file("COPYRIGHTS", package = "ggtopicemphasis")))
})

test_that("the ink of every numeral is in proportion to its value", {
  for (f in c("cubica", "rotunda", "miguta")) {
    for (lv in 1:2) {
      unit <- ink(10^(lv - 1), f, lv)
      vals <- seq_len(10^lv - 1)
      r <- vapply(vals, function(v) ink(v, f, lv), 0) / (vals / 10^(lv - 1) * unit)
      expect_true(all(r > 0.95 & r < 1.06), info = paste(f, lv, "levels: ink / value from", round(min(r), 3), "to", round(max(r), 3)))
    }
    expect_equal(nrow(fatfont_numeral(0, family = f)), 0L)
  }
  expect_equal(ink(470, "cubica", 3) / ink(47, "cubica", 2), 1, tolerance = 1e-9)
})

test_that("a child digit sits inside its parent's cell, at a tenth of the area", {
  p <- fatfont_numeral(89, family = "rotunda")
  one <- p[p$level == 2, ]
  expect_true(diff(range(one$y)) < 1 / sqrt(10) + 1e-6)
  expect_true(all(one$x > 0 & one$x < 1 & one$y > 0 & one$y < 1))
  expect_equal(sort(unique(p$digit)), c(8, 9))
})

test_that("bad arguments are refused plainly", {
  expect_error(fatfont_numeral(100), "0 to 99")
  expect_error(fatfont_numeral(4.5), "whole number")
  expect_error(fatfont_numeral(3, family = "gracilia"), "family")
  expect_error(geom_fatfont(levels = 4), "levels")
  expect_error(geom_fatfont(gap = 1), "gap")
})

test_that("the layer builds and draws, and warns about values it cannot show", {
  library(ggplot2)
  d <- expand.grid(x = 1:6, y = 1:3)
  d$n <- c(3, 12, 7, 0, 25, 9, 41, 2, 18, 66, 5, 30, 8, 14, 99, 1, 47, 22)
  p <- ggplot(d, aes(x, y, label = n)) + geom_fatfont() + coord_fixed()
  b <- ggplot_build(p)
  ld <- layer_data(p)
  expect_true(all(c("xmin", "xmax", "ymin", "ymax") %in% names(ld)))
  expect_equal(unique(ld$xmax - ld$xmin), 1)
  tmp <- tempfile(fileext = ".pdf")
  grDevices::pdf(tmp)
  print(p)
  print(p + aes(colour = factor(y)))
  print(ggplot(d, aes(factor(x), factor(y), label = n)) + geom_fatfont(family = "miguta"))
  grDevices::dev.off()
  expect_gt(file.size(tmp), 1000)
  g <- ggplotGrob(p)
  expect_s3_class(g, "gtable")
  grDevices::pdf(NULL)
  expect_warning(print(ggplot(data.frame(x = 1, y = 1, v = 120), aes(x, y, label = v)) + geom_fatfont()), "above 99")
  expect_warning(print(ggplot(data.frame(x = 1, y = 1, v = 2.4), aes(x, y, label = v)) + geom_fatfont()), "rounded")
  expect_warning(print(ggplot(data.frame(x = 1, y = 1, v = -2), aes(x, y, label = v)) + geom_fatfont()), "negative")
  expect_error(print(ggplot(data.frame(x = 1, y = 1, v = "a"), aes(x, y, label = v)) + geom_fatfont()))
  grDevices::dev.off()
})
