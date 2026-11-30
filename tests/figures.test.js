// The figures the page, the README and the exported guide state about the project and its data. Each is counted once, by figures()
// in build.py, and nothing else may type one: tools/sync_figures.js holds every other statement to it.  Run:  node tests/figures.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const S = require('../tools/sync_figures.js'), F = S.figures(), ui = read('src/ui.js'), body = read('src/body.html'), md = read('README.md');

// 1. How a number is written and read. The rule is APA Style's: words for zero through nine, numerals from 10 with commas from 1,000,
//    and a numeral in front of a unit of measurement. The function is the page's own, read out of src/ui.js.
assert.ok(ui.includes('function numWord(n){') && /Numbers and Statistics Guide, 7th edition; Publication Manual, sections 6\.32 to 6\.35/.test(ui), 'numWord() no longer names the guidance it follows');
assert.deepStrictEqual([0, 1, 9, 10, 33, 999, 1000, 4721, 53885].map(S.numWord), ['zero', 'one', 'nine', '10', '33', '999', '1,000', '4,721', '53,885']);
assert.deepStrictEqual(['eight', 'Eight', '33', '4,721', '4721', 'thirty', ''].map(S.reads), [8, 8, 33, 4721, 4721, null, null], 'reads() takes a word below ten or a numeral');
assert.ok(S.written('eight', 8) && S.written('Eight', 8) && !S.written('8', 8), 'a number below ten is a word, with a capital allowed');
assert.ok(S.written('33', 33) && S.written('4,721', 4721) && !S.written('4721', 4721), 'a number from 10 is a numeral, with commas from 1,000');
assert.ok(S.written('8', 8, true) && !S.written('eight', 8, true), 'in front of a unit a number is a numeral whatever its size');
assert.strictEqual(S.fault('eight', 8), ''); assert.ok(/a number below ten is a word: eight/.test(S.fault('8', 8))); assert.ok(/says nine where the build counts eight/.test(S.fault('nine', 8)));
assert.ok(/a numeral goes in front of a unit/.test(S.fault('eight', 8, true))); assert.ok(/is not a number/.test(S.fault('thirty', 33)));

// 2. The figures are the files' own. A recount here, apart from the build's, for the lists; the build's sizes are whole numbers of MB.
const lines = f => read(f).split(/\r?\n/).filter(l => l.trim() && !l.startsWith('#')).length, words = f => read(f).trim().split(/\s+/).length, J = f => JSON.parse(read(f));
const phr = J('data/phrases/academic-phrases.json'), awl = J('data/lists/awl.json'), mdl = J('data/lists/metadiscourse_hyland2005.json'), pw = J('data/lists/plain_words.json');
const recount = { ngsl: words('src/ngsl.txt'), nawl: words('src/nawl.txt'), syl: words('src/syllables.txt'), phr: phr.cats.reduce((a, c) => a + c.items.length, 0), phrCats: phr.cats.length,
  awl: Object.values(awl.sublists).reduce((a, x) => a + Object.keys(x).length, 0), afl: J('data/lists/afl.json').formulas.length,
  md: ['interactive', 'interactional'].reduce((a, g) => a + Object.values(mdl[g] || {}).reduce((b, x) => b + x.length, 0), 0), mdKinds: ['interactive', 'interactional'].reduce((a, g) => a + Object.keys(mdl[g] || {}).length, 0),
  plain: pw.simple.length, hidden: pw.hidden.length, conn: J('data/lists/connectives_en_dimlex.json').items.length, shell: J('data/lists/shell_nouns.json').items.length,
  brill: lines('data/pos/brill-lexicon.txt'), vad: lines('data/norms/vad_Warriner_et_al_2013.tsv') - 1, mwe: lines('data/norms/mwe_concreteness_Muraki_et_al_2022.tsv') - 1, passages: J('tests/validation/results.json').passages };
for (const k in recount) assert.strictEqual(F[k], recount[k], 'the build counts ' + k + ' as ' + F[k] + ' and the files give ' + recount[k]);
for (const k of ['meanMb', 'meanGpuMb', 'runtimeMb', 'nliMb', 'harperMb']) assert.ok(Number.isInteger(F[k]) && F[k] > 0, k + ' is not a whole number of MB above nought');
// the size of an optional file is the file's own, by the path its loader fetches
for (const [f, b] of Object.entries(F.sizes)) assert.strictEqual(b, fs.statSync(path.join(ROOT, f)).size, 'the build measured ' + f + ' as ' + b + ' bytes');
const figSize = new Function('APP', ui.slice(ui.indexOf('function figSize('), ui.indexOf('\n', ui.indexOf('function figSize('))) + '\nreturn figSize;')(F);
assert.strictEqual(figSize('data/pos/brill-lexicon.txt'), Math.round(fs.statSync(path.join(ROOT, 'data/pos/brill-lexicon.txt')).size / 1e3) + ' KB'); assert.strictEqual(figSize('data/nothing.txt'), '?');
assert.ok(/^\d+ MB$/.test(figSize('data/norms/SUBTLEX-US_frequency_list_with_PoS_and_Zipf.csv', 'data/norms/AoA_ratings_Kuperman_et_al_BRM.csv')), 'a download of several files is one size');
assert.strictEqual(F.lenses, J('mcp/guide.json').lenses.length + 1, 'the lenses counted from the code are not those of the exported guide and the Guide itself'); assert.ok(F.lensGroups > 1 && F.lensGroups < 10);
assert.ok(/^\d+\.\d+\.\d+$/.test(F.v) && read('CITATION.cff').includes('version: ' + F.v), 'the version is not that of CITATION.cff');

// 3. Everything is in step: the README by its rules, the exported guide, and no figure typed by hand in src/.
assert.deepStrictEqual(S.check(), [], 'a statement of a figure is out of step. Run node tools/sync_figures.js to see which, and --write to put the README right');

// 4. The checks catch what they are for. The text is handed in, and no file is touched.
const errs = t => S.readme(F, false, t), has = (list, re, why) => assert.ok(list.some(e => re.test(e)), why + ': ' + JSON.stringify(list).slice(0, 300));
assert.ok(md.includes('**' + F.lenses + ' lenses** in ' + S.numWord(F.lensGroups) + ' groups'), 'the README no longer states the lenses and their groups');
has(errs(md.replace('**' + F.lenses + ' lenses**', '**' + (F.lenses + 1) + ' lenses**')), /lenses and their groups: says \d+ where the build counts/, 'a wrong count in the README is not caught');
has(errs(md.replace('in ' + S.numWord(F.lensGroups) + ' groups. A lens', 'in ' + F.lensGroups + ' groups. A lens')), /a number below ten is a word/, 'a number below ten written as a numeral is not caught');
has(errs(md.replace('The page has **', 'There are **')), /lenses and their groups: the sentence was not found/, 'a reworded sentence slips out of the check');
has(errs(md + '\nThe optional data is 50 MB.\n'), /states a size in MB that the build does not count/, 'a new size typed into the README is not caught');
const wrong = md.replace('**' + F.lenses + ' lenses**', '**99 lenses**').replace(/\(Version [\d.]+\)/, '(Version 0.0.1)'), put = S.applyRules(wrong, F);
assert.strictEqual(put.text, md, 'the write mode does not put the figures back'); assert.strictEqual(put.errs.length, 2);
const src = o => S.sources(F, o);
has(src({ ui: ui + "\nconst X='about 590 sentence frames';" }), /src\/ui\.js: .*types sentence frames by hand/, 'a figure typed into the interface code is not caught');
has(src({ body: body + '<p>The model is 23 MB.</p>' }), /src\/body\.html: .*types a size in MB by hand/, 'a figure typed into the markup is not caught');
has(src({ body: body + '<p>It has {{fig:nope}} parts.</p>' }), /asks for a figure the build does not count: nope/, 'a figure the build does not count is not caught');
has(src({ body: body + '<p>Short. {{fig:phr}} frames are loaded.</p>' }), /a figure begins a sentence/, 'a figure at the start of a sentence is not caught');
has(src({ ui: ui + "\nconst Y=fig('nope');" }), /reads a figure the build does not count: nope/, 'a read of an unknown figure is not caught');
has(src({ ui: ui + "\nconst Z='a list of " + F.vad.toLocaleString('en') + " rated words';" }), /types the figure vad \([\d,]+\) by hand/, 'a figure typed in words that no unit phrase knows is not caught');
has(src({ ui: ui + "\nconst K='about 670 KB, fetched once';" }), /types a size in KB by hand/, 'a size in KB typed by hand is not caught');
has(src({ ui: ui + "\nconst Q=figSize('data/lists/nothing.json');" }), /states the size of data\/lists\/nothing\.json, which the build did not measure/, 'a size of a file the build did not measure is not caught');
has(S.guide(F, JSON.stringify({ lenses: [{ reads: 'It loads 600 sentence frames.' }] })), /mcp\/guide\.json: .*out of step/, 'a stale figure in the exported guide is not caught');
assert.deepStrictEqual(S.guide(F, JSON.stringify({ lenses: [{ reads: 'It loads ' + S.numWord(F.phr) + ' sentence frames, a download of ' + F.nliMb + ' MB.' }] })), []);
for (const p of S.PUBLISHED) assert.ok(p.why.length > 30 && read(p.file).includes(p.text), 'a published fact has no source, or is no longer in the page');

// 5. What was taken out stays out: the project's own bookkeeping is not stated, so it cannot go stale.
assert.ok(!('tests' in F) && !('mcp' in F), 'the count of test files or of tools is a figure again');
assert.ok(!/\d+ sources are listed|with a DOI and \d+ more/.test(md), 'the README counts the sources again');
assert.ok(!/\d+ Node test scripts|\d+-tool/.test(body) && !/syncAppNums|appN\(|fmtN\(/.test(ui), 'a count of test scripts or tools, or a typed fallback, is back in the page');
assert.ok(!/\{\{fig:/.test(read('index.html')) && !/<span id="(?:inf|ft)[A-Za-z0-9]+">\d/.test(body), 'the markup has a figure that the build did not fill in, or one typed by hand');

console.log('figures: ' + Object.keys(F).length + ' counted by the build, ' + S.RULES.length + ' sentences of the README and ' + S.UNITS.length + ' unit phrases held to them, ' + S.PUBLISHED.length + ' published facts listed; numbers below ten are words.');
