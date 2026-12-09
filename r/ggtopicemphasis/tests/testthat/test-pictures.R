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
