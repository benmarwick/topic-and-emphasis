# Build the Darwin "On the Origin of Species" (1859 vs 1872) example data for ggtopicemphasis.
#
# Run from the repository root:
#   Rscript r/ggtopicemphasis/data-raw/origin.R
#
# Source (public domain):
#   1st edition (1859): Project Gutenberg ebook #1228
#     https://www.gutenberg.org/cache/epub/1228/pg1228.txt
#   6th edition (1872): Project Gutenberg ebook #2009
#     https://www.gutenberg.org/cache/epub/2009/pg2009.txt
#
# Selection rules (written before reading any counts or drawing any picture):
#   1. The Introduction, whole, in both editions.
#   2. The closing paragraph of the book ("It is interesting to contemplate..."), in both editions.
#   3. The first prose paragraph of each chapter, in both editions, matched by canonical topic.
#      The 1872 edition adds Chapter VII ("Miscellaneous Objections to the Theory of Natural
#      Selection"); it is kept and marked with new_in_1872 = TRUE.
#
# Cleaning rules:
#   - Strip Project Gutenberg header and footer (*** START OF ... *** to *** END OF ... ***).
#   - Join wrapped lines within each paragraph with a single space.
#   - Strip Project Gutenberg plain-text italic underscores (_word_ -> word).
#   - Keep spelling, punctuation and capitalisation as published.

args <- commandArgs(trailingOnly = TRUE)

root <- "."
if (!file.exists(file.path(root, "r", "ggtopicemphasis", "DESCRIPTION"))) {
  stop("Run this script from the top of the repository.", call. = FALSE)
}

cache_dir <- file.path(root, "r", "ggtopicemphasis", "data-raw", "cache")
dir.create(cache_dir, recursive = TRUE, showWarnings = FALSE)

fetch_pg <- function(id) {
  dest <- file.path(cache_dir, paste0("pg", id, ".txt"))
  if (!file.exists(dest)) {
    url <- sprintf("https://www.gutenberg.org/cache/epub/%s/pg%s.txt", id, id)
    message("Downloading ", url)
    utils::download.file(url, dest, mode = "wb", quiet = TRUE)
  }
  lines <- readLines(dest, encoding = "UTF-8", warn = FALSE)
  s <- grep("^\\*\\*\\* START OF", lines)[1]
  e <- grep("^\\*\\*\\* END OF", lines)[1]
  if (is.na(s) || is.na(e) || e <= s) stop("Could not locate Project Gutenberg markers in ", dest, call. = FALSE)
  lines[(s + 1):(e - 1)]
}

clean_para <- function(lines) {
  txt <- paste(trimws(lines), collapse = " ")
  txt <- gsub("\\s+", " ", txt)
  # Strip PG italic underscores around words/phrases
  txt <- gsub("_([^_]+)_", "\\1", txt)
  trimws(txt)
}

split_paragraphs <- function(lines) {
  is_blank <- !nzchar(trimws(lines))
  grp <- cumsum(is_blank)
  blocks <- split(lines[!is_blank], grp[!is_blank])
  vapply(blocks, clean_para, character(1), USE.NAMES = FALSE)
}

# Canonical chapter map: key -> 1859 chapter index, 1872 chapter index, short title
chapter_map <- data.frame(
  passage = c(
    "ch01", "ch02", "ch03", "ch04", "ch05", "ch06",
    "ch07_objections",
    "ch07", "ch08", "ch09", "ch10", "ch11", "ch12", "ch13", "ch14"
  ),
  ch_1859 = c(1L, 2L, 3L, 4L, 5L, 6L, NA_integer_, 7L, 8L, 9L, 10L, 11L, 12L, 13L, 14L),
  ch_1872 = c(1L, 2L, 3L, 4L, 5L, 6L, 7L, 8L, 9L, 10L, 11L, 12L, 13L, 14L, 15L),
  short_title = c(
    "Variation under Domestication",
    "Variation under Nature",
    "Struggle for Existence",
    "Natural Selection",
    "Laws of Variation",
    "Difficulties on Theory",
    "Miscellaneous Objections",
    "Instinct",
    "Hybridism",
    "Imperfection of the Geological Record",
    "Geological Succession of Organic Beings",
    "Geographical Distribution",
    "Geographical Distribution (continued)",
    "Mutual Affinities, Morphology, Embryology",
    "Recapitulation and Conclusion"
  ),
  stringsAsFactors = FALSE
)

extract_edition <- function(body, edition, body_start_line, end_pattern) {
  # 1. Introduction: body INTRODUCTION. to first CHAPTER I.
  intro_candidates <- grep("^INTRODUCTION\\.$", body)
  intro_start <- intro_candidates[intro_candidates >= body_start_line][1]
  ch_candidates <- grep("^CHAPTER [IVX]+\\.$", body)
  ch_starts <- ch_candidates[ch_candidates > intro_start]
  end_line <- grep(end_pattern, body)
  end_line <- end_line[end_line > max(ch_starts)][1]

  intro_lines <- body[(intro_start + 1):(ch_starts[1] - 1)]
  intro_paras <- split_paragraphs(intro_lines)
  intro_text <- paste(intro_paras, collapse = "\n\n")

  # 2. First prose paragraph of each chapter
  ch_rows <- lapply(seq_along(ch_starts), function(k) {
    i <- ch_starts[k]
    j <- if (k < length(ch_starts)) ch_starts[k + 1] - 1 else end_line - 1
    paras <- split_paragraphs(body[i:j])
    # para 1: CHAPTER X. + TITLE; para 2: synopsis; skip italicized/all-caps subheadings
    p_idx <- 3L
    raw_blocks <- {
      chunk <- body[i:min(j, i + 120)]
      is_blank <- !nzchar(trimws(chunk))
      grp <- cumsum(is_blank)
      vapply(split(chunk[!is_blank], grp[!is_blank]), function(x) paste(trimws(x), collapse = " "), character(1))
    }
    while (p_idx <= length(raw_blocks) && grepl("^_[^_]+_\\.?$|^[^a-z]+$", raw_blocks[p_idx])) {
      p_idx <- p_idx + 1L
    }
    first_para <- paras[p_idx]
    map_col <- if (edition == 1859L) "ch_1859" else "ch_1872"
    m_idx <- match(k, chapter_map[[map_col]])
    if (is.na(m_idx)) stop("Unmatched chapter ", k, " in edition ", edition, call. = FALSE)
    data.frame(
      doc_id = sprintf("origin-%d-%s", edition, chapter_map$passage[m_idx]),
      edition = edition,
      passage = chapter_map$passage[m_idx],
      kind = "chapter_opening",
      chapter_num = k,
      title = chapter_map$short_title[m_idx],
      matched = !is.na(chapter_map$ch_1859[m_idx]) && !is.na(chapter_map$ch_1872[m_idx]),
      new_in_1872 = is.na(chapter_map$ch_1859[m_idx]),
      text = first_para,
      stringsAsFactors = FALSE
    )
  })

  # 3. Closing paragraph: final paragraph of the last chapter (begins "It is interesting to contemplate...")
  last_ch_lines <- body[ch_starts[length(ch_starts)]:(end_line - 1)]
  last_ch_paras <- split_paragraphs(last_ch_lines)
  closing_idx <- grep("^It is interesting to contemplate", last_ch_paras)
  if (length(closing_idx) != 1L) {
    stop("Expected exactly one closing paragraph in edition ", edition, ", found ", length(closing_idx), call. = FALSE)
  }
  closing_text <- last_ch_paras[closing_idx]

  intro_row <- data.frame(
    doc_id = sprintf("origin-%d-introduction", edition),
    edition = edition,
    passage = "introduction",
    kind = "introduction",
    chapter_num = 0L,
    title = "Introduction",
    matched = TRUE,
    new_in_1872 = FALSE,
    text = intro_text,
    stringsAsFactors = FALSE
  )
  closing_row <- data.frame(
    doc_id = sprintf("origin-%d-closing", edition),
    edition = edition,
    passage = "closing",
    kind = "closing",
    chapter_num = 99L,
    title = "Closing paragraph",
    matched = TRUE,
    new_in_1872 = FALSE,
    text = closing_text,
    stringsAsFactors = FALSE
  )

  do.call(rbind, c(list(intro_row), ch_rows, list(closing_row)))
}

body_1859 <- fetch_pg("1228")
body_1872 <- fetch_pg("2009")

passages <- rbind(
  extract_edition(body_1859, 1859L, body_start_line = 250L, end_pattern = "^INDEX\\.$"),
  extract_edition(body_1872, 1872L, body_start_line = 650L, end_pattern = "^GLOSSARY OF THE PRINCIPAL")
)
rownames(passages) <- NULL

if (!requireNamespace("topicemphasis", quietly = TRUE)) {
  stop("topicemphasis must be installed to build the origin tables.", call. = FALSE)
}

res <- topicemphasis::te_analyse(passages[, c("doc_id", "text")])

# Build origin_documents.csv: metadata + core document metrics + stance/cohesion + per-lens note counts
meta_cols <- c("doc_id", "edition", "passage", "kind", "chapter_num", "title", "matched", "new_in_1872")
doc_keep <- c(
  "doc_id", "engine_version", "text_sha256",
  "n_paragraphs", "n_sentences", "n_words", "words_per_sentence",
  "flesch_reading_ease", "mean_word_length",
  "median_words_before_main_verb", "max_words_before_main_verb",
  "sentences_12_or_more_before_verb",
  "first_person_per_1000", "passive_per_1000", "be_main_verb_per_1000",
  "nominalization_per_1000", "preposition_per_1000",
  "hedges_per_1000", "boosters_per_1000", "possibility_modal_per_1000",
  "downtoner_per_1000", "seem_appear_per_1000", "connectives_contrastive",
  "neighbours_sharing_a_word_pct", "given_content_words_pct",
  "notes_total",
  grep("^notes_", names(res$documents), value = TRUE)
)
doc_keep <- unique(doc_keep)
docs_out <- merge(passages[, meta_cols], res$documents[, doc_keep], by = "doc_id", sort = FALSE)
docs_out <- docs_out[match(passages$doc_id, docs_out$doc_id), ]
rownames(docs_out) <- NULL

# Also analyse every full chapter (plus full Introduction) in both editions so readers can compare
# framing passages against full-book chapter bodies (~149k words in 1859, ~191k words in 1872).
extract_full_chapters <- function(body, edition, body_start_line, end_pattern) {
  intro_candidates <- grep("^INTRODUCTION\\.$", body)
  intro_start <- intro_candidates[intro_candidates >= body_start_line][1]
  ch_candidates <- grep("^CHAPTER [IVX]+\\.$", body)
  ch_starts <- ch_candidates[ch_candidates > intro_start]
  end_line <- grep(end_pattern, body)
  end_line <- end_line[end_line > max(ch_starts)][1]

  intro_text <- paste(split_paragraphs(body[(intro_start + 1):(ch_starts[1] - 1)]), collapse = "\n\n")
  intro_row <- data.frame(
    doc_id = sprintf("full-%d-introduction", edition),
    edition = edition,
    passage = "introduction",
    kind = "full_introduction",
    chapter_num = 0L,
    title = "Introduction",
    matched = TRUE,
    new_in_1872 = FALSE,
    text = intro_text,
    stringsAsFactors = FALSE
  )

  ch_rows <- lapply(seq_along(ch_starts), function(k) {
    i <- ch_starts[k]
    j <- if (k < length(ch_starts)) ch_starts[k + 1] - 1 else end_line - 1
    paras <- split_paragraphs(body[i:j])
    # drop chapter heading (para 1) and synopsis (para 2)
    if (length(paras) > 2L) paras <- paras[-(1:2)]
    map_col <- if (edition == 1859L) "ch_1859" else "ch_1872"
    m_idx <- match(k, chapter_map[[map_col]])
    data.frame(
      doc_id = sprintf("full-%d-%s", edition, chapter_map$passage[m_idx]),
      edition = edition,
      passage = chapter_map$passage[m_idx],
      kind = "full_chapter",
      chapter_num = k,
      title = chapter_map$short_title[m_idx],
      matched = !is.na(chapter_map$ch_1859[m_idx]) && !is.na(chapter_map$ch_1872[m_idx]),
      new_in_1872 = is.na(chapter_map$ch_1859[m_idx]),
      text = paste(paras, collapse = "\n\n"),
      stringsAsFactors = FALSE
    )
  })
  do.call(rbind, c(list(intro_row), ch_rows))
}

full_passages <- rbind(
  extract_full_chapters(body_1859, 1859L, body_start_line = 250L, end_pattern = "^INDEX\\.$"),
  extract_full_chapters(body_1872, 1872L, body_start_line = 650L, end_pattern = "^GLOSSARY OF THE PRINCIPAL")
)
rownames(full_passages) <- NULL
res_full <- topicemphasis::te_analyse(full_passages[, c("doc_id", "text")])
ch_out <- merge(full_passages[, meta_cols], res_full$documents[, doc_keep], by = "doc_id", sort = FALSE)
ch_out <- ch_out[match(full_passages$doc_id, ch_out$doc_id), ]

# Add per-chapter sentence-level percentages (wait >= 12, writer subject, passive main verb, link types)
sent_stats <- do.call(rbind, lapply(ch_out$doc_id, function(id) {
  s <- res_full$sentences[res_full$sentences$doc_id == id, ]
  sl <- s[s$link != "start", ]
  data.frame(
    doc_id = id,
    pct_wait_12_plus = round(100 * mean(s$words_before_main_verb >= 12, na.rm = TRUE), 2),
    pct_writer_subject = round(100 * mean(s$subject_kind == "writer", na.rm = TRUE), 2),
    pct_passive_verb = round(100 * mean(s$verb_passive, na.rm = TRUE), 2),
    pct_fluid_link = round(100 * mean(sl$link == "fluid"), 2),
    pct_inverted_link = round(100 * mean(sl$link == "inverted"), 2),
    pct_disconnected_link = round(100 * mean(sl$link == "disconnected"), 2),
    stringsAsFactors = FALSE
  )
}))
ch_out <- merge(ch_out, sent_stats, by = "doc_id", sort = FALSE)
ch_out <- ch_out[match(full_passages$doc_id, ch_out$doc_id), ]
rownames(ch_out) <- NULL

# Keep all columns of sentences and terms needed by ggtopicemphasis (plus text, which is public domain)
sents_out <- res$sentences
terms_out <- res$terms

# Record of passages and hashes
record_out <- docs_out[, c("doc_id", "edition", "passage", "kind", "chapter_num", "title",
                           "matched", "new_in_1872", "n_paragraphs", "n_sentences", "n_words", "text_sha256")]

write_lf_csv <- function(df, path) {
  con <- file(path, open = "wb", encoding = "UTF-8")
  on.exit(close(con), add = TRUE)
  utils::write.csv(df, con, row.names = FALSE, na = "", eol = "\n")
}

ext_dir <- file.path(root, "r", "ggtopicemphasis", "inst", "extdata")
write_lf_csv(docs_out, file.path(ext_dir, "origin_documents.csv"))
write_lf_csv(ch_out, file.path(ext_dir, "origin_chapters.csv"))
write_lf_csv(sents_out, file.path(ext_dir, "origin_sentences.csv"))
write_lf_csv(terms_out, file.path(ext_dir, "origin_terms.csv"))
write_lf_csv(record_out, file.path(root, "r", "ggtopicemphasis", "data-raw", "origin_passages.csv"))

cat("Wrote origin tables for", nrow(docs_out), "passages (",
    sum(docs_out$n_words), "words,", nrow(sents_out), "sentences,",
    nrow(terms_out), "terms) and", nrow(ch_out), "full chapters (",
    sum(ch_out$n_words), "words; engine", res$engine_version, ").\n")
cat("File sizes (KB):\n")
for (f in c("origin_documents.csv", "origin_chapters.csv", "origin_sentences.csv", "origin_terms.csv")) {
  p <- file.path(ext_dir, f)
  cat(sprintf("  %-24s %6.1f KB\n", f, file.info(p)$size / 1024))
}
