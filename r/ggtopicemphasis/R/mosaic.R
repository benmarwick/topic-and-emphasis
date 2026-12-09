# "Whose story the draft tells" and "What your sentences do" (the page's Topic position and Action in verbs lenses,
# mosaicHTML() in src/ui.js; after the typographic mosaics of Brath & Banissi 2016): every subject, or every main verb,
# set as a word in its group, heavier the more sentences it heads, with the count beside it. A verb is in italics when
# most of its uses are passive.
#
# The page varies the weight of the type from 300 (one sentence) to 800 (the most). R's text drawing has two weights,
# so the lower half of that range is drawn plain and the upper half bold; the count beside each word carries the number.

te_mosaic_groups <- list(
  subjects = c(writer = "I and we", pointer = "pointing words", pronoun = "other pronouns", action = "actions named as things",
               named = "people and things named"),
  verbs = c(be_have = "be and have", reporting = "reporting", light = "light verbs", other = "other actions")
)

te_mosaic_data <- function(x, doc_id = NULL, what = c("subjects", "verbs")) {
  what <- match.arg(what)
  s <- te_one_doc(te_table(x, "sentences", "te_mosaic_data"), doc_id, "te_mosaic_data")
  s <- s[order(s$sentence_id), , drop = FALSE]
  if (what == "subjects") {
    te_need(s, c("subject", "subject_key", "subject_kind"), "sentences", "te_mosaic_data")
    s <- s[!is.na(s$subject_key), , drop = FALSE]
    form <- sub("(\u2019s|'s)$", "", tolower(s$subject))
    key <- s$subject_key
    kind <- s$subject_kind
    passive <- rep(FALSE, nrow(s))
  } else {
    te_need(s, c("verb_base", "verb_kind", "verb_passive"), "sentences", "te_mosaic_data")
    s <- s[!is.na(s$verb_base), , drop = FALSE]
    form <- s$verb_base
    key <- s$verb_base
    kind <- s$verb_kind
    passive <- !is.na(s$verb_passive) & s$verb_passive
  }
  if (nrow(s) < 6) stop("te_mosaic_data(): the page draws this picture from six ", what, " or more; this document has ", nrow(s), ".", call. = FALSE)
  items <- lapply(split(seq_len(nrow(s)), factor(key, levels = unique(key))), function(i) {
    f <- table(form[i])
    f <- f[order(-as.integer(f), nchar(names(f)))]
    w <- names(f)[1]
    data.frame(key = key[i[1]], word = w, kind = kind[i][match(w, form[i])], count = length(i), passive = sum(passive[i]),
               sentences = paste(s$sentence_id[i], collapse = ","), stringsAsFactors = FALSE)
  })
  items <- do.call(rbind, unname(items))
  mx <- max(items$count)
  w <- te_cutoffs$mosaic_weight
  items$weight <- w[1] + round((w[2] - w[1]) * (items$count - 1) / max(1, mx - 1))
  items$italic <- items$passive * 2 >= items$count & items$passive > 0
  g <- te_mosaic_groups[[what]]
  items$group <- factor(unname(g[items$kind]), levels = unname(g))
  items <- items[order(items$group, -items$count, tolower(items$word)), , drop = FALSE]
  rownames(items) <- NULL
  items
}

te_mosaic_grob <- function(items, dark = FALSE, size = 1) {
  grid::gTree(items = items, pal = te_palette(dark), size = size, cl = "ggtopicemphasis_mosaic")
}

makeContent.ggtopicemphasis_mosaic <- function(x) {
  # The page's layout (.mos in src/head.html): each group is a row; its name and count sit right-aligned in a column
  # 10.5em wide, with a 1.5px rule on its right, and the words flow to the right of it, 12px on.
  W <- grid::convertWidth(grid::unit(1, "npc"), "in", valueOnly = TRUE)
  it <- x$items
  pal <- x$pal
  sc <- x$size
  px <- function(v) v * 0.75 * sc / 72              # CSS pixels to inches, at this size
  fs_h <- 8.6 * sc
  fs_w <- 12.2 * sc
  fs_s <- 6.75 * sc
  lh <- fs_w * 1.55 / 72
  lh_h <- fs_h * 1.45 / 72
  gap <- px(8)
  pad <- px(2)
  hw <- min(px(168), W * 0.4)                       # the column of group names
  rule_x <- hw - px(0.75)
  x0 <- hw + px(12)                                 # where the words start
  WW <- max(W - x0, px(60))
  width_of <- function(txt, gp) grid::convertWidth(grid::grobWidth(grid::textGrob(txt, gp = gp)), "in", valueOnly = TRUE)
  f_text <- te_font("text")
  f_mono <- te_font("mono")
  gp_word <- function(bold, italic) grid::gpar(fontfamily = f_text, fontsize = fs_w, col = pal[["ink"]],
                                              fontface = if (bold && italic) 4 else if (bold) 2 else if (italic) 3 else 1)
  gp_sup <- grid::gpar(fontfamily = f_mono, fontsize = fs_s, col = pal[["ink3"]])
  gp_h <- grid::gpar(fontfamily = f_mono, fontsize = fs_h, col = pal[["ink2"]])
  gp_n <- grid::gpar(fontfamily = f_mono, fontsize = fs_h, col = pal[["ink"]], fontface = 2)
  space <- width_of("n", gp_word(FALSE, FALSE)) * 0.55
  kids <- list()
  add <- function(g) kids[[length(kids) + 1]] <<- g
  top <- function(v) grid::unit(1, "npc") - grid::unit(v, "in")
  y <- 0
  for (gname in levels(it$group)) {
    g <- it[it$group == gname, , drop = FALSE]
    if (!nrow(g)) next
    if (y > 0) y <- y + gap
    y0 <- y
    # the group's name, broken into lines that fit the column, with its count after the last word
    room <- hw - px(10.5)
    words <- strsplit(gname, " ")[[1]]
    lines <- character(0)
    cur <- ""
    for (w in words) {
      cand <- if (nzchar(cur)) paste(cur, w) else w
      if (nzchar(cur) && width_of(cand, gp_h) > room) {
        lines <- c(lines, cur)
        cur <- w
      } else cur <- cand
    }
    n <- as.character(sum(g$count))
    if (width_of(paste0(cur, " ", n), gp_h) > room) {
      lines <- c(lines, cur)
      cur <- ""
    }
    lines <- c(lines, cur)
    hx <- hw - px(10.5)
    for (k in seq_along(lines)) {
      cy <- top(y0 + (lh - lh_h) / 2 + (k - 0.5) * lh_h)
      if (k < length(lines)) {
        add(grid::textGrob(lines[k], x = grid::unit(hx, "in"), y = cy, hjust = 1, vjust = 0.5, gp = gp_h))
      } else {
        nw <- width_of(n, gp_n)
        add(grid::textGrob(n, x = grid::unit(hx, "in"), y = cy, hjust = 1, vjust = 0.5, gp = gp_n))
        if (nzchar(lines[k])) add(grid::textGrob(paste0(lines[k], " "), x = grid::unit(hx - nw, "in"), y = cy, hjust = 1, vjust = 0.5, gp = gp_h))
      }
    }
    h_head <- (lh - lh_h) + length(lines) * lh_h
    # the words
    xx <- 0
    yw <- y0
    for (i in seq_len(nrow(g))) {
      gw <- gp_word(g$weight[i] >= 550, g$italic[i])
      ww <- width_of(g$word[i], gw)
      sup <- if (g$count[i] > 1) as.character(g$count[i]) else ""
      sw <- if (nzchar(sup)) width_of(sup, gp_sup) + px(1) else 0
      tw <- pad + ww + sw + pad
      if (xx > 0 && xx + tw > WW) {
        xx <- 0
        yw <- yw + lh
      }
      cy <- top(yw + lh / 2)
      add(grid::textGrob(g$word[i], x = grid::unit(x0 + xx + pad, "in"), y = cy, hjust = 0, vjust = 0.5, gp = gw))
      if (nzchar(sup)) add(grid::textGrob(sup, x = grid::unit(x0 + xx + pad + ww + px(1), "in"), y = cy + grid::unit(fs_w * 0.32 / 72, "in"),
                                          hjust = 0, vjust = 0.5, gp = gp_sup))
      xx <- xx + tw + space
    }
    y <- y0 + max(h_head, yw - y0 + lh)
    add(grid::segmentsGrob(x0 = grid::unit(rule_x, "in"), x1 = grid::unit(rule_x, "in"), y0 = top(y0 + px(3)), y1 = top(y - px(3)),
                           gp = grid::gpar(col = pal[["ink3"]], lwd = 1.5 * 0.75 * sc)))
  }
  grid::setChildren(x, do.call(grid::gList, kids))
}

geom_word_mosaic <- function(items, dark = FALSE, size = 1) {
  ggplot2::annotation_custom(te_mosaic_grob(items, dark = dark, size = size))
}

te_mosaic_plot <- function(items, title, key, dark, base_size, size) {
  ggplot2::ggplot(data.frame(x = c(0, 1), y = c(0, 1)), ggplot2::aes(.data$x, .data$y)) +
    ggplot2::geom_blank() +
    geom_word_mosaic(items, dark = dark, size = size) +
    ggplot2::scale_x_continuous(expand = c(0, 0)) +
    ggplot2::scale_y_continuous(expand = c(0, 0)) +
    ggplot2::labs(title = title, caption = te_wrap(key)) +
    theme_te(base_size = base_size, dark = dark)
}

te_subjects <- function(x, doc_id = NULL, dark = FALSE, base_size = 11, size = 1) {
  it <- te_mosaic_data(x, doc_id, "subjects")
  te_mosaic_plot(it, "Whose story the draft tells",
                 "A subject is heavier the more sentences it heads. The small figure is the count.", dark, base_size, size)
}

te_verbs <- function(x, doc_id = NULL, dark = FALSE, base_size = 11, size = 1) {
  it <- te_mosaic_data(x, doc_id, "verbs")
  te_mosaic_plot(it, "What your sentences do",
                 "A verb is heavier the more sentences it leads, and in italics when most of its uses are passive. The small figure is the count.",
                 dark, base_size, size)
}
