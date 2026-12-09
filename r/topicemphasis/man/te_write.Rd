\name{te_write}
\alias{te_write}
\title{Write the four tables to a folder}
\usage{
te_write(result, dir)
}
\arguments{
\item{result}{What \code{\link{te_analyse}} returned.}

\item{dir}{A folder. It is made if it does not exist.}
}
\value{
The folder, invisibly.
}
\description{
Writes \code{documents.csv}, \code{sentences.csv}, \code{notes.csv} and
\code{terms.csv}, and a
\code{datapackage.json} that describes every column and lists the SHA-256 of
each input text.
}
\examples{
\donttest{
res <- te_analyse(c(a = "The data were collected in 2019."))
te_write(res, file.path(tempdir(), "results"))
}
}
