// Beside other writing: the counts made the way a published table makes them, the table of percentiles, and what the lines must never do.
// Run:  node tests/ranges.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const j = f => JSON.stringify(read(f).split(/\s+/).join(' '));
const E = new Function('const NGSL_RAW=' + j('src/ngsl.txt') + ';const NAWL_RAW=' + j('src/nawl.txt') + ';' + read('src/engine.js') + ';return E;')();
const ui = read('src/ui.js'), c = t => E.rates(t).counts;

// 1 each count, on sentences where the answer is plain
const CASES = [
  ['The samples were collected in May and were quickly frozen.', { passive: 2, bemain: 0 }],
  ['The result is clear, and the reason is a simple one.', { passive: 0, bemain: 2 }],
  ['The team is working on it.', { bemain: 0, passive: 0, it: 1, prep: 1 }],
  ['The evaluation of the implementation showed an improvement in the quality of the city.', { nominal: 3, prep: 3 }],   // "quality" and "city" only look like one
  ['We want to go to the lab with them.', { prep: 2, fp: 1 }],                                                          // "to go" is not a preposition
  ['It may be that the effect could, or might, appear later; it seems small.', { modal: 3, seem: 2, it: 2 }],
  ['There are three reasons, and there remains one doubt. They went there.', { there: 2 }],
  ['The effect was very large and almost entirely new; it was only slightly weaker.', { amp: 2, down: 3 }],
  ['However, the rate fell. For example, it halved. Thus the claim holds; in contrast, costs rose.', { conj: 4 }],
  ['I think our method helps us, and we tested it ourselves.', { fp: 5 }],
  ['The results cannot be explained (e.g. by chance).', { passive: 1, modal: 1 }]];
for (const [t, want] of CASES) { const got = c(t); for (const k of Object.keys(want)) assert.strictEqual(got[k], want[k], k + ' in “' + t + '”: ' + got[k] + ', not ' + want[k]); }

// 2 rates are per 1,000 words, with punctuation and citation brackets not counted as words
{ const r = E.rates('The data were collected, cleaned and stored.'); assert.strictEqual(r.n, 7); assert.ok(Math.abs(r.v.passive - 1000 / 7) < 1e-9); }
assert.strictEqual(E.rates('').n, 0); assert.strictEqual(E.rates('').v.passive, null);
// word variety needs 100 words, and is the mean share of different words in every run of 100
assert.strictEqual(E.rates('one two three').v.mattr, null);
{ const w = []; for (let i = 0; i < 150; i++) w.push('w' + String.fromCharCode(97 + i % 26) + String.fromCharCode(97 + (i % 50 - i % 26 + 26) % 26)); const m = E.rates(w.join(' ')).v.mattr; assert.ok(m > 0.3 && m <= 1, 'mattr ' + m); }
assert.ok(Math.abs(E.rates(Array(120).fill('same').join(' ')).v.mattr - 0.01) < 1e-9);
assert.ok(Math.abs(E.rates('cat dog bird').v.wlen - 10 / 3) < 1e-9);

// 3 the table: percentiles only, in order, for every count the page draws
const R = JSON.parse(read('data/norms/ranges.json')), M = R.micusp, KEYS = ['passive', 'nominal', 'bemain', 'prep', 'modal', 'down', 'amp', 'seem', 'conj', 'it', 'there', 'fp', 'mattr', 'wlen'];
assert.strictEqual(M.n, 828); assert.strictEqual(Object.keys(M.groups).length, 20);
assert.strictEqual(M.groups.UG.n + M.groups.GR.n, 828);
assert.strictEqual(Object.keys(M.groups).slice(3).reduce((a, k) => a + M.groups[k].n, 0), 828);
for (const [g, G] of Object.entries(M.groups)) { assert.ok(G.name && G.n >= 10, g); for (const k of KEYS) { const q = G.f[k]; assert.ok(Array.isArray(q) && q.length === 5 && q.every((x, i) => typeof x === 'number' && (!i || x >= q[i - 1])), g + ' ' + k + ': ' + q); } }
for (const k of ['fre', 'wps']) { const q = R.abstracts[k]; assert.ok(q.length === 5 && q.every((x, i) => !i || x >= q[i - 1]), k); }
assert.ok(R.abstracts.n > 200000);
// no text of any paper: the file is numbers and the names of groups
assert.ok(fs.statSync(path.join(ROOT, 'data/norms/ranges.json')).size < 16000 && !/[a-z]{4,} [a-z]{4,} [a-z]{4,} [a-z]{4,}/.test(read('data/norms/ranges.json')), 'the table holds running text');

// 4 every count that is drawn was checked against the table, and passed
for (const k of KEYS) { const v = M.valid[k]; assert.ok(v && v.n >= 150 && v.r >= 0.92 && Math.abs(v.ratio - 1) <= 0.05, k + ': ' + JSON.stringify(v)); }
// and the page draws no count that was not checked
{ const m = /const RG_M=\{([\s\S]*?)\};\nconst RG_GROUPS/.exec(ui); assert.ok(m, 'RG_M not found'); const drawn = [...m[1].matchAll(/^ ([a-z]+):\[/gm)].map(x => x[1]).sort(); assert.deepStrictEqual(drawn, KEYS.slice().sort()); }

// 5 the lines are counts: making them leaves the notes as they were
{ const T = 'The data were collected in 2019 by the team. There is a strong possibility that the implementation of the evaluation of the policy on the perception of risk in the population was affected. We think it may matter. However, the staff retention rate improvement plan failed.';
  const A = E.analyze(T, {}), before = JSON.stringify(A.findings.map(f => [f.lens, f.title, f.s])); E.rates(T);
  assert.strictEqual(JSON.stringify(E.analyze(T, {}).findings.map(f => [f.lens, f.title, f.s])), before);
  assert.ok(A.sents.some(s => s.nnMax >= 4), 'the longest run of nouns is not recorded'); }
{ const blk = ui.slice(ui.indexOf('/* ---------- beside other writing'), ui.indexOf('\nfunction extraHTML(){'));
  assert.ok(blk.length > 3000 && !/\badd\(|findings\.push|dismissed|receipt\(/.test(blk), 'the block touches notes or the receipt');
  assert.ok(/It is not a target/.test(blk) && /swordwd/.test(blk) && /ste100/.test(blk) && /micusp/.test(blk), 'a caution or a source is missing'); }
// the sources are in the list, and none has an invented DOI
for (const k of ['swordwd', 'micusp', 'biber88', 'pseudobiber', 'mdabiber', 'ste100']) assert.ok(new RegExp("\\['" + k + "','").test(ui), 'no source ' + k);
assert.ok(/\['swordwd','[^\n]*','','https:\/\/writersdiet\.com\/'\]/.test(ui) && /\['biber88','[^\n]*','10\.1017\/CBO9780511621024',''\]/.test(ui));

// 6 the corpus itself is not in the repository
(function walk(d) { for (const f of fs.readdirSync(d)) { if (f === '.git' || f === 'node_modules' || f === 'model') continue; const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else assert.ok(!/micusp.*\.(rda|csv|txt|zip)$/i.test(f), 'a corpus file is in the repository: ' + p); } })(ROOT);
console.log('ranges.test.js: ' + CASES.length + ' sentences counted, ' + Object.keys(M.groups).length + ' groups × ' + KEYS.length + ' counts in order, every count checked against the table (r ≥ ' + Math.min(...KEYS.map(k => M.valid[k].r)).toFixed(2) + ').');
