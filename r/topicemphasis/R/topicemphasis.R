# Topic & Emphasis for corpus research.
# The rules live in one JavaScript file (inst/js/topic-emphasis.bundle.js), the same file the command-line tool
# and the Python package run. This file starts a V8 engine, hands it the texts, and shapes the answer as data frames.

.te <- new.env(parent = emptyenv())

te_context <- function() {
  if (is.null(.te$ctx)) {
    ctx <- V8::v8()
    ctx$source(system.file("js", "topic-emphasis.bundle.js", package = "topicemphasis", mustWork = TRUE))
    .te$ctx <- ctx
  }
  .te$ctx
}

# What the caller gave, as a data frame with doc_id and text (the corpus format of the Text Interchange Formats).
te_corpus <- function(x, ids = NULL) {
  if (is.data.frame(x)) {
    if (!"text" %in% names(x)) stop("A data frame needs a column called `text`.", call. = FALSE)
    id <- if ("doc_id" %in% names(x)) as.character(x[["doc_id"]]) else NULL
    text <- as.character(x[["text"]])
  } else if (is.character(x)) {
    id <- if (!is.null(names(x)) && all(nzchar(names(x)))) names(x) else NULL
    text <- unname(x)
  } else {
    stop("`x` must be a character vector, or a data frame with the columns `doc_id` and `text`.", call. = FALSE)
  }
  if (!is.null(ids)) {
    if (length(ids) != length(text)) stop(length(ids), " ids for ", length(text), " texts.", call. = FALSE)
    id <- as.character(ids)
  }
  if (is.null(id)) id <- paste0("doc", seq_along(text))
  text[is.na(text)] <- ""
  if (anyDuplicated(id)) stop("Two documents share the identifier \"", id[anyDuplicated(id)], "\".", call. = FALSE)
  data.frame(doc_id = id, text = enc2utf8(text), stringsAsFactors = FALSE)
}

# One table from the engine's answer: every column of the schema, in order, with its type.
te_shape <- function(rows, fields) {
  n <- if (is.data.frame(rows)) nrow(rows) else 0L
  out <- vector("list", length(fields))
  names(out) <- vapply(fields, function(f) f[[1]], "")
  for (f in fields) {
    name <- f[[1]]
    v <- if (n > 0 && name %in% names(rows)) rows[[name]] else rep(NA, n)
    out[[name]] <- switch(f[[2]],
      integer = as.integer(v),
      number = as.numeric(v),
      boolean = as.logical(v),
      as.character(v)
    )
  }
  as.data.frame(out, stringsAsFactors = FALSE, check.names = FALSE)
}

te_fields <- function(include_text = TRUE) {
  f <- jsonlite::fromJSON(te_context()$eval("JSON.stringify(TopicEmphasis.fields)"), simplifyVector = FALSE)
  if (!include_text) {
    f <- lapply(f, function(t) Filter(function(x) !x[[1]] %in% c("text", "marked_text", "word", "term"), t))
  }
  f
}

te_analyse <- function(x, ids = NULL, claim = NULL, kind = NULL, include_text = TRUE) {
  if (!is.null(kind) && nzchar(kind) && !kind %in% c("abstract", "intro", "paper")) {
    stop("`kind` must be \"abstract\", \"intro\" or \"paper\".", call. = FALSE)
  }
  docs <- te_corpus(x, ids)
  ctx <- te_context()
  # The request travels as one JSON string, so that no text is changed on the way in.
  request <- jsonlite::toJSON(
    list(
      docs = docs,
      options = list(
        claim = if (is.null(claim)) "" else claim,
        kind = if (is.null(kind)) "" else kind,
        include_text = isTRUE(include_text)
      )
    ),
    dataframe = "rows", auto_unbox = TRUE, na = "null"
  )
  ctx$assign("te_request", as.character(request))
  json <- ctx$eval("(function(){var q=JSON.parse(te_request);return JSON.stringify(TopicEmphasis.batch(q.docs,q.options));})()")
  ctx$eval("te_request=null")
  res <- jsonlite::fromJSON(json, simplifyVector = TRUE, simplifyDataFrame = TRUE)
  fields <- te_fields(isTRUE(include_text))
  structure(
    list(
      documents = te_shape(res$documents, fields$documents),
      sentences = te_shape(res$sentences, fields$sentences),
      notes = te_shape(res$notes, fields$notes),
      terms = te_shape(res$terms, fields$terms),
      engine_version = res$engine_version
    ),
    class = "te_result"
  )
}

te_analyze <- te_analyse

print.te_result <- function(x, ...) {
  cat("<te_result> ", nrow(x$documents), " documents, ", nrow(x$sentences), " sentences, ", nrow(x$notes),
    " notes, ", nrow(x$terms), " terms (Topic & Emphasis ", x$engine_version, ")\n",
    "  $documents  ", ncol(x$documents), " columns\n",
    "  $sentences  ", ncol(x$sentences), " columns\n",
    "  $notes      ", ncol(x$notes), " columns\n",
    "  $terms      ", ncol(x$terms), " columns\n",
    sep = ""
  )
  invisible(x)
}

te_version <- function() {
  te_context()$eval("TopicEmphasis.version")
}

te_schema <- function(include_text = TRUE) {
  js <- paste0("JSON.stringify(TopicEmphasis.datapackage({include_text:", if (isTRUE(include_text)) "true" else "false", "}))")
  jsonlite::fromJSON(te_context()$eval(js), simplifyVector = FALSE)
}

te_write <- function(result, dir) {
  if (!inherits(result, "te_result")) stop("`result` must come from te_analyse().", call. = FALSE)
  dir.create(dir, recursive = TRUE, showWarnings = FALSE)
  for (t in c("documents", "sentences", "notes", "terms")) {
    utils::write.csv(result[[t]], file.path(dir, paste0(t, ".csv")), row.names = FALSE, na = "", fileEncoding = "UTF-8")
  }
  pkg <- te_schema(include_text = "text" %in% names(result$sentences))
  pkg$inputs <- lapply(seq_len(nrow(result$documents)), function(i) {
    list(doc_id = result$documents$doc_id[i], sha256 = result$documents$text_sha256[i])
  })
  writeLines(jsonlite::toJSON(pkg, auto_unbox = TRUE, pretty = TRUE), file.path(dir, "datapackage.json"), useBytes = TRUE)
  invisible(dir)
}
