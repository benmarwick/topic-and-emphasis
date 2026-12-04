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
// the look afterwards at GPT-2 small, distilgpt2 and the Ettin decoders
{
  const r = J('results-surprise-look.json'), crlf = require('crypto').createHash('sha256').update(read('tools/trials/surprise_trial.py').replace(/\r\n/g, '\n')).digest('hex');
  assert.strictEqual(r.surprise_trial_sha256, crlf, 'the look used the trial runner as committed');
  const NAMES = { 'openai-community/gpt2': 'GPT-2 small', 'distilbert/distilgpt2': 'distilgpt2', 'jhu-clsp/ettin-decoder-17m': 'Ettin decoder 17m', 'jhu-clsp/ettin-decoder-32m': 'Ettin decoder 32m', 'jhu-clsp/ettin-decoder-68m': 'Ettin decoder 68m' };
  const b = (n, mk) => n < mk ? '**' + n + '**' : String(n);
  for (const [m, v] of Object.entries(r.each_model)) {
    const t2 = v.on_the_test_sets, P = Math.round(r.by_stage.test.arms[m + '|main'].parameters / 1e6);
    const row = '| ' + NAMES[m] + ' | ' + P + 'M | ' + v.would_have_chosen.split('|').slice(2).join(', ') + ' | ' + b(t2.news2.early, 9) + ' | ' + b(t2.news2.last, 10) + ' | ' + b(t2.news3.early, 9) + ' | ' + b(t2.news3.last, 10) + ' |';
    assert.ok(sec.includes(row), 'the look\'s row for ' + m + ' matches its results file:\n' + row);
    assert.strictEqual(v.would_have_met_the_marks, false);
  }
  const B = r.best_of_any_configuration_on_the_test_sets;
  assert.ok(B.news2.early < 9 && B.news3.early < 9);
  assert.ok(sec.includes('reached ' + B.news2.early + ' of 12 early and ' + B.news2.last + ' last on news2, and ' + B.news3.early + ' early and ' + B.news3.last + ' last on news3'));
}
console.log('surprise_trial24.test.js: the write-up of trial 24, and of the look afterwards, matches the results files');
