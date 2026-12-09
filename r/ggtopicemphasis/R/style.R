# The page's colours and cut-offs, taken from src/head.html and src/ui.js. tests/geom_style.test.js in the repository
# reads both files and checks that every value here is the page's own, so the pictures cannot drift from the page.

te_palette <- function(dark = FALSE) {
  if (isTRUE(dark)) {
    c(bg = "#0F1519", sheet = "#161E24", ink = "#E3E9EA", ink2 = "#A9B6BD", ink3 = "#77858E", line = "#2B363E",
      chip = "#222C34", amber = "#F2A64A", blue = "#82B1FF", rose = "#FF8CB0", teal = "#5DD3C6", violet = "#B8A1FF",
      olive = "#B5D975")
  } else {
    c(bg = "#E8ECEB", sheet = "#FAFBF9", ink = "#15212B", ink2 = "#4A5A66", ink3 = "#7C8A94", line = "#CDD6D7",
      chip = "#DCE3E2", amber = "#A65800", blue = "#1D5FC4", rose = "#BF2460", teal = "#0A7A72", violet = "#6A3FD0",
      olive = "#55741A")
  }
}

te_cutoffs <- list(
  length_bands = c(12, 22, 29),   # bandOf(): 1-12 short, 13-22 medium, 23-29 long, 30 and over very long
  length_cap = 50,                # portrait bar heights stop at 50 words
  wait_bands = c(8, 12),          # words before the main verb: 8 a long wait, 12 enough for a note
  wait_cap = 25,                  # portrait bar heights stop at 25 words
  long_sentence = 23,             # "Where the length sits": a long sentence has 23 words or more
  ladder_cap = 40,                # the link ladder shows the first 40 words of a sentence
  grid_terms = 14,                # the topic grid charts up to 14 terms
  grid_wide = 40,                 # beyond 40 sentences the topic grid shows paragraphs as columns
  mosaic_weight = c(300, 800)     # the mosaic's font weight runs from 300 (one sentence) to 800 (the most)
)

# Sizes at the page's own scale, so that a picture drawn at about its size on the page looks the same.
# Line widths are in ggplot2 units (1 = 0.75 mm); a CSS pixel is 1/96 inch, so px / (72.27 / 25.4) gives the width.
te_px <- function(px) px / (72.27 / 25.4)

te_band <- function(n) {
  b <- te_cutoffs$length_bands
  ifelse(n <= b[1], 1L, ifelse(n <= b[2], 2L, ifelse(n <= b[3], 3L, 4L)))
}

theme_te <- function(base_size = 11, base_family = "sans", dark = FALSE) {
  p <- te_palette(dark)
  ggplot2::theme_void(base_size = base_size, base_family = base_family) +
    ggplot2::theme(
      plot.background = ggplot2::element_rect(fill = p[["sheet"]], colour = NA),
      panel.background = ggplot2::element_rect(fill = p[["sheet"]], colour = NA),
      text = ggplot2::element_text(colour = p[["ink2"]], family = base_family),
      plot.title = ggplot2::element_text(colour = p[["ink"]], face = "bold", size = base_size * 1.15, hjust = 0,
                                         margin = ggplot2::margin(b = 6)),
      plot.subtitle = ggplot2::element_text(colour = p[["ink2"]], size = base_size * 0.9, hjust = 0,
                                            margin = ggplot2::margin(b = 8)),
      plot.caption = ggplot2::element_text(colour = p[["ink3"]], size = base_size * 0.8, hjust = 0),
      strip.text = ggplot2::element_text(colour = p[["ink3"]], family = "mono", size = base_size * 0.75),
      plot.margin = ggplot2::margin(10, 12, 10, 12),
      legend.position = "none"
    )
}

# Tables for a stand-in pair of texts (an abstract and its plain-language summary, written for this package), made with
# topicemphasis 0.58.0, so that the examples run without that package. tests/geom_data.test.js keeps them current.
te_example <- function() {
  dir <- system.file("extdata", package = "ggtopicemphasis", mustWork = TRUE)
  rd <- function(f) utils::read.csv(file.path(dir, f), stringsAsFactors = FALSE, na.strings = "", encoding = "UTF-8")
  list(sentences = te_logicals(rd("example_sentences.csv")), terms = te_logicals(rd("example_terms.csv")))
}

# --- shared input helpers -------------------------------------------------------------------------------------------

# Tables read back from CSV hold "true" and "false" as text; make them logical.
te_logicals <- function(df) {
  for (k in names(df)) {
    v <- df[[k]]
    if (is.character(v) && all(is.na(v) | v %in% c("true", "false", "TRUE", "FALSE"))) df[[k]] <- toupper(v) == "TRUE"
  }
  df
}


te_table <- function(x, table, fn) {
  if (is.data.frame(x)) {
    if (table == "sentences" && all(c("sentence_id", "n_words") %in% names(x))) return(te_logicals(x))
    if (table == "terms" && all(c("term_id", "word_index") %in% names(x))) return(te_logicals(x))
    stop(fn, "() needs the ", table, " table: give the result of topicemphasis::te_analyse().", call. = FALSE)
  }
  if (is.list(x) && !is.null(x[[table]])) return(te_logicals(as.data.frame(x[[table]], stringsAsFactors = FALSE)))
  stop(fn, "() needs the result of topicemphasis::te_analyse(), or a list with a `", table, "` table.", call. = FALSE)
}

te_need <- function(df, cols, table, fn) {
  miss <- setdiff(cols, names(df))
  if (length(miss)) {
    stop(fn, "() needs the column", if (length(miss) > 1) "s", " ", paste(miss, collapse = ", "), " in the ", table,
         " table. They came in topicemphasis 0.58.0; analyse the texts again with that version or later.", call. = FALSE)
  }
}

te_one_doc <- function(df, doc_id, fn) {
  ids <- unique(as.character(df$doc_id))
  if (!length(ids)) stop(fn, "(): the table is empty.", call. = FALSE)
  if (is.null(doc_id)) {
    if (length(ids) > 1) message(fn, "(): drawing the first document, \"", ids[1], "\". Choose another with `doc_id`.")
    doc_id <- ids[1]
  }
  if (!as.character(doc_id) %in% ids) stop(fn, "(): there is no document \"", doc_id, "\".", call. = FALSE)
  df[as.character(df$doc_id) == as.character(doc_id), , drop = FALSE]
}

te_docs <- function(df, doc_id) {
  if (is.null(doc_id)) return(df)
  df[as.character(df$doc_id) %in% as.character(doc_id), , drop = FALSE]
}

# Break a long subtitle or caption into lines, so that it does not run off a narrow plot.
te_wrap <- function(x, width = 80) paste(strwrap(x, width = width), collapse = "\n")
