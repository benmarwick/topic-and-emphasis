#!/usr/bin/env node
// Trial of the cues of stage 1 of docs/toulmin-feedback-plan.md, on diagrams they were not built on.
//
//   node tools/trials/toulmin_stage1_trial.js [--cases FILE] [--diagrams FILE] [--cues FILE] [--say TEXT] [--check-only] [--out FILE] [--force]
//
// --cues      read the cue code from a kept copy and not from the page: toulmin_stage1_cues_trial11.js is the code that
//             trial 11 ran, and toulmin_stage1_cues_trial12.js the code that trial 12 ran. The engine is always the page's own.
// --say       a sentence to keep in the results file about this run, such as that it was not planned before another run.
// --cases     the case file: the question that belongs to each fault, the marks, and the diagrams.
//             The default is the first set, tools/trials/toulmin_stage1_cases.json (trial 11).
// --diagrams  take the diagrams from another case file and keep the questions and marks of --cases.
//             This is how cues reworked after a trial are run on the diagrams of that trial, as cases they were tuned on.
// --out       will not write over a file that is already there unless --force is given, because a results file
//             is the record of a run and the cue code may have changed since.
//
// The Claim tracer sets the sentences a writer places in a Toulmin layout beside what fixed cues see in them, and asks a
// question where the two differ. This reads the cue code out of src/ui.js, as tests/toulmin.test.js does, and runs it on
// the diagrams of tools/trials/toulmin_stage1_cases.json. Each faulty diagram has one planted fault, and the case file
// says, before any diagram is run, which question belongs to each fault. A hit is that question asked. Other questions
// asked of the same diagram are counted apart. Sound diagrams are counted for the questions they draw.
// A fault may have an observation in place of a question: a row the page shows and does not ask the writer to answer.
//
// A diagram is used only if every sentence placed in it is a sentence of its draft as the engine splits it. That is
// checked by rule (--check-only stops there), and a diagram that fails is left out and counted.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), j = f => JSON.stringify(read(f).split(/\s+/).join(' '));
const E = new Function('const NGSL_RAW=' + j('src/ngsl.txt') + ';const NAWL_RAW=' + j('src/nawl.txt') + ';' + read('src/engine.js') + ';return E;')();
const argv = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; }, CUES = argv('--cues');
const ui = read('src/ui.js'), numBlk = ui.slice(ui.indexOf('const NUMCITE='), ui.indexOf('const MEANROWS=')), cueSrc = CUES ? fs.readFileSync(path.resolve(CUES), 'utf8') : ui, toulBlk = cueSrc.slice(cueSrc.indexOf('/*TOULMIN-START*/'), cueSrc.indexOf('/*TOULMIN-END*/'));
const crypto = require('crypto'), CUE_SHA = crypto.createHash('sha256').update(toulBlk).digest('hex');
const { toulCheck, toulStems, toulShared, toulRebutCue } = new Function('E', numBlk + '\n' + toulBlk + '\nreturn {toulCheck,toulStems,toulShared,toulRebutCue};')(E);
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const CASES = arg('--cases') || 'tools/trials/toulmin_stage1_cases.json', DIAG = arg('--diagrams') || CASES, rj = f => JSON.parse(fs.readFileSync(path.resolve(f), 'utf8'));
const F = rj(CASES), ASK = F.the_question_that_belongs_to_each_fault, PARTS = ['grounds', 'warrant', 'backing', 'rebuttal'];
if (DIAG !== CASES) F.diagrams = rj(DIAG).diagrams;

// What the cue code itself reports of a diagram it missed, so that the write-up need not guess: the terms the parts share, by the cues' own stems.
const one = t => ({ st: E.analyze(/[.!?]$/.test(t) ? t : t + '.', {}).sents[0] }), stems = a => toulStems(a.map(one)), shared = (a, b) => toulShared(stems(a), stems(b)).length;
function why(c) { if (c.kind === 'grounds_off_topic') return { terms_each_ground_shares_with_the_claim: c.grounds.map(g => shared([g], [c.claim])) };
  if (c.kind === 'rebuttal_restates') { const k = toulRebutCue(one(c.rebuttal[0]).st); return { has_a_word_the_cue_takes_for_objection_doubt_exception_or_denial: k.ok, has_a_negative_word: k.neg, a_bare_condition_word: k.bare || '', terms_shared_with_the_claim: shared(c.rebuttal, [c.claim]), terms_in_the_rebuttal: stems(c.rebuttal).size }; }
  if (c.kind === 'clean' || c.kind === 'warrant_not_about_grounds') return { warrant_terms_shared_with_the_grounds: shared(c.warrant, c.grounds), warrant_terms_shared_with_the_claim: shared(c.warrant, [c.claim]), backing_terms_shared_with_the_warrant: shared(c.backing, c.warrant), rebuttal_has_a_word_the_cue_takes_for_objection_doubt_exception_or_denial: toulRebutCue(one(c.rebuttal[0]).st).ok };
  return null; }
// by rule: is every placed sentence a sentence of the draft, placed once, with any answer later than its rebuttal?
function faults(c) { const S = E.analyze(c.draft, {}).sents.map(s => s.text.trim()), out = [], placed = [];
  if (!String(c.claim || '').trim()) out.push('no claim');
  for (const p of PARTS) { if (!Array.isArray(c[p]) || !c[p].length) out.push('nothing placed as ' + p); for (const t of c[p] || []) { if (!S.includes(t)) out.push('a sentence placed as ' + p + ' is not a sentence of the draft'); if (placed.includes(t)) out.push('one sentence is placed in two parts'); placed.push(t); } }
  for (const [r, a] of Object.entries(c.answers || {})) { if (!(c.rebuttal || []).includes(r)) out.push('an answer is given to a sentence that is not the rebuttal'); if (!S.includes(a)) out.push('an answer is not a sentence of the draft'); else if (S.indexOf(a) <= S.indexOf(r)) out.push('an answer does not come after its rebuttal'); }
  if (c.kind === 'rebuttal_unanswered' ? Object.keys(c.answers || {}).length : !Object.keys(c.answers || {}).length) out.push(c.kind === 'rebuttal_unanswered' ? 'an answer is named where none should be' : 'no answer is named');
  if (c.kind !== 'clean' && !ASK[c.kind]) out.push('a kind the case file does not know');
  return [...new Set(out)]; }
const bad = F.diagrams.map(c => [c.id, faults(c)]).filter(x => x[1].length), ok = F.diagrams.filter(c => !bad.some(b => b[0] === c.id));
console.log(F.diagrams.length + ' diagrams; ' + bad.length + ' fail the check by rule' + (bad.length ? ':\n' + bad.map(b => '  ' + b[0] + ': ' + b[1].join('; ')).join('\n') : ''));
if (process.argv.includes('--check-only')) process.exit(0);

const rows = ok.map(c => { const A = E.analyze(c.draft, {}), T = { g: c.grounds, w: c.warrant, b: c.backing, r: c.rebuttal, wt: '', bt: '', rt: '', qt: c.qualifier || '', ra: c.answers || {}, chk: {} };
  const all = toulCheck(A, T, c.claim).checks, asked = all.filter(k => k.kind === 'ask'), noted = all.filter(k => k.kind === 'note'), m = c.kind === 'clean' ? null : ASK[c.kind], want = m ? m.id : null, pool = m && m.kind === 'note' ? noted : asked;
  return { id: c.id, kind: c.kind, hit: want ? pool.some(k => k.id === want) : null, other_questions: asked.filter(k => k.id !== want).map(k => k.id), asked: asked.map(k => ({ id: k.id, about: k.el, question: k.q })),
    observations_that_ask_for_no_answer: noted.map(k => ({ id: k.id, about: k.el, question: k.q })), what_the_cue_code_reports: why(c) }; });
const tally = (r, f) => { const o = {}; r.forEach(x => f(x).forEach(q => { o[q] = (o[q] || 0) + 1; })); return o; };
const by = {}; for (const k of [...new Set(F.diagrams.map(c => c.kind))]) { const r = rows.filter(x => x.kind === k), o = tally(r, x => x.other_questions), nt = tally(r, x => x.observations_that_ask_for_no_answer.map(q => q.id));
  by[k] = k === 'clean' ? { diagrams: r.length, with_no_question: r.filter(x => !x.asked.length).length, questions: r.reduce((n, x) => n + x.asked.length, 0), questions_by_kind: o, observations_by_kind: nt }
    : { diagrams: r.length, the_question: ASK[k].id, a_question_or_an_observation: ASK[k].kind === 'note' ? 'an observation' : 'a question', asked: r.filter(x => x.hit).length, diagrams_with_another_question: r.filter(x => x.other_questions.length).length, other_questions_by_kind: o, observations_by_kind: nt }; }
// Counted across kinds: the rebuttal is a real one in every diagram that was not written to restate the claim, and the warrant is a sound one in every diagram whose warrant was not the planted fault.
const realR = rows.filter(x => x.kind !== 'rebuttal_restates'), soundW = rows.filter(x => x.kind !== 'warrant_is_evidence' && x.kind !== 'warrant_not_about_grounds'), has = (x, id) => x.asked.some(q => q.id === id), saw = (x, id) => x.observations_that_ask_for_no_answer.some(q => q.id === id);
const across = { diagrams_with_a_real_rebuttal: realR.length, of_those_asked_whether_the_rebuttal_restates_the_claim: realR.filter(x => has(x, 'r:rest') || has(x, 'r:cue')).length,
  diagrams_with_a_sound_warrant: soundW.length, of_those_shown_the_observation_on_the_warrant: soundW.filter(x => saw(x, 'w:join')).length, of_those_asked_about_the_joins_of_the_warrant: soundW.filter(x => has(x, 'w:jg') || has(x, 'w:jc')).length,
  diagrams_shown_the_observation_on_the_backing: rows.filter(x => saw(x, 'b:join')).length, diagrams_asked_about_the_join_of_the_backing: rows.filter(x => has(x, 'b:join')).length,
  restatements: rows.length - realR.length, of_those_asked_any_question_about_the_wording_of_the_rebuttal: rows.filter(x => x.kind === 'rebuttal_restates' && (has(x, 'r:rest') || has(x, 'r:cue'))).length,
  questions_in_all: rows.reduce((n, x) => n + x.asked.length, 0), questions_by_kind: tally(rows, x => x.asked.map(q => q.id)), diagrams_asked_about_a_figure_source_or_observation_in_the_grounds: rows.filter(x => has(x, 'g:cue')).length,
  sound_layouts_with_no_question_but_that_one: rows.filter(x => x.kind === 'clean' && x.asked.every(q => q.id === 'g:cue')).length,
  diagrams_whose_grounds_are_not_the_planted_fault: rows.filter(x => x.kind !== 'grounds_off_topic').length, of_those_asked_whether_the_grounds_bear_on_the_claim: rows.filter(x => x.kind !== 'grounds_off_topic' && has(x, 'g:join')).length };
const M = F.mark, judged = F.judged, Q = F.quiet_marks || null, marks = {};
judged.forEach(k => { marks[k] = by[k].diagrams === M.of && by[k].asked >= M.at_least; });
if (Q) { const s = Q.sound_layouts_with_no_question, r = Q.real_rebuttals_asked_whether_they_restate, g = Q.grounds_with_evidence_asked_about_evidence;
  if (s) marks.sound_layouts_with_no_question = by.clean.diagrams === s.of && by.clean.with_no_question >= s.at_least;
  if (r) marks.real_rebuttals_asked_whether_they_restate = across.diagrams_with_a_real_rebuttal === r.of && across.of_those_asked_whether_the_rebuttal_restates_the_claim <= r.at_most;
  // third set: the grounds of every diagram but those written with no evidence carry some, so the question about evidence should not be asked of them
  if (g) { const withEv = rows.filter(x => x.kind !== 'grounds_no_evidence'); across.diagrams_whose_grounds_carry_evidence = withEv.length; across.of_those_asked_about_evidence = withEv.filter(x => has(x, 'g:cue')).length;
    marks.grounds_with_evidence_asked_about_evidence = withEv.length === g.of && across.of_those_asked_about_evidence <= g.at_most; } }
const passes = Object.values(marks).every(Boolean);
const TUNED = DIAG !== CASES;
const OUT = { note: 'The cues of stage 1 of the Toulmin plan on invented diagrams, from tools/trials/toulmin_stage1_trial.js. Invented diagrams can fail the cues and cannot pass them.' +
    (TUNED ? ' The diagrams of this run come from another case file than its questions and marks: they are diagrams the cues were reworked on, so this is a record of tuning and not a test.' : ''),
  cue_code: (CUES || 'src/ui.js') + ' between TOULMIN-START and TOULMIN-END', cue_code_sha256: CUE_SHA, said_of_this_run: argv('--say') || undefined, cases: CASES, diagrams_from: DIAG, diagrams: F.diagrams.length, left_out_by_the_rule_check: bad.map(b => ({ id: b[0], why: b[1] })), judged, mark: M, quiet_marks: Q,
  each_mark_met: marks, meets_the_mark: passes, by_kind: by, across_kinds: across, rows };
if (F.cue_code_sha256 && !TUNED) { OUT.cue_code_fixed_before_the_diagrams_were_written = F.cue_code_sha256; OUT.the_cue_code_is_the_code_that_was_fixed = F.cue_code_sha256 === CUE_SHA; }
for (const k in by) console.log(k, JSON.stringify(by[k])); console.log('across kinds', JSON.stringify(across)); console.log('each mark met:', JSON.stringify(marks), '| all:', passes, '| cue code', CUE_SHA.slice(0, 12));
const out = arg('--out'); if (out) { if (fs.existsSync(path.resolve(out)) && !process.argv.includes('--force')) { console.error(out + ' is already there and was not written over. It is the record of a run. Give another name, or --force.'); process.exit(1); }
  fs.writeFileSync(path.resolve(out), JSON.stringify(OUT, null, 1)); console.log('wrote', out); }
