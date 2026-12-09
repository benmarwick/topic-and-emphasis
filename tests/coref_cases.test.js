// The constructed cases of job 9 in docs/local-llm-plan.md: every case is what tools/trials/coref_cases.json says it is.
// Run:  node tests/coref_cases.test.js      (no model is run; the cases are checked by rule, with the page's own engine)
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const C = JSON.parse(read('tools/trials/coref_cases.json')), K = require('../tools/trials/coref_check_cases.js');

assert.deepStrictEqual(K.problems, [], 'tools/trials/coref_check_cases.js finds cases that are not what the file says:\n' + K.problems.join('\n'));
assert.strictEqual(C.tuning.length, 4); assert.strictEqual(C.heldout.length, 12);
// the plan's mark is on 12 planted pronouns, and the rule "the subject of the sentence before" is right on exactly half
for (const [set, n] of [['tuning', 4], ['heldout', 12]]) { const t = K[set];
  assert.strictEqual(t.planted, n); assert.strictEqual(t.flag_agrees_with_the_page_main_verb, n);
  assert.strictEqual(t.planted_owner_in_the_subject_before, n / 2); assert.strictEqual(C[set].filter(c => c.owner_is_previous_subject).length, n / 2);
  assert.strictEqual(t.cases_with_a_synonym_and_a_pointer, n); }
assert.deepStrictEqual(K.rule_subject_of_the_sentence_before_on_heldout, { right: 6, of: 12 });
// every kind of pronoun is planted in the held-out set, so no one kind decides the mark
for (const p of ['it', 'they', 'he', 'she']) assert.ok(K.heldout.planted_by_pronoun[p] >= 2, 'fewer than two planted "' + p + '"');
// the ids are unique and the held-out cases are not the tuning cases
const ids = [...C.tuning, ...C.heldout].map(c => c.id); assert.strictEqual(new Set(ids).size, ids.length);
const said = new Set(C.tuning.flatMap(c => c.sentences)); assert.ok(C.heldout.every(c => c.sentences.every(s => !said.has(s))));
assert.ok(/written by a language model/.test(C.note) && /9 of 12/.test(C.note));
// trial 14: the write-up says what the results file says, and F-coref is not in the page
{ const R = JSON.parse(read('docs/trials/results-coref-f-coref.json')), T = JSON.parse(read('docs/trials/results-coref-f-coref-tuning.json')), doc = read('docs/trials/RESULTS.md'), P = R.planted;
  const has = s => assert.ok(doc.includes(s), 'RESULTS.md does not say “' + s + '”');
  assert.strictEqual(R.set, 'heldout'); assert.strictEqual(R.model, 'biu-nlp/f-coref'); assert.strictEqual(P.of, 12); assert.strictEqual(R.mark.met, P.right >= 9);
    has('F-coref 1 of 4 right, 1 linked to both, 2 to neither'); assert.deepStrictEqual([T.planted.right, T.planted.merged, T.planted.unlinked], [1, 1, 2]);
  // the clusters in the repository give these counts again
  const run = require('child_process').execFileSync(require('../tools/python_cmd'), [path.join(ROOT, 'tools/trials/coref_trial.py'), '--predictions', path.join(ROOT, 'docs/trials/coref-clusters-f-coref-heldout.json'), '--set', 'heldout'], { encoding: 'utf8' });
  assert.ok(run.includes('"right": ' + P.right + ',') && run.includes('"wrong": ' + P.wrong + ','), 'coref_trial.py does not give the results file again from the clusters');
  assert.ok(!/fastcoref|f-coref|lingmess/i.test(read('src/ui.js') + read('src/engine.js')), 'F-coref or LingMess is in the page'); }
// trial 14, LingMess beside F-coref: the table's columns and the rows of the other links
{ const doc = read('docs/trials/RESULTS.md'), J = f => JSON.parse(read('docs/trials/' + f)), F = J('results-coref-f-coref.json'), L = J('results-coref-lingmess.json'), FT = J('results-coref-f-coref-tuning.json'), LT = J('results-coref-lingmess-tuning.json');
  const has = s => assert.ok(doc.includes(s), 'RESULTS.md does not say “' + s + '”'); assert.strictEqual(L.model, 'biu-nlp/lingmess-coref'); assert.strictEqual(L.mark.met, L.planted.right >= 9);
  has('| linked to the owner | **' + F.planted.right + '** | **' + L.planted.right + '** | 6 |'); has('| linked to the other one | ' + F.planted.wrong + ' | ' + L.planted.wrong + ' | 6 |');
  has('| linked to both | ' + F.planted.merged + ' | ' + L.planted.merged + ' | 0 |'); has('| linked to neither | ' + F.planted.unlinked + ' | ' + L.planted.unlinked + ' | 0 |');
  has('| where the owner is in the subject before | ' + F.planted_where_the_owner_is_the_subject_before.right + ' of 6 | ' + L.planted_where_the_owner_is_the_subject_before.right + ' of 6 | 6 of 6 |');
  has('| where the other one is | **' + F.planted_where_it_is_not.right + ' of 6** | **' + L.planted_where_it_is_not.right + ' of 6** | 0 of 6 |');
  has('| sided with whoever is in the subject before | ' + F.planted_put_with_the_entity_named_in_the_subject_before.n + ' of 12 | ' + L.planted_put_with_the_entity_named_in_the_subject_before.n + ' of 12 | 12 of 12 |');
  const c = (R, k) => R.other_mentions_with_their_first_naming[k].with_first_naming + ' of ' + R.other_mentions_with_their_first_naming[k].mentions;
  for (const [k, w] of [['repeat', 'repeats a word of it'], ['pointer', 'a pointer'], ['synonym', 'a synonym, sharing no stem'], ['pronoun', 'another pronoun']])
    assert.ok(doc.split('\n').some(l => l.startsWith('| ' + w) && l.endsWith('| ' + [c(F, k), c(FT, k), c(L, k), c(LT, k)].join(' | ') + ' |')), 'RESULTS.md: the row for ' + k);
  has('LingMess 2 of 4 right, 1 wrong, 1 linked to both'); assert.deepStrictEqual([LT.planted.right, LT.planted.wrong, LT.planted.merged], [2, 1, 1]);
  const run = require('child_process').execFileSync(require('../tools/python_cmd'), [path.join(ROOT, 'tools/trials/coref_trial.py'), '--predictions', path.join(ROOT, 'docs/trials/coref-clusters-lingmess-heldout.json'), '--set', 'heldout'], { encoding: 'utf8' });
  assert.ok(run.includes('"right": ' + L.planted.right + ',') && run.includes('"wrong": ' + L.planted.wrong + ','), 'coref_trial.py does not give the LingMess results again from its clusters'); }
console.log('coref_cases.test.js: ' + C.heldout.length + ' held-out and ' + C.tuning.length + ' tuning paragraphs for job 9; every mention is where the key puts it, and the subject of the sentence before owns half of the planted pronouns; trial 14 is written up as its results say.');
