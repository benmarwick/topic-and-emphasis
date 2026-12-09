# The data set lay_summaries: its shape, so a reader can rely on it. That it matches data/corpora/lay_summaries.jsonl is
# checked in CI by data-raw/lay_summaries_package.R --check, which needs the repository.

test_that("lay_summaries holds 80 papers, each with an abstract and a summary", {
  d <- lay_summaries
  expect_s3_class(d, "data.frame")
  expect_identical(names(d), c("doc_id", "article", "journal", "kind", "writer", "year", "doi", "title", "authors", "licence", "text"))
  expect_equal(nrow(d), 160)
  expect_false(anyDuplicated(d$doc_id) > 0)
  expect_identical(d$doc_id, paste0(d$article, "-", d$kind))
  expect_true(all(table(d$article) == 2))
  expect_true(all(tapply(d$kind, d$article, function(k) setequal(k, c("abstract", "summary")))))
  expect_identical(as.vector(table(d$journal == "eLife")), c(80L, 80L))
  expect_true(all(d$writer == ifelse(d$journal == "eLife", "editors", "authors")))
  expect_type(d$year, "integer")
  expect_true(all(d$year >= 2013 & d$year <= 2019))
  expect_true(all(grepl("creativecommons\\.org/licenses/by/|^CC BY \\(version not stated\\)$", d$licence)))
  expect_true(all(Encoding(d$text) %in% c("UTF-8", "unknown")))
})

test_that("te_analyse reads lay_summaries as it stands", {
  r <- te_analyse(lay_summaries[1:2, ])
  expect_equal(nrow(r$documents), 2)
  expect_identical(r$documents$doc_id, lay_summaries$doc_id[1:2])
})
