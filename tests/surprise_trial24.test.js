// Trial 24: the write-up's table says what the results files of the word-surprise trial say.
// Run:  node tests/surprise_trial24.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = f => JSON.parse(read('docs/trials/' + f));
const doc = read('docs/trials/RESULTS.md'), t = J('results-surprise-test.json'), c = J('results-surprise-choose.json');
const sec = doc.slice(doc.indexOf('## 24.'), doc.indexOf('## Not run when the marks were set'));
assert.ok(sec.length > 500, 'trial 24 is written up');
assert.strictEqual(t.runner_sha256, c.runner_sha256, 'the runner did not change between the stages');
const cfg = c.choice.configuration, arm = cfg.split('|').slice(0, 2).join('|'), mode = cfg.split('|').slice(2).join('|');
assert.ok(sec.includes('`' + cfg + '`'), 'the write-up names the configuration chosen in stage 1');
assert.strictEqual(t.judged.configuration, cfg, 'the test judged the configuration that was chosen');
assert.ok(sec.includes('landed ' + c.choice.its_count.early + ' early and ' + c.choice.its_count.last + ' last, of ' + c.choice.of));
const cell = (n, bold) => (bold ? '**' : '') + n + ' of 12' + (bold ? '**' : '');
for (const set of ['news2', 'news3']) {
  const j = t.judged.by_set[set], b = t.baselines[set], L = b['the last third of the sentence'], N = b['the content words not used before'];
  assert.deepStrictEqual(j.needs, { early: 9, last: 10 }, 'the marks are those of the plan');
  assert.deepStrictEqual(t.counts[arm + '|' + mode][set].early, j.early);
  const row = '| ' + set + ' | at least 9 of 12 | at least 10 of 12 | ' + cell(j.early, j.early < 9) + ' | ' + cell(j.last, j.last < 10) + ' | ' + L.early + ', ' + L.last + ' | ' + N.early + ', ' + N.last + ' |';
  assert.ok(sec.includes(row), 'the table row for ' + set + ' matches the results file:\n' + row);
}
const passes = ['news2', 'news3'].every(s => t.judged.by_set[s].meets);
assert.strictEqual(t.judged.passes, passes);
assert.strictEqual(passes, false, 'the write-up says a fail');
assert.ok(sec.includes('**Decision: a fail.**'));
const best = Math.max(...Object.values(t.counts).flatMap(v => [v.news2.early, v.news3.early]));
assert.ok(best < 9 && sec.includes('reaches ' + best + ' of 12 early on each set'), 'no configuration reached the early mark');
const m = t.most_surprising_word_at_median[arm];
assert.ok(sec.includes('median of ' + m.early.toFixed(2) + ' ') && sec.includes(m.last.toFixed(2) + ' when it is last'));
console.log('surprise_trial24.test.js: the write-up of trial 24 matches the results files');
