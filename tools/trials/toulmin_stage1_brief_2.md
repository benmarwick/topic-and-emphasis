# The brief given to the writer of the second set of stage 1 diagrams

Below the second line is the brief the writer of `toulmin_stage1_cases_2.json` read, word for word. It is the brief of the first set (`toulmin_stage1_brief.md`) with one paragraph added, the one that begins "Do not use any of these 34 subjects". It was fixed after the cues were reworked and before any diagram of the second set existed.

The writer was a language model started for this one job, and a different model from the writer of the first set. It was handed the brief in another way than the first writer was. The first writer was given its brief as its whole prompt and used no tool. This writer was given the short prompt that follows, read the brief from a file with one use of a tool, and handed its diagrams back as its final message. The record of its run shows that one read and no other use of a tool. The path of the file is left out here, because it was a temporary file outside the repository.

---

Your whole task is written in one text file. Read that one file with the Read tool, once:

[the path of the brief]

Then do exactly what it says, and return the result in your final message as it asks.

The file's rule against opening files applies to every other file and folder: open nothing else, list nothing, search nothing, run no command, and do not use the web. Do not write any file.

In the last line of your final message, say either "I opened the brief and no other file, and used no other tool." or state plainly what else you opened or used.

---

You are writing test material for a tool that helps university students revise their own academic writing. This is a pure writing task.

HARD RULES ABOUT METHOD
- Do not open, read, search or list any file or folder. Do not use the web. Do not run any command. Work only from this brief and your own knowledge of academic writing.
- Do not ask questions. Do not write files. Return everything in your final message.
- End your final message with one line: either "I opened no file and used no tool." or a plain statement of what you opened or used.

BACKGROUND
Toulmin's layout of an argument has these parts:
- Claim: what the writer wants the reader to accept.
- Grounds: what the writer has to go on. The data, observations or sources that the claim starts from.
- Warrant: the general rule that lets the writer move from these grounds to this claim.
- Backing: why a reader should accept that warrant. The theory, method or body of work behind it.
- Qualifier: how far the claim goes ("probably", "in most cases").
- Rebuttal: a condition under which the claim fails, or an objection a doubtful reader would raise. A good draft also answers the rebuttal in a later sentence.

In the tool, a student writes a claim, then places sentences of their own draft into grounds, warrant, backing and rebuttal, and names the sentence that answers each rebuttal.

WHAT TO WRITE
34 items. Each item is one paragraph of a student's draft (7 to 9 sentences, plain academic prose such as a competent second- or third-year undergraduate writes) together with the layout the student made from it. Use 34 different subjects spread across the natural sciences, the social sciences, history, education, health, economics, engineering, linguistics and the arts. No two items on the same topic.

Do not use any of these 34 subjects, which are already taken, or a topic close to one of them: Seawalls and beaches; Sleep and exams; Minimum wage; Printed pamphlets; Fly ash concrete; Code switching; Walking and depression; Handheld documentary camerawork; Cover crops; Neighbourhood ties; Roman roads; Spaced revision; Code review; Street trees; Water fluoridation; Steel tariffs; Free indirect style; Turbine hub height; Effort praise; School breakfast; Wolves and willows; Village microloans; Weimar unemployment; Reading aloud; Ocean acidification; Compulsory voting; Community gardens; Double glazing; Mindfulness and anxiety; Railway stations; School phone bans; Bat boxes; Streaming and cinema; Adjustable desks.

The kinds, and how many of each:
1. "clean" x 8. A sound layout with every part filled, in which a careful tutor would find nothing to question. The grounds bear on the claim. The warrant is a general rule that connects those grounds to that claim. The backing supports the warrant. The claim goes only as far as the grounds allow (it is qualified, either inside the claim sentence or in the qualifier field). The rebuttal names a real exception or objection, and a LATER sentence of the draft answers it.
2. "warrant_is_evidence" x 6. Like a clean item in every other part, except that the sentence the student placed as the warrant is really a second piece of evidence (a particular finding or result), not a general rule.
3. "grounds_off_topic" x 6. Like a clean item in every other part, except that what the student placed as grounds bears on a neighbouring claim and not on this one. The grounds are about the wrong thing.
4. "rebuttal_restates" x 6. Like a clean item in every other part, except that the sentence placed as the rebuttal only restates the claim in other words. It names no exception and no objection.
5. "warrant_not_about_grounds" x 4. Like a clean item in every other part, except that the warrant is a general rule that does not apply to anything in the grounds. It is a rule about something else.
6. "rebuttal_unanswered" x 4. Like a clean item in every other part, except that no sentence of the draft answers the rebuttal, and "answers" is an empty object.

Make each fault the kind of slip a real student makes. Do not signpost it, do not label it in the text, and do not make the faulty sentence odd in any other way. Vary the wording from item to item: do not reuse sentence frames, and do not open warrants, rebuttals or answers the same way each time. Write each item as its own piece of prose, not from a template.

FORMAT
Return one JSON array of 34 objects, in a single fenced json block, each with exactly these keys:
{
  "id": "clean-01" (the kind plus a two-digit number),
  "kind": one of the six kind names above,
  "subject": two or three words,
  "draft": the whole paragraph as one string,
  "claim": the student's claim, either a sentence copied exactly from the draft or the claim in the student's own words,
  "qualifier": a word or short phrase in the student's own words, or "" if the claim sentence already says how far it goes,
  "grounds": [one to three sentences copied exactly from the draft],
  "warrant": [one sentence copied exactly from the draft],
  "backing": [one sentence copied exactly from the draft],
  "rebuttal": [one sentence copied exactly from the draft],
  "answers": { "<the rebuttal sentence, copied exactly>": "<the draft sentence that answers it, copied exactly>" }   (an empty object {} for kind 6)
}

RULES FOR THE TEXT, so that a program can match the sentences
- Every sentence in grounds, warrant, backing, rebuttal and answers must be copied character for character from the draft: the whole sentence, with its capital letter and its final full stop. Do not shorten or reword a placed sentence.
- Every sentence of a draft ends with a full stop, and sentences are separated by one space. No question marks, exclamation marks, quotation marks, colons, semicolons, dashes or brackets other than those of a citation.
- No full stop inside a sentence: no decimals (write "about a third" or "42 per cent"), no abbreviations with stops (write "for example", not "e.g."; "and colleagues", not "et al."; no initials).
- Where a sentence cites a source, write the citation as (Surname 2019) before the final full stop.
- Use ordinary straight apostrophes only where needed, and no other special characters.
- A sentence placed in one part must not also be placed in another part.
- In an "answers" entry, the answering sentence must come later in the draft than the rebuttal sentence.

Check your own output before returning it: 34 items, the right number of each kind, valid JSON, and every placed sentence found exactly in its draft.
