# Four portraits of the draft (the page's Overview, portraitHTML() in src/ui.js): one mark for each sentence, in four
# rows, with a gap at each paragraph break. Length and the wait for the verb are bars; the link back and the open notes
# are squares. Bars are 26 px high and squares 10 px in a 12 px row, as on the page. Every mark is drawn in the ink
# colour at one of four strengths (the last .pt-bars rules in src/head.html), so the portraits read in grey: the
# quietest for what needs nothing, the strongest for what most needs a look.

te_portrait_shade <- c(0.16, 0.36, 0.6, 0.92)

te_portrait_rows <- c("Length", "Wait for verb", "Link back", "Open notes")

# Positions along the row: one unit a sentence, and a further `gap` at each paragraph break (4 px against bars about
# 7 px wide on the page).
te_slot <- function(paragraph_id, gap = 0.6) {
  n <- length(paragraph_id)
  if (!n) return(numeric())
  p <- ifelse(is.na(paragraph_id), -1, paragraph_id)
  brk <- c(FALSE, p[-1] != p[-n])
  seq_len(n) + gap * cumsum(brk)
}

te_portrait_data <- function(x, doc_id = NULL, dark = FALSE) {
  s <- te_docs(te_table(x, "sentences", "te_portrait_data"), doc_id)
  te_need(s, c("doc_id", "sentence_id", "paragraph_id", "n_words", "words_before_main_verb", "link", "notes"), "sentences", "te_portrait_data")
  pal <- te_palette(dark)
  out <- lapply(split(s, factor(s$doc_id, levels = unique(s$doc_id))), function(d) {
    d <- d[order(d$sentence_id), , drop = FALSE]
    pos <- te_slot(d$paragraph_id)
    n <- d$n_words
    w <- ifelse(is.na(d$words_before_main_verb), 0, d$words_before_main_verb)
    sh <- te_portrait_shade
    len_alpha <- sh[te_band(n)]
    wb <- te_cutoffs$wait_bands
    wait_alpha <- ifelse(w >= wb[2], sh[4], ifelse(w >= wb[1], sh[3], sh[1]))
    lk <- ifelse(is.na(d$link), "start", d$link)
    link_alpha <- unname(c(start = sh[1], fluid = sh[1], inverted = sh[3], outofsync = sh[3], disconnected = sh[4])[lk])
    nn <- ifelse(is.na(d$notes), 0, d$notes)
    note_alpha <- sh[ifelse(nn >= 5, 4, ifelse(nn >= 3, 3, ifelse(nn >= 1, 2, 1)))]
    ink <- pal[["ink"]]
    bar <- function(pct) pmax(8, pct) / 100 * 26
    one <- function(row, ymin, ymax, fill, alpha, value, link = NA_character_) {
      data.frame(doc_id = as.character(d$doc_id), sentence_id = d$sentence_id, row = row, x = pos, ymin = ymin, ymax = ymax,
                 fill = fill, alpha = alpha, value = as.numeric(value), link = link, stringsAsFactors = FALSE)
    }
    rbind(
      one("Length", 0, bar(pmin(n, te_cutoffs$length_cap) * 2), ink, len_alpha, n),
      one("Wait for verb", 0, bar(pmin(w, te_cutoffs$wait_cap) * 4), ink, wait_alpha, d$words_before_main_verb),
      one("Link back", 1, 11, ink, link_alpha, NA, lk),
      one("Open notes", 1, 11, ink, note_alpha, nn)
    )
  })
  out <- do.call(rbind, unname(out))
  out$row <- factor(out$row, levels = te_portrait_rows)
  rownames(out) <- NULL
  out
}

geom_portrait <- function(data, width = 0.96, square = 0.62) {
  tops <- data.frame(row = factor(te_portrait_rows, levels = te_portrait_rows), y = c(26, 26, 12, 12))
  tops <- merge(tops, data.frame(doc_id = unique(data$doc_id), x = 1, stringsAsFactors = FALSE), by = NULL)
  wd <- ifelse(data$row %in% c("Link back", "Open notes"), square, width)
  data$xmin <- data$x - wd / 2
  data$xmax <- data$x + wd / 2
  list(
    ggplot2::geom_rect(data = data, ggplot2::aes(xmin = .data$xmin, xmax = .data$xmax, ymin = .data$ymin, ymax = .data$ymax,
                                                 fill = .data$fill, alpha = .data$alpha), colour = NA, inherit.aes = FALSE),
    ggplot2::geom_blank(data = tops, ggplot2::aes(x = .data$x, y = .data$y), inherit.aes = FALSE),
    ggplot2::scale_fill_identity(),
    ggplot2::scale_alpha_identity()
  )
}

te_portraits <- function(x, doc_id = NULL, dark = FALSE, base_size = 11) {
  d <- te_portrait_data(x, doc_id, dark)
  pal <- te_palette(dark)
  ggplot2::ggplot() +
    geom_portrait(d) +
    ggplot2::facet_grid(row ~ doc_id, scales = "free", space = "free_y", switch = "y") +
    ggplot2::scale_y_continuous(expand = c(0, 0)) +
    ggplot2::scale_x_continuous(expand = c(0.01, 0.01)) +
    theme_te(base_size = base_size, dark = dark) +
    ggplot2::theme(
      strip.placement = "outside",
      strip.text.y.left = ggplot2::element_text(angle = 0, hjust = 0, vjust = 0.5, family = te_font("ui"), colour = pal[["ink3"]],
                                                size = base_size * 0.82, margin = ggplot2::margin(r = 8)),
      strip.text.x = ggplot2::element_text(family = te_font("ui"), colour = pal[["ink"]], face = "bold", hjust = 0, size = base_size * 0.9,
                                           margin = ggplot2::margin(b = 6)),
      panel.spacing.y = grid::unit(5, "pt"),
      panel.spacing.x = grid::unit(14, "pt")
    )
}
