// The revision receipt pairs each sentence of the starting text with what stands for it now.
// Run:  node tests/receipt.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const j = f => JSON.stringify(read(f).split(/\s+/).join(' '));
const E = new Function('const NGSL_RAW=' + j('src/ngsl.txt') + ';const NAWL_RAW=' + j('src/nawl.txt') + ';' + read('src/engine.js') + ';return E;')();
const ui = read('src/ui.js'), cut = (a, b) => { const i = ui.indexOf(a), k = ui.indexOf(b, i); assert.ok(i >= 0 && k > i, a); return ui.slice(i, k); };
const run = (was, now) => {
  const X = t => { const A = E.analyze(t, {}); A.findings.forEach(f => { f.dis = false; }); return A; }, state = { base: was, raw: now, A0: X(was), A: X(now) };
  const f = new Function('E', 'state', 'const active=f=>!f.dis;function baseline(){}\n' + cut('const nsig=', 'function stems(') + '\n' + cut('function stems(', 'const KEEP=') + 'const KEEP=0.4;\n' + cut('function toks(', 'function docDiff(') + cut('function pairSentences(', 'function receipt(') + cut('function rewroteSet(', '/* The buried verbs view') + ';return {L:ledger(),rw:[...rewroteSet()]};')(E, state);
  const L = f.L; return { rew: L.rew, cut: L.cut, added: L.added, moved: L.moved, fresh: L.fresh, res: L.res, cutN: L.cutN, now: f.rw.map(i => state.A.sents[i].text.trim()) };
};
const S = ['The survey ended in May.', 'A decision was made.', 'The investigation of the failure was carried out by the team.', 'The team measured the wall.', 'The builders removed the old wiring.'];
const T = a => a.join(' '), swap = (i, ...t) => T(S.flatMap((s, k) => k === i ? t : [s]));
const is = (name, now, want) => { const r = run(T(S), now); for (const k in want) assert.deepStrictEqual(r[k], want[k], name + ', ' + k + ': ' + JSON.stringify(r)); };
is('untouched', T(S), { rew: 0, cut: 0, added: 0, moved: 0, res: 0, cutN: 0, fresh: 0, now: [] });
// the fault this test was written for: "The" tied a new sentence to the untouched one after it, which was then counted as rewritten
is('a new sentence', swap(3, S[3], 'The mayor visited the site.'), { rew: 0, cut: 0, added: 1, moved: 0, now: [] });
is('a new sentence at the start', 'The mayor visited the site. ' + T(S), { rew: 0, cut: 0, added: 1, now: [] });
is('a new sentence at the end', T(S) + ' The mayor visited the site.', { rew: 0, cut: 0, added: 1, now: [] });
is('a rewrite', swap(2, 'The team investigated the failure.'), { rew: 1, cut: 0, added: 0, moved: 0, now: ['The team investigated the failure.'] });
is('a rewrite with a new sentence beside it', swap(2, 'The mayor visited the site.', 'The team investigated the failure.'), { rew: 1, cut: 0, added: 1, now: ['The team investigated the failure.'] });
is('one sentence made two', swap(2, 'The sensor failed.', 'The team investigated the failure.'), { rew: 1, cut: 0, added: 0, now: ['The sensor failed.', 'The team investigated the failure.'] });
is('two sentences made one', T([S[0], S[1], S[2], 'The team measured the wall, and the builders removed the old wiring.']), { rew: 2, cut: 0, added: 0 });
is('a deleted sentence', T(S.filter((_, k) => k !== 3)), { rew: 0, cut: 1, added: 0, moved: 0, now: [] });
is('a moved sentence', T([S[0], S[1], S[2], S[4], S[3]]), { rew: 0, cut: 0, added: 0, moved: 1, now: [] });
// replaced outright: cut and added in the receipt, which earns nothing; the buried verbs view still counts it as the writer's own
is('a sentence replaced outright', swap(3, 'Rain soaked every brick.'), { rew: 0, cut: 1, added: 1, now: ['Rain soaked every brick.'] });
// deleting earns nothing: the notes of a cut sentence go with it and are not resolved
{ const r = run(T(S), swap(2)); assert.strictEqual(r.res, 0); assert.ok(r.cutN > 0); }
// the same sentence twice
assert.deepStrictEqual((r => [r.rew, r.cut, r.added, r.moved])(run('It rained. The team dug. It rained.', 'It rained. The team dug.')), [0, 1, 0, 0]);
assert.ok(/' · moved: '\+L\.moved/.test(ui), 'the receipt says how many sentences moved');
console.log('revision receipt: checks passed');
