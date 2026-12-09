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
  W <- grid::convertWidth(grid::unit(1, "npc"), "in", valueOnly = TRUE)
  it <- x$items
  pal <- x$pal
  sc <- x$size
  fs_h <- 8.6 * sc
  fs_w <- 12.2 * sc
  fs_s <- 6.75 * sc
  lh <- fs_w * 1.55 / 72
  lh_h <- fs_h * 1.6 / 72
  gap <- 6 * sc / 72
  pad <- 1.5 * sc / 72
  width_of <- function(txt, gp) grid::convertWidth(grid::grobWidth(grid::textGrob(txt, gp = gp)), "in", valueOnly = TRUE)
  gp_word <- function(bold, italic) grid::gpar(fontfamily = "serif", fontsize = fs_w, col = pal[["ink"]],
                                              fontface = if (bold && italic) 4 else if (bold) 2 else if (italic) 3 else 1)
  gp_sup <- grid::gpar(fontfamily = "mono", fontsize = fs_s, col = pal[["ink3"]])
  space <- width_of("n", gp_word(FALSE, FALSE)) * 0.55
  kids <- list()
  add <- function(g) kids[[length(kids) + 1]] <<- g
  y <- 0
  for (gname in levels(it$group)) {
    g <- it[it$group == gname, , drop = FALSE]
    if (!nrow(g)) next
    if (y > 0) y <- y + gap
    gp_h <- grid::gpar(fontfamily = "mono", fontsize = fs_h, col = pal[["ink2"]])
    add(grid::textGrob(gname, x = grid::unit(0, "in"), y = grid::unit(1, "npc") - grid::unit(y + lh_h / 2, "in"), hjust = 0, vjust = 0.5, gp = gp_h))
    add(grid::textGrob(sum(g$count), x = grid::unit(width_of(paste0(gname, " "), gp_h), "in"),
                       y = grid::unit(1, "npc") - grid::unit(y + lh_h / 2, "in"), hjust = 0, vjust = 0.5,
                       gp = grid::gpar(fontfamily = "mono", fontsize = fs_h, col = pal[["ink"]], fontface = 2)))
    y <- y + lh_h
    xx <- 0
    for (i in seq_len(nrow(g))) {
      gw <- gp_word(g$weight[i] >= 550, g$italic[i])
      ww <- width_of(g$word[i], gw)
      sup <- if (g$count[i] > 1) as.character(g$count[i]) else ""
      sw <- if (nzchar(sup)) width_of(sup, gp_sup) + pad else 0
      tw <- pad + ww + sw + pad
      if (xx > 0 && xx + tw > W) {
        xx <- 0
        y <- y + lh
      }
      cy <- grid::unit(1, "npc") - grid::unit(y + lh / 2, "in")
      add(grid::textGrob(g$word[i], x = grid::unit(xx + pad, "in"), y = cy, hjust = 0, vjust = 0.5, gp = gw))
      if (nzchar(sup)) add(grid::textGrob(sup, x = grid::unit(xx + pad + ww + pad / 2, "in"), y = cy + grid::unit(fs_w * 0.32 / 72, "in"),
                                          hjust = 0, vjust = 0.5, gp = gp_sup))
      xx <- xx + tw + space
    }
    y <- y + lh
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
    ggplot2::labs(title = title, caption = key) +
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
