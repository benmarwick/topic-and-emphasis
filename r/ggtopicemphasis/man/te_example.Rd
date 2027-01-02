\name{te_example}
\alias{te_example}
\title{Tables to try the pictures on}
\usage{
te_example(which = c("pair", "origin"))
}
\arguments{
\item{which}{\code{"pair"} (the default) for a short stand-in abstract and plain-language summary written for this
package, or \code{"origin"} for passages and chapter summaries from Charles Darwin's \emph{On the Origin of Species},
first edition (1859) and sixth (1872).}
}
\value{
A list of data frames, read from the CSV files in \code{system.file("extdata", package = "ggtopicemphasis")}.

\code{te_example("pair")}: \code{sentences} and \code{terms} for two documents, \code{"abstract"} and \code{"summary"}.

\code{te_example("origin")}: six tables.
\describe{
\item{\code{documents}}{One row for each of 39 passages: the Introduction, the closing paragraph and the first
paragraph of every chapter in both editions (\code{kind} is \code{"introduction"}, \code{"closing"} or
\code{"chapter_opening"}), and six case studies (\code{kind = "case_study"}): the eye (1859 and 1872), the hive-bee's
comb (1859), the opening of the reply to Mivart (1872) and a longer part of it, and Darwin's defence of the term
natural selection, which he added in 1861 and which is read here in its 1872 wording. The columns are the same as those of \code{chapters}, below, without its last ten.}
\item{\code{chapters}}{One row for each Introduction and full chapter: 15 in 1859 and 16 in 1872, the 1872 edition
adding Chapter VII, "Miscellaneous Objections to the Theory of Natural Selection". The section headings are left out of
both editions, because the two source files set them differently. Its 69 columns fall into groups:
\itemize{
\item \emph{What it is}: \code{doc_id}, \code{edition}, \code{passage}, \code{kind}, \code{chapter_num}, \code{title},
\code{matched} (the unit has a counterpart in the other edition), \code{new_in_1872} (the passage has no
counterpart in the 1859 edition; some or all of it may have come in with an edition between the two),
\code{engine_version}, \code{text_sha256}.
\item \emph{Size}: \code{n_paragraphs}, \code{n_sentences}, \code{n_words}, \code{words_per_sentence},
\code{mean_word_length}, \code{flesch_reading_ease}.
\item \emph{The wait before the verb}: \code{median_words_before_main_verb}, \code{max_words_before_main_verb},
\code{sentences_12_or_more_before_verb}, \code{pct_wait_12_plus}.
\item \emph{Rates per 1,000 words}: \code{first_person_per_1000}, \code{passive_per_1000}, \code{be_main_verb_per_1000},
\code{nominalization_per_1000}, \code{preposition_per_1000}, \code{hedges_per_1000}, \code{boosters_per_1000},
\code{possibility_modal_per_1000}, \code{downtoner_per_1000}, \code{seem_appear_per_1000},
\code{direct_neg_modal_per_1000}; and \code{connectives_contrastive}, a count.
\item \emph{Links between sentences}: \code{neighbours_sharing_a_word_pct} (adjacent sentences that share a content
word), \code{given_content_words_pct}, \code{pct_fluid_link}, \code{pct_inverted_link}, \code{pct_disconnected_link}.
\item \emph{Subjects and verbs}: \code{pct_writer_subject}, \code{pct_passive_verb}, \code{neg_modal_sent_pct}
(sentences that join a negation and a modal verb).
\item \emph{The page's notes}: \code{notes_total}, and one column \code{notes_<lens>} for each of the page's lenses,
such as \code{notes_sv}, \code{notes_topic}, \code{notes_stress} and \code{notes_flow}.
\item \emph{Aesthetic-emotional words}: \code{aesthetic_count} and \code{aesthetic_per_10000}, from the 32 terms in
Table 1 of Jiménez-Pazos (2022).
}
}
\item{\code{sentences}}{One row for each sentence of the 39 passages, with the columns described in
\code{\link{te_tables}} and the rest that \code{topicemphasis::te_analyse()} writes, including \code{text}.}
\item{\code{terms}}{One row for each use of a recurring content word in those passages.}
\item{\code{aesthetics}}{One row for each use of the 32 aesthetic-emotional terms in the body of both full editions:
the word, its sentence, where it stands against the main verb (\code{words_from_main_verb}, \code{after_main_verb}),
and whether it falls in the last third of its sentence (\code{in_stress_third}).}
\item{\code{alignment}}{One row for each sentence of both full editions, paired with its counterpart in the other one. It
holds counts and no text.
\itemize{
\item \emph{Which sentence}: \code{edition}, \code{passage}, \code{sentence_id} (its place in the chapter).
\item \emph{Its group}: \code{group} is \code{"kept"} (the same words in the same order), \code{"rewritten"},
\code{"added"} (1872 only) or \code{"unmatched"} (1859 only: no counterpart was found, which does not mean that the
sentence was cut). \code{group_lower} and \code{group_higher} give the group
with the rule's cut-offs a third lower and a third higher. \code{partners} names the counterparts, as
\code{passage:sentence_id}; a split or joined sentence has more than one. \code{n_words_unchanged} of its
\code{n_words_compared} words stand in the same order in its counterparts.
\item \emph{Its counts}: \code{n_words} (the divisor for hedges, boosters and aesthetic words), \code{n_tokens} (the
divisor for first person, passives and nominalizations), \code{first_person}, \code{hedges}, \code{boosters},
\code{passive}, \code{nominalizations}, \code{aesthetic}, \code{neg_modal} and \code{words_before_main_verb}. They add up
to the figures in \code{chapters}.
\item \emph{Its join with the sentence before}: \code{shares_word_with_previous}, and \code{join}, which is
\code{"together"} (the two also follow each other in the other edition), \code{"unpaired"} (one or both have no
counterpart there) or \code{"parted"}. \code{join_lower} and \code{join_higher} go with the other two sets of cut-offs.
}
The pairing is made by a fixed rule (\code{data-raw/origin_align.js}). In its test, by a language model's
marks, it was right on 30 of 30 kept, 30 of 30 rewritten and 28 of 30 added sentences. Of 30 unmatched ones, only 17 had
really been cut, so do not count them as cut.}
}
}
\description{
Tables already written by the Topic & Emphasis rules, so the pictures can be tried without the \pkg{topicemphasis}
package.
}
\section{Source}{
The Darwin texts are public domain: Project Gutenberg ebooks #1228 (first edition, 1859) and #2009 (sixth edition,
1872), with Project Gutenberg's header and footer removed and published spelling and punctuation kept. The scripts
that build the tables are \code{data-raw/origin.R} and \code{data-raw/origin_align.js} in the source repository. Background on Darwin's revisions across
editions is in Barbara Bordalejo's Online Variorum of Darwin's \emph{Origin of Species}
(\url{https://darwin-online.org.uk/Variorum/Introduction.html}).
}
\references{
Jiménez-Pazos, B. (2022). Darwin puzzled? A computer-assisted analysis of language in the \emph{Origin of Species}.
\emph{Topoi}, 41(3), 561--571. \doi{10.1007/s11245-021-09744-3}
}
\seealso{\code{\link{te_tables}} for the columns each picture reads.}
\examples{
origin <- te_example("origin")
names(origin)
head(origin$documents[, c("doc_id", "edition", "kind", "n_sentences", "n_words")])
te_draft_line(origin, "origin-1859-closing")
}
