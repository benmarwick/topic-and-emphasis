#!/usr/bin/env node
// How close are the page's thirteen "reference" counts (E.rates) to the figures pseudobibeR gives for the same texts?
// Reads a JSON file {doc_id:[...], text:[...], ref:{feature:[...]}} written by tools/make_ranges.py and prints, for each count,
// the correlation, the ratio of the means and the median absolute difference.   node tools/validate_ranges.js pairs.json
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const j = f => JSON.stringify(read(f).split(/\s+/).join(' '));
const E = new Function('const NGSL_RAW=' + j('src/ngsl.txt') + ';const NAWL_RAW=' + j('src/nawl.txt') + ';' + read('src/engine.js') + ';return E;')();
const D = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), rows = D.text.map(t => E.rates(t).v), out = {};
const corr = (x, y) => { const n = x.length, mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n; let sxy = 0, sx = 0, sy = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sx += (x[i] - mx) ** 2; sy += (y[i] - my) ** 2; } return sxy / Math.sqrt(sx * sy); };
for (const k of Object.keys(D.ref)) {
  const x = rows.map(r => r[k]), y = D.ref[k], mx = x.reduce((a, b) => a + b, 0) / x.length, my = y.reduce((a, b) => a + b, 0) / y.length;
  const d = x.map((v, i) => Math.abs(v - y[i])).sort((a, b) => a - b);
  out[k] = { r: +corr(x, y).toFixed(3), ratio: +(mx / my).toFixed(3), mad: +d[Math.floor(d.length / 2)].toFixed(3), n: x.length };
}
process.stdout.write(JSON.stringify(out));
