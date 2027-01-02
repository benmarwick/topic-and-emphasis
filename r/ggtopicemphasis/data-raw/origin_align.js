/* Pair the sentences of the first (1859) and sixth (1872) editions of Darwin's Origin, and sort each into one of four groups:
   kept, rewritten, dropped (1859 only) or added (1872 only). The groups and the pass marks are defined in
   docs/trials/origin-alignment-plan.md, which was written first. The cut-offs below were set on Chapters I and II only.

     node r/ggtopicemphasis/data-raw/origin_align.js            # build inst/extdata/origin_alignment.csv from Project Gutenberg
     require('./origin_align.js').align(A, B, cut)              # the rule alone

   It uses the same two files as origin.R (ebooks #1228 and #2009), and stops unless every chapter has the fingerprint
   that inst/extdata/origin_chapters.csv holds, so the pairs are of the very text the article counts. */
'use strict';
const fs = require('fs'), path = require('path'), https = require('https'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..', '..'), EXT = path.join(__dirname, '..', 'inst', 'extdata'), CACHE = path.join(__dirname, 'cache');

/* ---------- the rule ---------- */
/* near: how much of the shorter sentence must be found in the other when the two stand where the order of the book puts them.
   gap: the same for two sentences that are both still unpaired and stand between the same two kept ones.
   far: the same for a pair that stands anywhere else. least, leastFar: the least weight of shared words. reach: how many sentences count as near. */
const CUT = { near: 0.45, gap: 0.32, far: 0.62, least: 12, leastFar: 30, reach: 8 };

const words = s => s.toLowerCase().replace(/[\u2018\u2019']/g, '').replace(/[-\u2010-\u2015]+/g, ' ').match(/[\p{L}\p{N}]+/gu) || [];

/* a rough stem, so that "genera" and "genus" still differ but "variety" and "varieties", "modified" and "modify" do not */
const stem = w => w.length < 5 ? w : w.replace(/ies$|ied$/, 'y').replace(/(ss|sh|ch|x)es$/, '$1').replace(/([^s])s$/, '$1').replace(/(ing|edly|ed|ly)$/, m => w.length - m.length > 3 ? '' : m).replace(/e$/, '');

function weights(all) { const df = new Map(); all.forEach(w => new Set(w).forEach(x => df.set(x, (df.get(x) || 0) + 1))); const n = all.length; return x => Math.log((n + 1) / ((df.get(x) || 0) + 0.5)); }

/* weight of the longest run of shared words in the same order, or of all shared words in any order with a small penalty, whichever is more */
function shared(a, b, W) { const n = a.length, m = b.length; let p = new Float64Array(m + 1);
  for (let i = 1; i <= n; i++) { const q = new Float64Array(m + 1), w = W(a[i - 1]); for (let j = 1; j <= m; j++) q[j] = a[i - 1] === b[j - 1] ? p[j - 1] + w : Math.max(p[j], q[j - 1]); p = q; }
  const c = new Map(); b.forEach(x => c.set(x, (c.get(x) || 0) + 1)); let bag = 0; a.forEach(x => { const k = c.get(x); if (k) { c.set(x, k - 1); bag += W(x); } });
  return Math.max(p[m], 0.85 * bag); }

/* A, B: arrays of {ch, text} in book order; ch is the same key for matched chapters. Returns {a, b}: for each sentence its group, partner(s) and score. */
function align(A, B, cut) { cut = Object.assign({}, CUT, cut || {});
  const ra = A.map(s => s.heading ? [] : words(s.text)), rb = B.map(s => s.heading ? [] : words(s.text)), wa = ra.map(w => w.map(stem)), wb = rb.map(w => w.map(stem)), W = weights(wa.concat(wb)), sum = w => w.reduce((t, x) => t + W(x), 0), Wa = wa.map(sum), Wb = wb.map(sum);
  const pa = A.map(() => []), pb = B.map(() => []), kept = new Int32Array(A.length).fill(-1), keptB = new Int32Array(B.length).fill(-1);
  /* 1. the same words in the same order: first those that occur once in each edition, then repeats, nearest first within a chapter */
  const at = new Map(); rb.forEach((w, j) => { const k = w.join(' '); if (k) { if (!at.has(k)) at.set(k, []); at.get(k).push(j); } });
  ra.forEach((w, i) => { const c = (at.get(w.join(' ')) || []).filter(j => keptB[j] < 0); if (!c.length) return; const j = c.find(x => B[x].ch === A[i].ch); const pick = j != null ? j : c[0]; kept[i] = pick; keptB[pick] = i; });
  /* 2. where each 1859 sentence should stand in 1872, read off the kept sentences on either side of it in its chapter */
  const posB = new Map(); B.forEach((s, j) => { if (!posB.has(s.ch)) posB.set(s.ch, [j, j]); posB.get(s.ch)[1] = j; });
  const expect = new Float64Array(A.length).fill(-1e9), byCh = new Map(); A.forEach((s, i) => { if (!byCh.has(s.ch)) byCh.set(s.ch, []); byCh.get(s.ch).push(i); });
  const span = new Array(A.length);
  byCh.forEach((ix, ch) => { if (!posB.has(ch)) return; const [lo, hi] = posB.get(ch); let an = ix.filter(i => kept[i] >= lo && kept[i] <= hi).map(i => [i, kept[i]]);
    /* keep the longest run of anchors that is in order, so that a moved sentence does not bend the map */
    const best = an.map(() => 1), prev = an.map(() => -1); let top = -1; an.forEach((x, k) => { for (let h = 0; h < k; h++) if (an[h][1] < x[1] && best[h] + 1 > best[k]) { best[k] = best[h] + 1; prev[k] = h; } if (top < 0 || best[k] > best[top]) top = k; });
    const run = []; for (let k = top; k >= 0; k = prev[k]) run.unshift(an[k]); an = [[ix[0] - 1, lo - 1]].concat(run, [[ix[ix.length - 1] + 1, hi + 1]]);
    let h = 0; ix.forEach(i => { while (h + 1 < an.length - 1 && an[h + 1][0] <= i) h++; const [x0, y0] = an[h], [x1, y1] = an[h + 1]; expect[i] = y0 + (y1 - y0) * (i - x0) / Math.max(1, x1 - x0); span[i] = [y0, y1]; }); });
  /* 3. score every 1859 sentence that is not kept against its likeliest partners. Kept sentences stay in, as a sentence may have been split off one */
  const inv = new Map(); wb.forEach((w, j) => new Set(w).forEach(x => { if (W(x) > 2.5) { if (!inv.has(x)) inv.set(x, []); inv.get(x).push(j); } }));
  const P = []; A.forEach((s, i) => { if (kept[i] >= 0 || !wa[i].length) return; const sc = new Map(); new Set(wa[i]).forEach(x => (inv.get(x) || []).forEach(j => sc.set(j, (sc.get(j) || 0) + W(x))));
    const near = j => B[j].ch === s.ch && span[i] && ((j > span[i][0] && j < span[i][1]) || Math.abs(j - expect[i]) <= cut.reach);
    const c = [...sc].sort((x, y) => y[1] / Math.min(Wa[i], Wb[y[0]]) - x[1] / Math.min(Wa[i], Wb[x[0]])), C = new Set(c.slice(0, 15).map(x => x[0])); c.forEach(x => { if (near(x[0])) C.add(x[0]); });
    [...sc].sort((x, y) => y[1] - x[1]).slice(0, 15).forEach(x => C.add(x[0]));
    C.forEach(j => { if (keptB[j] >= 0) return; const sh = shared(wa[i], wb[j], W), f = sh / Math.min(Wa[i], Wb[j]), n = near(j), g = !!span[i] && j > span[i][0] && j < span[i][1] && B[j].ch === s.ch; if (sh >= (n ? cut.least : cut.leastFar) && f >= (n ? Math.min(cut.near, g ? cut.gap : 1) : cut.far)) P.push({ i, j, sh, f, n, weak: n && f < cut.near }); }); });
  /* 4. join each sentence to its best partner, from either side, so that a split or a joined sentence keeps all its parts */
  const val = p => p.f * Math.sqrt(p.sh) * (p.n ? 1.15 : 1), ba = new Map(), bb = new Map(); P.filter(p => !p.weak).forEach(p => { if (!ba.has(p.i) || val(p) > val(ba.get(p.i))) ba.set(p.i, p); if (!bb.has(p.j) || val(p) > val(bb.get(p.j))) bb.set(p.j, p); });
  const use = new Set([...ba.values(), ...bb.values()]);
  /* a far pair counts only when neither sentence has a partner near by: a phrase repeated in another chapter is not a revision of it */
  const ni = new Set(), nj = new Set(); use.forEach(p => { if (p.n) { ni.add(p.i); nj.add(p.j); } }); use.forEach(p => { if (!p.n && (ni.has(p.i) || nj.has(p.j))) use.delete(p); });
  /* 5. two sentences still unpaired, between the same two kept ones, need less in common. The best such pair goes first, one to one */
  const ti = new Set(), tj = new Set(); use.forEach(p => { ti.add(p.i); tj.add(p.j); }); P.filter(p => p.weak && !ti.has(p.i) && !tj.has(p.j)).sort((x, y) => val(y) - val(x)).forEach(p => { if (ti.has(p.i) || tj.has(p.j)) return; ti.add(p.i); tj.add(p.j); use.add(p); });
  use.forEach(p => { pa[p.i].push(p); pb[p.j].push(p); });
  const row = (k, q, i, side) => (side ? B : A)[i].heading ? { group: 'heading', with: [], score: 0 } : k[i] >= 0 ? { group: 'kept', with: [k[i]], score: 1 } : q[i].length ? { group: 'rewritten', with: q[i].map(p => side ? p.i : p.j).sort((x, y) => x - y), score: Math.max(...q[i].map(p => p.f)) } : { group: side ? 'added' : 'dropped', with: [], score: 0 };
  return { a: A.map((_, i) => row(kept, pa, i, 0)), b: B.map((_, j) => row(keptB, pb, j, 1)) }; }

/* ---------- the texts: the same extraction as origin.R ---------- */
const BOOK = { 1859: { id: 1228, from: 250, end: /^INDEX\.$/, keys: ['ch01', 'ch02', 'ch03', 'ch04', 'ch05', 'ch06', 'ch07', 'ch08', 'ch09', 'ch10', 'ch11', 'ch12', 'ch13', 'ch14'] },
  1872: { id: 2009, from: 650, end: /^GLOSSARY OF THE PRINCIPAL/, keys: ['ch01', 'ch02', 'ch03', 'ch04', 'ch05', 'ch06', 'ch07_objections', 'ch07', 'ch08', 'ch09', 'ch10', 'ch11', 'ch12', 'ch13', 'ch14'] } };
const get = url => new Promise((ok, no) => https.get(url, { headers: { 'user-agent': 'topic-and-emphasis data build' } }, r => { if (r.statusCode > 300 && r.statusCode < 400) return get(new URL(r.headers.location, url).href).then(ok, no); if (r.statusCode !== 200) return no(new Error(url + ' ' + r.statusCode)); const c = []; r.on('data', d => c.push(d)); r.on('end', () => ok(Buffer.concat(c))); }).on('error', no));
async function book(id) { const f = path.join(CACHE, 'pg' + id + '.txt'); if (!fs.existsSync(f)) { fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(f, await get('https://www.gutenberg.org/cache/epub/' + id + '/pg' + id + '.txt')); }
  const L = fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/), s = L.findIndex(l => /^\*\*\* START OF/.test(l)), e = L.findIndex(l => /^\*\*\* END OF/.test(l)); return L.slice(s + 1, e); }
/* paragraphs as origin.R cleans them, with a mark on a heading: a paragraph that is all italics or all capitals. A heading in italics that runs
   into the first sentence of its section ("_Extinction_.—This subject") is part of that sentence in the article's counts, and stays in them here;
   run is its length, so that it can be left out when sentences are paired. The 1859 text sets its headings that way, and the 1872 text mostly does not. */
function paras(lines) { const out = []; let cur = []; const flush = () => { if (!cur.length) return; const raw = cur.map(x => x.trim()).join(' ').replace(/\s+/g, ' ').trim(); const cl = x => x.replace(/_([^_]+)_/g, '$1'), r = raw.match(/^_[^_]+_\.?\s*\u2014\s*/); out.push({ raw, run: r ? cl(r[0]).length : 0, t: cl(raw).trim(), h: /^_[^_]+_\.?$/.test(raw) || !/\p{Ll}/u.test(raw) }); cur = []; }; lines.forEach(l => { if (l.trim()) cur.push(l); else flush(); }); flush(); return out; }
function chapters(B, ed) { const K = BOOK[ed], intro = B.findIndex((l, i) => i + 1 >= K.from && /^INTRODUCTION\.$/.test(l)), st = B.map((l, i) => i).filter(i => i > intro && /^CHAPTER [IVX]+\.$/.test(B[i])), end = B.findIndex((l, i) => i > st[st.length - 1] && K.end.test(l));
  return [{ ch: 'introduction', P: paras(B.slice(intro + 1, st[0])) }].concat(st.map((i, k) => ({ ch: K.keys[k], P: paras(B.slice(i, k + 1 < st.length ? st[k + 1] : end)).slice(2) }))); }

/* ---------- one row for each sentence ---------- */
function engine() { const read = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8'), j = f => JSON.stringify(read(f).split(/\s+/).join(' ')); return new Function('const NGSL_RAW=' + j('ngsl.txt') + ';const NAWL_RAW=' + j('nawl.txt') + ';' + read('engine.js') + ';return E;')(); }
const NEG = /\b(not|no|never|neither|nor|nothing|none|hardly|scarcely|cannot|can't|couldn't|wouldn't|shouldn't|won't|mightn't|mustn't)\b/i, MOD = /\b(can|cannot|could|may|might|must|shall|should|will|would)\b/i;   /* as in origin.R */
const AES = new Set('admirable admirably amazing astonishing astonishingly beautiful beautifully charming delicate delicately enchanting exquisite exquisitely extraordinary extraordinarily fascinating gorgeous grand magnificent magnificently marvellous marvelous marvellously marvelously noble splendid striking strikingly sublime superb wonderful wonderfully'.split(' '));
function rows(E, ed, C) { const out = []; C.forEach(({ ch, P }) => { const text = P.map(p => p.t).join('\n\n'), A = E.analyze(text, {}), ends = []; let o = 0; P.forEach(p => { ends.push([o, o + p.t.length, p.h, p.run || 0]); o += p.t.length + 2; });
    A.sents.forEach((st, i) => { const r = E.rates(st.text), c = r.counts, keys = s => new Set((s.cw || []).map(x => x.k)), prev = i ? keys(A.sents[i - 1]) : null, para = ends.find(e => st.s >= e[0] && st.s < e[1]) || [0, 0, false, 0], lead = para[3] && st.s === para[0] ? para[3] : 0;
      out.push({ ed, ch, sid: i + 1, text: st.text.slice(lead).trim(), lead, heading: para[2], words: st.nW, tokens: r.n, first_person: c.fp, hedges: E.analyze(st.text, {}).research.stance.hedge, boosters: st.boostN || 0, passive: c.passive, nominalizations: c.nominal,
        aesthetic: st.text.replace(/[^A-Za-z0-9'-]+/g, ' ').trim().split(/\s+/).filter(x => AES.has(x.toLowerCase())).length, neg_modal: NEG.test(st.text) && MOD.test(st.text), before_verb: st.preV == null ? '' : st.preV, shares_prev: prev ? [...keys(st)].some(k => prev.has(k)) : '' }); }); }); return out; }

/* the words of a sentence that stand, in the same order, in its partner or partners */
const same = (a, b) => { let p = new Int32Array(b.length + 1); a.forEach(x => { const q = new Int32Array(b.length + 1); b.forEach((y, j) => { q[j + 1] = x === y ? p[j] + 1 : Math.max(p[j + 1], q[j]); }); p = q; }); return p[b.length]; };

/* the 120 marked sentences of Trial 27 (origin_alignment_marks.csv), scored again on these texts: the marks were made on an older copy of the same books */
function rescore(A, B, run) { const M = fs.readFileSync(path.join(__dirname, 'origin_alignment_marks.csv'), 'utf8').trim().split('\n').slice(1).map(l => l.match(/^(\d+),(\d+),(\w+),(\w+),(\w+),"(.*)"$/).slice(1)), n = { found: 0, asThen: 0, agree: 0 }, odd = [];
  M.forEach(([item, ed, ch, rule, mark, text]) => { const X = ed === '1859' ? A : B, g = run[ed === '1859' ? 'a' : 'b'], k = words(text.replace(/""/g, '"')).join(' '), at = X.map((r, i) => i).filter(i => X[i].ch === ch && words(X[i].text).join(' ') === k); if (!at.length) { odd.push('#' + item + ' not found'); return; } n.found++; const got = g[at[0]].group; if (got === rule) n.asThen++; else odd.push('#' + item + ' was ' + rule + ', now ' + got + ', marked ' + mark); if (got === mark) n.agree++; });
  console.log('marked sentences found', n.found, 'of', M.length + '; the rule answers as it did then on', n.asThen + '; it agrees with the marks on', n.agree); odd.forEach(x => console.log('  ' + x)); }

async function main() { const T = {}, want = new Map(fs.readFileSync(path.join(EXT, 'origin_chapters.csv'), 'utf8').trim().split('\n').slice(1).map(l => { const q = l.match(/("[^"]*"|[^,]*)(,|$)/g).map(x => x.replace(/,$/, '').replace(/^"|"$/g, '')); return [q[0], q]; }));
  const head = fs.readFileSync(path.join(EXT, 'origin_chapters.csv'), 'utf8').split('\n')[0].split(',').map(x => x.replace(/"/g, '').trim()), col = (id, c) => want.get(id)[head.indexOf(c)];
  const E = engine(); let bad = 0;
  for (const ed of [1859, 1872]) { const C = chapters(await book(BOOK[ed].id), ed); C.forEach(c => { const id = 'full-' + ed + '-' + c.ch, h = crypto.createHash('sha256').update(c.P.map(p => p.t).join('\n\n'), 'utf8').digest('hex'); if (h !== col(id, 'text_sha256')) { bad++; console.error('the text of ' + id + ' is not the text the article counts'); } }); T[ed] = rows(E, ed, C);
    /* the rows must add up to the article's own figures for every chapter */
    C.forEach(c => { const id = 'full-' + ed + '-' + c.ch, S = T[ed].filter(r => r.ch === c.ch), sum = k => S.reduce((t, r) => t + +r[k], 0), chk = (name, got, tol) => { const w = +col(id, name); if (Math.abs(got - w) > tol) { bad++; console.error(id, name, 'is', w, 'in the article and', got, 'from the rows'); } };
      chk('n_sentences', S.length, 0); chk('n_words', sum('words'), 0); chk('first_person_per_1000', 1000 * sum('first_person') / sum('tokens'), 0.03); chk('nominalization_per_1000', 1000 * sum('nominalizations') / sum('tokens'), 0.03); chk('passive_per_1000', 1000 * sum('passive') / sum('tokens'), 0.3);
      chk('hedges_per_1000', 1000 * sum('hedges') / sum('words'), 0.03); chk('boosters_per_1000', 1000 * sum('boosters') / sum('words'), 0.03); chk('aesthetic_count', sum('aesthetic'), 0); chk('neg_modal_sent_pct', 100 * sum('neg_modal') / S.length, 0.02); chk('neighbours_sharing_a_word_pct', 100 * S.slice(1).filter(r => r.shares_prev).length / (S.length - 1), 0.1); }); }
  if (bad) { console.error(bad + ' checks failed'); process.exit(1); }
  const A = T[1859], B = T[1872], runs = { main: align(A, B), lower: align(A, B, LOWER), higher: align(A, B, HIGHER) };
  const H = ['edition', 'passage', 'sentence_id', 'group', 'group_lower', 'group_higher', 'partners', 'n_words_compared', 'n_words_unchanged', 'n_words', 'n_tokens', 'first_person', 'hedges', 'boosters', 'passive', 'nominalizations', 'aesthetic', 'neg_modal', 'words_before_main_verb', 'shares_word_with_previous'], L = [H.join(',')], tf = v => v === '' ? '' : v ? 'TRUE' : 'FALSE';
  [[A, B, 'a'], [B, A, 'b']].forEach(([X, Y, s]) => X.forEach((r, i) => { const m = runs.main[s][i]; L.push([r.ed, r.ch, r.sid, m.group, runs.lower[s][i].group, runs.higher[s][i].group, m.with.map(j => Y[j].ch + ':' + Y[j].sid).join(' '), words(r.text).length, m.with.length ? same(words(r.text), m.with.flatMap(j => words(Y[j].text))) : 0, r.words, r.tokens, r.first_person, r.hedges, r.boosters, r.passive, r.nominalizations, r.aesthetic, tf(r.neg_modal), r.before_verb, tf(r.shares_prev)].join(',')); }));
  rescore(A, B, runs.main);
  console.log('headings that run into a sentence:', A.filter(r => r.lead).length, 'in 1859,', B.filter(r => r.lead).length, 'in 1872');
  fs.writeFileSync(path.join(EXT, 'origin_alignment.csv'), L.join('\n') + '\n');
  const n = (s, g) => runs.main[s].filter(r => r.group === g).length; console.log('1859: kept', n('a', 'kept'), 'rewritten', n('a', 'rewritten'), 'dropped', n('a', 'dropped'), 'headings', n('a', 'heading')); console.log('1872: kept', n('b', 'kept'), 'rewritten', n('b', 'rewritten'), 'added', n('b', 'added'), 'headings', n('b', 'heading')); }

/* the same rule with every cut-off a third lower and a third higher, to see what depends on them */
const LOWER = { near: 0.30, gap: 0.21, far: 0.50, least: 9, leastFar: 24 }, HIGHER = { near: 0.60, gap: 0.45, far: 0.75, least: 16, leastFar: 36 };

module.exports = { align, words, CUT, LOWER, HIGHER, rows, engine, main, ROOT, EXT, CACHE };
/* --headings: the start of each paragraph that opens in italics or capitals, to see how each edition sets its section headings */
async function headings() { for (const ed of [1859, 1872]) for (const c of chapters(await book(BOOK[ed].id), ed)) for (const p of c.P) if (p.h || /^_/.test(p.raw) || /^[A-Z][A-Z]+[ ,][A-Z]{2}/.test(p.raw)) console.log(ed, c.ch, p.h ? 'alone ' : 'run in', p.raw.slice(0, 110)); }

if (require.main === module) (process.argv.includes('--headings') ? headings() : main()).catch(e => { console.error(e); process.exit(1); });
