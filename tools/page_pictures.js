#!/usr/bin/env node
/* The page's own geometry for its pictures, worked out from the engine's internal analysis (not from the four tables),
   so that r/ggtopicemphasis can be tested against it. Where the page has a pure function (sdPath, bandOf), its own code
   is read from src/ui.js and run; elsewhere the page's formulas are followed line by line.

     node tools/page_pictures.js > r/ggtopicemphasis/tests/testthat/golden/page_pictures.json

   Texts: tests/golden/input.jsonl and r/ggtopicemphasis/inst/extdata/example_texts.jsonl. tests/geom_data.test.js
   checks that the committed file is current. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const src = read('api/topic-emphasis.bundle.js').replace('return makeCore(E,', 'globalThis.__E=E;return makeCore(E,');
const ctx = {}; vm.createContext(ctx); vm.runInContext(src, ctx); const E = ctx.__E;
const ui = read('src/ui.js'), grab = re => { const m = ui.match(re); if (!m) throw new Error('not found in src/ui.js: ' + re); return m[0]; };
const bandOf = vm.runInNewContext('(' + grab(/const bandOf=n=>[^;]+;/).replace(/^const bandOf=/, '').replace(/;$/, '') + ')');
const sdPath = vm.runInNewContext('(' + grab(/function sdPath\(S\)\{[\s\S]*?return seg;\}/) + ')');
const MOSW = vm.runInNewContext('(' + grab(/const MOSW=\(c,mx\)=>[^;]+;/).replace(/^const MOSW=/, '').replace(/;$/, '') + ')');
const docs = read('tests/golden/input.jsonl').trim().split('\n').concat(read('r/ggtopicemphasis/inst/extdata/example_texts.jsonl').trim().split('\n')).map(JSON.parse);
// Also include two Darwin passages (sentences over 40 words test the ladder's 40-word cap).
const parseCsv = txt => {
  const rows = []; let row = [], field = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"' && txt[i + 1] === '"') { field += '"'; i++; } else if (c === '"') q = false; else field += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(field); if (row.length > 1 || row[0] !== '') rows.push(row); row = []; field = ''; }
    else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  const hdr = rows[0];
  return rows.slice(1).map(r => Object.fromEntries(hdr.map((k, j) => [k, r[j] || ''])));
};
const originSents = parseCsv(read('r/ggtopicemphasis/inst/extdata/origin_sentences.csv'));
for (const id of ['origin-1859-closing', 'origin-1859-ch01']) {
  const s = originSents.filter(r => r.doc_id === id).sort((a, b) => Number(a.sentence_id) - Number(b.sentence_id));
  if (s.length) docs.push({ doc_id: id, text: s.map(r => r.text).join(' ') });
}
const out = { note: 'Made by tools/page_pictures.js from the engine of version ' + JSON.parse(read('package.json')).version + '.', docs: {} };
for (const d of docs) {
  const A = E.analyze(d.text, {}), S = A.sents, ord = st => A.paras[st.p] && A.paras[st.p].ord != null ? A.paras[st.p].ord + 1 : null;
  const o = {};
  // portraits: the heights and classes portraitHTML() gives each sentence
  const cnt = {}; A.findings.forEach(f => { if (!f.para && !f.ok) cnt[f.s] = (cnt[f.s] || 0) + 1; });
  o.portraits = S.map(st => { const w = st.preV || 0, n = cnt[st.i] || 0; return { sentence_id: st.i + 1, length_pct: Math.max(8, Math.min(st.nW, 50) * 2), length_band: bandOf(st.nW),
    wait_pct: Math.max(8, Math.min(w, 25) * 4), wait_class: w >= 12 ? 'w3' : w >= 8 ? 'w2' : 'w1', link: st.link ? st.link.type : 'start', notes_class: n >= 5 ? 3 : n >= 3 ? 2 : n >= 1 ? 1 : 0 }; });
  // the draft as a line: the page's own sdPath()
  o.draft_line = sdPath(S).map(s => ({ sentence_id: s.i + 1, x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2, band: bandOf(s.n), paragraph_start: !!s.p }));
  // where the length sits: lengthHTML()
  o.verb_lines = S.map(st => ({ sentence_id: st.i + 1, before: st.preV == null ? null : st.preV, after: st.preV == null ? null : st.nW - st.preV, hot: st.preV != null && st.preV >= 12, no_verb: st.preV == null }));
  // the link ladder: ladderHTML(), from each sentence's content words, opening and close
  const CAP = 40, ps = A.paras.filter(p => p.ord != null && p.sents.length >= 2);
  o.ladder = { rungs: [], dots: [], links: [] };
  ps.forEach(p => p.sents.forEach((i, r) => { const st = S[i], wb = ti => ti > 0 ? st.pre[ti - 1] : 0, tp = st.topic, sp = st.stress, pv = st.i > 0 ? S[st.i - 1] : null, seen = new Set();
    o.ladder.rungs.push({ paragraph_id: p.ord + 1, sentence_id: st.i + 1, row: r, xend: Math.min(CAP, st.nW), has_opening: !!tp, has_close: !!(sp && wb(sp[0]) < CAP), opening: tp ? [Math.min(CAP, wb(tp[0])), Math.min(CAP, st.pre[tp[1]])] : null,
      close: sp && wb(sp[0]) < CAP ? [wb(sp[0]), Math.min(CAP, st.pre[sp[1]])] : null });
    st.cw.forEach(c => { if (seen.has(c.k)) return; seen.add(c.k); const at = wb(c.i) + 0.5, inT = !!tp && c.i >= tp[0] && c.i <= tp[1], m = pv ? pv.cw.filter(q => q.k === c.k).pop() : null;
      if (at > CAP) return;
      if (m) { o.ladder.dots.push({ sentence_id: st.i + 1, x: at, kind: inT ? 'opening' : 'late' });
        o.ladder.links.push({ sentence_id: st.i + 1, x: r > 0 ? Math.min(CAP, (m.i > 0 ? pv.pre[m.i - 1] : 0) + 0.5) : at, xend: at, from_row_above: r > 0, in_opening: inT }); }
      else if (c.old) o.ladder.dots.push({ sentence_id: st.i + 1, x: at, kind: 'earlier' }); }); }));
  // the topic grid: the engine's own grid terms and cells
  o.topic_grid = A.grid.terms.map((g, n) => ({ row: n + 1, word: g.w, cells: Object.keys(g.cells).map(Number).sort((a, b) => a - b).map(s => ({ sentence_id: s + 1, side: g.cells[s] === 'L' ? 'before' : 'after' })) }));
  // the mosaics: counts and weights, as mosaicHTML() would set them
  for (const what of ['subjects', 'verbs']) { const col = what === 'subjects' ? 'subject_key' : 'verb_base';
    const rows = ctx.TopicEmphasis.analyse(d.text, { doc_id: d.doc_id }).sentences.filter(s => s[col] != null), m = new Map();
    rows.forEach(s => m.set(s[col], (m.get(s[col]) || 0) + 1)); const mx = Math.max(1, ...m.values());
    o[what] = [...m.entries()].map(([k, n]) => ({ key: k, count: n, weight: MOSW(n, mx) })).sort((a, b) => a.key < b.key ? -1 : 1); }
  out.docs[d.doc_id] = o;
}
process.stdout.write(JSON.stringify(out, null, 1) + '\n');
