#!/usr/bin/env node
// Keeps every statement of a figure in step with what the build counts.
//
//   node tools/sync_figures.js            check, and say what is out of step (exit 1)
//   node tools/sync_figures.js --write    rewrite the figures in README.md, then check
//
// A figure about the repository is counted once, by figures() in build.py, and written into index.html as const APP.
// The page reads it from there. This script reads it from there too, adds the two counts that are defined in the
// interface code (lenses and their groups), and holds three other places to it:
//
//   README.md       each rule below is a sentence of the README with its figures. --write puts the figures in.
//                   A rule that matches nothing is an error, so a reworded sentence cannot slip out of the check.
//   mcp/guide.json  the Guide as it was last exported from the page, which needs a browser. It is only checked: if a
//                   figure in it is out of step, export it again (mcp/export_guide.py, then tools/build_api.py).
//   src/            no figure may be typed by hand in src/body.html or src/ui.js. A number in front of one of the
//                   unit phrases below is an error there, unless it is a published fact on the short list at the foot.
//
// How a number is written follows numWord() in src/ui.js, which follows APA Style: words for zero through nine,
// numerals from 10, and always a numeral in front of a unit of measurement such as MB.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

/* ---------- the figures, and how a number is written and read ---------- */
function figures() {
  const m = read('index.html').match(/const APP=(\{[^\n;]+\});/); if (!m) throw new Error('index.html has no const APP: run python3 build.py');
  const F = JSON.parse(m[1]), ui = read('src/ui.js');
  // the lenses and the groups of the rail are defined in the interface code, so they are counted by running that definition
  const L = new Function('fig', 'figN', 'figSize', ui.slice(ui.indexOf('const LENSES=['), ui.indexOf('const FOLD=')) + '\nreturn LENSES;')(k => F[k], k => String(F[k]), () => '');   // a lens may state a figure
  F.lenses = L.length; F.lensGroups = new Set(L.map(l => l.g)).size;
  return F;
}
// the page's own function, so that there is one rule for writing a number and not two
const numWord = (() => { const ui = read('src/ui.js'); return new Function(ui.slice(ui.indexOf('function numWord('), ui.indexOf('function figN(')) + '\nreturn numWord;')(); })();
const WORDS = Array.from({ length: 10 }, (_, n) => numWord(n));
const NUM = '(?:\\d[\\d,]*|' + WORDS.join('|') + ')';                                    // a number as prose may write it
// what number a piece of text states: a numeral, with or without commas, or a word below ten
function reads(t) { const s = String(t).trim().toLowerCase(), w = WORDS.indexOf(s); return w >= 0 ? w : /^\d[\d,]*$/.test(s) ? Number(s.replace(/,/g, '')) : null; }
// is this the right way to write n? In front of a unit a numeral, and otherwise as numWord() gives it. A capital is allowed, for the start of a sentence.
function written(t, n, unit) { const want = unit ? String(n) : numWord(n), s = String(t).trim(); return s === want || (!unit && s.charAt(0).toLowerCase() + s.slice(1) === want); }
// why a piece of text is not the right statement of n, or '' if it is
function fault(t, n, unit) { const got = reads(t);
  if (got === null) return '“' + t + '” is not a number';
  if (got !== n) return 'says ' + t + ' where the build counts ' + (unit ? n : numWord(n));
  if (!written(t, n, unit)) return 'writes ' + t + ' where ' + (unit ? 'a numeral goes in front of a unit' : n < 10 ? 'a number below ten is a word' : 'a number from 10 is a numeral') + ': ' + (unit ? n : numWord(n));
  return ''; }

/* ---------- the sentences of the README that state a figure ---------- */
// Each capture is one figure, in order. kind: 'count' is written by numWord(), 'size' is a numeral in front of MB, 'text' is copied as it is.
const RULES = [
  { name: 'the version, in the citation', re: /\(Version ([\d.]+)\) \[Computer software\]/g, parts: [['v', 'text']] },
  { name: 'the version, in the BibTeX entry', re: /version = \{([\d.]+)\}/g, parts: [['v', 'text']] },
  { name: 'the lenses and their groups', re: new RegExp('The page has \\*\\*(' + NUM + ') lenses\\*\\* in (' + NUM + ') groups', 'g'), parts: [['lenses', 'count'], ['lensGroups', 'count']] },
  { name: 'the phrase bank, in the table of optional data', re: new RegExp('Phrase bank: (' + NUM + ') sentence frames in (' + NUM + ') groups', 'g'), parts: [['phr', 'count'], ['phrCats', 'count']] },
  { name: 'the phrase bank, in the table of the workbench', re: new RegExp('\\| Phrases \\| (' + NUM + ') sentence frames in (' + NUM + ') groups', 'g'), parts: [['phr', 'count'], ['phrCats', 'count']] },
  { name: 'what the meaning model downloads', re: /The first use downloads (\d+) MB for the model \((\d+) MB on the graphics processor\) and (\d+) MB for the program that runs it/g, parts: [['meanMb', 'size'], ['meanGpuMb', 'size'], ['runtimeMb', 'size']] },
  { name: 'what the entailment model downloads', re: /\), (\d+) MB, loaded only when asked for\)/g, parts: [['nliMb', 'size']] },
  { name: 'the passages of the validation', re: new RegExp('(' + NUM + ') passages of the CLEAR corpus', 'g'), parts: [['passages', 'count']] },
];

/* ---------- unit phrases: a number in front of one of these is a figure of the build ---------- */
// keys: the figures such a number may be. One capture, the number.
const UNITS = [
  { name: 'a size in MB', re: /(\d[\d,.]*) ?MB\b/g, keys: ['meanMb', 'meanGpuMb', 'runtimeMb', 'nliMb', 'harperMb'], unit: true },
  { name: 'a size in KB', re: /(\d[\d,.]*) ?KB\b/g, keys: [], unit: true },
  { name: 'sentence frames', re: new RegExp('\\b(' + NUM + ') (?:academic )?sentence frames', 'gi'), keys: ['phr'] },
  { name: 'the passages of the validation', re: new RegExp('\\b(' + NUM + ') (?:school (?:reading )?passages|reading passages|passages of the CLEAR corpus)', 'gi'), keys: ['passages'] },
  { name: 'expressions of two words or more', re: new RegExp('\\b(' + NUM + ') expressions of two words', 'gi'), keys: ['mwe'] },
  { name: 'headwords', re: new RegExp('\\b(' + NUM + ') headwords', 'gi'), keys: ['awl'] },
  { name: 'shell nouns', re: new RegExp('\\b(' + NUM + ') shell nouns', 'gi'), keys: ['shell'] },
  { name: 'metadiscourse items', re: new RegExp('\\b(' + NUM + ') metadiscourse items', 'gi'), keys: ['md'] },
  { name: 'plain-language pairs', re: new RegExp('\\b(' + NUM + ') plain-language pairs', 'gi'), keys: ['plain'] },
  { name: 'hidden-verb phrases', re: new RegExp('\\b(' + NUM + ') hidden-verb phrases', 'gi'), keys: ['hidden'] },
  { name: 'connectives', re: new RegExp('\\b(' + NUM + ') (?:sense-tagged |English )?connectives', 'gi'), keys: ['conn'] },
  { name: 'ratings of valence, arousal and dominance', re: new RegExp('\\b(' + NUM + ') (?:affect ratings|valence, arousal and dominance ratings)', 'gi'), keys: ['vad'] },
  { name: 'sequences of the Academic Formulas List', re: new RegExp('\\b(' + NUM + ') (?:word )?sequences', 'gi'), keys: ['afl'] },
  { name: 'syllable counts', re: new RegExp('\\b(' + NUM + ') (?:CMU )?syllable counts', 'gi'), keys: ['syl'] },
  { name: 'the words of a word list', re: new RegExp('List \\((' + NUM + ') (?:everyday |cross-disciplinary academic |academic )?words', 'g'), keys: ['ngsl', 'nawl'] },
  { name: 'the words of the lexicon', re: new RegExp('lexicon (?:of |\\()(' + NUM + ') (?:English )?words', 'gi'), keys: ['brill'] },
];

/* ---------- published facts: numbers that look like figures of the build and are not ---------- */
// file, the text exactly as it is written, and where the number comes from. Keep this list short.
const PUBLISHED = [
  { file: 'src/ui.js', text: 'Norms of valence, arousal, and dominance for 13,915 English lemmas', why: 'The title of a cited article, as its authors give it (Warriner, Kuperman & Brysbaert 2013).' },
  { file: 'src/ui.js', text: 'ycd2016. <i>shellnouns</i>: 959 shell nouns with their frequency statistics [Data set]', why: 'The title of a cited data set, as its authors give it.' },
  { file: 'src/ui.js', text: 'a corpus of 4,724 reading passages', why: 'The size of the CLEAR corpus as published (Crossley et al. 2023). Later studies give 4,724 excerpts; the paper itself was not opened when this was listed. The validation here ran on fewer, and that figure is counted.' },
];

/* ---------- the checks ---------- */
function hits(text, U) { const out = []; U.re.lastIndex = 0; let m; while ((m = U.re.exec(text))) out.push({ at: m.index, text: m[0], num: m[1] }); return out; }
const near = (t, i) => t.slice(Math.max(0, i - 40), i + 70).replace(/\s+/g, ' ');

// The rules, run over the text of the README: what is out of step, and the text with the figures put in.
function applyRules(md, F) { const errs = []; let out = md;
  for (const R of RULES) { let n = 0;
    out = out.replace(R.re, (all, ...g) => { n++; let fixed = all, from = 0;
      R.parts.forEach(([key, kind], i) => { const want = kind === 'count' ? numWord(F[key]) : String(F[key]), got = g[i];
        const bad = kind === 'text' ? (got === want ? '' : 'says ' + got + ' where the build has ' + want) : fault(got, F[key], kind === 'size');
        const p = fixed.indexOf(got, from);
        if (bad) { errs.push('README.md, ' + R.name + ': ' + bad); fixed = fixed.slice(0, p) + want + fixed.slice(p + got.length); from = p + want.length; } else from = p + got.length; });
      return fixed; });
    if (!n) errs.push('README.md, ' + R.name + ': the sentence was not found. If it was reworded, change its rule in tools/sync_figures.js'); }
  return { errs, text: out }; }
// README.md against the rules, and then against the unit phrases. With write, the figures are put in first. Text can be handed in, and then no file is touched.
function readme(F, write, text) { let md = text != null ? text : read('README.md'); const covered = [];
  let { errs, text: fixed } = applyRules(md, F);
  if (write) { if (text == null && fixed !== md) fs.writeFileSync(path.join(ROOT, 'README.md'), fixed); md = fixed; errs = errs.filter(e => /was not found/.test(e)); }
  // every other number in front of a unit phrase has to be a figure the build counts
  for (const R of RULES) { R.re.lastIndex = 0; let m; while ((m = R.re.exec(md))) covered.push([m.index, m.index + m[0].length]); }
  for (const U of UNITS) for (const h of hits(md, U)) { if (covered.some(([a, b]) => h.at >= a && h.at < b)) continue;
    const ok = U.keys.some(k => !fault(h.num, F[k], U.unit));
    if (!ok) errs.push('README.md: “' + near(md, h.at) + '” states ' + U.name + ' that the build does not count as ' + U.keys.map(k => F[k]).join(' or ') + '. Give the sentence a rule, or take the number out'); }
  return errs; }

// mcp/guide.json: text exported from the page. Every number in front of a unit phrase has to be a figure the build counts, written as the page writes it.
function guide(F, text) { const errs = [], strings = []; (function walk(o) { if (typeof o === 'string') strings.push(o); else if (o && typeof o === 'object') Object.values(o).forEach(walk); })(JSON.parse(text != null ? text : read('mcp/guide.json')));
  for (const s of strings) for (const U of UNITS) for (const h of hits(s, U)) if (!U.keys.some(k => !fault(h.num, F[k], U.unit)))
    errs.push('mcp/guide.json: “' + near(s, h.at) + '” is out of step with the build (' + U.keys.map(k => k + ' ' + F[k]).join(', ') + '). Export the guide again: python3 mcp/export_guide.py, then python3 tools/build_api.py');
  return errs; }

// src/body.html and src/ui.js: no figure typed by hand, every figure asked for is one the build counts, and none below ten in the markup.
function sources(F, over) { const errs = [], body = over && over.body != null ? over.body : read('src/body.html'), ui = over && over.ui != null ? over.ui : read('src/ui.js'), html = read('index.html');
  for (const [file, text] of [['src/body.html', body], ['src/ui.js', ui]]) for (const U of UNITS) for (const h of hits(text, U)) {
    const lo = Math.max(0, h.at - 60), ctx = text.slice(lo, h.at + h.text.length + 60);
    if (PUBLISHED.some(p => p.file === file && p.text.includes(h.text) && ctx.includes(p.text))) continue;
    errs.push(file + ': “' + near(text, h.at) + '” types ' + U.name + ' by hand. ' + (file === 'src/body.html' ? 'Write {{fig:key}}' : 'Use fig() for a size and figN() for a count') + ', or, if it is a published fact, list it under PUBLISHED with its source'); }
  for (const p of PUBLISHED) if (!(p.file === 'src/ui.js' ? ui : read(p.file)).includes(p.text)) errs.push('tools/sync_figures.js lists a published fact that is no longer in ' + p.file + ': “' + p.text + '”');
  for (const m of body.matchAll(/\{\{fig:([A-Za-z0-9]+)\}\}/g)) { if (typeof F[m[1]] !== 'number') errs.push('src/body.html asks for a figure the build does not count: ' + m[1]); else if (F[m[1]] < 10) errs.push('src/body.html asks for ' + m[1] + ', which is below ten and is written as a word: state it from src/ui.js with figN()'); }
  for (const m of ui.matchAll(/\bfigN?\('([A-Za-z0-9]+)'\)/g)) if (F[m[1]] == null) errs.push('src/ui.js reads a figure the build does not count: ' + m[1]);
  // a size is read by the path its loader fetches, and the build has to have measured that file
  const paths = [...ui.matchAll(/figSize\('([^']+)'\)/g)].map(m => m[1]).concat([...ui.matchAll(/\bf:'(data\/[^']+)'/g)].map(m => m[1]), ((ui.match(/NORMF=\{([^}]*)\}/) || [])[1] || '').split(',').map(x => 'data/norms/' + (x.split(":'")[1] || '').replace(/'$/, '')).filter(x => x !== 'data/norms/'));
  for (const f of paths) if (!F.sizes || F.sizes[f] == null) errs.push('src/ui.js states the size of ' + f + ', which the build did not measure: it measures the files that src/ui.js names by their whole path');
  // a figure of 100 or more is never typed, whatever words follow it: its value in running text is an error unless it is a published fact
  for (const [file, text] of [['src/body.html', body], ['src/ui.js', ui]]) for (const [k, v] of Object.entries(F)) { if (typeof v !== 'number' || v < 100) continue;
    for (const form of [...new Set([v.toLocaleString('en'), String(v)])]) { const re = new RegExp('(?<=[ (])' + form + '(?= [A-Za-z])', 'g'); let m;
      while ((m = re.exec(text))) { const ctx = text.slice(Math.max(0, m.index - 90), m.index + form.length + 90); if (PUBLISHED.some(p => p.file === file && ctx.includes(p.text))) continue;
        errs.push(file + ': “' + near(text, m.index) + '” types the figure ' + k + ' (' + form + ') by hand. Use figN(), or list it under PUBLISHED with its source'); } } }
  // a number that begins a sentence is written in words whatever its size, so a figure is not put there: the sentence is turned round
  for (const m of body.matchAll(/\{\{fig:[A-Za-z0-9]+\}\}/g)) { const prev = body.slice(Math.max(0, m.index - 120), m.index).replace(/<[^>]*>/g, ' ').replace(/^[^>]*>/, '').trim(); if (prev === '' || /[.!?]["”’)]*$/.test(prev)) errs.push('src/body.html: a figure begins a sentence at “' + near(body, m.index) + '”. Turn the sentence round'); }
  for (const m of ui.matchAll(/(?:[.!?] |<(?:p|li|td|th|div|span)[^>]*>)'\+figN?\('/g)) errs.push('src/ui.js: a figure begins a sentence at “' + near(ui, m.index) + '”. Turn the sentence round');
  if (/\{\{fig:/.test(html)) errs.push('index.html still has a figure that was not filled in: run python3 build.py');
  if (/\b(?:appN|fmtN)\(/.test(ui)) errs.push('src/ui.js reads a figure with a typed fallback: use fig() or figN()');
  return errs; }

function check(write) { const F = figures(); return [...readme(F, !!write), ...guide(F), ...sources(F)]; }
module.exports = { figures, numWord, reads, written, fault, check, applyRules, readme, guide, sources, RULES, UNITS, PUBLISHED };

if (require.main === module) { const write = process.argv.includes('--write'), errs = check(write);
  if (errs.length) { console.error(errs.length + ' statement' + (errs.length === 1 ? '' : 's') + ' of a figure out of step:\n  ' + errs.join('\n  ')); process.exit(1); }
  console.log('Every figure in README.md, mcp/guide.json and src/ is the one the build counts' + (write ? ' (README.md was written).' : '.')); }
