// Guide coverage, navigation, dynamic counts and prose readability.  Run:  node tests/guide.test.js
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

const html = read('index.html'), ui = read('src/ui.js'), body = read('src/body.html');

// 1. Dynamic APP metadata in index.html matches live repository files
const appM = html.match(/const APP=(\{[^\n;]+\});/);
assert.ok(appM, 'index.html is missing const APP');
const APP = JSON.parse(appM[1]);
const testFiles = fs.readdirSync(path.join(ROOT, 'tests')).filter(f => f.endsWith('.js')).length;
assert.strictEqual(APP.tests, testFiles, 'APP.tests (' + APP.tests + ') != tests/*.js count (' + testFiles + ')');
const mcpTools = (read('mcp/server.js').match(/\{\s*name:\s*'[a-z_]+',\s*description:/g) || []).length;
assert.strictEqual(APP.mcp, mcpTools, 'APP.mcp (' + APP.mcp + ') != mcp/server.js tool count (' + mcpTools + ')');
assert.strictEqual(APP.ngsl, read('src/ngsl.txt').trim().split(/\s+/).length, 'APP.ngsl mismatch');
assert.strictEqual(APP.nawl, read('src/nawl.txt').trim().split(/\s+/).length, 'APP.nawl mismatch');
assert.strictEqual(APP.syl, read('src/syllables.txt').trim().split(/\s+/).length, 'APP.syl mismatch');
const phr = JSON.parse(read('data/phrases/academic-phrases.json'));
assert.strictEqual(APP.phr, phr.cats.reduce((a, c) => a + c.items.length, 0), 'APP.phr mismatch');
assert.strictEqual(APP.phrCats, phr.cats.length, 'APP.phrCats mismatch');
const awl = JSON.parse(read('data/lists/awl.json'));
assert.strictEqual(APP.awl, Object.values(awl.sublists).reduce((a, x) => a + Object.keys(x).length, 0), 'APP.awl mismatch');
assert.strictEqual(APP.afl, JSON.parse(read('data/lists/afl.json')).formulas.length, 'APP.afl mismatch');
assert.strictEqual(APP.brill, read('data/pos/brill-lexicon.txt').split(/\r?\n/).filter(l => l.trim() && !l.startsWith('#')).length, 'APP.brill mismatch');

// 2. Every dynamic span ID in body.html is wired in syncAppNums()
const dynIds = [...body.matchAll(/<span id="((?:inf|ft)[A-Za-z0-9]+)">/g)].map(m => m[1]);
assert.ok(dynIds.length >= 20, 'expected dynamic span IDs in body.html');
const syncFn = ui.slice(ui.indexOf('function syncAppNums()'), ui.indexOf('function infoOpen()'));
for (const id of dynIds) assert.ok(syncFn.includes("'" + id + "'"), 'syncAppNums() is missing #' + id);

// 3. Guide navigation bar, split sections and preserved anchors exist
assert.ok(ui.includes('<nav class="gnav"'), 'Guide is missing .gnav jump bar');
assert.ok(ui.includes("['[data-gjump]'"), 'TIPRULES is missing [data-gjump] tooltip');
const reqIds = ['guide-how', 'guide-start', 'guide-wb', 'guide-stages', 'guide-files', 'guide-models',
  'guide-lists', 'guide-phrases', 'guide-about', 'guide-teach', 'guide-researchers', 'guide-valid',
  'guide-beside', 'guide-pics', 'guide-g0'];
for (const id of reqIds) assert.ok(ui.includes('id="' + id + '"'), 'Guide is missing #' + id);

// 4. All 7 workbench tabs from body.html and core workflows are documented in Guide
const wbTabs = [...body.matchAll(/role="tab"\s+data-tab="[^"]+"[^>]*>([^<]+)<\/button>/g)].map(m => m[1].trim());
assert.strictEqual(wbTabs.length, 7, 'expected 7 workbench tabs in body.html, got ' + wbTabs.length);
const gStart = ui.indexOf('function guideHTML()'), gEnd = ui.indexOf('function guideFilter()');
const gSrc = ui.slice(gStart, gEnd) + ui.slice(ui.indexOf('function teachHTML()'), ui.indexOf('function reorderText('));
for (const tab of wbTabs) assert.ok(gSrc.includes('<td><b>' + tab + '</b></td>'), 'Guide workbench table is missing tab: ' + tab);
for (const term of ['Quiet drafting', 'Clean view', 'Edits to this sentence', 'Start with this one', 'About the paragraph',
  'Surprise me', 'Try the graphics processor', 'Harper', 'Other panels in this lens', 'topic-emphasis analyse',
  'datapackage.json', 'SARIF 2.1.0', 'topicemphasis', 'topic_emphasis', 'mcp/server.js']) {
  assert.ok(gSrc.includes(term), 'Guide is missing documentation for: ' + term);
}
assert.ok(ui.includes('MDOC={sv:') && ui.includes(",load:'Adds two rows"), 'MDOC is missing sv or load meaning-model documentation');

// 5. Guide prose readability: no monolith paragraphs or >35-word sentences in Guide overview/reference sections
const j = f => JSON.stringify(read(f).split(/\s+/).join(' '));
const E = new Function('const NGSL_RAW=' + j('src/ngsl.txt') + ';const NAWL_RAW=' + j('src/nawl.txt') + ';' + read('src/engine.js') + ';return E;')();
const secHtml = gSrc.slice(gSrc.indexOf('id="guide-start"'));
const paras = [...secHtml.matchAll(/<p(?:\s+class="hint")?>([\s\S]*?)<\/p>/g)]
  .map(m => m[1]
    .replace(/'\+rf\([^)]*,'([^']+)'\)\+'/g, '$1')
    .replace(/'\+[^+]+\+'/g, '12')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&rsquo;/g, '’').replace(/&ldquo;/g, '“').replace(/&rdquo;/g, '”')
    .replace(/\s+/g, ' ').trim())
  .filter(p => p.length > 0 && !/^Also searched as\./.test(p));

assert.ok(paras.length >= 35, 'expected at least 35 Guide prose paragraphs, got ' + paras.length);
let maxParaWords = 0, maxParaSents = 0, maxSentWords = 0;
for (const p of paras) {
  const A = E.analyze(p, {});
  const pw = p.split(/\s+/).filter(Boolean).length;
  if (pw > maxParaWords) maxParaWords = pw;
  if (A.sents.length > maxParaSents) maxParaSents = A.sents.length;
  assert.ok(pw <= 160, 'Guide paragraph exceeds 160 words (' + pw + '): ' + p.slice(0, 90));
  assert.ok(A.sents.length <= 6, 'Guide paragraph exceeds 6 sentences (' + A.sents.length + '): ' + p.slice(0, 90));
  for (const s of A.sents) {
    if (s.nW > maxSentWords) maxSentWords = s.nW;
    assert.ok(s.nW <= 30, 'Guide sentence exceeds 30 words (' + s.nW + '): ' + s.text);
  }
  const dblNeg = A.findings.filter(f => f.lens === 'clutter' && /negative/i.test(f.title));
  assert.strictEqual(dblNeg.length, 0, 'Guide paragraph has double negative: ' + p);
}

console.log('guide: ' + Object.keys(APP).length + ' dynamic APP fields verified, ' + wbTabs.length + ' workbench tabs & ' +
  reqIds.length + ' anchors present, ' + paras.length + ' prose paragraphs checked (max ' + maxParaWords + ' words, ' +
  maxParaSents + ' sentences; longest sentence ' + maxSentWords + ' words)');
