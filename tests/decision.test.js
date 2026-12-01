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
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dm-')), run = args => JSON.parse(cp.execFileSync('python3', [path.join(ROOT, 'tools/trials/decision_trial.py'), ...args], { encoding: 'utf8' }).split('\nwrote')[0]);
for (const [set, n, needed, notNeeded] of [['t1', 12, 9, 4], ['t2', 24, 18, 8]]) {
  const shown = cp.execFileSync('python3', [path.join(ROOT, 'tools/trials/decision_trial.py'), '--set', set, '--show', '999'], { encoding: 'utf8' });
  const blocks = shown.split('----- ').slice(1).map(b => ({ id: b.split(' answer: ')[0], ans: b.split(' answer: ')[1][0], n: b.split('\n').filter(l => /^[A-H]\. /.test(l)).length }));
  assert.strictEqual(blocks.length, n); assert.ok(blocks.every(b => /\nAnswer:$/.test(shown.split('----- ' + b.id)[1].split('\n-----')[0].trimEnd())), set + ': a prompt does not end with "Answer:"');
  assert.ok(blocks.every(b => b.n >= 3 && shown.includes('. none of these')), set + ': each question offers both of the pair, or more, and "none of these"');
  const perfect = {}, first = {}; for (const b of blocks) { perfect[b.id] = [...Array(b.n)].map((_, k) => 'ABCDEFGH'[k] === b.ans ? 5 : 0); first[b.id] = [...Array(b.n)].map((_, k) => k ? 0 : 1); }
  fs.writeFileSync(path.join(tmp, 'p.json'), JSON.stringify(perfect)); fs.writeFileSync(path.join(tmp, 'f.json'), JSON.stringify(first));
  const P = run(['--set', set, '--backend', 'fake', '--fake', path.join(tmp, 'p.json')]), F = run(['--set', set, '--backend', 'fake', '--fake', path.join(tmp, 'f.json')]);
  assert.strictEqual(P.right, n); assert.strictEqual(P.mark.met, true); assert.strictEqual(P.mark.right_needed, needed); assert.strictEqual(P.mark.where_it_is_not_needed, notNeeded);
  assert.strictEqual(P.rule_subject_of_the_sentence_before.right, n / 2, set + ': the subject rule is right on half by design');
  assert.ok(F.right < needed && F.mark.met === false); }
console.log('decision.test.js: T2 has 24 checked paragraphs, 12 each way; T3 has ' + T3.items.length + ' questions from GUM\'s academic writing (' + T3.counts.pronoun + ' pronouns, ' + T3.counts.pointer + ' pointers) and keeps no words; the runner scores made-up answers as it should.');
