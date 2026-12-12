// Trial 26: the write-up's table says what the results file of the late-interaction model says.
// Run:  node tests/colbert_trial26.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const R = JSON.parse(read('docs/trials/results-colbert-mxbai-edge-17m.json')), md = read('docs/trials/RESULTS.md');
const sec = md.slice(md.indexOf('## 26.'), md.indexOf('## Not run when the marks were set'));
assert.ok(sec.length > 100, 'trial 26 is written up');
const cols = [R.runs.minilm.second_set, R.runs['colbert-alone'].first_set, R.runs['colbert-alone'].second_set, R.runs['colbert-context'].second_set];
const of = (x, k, m) => x[k] + ' of ' + x.could_be_measured[m], miss = (s, b) => b ? '**' + s + '**' : s;
const rows = [
  ['late links marked as late', 'at least 5 of 7', cols.map((x, i) => miss(of(x, 'late_marked_late', 'late'), i === 2 && x.late_marked_late < 5))],
  ['front links wrongly marked as late', 'at most 1 of 7', cols.map(x => of(x, 'front_marked_late', 'front'))],
  ['unrelated sentences marked as late', '', cols.map(x => of(x, 'unrelated_marked_late', 'none'))],
  ['front links seen as linked', '', cols.map(x => of(x, 'front_seen_as_linked', 'front'))],
  ['unrelated sentences seen as a fresh start', 'at least 5 of 6', cols.map(x => of(x, 'unrelated_marked_as_a_fresh_start', 'none'))]];
for (const [label, mark, v] of rows) {
  const line = ('| ' + label + ' | ' + mark + ' | ' + v.join(' | ') + ' |').replace('|  |', '| |');
  assert.ok(sec.includes(line), 'the table has: ' + line);
}
const mg = [R.runs.minilm.margin, R.runs['colbert-alone'].margin, R.runs['colbert-alone'].margin, R.runs['colbert-context'].margin].map(m => m.toFixed(2));
assert.ok(sec.includes('| the margin, chosen on the first set | | ' + mg.join(' | ') + ' |'), 'the margins');
assert.strictEqual(R.judged, 'colbert-alone', 'the reading on its own was judged');
assert.ok(sec.includes(R.revision.slice(0, 7)), 'the revision is named');
// the script reads the cases as the page does: MiniLM gives trial 1's counts on the second set
const m = R.runs.minilm.second_set;
assert.deepStrictEqual([m.late_marked_late, m.front_marked_late, m.unrelated_marked_as_a_fresh_start, m.front_seen_as_linked], [1, 1, 3, 6]);
console.log('trial 26: the write-up matches its results file');
