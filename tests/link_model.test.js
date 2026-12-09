// The link model's data (docs/link-model-plan.md): the six kinds of join are sorted as the plan says, on a made-up
// document; H1 keeps no words of GUM; and the plan's table and marks are the counts H1 holds. No model is run.
// Run:  node tests/link_model.test.js
const fs = require('fs'), path = require('path'), assert = require('assert'), cp = require('child_process'), os = require('os');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// a made-up GUM document of one paragraph, one sentence for each kind after the first
const S = [
  [['The', 'DT', 'det', ''], ['council', 'NN', 'nsubj', '(organization-1)'], ['approved', 'VVD', 'root', ''], ['the', 'DT', 'det', '(abstract-2'], ['budget', 'NN', 'obj', 'abstract-2)'], ['.', 'SENT', 'punct', '']],
  [['The', 'DT', 'det', '(organization-1'], ['board', 'NN', 'nsubj', 'organization-1)'], ['then', 'RB', 'advmod', ''], ['cut', 'VVD', 'root', ''], ['it', 'PP', 'obj', '(abstract-2)'], ['.', 'SENT', 'punct', '']],  // 3 other words
  [['Rain', 'NN', 'nsubj', '(event-3)'], ['fell', 'VVD', 'root', ''], ['.', 'SENT', 'punct', '']],                                                                                // 6 no link
  [['The', 'DT', 'det', '(event-3'], ['rain', 'NN', 'nsubj', 'event-3)'], ['stopped', 'VVD', 'root', ''], ['.', 'SENT', 'punct', '']],                                             // 1 shares a stem
  [['It', 'PP', 'nsubj', '(event-3)'], ['then', 'RB', 'advmod', ''], ['ended', 'VVD', 'root', ''], ['.', 'SENT', 'punct', '']],                                                      // 2 no content word
  [['Yesterday', 'NN', 'obl', '(time-4)'], ['it', 'PP', 'nsubj', '(event-3)'], ['eased', 'VVD', 'root', ''], ['.', 'SENT', 'punct', '']],                                         // 4 pronoun only
  [['Officials', 'NNS', 'nsubj', '(person-5)'], ['praised', 'VVD', 'root', ''], ['the', 'DT', 'det', '(event-3'], ['rain', 'NN', 'obj', 'event-3)'], ['.', 'SENT', 'punct', '']],   // 5 late
];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'link-')); fs.mkdirSync(path.join(tmp, 'xml')); fs.mkdirSync(path.join(tmp, 'coref/gum/conll'), { recursive: true });
let xml = '<text id="GUM_academic_made" partition="test" type="academic">\n<p>\n', conll = '# begin document GUM_academic_made\n', n = 0;
for (const s of S) { xml += '<s>\n'; for (const [w, pos, rel, e] of s) { xml += [w, pos, w.toLowerCase(), '_', '_', rel, '_'].join('\t') + '\n'; conll += [n++, w, e || '_'].join('\t') + '\n'; } xml += '</s>\n'; }
xml += '</p>\n</text>\n'; fs.writeFileSync(path.join(tmp, 'xml/GUM_academic_made.xml'), xml); fs.writeFileSync(path.join(tmp, 'coref/gum/conll/GUM_academic_made.conll'), conll + '# end document\n');
const py = 'import sys, json; sys.path.insert(0, sys.argv[1]); import link_pairs as L\nT, M, S = L.read_doc(sys.argv[2], "GUM_academic_made")\nprint(json.dumps([j["kind"] for j in L.joins(T, S)]))';
const kinds = JSON.parse(cp.execFileSync(require('../tools/python_cmd'), ['-c', py, path.join(ROOT, 'tools/trials'), tmp], { encoding: 'utf8' }));
assert.deepStrictEqual(kinds, [3, 6, 1, 2, 4, 5], 'the six kinds of join, on the made-up document');
const h1 = cp.execFileSync(require('../tools/python_cmd'), [path.join(ROOT, 'tools/trials/link_pairs.py'), 'h1', '--gum', tmp, '--out', path.join(tmp, 'h1.json')], { encoding: 'utf8' });
assert.strictEqual(JSON.parse(fs.readFileSync(path.join(tmp, 'h1.json'), 'utf8')).items.length, 6, 'h1 reads every join of the academic documents');

// H1: GUM's academic documents, at the pinned commit, with no words
const H = JSON.parse(read('tools/trials/link_h1_gum_academic.json'));
assert.strictEqual(H.gum_commit, '1d999e5a0327ecb83015007774f6a9be23ecbc41'); assert.strictEqual(H.documents.length, 18);
assert.ok(H.documents.every(d => d.startsWith('GUM_academic_')));
assert.ok(H.items.every(it => Object.keys(it).sort().join() === 'doc,kind,sentence' && H.documents.includes(it.doc) && Number.isInteger(it.sentence) && it.kind >= 1 && it.kind <= 6), 'H1 holds names, numbers and kinds only');
const c = k => H.items.filter(it => it.kind === k).length;
assert.deepStrictEqual(Object.fromEntries(Object.entries(H.kinds).map(([k, v]) => [v, c(+k)])), H.counts);

// the plan says what H1 holds
const plan = read('docs/link-model-plan.md');
assert.ok(plan.includes('| academic | all | ' + [1, 2, 3, 4, 5, 6].map(c).join(' | ') + ' |'), 'the plan\'s row for the academic documents');
assert.ok(plan.includes('there are ' + H.items.length + ' joins') && plan.includes(c(3) + ' of them open by naming') && plan.includes(c(6) + ' are fresh starts'));
for (const k of [3, 6, 1]) assert.ok(plan.includes('of ' + c(k) + ' ('), 'the mark on kind ' + k);

// the copy of the page's rule gives the page's own kinds, on the page's own vectors, for trial 1's pairs
const par = JSON.parse(cp.execFileSync(require('../tools/python_cmd'), [path.join(ROOT, 'tools/trials/link_trial.py'), '--set', 'parity', '--backend', 'vectors', '--vectors', path.join(ROOT, 'tools/trials/link_parity_vectors.json')], { encoding: 'utf8' }));
assert.strictEqual(par.passes, true, 'the Python copy of the page\'s rule differs from the page: ' + JSON.stringify(par.differ));
assert.ok(plan.includes('gives the page\'s kind for all ' + par.joins + ' joins'), 'the plan states the parity check');
// the marks the author set are the ones the reader applies
const m = JSON.parse(cp.execFileSync(require('../tools/python_cmd'), ['-c', 'import sys, json; sys.path.insert(0, sys.argv[1]); import link_trial as T; print(json.dumps(T.MARKS))', path.join(ROOT, 'tools/trials')], { encoding: 'utf8' }));
assert.deepStrictEqual(m, { kind3_gain_at_least: 6, kind6_loss_at_most: 4, kind1_loss_at_most: 5, set3_below_shipped_at_most: 1 });
assert.ok(plan.includes('At least 6 more than the start model') && plan.includes('No more than 4 fewer than the start model') && plan.includes('No more than 5 more than the start model') && plan.includes('No more than one below the shipped model\'s 18'));
assert.ok(!fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8').split('\n').every(l => l.trim() !== 'model/trial/'), 'the pairs, which hold GUM\'s words, are kept out of git');
// trial 20: the write-up's tables say what the training records and results files say
{ const doc = read('docs/trials/RESULTS.md'), J = f => JSON.parse(read('docs/trials/' + f));
  for (const n of ['L1', 'L2']) { const t = J('train-link-' + n + '.json'), k = t.checks.find(c => c.pass === t.kept.pass), s0 = t.checks[0];
    assert.strictEqual(t.stop_rule.met, n === 'L2');
    assert.ok(doc.includes('| ' + n + ', best pass | ' + k.kind3_right + ' | ' + k.kind6_right + ' | ' + (k.kind3_right + k.kind6_right) + ' |'), 'the dev row for ' + n);
    assert.ok(doc.includes('| Start model | ' + s0.kind3_right + ' | ' + s0.kind6_right + ' | ' + (s0.kind3_right + s0.kind6_right) + ' |')); }
  const row = x => [x['3'].right, x['6'].right, x['1'].read_as_fresh_start, x['5'].read_as_fresh_start, x['3'].grid_close, x['6'].grid_close];
  const a = J('results-link-start-h1.json'), b = J('results-link-L2-h1.json');
  assert.ok(doc.includes('| Start model | ' + row(a.by_kind).join(' | ') + ' |'), 'the H1 row for the start model');
  assert.ok(doc.includes('| L2 | ' + row(b.by_kind).map(v => '**' + v + '**').join(' | ') + ' |'), 'the H1 row for L2');
  const mk = JSON.parse(cp.execFileSync(require('../tools/python_cmd'), [path.join(ROOT, 'tools/trials/link_trial.py'), '--marks', path.join(ROOT, 'docs/trials/results-link-start-h1.json'), path.join(ROOT, 'docs/trials/results-link-L2-h1.json')], { encoding: 'utf8' }));
  assert.strictEqual(mk.met, false); assert.strictEqual(mk.kind3_met, false);
  assert.ok(doc.includes('| Mark | at least ' + (a.by_kind['3'].right + 6) + ' | at least ' + (a.by_kind['6'].right - 4) + ' | no more than ' + (a.by_kind['1'].read_as_fresh_start + 5) + ' |'));
  let changed = 0, cold = 0; a.rows.forEach((r, i) => { const q = b.rows[i]; assert.strictEqual(r.doc + r.sentence, q.doc + q.sentence); if (r.page !== q.page) changed++; if ((r.page === 'cold') !== (q.page === 'cold')) cold++; });
  assert.ok(doc.includes('Of 433 joins, ' + changed + ' were read as a different kind') && doc.includes('changed for ' + cold + ' of them')); }
console.log('link_model.test.js: the six kinds are sorted as the plan says; H1 holds ' + H.items.length + ' joins of GUM\'s 18 academic documents and no words; the plan\'s counts are H1\'s; the copy of the page\'s rule gives the page\'s kinds on all ' + par.joins + ' joins of trial 1; the marks are the author\'s.');
