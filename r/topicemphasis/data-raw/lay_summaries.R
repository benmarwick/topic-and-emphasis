# Draw the lay_summaries corpus: 40 eLife papers and 40 PLOS papers, each with its abstract and its
# plain-language summary. The plan is docs/r-vignette-plan.md, "The texts".
#
#   Rscript r/topicemphasis/data-raw/lay_summaries.R          (from the repository root; needs the network)
#
# Every rule below was written before any text was read, and the script prints identifiers and counts only.
# It writes
#   data/corpora/lay_summaries.jsonl             the 160 texts, one JSON object a line
#   data/corpora/lay_summaries_draw.csv          every article the draw touched, in order, with what became of it
#   r/topicemphasis/data-raw/lay_summaries_frame.csv   the sorted frame the draw was made from
# and keeps the raw XML in r/topicemphasis/data-raw/cache/ (ignored by git), so a second run fetches nothing new.
#
# Needs xml2, curl and jsonlite.

suppressPackageStartupMessages({ library(xml2); library(jsonlite) })

ROOT  <- normalizePath(".")
stopifnot(file.exists(file.path(ROOT, "CITATION.cff")))
CACHE <- file.path(ROOT, "r", "topicemphasis", "data-raw", "cache")
dir.create(CACHE, showWarnings = FALSE, recursive = TRUE)
dir.create(file.path(ROOT, "data", "corpora"), showWarnings = FALSE)
UA <- "topicemphasis-sampler/1.0"

# ---- The design, fixed ----------------------------------------------------------------------------------------
SEED  <- 20261209L
YEARS <- 2013:2019
# 40 papers a journal over 7 years: 6 a year for 2013 to 2017 and 5 a year for 2018 and 2019.
QUOTA <- c(`2013` = 6, `2014` = 6, `2015` = 6, `2016` = 6, `2017` = 6, `2018` = 5, `2019` = 5)
stopifnot(sum(QUOTA) == 40)
# The frames.
# - eLife: every research article published 2013-2019, from the eLife search API. The version used is the
#   latest that API names; the XML is that version's file in github.com/elifesciences/elife-article-xml.
#   The year is the year of first publication.
# - PLOS: every journal article in PLOS Biology (ISSN 1545-7885) and PLOS Computational Biology (1553-7358)
#   issued 2013-2019, from Crossref (PLOS's own search API was down when this was written). The year is the
#   year Crossref gives as issued. The XML is the article's manuscript file from journals.plos.org.
#   The two PLOS journals are drawn as one frame.
# Each frame is sorted by DOI, then shuffled once with the seed; the draw walks the shuffled list in order.
# An article is used if its year's quota is not yet full and it passes every rule below, tested in this order:
#   1. not_research_article  the root <article article-type> is not "research-article"
#   2. no_licence_cc_by      no <license> whose link (on it, or on a link inside it) is a creativecommons.org/licenses/by/ licence,
#                            or whose text names "Creative Commons Attribution License" (recorded as "CC BY (version not stated)")
#   3. no_abstract           no <abstract> without an abstract-type attribute
#   4. no_summary            no <abstract abstract-type="executive-summary"> (eLife digest) or
#                            <abstract abstract-type="summary"> (PLOS author summary)
#   5. structured            the abstract holds a <sec> or a <title>, or the summary holds a <sec>
#                            (the summary's own heading, "eLife digest" or "Author Summary", is its title)
#   6. mathematics           either text holds <inline-formula>, <disp-formula>, <tex-math> or MathML <math>
#   7. under_80_words        either text, once cleaned, has fewer than 80 words
# Before rule 1, an article whose XML cannot be fetched, or does not parse, is set aside as no_xml.
# A year whose quota is full sets an article aside as year_full, without fetching it.
# Cleaning: inside each <abstract>, drop its <title>, every <object-id> (the DOI lines older eLife XML puts in
# each digest), and every <label>. Drop a <p> that is only such a DOI line ("DOI: http://dx.doi.org/10.7554/eLife.NNNNN.NNN"). Each <p> becomes a paragraph: its text with inline markup flattened and runs
# of white space made one space. Paragraphs are joined with a blank line. Nothing else is changed.
# A word is a run of non-space characters that holds a letter or a digit.

RNGkind(kind = "Mersenne-Twister", normal.kind = "Inversion", sample.kind = "Rejection")

# ---- Fetching ----------------------------------------------------------------------------------------------------
get <- function(url, file = NULL) {
  if (!is.null(file) && file.exists(file)) return(invisible(file))
  h <- curl::new_handle(useragent = UA, followlocation = TRUE)
  for (try in 1:4) {
    r <- tryCatch(curl::curl_fetch_memory(url, handle = h), error = function(e) NULL)
    if (!is.null(r) && r$status_code == 200) {
      Sys.sleep(0.4)
      if (is.null(file)) return(rawToChar(r$content))
      writeBin(r$content, file); return(invisible(file))
    }
    if (!is.null(r) && r$status_code == 404) return(NULL)
    Sys.sleep(2 * try)
  }
  stop("could not fetch ", url)
}

elife_frame <- function() {
  out <- list(); page <- 1; total <- NA
  repeat {
    u <- sprintf("https://api.elifesciences.org/search?type[]=research-article&start-date=2013-01-01&end-date=2019-12-31&per-page=100&page=%d&order=asc&sort=date", page)
    body <- get(u)                                          # the API answers 404 one page past the end
    if (is.null(body)) break
    d <- fromJSON(body, simplifyVector = FALSE)
    total <- d$total
    if (!length(d$items)) break
    out <- c(out, lapply(d$items, function(i) data.frame(source = "elife", article = paste0("elife-", i$id), doi = i$doi,
      year = as.integer(substr(i$published, 1, 4)), version = as.integer(i$version), stringsAsFactors = FALSE)))
    page <- page + 1
  }
  f <- do.call(rbind, out)
  stopifnot(nrow(f) == total)
  f
}

plos_frame <- function() {
  one <- function(issn) {
    out <- list(); cursor <- "*"
    repeat {
      u <- sprintf("https://api.crossref.org/journals/%s/works?filter=from-pub-date:2013-01-01,until-pub-date:2019-12-31,type:journal-article&rows=1000&select=DOI,issued&cursor=%s",
                   issn, curl::curl_escape(cursor))
      m <- fromJSON(get(u), simplifyVector = FALSE)$message
      if (!length(m$items)) break
      out <- c(out, lapply(m$items, function(i) data.frame(source = "plos", article = sub("^10\\.1371/journal\\.", "", tolower(i$DOI)),
        doi = tolower(i$DOI), year = as.integer(i$issued$`date-parts`[[1]][[1]]), version = NA_integer_, stringsAsFactors = FALSE)))
      cursor <- m$`next-cursor`
    }
    do.call(rbind, out)
  }
  f <- rbind(one("1545-7885"), one("1553-7358"))
  f[f$year %in% YEARS & !duplicated(f$doi), ]
}

xml_file <- function(row) {
  if (row$source == "elife") {
    id <- sub("^elife-", "", row$article)
    f <- file.path(CACHE, sprintf("%s-v%d.xml", row$article, row$version))
    get(sprintf("https://raw.githubusercontent.com/elifesciences/elife-article-xml/master/articles/elife-%s-v%d.xml", id, row$version), f)
  } else {
    site <- if (grepl("^journal\\.pbio", sub("^10\\.1371/", "", row$doi))) "plosbiology" else "ploscompbiol"
    f <- file.path(CACHE, paste0(gsub("[^A-Za-z0-9.-]", "_", row$article), ".xml"))   # annotation DOIs hold a slash
    get(sprintf("https://journals.plos.org/%s/article/file?id=%s&type=manuscript", site, row$doi), f)
  }
}

# ---- Reading one article -----------------------------------------------------------------------------------------
squish <- function(x) gsub("^ | $", "", gsub("[[:space:]]+", " ", x))
n_words <- function(x) sum(grepl("[[:alnum:]]", strsplit(x, "[[:space:]]+")[[1]]))

clean_text <- function(node) {
  node <- read_xml(as.character(node))                       # a copy, so the drops do not touch the article
  xml_remove(xml_find_all(node, ".//*[local-name()='title' or local-name()='object-id' or local-name()='label']"))
  ps <- xml_find_all(node, ".//*[local-name()='p']")
  ps <- vapply(ps, function(p) squish(xml_text(p)), "")
  ps <- ps[!grepl("^DOI: ?(https?://dx\\.doi\\.org/)?10\\.7554/eLife\\.[0-9]+\\.[0-9]+$", ps)]   # the DOI line as a paragraph
  paste(Filter(nzchar, ps), collapse = "\n\n")
}

has <- function(node, names) length(xml_find_all(node, sprintf(".//*[%s]", paste0("local-name()='", names, "'", collapse = " or ")))) > 0

read_article <- function(row, file) {
  x <- read_xml(file)
  xml_ns_strip(x)
  verdict <- function(reason, ...) c(list(reason = reason, abstract_types = types), list(...))
  abstracts <- xml_find_all(x, "//article-meta/abstract")
  types <- paste(sort(unique(ifelse(is.na(xml_attr(abstracts, "abstract-type")), "(none)", xml_attr(abstracts, "abstract-type")))), collapse = "|")
  if (!identical(xml_attr(x, "article-type"), "research-article")) return(verdict("not_research_article"))
  lic <- xml_find_all(x, "//article-meta//license")
  # the link may be on <license> itself (eLife) or on an <ext-link> inside it (PLOS), or only in its text
  hrefs <- c(xml_text(xml_find_all(lic, "./@*[local-name()='href'] | .//*/@*[local-name()='href']")),
             unlist(lapply(lic, function(l) regmatches(xml_text(l), gregexpr("https?://creativecommons\\.org/licenses/by/[0-9.]+/?", xml_text(l)))[[1]])))
  hrefs <- unique(na.omit(hrefs[grepl("creativecommons\\.org/licenses/by/", hrefs)]))
  # some PLOS articles of 2013 name the licence in words only, with no link and no version
  if (!length(hrefs) && any(grepl("Creative Commons Attribution License", xml_text(lic), fixed = TRUE))) hrefs <- "CC BY (version not stated)"
  if (!length(hrefs)) return(verdict("no_licence_cc_by"))
  plain <- abstracts[is.na(xml_attr(abstracts, "abstract-type"))]
  summ  <- abstracts[xml_attr(abstracts, "abstract-type") %in% c("executive-summary", "summary")]
  if (!length(plain)) return(verdict("no_abstract"))
  if (!length(summ)) return(verdict("no_summary"))
  plain <- plain[[1]]; summ <- summ[[1]]
  if (has(plain, c("sec", "title")) || has(summ, "sec")) return(verdict("structured"))
  if (has(plain, c("inline-formula", "disp-formula", "tex-math", "math")) || has(summ, c("inline-formula", "disp-formula", "tex-math", "math"))) return(verdict("mathematics"))
  a <- clean_text(plain); s <- clean_text(summ)
  if (n_words(a) < 80 || n_words(s) < 80) return(verdict("under_80_words"))
  # the journal's name from the DOI: older PLOS XML spells it "PLoS"
  jt <- if (grepl("^10\\.7554/", row$doi)) "eLife" else if (grepl("journal\\.pbio\\.", row$doi)) "PLOS Biology" else "PLOS Computational Biology"
  authors <- vapply(xml_find_all(x, "//article-meta/contrib-group/contrib[@contrib-type='author']"), function(c) {
    sn <- xml_text(xml_find_first(c, ".//surname")); gn <- xml_text(xml_find_first(c, ".//given-names"))
    if (!is.na(sn)) squish(if (is.na(gn)) sn else paste0(sn, ", ", gn)) else squish(xml_text(xml_find_first(c, ".//collab")))
  }, "")
  verdict("used", licence = hrefs[[1]], journal = jt,
          title = squish(xml_text(xml_find_first(x, "//article-meta/title-group/article-title"))),
          authors = paste(authors[!is.na(authors) & nzchar(authors)], collapse = "; "),
          abstract = a, summary = s)
}

# ---- The draw ----------------------------------------------------------------------------------------------------
cat("building the frames\n")
frame <- rbind(elife_frame(), plos_frame())
frame <- frame[order(frame$source, frame$doi), ]
rownames(frame) <- NULL
con <- file(file.path(ROOT, "r", "topicemphasis", "data-raw", "lay_summaries_frame.csv"), "wb")
write.csv(frame, con, row.names = FALSE); close(con)
cat(sprintf("frame: %d eLife research articles, %d PLOS articles\n", sum(frame$source == "elife"), sum(frame$source == "plos")))

set.seed(SEED)
draws <- list(); texts <- list()
for (src in c("elife", "plos")) {
  f <- frame[frame$source == src, ]
  f <- f[sample.int(nrow(f)), ]
  left <- QUOTA
  for (k in seq_len(nrow(f))) {
    if (sum(left) == 0) break
    row <- f[k, ]; y <- as.character(row$year)
    if (left[[y]] == 0) {
      draws[[length(draws) + 1]] <- data.frame(source = src, order = k, article = row$article, doi = row$doi, year = row$year,
                                               outcome = "set aside", reason = "year_full", abstract_types = "", stringsAsFactors = FALSE)
      next
    }
    file <- xml_file(row)
    # no_xml: no file, or a file that does not parse as XML
    v <- if (is.null(file)) NULL else tryCatch(read_article(row, file), error = function(e) NULL)
    if (is.null(v)) v <- list(reason = "no_xml", abstract_types = "")
    used <- identical(v$reason, "used")
    draws[[length(draws) + 1]] <- data.frame(source = src, order = k, article = row$article, doi = row$doi, year = row$year,
                                             outcome = if (used) "used" else "set aside", reason = if (used) "" else v$reason,
                                             abstract_types = v$abstract_types, stringsAsFactors = FALSE)
    if (used) {
      left[[y]] <- left[[y]] - 1
      writer <- if (src == "elife") "editors" else "authors"
      for (kind in c("abstract", "summary"))
        texts[[length(texts) + 1]] <- list(doc_id = paste0(row$article, "-", kind), article = row$article, journal = v$journal,
          kind = kind, writer = writer, year = row$year, doi = row$doi, title = v$title, authors = v$authors,
          licence = v$licence, text = if (kind == "abstract") v$abstract else v$summary)
    }
  }
  if (sum(left) > 0) stop(src, ": the frame ran out with ", sum(left), " papers still to draw")
  cat(sprintf("%s: %d articles touched, %d used\n", src, sum(vapply(draws, function(d) d$source == src, TRUE)), 40))
}

draw <- do.call(rbind, draws)
con <- file(file.path(ROOT, "data", "corpora", "lay_summaries_draw.csv"), "wb")
write.csv(draw, con, row.names = FALSE); close(con)
con <- file(file.path(ROOT, "data", "corpora", "lay_summaries.jsonl"), "wb")
for (t in texts) writeLines(enc2utf8(toJSON(t, auto_unbox = TRUE)), con, sep = "\n", useBytes = TRUE)
close(con)

cat("reasons for setting aside:\n"); print(table(draw$source, draw$reason)[, -1, drop = FALSE])
cat("abstract types seen in the articles fetched:\n"); print(table(draw$abstract_types[draw$abstract_types != ""]))
cat(sprintf("wrote %d texts and a draw record of %d rows\n", length(texts), nrow(draw)))
