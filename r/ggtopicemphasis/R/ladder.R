# The link ladder (the page's Old -> new lens, ladderHTML() in src/ui.js): one rung for each sentence, its opening in
# blue and its close in rose, on one scale of words (up to 40). Each content word that the sentence before also used is a
# dot, joined by a line to where that word stood; blue when it lands in the opening, grey when it comes later. A hollow
# dot is a word used earlier, but not in the sentence before. One picture for each paragraph of two or more sentences.

te_ladder_data <- function(x, doc_id = NULL) {
  s <- te_one_doc(te_table(x, "sentences", "te_ladder_data"), doc_id, "te_ladder_data")
  t <- te_table(x, "terms", "te_ladder_data")
  te_need(s, c("sentence_id", "paragraph_id", "n_words", "opening_start", "opening_end", "close_start", "close_end"), "sentences", "te_ladder_data")
  te_need(t, c("sentence_id", "word_index", "in_opening", "prev_word_index", "seen_before"), "terms", "te_ladder_data")
  t <- t[as.character(t$doc_id) == as.character(s$doc_id[1]), , drop = FALSE]
  cap <- te_cutoffs$ladder_cap
  s <- s[order(s$sentence_id), , drop = FALSE]
  keep_p <- names(which(table(s$paragraph_id[!is.na(s$paragraph_id)]) >= 2))
  s <- s[!is.na(s$paragraph_id) & as.character(s$paragraph_id) %in% keep_p, , drop = FALSE]
  if (!nrow(s)) stop("te_ladder_data(): no paragraph of this document has two or more sentences.", call. = FALSE)
  s$row <- stats::ave(s$sentence_id, s$paragraph_id, FUN = seq_along) - 1
  s$y <- -s$row
  rungs <- data.frame(paragraph_id = s$paragraph_id, sentence_id = s$sentence_id, y = s$y, x = 0, xend = pmin(s$n_words, cap),
                      more = s$n_words > cap)
  op <- !is.na(s$opening_start)
  opening <- data.frame(paragraph_id = s$paragraph_id[op], sentence_id = s$sentence_id[op], y = s$y[op],
                        x = pmin(s$opening_start[op] - 1, cap), xend = pmin(s$opening_end[op], cap))
  cl <- !is.na(s$close_start) & (s$close_start - 1) < cap
  close <- data.frame(paragraph_id = s$paragraph_id[cl], sentence_id = s$sentence_id[cl], y = s$y[cl],
                      x = s$close_start[cl] - 1, xend = pmin(s$close_end[cl], cap))
  # one dot for each term in a sentence: the first use, as the page draws it
  t <- t[t$sentence_id %in% s$sentence_id, , drop = FALSE]
  t <- t[order(t$sentence_id, t$word_index), , drop = FALSE]
  key <- if ("term" %in% names(t)) t$term else paste(t$prev_word_index, t$word_index)
  t <- t[!duplicated(paste(t$sentence_id, key)), , drop = FALSE]
  t$at <- t$word_index - 0.5
  t <- t[t$at <= cap, , drop = FALSE]
  m <- match(t$sentence_id, s$sentence_id)
  t$y <- s$y[m]
  t$row <- s$row[m]
  t$paragraph_id <- s$paragraph_id[m]
  linked <- !is.na(t$prev_word_index)
  links <- data.frame(paragraph_id = t$paragraph_id[linked], sentence_id = t$sentence_id[linked],
                      x = ifelse(t$row[linked] > 0, pmin(cap, t$prev_word_index[linked] - 0.5), t$at[linked]),
                      y = ifelse(t$row[linked] > 0, t$y[linked] + 1, t$y[linked] + 11 / 33),
                      xend = t$at[linked], yend = t$y[linked], in_opening = t$in_opening[linked])
  dots <- data.frame(paragraph_id = t$paragraph_id, sentence_id = t$sentence_id, x = t$at, y = t$y,
                     kind = ifelse(linked, ifelse(t$in_opening, "opening", "late"), ifelse(t$seen_before, "earlier", NA)),
                     stringsAsFactors = FALSE)
  dots <- dots[!is.na(dots$kind), , drop = FALSE]
  labels <- data.frame(paragraph_id = s$paragraph_id, y = s$y, label = s$sentence_id)
  list(rungs = rungs, opening = opening, close = close, links = links, dots = dots, labels = labels,
       doc_id = as.character(s$doc_id[1]))
}

geom_rung <- function(data, dark = FALSE, scale = 1) {
  pal <- te_palette(dark)
  w <- te_px(6.5) * scale
  more <- data$rungs[data$rungs$more, , drop = FALSE]
  list(
    ggplot2::geom_segment(data = data$rungs, ggplot2::aes(x = .data$x, xend = .data$xend, y = .data$y, yend = .data$y),
                          colour = pal[["line"]], linewidth = w, lineend = "round", inherit.aes = FALSE),
    if (nrow(data$opening)) ggplot2::geom_segment(data = data$opening, ggplot2::aes(x = .data$x, xend = .data$xend, y = .data$y, yend = .data$y),
                                                  colour = pal[["blue"]], linewidth = w, lineend = "butt", inherit.aes = FALSE),
    if (nrow(data$close)) ggplot2::geom_segment(data = data$close, ggplot2::aes(x = .data$x, xend = .data$xend, y = .data$y, yend = .data$y),
                                                colour = pal[["rose"]], linewidth = w, lineend = "butt", inherit.aes = FALSE),
    # the page's "\u203a" after a rung that runs past the cap, drawn as two strokes so that every graphics device can
    # show it (the pdf device cannot draw the character)
    if (nrow(more)) ggplot2::geom_segment(data = rbind(
      data.frame(paragraph_id = more$paragraph_id, x = more$xend + 0.45, y = more$y + 0.17, xend = more$xend + 0.85, yend = more$y),
      data.frame(paragraph_id = more$paragraph_id, x = more$xend + 0.85, y = more$y, xend = more$xend + 0.45, yend = more$y - 0.17)
    ), ggplot2::aes(x = .data$x, y = .data$y, xend = .data$xend, yend = .data$yend), colour = pal[["ink3"]],
    linewidth = te_px(1.2) * scale, lineend = "round", inherit.aes = FALSE)
  )
}

geom_word_link <- function(data, dark = FALSE, scale = 1) {
  pal <- te_palette(dark)
  l <- data$links
  d <- data$dots
  late <- l[!l$in_opening, , drop = FALSE]
  inn <- l[l$in_opening, , drop = FALSE]
  full <- d[d$kind != "earlier", , drop = FALSE]
  hollow <- d[d$kind == "earlier", , drop = FALSE]
  list(
    if (nrow(late)) ggplot2::geom_segment(data = late, ggplot2::aes(x = .data$x, xend = .data$xend, y = .data$y, yend = .data$yend),
                                          colour = pal[["ink3"]], alpha = 0.8, linewidth = te_px(0.9) * scale, inherit.aes = FALSE),
    if (nrow(inn)) ggplot2::geom_segment(data = inn, ggplot2::aes(x = .data$x, xend = .data$xend, y = .data$y, yend = .data$yend),
                                         colour = pal[["blue"]], alpha = 0.9, linewidth = te_px(1.2) * scale, inherit.aes = FALSE),
    if (nrow(d)) ggplot2::geom_point(data = d, ggplot2::aes(x = .data$x, y = .data$y), shape = 16, colour = pal[["sheet"]],
                                     alpha = 0.94, size = 4.92 * scale, inherit.aes = FALSE),
    if (nrow(full)) ggplot2::geom_point(data = full, ggplot2::aes(x = .data$x, y = .data$y,
                                                                  colour = ifelse(.data$kind == "opening", pal[["blue"]], pal[["ink2"]])),
                                        shape = 16, size = 3.23 * scale, inherit.aes = FALSE),
    if (nrow(hollow)) ggplot2::geom_point(data = hollow, ggplot2::aes(x = .data$x, y = .data$y), shape = 21, fill = pal[["sheet"]],
                                          colour = pal[["ink2"]], stroke = 0.95 * scale, size = 3.02 * scale, inherit.aes = FALSE),
    ggplot2::scale_colour_identity()
  )
}

te_ladder <- function(x, doc_id = NULL, dark = FALSE, base_size = 11) {
  d <- te_ladder_data(x, doc_id)
  pal <- te_palette(dark)
  lab <- d$labels
  ggplot2::ggplot() +
    geom_rung(d, dark) +
    geom_word_link(d, dark) +
    ggplot2::geom_text(data = lab, ggplot2::aes(x = -0.45, y = .data$y, label = .data$label), hjust = 1, family = te_font("mono"),
                       colour = pal[["ink3"]], size = base_size * 0.75 / ggplot2::.pt, inherit.aes = FALSE) +
    ggplot2::facet_grid(paragraph_id ~ ., scales = "free_y", space = "free_y", switch = "y",
                        labeller = ggplot2::labeller(paragraph_id = function(v) paste("Paragraph", v))) +
    ggplot2::scale_x_continuous(limits = c(-2, te_cutoffs$ladder_cap + 1), expand = c(0, 0)) +
    ggplot2::scale_y_continuous(expand = ggplot2::expansion(add = 0.55)) +
    ggplot2::labs(title = "Link ladder") +
    theme_te(base_size = base_size, dark = dark) +
    ggplot2::theme(
      strip.placement = "outside",
      strip.text.y.left = ggplot2::element_text(angle = 0, hjust = 1, vjust = 1, colour = pal[["ink2"]], size = base_size * 0.8,
                                                margin = ggplot2::margin(r = 6)),
      panel.spacing.y = grid::unit(10, "pt")
    )
}
