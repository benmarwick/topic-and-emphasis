# The R package against the shared cases in tests/golden: the same rows as the command-line tool and the Python package.

gold <- function(f) testthat::test_path("golden", f)
docs <- do.call(rbind, lapply(readLines(gold("input.jsonl"), encoding = "UTF-8", warn = FALSE), function(l) {
  x <- jsonlite::fromJSON(l)
  data.frame(doc_id = x$doc_id, text = x$text, stringsAsFactors = FALSE)
}))
want <- jsonlite::fromJSON(gold("expected.json"), simplifyVector = TRUE)

same_table <- function(got, exp, table) {
  expect_equal(nrow(got), nrow(exp), info = table)
  for (col in names(exp)) {
    g <- got[[col]]
    e <- exp[[col]]
    expect_true(col %in% names(got), info = paste(table, col))
    expect_identical(is.na(g), is.na(e), info = paste(table, col, "missing values"))
    if (is.numeric(e) || is.logical(e) && all(is.na(e))) {
      expect_equal(as.numeric(g), as.numeric(e), tolerance = 1e-9, info = paste(table, col))
    } else if (is.logical(e)) {
      expect_identical(as.logical(g), e, info = paste(table, col))
    } else {
      expect_identical(as.character(g), as.character(e), info = paste(table, col))
    }
  }
}

test_that("the rows are the same as in the other two languages", {
  res <- te_analyse(docs)
  expect_s3_class(res, "te_result")
  expect_identical(res$engine_version, want$engine_version)
  expect_identical(te_version(), want$engine_version)
  same_table(res$documents, want$documents, "documents")
  same_table(res$sentences, want$sentences, "sentences")
  same_table(res$notes, want$notes, "notes")
  same_table(res$terms, want$terms, "terms")
})

test_that("the same text gives the same rows", {
  expect_identical(te_analyse(docs), te_analyse(docs))
})

test_that("texts can be given in several ways", {
  one <- te_analyse("The data were collected in 2019.")
  expect_identical(one$documents$doc_id, "doc1")
  expect_identical(one$documents$n_words, 6L)
  expect_identical(te_analyse(c(x = "One sentence here.", y = "Another one here."))$documents$doc_id, c("x", "y"))
  expect_identical(te_analyse(c("One sentence here.", "Another one here."), ids = c(7, 8))$documents$doc_id, c("7", "8"))
  expect_error(te_analyse(c(a = "One.", a = "Two.")), "share the identifier")
  expect_error(te_analyse("One.", kind = "poem"), "kind")
  expect_error(te_analyse(1:3), "character vector")
})

test_that("columns follow the schema, and the text can be left out", {
  res <- te_analyse(docs)
  s <- te_schema()
  for (i in 1:4) {
    t <- c("documents", "sentences", "notes", "terms")[i]
    expect_identical(names(res[[t]]), vapply(s$resources[[i]]$schema$fields, function(f) f$name, ""))
  }
  bare <- te_analyse(docs, include_text = FALSE)
  expect_false("text" %in% names(bare$sentences))
  expect_false("marked_text" %in% names(bare$notes))
  expect_false(any(c("word", "term") %in% names(bare$terms)))
  expect_equal(bare$terms, res$terms[, setdiff(names(res$terms), c("word", "term"))])
  expect_identical(bare$documents, res$documents)
  expect_type(res$documents$n_words, "integer")
  expect_type(res$documents$flesch_reading_ease, "double")
  expect_type(res$notes$about_paragraph, "logical")
})

test_that("a text with no notes gives an empty notes table with every column", {
  res <- te_analyse(c(a = "Tenants stayed."))
  expect_identical(nrow(res$notes), 0L)
  expect_true(all(c("doc_id", "lens", "finding", "question") %in% names(res$notes)))
})

test_that("the tables can be written", {
  dir <- file.path(tempdir(), "te-results")
  te_write(te_analyse(docs), dir)
  expect_setequal(list.files(dir), c("datapackage.json", "documents.csv", "notes.csv", "sentences.csv", "terms.csv"))
  back <- utils::read.csv(file.path(dir, "documents.csv"), stringsAsFactors = FALSE)
  expect_identical(back$doc_id, docs$doc_id)
})
