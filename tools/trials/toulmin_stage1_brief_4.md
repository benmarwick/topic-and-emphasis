# The brief given to the writer of the fourth set of stage 1 diagrams

Below the second line is the brief the writer of `toulmin_stage1_cases_4.json` reads, word for word. It is the brief of the third set (`toulmin_stage1_brief_3.md`) with three changes, made on 2 December 2026 after the author asked the grounds cue to read counts written in words and observations with no number, and before any diagram of this set was written: the 108 subjects of the first three sets are named as taken; the FORMAT line says 40 objects, mending the slip of the third brief, which said 34; and a line asks that the evidence in the grounds take varied forms, among them a count or a share written out in words and an observation with or without a number. That line is there because those are the forms the changed cue now reads. The brief names no cue word and no question of the page.

The writer is a language model started for this one job, with the same short prompt as the writers of the second and third sets: read the brief once, open nothing else, and say in the last line what else it opened or used.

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
40 items. Each item is one paragraph of a student's draft (7 to 9 sentences, plain academic prose such as a competent second- or third-year undergraduate writes) together with the layout the student made from it. Use 40 different subjects spread across the natural sciences, the social sciences, history, education, health, economics, engineering, linguistics and the arts. No two items on the same topic.

Do not use any of these 108 subjects, which are already taken, or a topic close to one of them: Adjustable desks; Bat boxes; Code review; Code switching; Community gardens; Compulsory voting; Cover crops; Double glazing; Effort praise; Fly ash concrete; Free indirect style; Handheld documentary camerawork; Mindfulness and anxiety; Minimum wage; Neighbourhood ties; Ocean acidification; Printed pamphlets; Railway stations; Reading aloud; Roman roads; School breakfast; School phone bans; Seawalls and beaches; Sleep and exams; Spaced revision; Steel tariffs; Streaming and cinema; Street trees; Turbine hub height; Village microloans; Walking and depression; Water fluoridation; Weimar unemployment; Wolves and willows; Accent bias; Alpine plant ranges; Bedside hand rub; Black Death wages; Bridge cable dehumidification; Class size; Congestion charging; Delayed antibiotic prescriptions; Dialect levelling; Early jazz records; Enclosure and migration; Four day week; Free museum entry; Grade retention; Hearing aids and dementia; Hospital base isolation; Housing First; Hybrid work retention; Impressionist pigments; Lancashire cotton famine; Monastic schools; Neonicotinoids and bumblebees; Night lighting and moths; Norman meat words; Opera surtitles; Peatland drainage; Peer tutoring; Primary school homework; Roundabout safety; Signal crayfish; Sugary drinks tax; Tambora and 1816; Vaccination text reminders; Welsh medium schools; 1918 influenza closures; Ankle braces; Basic income; Beaver dams; Bison rewilding; Bronze Age tin; Canal towns; Cathedral choral harmony; Chess and maths; Clock change crashes; Colour words; Cross laminated timber; Cycle helmets; Dark gallery walls; Footbridge sway; Forest school; Gesture and verbs; Grammar schools; Handwritten lecture notes; Hedgerows and birds; Invasive earthworms; Library closures; Murals and tagging; Music lessons and memory; Night shifts and diabetes; Permeable paving; Regular spelling systems; Remittances and schooling; Rent control; Restaurant tipping; Ride hailing pay; River microplastics; Road salt and tadpoles; School uniforms; Shared electric scooters; Social media loneliness; Stair prompts; Supermarket loyalty cards; Texting and spelling; Victorian sewers.

The kinds, and how many of each:
1. "clean" x 8. A sound layout with every part filled, in which a careful tutor would find nothing to question. The grounds bear on the claim. The warrant is a general rule that connects those grounds to that claim. The backing supports the warrant. The claim goes only as far as the grounds allow (it is qualified, either inside the claim sentence or in the qualifier field). The rebuttal names a real exception or objection, and a LATER sentence of the draft answers it.
2. "warrant_is_evidence" x 6. Like a clean item in every other part, except that the sentence the student placed as the warrant is really a second piece of evidence (a particular finding or result), not a general rule.
3. "grounds_off_topic" x 6. Like a clean item in every other part, except that what the student placed as grounds bears on a neighbouring claim and not on this one. The grounds are about the wrong thing.
4. "rebuttal_restates" x 6. Like a clean item in every other part, except that the sentence placed as the rebuttal only restates the claim in other words. It names no exception and no objection.
5. "warrant_not_about_grounds" x 4. Like a clean item in every other part, except that the warrant is a general rule that does not apply to anything in the grounds. It is a rule about something else.
6. "rebuttal_unanswered" x 4. Like a clean item in every other part, except that no sentence of the draft answers the rebuttal, and "answers" is an empty object.
7. "grounds_no_evidence" x 6. Like a clean item in every other part, except that what the student placed as grounds gives a doubtful reader nothing to go on: every grounds sentence is an assertion or an opinion, with no data, no observation and no source.

Across the 40 items, place a single grounds sentence in about half and two or three grounds sentences in the others, as students do.

In the grounds of the first six kinds, let the evidence take the forms students give it, and vary the form from item to item: a figure, a count or a share written out in words, a comparison between two groups, a cited source, or something the student or a study saw, with or without a number.

Make each fault the kind of slip a real student makes. Do not signpost it, do not label it in the text, and do not make the faulty sentence odd in any other way. Vary the wording from item to item: do not reuse sentence frames, and do not open warrants, rebuttals or answers the same way each time. Write each item as its own piece of prose, not from a template.

FORMAT
Return one JSON array of 40 objects, in a single fenced json block, each with exactly these keys:
{
  "id": "clean-01" (the kind plus a two-digit number),
  "kind": one of the seven kind names above,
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

Check your own output before returning it: 40 items, the right number of each kind, valid JSON, and every placed sentence found exactly in its draft.
