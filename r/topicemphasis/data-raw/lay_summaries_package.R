# Package the lay_summaries corpus: data/corpora/lay_summaries.jsonl becomes the package's data set and its help page.
#
#   Rscript r/topicemphasis/data-raw/lay_summaries_package.R            write data/lay_summaries.rda and man/lay_summaries.Rd
#   Rscript r/topicemphasis/data-raw/lay_summaries_package.R --check    fail if either is not what the JSONL gives
#
# Run from the repository root. Needs jsonlite. The texts are drawn by lay_summaries.R in this folder.

suppressPackageStartupMessages(library(jsonlite))
check <- "--check" %in% commandArgs(trailingOnly = TRUE)
ROOT <- normalizePath(".")
stopifnot(file.exists(file.path(ROOT, "CITATION.cff")))
PKG <- file.path(ROOT, "r", "topicemphasis")

# ---- The data frame ----------------------------------------------------------------------------------------------
lines <- readLines(file.path(ROOT, "data", "corpora", "lay_summaries.jsonl"), encoding = "UTF-8", warn = FALSE)
rows <- lapply(lines[nzchar(lines)], fromJSON)
FIELDS <- c("doc_id", "article", "journal", "kind", "writer", "year", "doi", "title", "authors", "licence", "text")
lay_summaries <- as.data.frame(lapply(setNames(FIELDS, FIELDS), function(f) {
  v <- vapply(rows, function(r) as.character(r[[f]]), "")
  if (f == "year") as.integer(v) else enc2utf8(v)
}), stringsAsFactors = FALSE)
stopifnot(nrow(lay_summaries) == 160)

# ---- The help page -----------------------------------------------------------------------------------------------
rd_escape <- function(x) gsub("([%{}\\\\])", "\\\\\\1", x)
papers <- lay_summaries[lay_summaries$kind == "abstract", ]
papers <- papers[order(papers$journal, papers$year, papers$doi), ]
licence_name <- function(l) if (grepl("/by/4\\.0", l)) "CC BY 4.0" else if (grepl("/by/3\\.0", l)) "CC BY 3.0" else if (grepl("not stated", l)) "CC BY with no version stated" else l
credit <- vapply(seq_len(nrow(papers)), function(i) with(papers[i, ], sprintf(
  "  \\item %s (%d). %s \\emph{%s}. %s. \\doi{%s}", rd_escape(authors), year,
  rd_escape(sub("([^.?!])$", "\\1.", title)), journal, licence_name(licence), doi)), "")
n_lic <- sort(table(vapply(papers$licence, licence_name, "")), decreasing = TRUE)
rd <- c(
  "% Written by data-raw/lay_summaries_package.R from data/corpora/lay_summaries.jsonl. Do not edit by hand.",
  "\\encoding{UTF-8}",
  "\\name{lay_summaries}",
  "\\alias{lay_summaries}",
  "\\docType{data}",
  "\\title{Research abstracts and their plain-language summaries}",
  "\\description{",
  "The abstract and the plain-language summary of 80 research papers: 40 from",
  "\\emph{eLife}, whose digests are written by the journal's editors with the",
  "authors, and 40 from \\emph{PLOS Biology} and \\emph{PLOS Computational",
  "Biology}, whose author summaries are written by the authors. 160 texts in all,",
  "published from 2013 to 2019, ready for \\code{\\link{te_analyse}}.",
  "}",
  "\\usage{lay_summaries}",
  "\\format{",
  "A data frame with 160 rows, one for each text, and 11 columns:",
  "\\describe{",
  "  \\item{doc_id}{The article and the kind of text, such as \\code{\"elife-03881-abstract\"}.}",
  "  \\item{article}{The article: eLife's number, or the last part of the PLOS DOI.}",
  "  \\item{journal}{\\code{\"eLife\"}, \\code{\"PLOS Biology\"} or \\code{\"PLOS Computational Biology\"}.}",
  "  \\item{kind}{\\code{\"abstract\"} or \\code{\"summary\"}.}",
  "  \\item{writer}{Who wrote the summary: \\code{\"editors\"} (eLife) or \\code{\"authors\"} (PLOS). The same for both texts of a paper.}",
  "  \\item{year}{The year the article was published.}",
  "  \\item{doi}{The article's DOI.}",
  "  \\item{title}{The article's title.}",
  "  \\item{authors}{The article's authors, as \"Surname, Given names\", separated by semicolons.}",
  "  \\item{licence}{The article's licence, as its link, or \\code{\"CC BY (version not stated)\"} where the article names the Creative Commons Attribution License in words only.}",
  "  \\item{text}{The text, with paragraphs separated by a blank line.}",
  "}",
  "}",
  "\\details{",
  "The papers were drawn at random, with a fixed seed, from every eLife research",
  "article of 2013 to 2019 and every article of the two PLOS journals of those",
  "years: six papers a year from each source for 2013 to 2017, and five a year",
  "for 2018 and 2019. An article was set aside if it was not a research article,",
  "was not under a Creative Commons Attribution licence, had no summary, had a",
  "structured abstract or mathematics in either text, or had a text under 80",
  "words. The script that drew them, and the record of every article it looked",
  "at, are in the package's repository (\\file{r/topicemphasis/data-raw/} and",
  "\\file{data/corpora/}).",
  "",
  "Each text is as published, taken from the article's JATS XML, with two",
  "changes: inline markup is flattened to plain text, and the DOI lines that",
  "older eLife XML places in each abstract and digest are removed.",
  "",
  "The design pairs each abstract with its summary, but it cannot separate who",
  "wrote the summary from where it appeared: eLife's editors and PLOS's authors",
  "differ in both.",
  "}",
  "\\source{",
  "eLife: the eLife API and \\url{https://github.com/elifesciences/elife-article-xml}.",
  "PLOS: Crossref and the article files at journals.plos.org.",
  "}",
  "\\section{Licence and credit}{",
  sprintf("Every text is under a Creative Commons Attribution licence (%s), which",
          paste(sprintf("%s for %d papers", names(n_lic), as.integer(n_lic)), collapse = ", ")),
  "allows it to be shared and adapted with credit to its authors. The texts are",
  "shared here under the same licence as their articles. The papers are:",
  "\\enumerate{",
  credit,
  "}",
  "}",
  "\\references{",
  "King, S. R. F., Pewsey, E., & Shailes, S. (2017). Plain-language summaries of",
  "research: An inside guide to eLife digests. \\emph{eLife}, 6, e25410.",
  "\\doi{10.7554/eLife.25410}",
  "",
  "Goldsack, T., Zhang, Z., Lin, C., & Scarton, C. (2022). Making science simple:",
  "Corpora for the lay summarisation of scientific literature. In",
  "\\emph{Proceedings of the 2022 Conference on Empirical Methods in Natural",
  "Language Processing} (pp. 10589-10604). \\doi{10.18653/v1/2022.emnlp-main.724}",
  "}",
  "\\examples{",
  "table(lay_summaries$journal, lay_summaries$kind)",
  "}",
  "\\keyword{datasets}")
rd <- enc2utf8(paste0(paste(rd, collapse = "\n"), "\n"))

# ---- Write, or check ---------------------------------------------------------------------------------------------
rda <- file.path(PKG, "data", "lay_summaries.rda")
rdf <- file.path(PKG, "man", "lay_summaries.Rd")
if (check) {
  bad <- character()
  if (!file.exists(rda)) bad <- c(bad, "data/lay_summaries.rda is missing") else {
    e <- new.env(); load(rda, envir = e)
    if (!identical(e$lay_summaries, lay_summaries)) bad <- c(bad, "data/lay_summaries.rda differs from the JSONL")
  }
  if (!file.exists(rdf) || !identical(readBin(rdf, "raw", file.size(rdf)), charToRaw(rd)))
    bad <- c(bad, "man/lay_summaries.Rd differs from the JSONL")
  if (length(bad)) stop(paste(bad, collapse = "; "), ". Run: Rscript r/topicemphasis/data-raw/lay_summaries_package.R")
  cat("lay_summaries: the data set and its help page match the JSONL\n")
} else {
  dir.create(dirname(rda), showWarnings = FALSE)
  save(lay_summaries, file = rda, compress = "xz", version = 3)
  con <- file(rdf, "wb"); writeChar(rd, con, eos = NULL, useBytes = TRUE); close(con)
  cat(sprintf("wrote %s (%.0f KB) and %s\n", "data/lay_summaries.rda", file.size(rda) / 1024, "man/lay_summaries.Rd"))
}
