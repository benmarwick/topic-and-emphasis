// The rules that news3, the fourth set of job 1 cases, must meet before any model reads it (docs/surprise-model-plan.md).
// Phrases are matched without regard to case where the brief allows the first letter to change between the two orders
// (a fix made on 3 December 2026 after the set came back: the first version matched the case and so failed six phrases that open the order "last").
// Run:  node tools/trials/news3_check.js      prints the problems found, if any, as JSON. tests/news3_cases.test.js fails on any problem.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), j = f => JSON.stringify(rd(f).split(/\s+/).join(' '));
const E = new Function('const NGSL_RAW=' + j('src/ngsl.txt') + ';const NAWL_RAW=' + j('src/nawl.txt') + ';' + rd('src/engine.js') + ';return E;')();
const L = JSON.parse(rd('tools/trials/llm_cases.json')), N = L.news3 || [];
const problems = [], say = (id, m) => problems.push(id + ': ' + m);
const words = t => (t.match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) || []);
const stems = t => words(t).map(w => w.toLowerCase()).filter(w => !E.isFunc(w)).map(w => E.stem(w));
const NUMW = /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|half|third|quarter|fifth|tenth|dozen|twice|double|triple|percent|per cent)\b/i;
// the target as the page reads it: its content words, which are old, and where each lies
function read(it, order) {
  const t = it[order], A = E.analyze(it.context.join(' ') + ' ' + t, {}), s = A.sents[A.sents.length - 1];
  return { n: A.sents.length, text: s.text, cw: s.cw.map(c => ({ w: s.T[c.i].t, s: s.T[c.i].s, e: s.T[c.i].e, old: !!c.old, k: c.k })) };
}
const taken = ['news_tuning', 'news', 'news2_tuning', 'news2'].flatMap(k => L[k] || []);
const takenSents = new Set(taken.flatMap(x => x.context.concat([x.last, x.early])));
if (N.length !== 12) say('news3', 'has ' + N.length + ' passages, not 12');
const by = { repeated: 0, 'other words': 0 }; let numbers = 0;
N.forEach((it, n) => {
  const id = 'news3-' + (n + 1);
  for (const k of ['context', 'last', 'early', 'news', 'old']) if (!(k in it)) { say(id, 'has no ' + k); return; }
  if (!Array.isArray(it.context) || it.context.length !== 2) say(id, 'context is not two sentences');
  if (!(it.old in by)) say(id, 'old is "' + it.old + '"'); else by[it.old]++;
  const a = words(it.last).map(w => w.toLowerCase()).sort().join(' '), b = words(it.early).map(w => w.toLowerCase()).sort().join(' ');
  if (a !== b) say(id, 'the two orders do not use the same words');
  const W = words(it.last).length; if (W < 8 || W > 18) say(id, 'the target has ' + W + ' words, not 8 to 18');
  const nw = words(it.news).length; if (nw < 2 || nw > 6) say(id, 'the news has ' + nw + ' words, not 2 to 6');
  if (!it.last.trim().endsWith(it.news + '.')) say(id, 'in the order "last" the news does not close the sentence');
  const at = it.early.indexOf(it.news), at2 = it.early.toLowerCase().indexOf(it.news.toLowerCase());
  if (at < 0 && at2 !== 0) say(id, 'the news is not copied exactly in the order "early"');
  else { const before = words(it.early.slice(0, at < 0 ? at2 : at)).length; if (before >= W / 2) say(id, 'in the order "early" the news starts at word ' + (before + 1) + ' of ' + W); }
  if (NUMW.test(it.news)) numbers++;
  const ctx = new Set(stems(it.context.join(' ')));
  if (stems(it.news).some(k => ctx.has(k))) say(id, 'a content word of the news is in sentences 1 or 2');
  for (const order of ['last', 'early']) {
    const R = read(it, order); if (R.n !== 3) { say(id, order + ': the engine reads ' + R.n + ' sentences'); continue; }
    const ns = (order === 'last' ? it.last.lastIndexOf(it.news) : (at < 0 ? at2 : at)) - (it[order].length - R.text.length), ne = ns + it.news.length;
    const outside = R.cw.filter(c => c.e <= ns || c.s >= ne), inside = R.cw.filter(c => c.s >= ns && c.e <= ne);
    if (inside.some(c => c.old)) say(id, order + ': the engine calls a word of the news old: ' + inside.filter(c => c.old).map(c => c.w).join(', '));
    if (it.old === 'repeated') { const nu = outside.filter(c => !c.old); if (nu.length) say(id, order + ': words outside the news are not old by the engine: ' + nu.map(c => c.w).join(', ')); }
    if (it.old === 'other words') {
      const re = outside.filter(c => c.old); if (re.length) say(id, order + ': words outside the news repeat sentences 1 or 2: ' + re.map(c => c.w).join(', '));
      const pb = it.points_back || {}, keys = Object.keys(pb);
      if (!keys.length) say(id, 'has no points_back');
      for (const c of outside) if (!keys.some(k => { const i = R.text.toLowerCase().indexOf(k.toLowerCase()); return i >= 0 && c.s >= i && c.e <= i + k.length; })) say(id, order + ': "' + c.w + '" is outside the news and no points_back phrase covers it');
    }
  }
  if (it.old === 'other words') for (const [k, v] of Object.entries(it.points_back || {})) { if (!it.last.includes(k) || !it.early.toLowerCase().includes(k.toLowerCase())) say(id, 'points_back phrase "' + k + '" is not in both orders'); if (!it.context.join(' ').includes(v)) say(id, 'points_back value "' + v + '" is not in sentences 1 or 2'); }
  for (const t of it.context.concat([it.last, it.early])) if (takenSents.has(t)) say(id, 'repeats a sentence of an earlier set');
  const mine = new Set(stems(it.context[0])); for (const x of taken) { const th = new Set(stems(x.context[0])), both = [...mine].filter(k => th.has(k)).length; if (both > mine.size / 2) { say(id, 'its first sentence shares ' + both + ' of ' + mine.size + ' content words with "' + x.context[0] + '"'); break; } }
});
if (N.length && (by.repeated !== 6 || by['other words'] !== 6)) say('news3', 'should be 6 "repeated" and 6 "other words": ' + JSON.stringify(by));
if (numbers > 3) say('news3', numbers + ' news phrases hold a number, more than 3');
const out = { problems, passages: N.length, by_how_the_old_is_said: by, news_with_a_number: numbers };
if (require.main === module) console.log(JSON.stringify(out, null, 1));
module.exports = out;
