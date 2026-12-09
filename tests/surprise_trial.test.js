// The trial of word surprise (docs/surprise-model-plan.md): its arithmetic passes its self-test, and news3, once written, meets its rules.
// Run:  node tests/surprise_trial.test.js
const fs = require('fs'), path = require('path'), assert = require('assert'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const out = execFileSync(require('../tools/python_cmd'), [path.join(ROOT, 'tools/trials/surprise_trial.py'), '--self-test'], { encoding: 'utf8' });
assert.ok(/self-test passed/.test(out), 'the runner\'s self-test did not pass');
const L = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/trials/llm_cases.json'), 'utf8'));
let said = 'news3 is not written yet';
if (L.news3) {
  delete require.cache[require.resolve('../tools/trials/news3_check.js')];
  const chk = require('../tools/trials/news3_check.js');
  assert.deepStrictEqual(chk.problems, [], 'news3 fails its check:\n' + chk.problems.join('\n'));
  assert.strictEqual(chk.passages, 12);
  said = 'news3 meets its rules';
}
const plan = fs.readFileSync(path.join(ROOT, 'docs/surprise-model-plan.md'), 'utf8');
assert.ok(plan.includes('at least 9 of 12') && plan.includes('at least 10 of 12'), 'the plan states the marks of job 1');
console.log('surprise_trial.test.js: the self-test of the runner passed, and ' + said + '.');
