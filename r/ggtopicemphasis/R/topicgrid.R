# The topic grid (the page's Topic grid lens, gridHTML() in src/ui.js): the terms the draft keeps using, sentence by
# sentence. Rows are the page's own grid terms (nouns in two or more sentences, up to 14, in order of first use);
# columns are sentences, with a rule at each paragraph's first. A filled teal dot: the term comes before the main verb,
# where readers look for the topic. An open grey ring: it comes after, as news. Beyond 40 sentences the columns are
# paragraphs, as on the page.

te_topic_grid_data <- function(x, doc_id = NULL, by = c("auto", "sentence", "paragraph")) {
  by <- match.arg(by)
  s <- te_one_doc(te_table(x, "sentences", "te_topic_grid_data"), doc_id, "te_topic_grid_data")
  t <- te_table(x, "terms", "te_topic_grid_data")
  te_need(t, c("sentence_id", "grid_rank", "before_main_verb"), "terms", "te_topic_grid_data")
  t <- t[as.character(t$doc_id) == as.character(s$doc_id[1]) & !is.na(t$grid_rank), , drop = FALSE]
  s <- s[!is.na(s$paragraph_id), , drop = FALSE]
  s <- s[order(s$sentence_id), , drop = FALSE]
  if (by == "auto") by <- if (nrow(s) > te_cutoffs$grid_wide) "paragraph" else "sentence"
  # the label of each term: its commonest form, the shorter on a tie (wordOf() in src/engine.js)
  ranks <- sort(unique(t$grid_rank))
  label <- vapply(ranks, function(r) {
    if (!"word" %in% names(t)) return(paste("term", r))
    w <- tolower(t$word[t$grid_rank == r])
    f <- table(w)
    f <- f[order(-as.integer(f), nchar(names(f)))]
    names(f)[1]
  }, "")
  cols <- if (by == "sentence") {
    data.frame(col = seq_len(nrow(s)), label = as.character(s$sentence_id), paragraph_id = s$paragraph_id,
               first = c(TRUE, s$paragraph_id[-1] != s$paragraph_id[-nrow(s)]), stringsAsFactors = FALSE)
  } else {
    ps <- unique(s$paragraph_id)
    data.frame(col = seq_along(ps), label = paste0("\u00b6", seq_along(ps)), paragraph_id = ps, first = TRUE, stringsAsFactors = FALSE)
  }
  unit <- if (by == "sentence") match(t$sentence_id, s$sentence_id) else match(s$paragraph_id[match(t$sentence_id, s$sentence_id)], cols$paragraph_id)
  t <- t[!is.na(unit), , drop = FALSE]
  unit <- unit[!is.na(unit)]
  cells <- stats::aggregate(list(before = !is.na(t$before_main_verb) & t$before_main_verb),
                            by = list(grid_rank = t$grid_rank, col = unit), FUN = any)
  cells$row <- match(cells$grid_rank, ranks)
  cells$side <- ifelse(cells$before, "before", "after")
  rows <- data.frame(row = seq_along(ranks), grid_rank = ranks, label = label, stringsAsFactors = FALSE)
  list(cells = cells[c("row", "col", "grid_rank", "side")], rows = rows, cols = cols, by = by, doc_id = as.character(s$doc_id[1]))
}

geom_topic_grid <- function(data, dark = FALSE, scale = 1) {
  pal <- te_palette(dark)
  cl <- data$cells
  nr <- nrow(data$rows)
  nc <- nrow(data$cols)
  firsts <- data$cols$col[data$cols$first]
  list(
    if (nr > 1) ggplot2::annotate("segment", x = 0.5, xend = nc + 0.5, y = -(seq_len(nr - 1) + 0.5), yend = -(seq_len(nr - 1) + 0.5),
                                  colour = pal[["line"]], alpha = 0.55, linewidth = te_px(1)),
    ggplot2::annotate("segment", x = firsts - 0.5, xend = firsts - 0.5, y = -0.5, yend = -(nr + 0.5), colour = pal[["line"]],
                      linewidth = te_px(2)),
    ggplot2::annotate("segment", x = 0.5, xend = nc + 0.5, y = -0.5, yend = -0.5, colour = pal[["line"]], linewidth = te_px(1)),
    if (any(cl$side == "before")) ggplot2::geom_point(data = cl[cl$side == "before", ], ggplot2::aes(x = .data$col, y = -.data$row),
                                                     shape = 16, colour = pal[["teal"]], size = 2.6 * scale, inherit.aes = FALSE),
    if (any(cl$side == "after")) ggplot2::geom_point(data = cl[cl$side == "after", ], ggplot2::aes(x = .data$col, y = -.data$row),
                                                    shape = 1, colour = pal[["ink3"]], size = 2.6 * scale, stroke = 0.6 * scale,
                                                    inherit.aes = FALSE)
  )
}

te_topic_grid <- function(x, doc_id = NULL, by = c("auto", "sentence", "paragraph"), dark = FALSE, base_size = 11) {
  d <- te_topic_grid_data(x, doc_id, by)
  if (!nrow(d$rows)) stop("te_topic_grid(): no noun appears in more than one sentence yet, so there is nothing to chart.", call. = FALSE)
  pal <- te_palette(dark)
  nc <- nrow(d$cols)
  nr <- nrow(d$rows)
  # the label column, as the page sets it: a band in the page colour, each term a pill (sheet fill, a 1px rule in the
  # line colour) set left in the mono face
  left <- 0.5 - max(4.5, max(nchar(d$rows$label)) * 0.42 + 1.4)
  mono <- te_font("mono")
  chip <- list("label", x = left + 0.15, y = -d$rows$row, label = d$rows$label, hjust = 0, family = mono,
               fill = pal[["sheet"]], colour = pal[["ink3"]], label.r = grid::unit(0.45, "lines"),
               label.padding = grid::unit(0.25, "lines"), size = base_size * 0.78 / ggplot2::.pt)
  chip <- if (utils::packageVersion("ggplot2") >= "4.0.0") c(chip, border.colour = pal[["line"]], linewidth = te_px(1))
          else c(chip, label.size = te_px(1))
  ggplot2::ggplot() +
    ggplot2::annotate("rect", xmin = left, xmax = 0.5, ymin = -(nr + 0.5), ymax = -0.5, fill = pal[["bg"]]) +
    ggplot2::annotate("segment", x = left, xend = 0.5, y = -(seq_len(nr) - 0.5), yend = -(seq_len(nr) - 0.5), colour = pal[["line"]],
                      alpha = c(1, rep(0.55, nr - 1)), linewidth = te_px(1)) +
    geom_topic_grid(d, dark) +
    do.call(ggplot2::annotate, chip) +
    ggplot2::annotate("text", x = d$cols$col, y = -0.2, label = d$cols$label, family = mono, colour = pal[["ink3"]],
                      size = base_size * 0.75 / ggplot2::.pt, vjust = 0) +
    ggplot2::coord_fixed(ratio = 22 / 19, clip = "off") +
    ggplot2::scale_x_continuous(limits = c(left, nc + 0.6), expand = c(0, 0)) +
    ggplot2::scale_y_continuous(expand = ggplot2::expansion(add = c(0.2, 0.9))) +
    ggplot2::labs(title = "Terms the draft keeps using, sentence by sentence",
                  caption = te_wrap(paste0("Filled dot: before the main verb, where readers look for the topic. Ring: after it, as news. ",
                                           "Rows are in order of first use.", if (d$by == "paragraph") " Columns are paragraphs." else ""))) +
    theme_te(base_size = base_size, dark = dark)
}
