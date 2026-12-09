#!/usr/bin/env node
/* topic-emphasis: run the Topic & Emphasis rules over a set of texts and get tidy tables back.

   No dependencies, no network, nothing written outside the folder you name with --out.
   The same text always gives the same output, byte for byte.

   topic-emphasis analyse essays/ --out results/        four CSV files and a datapackage.json
   topic-emphasis analyse draft.txt                     the documents table, as CSV, on standard output
   cat draft.txt | topic-emphasis analyse - --table notes --format jsonl
   topic-emphasis analyse corpus.csv --id-col doc_id --text-col text --out results/
   topic-emphasis schema                                the columns of every table, as a Frictionless Data Package
*/
'use strict';
const fs = require('fs'), path = require('path');
const TE = require(path.join(__dirname, '..', 'api', 'topic-emphasis.bundle.js'));

const HELP = `topic-emphasis ${TE.version}
Counts and notes for a set of texts, as tidy tables.

Usage
  topic-emphasis analyse <input>... [options]
  topic-emphasis schema [--no-text]
  topic-emphasis version

Input (any mix)
  file.txt, file.md      one document each; its identifier is the path as you gave it
  folder                 every .txt and .md file inside it, at any depth, in sorted order
  file.csv               one document for each row; columns named by --id-col and --text-col
  file.jsonl, .ndjson    one JSON object on each line, with the same two fields
  -                      standard input, as one document (identifier "stdin")

Options
  --out DIR              write documents, sentences, notes and terms there, with a datapackage.json
  --format F             csv (default), jsonl, json, or sarif (the notes only, SARIF 2.1.0)
  --table T              without --out: which table to print. documents (default), sentences, notes or terms
  --no-text              leave the words of the texts out of the tables
  --id-col NAME          identifier column of a CSV or JSONL input (default doc_id)
  --text-col NAME        text column of a CSV or JSONL input (default text)
  --claim "..."          the central claim, for the Claim tracer notes (applied to every document)
  --kind K               abstract, intro or paper: the kind of text, so that missing moves are noted
  --ext LIST             file endings read from a folder (default .txt,.md)
  --quiet                no progress on standard error
  -h, --help             this text
  -V, --version          the version

Exit status: 0 done, 1 an input could not be read, 2 the command was not understood.
Documentation: https://github.com/benmarwick/topic-and-emphasis/blob/main/docs/researchers.md`;

function fail(code, msg) { process.stderr.write('topic-emphasis: ' + msg + '\n'); process.exit(code); }
/* RFC 4180: quoted fields, doubled quotes, line breaks inside quotes. */
function parseCSV(s) { if (s.charCodeAt(0) === 0xfeff) s = s.slice(1); const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < s.length; i++) { const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.length > 1 || row[0] !== '') rows.push(row); row = []; } else cur += c; }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); } return rows; }
function walk(dir, exts, out) { fs.readdirSync(dir, { withFileTypes: true }).map(e => e.name).sort().forEach(n => { const p = path.join(dir, n), st = fs.statSync(p); if (st.isDirectory()) walk(p, exts, out); else if (exts.includes(path.extname(n).toLowerCase())) out.push(p); }); return out; }

function main(argv) {
  const cmd = argv[0];
  if (!cmd || cmd === '-h' || cmd === '--help' || cmd === 'help') { process.stdout.write(HELP + '\n'); return; }
  if (cmd === '-V' || cmd === '--version' || cmd === 'version') { process.stdout.write(TE.version + '\n'); return; }
  const o = { out: null, format: 'csv', table: 'documents', text: true, id: 'doc_id', col: 'text', claim: '', kind: '', ext: '.txt,.md', quiet: false }, inputs = [];
  const VAL = { '--out': 'out', '--format': 'format', '--table': 'table', '--id-col': 'id', '--text-col': 'col', '--claim': 'claim', '--kind': 'kind', '--ext': 'ext' };
  for (let i = 1; i < argv.length; i++) { const a = argv[i], eq = a.indexOf('='), k = a.startsWith('--') && eq > 0 ? a.slice(0, eq) : a;
    if (VAL[k]) { const v = eq > 0 && a.startsWith('--') ? a.slice(eq + 1) : argv[++i]; if (v == null) fail(2, k + ' needs a value. Try --help.'); o[VAL[k]] = v; }
    else if (a === '--no-text') o.text = false; else if (a === '--quiet' || a === '-q') o.quiet = true; else if (a === '-h' || a === '--help') { process.stdout.write(HELP + '\n'); return; }
    else if (a === '-' || !a.startsWith('-')) inputs.push(a); else fail(2, 'unknown option ' + a + '. Try --help.'); }
  if (cmd === 'schema') { process.stdout.write(JSON.stringify(TE.datapackage({ include_text: o.text }), null, 2) + '\n'); return; }
  if (cmd !== 'analyse' && cmd !== 'analyze') fail(2, 'unknown command "' + cmd + '". Try --help.');
  if (!['csv', 'jsonl', 'json', 'sarif'].includes(o.format)) fail(2, '--format must be csv, jsonl, json or sarif.');
  if (!TE.tables.includes(o.table)) fail(2, '--table must be documents, sentences, notes or terms.');
  if (o.kind && !['abstract', 'intro', 'paper'].includes(o.kind)) fail(2, '--kind must be abstract, intro or paper.');
  if (!inputs.length) fail(2, 'no input. Give a file, a folder, or - for standard input. Try --help.');

  /* gather the documents, in the order given; a folder in sorted order */
  const docs = [], exts = o.ext.split(',').map(x => x.trim().toLowerCase()).filter(Boolean).map(x => x[0] === '.' ? x : '.' + x), px = p => p.split(path.sep).join('/');
  const rowsIn = (p, rows) => rows.forEach((x, n) => { if (x[o.col] == null) fail(1, p + ': record ' + (n + 1) + ' has no "' + o.col + '" field. Name it with --text-col.'); docs.push({ doc_id: x[o.id] == null || x[o.id] === '' ? px(p) + '#' + (n + 1) : String(x[o.id]), text: String(x[o.col]), source: px(p) }); });
  for (const p of inputs) {
    try {
      if (p === '-') { docs.push({ doc_id: 'stdin', text: fs.readFileSync(0, 'utf8'), source: '-' }); continue; }
      const st = fs.statSync(p), e = path.extname(p).toLowerCase();
      if (st.isDirectory()) walk(p, exts, []).forEach(f => docs.push({ doc_id: px(f), text: fs.readFileSync(f, 'utf8'), source: px(f) }));
      else if (e === '.csv') { const R = parseCSV(fs.readFileSync(p, 'utf8')), H = R.shift() || []; if (!H.includes(o.col)) fail(1, p + ': no column "' + o.col + '". Its columns are: ' + H.join(', ') + '. Name the text column with --text-col.'); rowsIn(p, R.map(r => Object.fromEntries(H.map((h, i) => [h, r[i]])))); }
      else if (e === '.jsonl' || e === '.ndjson') rowsIn(p, fs.readFileSync(p, 'utf8').split(/\r?\n/).filter(l => l.trim()).map((l, n) => { try { return JSON.parse(l); } catch (err) { fail(1, p + ': line ' + (n + 1) + ' is not JSON.'); } }));
      else docs.push({ doc_id: px(p), text: fs.readFileSync(p, 'utf8'), source: px(p) });
    } catch (err) { fail(1, 'cannot read ' + p + ': ' + err.message); }
  }
  if (!docs.length) fail(1, 'no documents found in the input.');
  { const seen = new Set(); docs.forEach(d => { if (seen.has(d.doc_id)) fail(1, 'two documents share the identifier "' + d.doc_id + '". Identifiers must differ.'); seen.add(d.doc_id); }); }

  const R = { documents: [], sentences: [], notes: [], terms: [] }, forSarif = [];
  docs.forEach((d, n) => { const a = TE.analyse(d.text.replace(/^﻿/, ''), { doc_id: d.doc_id, claim: o.claim, kind: o.kind, include_text: o.text });
    R.documents.push(a.document); a.sentences.forEach(s => R.sentences.push(s)); a.notes.forEach(x => R.notes.push(x)); a.terms.forEach(x => R.terms.push(x));
    if (o.format === 'sarif' || o.out) forSarif.push({ uri: d.source === '-' ? 'stdin' : d.source + (d.source !== d.doc_id ? '#' + encodeURIComponent(d.doc_id) : ''), text: d.text, document: a.document, sentences: a.sentences, notes: a.notes });
    if (!o.quiet && (docs.length > 20 ? (n + 1) % 20 === 0 || n + 1 === docs.length : true)) process.stderr.write('  ' + (n + 1) + ' of ' + docs.length + '  ' + d.doc_id + '\n'); });

  const render = t => o.format === 'jsonl' ? R[t].map(x => JSON.stringify(x) + '\n').join('') : TE.csv(t, R[t], o.text);
  if (o.out) { fs.mkdirSync(o.out, { recursive: true });
    if (o.format === 'json') fs.writeFileSync(path.join(o.out, 'results.json'), JSON.stringify(Object.assign({ engine_version: TE.version }, R), null, 1) + '\n');
    else if (o.format === 'sarif') fs.writeFileSync(path.join(o.out, 'notes.sarif'), JSON.stringify(TE.sarif(forSarif), null, 1) + '\n');
    else { const ext = o.format === 'jsonl' ? '.jsonl' : '.csv'; TE.tables.forEach(t => fs.writeFileSync(path.join(o.out, t + ext), render(t)));
      if (o.format === 'csv') fs.writeFileSync(path.join(o.out, 'datapackage.json'), JSON.stringify(TE.datapackage({ include_text: o.text, inputs: docs.map((d, i) => ({ doc_id: d.doc_id, source: d.source, sha256: R.documents[i].text_sha256 })) }), null, 2) + '\n'); }
    if (!o.quiet) process.stderr.write('wrote ' + R.documents.length + ' documents, ' + R.sentences.length + ' sentences, ' + R.notes.length + ' notes and ' + R.terms.length + ' terms to ' + o.out + '\n'); return; }
  process.stdout.write(o.format === 'json' ? JSON.stringify(Object.assign({ engine_version: TE.version }, R), null, 1) + '\n' : o.format === 'sarif' ? JSON.stringify(TE.sarif(forSarif), null, 1) + '\n' : render(o.table));
}
main(process.argv.slice(2));
