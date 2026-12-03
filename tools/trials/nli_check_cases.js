// The rules that Sets B and C of docs/entailment-ettin-plan.md must meet, checked before any model reads them.
// Run:  node tools/trials/nli_check_cases.js            prints the problems found, if any, as JSON
// tests/entailment.test.js runs it and fails on any problem.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const B = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/trials/nli_cases_b.json'), 'utf8'));
const A = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/trials/cases.json'), 'utf8'));
// the same split into sentences as run_trials.py and nli_cases.py
const sents = t => t.replace(/\? /g, '?|').replace(/\. /g, '.|').split('|').map(s => s.trim()).filter(Boolean);
const words = t => t.toLowerCase().replace(/[^a-z0-9' -]/g, ' ').split(/\s+/).filter(Boolean);
const NEG = /\b(no|not|never|neither|nor)\b|n't\b/i;
const NUM = /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|forty|fifty|hundred|thousand|half|third|quarter)\b/gi;
const STOP = new Set('the a an of in on at to and or for by with from that this was were is are be been it its their his her as than more less how much'.split(' '));
const content = t => new Set(words(t).filter(w => !STOP.has(w)));
const problems = [];
const say = (id, m) => problems.push(id + ': ' + m);

if (B.nli.length !== 8) say('set B', 'has ' + B.nli.length + ' claims, not 8');
B.nli.forEach((c, n) => {
  const id = 'B' + (n + 1);
  for (const k of ['sup', 'con', 'unr']) if (sents(c[k]).length !== 5) say(id, k + ' has ' + sents(c[k]).length + ' sentences, not 5');
  const s = sents(c.sup), d = sents(c.con);
  if (s.slice(0, 3).join(' ') !== d.slice(0, 3).join(' ')) say(id, 'the supporting and contradicting paragraphs do not share their first three sentences');
  if (NEG.test(c.sup)) say(id, 'the supporting paragraph has a word of denial: ' + c.sup.match(NEG)[0]);
  if (!NEG.test(c.con)) say(id, 'the contradicting paragraph does not say the effect was absent');
  if ((s.slice(3).join(' ').match(NUM) || []).length < 2) say(id, 'the supporting paragraph carries fewer than two figures after its set-up');
  const has = (t, ws) => ws.some(w => words(t).includes(w));
  if (!has(c.sup, c.topic) || !has(c.con, c.topic)) say(id, 'a topic word is missing from the supporting or contradicting paragraph');
  if (has(c.unr, c.topic)) say(id, 'the unrelated paragraph uses a topic word');
  for (const k of ['sup', 'con', 'unr']) if (!has(c[k], c.setting)) say(id, k + ' does not use the setting word');
  // no claim of Set A reused or reworded: no more than half of a claim's content words shared with any claim of Set A
  const mine = content(c.claim);
  A.nli.forEach((x, j) => { const theirs = content(x.claim), both = [...mine].filter(w => theirs.has(w)).length; if (both > mine.size / 2) say(id, 'shares ' + both + ' of ' + mine.size + ' content words with claim ' + (j + 1) + ' of Set A'); });
  // no sentence of Set A's paragraphs
  const seen = new Set(A.nli.flatMap(x => ['sup', 'con', 'unr'].flatMap(k => sents(x[k]))));
  for (const k of ['sup', 'con', 'unr']) sents(c[k]).forEach(t => { if (seen.has(t)) say(id, k + ' repeats a sentence of Set A'); });
});
// the method text in front of the long section: its own, about as long as Set A's
const fa = words(A.filler).length, fb = words(B.filler).length;
if (Math.abs(fb - fa) > 0.1 * fa) say('filler', fb + ' words, more than a tenth away from the ' + fa + ' of Set A');
const fs_ = new Set(sents(A.filler)); sents(B.filler).forEach(t => { if (fs_.has(t)) say('filler', 'repeats a sentence of Set A: ' + t); });
if (NEG.test(B.filler) && /\b(effect|caused|increased|reduced|lowered)\b/i.test(B.filler)) say('filler', 'speaks of an effect');
// Set C: 30 sentence pairs, 10 of each verdict, each a pair of single sentences, none repeated
const P = B.pairs, by = { ent: 0, con: 0, neu: 0 };
P.forEach((p, n) => {
  by[p.want] = (by[p.want] || 0) + 1;
  for (const k of ['a', 'b']) { if (sents(p[k]).length !== 1) say('C' + (n + 1), k + ' is not one sentence'); if (!/[.?]$/.test(p[k])) say('C' + (n + 1), k + ' does not end a sentence'); }
});
if (P.length !== 30 || by.ent !== 10 || by.con !== 10 || by.neu !== 10) say('set C', 'should be 30 pairs, 10 of each verdict: ' + JSON.stringify(by));
if (new Set(P.map(p => p.a + '|' + p.b)).size !== P.length) say('set C', 'repeats a pair');
const allB = new Set(B.nli.flatMap(c => ['sup', 'con', 'unr'].flatMap(k => sents(c[k]))));
P.forEach((p, n) => { for (const k of ['a', 'b']) if (allB.has(p[k])) say('C' + (n + 1), 'repeats a sentence of Set B'); });

const out = { problems, claims: B.nli.length, pairs: P.length, by_verdict: by, filler_words: fb };
if (require.main === module) console.log(JSON.stringify(out, null, 1));
module.exports = out;
