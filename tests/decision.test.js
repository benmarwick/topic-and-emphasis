// Route S of job 9 (docs/decision-model-plan.md): T2 is what its file says, T3 keeps no words of the articles, and the
// runner scores made-up probabilities as it should. No model is run.
// Run:  node tests/decision.test.js
const fs = require('fs'), path = require('path'), assert = require('assert'), cp = require('child_process'), os = require('os');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// T2: checked by rule, 24 cases, 12 each way, every pronoun six times, no sentence of T1
const K = JSON.parse(cp.execFileSync('node', [path.join(ROOT, 'tools/trials/coref_check_cases.js')], { env: Object.assign({}, process.env, { COREF_CASES: 'tools/trials/coref_cases_t2.json' }), encoding: 'utf8' }));
assert.deepStrictEqual(K.problems, [], 'T2 is not what its file says:\n' + K.problems.join('\n'));
const T2 = JSON.parse(read('tools/trials/coref_cases_t2.json')), T1 = JSON.parse(read('tools/trials/coref_cases.json'));
assert.strictEqual(T2.heldout.length, 24); assert.strictEqual(K.heldout.flag_agrees_with_the_page_main_verb, 24);
assert.strictEqual(K.heldout.planted_owner_in_the_subject_before, 12); assert.strictEqual(T2.heldout.filter(c => c.owner_is_previous_subject).length, 12);
for (const p of ['it', 'they', 'he', 'she']) { assert.strictEqual(K.heldout.planted_by_pronoun[p], 6, p);
  const P = T2.heldout.filter(c => { const m = c.mentions[c.planted]; return ({ it: 'it', they: 'they', he: 'he', she: 'she' })[m.text.toLowerCase()] === p; });
  assert.strictEqual(P.filter(c => c.owner_is_previous_subject).length, 3, p + ' planted three times each way'); }
const t1 = new Set([...T1.tuning, ...T1.heldout].flatMap(c => c.sentences)); assert.ok(T2.heldout.every(c => c.sentences.every(s => !t1.has(s))), 'T2 repeats a sentence of T1');
assert.ok(/written by a language model/.test(T2.note) && /frozen before any training/.test(T2.note));

// T3: references only, pinned to a GUM commit, every answer among its options or "none of these"
const T3 = JSON.parse(read('tools/trials/coref_t3_gum_academic.json'));
assert.match(T3.gum_commit, /^[0-9a-f]{40}$/); assert.strictEqual(T3.documents.length, 18); assert.ok(T3.documents.every(d => /^GUM_academic_/.test(d)));
assert.strictEqual(T3.items.length, T3.counts.items); assert.strictEqual(T3.counts.pronoun + T3.counts.pointer, T3.items.length);
for (const it of T3.items) {
  assert.ok(it.options.length >= 1 && it.options.length <= 7, it.id);
  assert.ok(it.answer === null || it.options.some(o => o.eid === it.answer), it.id + ': the answer is not among the options');
  const strings = v => typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : [];
  for (const [k, v] of Object.entries(it)) if (!['id', 'doc', 'kind'].includes(k)) assert.deepStrictEqual(strings(v), [], it.id + ': field ' + k + ' holds text'); }
assert.strictEqual(T3.items.filter(i => i.answer === null).length, T3.counts.answer_none);

// the runner, on made-up probabilities: always right, and always the first letter
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dm-')), run = args => JSON.parse(cp.execFileSync(require('../tools/python_cmd'), [path.join(ROOT, 'tools/trials/decision_trial.py'), ...args], { encoding: 'utf8' }).split('\nwrote')[0]);
// T2 is read without the two cases its second reading set aside: 22 cases, 10 hard, marks 17 and 7 (the shares of 18 of 24 and 8 of 12)
assert.deepStrictEqual(T2.set_aside, ['t2-16', 't2-22']); assert.deepStrictEqual(T1.set_aside, []);
assert.ok(T2.set_aside.every(i => T2.second_reading.cases[i].verdict === 'not settled'));
assert.strictEqual(Object.keys(T1.second_reading.cases).length + Object.keys(T2.second_reading.cases).length, 18, 'the second reading covers every hard case');
for (const [set, n, needed, notNeeded, subj] of [['t1', 12, 9, 4, 6], ['t2', 22, 17, 7, 12]]) {
  const shown = cp.execFileSync(require('../tools/python_cmd'), [path.join(ROOT, 'tools/trials/decision_trial.py'), '--set', set, '--show', '999'], { encoding: 'utf8' });
  const blocks = shown.split('----- ').slice(1).map(b => ({ id: b.split(' answer: ')[0], ans: b.split(' answer: ')[1][0], n: b.split('\n').filter(l => /^[A-H]\. /.test(l)).length }));
  assert.strictEqual(blocks.length, n); assert.ok(blocks.every(b => /\nAnswer:$/.test(shown.split('----- ' + b.id)[1].split('\n-----')[0].trimEnd())), set + ': a prompt does not end with "Answer:"');
  assert.ok(blocks.every(b => b.n >= 3 && shown.includes('. none of these')), set + ': each question offers both of the pair, or more, and "none of these"');
  const perfect = {}, first = {}; for (const b of blocks) { perfect[b.id] = [...Array(b.n)].map((_, k) => 'ABCDEFGH'[k] === b.ans ? 5 : 0); first[b.id] = [...Array(b.n)].map((_, k) => k ? 0 : 1); }
  fs.writeFileSync(path.join(tmp, 'p.json'), JSON.stringify(perfect)); fs.writeFileSync(path.join(tmp, 'f.json'), JSON.stringify(first));
  const P = run(['--set', set, '--backend', 'fake', '--fake', path.join(tmp, 'p.json')]), F = run(['--set', set, '--backend', 'fake', '--fake', path.join(tmp, 'f.json')]);
  assert.strictEqual(P.right, n); assert.strictEqual(P.mark.met, true); assert.strictEqual(P.mark.right_needed, needed); assert.strictEqual(P.mark.where_it_is_not_needed, notNeeded);
  assert.strictEqual(P.rule_subject_of_the_sentence_before.right, subj, set + ': the subject rule is right on every case where the owner is the subject before, and on no other');
  assert.ok(F.right < needed && F.mark.met === false); }
// trial 15: the write-up says what the results files say
{ const doc = read('docs/trials/RESULTS.md'), J = f => JSON.parse(read('docs/trials/' + f)), pc = x => Math.round(100 * x) + '%'   // from the counts, not from the shares the file rounds to three places;
  const has = s => assert.ok(doc.includes(s), 'RESULTS.md does not say “' + s + '”');
  for (const m of ['0.8B', '2B', '4B', '9B']) { const g = ['plain', 'chat', 'prefill'].map(v => J('results-decision-Qwen3.5-' + m + '-gap-dev-' + v + '.json').right), best = Math.max(...g);
    has('| Qwen3.5-' + m + ' | ' + g.map(x => x === best ? '**' + x + '**' : x).join(' | ') + ' |'); }
  for (const [lab, f] of [['Qwen3.5-0.8B, chat (first reading)', 'Qwen3.5-0.8B'], ['Qwen3.5-0.8B, reply begun', 'Qwen3.5-0.8B-prefill'], ['Qwen3.5-2B, reply begun', 'Qwen3.5-2B-prefill'], ['Qwen3.5-4B, chat', 'Qwen3.5-4B'], ['Qwen3.5-9B, plain', 'Qwen3.5-9B']]) {
    const a = J('results-decision-' + f + '-t1.json'), b = J('results-decision-' + f + '-t2.json'), c = J('results-decision-' + f + '-t3.json').by_kind;
    const cells = [a.right, a.where_it_is_not.right, b.right, b.where_it_is_not.right, pc(c.pronoun.right / c.pronoun.items), pc(c.pronoun.right_of_linked / c.pronoun.linked), pc(c.pointer.right / c.pointer.items)];
    const row = '| ' + lab + ' | ' + cells.join(' | ') + ' |', bold = '| **' + lab + '** | ' + cells.map(x => '**' + x + '**').join(' | ') + ' |';
    assert.ok(doc.includes(row) || doc.includes(bold), 'RESULTS.md: the row for ' + lab);
    assert.ok(!a.mark.met && !b.mark.met && !J('results-decision-' + f + '-t3.json').mark.met, lab + ' met a mark, and the write-up says none did'); }
  const n = J('results-decision-Qwen3.5-9B-t3.json').lines_for_silence.find(x => x.line === 0.8); has('it would answer ' + n.shown + " of T3's 301 questions, and " + n.right_of_shown + ' of those'); }
// trial 16: the trained models' rows say what their results files say
{ const doc = read('docs/trials/RESULTS.md'), J = f => JSON.parse(read('docs/trials/' + f)), pc = x => Math.round(100 * x) + '%';
  for (const [lab, f] of [['Qwen3.5-0.8B, trained', '0.8B-all'], ['Qwen3.5-2B, trained', '2B-all']]) {
    const a = J('results-decision-' + f + '-t1.json'), b = J('results-decision-' + f + '-t2.json'), c = J('results-decision-' + f + '-t3.json').by_kind;
    assert.strictEqual(b.items, 22, 'T2 is read without the two cases set aside');
    const cells = [a.right, a.where_it_is_not.right, b.right, b.where_it_is_not.right, pc(c.pronoun.right / c.pronoun.items), pc(c.pronoun.right_of_linked / c.pronoun.linked), pc(c.pointer.right / c.pointer.items)];
    assert.ok(doc.includes('| **' + lab + '** | ' + cells.map(x => '**' + x + '**').join(' | ') + ' |'), 'RESULTS.md: the row for ' + lab); }
  for (const [f, n] of [['0.8B-all', 539], ['2B-all', 555]]) assert.strictEqual(J('train-decision-' + f + '.json').kept.dev_common_right, n);
  const rows = J('results-decision-2B-all-t3.json').rows;
  for (const [line, cell] of [[0.8, '| 0.8 or more | 113 of 177 | 96 (85%) | 83 of 124 | 73 (88%) |'], [0.9, '| 0.9 or more | 84 | 76 (90%) | 64 | 57 (89%) |']]) {
    const f = k => rows.filter(r => r.kind === k && r.p_top >= line), P = f('pronoun'), Q = f('pointer');
    assert.ok(doc.includes(cell) && cell.includes(P.length + '') && cell.includes(P.filter(r => r.right).length + ' (') && cell.includes(Q.length + '') && cell.includes(Q.filter(r => r.right).length + ' ('), 'the silence row at ' + line); } }
// trial 18: trained 4B's row, its record and its line for silence say what their files say
{ const doc = read('docs/trials/RESULTS.md'), J = f => JSON.parse(read('docs/trials/' + f)), pc = x => Math.round(100 * x) + '%';
  const a = J('results-decision-4B-all-bf16-t1.json'), b = J('results-decision-4B-all-bf16-t2.json'), t = J('results-decision-4B-all-bf16-t3.json'), c = t.by_kind;
  assert.strictEqual(b.items, 22);
  const cells = [a.right, a.where_it_is_not.right, b.right, b.where_it_is_not.right, pc(c.pronoun.right / c.pronoun.items), pc(c.pronoun.right_of_linked / c.pronoun.linked), pc(c.pointer.right / c.pointer.items)];
  assert.ok(doc.includes('| **Qwen3.5-4B, trained** | ' + cells.map(x => '**' + x + '**').join(' | ') + ' |'), 'RESULTS.md: the row for trained 4B');
  assert.ok(!a.mark.met && b.mark.met && !t.mark.met, 'trial 18 says T2 met its marks and T1 and T3 did not');
  assert.ok(doc.includes('right on ' + c.pronoun.right_of_linked + ' of the ' + c.pronoun.linked + ' pronouns it links, and the mark needs ' + Math.ceil(0.85 * c.pronoun.linked)));
  const tr = J('train-decision-4B-all-bf16.json'); assert.strictEqual(tr.settings.dtype, 'bfloat16');
  assert.ok(doc.includes('right on ' + tr.checks[0].dev_common_right + ' before training and on ' + tr.kept.dev_common_right + ' (') && doc.includes('update ' + tr.kept.update.toLocaleString('en-US')));
  const rows = t.rows;
  for (const line of [0.8, 0.9]) { const f = k => rows.filter(r => r.kind === k && r.p_top >= line), P = f('pronoun'), Q = f('pointer'), r = x => x.filter(y => y.right).length;
    const cell = '| ' + line + ' or more | ' + P.length + (line === 0.8 ? ' of 177' : '') + ' | ' + r(P) + ' (' + pc(r(P) / P.length) + ') | ' + Q.length + (line === 0.8 ? ' of 124' : '') + ' | ' + r(Q) + ' (' + pc(r(Q) / Q.length) + ') |';
    assert.ok(doc.includes(cell), 'the row for trained 4B at ' + line + ': ' + cell); }
  const s = J('results-silence-4B-all-bf16.json'); assert.strictEqual(s.line, 0.5);
  assert.ok(doc.includes(s.dev_common.right_of_shown + ' of the ' + s.dev_common.shown + ' development questions shown are right') && doc.includes(s.t3.by_kind.pronoun.right_of_linked + ' of ' + s.t3.by_kind.pronoun.shown_and_linked + ' are right'));
  assert.strictEqual(s.t1.hard_cases.shown + s.t2.hard_cases.shown, 16); }
// trial 19: the hold-back rule's table says what its files say, and T3 was not read
{ const doc = read('docs/trials/RESULTS.md'), J = f => JSON.parse(read('docs/trials/' + f)), pc = (a, b) => Math.round(100 * a / b) + '%';
  for (const [lab, f] of [['Qwen3.5-0.8B', '0.8B-all'], ['Qwen3.5-2B', '2B-all'], ['Qwen3.5-4B', '4B-all-bf16']]) {
    const r = J('results-holdback-' + f + '.json'), x = r.dev_gum;
    assert.strictEqual(x.items, 207); assert.strictEqual(r.dev_passes, false); assert.strictEqual(typeof r.t3, 'string', 'T3 is not read when the rule fails at development');
    const row = '| ' + lab + ' | ' + x.held_back + ' of 207 | ' + x.wrong_held_back + ' of ' + x.of_wrong + ' (' + pc(x.wrong_held_back, x.of_wrong) + ') | ' + x.right_held_back + ' of ' + x.of_right + ' (' + pc(x.right_held_back, x.of_right) + ') | ' + x.right_of_shown + ' of ' + x.shown + ' |';
    assert.ok(doc.includes(row), 'RESULTS.md: the hold-back row for ' + lab); } }
console.log('decision.test.js: T2 has 24 checked paragraphs, 12 each way; T3 has ' + T3.items.length + ' questions from GUM\'s academic writing (' + T3.counts.pronoun + ' pronouns, ' + T3.counts.pointer + ' pointers) and keeps no words; the runner scores made-up answers as it should; trial 15 is written up as its results say.');
