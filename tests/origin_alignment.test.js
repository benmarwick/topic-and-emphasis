// The Origin alignment (r/ggtopicemphasis/data-raw/origin_align.js): the rule on made-up sentences, the cut-offs that were tested, and the shipped table.
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert');
const O = require('../r/ggtopicemphasis/data-raw/origin_align.js');
const A = ['The breeds of the pigeon differ greatly in the beak and the skull.', 'I think it seems probable that all domestic pigeons descend from the wild rock-pigeon.', 'This curious opinion was held by no fancier whom I ever met.', 'The fantail has thirty or even forty tail-feathers, and the pouter has an enormously developed crop.'].map(text => ({ ch: 'x', text }));
const B = ['The breeds of the pigeon differ greatly in the beak and the skull.', 'It is certain that all domestic pigeons descend from the wild rock-pigeon.', 'Glaciers once covered the northern valleys of Scotland with ice.', 'The fantail has thirty or even forty tail-feathers.', 'The pouter has an enormously developed crop.'].map(text => ({ ch: 'x', text }));
// the weights come from how rare a word is, so the sentences stand in a longer text: 400 others, the same in both editions
const more = Array.from({ length: 400 }, (_, i) => ({ ch: 'y', text: 'Sentence number ' + i + ' of the rest says that the item' + i + ' is in the place' + i + ' and that it has a use.' }));
const al = O.align(A.concat(more), B.concat(more)), r = { a: al.a.slice(0, A.length), b: al.b.slice(0, B.length) };
assert(al.a.slice(A.length).every(x => x.group === 'kept'));
assert.deepStrictEqual(r.a.map(x => x.group), ['kept', 'rewritten', 'unmatched', 'rewritten']);
assert.deepStrictEqual(r.b.map(x => x.group), ['kept', 'rewritten', 'added', 'rewritten', 'rewritten']);
assert.deepStrictEqual(r.a[3].with, [3, 4], 'a split sentence keeps both parts');
assert.deepStrictEqual(O.joins(B, A, r.b), ['', 'together', 'unpaired', 'unpaired', 'together']);
assert.strictEqual(O.words('Rock-pigeon’s').join(' '), 'rock pigeons');
// a sentence folded into its neighbour's counterpart, and a stock phrase that is not enough for that
const C = ['The sterility of hybrids is often independent of any difference in their organisation.', 'These cases show that the capacity is connected with constitutional peculiarities of the reproductive system.'].map(text => ({ ch: 'x', text }));
const D = ['The sterility of hybrids is often independent of any difference in their organisation, excepting constitutional peculiarities of the reproductive system.', 'Glaciers once covered the northern valleys of Scotland with ice.'].map(text => ({ ch: 'x', text }));
const f = O.align(C.concat(more), D.concat(more)); assert.deepStrictEqual(f.a.slice(0, 2).map(x => x.with), [[0], [0]]); assert.strictEqual(f.b[1].group, 'added');
// the cut-offs are the ones that Trial 27 tested the second time: a change needs a new test
assert.deepStrictEqual(O.CUT, { near: 0.45, gap: 0.32, chap: 0.50, far: 0.62, least: 12, leastFar: 30, reach: 8, fold: 0.34, leastFold: 11, own: 0.2, small: 0.25, leastSmall: 5 });
// the marks of Trial 27. Three groups met the pass mark of 24 in 30 in both tests. "dropped" did not, so the table calls it "unmatched" and the article does not use it
const M = fs.readFileSync(path.join(__dirname, '..', 'r', 'ggtopicemphasis', 'data-raw', 'origin_alignment_marks.csv'), 'utf8').trim().split('\n').slice(1).map(l => l.split(',')), right = (t, g) => { const x = M.filter(m => m[0] === t && m[4] === g); return [x.filter(m => m[6] === (g === 'new_pair' ? 'rewritten' : g)).length, x.length]; };
assert.deepStrictEqual(['kept', 'rewritten', 'added', 'dropped'].map(g => right('1', g)), [[30, 30], [30, 30], [30, 30], [22, 30]]);
assert.deepStrictEqual(['kept', 'rewritten', 'added', 'dropped', 'new_pair'].map(g => right('2', g)), [[30, 30], [30, 30], [28, 30], [17, 30], [19, 20]]);
// the shipped table: counterparts point at each other, kept sentences one to one
const T = fs.readFileSync(path.join(O.EXT, 'origin_alignment.csv'), 'utf8').trim().split('\n'), H = T[0].split(','), R = T.slice(1).map(l => { const q = l.split(','); return Object.fromEntries(H.map((h, i) => [h, q[i]])); }), by = new Map(R.map(x => [x.edition + '|' + x.passage + ':' + x.sentence_id, x]));
assert(!H.includes('text'));
for (const x of R) { const other = x.edition === '1859' ? '1872' : '1859', ps = x.partners ? x.partners.split(' ') : []; assert.strictEqual(ps.length > 0, x.group === 'kept' || x.group === 'rewritten'); for (const p of ps) { const y = by.get(other + '|' + p); assert(y && y.partners.split(' ').includes(x.passage + ':' + x.sentence_id) && y.group === x.group); } if (x.group === 'kept') assert(ps.length === 1 && x.n_words_unchanged === x.n_words_compared); }
assert(!R.some(x => x.group === 'dropped'));
console.log('origin alignment: the rule, the ' + M.length + ' marks and ' + R.length + ' rows hold');
