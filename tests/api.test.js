// The researcher tools: the one bundle that the command line, R and Python all run, the tables it makes, and the command-line tool itself.
// Run:  node tests/api.test.js
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), assert = require('assert'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const TE = require(path.join(ROOT, 'api', 'topic-emphasis.bundle.js')), CLI = path.join(ROOT, 'cli', 'topic-emphasis.js');
const run = (args, input) => spawnSync(process.execPath, [CLI].concat(args), { input, encoding: 'utf8', maxBuffer: 1 << 26 });

// 1 the bundle and its copies are built from the sources as they stand, and every package carries the same version
{ const py = spawnSync(require('../tools/python_cmd'), [path.join(ROOT, 'tools', 'build_api.py'), '--check'], { encoding: 'utf8' });
  if (py.error) console.log('  (python3 not found: the copies of the bundle were not checked against the sources)'); else assert.strictEqual(py.status, 0, py.stdout + py.stderr);
  const v = read('CITATION.cff').match(/^version:\s*"?([^"\s]+)/m)[1];
  assert.strictEqual(TE.version, v); assert.strictEqual(JSON.parse(read('package.json')).version, v);
  assert.ok(read('python/src/topic_emphasis/_version.py').includes('"' + v + '"')); assert.ok(new RegExp('^Version: ' + v.replace(/\./g, '\\.') + '$', 'm').test(read('r/topicemphasis/DESCRIPTION')));
  for (const c of ['r/topicemphasis/inst/js/topic-emphasis.bundle.js', 'python/src/topic_emphasis/js/topic-emphasis.bundle.js']) assert.strictEqual(read(c), read('api/topic-emphasis.bundle.js'), c + ' differs');
  for (const g of ['r/topicemphasis/tests/testthat/golden', 'python/tests/golden']) for (const f of ['input.jsonl', 'expected.json']) assert.strictEqual(read(g + '/' + f), read('tests/golden/' + f), g + '/' + f + ' differs'); }

// 2 the shared cases: what R and Python are tested against is what the engine gives now
const DOCS = read('tests/golden/input.jsonl').split('\n').filter(l => l.trim()).map(l => JSON.parse(l)), WANT = JSON.parse(read('tests/golden/expected.json'));
const GOT = TE.batch(DOCS);
assert.deepStrictEqual(JSON.parse(JSON.stringify(GOT)), WANT, 'tests/golden/expected.json is out of date. Run: node cli/topic-emphasis.js analyse tests/golden/input.jsonl --format json --quiet > tests/golden/expected.json && python3 tools/build_api.py');
assert.deepStrictEqual(TE.batch(DOCS), GOT, 'two runs differ');

// 3 the tables: every row has exactly the columns of the schema, in order; offsets point at the words
for (const t of TE.tables) { const cols = TE.columns(t); assert.ok(GOT[t].length); for (const r of GOT[t]) assert.deepStrictEqual(Object.keys(r), cols, t); assert.strictEqual(new Set(cols).size, cols.length);
  for (const f of TE.fields[t]) assert.ok(/^[a-z][a-z0-9_]*$/.test(f[0]) && ['string', 'integer', 'number', 'boolean'].includes(f[1]) && f[2].length > 8, t + '.' + f[0]);
  for (const r of GOT[t]) for (const f of TE.fields[t]) { const v = r[f[0]]; if (v == null) continue; assert.ok(f[1] === 'string' ? typeof v === 'string' : f[1] === 'boolean' ? typeof v === 'boolean' : f[1] === 'integer' ? Number.isInteger(v) : typeof v === 'number' && isFinite(v), t + '.' + f[0] + ' = ' + JSON.stringify(v)); } }
{ const text = Object.fromEntries(DOCS.map(d => [d.doc_id, d.text]));
  for (const s of GOT.sentences) assert.strictEqual(text[s.doc_id].slice(s.start, s.end).trim(), s.text);
  for (const n of GOT.notes) if (n.start != null) assert.strictEqual(text[n.doc_id].slice(n.start, n.end), n.marked_text);
  const crypto = require('crypto'); for (const d of GOT.documents) assert.strictEqual(d.text_sha256, crypto.createHash('sha256').update(text[d.doc_id], 'utf8').digest('hex'));
  for (const d of GOT.documents) { assert.strictEqual(d.n_sentences, GOT.sentences.filter(s => s.doc_id === d.doc_id).length); assert.strictEqual(d.notes_total, GOT.notes.filter(n => n.doc_id === d.doc_id).length);
    assert.strictEqual(Object.keys(d).filter(k => /^notes_(?!total)/.test(k)).reduce((a, k) => a + d[k], 0), d.notes_total, 'the notes in each lens do not add up'); } }
// without the text: the same numbers, and no words of the text in any table
{ const bare = TE.batch(DOCS, { include_text: false }); assert.deepStrictEqual(bare.documents, GOT.documents); assert.ok(!('text' in bare.sentences[0]) && !('marked_text' in bare.notes[0]));
  assert.ok(!TE.columns('sentences', false).includes('text'));
  assert.ok(!('word' in bare.terms[0]) && !('term' in bare.terms[0]) && !TE.columns('terms', false).includes('word'));
  assert.deepStrictEqual(bare.terms, GOT.terms.map(({ word, term, ...x }) => x), 'leaving the text out changed a position in the terms table'); }
// the terms table: each word sits in its sentence, and each join points at the same term in the sentence before
{ const S = new Map(GOT.sentences.map(s => [s.doc_id + '|' + s.sentence_id, s])), at = new Map(GOT.terms.map(x => [x.doc_id + '|' + x.sentence_id + '|' + x.word_index, x]));
  assert.deepStrictEqual(TE.tables, ['documents', 'sentences', 'notes', 'terms']);
  for (const x of GOT.terms) { const s = S.get(x.doc_id + '|' + x.sentence_id); assert.ok(s && x.word_index >= 1 && x.word_index <= s.n_words, 'a term outside its sentence');
    assert.ok(s.text.includes(x.word), 'a term not in its sentence: ' + x.word); assert.strictEqual(x.paragraph_id, s.paragraph_id);
    if (x.in_opening) assert.ok(s.opening_start != null && x.word_index >= s.opening_start && x.word_index <= s.opening_end, 'in_opening disagrees with the opening');
    if (x.prev_word_index != null) { const m = at.get(x.doc_id + '|' + (x.sentence_id - 1) + '|' + x.prev_word_index); assert.ok(m && m.term === x.term, 'a join that points at another term'); assert.ok(x.seen_before, 'a joined term not seen before'); } }
  for (const s of GOT.sentences) { if (s.opening_start != null) assert.ok(s.opening_start >= 1 && s.opening_start <= s.opening_end && s.opening_end <= s.n_words);
    if (s.close_start != null) assert.ok(s.close_start >= 1 && s.close_start <= s.close_end && s.close_end <= s.n_words);
    assert.ok(s.progression == null || ['constant', 'linear', 'return', 'named', 'pronoun', 'new'].includes(s.progression), s.progression); }
  assert.ok(GOT.terms.some(x => x.prev_word_index != null) && GOT.sentences.some(s => s.progression)); }

// 4 the bundle needs nothing from Node or a browser, so the engines that R and Python embed can run it
{ const ctx = vm.createContext({}); vm.runInContext(read('api/topic-emphasis.bundle.js'), ctx);
  assert.deepStrictEqual(JSON.parse(vm.runInContext('JSON.stringify(TopicEmphasis.batch(' + JSON.stringify(DOCS) + '))', ctx)), WANT);
  assert.ok(!/\brequire\(|\bprocess\.|\bwindow\.|\blocalStorage\b|\bfetch\(|\bDate\b|Math\.random/.test(read('api/core.js').replace(/\/\*[\s\S]*?\*\//g, '')), 'api/core.js reaches outside the language, or reads the clock'); }

// 4b R's V8 has no Unicode property tables, so the bundle writes \p{L} and its like out as ranges. The result must be what the page's own engine gives.
{ assert.ok(!/\\[pP]\{/.test(read('api/topic-emphasis.bundle.js')), 'a Unicode property escape is left in the bundle');
  const U = JSON.parse(read('api/unicode-ranges.json')); assert.deepStrictEqual(Object.keys(U.ranges).sort(), ['Extended_Pictographic', 'L', 'Lu', 'M', 'N']);
  const one = f => JSON.stringify(read('src/' + f).split(/\s+/).join(' ')), raw = f => JSON.stringify(read('src/' + f).trim());
  const lists = 'const NGSL_RAW=' + one('ngsl.txt') + ';const NAWL_RAW=' + one('nawl.txt') + ';const DALE_RAW=' + one('dalechall.txt') + ';const EXCESS_RAW=' + one('excess.txt') + ';const SYL_RAW=' + raw('syllables.txt') + ';const JARGON_RAW=' + one('jargon.txt') + ';const AKL_RAW=' + raw('akl.txt') + ';const WLISTS_RAW=' + raw('wordlists.txt') + ';';
  const E = new Function(lists + read('src/engine.js') + ';return E;')(), native = require(path.join(ROOT, 'api', 'core.js'))(E, { version: TE.version, lenses: TE.lenses, noteLenses: TE.columns('documents').filter(c => /^notes_(?!total)/.test(c)).map(c => c.slice(6)) });
  const hard = [{ doc_id: 'u', text: 'Müller (2021) and Ångström’s naïve café model — Ωmega, Привет мир, 日本語のテキスト, and e\u0301tude with a combining mark. It’s 90 % right 🌍🚀. Señor Peña’s Zoë said “no”. The Łódź data [@müller2021; @李2020] were re-used.' }, { doc_id: 'r', text: read('CHANGELOG.md').slice(0, 12000) }];
  assert.deepStrictEqual(JSON.parse(JSON.stringify(TE.batch(DOCS.concat(hard)))), JSON.parse(JSON.stringify(native.batch(DOCS.concat(hard)))), 'the bundle and the page’s engine disagree'); }

// 5 the command-line tool
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'te-'));
try {
  const dir = path.join(tmp, 'essays'); fs.mkdirSync(path.join(dir, 'sub'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'b.txt'), DOCS[1].text); fs.writeFileSync(path.join(dir, 'a.md'), DOCS[0].text); fs.writeFileSync(path.join(dir, 'sub', 'c.txt'), DOCS[3].text); fs.writeFileSync(path.join(dir, 'skip.docx'), 'x');
  const out1 = path.join(tmp, 'o1'), out2 = path.join(tmp, 'o2');
  let r = run(['analyse', dir, '--out', out1, '--quiet']); assert.strictEqual(r.status, 0, r.stderr); r = run(['analyse', dir, '--out', out2, '--quiet']); assert.strictEqual(r.status, 0, r.stderr);
  assert.deepStrictEqual(fs.readdirSync(out1).sort(), ['datapackage.json', 'documents.csv', 'notes.csv', 'sentences.csv', 'terms.csv']);
  for (const f of fs.readdirSync(out1)) assert.strictEqual(fs.readFileSync(path.join(out1, f), 'utf8').split(out1).join(''), fs.readFileSync(path.join(out2, f), 'utf8').split(out2).join(''), f + ' differs between two runs');
  const docsCsv = fs.readFileSync(path.join(out1, 'documents.csv'), 'utf8').split('\n'); assert.strictEqual(docsCsv[0], TE.columns('documents').join(',')); assert.strictEqual(docsCsv.length, 5);
  assert.deepStrictEqual(docsCsv.slice(1, 4).map(l => path.basename(l.split(',')[0])), ['a.md', 'b.txt', 'c.txt'], 'a folder is not read in sorted order');
  const pkg = JSON.parse(fs.readFileSync(path.join(out1, 'datapackage.json'), 'utf8')); assert.strictEqual(pkg.profile, 'tabular-data-package'); assert.deepStrictEqual(pkg.resources.map(x => x.name), TE.tables);
  assert.ok(!/"(?:created|date|time)"/.test(JSON.stringify(pkg)), 'the data package carries a date, so two runs differ'); assert.strictEqual(pkg.inputs.length, 3); assert.strictEqual(pkg.resources[0].schema.fields.length, TE.columns('documents').length);
  // standard input, one table, JSON Lines
  r = run(['analyse', '-', '--table', 'notes', '--format', 'jsonl', '--quiet'], DOCS[0].text); assert.strictEqual(r.status, 0, r.stderr);
  const lines = r.stdout.trim().split('\n').map(l => JSON.parse(l)); assert.deepStrictEqual(lines.map(n => n.finding), WANT.notes.filter(n => n.doc_id === 'cap').map(n => n.finding)); assert.ok(lines.every(n => n.doc_id === 'stdin'));
  // a CSV with a quoted line break, and columns under other names
  const csv = path.join(tmp, 'c.csv'); fs.writeFileSync(csv, 'id,body,grade\r\nx1,"Rents rose, we think.\nMoves fell.",A\r\nx2,"She said ""no"".",B\r\n');
  r = run(['analyse', csv, '--id-col', 'id', '--text-col', 'body', '--format', 'json', '--quiet']); assert.strictEqual(r.status, 0, r.stderr);
  { const j = JSON.parse(r.stdout); assert.deepStrictEqual(j.documents.map(d => d.doc_id), ['x1', 'x2']); assert.strictEqual(j.documents[0].n_sentences, 2); assert.strictEqual(j.sentences[2].text, 'She said "no".'); }
  r = run(['analyse', csv, '--quiet']); assert.strictEqual(r.status, 1); assert.ok(/no column "text"/.test(r.stderr));
  // JSON Lines in, the same rows as the shared cases
  r = run(['analyse', path.join(ROOT, 'tests', 'golden', 'input.jsonl'), '--format', 'json', '--quiet']); assert.deepStrictEqual(JSON.parse(r.stdout), WANT);
  // SARIF 2.1.0
  r = run(['analyse', dir, '--format', 'sarif', '--quiet']); assert.strictEqual(r.status, 0, r.stderr);
  { const s = JSON.parse(r.stdout), R = s.runs[0]; assert.strictEqual(s.version, '2.1.0'); assert.ok(/sarif-2\.1\.0/.test(s.$schema)); assert.strictEqual(R.tool.driver.name, 'Topic & Emphasis'); assert.strictEqual(R.tool.driver.version, TE.version);
    assert.strictEqual(R.results.length, WANT.notes.filter(n => n.doc_id !== 'short').length); assert.strictEqual(R.artifacts.length, 3);
    for (const x of R.results) { assert.strictEqual(R.tool.driver.rules[x.ruleIndex].id, x.ruleId); assert.ok(['note', 'warning'].includes(x.level) && x.message.text); const g = x.locations[0].physicalLocation.region; assert.ok(g.startLine >= 1 && g.startColumn >= 1 && g.charOffset >= 0 && g.charLength >= 0); }
    assert.ok(R.tool.driver.rules.every(q => /^https:\/\/benmarwick\.github\.io\/topic-and-emphasis\/#lens-[a-z0-9-]+$/.test(q.helpUri))); }
  // without the text
  r = run(['analyse', dir, '--table', 'sentences', '--no-text', '--quiet']); assert.ok(!/,text$/.test(r.stdout.split('\n')[0]) && !/Rent caps/.test(r.stdout));
  // what a user gets wrong
  assert.strictEqual(run(['analyse']).status, 2); assert.strictEqual(run(['analyse', dir, '--frmat', 'csv']).status, 2); assert.strictEqual(run(['frobnicate']).status, 2); assert.strictEqual(run(['analyse', path.join(tmp, 'nope.txt'), '--quiet']).status, 1);
  assert.strictEqual(run(['--version']).stdout.trim(), TE.version); assert.ok(/Usage/.test(run(['--help']).stdout)); assert.strictEqual(JSON.parse(run(['schema']).stdout).resources.length, 4);
  fs.writeFileSync(path.join(tmp, 'dup.jsonl'), '{"doc_id":"a","text":"One."}\n{"doc_id":"a","text":"Two."}\n'); r = run(['analyse', path.join(tmp, 'dup.jsonl'), '--quiet']); assert.strictEqual(r.status, 1); assert.ok(/share the identifier/.test(r.stderr));
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }

// 6 the documentation shows commands that exist
{ const doc = read('docs/researchers.md'); for (const w of ['topic-emphasis analyse', 'te_analyse(', 'te.analyse(', 'datapackage.json', 'SARIF', 'text_sha256', 'remotes::install_github', 'pip install']) assert.ok(doc.includes(w), 'docs/researchers.md does not mention ' + w);
  for (const f of ['docs/examples/analyse_corpus.R', 'docs/examples/analyse_corpus.py', 'docs/examples/analyse_corpus.qmd', 'docs/examples/analyse.sh']) assert.ok(fs.existsSync(path.join(ROOT, f)), f + ' is missing');
  for (const m of doc.matchAll(/`([a-z_]+)`(?= \|)/g)) { const c = m[1]; assert.ok(TE.tables.some(t => TE.columns(t).includes(c)) || /^notes_/.test(c), 'docs/researchers.md names a column that does not exist: ' + c); } }
console.log('api.test.js: one bundle in three places, ' + DOCS.length + ' shared cases (' + GOT.sentences.length + ' sentences, ' + GOT.notes.length + ' notes, ' + GOT.terms.length + ' terms), ' + TE.columns('documents').length + ' + ' + TE.columns('sentences').length + ' + ' + TE.columns('notes').length + ' + ' + TE.columns('terms').length + ' columns, the command-line tool, SARIF, and a bare JavaScript engine.');
