// The FatFonts glyphs that r/ggtopicemphasis draws.  Run:  node tests/fatfont_glyphs.test.js
// Each typeface has the digits 1 to 9 and a slot for the next digit down; every numeral from 1 to 999 has ink within
// 6% of its value; and the licence (CC BY-SA 3.0) and the credit travel with the files.
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), G = path.join(ROOT, 'r', 'ggtopicemphasis', 'inst', 'glyphs'), read = f => fs.readFileSync(f, 'utf8');
const rows = f => { const [h, ...L] = read(path.join(G, f)).trim().split(/\r?\n/); const k = h.split(','); return L.map(l => Object.fromEntries(l.split(',').map((v, i) => [k[i], i < 1 ? v : +v]))); };
const P = {}, S = {};
for (const r of rows('fatfont_polygons.csv')) ((P[r.family + r.digit] = P[r.family + r.digit] || {})[r.ring] = P[r.family + r.digit][r.ring] || []).push([r.x, r.y]);
for (const r of rows('fatfont_slots.csv')) S[r.family + r.digit] = [r.x, r.y];
const FAM = ['cubica', 'rotunda', 'miguta'];
for (const f of FAM) { for (let d = 1; d <= 9; d++) assert.ok(P[f + d], f + ' ' + d + ' is missing'); for (let d = 0; d <= 9; d++) assert.ok(S[f + d], f + ' slot ' + d + ' is missing'); }
const signed = r => r.reduce((a, p, k) => { const q = r[(k + 1) % r.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const digitInk = (f, d) => Math.abs(Object.values(P[f + d]).reduce((a, r) => a + signed(r), 0));
const ink = (v, f, L) => { const ds = String(v).padStart(L, '0').split('').map(Number); let side = 1, t = 0; ds.forEach((d, k) => { if (k) side /= Math.sqrt(10); if (d) t += digitInk(f, d) * side * side; }); return t; };
for (const f of FAM) for (const L of [1, 2, 3]) { const u = ink(Math.pow(10, L - 1), f, L); let lo = 9, hi = 0;
  for (let v = 1; v < Math.pow(10, L); v++) { const r = ink(v, f, L) / (v / Math.pow(10, L - 1) * u); lo = Math.min(lo, r); hi = Math.max(hi, r); }
  assert.ok(lo > 0.95 && hi < 1.06, f + ', ' + L + ' levels: ink / value from ' + lo.toFixed(3) + ' to ' + hi.toFixed(3)); }
// the slots sit inside the cell, and a child digit fits there
for (const k in S) assert.ok(S[k][0] > 0.1 && S[k][0] < 0.9 && S[k][1] > 0.1 && S[k][1] < 0.9, 'slot ' + k + ' is near the edge');
// the licence and the credit
const C = read(path.join(ROOT, 'r', 'ggtopicemphasis', 'inst', 'COPYRIGHTS'));
for (const w of ['Creative Commons Attribution-ShareAlike 3.0', 'Miguel Nacenta', 'Uta Hinrichs', 'Sheelagh Carpendale', 'fatfonts.org', '10.1145/2254556.2254636']) assert.ok(C.includes(w), 'COPYRIGHTS does not say ' + w);
assert.strictEqual(read(path.join(G, 'LICENSE-glyphs.txt')), C, 'the licence beside the glyphs differs from COPYRIGHTS');
assert.ok(/ggtopicemphasis\/inst\/glyphs/.test(read(path.join(ROOT, 'data', 'README.md'))), 'data/README.md does not list the FatFonts glyphs');
assert.ok(/Copyright:/.test(read(path.join(ROOT, 'r', 'ggtopicemphasis', 'DESCRIPTION'))));
assert.ok(fs.existsSync(path.join(ROOT, 'tools', 'fatfont_glyphs.py')) && fs.existsSync(path.join(ROOT, 'tools', 'svgglyph.py')));
console.log('fatfont_glyphs.test.js: three typefaces, every numeral to 999 within 6% of its value, licence and credit in place');
