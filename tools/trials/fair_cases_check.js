// The rules that fair_cases.json, the fresh held-out set of docs/embedding-fair-trial-plan.md, must meet before any model reads it.
// Run:  node tools/trials/fair_cases_check.js      prints the problems found, if any, as JSON. tests/fair_embed.test.js fails on any problem.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), j = f => JSON.stringify(rd(f).split(/\s+/).join(' '));
const E = new Function('const NGSL_RAW=' + j('src/ngsl.txt') + ';const NAWL_RAW=' + j('src/nawl.txt') + ';' + rd('src/engine.js') + ';return E;')();
const FILE = path.join(ROOT, 'tools/trials/fair_cases.json');
const F = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : null;
const problems = [], say = (id, m) => problems.push(id + ': ' + m);
// the same split into sentences as scale_trial.py
const sents = t => t.replace(/\? /g, '?|').replace(/\. /g, '.|').split('|').map(s => s.trim()).filter(Boolean);
const words = t => (t.match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) || []).map(w => w.toLowerCase());
const content = t => new Set(words(t).filter(w => !E.isFunc(w)).map(w => E.stem(w)));
const share = (a, b) => { const A = content(a), B = content(b); return A.size ? [...A].filter(k => B.has(k)).length / A.size : 0; };
const NEG = /\b(no|not|never|neither|nor|none|nothing|without)\b|n't\b/i;
const NUM = /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|half|third|quarter|fifth|tenth|dozen|twice|double)\b/gi;
const C = JSON.parse(rd('tools/trials/cases.json')), EC = JSON.parse(rd('tools/trials/embed_cases.json')), SC = JSON.parse(rd('tools/trials/scale_cases.json')), B = JSON.parse(rd('tools/trials/nli_cases_b.json'));
const seen = new Set([].concat(
  C.nli.flatMap(x => ['sup', 'con', 'unr'].flatMap(k => sents(x[k]))), C.restate.flatMap(x => ['faithful', 'changed'].flatMap(k => sents(x[k]))),
  [EC.twice_tuning].concat(EC.twice).flatMap(d => ['restate', 'near', 'denial'].flatMap(k => d[k].flat())),
  B.nli.flatMap(x => ['sup', 'con', 'unr'].flatMap(k => sents(x[k])))));
const oldClaims = C.nli.concat(B.nli).map(x => x.claim);
const oldPairs = new Set([EC.terms, SC.terms].flatMap(T => ['same', 'near'].flatMap(k => T[k])).map(p => p.map(w => w.toLowerCase()).sort().join('|')));
if (!F) say('fair_cases.json', 'is not written yet');
else {
  const S = F.subjects || [], D = F.drafts || [], T = F.terms || {};
  if (S.length !== 4) say('subjects', S.length + ', not 4');
  S.forEach((x, n) => {
    const id = 'subject ' + (n + 1);
    for (const k of ['claim', 'sup', 'con', 'unr', 'faithful', 'topic', 'setting']) if (!(k in x)) { say(id, 'has no ' + k); return; }
    for (const k of ['sup', 'con', 'unr', 'faithful']) if (sents(x[k]).length !== 5) say(id, k + ' has ' + sents(x[k]).length + ' sentences, not 5');
    const s = sents(x.sup), c = sents(x.con), f = sents(x.faithful);
    if (s.slice(0, 3).join(' ') !== c.slice(0, 3).join(' ')) say(id, 'sup and con do not share their first three sentences');
    if (NEG.test(x.sup)) say(id, 'sup has a word of denial: ' + x.sup.match(NEG)[0]);
    if (!NEG.test(c.slice(3).join(' '))) say(id, 'con does not deny in its last two sentences');
    if ((s.slice(3).join(' ').match(NUM) || []).length < 2) say(id, 'sup has fewer than two figures in its last two sentences');
    const has = (t, w) => words(t).includes(String(w).toLowerCase());
    const top = Array.isArray(x.topic) ? x.topic : [];
    if (top.length < 2 || top.length > 4) say(id, 'topic has ' + top.length + ' words, not 2 to 4');
    for (const w of top) { if (!has(x.sup, w) || !has(x.con, w)) say(id, 'topic word "' + w + '" is not in both sup and con'); if (has(x.unr, w)) say(id, 'topic word "' + w + '" is in unr'); }
    for (const k of ['sup', 'con', 'unr']) if (!has(x[k], x.setting)) say(id, k + ' does not use the setting word "' + x.setting + '"');
    f.forEach((t, i) => { if (s[i] && share(t, s[i]) > 0.5) say(id, 'faithful sentence ' + (i + 1) + ' shares ' + Math.round(100 * share(t, s[i])) + '% of its content words with sup'); });
    f.forEach((t, i) => { const a = (s[i] || '').match(NUM) || [], b = t.match(NUM) || []; if (a.length && !b.length) say(id, 'faithful sentence ' + (i + 1) + ' drops the figures of sup'); });
    for (const k of ['sup', 'con', 'unr', 'faithful']) sents(x[k]).forEach(t => { if (seen.has(t)) say(id, k + ' repeats a sentence of an earlier set'); });
    const mine = content(x.claim); oldClaims.forEach(o => { const th = content(o), both = [...mine].filter(w => th.has(w)).length; if (both > mine.size / 2) say(id, 'its claim shares ' + both + ' of ' + mine.size + ' content words with "' + o + '"'); });
  });
  if (D.length !== 2) say('drafts', D.length + ', not 2');
  const all = new Set();
  D.forEach((d, n) => {
    const id = 'draft ' + (n + 1), want = { restate: 8, near: 8, denial: 4 };
    for (const k in want) { if (!Array.isArray(d[k]) || d[k].length !== want[k]) { say(id, k + ' has ' + (d[k] || []).length + ' pairs, not ' + want[k]); continue; }
      d[k].forEach((p, i) => { if (!Array.isArray(p) || p.length !== 2) { say(id, k + ' pair ' + (i + 1) + ' is not two sentences'); return; }
        for (const t of p) { if (sents(t).length !== 1 || !/\.$/.test(t)) say(id, k + ' pair ' + (i + 1) + ': "' + t + '" is not one sentence ending in a full stop'); if (all.has(t)) say(id, 'repeats "' + t + '"'); all.add(t); if (seen.has(t)) say(id, 'repeats a sentence of an earlier set'); }
        if (k === 'restate' && share(p[1], p[0]) > 0.5) say(id, 'restate pair ' + (i + 1) + ' shares ' + Math.round(100 * share(p[1], p[0])) + '% of content words');
        if (k === 'denial') { if (NEG.test(p[0])) say(id, 'denial pair ' + (i + 1) + ': the first sentence has a word of denial'); if (!NEG.test(p[1])) say(id, 'denial pair ' + (i + 1) + ': the second sentence has no word of denial'); if (share(p[0], p[1]) < 0.7) say(id, 'denial pair ' + (i + 1) + ' changes more than the denial'); }
      }); }
  });
  for (const k of ['same', 'near']) {
    const L = T[k] || []; if (L.length !== 20) say('terms', k + ' has ' + L.length + ' pairs, not 20');
    L.forEach((p, i) => { if (!Array.isArray(p) || p.length !== 2 || p.some(w => !/^[a-z][a-z-]*$/.test(w))) { say('terms', k + ' pair ' + (i + 1) + ' is not two lower-case single words: ' + JSON.stringify(p)); return; }
      if (p[0].slice(0, 4) === p[1].slice(0, 4)) say('terms', k + ' pair ' + (i + 1) + ' shares its first four letters'); if (oldPairs.has(p.slice().sort().join('|'))) say('terms', k + ' pair ' + (i + 1) + ' is a pair of an earlier set'); });
  }
  const tp = [...(T.same || []), ...(T.near || [])].map(p => Array.isArray(p) ? p.slice().sort().join('|') : ''); if (new Set(tp).size !== tp.length) say('terms', 'a pair is given twice');
}
const out = { problems, subjects: F ? (F.subjects || []).length : 0, drafts: F ? (F.drafts || []).length : 0 };
if (require.main === module) console.log(JSON.stringify(out, null, 1));
module.exports = out;
