# The pictures against the page's own geometry (tests/testthat/golden/page_pictures.json, made by tools/page_pictures.js
# from the engine's internal analysis), on the example pair, and on the shared cases where the tables carry the columns.

ex <- te_example()
page <- function() {
  testthat::skip_if_not_installed("jsonlite")
  jsonlite::fromJSON(testthat::test_path("golden", "page_pictures.json"), simplifyVector = TRUE)
}
golden <- function() {
  testthat::skip_if_not_installed("jsonlite")
  g <- jsonlite::fromJSON(testthat::test_path("golden", "expected.json"), simplifyVector = TRUE)
  list(sentences = g$sentences, terms = g$terms)
}
draw <- function(p) {
  tmp <- tempfile(fileext = ".pdf")
  grDevices::pdf(tmp, width = 8, height = 6)
  on.exit(grDevices::dev.off())
  suppressWarnings(print(p))  # the pdf device may warn that it cannot draw an arrow or a dot glyph in its standard fonts
  invisible(TRUE)
}

test_that("the colours and cut-offs are the page's", {
  p <- te_palette()
  expect_equal(unname(p[c("teal", "amber", "rose", "blue", "ink3")]), c("#0A7A72", "#A65800", "#BF2460", "#1D5FC4", "#7C8A94"))
  expect_equal(te_cutoffs$length_bands, c(12, 22, 29))
  expect_equal(length(te_palette(dark = TRUE)), length(p))
  expect_s3_class(theme_te(), "theme")
})

test_that("the portraits follow portraitHTML()", {
  pg <- page()
  for (doc in c("abstract", "summary")) {
    d <- te_portrait_data(ex, doc_id = doc)
    want <- pg$docs[[doc]]$portraits
    len <- d[d$row == "Length", ]
    expect_equal(len$ymax, want$length_pct / 100 * 26)
    expect_equal(len$alpha, te_portrait_shade[want$length_band + 1])
    wait <- d[d$row == "Wait for verb", ]
    expect_equal(wait$ymax, want$wait_pct / 100 * 26)
    expect_equal(wait$alpha, te_portrait_shade[c(w1 = 1, w2 = 3, w3 = 4)[want$wait_class]], ignore_attr = TRUE)
    expect_equal(d$link[d$row == "Link back"], want$link)
    notes <- d[d$row == "Open notes", ]
    expect_equal(as.integer(cut(notes$value, c(-1, 0, 2, 4, Inf))) - 1L, want$notes_class)
  }
  expect_true(draw(te_portraits(ex)))
})

test_that("where the length sits follows lengthHTML()", {
  pg <- page()
  for (doc in c("abstract", "summary")) {
    d <- te_verb_line_data(ex, doc_id = doc)
    want <- pg$docs[[doc]]$verb_lines
    before <- d[d$part == "before", ]
    w <- want[!is.na(want$before) & want$before > 0, ]
    expect_equal(-before$x, w$before)
    expect_equal(before$colour == te_palette()[["rose"]], w$hot)
    after <- d[d$part == "after", ]
    expect_equal(after$xend, want$after[!is.na(want$after)])
    expect_equal(sum(d$part == "no verb"), sum(want$no_verb))
  }
  expect_true(draw(te_verb_lines(ex, doc_id = "abstract")))
})

test_that("the draft as a line is the page's own sdPath()", {
  pg <- page()
  for (doc in c("abstract", "summary")) {
    d <- te_draft_line_data(ex, doc_id = doc)
    want <- pg$docs[[doc]]$draft_line
    # the page draws with y downward
    expect_equal(d$x, want$x1)
    expect_equal(d$xend, want$x2)
    expect_equal(d$y, -want$y1)
    expect_equal(d$yend, -want$y2)
    expect_equal(d$colour, unname(te_palette()[c("teal", "ink2", "amber", "rose")][want$band + 1]))
  }
  expect_true(draw(te_draft_line(ex)))
})

test_that("the link ladder follows ladderHTML()", {
  pg <- page()
  for (doc in c("abstract", "summary")) {
    d <- te_ladder_data(ex, doc_id = doc)
    want <- pg$docs[[doc]]$ladder
    expect_equal(d$rungs$xend, want$rungs$xend)
    expect_equal(nrow(d$dots), nrow(want$dots))
    expect_equal(d$dots$x, want$dots$x)
    expect_equal(d$dots$kind, want$dots$kind)
    expect_equal(nrow(d$links), nrow(want$links))
    expect_equal(d$links$x, want$links$x)
    expect_equal(d$links$xend, want$links$xend)
    expect_equal(d$links$in_opening, want$links$in_opening)
    expect_equal(nrow(d$opening), sum(want$rungs$has_opening))
    expect_equal(nrow(d$close), sum(want$rungs$has_close))
  }
  expect_true(draw(te_ladder(ex, doc_id = "summary")))
})

test_that("the topic grid charts the engine's own grid terms", {
  pg <- page()
  for (doc in c("abstract", "summary")) {
    d <- te_topic_grid_data(ex, doc_id = doc, by = "sentence")
    want <- pg$docs[[doc]]$topic_grid
    expect_equal(d$rows$label, want$word)
    for (r in seq_len(nrow(want))) {
      w <- want$cells[[r]]
      got <- d$cells[d$cells$row == r, ]
      got <- got[order(got$col), ]
      expect_equal(as.numeric(d$cols$label[got$col]), as.numeric(w$sentence_id), info = paste(doc, want$word[r]))
      expect_equal(got$side, w$side, info = paste(doc, want$word[r]))
    }
  }
  expect_true(draw(te_topic_grid(ex, doc_id = "summary")))
})

test_that("the mosaics group and weigh the words as the page does", {
  pg <- page()
  for (what in c("subjects", "verbs")) {
    d <- te_mosaic_data(ex, doc_id = "summary", what = what)
    want <- pg$docs$summary[[what]]
    got <- d[order(d$key), ]
    expect_equal(got$key, want$key)
    expect_equal(got$count, want$count)
    expect_equal(got$weight, want$weight)
    expect_true(all(levels(d$group) %in% c("I and we", "pointing words", "other pronouns", "actions named as things", "people and things named",
                                           "be and have", "reporting", "light verbs", "other actions")))
  }
  expect_true(draw(te_subjects(ex, doc_id = "summary")))
  expect_true(draw(te_verbs(ex, doc_id = "summary")))
  expect_error(te_mosaic_data(ex, doc_id = "abstract", what = "verbs"), NA)
})

test_that("the shared cases draw, and missing columns are named plainly", {
  g <- golden()
  expect_true(draw(te_portraits(g)))
  expect_true(draw(te_draft_line(g)))
  old <- g
  old$sentences$opening_start <- NULL
  expect_error(te_ladder_data(old, doc_id = "cap"), "opening_start")
  expect_error(te_portrait_data(list(x = 1)), "te_analyse")
  expect_message(te_verb_lines(ex), "first document")
})

test_that("te_example('origin') ships Darwin's 1859 and 1872 passages and matches the page", {
  og <- te_example("origin")
  expect_true(all(c("documents", "chapters", "sentences", "terms", "aesthetics", "alignment") %in% names(og)))
  expect_equal(nrow(og$documents), 39L)
  expect_equal(nrow(og$chapters), 31L)
  expect_equal(sum(og$documents$kind != "case_study"), 33L)
  expect_equal(sum(og$documents$kind == "case_study"), 6L)
  expect_equal(sum(og$documents$edition == 1859L), 18L)
  expect_equal(sum(og$documents$edition == 1872L), 21L)
  expect_equal(sum(og$documents$new_in_1872 & og$documents$kind != "case_study"), 1L)
  expect_equal(nrow(og$aesthetics), 396L)
  # only the words of Jimenez-Pazos (2022), Table 1
  expect_false(any(c("striking", "grand", "noble", "charming") %in% og$aesthetics$word))

  # the alignment: every sentence of every chapter once, and its counts add up to the chapters table
  al <- og$alignment
  for (i in seq_len(nrow(og$chapters))) {
    x <- al[al$edition == og$chapters$edition[i] & al$passage == og$chapters$passage[i], ]
    expect_equal(x$sentence_id, seq_len(og$chapters$n_sentences[i]))
    expect_equal(sum(x$n_words), og$chapters$n_words[i])
    expect_equal(round(1000 * sum(x$hedges) / sum(x$n_words), 2), og$chapters$hedges_per_1000[i], tolerance = 0.002)
    expect_equal(sum(x$aesthetic), og$chapters$aesthetic_count[i])
  }
  expect_setequal(al$group[al$edition == 1859L], c("kept", "rewritten", "unmatched"))
  expect_setequal(al$group[al$edition == 1872L], c("kept", "rewritten", "added"))
  expect_equal(sum(al$group == "kept" & al$edition == 1859L), sum(al$group == "kept" & al$edition == 1872L))
  expect_equal(is.na(al$partners), al$group %in% c("unmatched", "added"))

  expect_true(all(nzchar(og$documents$text_sha256)))

  pg <- page()
  for (doc in c("origin-1859-closing", "origin-1859-ch01")) {
    want <- pg$docs[[doc]]
    # Ladder cap (sentences > 40 words)
    ld <- te_ladder_data(og, doc_id = doc)
    expect_equal(ld$rungs$xend, want$ladder$rungs$xend)
    expect_true(any(ld$rungs$more))
    expect_equal(nrow(ld$dots), nrow(want$ladder$dots))
    expect_equal(ld$dots$x, want$ladder$dots$x)
    expect_equal(nrow(ld$links), nrow(want$ladder$links))
    # Portraits, verb lines, draft line, topic grid, mosaics
    pd <- te_portrait_data(og, doc_id = doc)
    expect_equal(pd$ymax[pd$row == "Length"], want$portraits$length_pct / 100 * 26)
    vd <- te_verb_line_data(og, doc_id = doc)
    expect_equal(-vd$x[vd$part == "before"], want$verb_lines$before[!is.na(want$verb_lines$before) & want$verb_lines$before > 0])
    dl <- te_draft_line_data(og, doc_id = doc)
    expect_equal(dl$xend, want$draft_line$x2)
    tg <- te_topic_grid_data(og, doc_id = doc, by = "sentence")
    expect_equal(tg$rows$label, want$topic_grid$word)
    if (sum(want$subjects$count) >= 6L) {
      ms <- te_mosaic_data(og, doc_id = doc, what = "subjects")
      expect_equal(ms$key[order(ms$key)], want$subjects$key)
    } else {
      expect_error(te_mosaic_data(og, doc_id = doc, what = "subjects"), "six subjects")
    }
  }
  expect_true(draw(te_ladder(og, doc_id = "origin-1859-closing")))
  expect_true(draw(te_topic_grid(og, doc_id = "origin-1859-ch01")))
  expect_true(draw(te_portraits(og, doc_id = c("origin-1859-introduction", "origin-1872-introduction"))))
})

test_that("options(ggtopicemphasis.fonts) sets faces and falls back cleanly", {
  old <- getOption("ggtopicemphasis.fonts")
  on.exit(options(ggtopicemphasis.fonts = old), add = TRUE)
  options(ggtopicemphasis.fonts = NULL)
  expect_equal(ggtopicemphasis:::te_font("ui"), "sans")
  expect_equal(ggtopicemphasis:::te_font("text"), "serif")
  expect_equal(ggtopicemphasis:::te_font("mono"), "mono")
  options(ggtopicemphasis.fonts = c(text = "NoSuchFontFamilyXYZ123", ui = "sans", mono = "mono"))
  if (requireNamespace("systemfonts", quietly = TRUE)) {
    expect_equal(ggtopicemphasis:::te_font("text"), "serif")
  }
  expect_equal(theme_te()$text$family, "sans")
})
