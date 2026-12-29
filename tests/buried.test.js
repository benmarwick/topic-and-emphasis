// The buried verbs view (Action in verbs): it splits a noun into its verb and its ending, and changes no note.
// Run:  node tests/buried.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const j = f => JSON.stringify(read(f).split(/\s+/).join(' '));
const E = new Function('const NGSL_RAW=' + j('src/ngsl.txt') + ';const NAWL_RAW=' + j('src/nawl.txt') + ';' + read('src/engine.js') + ';return E;')();

// the letters that belong to the verb, the rest, and whether the verb is written beneath
for (const [w, verb, stem, spell] of [
  ['investigation', 'investigate', 'investigat', false], ['investigations', 'investigate', 'investigat', false],
  ['failure', 'fail', 'fail', false], ['measurement', 'measure', 'measure', false], ['removal', 'remove', 'remov', false],
  ['reduction', 'reduce', 'reduc', false], ['Removal', 'remove', 'remov', false],
  ['decision', 'decide', 'deci', true], ['application', 'apply', 'appl', true], ['absorption', 'absorb', 'absor', true], ['loss', 'lose', 'los', true],
  ['increase', 'increase', 'increase', true], ['increases', 'increase', 'increase', true]]) {
  const h = E.hiddenVerb(w);
  assert.deepStrictEqual([h.verb, w.toLowerCase().slice(0, h.cut), h.spell], [verb, stem, spell], w + ': ' + JSON.stringify(h));
}

// the note says where its empty verb is, with the "out" of "carried out"
const text = 'The investigation of the failure of the sensor was carried out by the team. A decision was made at the station.';
const A = E.analyze(text, {}), fs1 = A.findings.filter(f => f.lens === 'action');
const at = (f, a, b) => A.sents[f.s].text.slice(a, b);
assert.deepStrictEqual(fs1.map(f => [at(f, f.a, f.b), at(f, ...f.weak)]), [['investigation', 'was carried out'], ['failure', 'was carried out'], ['decision', 'was made']]);
// a noun that names a known thing gets no note, so the view leaves it alone
assert.ok(!fs1.some(f => /station/.test(at(f, f.a, f.b))));

// the view reads the notes and never adds or changes one
const ui = read('src/ui.js'), fn = ui.slice(ui.indexOf('function buriedMarks('), ui.indexOf('function trunkPanel('));
assert.ok(fn.length > 200 && !/findings\.push|\badd\(|\.dis\s*=/.test(fn), 'the view must only draw');
assert.ok(/id="btnBuried"[^>]*data-tip="/.test(read('src/body.html')), 'the switch has a tooltip');
// the main verb is drawn heavy only in a sentence the writer rewrote: not in one that still stands as it was, nor in a new one beside it
const rw = ui.slice(ui.indexOf('function rewroteSet('), ui.indexOf('/* The buried verbs view'));
const rewrote = (was, now, pairs) => {
  const S = a => a.map((text, i) => ({ text, i })), state = { A: { sents: S(now) }, A0: { sents: S(was) }, base: was.join(' '), raw: now.join(' ') };
  return [...new Function('state', 'ledger', rw + ';return rewroteSet();')(state, () => ({ pairs }))];
};
const P = (b, ids, kind) => ({ b, ids, same: false, kind });
assert.deepStrictEqual(rewrote(['A.', 'B.'], ['A.', 'B.'], [P(0, [0], {})]), [], 'an untouched draft');
assert.deepStrictEqual(rewrote(['A.', 'B.'], ['A2.', 'B.'], [P(0, [0], {})]), [0], 'a rewritten sentence');
assert.deepStrictEqual(rewrote(['A.', 'B.'], ['C.', 'B.'], [P(0, [0], null)]), [0], 'a sentence replaced outright');
assert.deepStrictEqual(rewrote(['A.', 'B.'], ['A.', 'N.', 'B.'], [P(1, [1, 2], {})]), [], 'a new sentence put in beside an old one');
assert.deepStrictEqual(rewrote(['A.', 'B.'], ['B.'], [P(0, [0], null)]), [], 'a deleted sentence');
assert.ok(/rewroteSet\(\)\.has\(st\.i\)/.test(fn), 'the view asks before it draws a main verb heavy');
console.log('buried verbs view: checks passed');
