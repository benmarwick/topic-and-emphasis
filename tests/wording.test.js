// List words read by their position, wording set against the size of an effect, the pointer ledger, and where a long sentence carries its length.
// Run:  node tests/wording.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const j = f => JSON.stringify(read(f).split(/\s+/).join(' '));
const E = new Function('const NGSL_RAW=' + j('src/ngsl.txt') + ';const NAWL_RAW=' + j('src/nawl.txt') + ';' + read('src/engine.js') + ';return E;')();
const ui = read('src/ui.js'), an = t => E.analyze(t, {}), notes = (t, lens) => an(t).findings.filter(f => f.lens === lens).map(f => f.title);

// 1 a word of the hedge list in a use that hedges nothing: [sentence, hedges counted]
const H = [['The survey ran in May 2019 and about 300 people took part.', 0], ['The first study appeared in May.', 0], ['The results appear in Table 2 and appear robust.', 1], ['We used a survey rather than interviews, which may bias it.', 1],
  ['Send it as soon as possible.', 0], ['It is possible that the cap failed.', 1], ['May we suggest that it could work?', 3], ['The cap may reduce moves.', 1], ['Between March and May the rate fell.', 0], ['The effect was rather small.', 1], ['The cap appeared to work.', 1]];
for (const [t, n] of H) assert.strictEqual(an(t).sents[0].hedgeN, n, 'hedges in “' + t + '”: ' + an(t).sents[0].hedgeN + ', not ' + n);
assert.deepStrictEqual(notes('The first study appeared in May.', 'hedge'), [], 'a month and a place still raise a hedge note');
assert.ok(notes('This may possibly suggest a link.', 'hedge').length === 1, 'three real hedges no longer raise a note');

// 2 "however" as a contrast, and as a word of degree
const con = t => an(t).research.conn.by.con;
assert.strictEqual(con('However, the sample was large.'), 1); assert.strictEqual(con('However large the sample, the estimate shifts.'), 0); assert.strictEqual(con('The estimate shifts however carefully we sample.'), 0);

// 3 "the first study": a claim to be first, or one study among several
const NOV = [['This is the first study to link rent caps to moves.', 1], ['We report the first evidence that caps cut moves.', 1], ['Our results provide the first evidence of a link.', 1], ['To our knowledge, this is the first report of the effect.', 1],
  ['In the first study, tenants moved less.', 0], ['The first study recruited 40 tenants, and the second recruited 80.', 0], ['Results of the first study were replicated.', 0], ['The first study was run in Leipzig.', 0]];
for (const [t, n] of NOV) assert.strictEqual(notes(t, 'claims').filter(x => /first/.test(x)).length, n, 'novelty in “' + t + '”');

// 4 the words against the size of the effect, and a causal verb beside a correlation
const ST = [['Screen time was strongly related to sleep quality (r = .21).', /“strongly” beside r = \.21/], ['There was a weak correlation between age and income (r = .62).', /“weak” beside r = \.62/], ['The groups differed, with a large effect (d = 0.25).', /“large” beside d = 0\.25/],
  ['Screen time caused poorer sleep (r = -.31, p < .001).', /“caused” beside a correlation/], ['Use was highly correlated with age (r = .18), which led to the second study.', /“highly” beside r = \.18/]];
for (const [t, re] of ST) assert.ok(notes(t, 'stats').some(x => re.test(x)), 'no note for “' + t + '”: ' + notes(t, 'stats').join(' | '));
const QUIET = ['Use was strongly correlated with age, r(48) = .55, p < .001.', 'Strong ties were unrelated to turnout (r = .12).', 'Screen time may cause poorer sleep (r = -.31).', 'The effect was small (d = 0.15).', 'The correlation led to a second study.',
  'Age was not strongly related to income (r = .12).', 'In the experiment, the prompt caused faster replies (r = .40).', 'The two scales were strongly related (r = .71) and weakly related to age (r = .12).', 'There was a modest correlation (r = .25).', 'The link was weak (r = .08).'];
for (const t of QUIET) assert.deepStrictEqual(notes(t, 'stats').filter(x => /beside/.test(x)), [], 'a false note for “' + t + '”');

// 5 the pointer ledger: what a sentence opens with, and the nouns the sentence before offers it
{ const A = an('Rent caps limit what landlords may charge for flats in large cities. This reduces moves. The cap was lifted in 2019 and tenants began to move. These tenants were mostly young. They rented small flats near the centre. It surprised the council.');
  const P = A.sents.map(s => s.ptr || null);
  assert.strictEqual(P[0], null); assert.ok(P[1] && P[1].w === 'This' && !P[1].named && !P[1].c.includes('charge'), 'a verb after a modal is offered as a noun');
  assert.ok(P[3] && P[3].named && P[3].noun === 'tenants'); assert.ok(P[4] && P[4].w === 'They' && !P[4].named && P[4].c.includes('tenants')); assert.ok(P[5] && P[5].w === 'It' && !P[5].named);
  assert.strictEqual(A.findings.filter(f => /pointer|ledger/i.test(f.title)).length, 0, 'the ledger makes a note'); }

// 6 a long sentence says where its length sits, and the note count is as it was
{ const tail = 'The model keeps adding clauses that each depend on the last, and the reader follows them one at a time without ever having to hold a subject in mind while waiting for the verb that it belongs to in the end.';
  const d = an(tail).findings.find(f => /words in one sentence/.test(f.title)); assert.ok(d && /nearly all of the length follows the verb/.test(d.detail), 'no word on the tail: ' + (d && d.detail));
  const front = 'The model that the three authors of the earlier study, working with a much smaller sample drawn from two cities in the north of the country over a single winter, had proposed as an account of moves failed.';
  const f = an(front).findings.find(f => /words in one sentence/.test(f.title)); assert.ok(f && /come before the main verb/.test(f.detail), 'no word on the front load: ' + (f && f.detail)); }

// 7 metadiscourse: the guiding use and the content use of the same list word
const g = new Function(ui.slice(ui.indexOf('/*MD-RULES-START*/'), ui.indexOf('/*MD-RULES-END*/')) + ';return mdGuiding;')();
const MD = [['frame_markers', 'first', 'First', '', ', we describe the data.', true], ['frame_markers', 'first', 'first', 'The ', ' study recruited 40 people.', false], ['hedges', 'about', 'about', 'We surveyed ', ' 300 tenants.', true], ['hedges', 'about', 'about', 'We asked ', ' the policy.', false],
  ['hedges', 'may', 'May', 'The cap ended in ', ' 2019.', false], ['hedges', 'may', 'may', 'The cap ', ' reduce moves.', true], ['transitions', 'however', 'However', '', ', the cap held.', true], ['transitions', 'however', 'however', 'The estimate shifts ', ' large the sample.', false],
  ['engagement_markers', 'consider', 'Consider', '', ' the case of Berlin.', true], ['engagement_markers', 'consider', 'consider', 'We ', ' three cases.', false], ['engagement_markers', 'see', 'see', 'The effect was small (', ' Table 2).', true], ['engagement_markers', 'use', 'use', 'Tenants ', ' the scheme.', false],
  ['engagement_markers', 'we (inclusive)', 'we', '', ' collected data.', false], ['engagement_markers', 'should', 'should', 'We ', ' note one limit.', true], ['engagement_markers', 'should', 'should', 'Landlords ', ' register.', false], ['transitions', 'and', 'and', 'caps ', ' controls', false],
  ['transitions', 'but', 'but', 'The cap held, ', ' moves rose.', true], ['transitions', 'since', 'since', 'Rents rose ', ' 2019.', false], ['transitions', 'since', 'since', 'Rents rose, ', ' the cap was lifted.', true], ['endophoric_markers', 'x above', 'noted above', 'As ', '.', true],
  ['endophoric_markers', 'x above', 'rose above', 'Rents ', ' the cap.', false], ['endophoric_markers', 'x later', 'years later', 'Two ', ', rents rose.', false], ['hedges', 'appear', 'appear', 'The results ', ' in Table 2.', false], ['hedges', 'feel', 'feel', 'We ', ' that the cap worked.', true],
  ['hedges', 'felt', 'felt', 'Tenants ', ' secure.', false], ['boosters', 'certain', 'certain', 'Under ', ' conditions the cap fails.', false], ['boosters', 'certain', 'certain', 'It is ', ' that rents rose.', true], ['boosters', 'think', 'think', 'Tenants ', ' the cap is fair.', false],
  ['frame_markers', 'aim', 'aim', 'The ', ' of this paper is to test the cap.', true], ['frame_markers', 'aim', 'aim', 'The ', ' of the policy was lower rents.', false], ['code_glosses', 'say', 'say', 'Tenants ', ' the cap helps.', false], ['hedges', 'rather x', 'rather than', 'a survey ', ' interviews', false],
  ['attitude_markers', 'agreed', 'agreed', 'Tenants ', ' to stay.', false], ['frame_markers', 'now', 'now', 'We ', ' turn to costs.', true], ['frame_markers', 'now', 'now', 'Rents are ', ' higher.', false]];
for (const [c, it, hit, b, a, want] of MD) assert.strictEqual(g(c, it, hit, b, a), want, c + ' “' + b + '[' + hit + ']' + a + '”');
assert.ok(/Set aside as content/.test(ui) && /Here the rules kept/.test(ui), 'the table does not show both counts');
// 8 the slot graph in a hint shows candidates and writes nothing
{ const blk = ui.slice(ui.indexOf('/* ---------- the slot graph (hint 3)'), ui.indexOf('function hintSteps(f){'));
  assert.ok(blk.length > 2000 && /function slotGraph\(/.test(blk) && /function hintSlot\(/.test(blk), 'the slot graph is missing');
  assert.ok(!/data-fix|applyFix|state\.raw\s*=|\.value\s*=/.test(blk), 'the slot graph changes the draft');
  assert.ok(/\['riehmann11','[^\n]*','10\.1109\/PACIFICVIS\.2011\.5742381',''\]/.test(ui), 'the WordGraph is not cited');
  assert.ok(/lists=hintLists\(f,st\)\+hintSlot\(f,st\)/.test(ui), 'the slot graph is not in the third hint'); }
console.log('wording.test.js: ' + H.length + ' hedge readings, ' + NOV.length + ' uses of “first”, ' + ST.length + ' notes on wording and ' + QUIET.length + ' sentences that stay quiet, ' + MD.length + ' list words read by position.');
