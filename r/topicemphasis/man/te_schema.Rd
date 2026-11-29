\name{te_schema}
\alias{te_schema}
\title{The columns of every table}
\usage{
te_schema(include_text = TRUE)
}
\arguments{
\item{include_text}{\code{FALSE} describes the tables as they are without the
words of the texts.}
}
\value{
A list: a Frictionless Data Package descriptor, with one resource for each of
the three tables, and for each column its name, type and a description.
}
\description{
Returns the name, type and meaning of every column of the three tables, in the
form of a Frictionless Data Package descriptor.
}
\examples{
\donttest{
s <- te_schema()
fields <- s$resources[[1]]$schema$fields
head(data.frame(
  name = vapply(fields, function(f) f$name, ""),
  type = vapply(fields, function(f) f$type, "")
))
}
}
