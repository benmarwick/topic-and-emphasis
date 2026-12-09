// r/ggtopicemphasis stays faithful to the page.  Run:  node tests/geom_data.test.js
// 1. Every colour in te_palette() is the page's own (src/head.html), light and dark.
// 2. Every cut-off in te_cutoffs is the page's own (src/ui.js, src/engine.js).
// 3. The groups of subjects and verbs in api/core.js are the page's lists (src/ui.js).
// 4. The example tables and the page's geometry in the package are current.
const fs = require('fs'), path = require('path'), assert = require('assert'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const head = read('src/head.html'), ui = read('src/ui.js'), engine = read('src/engine.js'), core = read('api/core.js'), style = read('r/ggtopicemphasis/R/style.R');

// 1 colours: the first block of tokens is the light theme, the next the dark
const blocks = [...head.matchAll(/--bg:#[0-9A-Fa-f]{6}[^}]*/g)].map(m => Object.fromEntries([...m[0].matchAll(/--([a-z0-9]+):(#[0-9A-Fa-f]{6})/g)].map(x => [x[1], x[2].toUpperCase()])));
const rpal = which => Object.fromEntries([...style.split('} else {')[which === 'dark' ? 0 : 1].matchAll(/([a-z0-9]+) = "(#[0-9A-Fa-f]{6})"/g)].map(x => [x[1], x[2].toUpperCase()]));
for (const [which, page] of [['light', blocks[0]], ['dark', blocks[1]]]) {
  const r = rpal(which); assert.ok(Object.keys(r).length >= 13, 'te_palette(' + which + ') is incomplete');
  for (const k of Object.keys(r)) assert.strictEqual(r[k], page[k], which + ' ' + k + ': te_palette() has ' + r[k] + ', the page ' + page[k]);
}

// 2 cut-offs
const num = (re, src, what) => { const m = src.match(re); assert.ok(m, 'not found: ' + what); return m.slice(1).map(Number); };
const cut = name => num(new RegExp(name + ' = (?:c\\()?([0-9]+)(?:, ([0-9]+))?(?:, ([0-9]+))?'), style, name).filter(x => !isNaN(x));
assert.deepStrictEqual(cut('length_bands'), num(/const bandOf=n=>n<=(\d+)\?0:n<=(\d+)\?1:n<=(\d+)\?2:3;/, ui, 'bandOf'));
assert.deepStrictEqual(cut('length_cap'), num(/Math\.min\(s\.nW,(\d+)\)\*2/, ui, 'portrait length cap'));
assert.deepStrictEqual(cut('wait_cap'), num(/Math\.min\(w,(\d+)\)\*4/, ui, 'portrait wait cap'));
assert.deepStrictEqual(cut('wait_bands'), num(/w>=(\d+)\?'w3':w>=(\d+)\?'w2'/, ui, 'portrait wait classes').reverse());
assert.deepStrictEqual(cut('long_sentence'), num(/LONG=(\d+);/, ui, 'LONG'));
assert.deepStrictEqual(cut('ladder_cap'), num(/CAP=narrow\?\d+:(\d+)/, ui, 'ladder CAP'));
assert.deepStrictEqual(cut('grid_wide'), num(/wide=S\.length>(\d+)/, ui, 'grid wide'));
assert.deepStrictEqual(cut('grid_terms'), num(/t\.sents\.length>=2\)[^;]*\.slice\(0,(\d+)\)/, engine, 'grid terms'));
{ const [lo, span] = num(/const MOSW=\(c,mx\)=>(\d+)\+Math\.round\((\d+)\*/, ui, 'MOSW'); assert.deepStrictEqual(cut('mosaic_weight'), [lo, lo + span]); }
assert.ok(/\.ls-l\{stroke:var\(--ink2\);stroke-width:3\.2\}/.test(head) && /linewidth = 1\.125/.test(read('r/ggtopicemphasis/R/verblines.R')), 'the verb lines are not 3.2 px');
{ // the portraits are ink at four strengths: the last opacity rules for .pt-bars in the page
  const op = cls => { const all = [...head.matchAll(/([^{}]*)\{opacity:([.0-9]+)\}/g)].filter(m => m[1].split(',').map(x => x.trim()).includes('.pt-bars i.' + cls)); assert.ok(all.length, 'no opacity for ' + cls); return Number(all[all.length - 1][2]); };
  const sh = num(/te_portrait_shade <- c\(([.0-9]+), ([.0-9]+), ([.0-9]+), ([.0-9]+)\)/, read('r/ggtopicemphasis/R/portraits.R'), 'te_portrait_shade');
  assert.deepStrictEqual(sh, ['b0', 'b1', 'b2', 'b3'].map(op), 'length strengths');
  assert.deepStrictEqual([sh[0], sh[2], sh[3]], ['w1', 'w2', 'w3'].map(op), 'wait strengths');
  assert.deepStrictEqual([sh[0], sh[0], sh[2], sh[2], sh[3]], ['lk-start', 'lk-fluid', 'lk-inverted', 'lk-outofsync', 'lk-disconnected'].map(op), 'link strengths');
  assert.deepStrictEqual(sh, ['n0', 'n1', 'n2', 'n3'].map(op), 'notes strengths');
  assert.ok(/\.pt-bars i,[^{]*\{background:var\(--ink\)\}/.test(head), 'the portraits are no longer drawn in ink');
}
assert.ok(/\.ld-s\{stroke-width:6\.5;stroke-linecap:round\}/.test(head) && /te_px\(6\.5\)/.test(read('r/ggtopicemphasis/R/ladder.R')), 'the ladder rungs are not 6.5 px');
assert.ok(/\.sd-s\{stroke-width:2;stroke-linecap:square\}/.test(head) && /te_px\(2\) \* scale, lineend = "square"/.test(read('r/ggtopicemphasis/R/draftline.R')), 'the draft line is not 2 px with square ends');

// 3 the lists of subjects and verbs
const setOf = (src, name) => { const m = src.match(new RegExp(name + '\\s*=\\s*new Set\\(\'([^\']+)\'\\.split')); assert.ok(m, name + ' not found'); return m[1].split(' ').sort().join(' '); };
for (const n of ['SJ_I', 'SJ_PT', 'SJ_PR', 'VB_BE', 'VB_REP', 'VB_LIGHT']) assert.strictEqual(setOf(core, n), setOf(ui, n), n + ' in api/core.js differs from src/ui.js');
const groups = (src, re) => [...src.matchAll(re)].map(m => m[1]);
{ const m = read('r/ggtopicemphasis/R/mosaic.R'), blk = m.slice(m.indexOf('te_mosaic_groups <- list('), m.indexOf('\n)', m.indexOf('te_mosaic_groups <- list(')));
  const r = groups(blk, /= "([a-zA-Z ]+)"/g), page = groups(ui, /grp\('([^']+)'/g);
  const subj = r.slice(0, 5), verbs = r.slice(5);
  assert.deepStrictEqual(page.filter(g => subj.includes(g)), subj, 'the subject groups in R/mosaic.R are not the page\'s, in its order');
  assert.deepStrictEqual(page.filter(g => verbs.includes(g)), verbs, 'the verb groups in R/mosaic.R are not the page\'s, in its order');
  assert.strictEqual(subj.length + verbs.length, page.length, 'the page has a group R/mosaic.R lacks'); }

// 4 the example tables and the page's geometry are current
const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'te-ex-'));
try {
  execFileSync(process.execPath, [path.join(ROOT, 'cli', 'topic-emphasis.js'), 'analyse', path.join(ROOT, 'r/ggtopicemphasis/inst/extdata/example_texts.jsonl'), '--out', tmp, '--quiet']);
  for (const t of ['sentences', 'terms']) assert.strictEqual(fs.readFileSync(path.join(tmp, t + '.csv'), 'utf8'), read('r/ggtopicemphasis/inst/extdata/example_' + t + '.csv'),
    'r/ggtopicemphasis/inst/extdata/example_' + t + '.csv is out of date: node cli/topic-emphasis.js analyse r/ggtopicemphasis/inst/extdata/example_texts.jsonl --out DIR, then copy sentences.csv and terms.csv');
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
assert.strictEqual(execFileSync(process.execPath, [path.join(ROOT, 'tools', 'page_pictures.js')], { encoding: 'utf8' }), read('r/ggtopicemphasis/tests/testthat/golden/page_pictures.json'),
  'page_pictures.json is out of date: node tools/page_pictures.js > r/ggtopicemphasis/tests/testthat/golden/page_pictures.json');
console.log('geom_data.test.js: colours, cut-offs, line widths and word lists are the page\'s; the example tables and page geometry are current');
