# The draft as a line (the page's Length & rhythm lens, sdPath() in src/ui.js; after Stefanie Posavec's "Writing Without
# Words"): each sentence is a straight run as long as its word count, and the line turns right at every full stop. The
# run's colour is its length band. An open circle marks the start, a square the end, and a small dot each new paragraph.

te_draft_line_data <- function(x, doc_id = NULL, dark = FALSE) {
  s <- te_docs(te_table(x, "sentences", "te_draft_line_data"), doc_id)
  te_need(s, c("doc_id", "sentence_id", "paragraph_id", "n_words"), "sentences", "te_draft_line_data")
  pal <- te_palette(dark)
  dx <- c(1, 0, -1, 0)
  dy <- c(0, -1, 0, 1)  # the page draws with y downward; here y runs upward, so a right turn is east, south, west, north
  out <- lapply(split(s, factor(s$doc_id, levels = unique(s$doc_id))), function(d) {
    d <- d[order(d$sentence_id), , drop = FALSE]
    n <- pmax(1, d$n_words)
    k <- (seq_along(n) - 1) %% 4 + 1
    x1 <- c(0, cumsum(dx[k] * n))[seq_along(n)]
    y1 <- c(0, cumsum(dy[k] * n))[seq_along(n)]
    p <- ifelse(is.na(d$paragraph_id), -1, d$paragraph_id)
    first <- c(TRUE, p[-1] != p[-length(p)])
    data.frame(doc_id = as.character(d$doc_id), sentence_id = d$sentence_id, x = x1, y = y1, xend = x1 + dx[k] * n,
               yend = y1 + dy[k] * n, n_words = d$n_words,
               colour = c(pal[["teal"]], pal[["ink2"]], pal[["amber"]], pal[["rose"]])[te_band(d$n_words)],
               paragraph_start = first, stringsAsFactors = FALSE)
  })
  out <- do.call(rbind, unname(out))
  rownames(out) <- NULL
  out
}

geom_draft_line <- function(data, dark = FALSE, scale = 1) {
  pal <- te_palette(dark)
  starts <- data[!duplicated(data$doc_id), , drop = FALSE]
  ends <- data[!duplicated(data$doc_id, fromLast = TRUE), , drop = FALSE]
  paras <- data[data$paragraph_start, , drop = FALSE]
  list(
    ggplot2::geom_segment(data = data, ggplot2::aes(x = .data$x, y = .data$y, xend = .data$xend, yend = .data$yend, colour = .data$colour),
                          linewidth = te_px(2) * scale, lineend = "square", inherit.aes = FALSE),
    if (nrow(paras)) ggplot2::geom_point(data = paras, ggplot2::aes(x = .data$x, y = .data$y), shape = 21, fill = pal[["sheet"]],
                                         colour = pal[["ink2"]], size = 1.34 * scale, stroke = 0.53 * scale, inherit.aes = FALSE),
    ggplot2::geom_point(data = starts, ggplot2::aes(x = .data$x, y = .data$y), shape = 21, fill = pal[["sheet"]], colour = pal[["ink"]],
                        size = 2.25 * scale, stroke = 0.79 * scale, inherit.aes = FALSE),
    ggplot2::geom_point(data = ends, ggplot2::aes(x = .data$xend, y = .data$yend), shape = 15, colour = pal[["ink"]],
                        size = 2.06 * scale, inherit.aes = FALSE),
    ggplot2::scale_colour_identity()
  )
}

te_draft_line <- function(x, doc_id = NULL, dark = FALSE, base_size = 11, ncol = NULL) {
  d <- te_draft_line_data(x, doc_id, dark)
  pal <- te_palette(dark)
  p <- ggplot2::ggplot() +
    geom_draft_line(d, dark) +
    ggplot2::coord_equal() +
    ggplot2::labs(title = "The draft as a line") +
    theme_te(base_size = base_size, dark = dark)
  if (length(unique(d$doc_id)) > 1) {
    p <- p + ggplot2::facet_wrap(~doc_id, ncol = ncol) +
      ggplot2::theme(strip.text = ggplot2::element_text(colour = pal[["ink"]], face = "bold", hjust = 0, size = base_size * 0.85,
                                                        margin = ggplot2::margin(b = 4)))
  }
  p
}
