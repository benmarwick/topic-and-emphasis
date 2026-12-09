// Sets B and C of docs/entailment-ettin-plan.md meet the rules the plan states, the checker catches a broken case, and the
// runner applies the marks the author set. No model is run.
// Run:  node tests/entailment.test.js
const fs = require('fs'), path = require('path'), assert = require('assert'), cp = require('child_process'), os = require('os');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

const K = require(path.join(ROOT, 'tools/trials/nli_check_cases.js'));
assert.deepStrictEqual(K.problems, [], 'Sets B and C break their rules:\n' + K.problems.join('\n'));
assert.strictEqual(K.claims, 8); assert.strictEqual(K.pairs, 30); assert.deepStrictEqual(K.by_verdict, { ent: 10, con: 10, neu: 10 });

// the checker is not vacuous: a supporting paragraph that denies, a contradicting one that does not, and a topic word in the
// unrelated paragraph are each caught, on a copy of the file
const B = JSON.parse(read('tools/trials/nli_cases_b.json')), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nli-'));
fs.mkdirSync(path.join(tmp, 'tools/trials'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'tools/trials/nli_check_cases.js'), path.join(tmp, 'tools/trials/nli_check_cases.js'));
fs.copyFileSync(path.join(ROOT, 'tools/trials/cases.json'), path.join(tmp, 'tools/trials/cases.json'));
const broken = JSON.parse(JSON.stringify(B));
broken.nli[0].sup = broken.nli[0].sup.replace('Visits by adults stayed level', 'Visits by adults did not change');
broken.nli[1].con = broken.nli[1].con.replace('The reminders made no difference to missed appointments.', 'The reminders were sent on time.');
broken.nli[2].unr = broken.nli[2].unr.replace('Litter is collected', 'Nesting pairs are counted');
fs.writeFileSync(path.join(tmp, 'tools/trials/nli_cases_b.json'), JSON.stringify(broken));
const KB = JSON.parse(cp.execFileSync('node', [path.join(tmp, 'tools/trials/nli_check_cases.js')], { encoding: 'utf8' }));
for (const want of ['B1: the supporting paragraph has a word of denial', 'B2: the contradicting paragraph does not say', 'B3: the unrelated paragraph uses a topic word'])
  assert.ok(KB.problems.some(p => p.startsWith(want)), 'the checker missed: ' + want);

// the runner's marks are the author's, and the plan states them
const py = 'import ast, sys\nsrc = open(sys.argv[1]).read()\nfor line in src.split("\\n"):\n    if line.startswith("MARKS = "): print(line.split("#")[0][8:].strip())';
const M = JSON.parse(cp.execFileSync(require('../tools/python_cmd'), ['-c', py, path.join(ROOT, 'tools/trials/nli_cases.py')], { encoding: 'utf8' }).replace(/'/g, '"'));
assert.deepStrictEqual(M, { supports_at_least: 6, contradictions_at_least: 6, unrelated_at_least: 7, contradictions_read_as_support_at_most: 1 });
const plan = read('docs/entailment-ettin-plan.md');
for (const s of ['| at least 6 on each |', '| at least 7 on each |', '| no more than 1 |', 'Set by the author on 2 December 2026, before any run']) assert.ok(plan.includes(s), 'the plan does not say: ' + s);
// trial 21: the write-up's table and figures say what the results files say, and no model met the marks
{ const doc = read('docs/trials/RESULTS.md'), J = f => JSON.parse(read('docs/trials/' + f));
  const cells = (fa, fb, d) => { const a = J(fa).runs[d], b = J(fb).runs[d], f = (r, m) => ['sup', 'con', 'unr'].map(k => r.correct_of_8[m][k]).join(', '), cs = r => r.contradictions_read_as_support.whole_paragraph + r.contradictions_read_as_support.long_section_whole;
    return [f(a, 'whole_paragraph'), f(a, 'long_section_whole'), f(b, 'whole_paragraph'), f(b, 'long_section_whole'), cs(a), cs(b)].join(' | '); };
  assert.ok(doc.includes('| The shipped model, 8 bits | ' + cells('results-nli-deberta-v3-xsmall-cases.json', 'results-nli-deberta-v3-xsmall-cases-b.json', 'q8') + ' |'));
  for (const m of ['finecat-nli-v2-xs', 'EttinX-nli-xs', 'EttinX-nli-xxs']) {
    for (const [lab, sa, sb, d] of [[', 8 bits', '', '', 'q8'], [', full precision', '-fp32', '-fp32', 'fp32']]) {
      assert.ok(doc.includes('| ' + m + lab + ' | ' + cells('results-' + m + '-cases' + sa + '.json', 'results-' + m + '-cases-b' + sb + '.json', d) + ' |'), 'the row for ' + m + lab);
      for (const f of ['results-' + m + '-cases' + sa + '.json', 'results-' + m + '-cases-b' + sb + '.json']) assert.strictEqual(J(f).runs[d].marks.met, false, f + ' met the marks, and the write-up says none did'); }
    const e = J('export-' + m + '.json'); assert.strictEqual(e.export_sound, true, m + ': the export does not match PyTorch');
    const P = J('results-' + m + '-pairs.json').runs; assert.ok(doc.includes(m.startsWith('finecat') ? 'finecat ' + P.fp32.right + ' and ' + P.q8.right : m + ' ' + P.fp32.right + ' and ' + P.q8.right), 'the Set C figures for ' + m); }
  assert.strictEqual(J('results-nli-deberta-v3-xsmall-cases.json').runs.q8.correct_of_8.whole_paragraph.sup, 1, 'the shipped model reads Set A as in trial 2'); }
console.log('entailment.test.js: Sets B and C meet their rules (8 claims, 30 pairs, 10 of each verdict); the checker catches three kinds of broken case; the runner applies the author\'s marks.');
