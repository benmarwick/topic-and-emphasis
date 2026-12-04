// Trial 25: the write-up's tables say what the results files of the meaning model on equal terms say.
// Run:  node tests/fair_embed_trial25.test.js            (node tests/fair_embed_trial25.test.js --print writes the rows it expects)
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = f => JSON.parse(read(f));
const S1 = J('docs/trials/results-fair-embed-stage1.json'), S2 = J('docs/trials/results-fair-embed-stage2.json');
const base = J(S1.baseline), bold = (s, b) => b ? '**' + s + '**' : String(s), rho = x => x.toFixed(3).replace(/^0/, '');
const rows = [];

// Stage 1: trial 8's nine sets, by rank
const SETS = [['1 twice', '1. A point made twice: planted pairs among the 8 closest'], ['2 denial', '2. A statement and its denial among the 8 closest (fewer is better)'],
  ['3 flow', '3. Fresh starts and front links seen as such'], ['4 outline', '4. The planted point is the sentence nearest the rest'],
  ['5 claim', "5. A claim's two paragraphs are the two nearest"], ['6 source', '6. The nearest source sentence is the one reworded'],
  ['7 rewrite', '7. The faithful rewording is the closer one'], ['8 terms', '8. Two names for one thing among the 10 closest pairs'],
  ['9 people', '9. Rank correlation with five experts, on 100 pairs (BIOSSES)']];
const C = S1.candidates.map(c => Object.assign({}, c, { R: J(c.file) }));
assert.strictEqual(C.length, 8, 'eight candidates were read');
assert.ok(C.every(c => !c.left_out), 'no candidate was left out');
for (const [k, label] of SETS) {
  const v = r => k === '9 people' ? rho(r.sets[k].rank_correlation) : r.sets[k].count;
  rows.push(['', label, k === '9 people' ? '' : base.sets[k].of, v(base), ...C.map(c => v(c.R)), ''].join(' | ').trim().replace(/\|  \|/g, '| |'));
}
rows.push('| No loss | | | ' + C.map(c => c.no_loss ? 'yes' : '**no**').join(' | ') + ' |');
rows.push('| A gain | | | ' + C.map(c => c.gain ? 'yes' : '**no**').join(' | ') + ' |');
rows.push('| Seconds to read 200 sentences | | ' + base.seconds['200_sentences'].toFixed(2) + ' | ' + C.map(c => c.R.seconds['200_sentences'].toFixed(2)).join(' | ') + ' |');
rows.push('| The 8-bit file, MB | | ' + Math.round(base.model.bytes / 1e6) + ' | ' + C.map(c => Math.round(c.q8_bytes / 1e6)).join(' | ') + ' |');
assert.deepStrictEqual(S1.go_on_to_stage_2, C.filter(c => c.no_loss && c.gain).map(c => c.name));
assert.deepStrictEqual(S1.go_on_to_stage_2, ['bge-small-en-v1.5'], 'only bge-small-en-v1.5 went on to stage 2');
// a model whose files list a Dense module was read through its own output (mdbr-leaf-mt)
const mdbr = C.find(c => c.name === 'mdbr-leaf-mt');
assert.strictEqual(mdbr.output, 'sentence_embedding'); assert.strictEqual(mdbr.R.model.pooling, 'sentence_embedding');
assert.ok(C.filter(c => c.name !== 'mdbr-leaf-mt').every(c => c.output === ''));
// the five read in trial 8, and MiniLM, give trial 8's counts again
for (const c of C.filter(c => c.read_in_trial_8)) {
  const O = J('docs/trials/results-embed-' + c.name + '.json');
  assert.strictEqual(O.model.sha256, c.R.model.sha256, c.name + ' is the file trial 8 read');
  for (const [k] of SETS) assert.deepStrictEqual(c.R.sets[k].count ?? c.R.sets[k].rank_correlation, O.sets[k].count ?? O.sets[k].rank_correlation, c.name + ' ' + k);
}
const B8 = J('docs/trials/results-embed-all-MiniLM-L6-v2-one-at-a-time.json');
for (const [k] of SETS) assert.deepStrictEqual(base.sets[k].count ?? base.sets[k].rank_correlation, B8.sets[k].count ?? B8.sets[k].rank_correlation, 'MiniLM ' + k);

// Stage 2: gate 4 with every model's lines chosen the same way
assert.strictEqual(S2.candidates.length, 1);
const s2 = S2.candidates[0], R = J(s2.file), M = R.baseline_minilm;
assert.strictEqual(s2.name, 'bge-small-en-v1.5'); assert.strictEqual(R.judged_against, 'tuned');
const crypto = require('crypto');
assert.strictEqual(S2.fresh_set_sha256, crypto.createHash('sha256').update(read('tools/trials/fair_cases.json').replace(/\r\n/g, '\n')).digest('hex'), 'the fresh set is the one committed');
const LINES = ['MTWICE', 'MPARA', 'MPAIR', 'NLIMIN', 'BAR'], f2 = x => x.toFixed(2);
rows.push('| All-MiniLM-L6-v2, set by hand when the page was built | ' + LINES.map(l => f2(M.shipped_lines[l])).join(' | ') + ' |');
rows.push('| All-MiniLM-L6-v2, chosen by the rule | ' + LINES.map(l => f2(M.lines_if_tuned_by_same_rule[l])).join(' | ') + ' |');
rows.push('| bge-small-en-v1.5, chosen by the rule | ' + LINES.map(l => f2(R.recalibrated_lines[l])).join(' | ') + ' |');
assert.deepStrictEqual(s2.minilm_lines_by_the_same_rule, M.lines_if_tuned_by_same_rule);
const LABEL = {
  MTWICE_shown: '`MTWICE`: Clutter, top 8 a draft (16 restatements; clean halves)', MPARA: '`MPARA`: Source overlap (20 faithful, 20 unrelated)',
  MPAIR: '`MPAIR`: Term tracker (20 same, 20 near)', NLIMIN: '`NLIMIN`: NLI filter (16 contradictions; false contradictions of 80)',
  BAR: '`BAR`: Abstract & ending (8 on-subject, 8 off-subject)' };
function table(judges) {      // judges: [shipped, tuned, q8, gpu], each judged against MiniLM; the base of each is MiniLM
  const [sh, tu, q8, gpu] = judges, out = [];
  const pair = (c, side, mark) => {
    const p = c[side + '_pos'], f = c[side + '_fa'], cl = 'cand_clean_fa' in c ? ' (clean: ' + c[side + '_clean_fa'] + ')' : '';
    if (!mark) return p + ', ' + f + cl;
    return bold(p, c.pos_diff < -1) + ', ' + bold(f, c.fa_diff > 1) + ('cand_clean_fa' in c ? ' (clean: ' + bold(c.cand_clean_fa, c.cand_clean_fa > c.base_clean_fa + 1) + ')' : '');
  };
  for (const k of Object.keys(LABEL)) out.push('| ' + LABEL[k] + ' | ' + pair(sh.by_line[k], 'base') + ' | ' + pair(tu.by_line[k], 'base') + ' | ' + pair(q8.by_line[k], 'cand', true) + ' | ' + pair(gpu.by_line[k], 'cand', true) + ' |');
  const tot = j => j.total_true_positives, fa = j => j.total_false_alarms;
  out.push('| Total across the five lines | ' + tot(sh).minilm + ', ' + fa(sh).minilm + ' | ' + tot(tu).minilm + ', ' + fa(tu).minilm + ' | ' +
    bold(tot(q8).candidate, tot(q8).candidate < tot(q8).minilm) + ', ' + fa(q8).candidate + ' | ' + bold(tot(gpu).candidate, tot(gpu).candidate < tot(gpu).minilm) + ', ' + fa(gpu).candidate + ' |');
  return out;
}
const H = [R.against_minilm_at_shipped_lines.q8_wasm, R.against_minilm_at_tuned_lines.q8_wasm, R.against_minilm_at_tuned_lines.q8_wasm, R.against_minilm_at_tuned_lines.fp16_webgpu];
const F = [R.fresh.against_minilm_at_shipped_lines.q8_wasm, R.fresh.against_minilm_at_tuned_lines.q8_wasm, R.fresh.against_minilm_at_tuned_lines.q8_wasm, R.fresh.against_minilm_at_tuned_lines.fp16_webgpu];
const tH = table(H), tF = table(F);
rows.push(...tH.map(r => r.replace('| `', '| held-out: `').replace('| Total', '| held-out: Total')));
rows.push(...tF.map(r => r.replace('| `', '| fresh: `').replace('| Total', '| fresh: Total')));
// the judgement the plan fixed
assert.strictEqual(s2.held_out_cases.all_lines_pass, true, 'on trial 10\'s held-out cases it meets every mark at 8 bits');
assert.strictEqual(s2.fresh_set.all_lines_pass, false, 'on the fresh set it misses');
assert.strictEqual(s2.webgpu_fp16_within_0_03, false);
assert.strictEqual(s2.passes, false);
assert.strictEqual(S2.decision, 'all-MiniLM-L6-v2 stays: no candidate passed every mark');
const W = R.webgpu_fp16_check;
rows.push('| bge-small-en-v1.5, full precision on WebAssembly (reference) | ' + W.fp32_wasm.map(x => x.toFixed(4)).join(' | ') + ' | 0 |');
rows.push('| bge-small-en-v1.5, 16 bits on WebGPU | ' + W.fp16_webgpu.map(x => '**' + x.toFixed(4) + '**').join(' | ') + ' | **' + W.max_diff_fp16_webgpu_vs_fp32.toFixed(4) + '** |');
rows.push('| All-MiniLM-L6-v2, 16 bits on WebGPU (`MEANREF` ' + W.minilm_fp16_webgpu_for_comparison.MEANREF_in_ui_js.map(x => x.toFixed(4)).join(', ') + ') | ' + W.minilm_fp16_webgpu_for_comparison.fp16_webgpu.map(x => x.toFixed(4)).join(' | ') + ' | ' +
  Math.max(...W.minilm_fp16_webgpu_for_comparison.fp16_webgpu.map((x, i) => Math.abs(x - W.minilm_fp16_webgpu_for_comparison.MEANREF_in_ui_js[i]))).toFixed(4) + ' |');

if (process.argv.includes('--print')) { console.log(rows.join('\n')); process.exit(0); }
const doc = read('docs/trials/RESULTS.md'), sec = doc.slice(doc.indexOf('## 25.'), doc.indexOf('## Not run when the marks were set'));
assert.ok(doc.includes('## 25.') && sec.length > 500, 'trial 25 is written up');
const strip = r => r.replace(/^\| (held-out|fresh): /, '| ');
const held = sec.slice(sec.indexOf("**On trial 10's held-out cases"), sec.indexOf('**On the fresh set')), fresh = sec.slice(sec.indexOf('**On the fresh set'));
assert.ok(held.length > 200 && fresh.length > 200, 'the two tables of stage 2 are under their headings');
for (const r of rows.filter(r => !/^\| (held-out|fresh): /.test(r))) assert.ok(sec.includes(r), 'the write-up has the row:\n' + r);
for (const r of rows.filter(r => /^\| held-out: /.test(r))) assert.ok(held.includes(strip(r)), 'the held-out table has the row:\n' + strip(r));
for (const r of rows.filter(r => /^\| fresh: /.test(r))) assert.ok(fresh.includes(strip(r)), 'the fresh-set table has the row:\n' + strip(r));
assert.ok(sec.includes('**Decision: all-MiniLM-L6-v2 stays.**'));
assert.ok(sec.includes('`sentence_embedding`'), 'the write-up says how mdbr-leaf-mt was read');
for (const c of C.filter(c => !c.read_in_trial_8)) assert.ok(sec.includes(c.source), 'the write-up gives the source and revision of ' + c.name);
console.log('fair_embed_trial25.test.js: the write-up of trial 25 matches the results files of both stages');
