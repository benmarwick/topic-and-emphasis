#!/usr/bin/env node
// Trial of the cues of stage 1 of docs/toulmin-feedback-plan.md, on diagrams they were not built on.
//
//   node tools/trials/toulmin_stage1_trial.js [--check-only] [--out docs/trials/results-toulmin-stage1.json]
//
// The Claim tracer sets the sentences a writer places in a Toulmin layout beside what fixed cues see in them, and asks a
// question where the two differ. This reads the cue code out of src/ui.js, as tests/toulmin.test.js does, and runs it on
// the diagrams of tools/trials/toulmin_stage1_cases.json. Each faulty diagram has one planted fault, and the case file
// says, before any diagram is run, which question belongs to each fault. A hit is that question asked. Other questions
// asked of the same diagram are counted apart. Sound diagrams are counted for the questions they draw.
//
// A diagram is used only if every sentence placed in it is a sentence of its draft as the engine splits it. That is
// checked by rule (--check-only stops there), and a diagram that fails is left out and counted.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), j = f => JSON.stringify(read(f).split(/\s+/).join(' '));
const E = new Function('const NGSL_RAW=' + j('src/ngsl.txt') + ';const NAWL_RAW=' + j('src/nawl.txt') + ';' + read('src/engine.js') + ';return E;')();
const ui = read('src/ui.js'), numBlk = ui.slice(ui.indexOf('const NUMCITE='), ui.indexOf('const MEANROWS=')), toulBlk = ui.slice(ui.indexOf('/*TOULMIN-START*/'), ui.indexOf('/*TOULMIN-END*/'));
const { toulCheck, toulStems, toulShared, toulRebutCue } = new Function('E', numBlk + '\n' + toulBlk + '\nreturn {toulCheck,toulStems,toulShared,toulRebutCue};')(E);
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const F = JSON.parse(read('tools/trials/toulmin_stage1_cases.json')), ASK = F.the_question_that_belongs_to_each_fault, PARTS = ['grounds', 'warrant', 'backing', 'rebuttal'];

// What the cue code itself reports of a diagram it missed, so that the write-up need not guess: the terms the parts share, by the cues' own stems.
const one = t => ({ st: E.analyze(/[.!?]$/.test(t) ? t : t + '.', {}).sents[0] }), stems = a => toulStems(a.map(one)), shared = (a, b) => toulShared(stems(a), stems(b)).length;
function why(c) { if (c.kind === 'grounds_off_topic') return { terms_each_ground_shares_with_the_claim: c.grounds.map(g => shared([g], [c.claim])) };
  if (c.kind === 'rebuttal_restates') { const k = toulRebutCue(one(c.rebuttal[0]).st); return { has_a_word_of_condition_or_objection: k.ok, has_a_negative_word: k.neg, terms_shared_with_the_claim: shared(c.rebuttal, [c.claim]), terms_in_the_rebuttal: stems(c.rebuttal).size }; }
  if (c.kind === 'clean') return { warrant_terms_shared_with_the_grounds: shared(c.warrant, c.grounds), warrant_terms_shared_with_the_claim: shared(c.warrant, [c.claim]), backing_terms_shared_with_the_warrant: shared(c.backing, c.warrant), rebuttal_has_a_word_of_condition_or_objection: toulRebutCue(one(c.rebuttal[0]).st).ok };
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
  const asked = toulCheck(A, T, c.claim).checks.filter(k => k.kind === 'ask'), want = c.kind === 'clean' ? null : ASK[c.kind].id;
  return { id: c.id, kind: c.kind, hit: want ? asked.some(k => k.id === want) : null, other_questions: asked.filter(k => k.id !== want).map(k => k.id), asked: asked.map(k => ({ id: k.id, about: k.el, question: k.q })), what_the_cue_code_reports: why(c) }; });
const by = {}; for (const k of [...new Set(F.diagrams.map(c => c.kind))]) { const r = rows.filter(x => x.kind === k), o = {};
  r.forEach(x => x.other_questions.forEach(q => { o[q] = (o[q] || 0) + 1; }));
  by[k] = k === 'clean' ? { diagrams: r.length, with_no_question: r.filter(x => !x.asked.length).length, questions: r.reduce((n, x) => n + x.asked.length, 0), questions_by_kind: o }
    : { diagrams: r.length, the_question: ASK[k].id, asked: r.filter(x => x.hit).length, diagrams_with_another_question: r.filter(x => x.other_questions.length).length, other_questions_by_kind: o }; }
const M = F.mark, judged = F.judged, passes = judged.every(k => by[k].diagrams === M.of && by[k].asked >= M.at_least);
const OUT = { note: 'The cues of stage 1 of the Toulmin plan on diagrams written without sight of them, from tools/trials/toulmin_stage1_trial.js. Invented diagrams can fail the cues and cannot pass them.',
  cue_code: 'src/ui.js between TOULMIN-START and TOULMIN-END', diagrams: F.diagrams.length, left_out_by_the_rule_check: bad.map(b => ({ id: b[0], why: b[1] })), judged, mark: M, meets_the_mark: passes, by_kind: by, rows };
for (const k in by) console.log(k, JSON.stringify(by[k])); console.log('meets the mark on the three judged faults:', passes);
const out = arg('--out'); if (out) { fs.writeFileSync(path.resolve(out), JSON.stringify(OUT, null, 1)); console.log('wrote', out); }
