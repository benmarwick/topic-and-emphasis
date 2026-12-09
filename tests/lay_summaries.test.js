// The lay_summaries corpus, checked by rule against what docs/r-vignette-plan.md asks of the draw.
// Reads only data/corpora/lay_summaries.jsonl and lay_summaries_draw.csv, and shares no code with the script
// that drew them (r/topicemphasis/data-raw/lay_summaries.R). Prints no text.
//   node tests/lay_summaries.test.js            the rules
//   node tests/lay_summaries.test.js --online   and every DOI resolves to its journal's site
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'data', 'corpora');
const raw = fs.readFileSync(path.join(DIR, 'lay_summaries.jsonl'), 'utf8');
assert.ok(!raw.includes('\r'), 'the JSONL has CR characters');
const T = raw.split('\n').filter(Boolean).map(l => JSON.parse(l));

// 1 the fields and their values
const FIELDS = ['doc_id', 'article', 'journal', 'kind', 'writer', 'year', 'doi', 'title', 'authors', 'licence', 'text'];
for (const t of T) {
  assert.deepStrictEqual(Object.keys(t), FIELDS, t.doc_id + ': fields');
  for (const f of FIELDS) assert.ok(t[f] !== '' && t[f] !== null, t.doc_id + ': empty ' + f);
  assert.strictEqual(t.doc_id, t.article + '-' + t.kind);
  assert.ok(['abstract', 'summary'].includes(t.kind));
  assert.ok(Number.isInteger(t.year) && t.year >= 2013 && t.year <= 2019, t.doc_id + ': year');
  const elife = /^10\.7554\/elife\.\d+$/i.test(t.doi), pbio = /^10\.1371\/journal\.pbio\.\d+$/.test(t.doi), pcbi = /^10\.1371\/journal\.pcbi\.\d+$/.test(t.doi);
  assert.ok(elife || pbio || pcbi, t.doc_id + ': DOI ' + t.doi);
  assert.strictEqual(t.journal, elife ? 'eLife' : pbio ? 'PLOS Biology' : 'PLOS Computational Biology', t.doc_id + ': journal');
  assert.strictEqual(t.writer, elife ? 'editors' : 'authors', t.doc_id + ': writer');
  assert.ok(/^(https?:\/\/creativecommons\.org\/licenses\/by\/[0-9.]+\/?|CC BY \(version not stated\))$/.test(t.licence), t.doc_id + ': licence ' + t.licence);
  const words = t.text.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length;
  assert.ok(words >= 80, t.doc_id + ': ' + words + ' words');
  // a structured abstract: a paragraph that opens with a heading such as "Background:" or "Methods."
  assert.ok(!/(^|\n\n)(Background|Introduction|Objectives?|Aims?|Methods?|Methodology|Results?|Findings|Conclusions?|Significance)\s*[:.]\s/.test(t.text), t.doc_id + ': looks structured');
  assert.ok(!/\$|\\[a-z]+\{|<mml:|<math/.test(t.text), t.doc_id + ': looks like mathematics');
  assert.ok(!/10\.7554\/eLife\.\d+\.\d{3}/i.test(t.text), t.doc_id + ': a DOI line is left in');
  assert.ok(!/<[a-z][^>]*>/i.test(t.text), t.doc_id + ': markup is left in');
}

// 2 the design: 40 pairs a journal, years by quota, one abstract and one summary for each article
const ids = T.map(t => t.doc_id);
assert.strictEqual(new Set(ids).size, ids.length, 'a doc_id is repeated');
const arts = {};
for (const t of T) (arts[t.article] = arts[t.article] || []).push(t);
const QUOTA = { 2013: 6, 2014: 6, 2015: 6, 2016: 6, 2017: 6, 2018: 5, 2019: 5 };
const src = a => a[0].journal === 'eLife' ? 'elife' : 'plos';
for (const s of ['elife', 'plos']) {
  const A = Object.values(arts).filter(a => src(a) === s);
  assert.strictEqual(A.length, 40, s + ': ' + A.length + ' papers');
  for (const [y, n] of Object.entries(QUOTA)) assert.strictEqual(A.filter(a => a[0].year === +y).length, n, s + ' ' + y);
}
for (const [a, ts] of Object.entries(arts)) {
  assert.deepStrictEqual(ts.map(t => t.kind).sort(), ['abstract', 'summary'], a);
  for (const f of ['journal', 'writer', 'year', 'doi', 'title', 'authors', 'licence']) assert.strictEqual(ts[0][f], ts[1][f], a + ': ' + f);
  assert.notStrictEqual(ts[0].text, ts[1].text, a + ': the abstract and the summary are the same');
}

// 3 the draw record agrees with the texts, and every set-aside has a reason
const csv = fs.readFileSync(path.join(DIR, 'lay_summaries_draw.csv'), 'utf8');
assert.ok(!csv.includes('\r'), 'the draw record has CR characters');
const parse = l => { const out = []; let cur = '', q = false; for (const c of l) { if (c === '"') q = !q; else if (c === ',' && !q) { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out; };
const [head, ...rows] = csv.split('\n').filter(Boolean).map(parse);
assert.deepStrictEqual(head, ['source', 'order', 'article', 'doi', 'year', 'outcome', 'reason', 'abstract_types']);
const D = rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
const REASONS = ['year_full', 'not_research_article', 'no_licence_cc_by', 'no_abstract', 'no_summary', 'structured', 'mathematics', 'under_80_words', 'no_xml'];
for (const d of D) {
  if (d.outcome === 'used') assert.strictEqual(d.reason, '', d.article);
  else { assert.strictEqual(d.outcome, 'set aside', d.article); assert.ok(REASONS.includes(d.reason), d.article + ': ' + d.reason); }
}
const used = D.filter(d => d.outcome === 'used').map(d => d.article).sort();
assert.deepStrictEqual(used, Object.keys(arts).sort(), 'the draw record and the texts name different articles');
for (const s of ['elife', 'plos']) {
  const o = D.filter(d => d.source === s).map(d => +d.order);
  assert.deepStrictEqual(o, o.slice().sort((a, b) => a - b), s + ': the draw record is out of order');
  assert.strictEqual(new Set(o).size, o.length, s + ': an order is repeated');
}

const count = (k, f) => Object.entries(D.reduce((m, d) => (f(d) && (m[d[k]] = (m[d[k]] || 0) + 1), m), {})).map(([a, b]) => a + ' ' + b).join(', ');
console.log('lay_summaries: ' + T.length + ' texts from ' + Object.keys(arts).length + ' papers; ' + D.length + ' articles touched');
console.log('  set aside: ' + (count('reason', d => d.outcome !== 'used') || 'none'));
console.log('  licences: ' + Object.entries(T.reduce((m, t) => (m[t.licence] = (m[t.licence] || 0) + 1, m), {})).map(([a, b]) => a + ' ' + b / 2).join(', '));

// 4 optional: every DOI resolves to the journal's own site
if (process.argv.includes('--online')) (async () => {
  const bad = [];
  for (const [a, ts] of Object.entries(arts)) {
    const r = await fetch('https://doi.org/' + ts[0].doi, { redirect: 'follow', headers: { 'user-agent': 'topicemphasis-check/1.0' } });
    const to = r.url;
    const want = ts[0].journal === 'eLife' ? /elifesciences\.org\/articles\// : ts[0].journal === 'PLOS Biology' ? /journals\.plos\.org\/plosbiology\// : /journals\.plos\.org\/ploscompbiol\//;
    await r.body?.cancel();
    if (!want.test(to)) bad.push(a + ' -> ' + to);
  }
  assert.deepStrictEqual(bad, [], 'DOIs that do not resolve to their journal');
  console.log('  every DOI resolves to its journal');
})();
