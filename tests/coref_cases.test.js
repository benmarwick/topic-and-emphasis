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
console.log('coref_cases.test.js: ' + C.heldout.length + ' held-out and ' + C.tuning.length + ' tuning paragraphs for job 9; every mention is where the key puts it, and the subject of the sentence before owns half of the planted pronouns.');
