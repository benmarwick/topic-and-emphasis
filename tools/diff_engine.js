#!/usr/bin/env node
/* What a change to the rule engine does to the notes.

   node tools/diff_engine.js BEFORE.js [text files...]

   BEFORE.js is the engine as it was, for example:   git show HEAD:src/engine.js > /tmp/before.js
   It is compared with src/engine.js as it is now, on the page's built-in examples, the texts in tests/smoke.js and
   tests/readability, and any text files you name. For each text it prints the notes that went and the notes that came,
   and every sentence whose main verb or subject is now read differently. Use your own long texts as well: the built-in
   ones are short. Nothing is written. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
if (!process.argv[2]) { console.error('usage: node tools/diff_engine.js BEFORE.js [text files...]'); process.exit(2); }
const j = f => JSON.stringify(read(f).split(/\s+/).join(' '));
const mk = src => new Function('const NGSL_RAW=' + j('src/ngsl.txt') + ';const NAWL_RAW=' + j('src/nawl.txt') + ';' + src + ';return E;')();
const E0 = mk(fs.readFileSync(process.argv[2], 'utf8')), E1 = mk(read('src/engine.js')), texts = [];
for (const m of read('src/ui.js').matchAll(/const (GEX|SAMPLE\w*)=`([\s\S]*?)`/g)) texts.push([m[1], m[2]]);
for (const m of read('tests/smoke.js').matchAll(/`([^`]{300,})`/g)) texts.push(['smoke', m[1]]);
for (const f of fs.readdirSync(path.join(ROOT, 'tests/readability'))) if (/\.(txt|md)$/.test(f)) texts.push([f, read('tests/readability/' + f)]);
for (const f of process.argv.slice(3)) texts.push([path.basename(f), fs.readFileSync(f, 'utf8')]);
let ns = 0, nv = 0, gone = 0, came = 0;
for (const [n, t] of texts) {
  const A = E0.analyze(t, {}), B = E1.analyze(t, {}), key = X => X.findings.map(f => f.key || (f.lens + '|' + f.title + '|' + f.s)), a = new Set(key(A)), b = new Set(key(B));
  const g = [...a].filter(x => !b.has(x)), c = [...b].filter(x => !a.has(x)); ns += A.sents.length; gone += g.length; came += c.length;
  A.sents.forEach((s, i) => { const s2 = B.sents[i]; if (s2 && (s.v !== s2.v || s.head !== s2.head)) { nv++; console.log('  [' + n + '] sentence ' + (i + 1) + ': verb ' + (s.v >= 0 ? s.T[s.v].t : 'none') + ' -> ' + (s2.v >= 0 ? s2.T[s2.v].t : 'none') + ' | subject ' + (s.head >= 0 ? s.T[s.head].t : '') + ' -> ' + (s2.head >= 0 ? s2.T[s2.head].t : '') + ' | ' + s.text.trim().slice(0, 90)); } });
  console.log(n + ': ' + A.sents.length + ' sentences, notes ' + A.findings.length + ' -> ' + B.findings.length + (g.length ? '\n   gone: ' + g.join(' ; ') : '') + (c.length ? '\n   new: ' + c.join(' ; ') : ''));
}
console.log(texts.length + ' texts, ' + ns + ' sentences: ' + gone + ' notes gone, ' + came + ' new, ' + nv + ' sentences read differently');
