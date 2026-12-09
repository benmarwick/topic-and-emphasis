# Where the length sits (the page's Load map, lengthHTML() in src/ui.js): every sentence as one line set on its main
# verb. The words a reader holds before the verb run left, in ink, rose when there are 12 or more; the verb and what
# follows run right, in grey. A sentence with no main verb found is a dashed line, whole. A gap is a paragraph break.

te_verb_line_data <- function(x, doc_id = NULL, dark = FALSE) {
  s <- te_docs(te_table(x, "sentences", "te_verb_line_data"), doc_id)
  te_need(s, c("doc_id", "sentence_id", "paragraph_id", "n_words", "words_before_main_verb"), "sentences", "te_verb_line_data")
  pal <- te_palette(dark)
  hot <- te_cutoffs$wait_bands[2]
  out <- lapply(split(s, factor(s$doc_id, levels = unique(s$doc_id))), function(d) {
    d <- d[order(d$sentence_id), , drop = FALSE]
    y <- -te_slot(d$paragraph_id, gap = 1)
    pre <- d$words_before_main_verb
    post <- ifelse(is.na(pre), NA, d$n_words - pre)
    seg <- function(part, x0, x1, colour, alpha, keep) {
      if (!any(keep)) return(NULL)
      data.frame(doc_id = as.character(d$doc_id[keep]), sentence_id = d$sentence_id[keep], part = part, y = y[keep],
                 x = x0[keep], xend = x1[keep], colour = colour[keep], alpha = alpha, stringsAsFactors = FALSE)
    }
    n <- nrow(d)
    rbind(
      seg("before", -ifelse(is.na(pre), 0, pre), rep(0, n), ifelse(!is.na(pre) & pre >= hot, pal[["rose"]], pal[["ink2"]]), 1,
          !is.na(pre) & pre > 0),
      seg("after", rep(0, n), ifelse(is.na(post), 0, post), rep(pal[["ink3"]], n), 0.5, !is.na(pre)),
      seg("no verb", rep(0, n), d$n_words, rep(pal[["line"]], n), 1, is.na(pre))
    )
  })
  out <- do.call(rbind, unname(out))
  rownames(out) <- NULL
  out
}

geom_verb_line <- function(data, linewidth = 1.125) {
  solid <- data[data$part != "no verb", , drop = FALSE]
  dashed <- data[data$part == "no verb", , drop = FALSE]
  list(
    if (nrow(solid)) ggplot2::geom_segment(data = solid, ggplot2::aes(x = .data$x, xend = .data$xend, y = .data$y, yend = .data$y,
                                                                       colour = .data$colour, alpha = .data$alpha),
                                           linewidth = linewidth, lineend = "butt", inherit.aes = FALSE),
    if (nrow(dashed)) ggplot2::geom_segment(data = dashed, ggplot2::aes(x = .data$x, xend = .data$xend, y = .data$y, yend = .data$y,
                                                                         colour = .data$colour),
                                            linewidth = linewidth, linetype = "22", lineend = "butt", inherit.aes = FALSE),
    ggplot2::scale_colour_identity(),
    ggplot2::scale_alpha_identity()
  )
}

te_verb_lines <- function(x, doc_id = NULL, dark = FALSE, base_size = 11) {
  s <- te_one_doc(te_table(x, "sentences", "te_verb_lines"), doc_id, "te_verb_lines")
  d <- te_verb_line_data(s, dark = dark)
  pal <- te_palette(dark)
  s <- s[order(s$sentence_id), , drop = FALSE]
  ys <- -te_slot(s$paragraph_id, gap = 1)
  lab <- data.frame(y = ys, label = s$sentence_id)
  lab <- lab[s$sentence_id == 1 | s$sentence_id %% 5 == 0, , drop = FALSE]
  left <- min(c(-8, d$x))
  right <- max(c(16, d$xend))
  nudge <- 0.012 * (right - left)
  long <- s$n_words >= te_cutoffs$long_sentence & !is.na(s$words_before_main_verb)
  front <- sum(long & s$words_before_main_verb >= te_cutoffs$wait_bands[2])
  tail <- sum(long & s$words_before_main_verb <= 6)
  sub <- if (any(long)) {
    paste0("Of ", sum(long), " sentence", if (sum(long) != 1) "s", " of ", te_cutoffs$long_sentence, " words or more, ", tail,
           if (tail == 1) " carries" else " carry", " the length after the main verb, ", front,
           if (front == 1) " makes" else " make", " the reader wait 12 words or more for it",
           if (sum(long) - front - tail > 0) paste0(", and ", sum(long) - front - tail, if (sum(long) - front - tail == 1) " falls" else " fall", " between") else "", ".")
  } else paste0("No sentence here runs to ", te_cutoffs$long_sentence, " words.")
  ggplot2::ggplot() +
    ggplot2::annotate("segment", x = 0, xend = 0, y = max(ys) + 0.8, yend = min(ys) - 0.5, colour = pal[["ink3"]], linewidth = te_px(0.7)) +
    geom_verb_line(d) +
    ggplot2::annotate("text", x = left - nudge, y = lab$y, label = lab$label, hjust = 1, family = te_font("mono"), colour = pal[["ink3"]],
                      size = base_size * 0.7 / ggplot2::.pt) +
    ggplot2::annotate("text", x = -nudge, y = max(ys) + 1.4, label = "\u2190 words before the verb", hjust = 1, family = te_font("mono"),
                      colour = pal[["ink3"]], size = base_size * 0.7 / ggplot2::.pt) +
    ggplot2::annotate("text", x = nudge, y = max(ys) + 1.4, label = "the main verb, and what follows \u2192", hjust = 0, family = te_font("mono"),
                      colour = pal[["ink3"]], size = base_size * 0.7 / ggplot2::.pt) +
    ggplot2::scale_x_continuous(expand = ggplot2::expansion(mult = c(0.06, 0.02))) +
    ggplot2::labs(title = "Where the length sits", subtitle = te_wrap(sub)) +
    theme_te(base_size = base_size, dark = dark)
}
