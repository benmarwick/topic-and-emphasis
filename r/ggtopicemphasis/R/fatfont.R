# FatFonts as a ggplot2 layer: numerals whose ink is in proportion to their value
# (Nacenta, Hinrichs & Carpendale 2012, <doi:10.1145/2254556.2254636>; glyphs from http://fatfonts.org/, CC BY-SA 3.0).
# Each digit is drawn from the designers' own outlines, read from inst/glyphs (made by tools/fatfont_glyphs.py).
# The next digit down sits in the slot the designers left in its parent, at a tenth of the area, so the ink of a
# whole numeral is in proportion to its value.

.ff <- new.env(parent = emptyenv())

ff_families <- c("cubica", "rotunda", "miguta")

`%|||%` <- function(a, b) if (is.null(a)) b else a

ff_load <- function() {
  if (is.null(.ff$polygons)) {
    dir <- system.file("glyphs", package = "ggtopicemphasis", mustWork = TRUE)
    p <- utils::read.csv(file.path(dir, "fatfont_polygons.csv"), stringsAsFactors = FALSE)
    s <- utils::read.csv(file.path(dir, "fatfont_slots.csv"), stringsAsFactors = FALSE)
    .ff$polygons <- split(p[c("ring", "x", "y")], paste(p$family, p$digit))
    .ff$slots <- s
  }
  invisible(NULL)
}

ff_slot <- function(family, digit) {
  s <- .ff$slots
  r <- s[s$family == family & s$digit == digit, , drop = FALSE]
  c(r$x[1], r$y[1])
}

ff_check_family <- function(family) {
  if (!is.character(family) || length(family) != 1 || !family %in% ff_families) {
    stop("`family` must be one of \"", paste(ff_families, collapse = "\", \""), "\".", call. = FALSE)
  }
  family
}

ff_check_levels <- function(levels) {
  if (!is.numeric(levels) || length(levels) != 1 || !levels %in% 1:3) stop("`levels` must be 1, 2 or 3.", call. = FALSE)
  as.integer(levels)
}

# The outlines of one numeral in a unit cell (help page: man/fatfont_numeral.Rd).
fatfont_numeral <- function(value, family = "cubica", levels = 2) {
  family <- ff_check_family(family)
  levels <- ff_check_levels(levels)
  if (!is.numeric(value) || length(value) != 1 || is.na(value) || value < 0 || value >= 10^levels || value != round(value)) {
    stop("`value` must be one whole number from 0 to ", 10^levels - 1, " for ", levels, " level", if (levels > 1) "s", ".", call. = FALSE)
  }
  ff_load()
  digits <- as.integer(strsplit(formatC(value, width = levels, flag = "0", format = "d"), "")[[1]])
  out <- list()
  x0 <- 0
  y0 <- 0
  side <- 1
  parent <- NA_integer_
  for (k in seq_along(digits)) {
    if (k > 1) {
      s <- ff_slot(family, parent)
      ns <- side / sqrt(10)
      x0 <- x0 + side * s[1] - ns / 2
      y0 <- y0 + side * s[2] - ns / 2
      side <- ns
    }
    d <- digits[k]
    if (d > 0) {
      g <- .ff$polygons[[paste(family, d)]]
      out[[length(out) + 1]] <- data.frame(level = k, digit = d, ring = g$ring, x = x0 + side * g$x, y = y0 + side * g$y)
    }
    parent <- d
  }
  if (!length(out)) return(data.frame(level = integer(), digit = integer(), ring = integer(), x = numeric(), y = numeric()))
  do.call(rbind, out)
}

ff_prepare_values <- function(v, levels) {
  if (!is.numeric(v)) stop("geom_fatfont() needs numbers in `label`.", call. = FALSE)
  if (any(v < 0, na.rm = TRUE)) {
    warning("FatFonts show values from 0 up; ", sum(v < 0, na.rm = TRUE), " negative value(s) are not drawn.", call. = FALSE)
    v[!is.na(v) & v < 0] <- NA
  }
  if (any(v != round(v), na.rm = TRUE)) {
    warning("geom_fatfont() draws whole numbers; values were rounded.", call. = FALSE)
    v <- round(v)
  }
  top <- 10^levels - 1
  if (any(v > top, na.rm = TRUE)) {
    warning(sum(v > top, na.rm = TRUE), " value(s) above ", top, " are drawn as ", top, ". Use `levels = ", min(levels + 1, 3),
      "`, or rescale the values.", call. = FALSE)
    v[!is.na(v) & v > top] <- top
  }
  v
}

GeomFatfont <- ggplot2::ggproto("GeomFatfont", ggplot2::Geom,
  required_aes = c("x", "y", "label"),
  default_aes = ggplot2::aes(colour = "black", alpha = NA),
  extra_params = c("na.rm", "width", "height"),
  setup_data = function(data, params) {
    data$width <- data$width %|||% params$width %|||% ggplot2::resolution(data$x, FALSE)
    data$height <- data$height %|||% params$height %|||% ggplot2::resolution(data$y, FALSE)
    data$xmin <- data$x - data$width / 2
    data$xmax <- data$x + data$width / 2
    data$ymin <- data$y - data$height / 2
    data$ymax <- data$y + data$height / 2
    data
  },
  draw_panel = function(self, data, panel_params, coord, family = "cubica", levels = 2, gap = 0.06) {
    family <- ff_check_family(family)
    levels <- ff_check_levels(levels)
    data$label <- ff_prepare_values(data$label, levels)
    data <- data[!is.na(data$label) & data$label > 0, , drop = FALSE]
    if (!nrow(data)) return(grid::nullGrob())
    d <- coord$transform(data, panel_params)
    shapes <- lapply(d$label, fatfont_numeral, family = family, levels = levels)
    grid::gTree(
      cells = data.frame(xmin = d$xmin, xmax = d$xmax, ymin = d$ymin, ymax = d$ymax),
      shapes = shapes, gap = gap,
      fills = ggplot2::alpha(d$colour, d$alpha),
      cl = "ggtopicemphasis_fatfont"
    )
  },
  draw_key = ggplot2::draw_key_rect
)

# Drawn when the size of the panel is known, so that every numeral is square on the page whatever the panel's shape.
makeContent.ggtopicemphasis_fatfont <- function(x) {
  vw <- grid::convertWidth(grid::unit(1, "npc"), "in", valueOnly = TRUE)
  vh <- grid::convertHeight(grid::unit(1, "npc"), "in", valueOnly = TRUE)
  cl <- x$cells
  kids <- lapply(seq_len(nrow(cl)), function(i) {
    s <- x$shapes[[i]]
    if (!nrow(s)) return(NULL)
    w <- abs(cl$xmax[i] - cl$xmin[i]) * vw
    h <- abs(cl$ymax[i] - cl$ymin[i]) * vh
    side <- min(w, h) * (1 - x$gap)
    cx <- (cl$xmin[i] + cl$xmax[i]) / 2 * vw
    cy <- (cl$ymin[i] + cl$ymax[i]) / 2 * vh
    grid::pathGrob(
      x = cx - side / 2 + side * s$x, y = cy - side / 2 + side * s$y,
      id = as.integer(factor(paste(s$level, s$ring))), rule = "evenodd", default.units = "in",
      gp = grid::gpar(fill = x$fills[i], col = NA)
    )
  })
  grid::setChildren(x, do.call(grid::gList, Filter(Negate(is.null), kids)))
}

geom_fatfont <- function(mapping = NULL, data = NULL, stat = "identity", position = "identity", ...,
                         family = "cubica", levels = 2, gap = 0.06, width = NULL, height = NULL,
                         na.rm = FALSE, show.legend = NA, inherit.aes = TRUE) {
  ff_check_family(family)
  ff_check_levels(levels)
  if (!is.numeric(gap) || length(gap) != 1 || gap < 0 || gap >= 1) stop("`gap` must be a number from 0 up to, but not including, 1.", call. = FALSE)
  ggplot2::layer(
    data = data, mapping = mapping, stat = stat, geom = GeomFatfont, position = position,
    show.legend = show.legend, inherit.aes = inherit.aes,
    params = list(family = family, levels = levels, gap = gap, width = width, height = height, na.rm = na.rm, ...)
  )
}
