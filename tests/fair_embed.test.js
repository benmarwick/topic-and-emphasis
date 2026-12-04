// The meaning model on equal terms (docs/embedding-fair-trial-plan.md): the fresh set, once written, meets its rules; the plan
// states its marks; and the gate 4 harness keeps trial 10's behaviour unless asked otherwise.
// Run:  node tests/fair_embed.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let said = 'the fresh set is not written yet';
if (fs.existsSync(path.join(ROOT, 'tools/trials/fair_cases.json'))) {
  const chk = require('../tools/trials/fair_cases_check.js');
  assert.deepStrictEqual(chk.problems, [], 'fair_cases.json fails its check:\n' + chk.problems.join('\n'));
  assert.strictEqual(chk.subjects, 4); assert.strictEqual(chk.drafts, 2);
  said = 'the fresh set meets its rules';
}
const plan = read('docs/embedding-fair-trial-plan.md');
for (const t of ['at most one fewer true item', 'at most one more false alarm', 'within 0.03', 'MiniLM\'s lines are chosen by the same rule', 'no more than one item below MiniLM'])
  assert.ok(plan.includes(t), 'the plan states: ' + t);
const st = read('tools/trials/scale_trial.py');
assert.ok(/'--against', default='shipped'/.test(st), 'scale_trial.py judges against the shipped lines unless asked, as in trial 10');
assert.ok(/'--fresh', default=''/.test(st), 'scale_trial.py reads no fresh set unless asked');
assert.ok(st.includes("'against_minilm_at_shipped_lines': {\n        'q8_wasm': q8_judge,"), 'trial 10\'s judgement is still written under its own key');
const fe = read('tools/trials/fair_embed_trial.py');
assert.ok(fe.includes("MAX_BYTES = 60_000_000") && fe.includes("'--against', 'tuned'") && fe.includes("'--fresh', 'tools/trials/fair_cases.json'"));
console.log('fair_embed.test.js: ' + said + '; the plan states its marks; scale_trial.py keeps trial 10\'s behaviour by default.');
