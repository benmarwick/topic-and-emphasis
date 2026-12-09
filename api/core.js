/* Topic & Emphasis: the tables a researcher works with.
   One function turns a text into four tidy tables (one row for the document, one for each sentence, one for each note, one for each content word).
   The command-line tool and the R and Python packages all call this file, so the three give the same numbers.
   It uses no file, no network, no clock and no random number: the same text always gives the same rows. */
function makeCore(E, META) {
  'use strict';
  const r = (v, d) => v == null || typeof v !== 'number' || !isFinite(v) ? null : +v.toFixed(d == null ? 2 : d);
  const pct = (a, b) => b ? r(100 * a / b, 1) : null;

  /* SHA-256 of the text as UTF-8, so that a table row can be tied to the exact input in any of the three languages. */
  function utf8(s) { const o = []; for (let i = 0; i < s.length; i++) { let c = s.charCodeAt(i); if (c >= 0xd800 && c < 0xdc00 && i + 1 < s.length) { const d = s.charCodeAt(i + 1); if (d >= 0xdc00 && d < 0xe000) { c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00); i++; } }
      if (c < 0x80) o.push(c); else if (c < 0x800) o.push(0xc0 | c >> 6, 0x80 | c & 63); else if (c < 0x10000) o.push(0xe0 | c >> 12, 0x80 | c >> 6 & 63, 0x80 | c & 63); else o.push(0xf0 | c >> 18, 0x80 | c >> 12 & 63, 0x80 | c >> 6 & 63, 0x80 | c & 63); } return o; }
  const K = []; { let n = 2, k = 0; const prime = x => { for (let i = 2; i * i <= x; i++) if (x % i === 0) return false; return true; }; while (k < 64) { if (prime(n)) K[k++] = (Math.cbrt(n) % 1) * 4294967296 >>> 0; n++; } }
  function sha256(str) { const b = utf8(String(str)), l = b.length; b.push(0x80); while (b.length % 64 !== 56) b.push(0); const bits = l * 8; for (let i = 7; i >= 0; i--) b.push(i > 3 ? Math.floor(bits / 4294967296) >>> (i - 4) * 8 & 255 : bits >>> i * 8 & 255);
    let h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]; const w = new Array(64), rot = (x, n) => x >>> n | x << 32 - n;
    for (let o = 0; o < b.length; o += 64) { for (let i = 0; i < 16; i++) w[i] = (b[o + 4 * i] << 24 | b[o + 4 * i + 1] << 16 | b[o + 4 * i + 2] << 8 | b[o + 4 * i + 3]) >>> 0;
      for (let i = 16; i < 64; i++) { const a = w[i - 15], c = w[i - 2]; w[i] = (w[i - 16] + (rot(a, 7) ^ rot(a, 18) ^ a >>> 3) + w[i - 7] + (rot(c, 17) ^ rot(c, 19) ^ c >>> 10)) >>> 0; }
      let [a, bb, c, d, e, f, g, hh] = h; for (let i = 0; i < 64; i++) { const t1 = (hh + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + (e & f ^ ~e & g) + K[i] + w[i]) >>> 0, t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + (a & bb ^ a & c ^ bb & c)) >>> 0; hh = g; g = f; f = e; e = d + t1 >>> 0; d = c; c = bb; bb = a; a = t1 + t2 >>> 0; }
      h = [h[0] + a, h[1] + bb, h[2] + c, h[3] + d, h[4] + e, h[5] + f, h[6] + g, h[7] + hh].map(x => x >>> 0); }
    return h.map(x => ('00000000' + x.toString(16)).slice(-8)).join(''); }

  /* The columns of each table, in order: name, type (Frictionless Table Schema), and what the column holds. */
  const F = { documents: [
    ['doc_id', 'string', 'The identifier you gave the document.'],
    ['engine_version', 'string', 'Version of Topic & Emphasis that made the row.'],
    ['text_sha256', 'string', 'SHA-256 of the text as UTF-8, to tie the row to the exact input.'],
    ['n_chars', 'integer', 'Length of the text in UTF-16 code units, as JavaScript counts.'],
    ['n_paragraphs', 'integer', 'Paragraphs of prose. Headings, lists, tables and reference lists are set aside.'],
    ['n_sentences', 'integer', 'Sentences of prose.'], ['n_words', 'integer', 'Words in those sentences.'],
    ['words_per_sentence', 'number', 'Mean words in a sentence.'], ['longest_sentence_words', 'integer', 'Words in the longest sentence.'],
    ['notes_total', 'integer', 'Notes raised by the rules, in every lens.'],
    ['flesch_reading_ease', 'number', 'Flesch (1948). Higher is easier. Counted on the cleaned text: citations in brackets, numbers and abbreviations dropped.'],
    ['flesch_kincaid_grade', 'number', 'Kincaid et al. (1975) grade level.'], ['smog_grade', 'number', 'SMOG grade.'], ['gunning_fog_grade', 'number', 'Gunning fog index.'],
    ['coleman_liau_grade', 'number', 'Coleman-Liau index.'], ['ari_grade', 'number', 'Automated Readability Index.'], ['lix', 'number', 'LIX: mean words in a sentence plus the share of words longer than six letters.'],
    ['median_words_before_main_verb', 'number', 'Middle sentence, by the words that come before its main verb.'], ['max_words_before_main_verb', 'integer', 'Most words before a main verb in any sentence.'],
    ['sentences_12_or_more_before_verb', 'integer', 'Sentences in which 12 words or more come before the main verb.'],
    ['passive_per_1000', 'number', 'A form of "be" and a past participle, in every 1,000 words. This and the next thirteen columns are counted the way pseudobibeR counts Biber\'s (1988) features, without a tagger.'],
    ['nominalization_per_1000', 'number', 'Words ending in -tion, -ment, -ness or -ity, in every 1,000 words.'], ['be_main_verb_per_1000', 'number', '"Be" as the main verb, in every 1,000 words.'],
    ['preposition_per_1000', 'number', 'Prepositions, in every 1,000 words.'], ['possibility_modal_per_1000', 'number', 'can, may, might, could, in every 1,000 words.'],
    ['seem_appear_per_1000', 'number', 'Forms of "seem" and "appear", in every 1,000 words.'], ['downtoner_per_1000', 'number', 'Downtoners (almost, somewhat, ...), in every 1,000 words.'],
    ['amplifier_per_1000', 'number', 'Amplifiers (very, completely, ...), in every 1,000 words.'], ['first_person_per_1000', 'number', 'I, me, my, we, us, our, in every 1,000 words.'],
    ['conjunct_per_1000', 'number', 'Linking adverbials (however, therefore, ...), in every 1,000 words.'], ['it_per_1000', 'number', '"It", in every 1,000 words.'],
    ['existential_there_per_1000', 'number', '"There is", "there are", in every 1,000 words.'], ['mattr_100', 'number', 'Moving-average type-token ratio over runs of 100 words. Empty under 100 words.'],
    ['mean_word_length', 'number', 'Mean letters in a word.'],
    ['mtld', 'number', 'Measure of textual lexical diversity. Empty for short texts.'], ['lexical_density_pct', 'number', 'Content words as a share of all words, counted without a tagger.'],
    ['on_common_word_lists_pct', 'number', 'Running words on the New General Service List or the New Academic Word List.'],
    ['connectives_per_1000', 'number', 'Connectives in every 1,000 words.'], ['connectives_additive', 'integer', 'Additive connectives.'], ['connectives_contrastive', 'integer', 'Contrastive connectives.'],
    ['connectives_causal', 'integer', 'Causal connectives.'], ['connectives_temporal', 'integer', 'Temporal connectives.'],
    ['neighbours_sharing_a_word_pct', 'number', 'Neighbouring sentences that share a content word.'], ['given_content_words_pct', 'number', 'Content words already used in an earlier sentence.'],
    ['hedges_per_1000', 'number', 'Hedges on the page\'s own list, in every 1,000 words.'], ['boosters_per_1000', 'number', 'Boosters on the page\'s own list, in every 1,000 words.'],
    ['noun_stacks', 'integer', 'Runs of four or more nouns.'], ['preposition_chains', 'integer', 'Runs of four or more prepositional phrases.'],
    ['passives_with_no_agent', 'integer', 'Passive verbs with no "by" phrase.'],
    ['sentences_over_20_words', 'integer', 'Sentences longer than 20 words, the limit ASD-STE100 sets for a procedure.'], ['sentences_over_25_words', 'integer', 'Sentences longer than 25 words, the limit ASD-STE100 sets for a description.'],
    ['longest_noun_run', 'integer', 'Longest run of nouns in any sentence. ASD-STE100 sets a limit of three.'], ['longest_paragraph_sentences', 'integer', 'Sentences in the longest paragraph. ASD-STE100 sets a limit of six.']],
   sentences: [
    ['doc_id', 'string', 'The document.'], ['sentence_id', 'integer', 'Position of the sentence in the document, from 1.'], ['paragraph_id', 'integer', 'Position of its paragraph, from 1. Empty for a heading or other block that is set aside.'],
    ['start', 'integer', 'Offset of the first character in the document, from 0, in UTF-16 code units.'], ['end', 'integer', 'Offset just past the last character.'],
    ['n_words', 'integer', 'Words in the sentence.'], ['words_before_main_verb', 'integer', 'Words before the main verb. Empty when no main verb was found.'],
    ['main_verb', 'string', 'The main verb, as the rules found it.'], ['subject', 'string', 'The head word of the subject, as the rules found it.'],
    ['subject_key', 'string', 'The subject as the page groups it in "Whose story the draft tells": a pronoun as written, any other word by its rough stem. Empty when the rules found no subject that could be one.'],
    ['subject_kind', 'string', 'The group of the subject in "Whose story the draft tells": writer ("I", "we"), pointer ("this", "it", "there"), pronoun, action (a noun made from a verb) or named.'],
    ['verb_base', 'string', 'The main verb in its base form, as the page groups it in "What your sentences do".'],
    ['verb_kind', 'string', 'The group of the main verb in "What your sentences do": be_have, reporting, light or other.'],
    ['verb_passive', 'boolean', 'Whether the main verb is part of a passive.'],
    ['passives', 'integer', 'Passive verbs in the sentence.'], ['hedges', 'integer', 'Hedges in the sentence.'], ['boosters', 'integer', 'Boosters in the sentence.'], ['citations', 'integer', 'Citations in the sentence.'],
    ['link', 'string', 'How the sentence joins the one before, by repeated words: start, fluid, inverted, outofsync or disconnected (Kinnunen et al. 2012).'],
    ['progression', 'string', 'Where the opening of the sentence comes from, within its paragraph (Danes 1974): constant (a word from the opening of the sentence before), linear (from its close), return (from an earlier sentence in the paragraph), named ("this" with a noun), pronoun (a pronoun or "this" alone) or new. Empty for the first sentence of a paragraph, and in a paragraph of one sentence.'],
    ['opening_start', 'integer', 'First word of the opening (the topic position), counting words in the sentence from 1. Empty when no opening was found.'], ['opening_end', 'integer', 'Last word of the opening.'],
    ['close_start', 'integer', 'First word of the close (the stress position), counting from 1. Empty when no close was found.'], ['close_end', 'integer', 'Last word of the close.'],
    ['opens_with_pointer', 'string', 'The pointing word that opens the sentence (This, It, They, ...), if any.'], ['pointer_named', 'boolean', 'Whether a noun follows that word ("this decline").'],
    ['longest_noun_run', 'integer', 'Longest run of nouns.'], ['tense', 'string', 'Tense of the main verb: past or present.'], ['notes', 'integer', 'Notes on this sentence.'], ['text', 'string', 'The sentence. Left out with include_text = false.']],
   notes: [
    ['doc_id', 'string', 'The document.'], ['note_id', 'integer', 'Number of the note within the document.'], ['sentence_id', 'integer', 'The sentence it is about.'], ['paragraph_id', 'integer', 'The paragraph.'],
    ['lens', 'string', 'Key of the lens that raised it.'], ['lens_name', 'string', 'Name of the lens.'], ['finding', 'string', 'What the rule found.'], ['severity', 'integer', '2 for a note, 3 for one the page ranks first.'],
    ['about_paragraph', 'boolean', 'True when the note is about the whole paragraph.'], ['start', 'integer', 'Offset of the marked words in the document, from 0, in UTF-16 code units. Empty when the note marks no words.'], ['end', 'integer', 'Offset just past them.'],
    ['marked_text', 'string', 'The marked words. Left out with include_text = false.'], ['question', 'string', 'The question the note puts to the writer.'], ['explanation', 'string', 'Why the rule fired.'], ['advice', 'string', 'One way to revise.']],
   terms: [
    ['doc_id', 'string', 'The document.'], ['sentence_id', 'integer', 'The sentence.'], ['term_id', 'integer', 'Number of the content word within its sentence, from 1. A word used twice in one sentence has two rows.'],
    ['paragraph_id', 'integer', 'The paragraph. Empty for a heading or other block that is set aside.'], ['word_index', 'integer', 'Position of the word in the sentence, counting words from 1.'],
    ['in_opening', 'boolean', 'Whether the word stands in the opening of the sentence (the topic position).'], ['in_close', 'boolean', 'Whether it stands in the close (the stress position).'],
    ['prev_word_index', 'integer', 'Where the same term last stands in the sentence before, counting words from 1. Empty when the sentence before does not use it. This is the join the Link ladder draws.'],
    ['seen_before', 'boolean', 'Whether the term was met in any earlier sentence of the document, or is a noun named by "this" or "these" (which the rules count as given).'],
    ['before_main_verb', 'boolean', 'Whether the word comes before the main verb of its sentence, where readers look for the topic. Empty when no main verb was found.'],
    ['grid_rank', 'integer', 'The row of this term in the page\'s topic grid (nouns used in two or more sentences, up to fourteen, in order of first use). Empty for a word the grid does not chart.'],
    ['word', 'string', 'The word as written. Left out with include_text = false.'], ['term', 'string', 'The form the rules match on, a rough stem: "routes" and "route" are both "rout". Left out with include_text = false.']] };
  META.noteLenses.forEach(k => F.documents.push(['notes_' + k, 'integer', 'Notes in the lens "' + (META.lenses[k] || k) + '".']));

  /* The groups of "Whose story the draft tells" and "What your sentences do", as the page makes them (src/ui.js; tests/geom_data.test.js checks that the lists agree). */
  const SJ_I = new Set('i we'.split(' ')), SJ_PT = new Set('this that these those it there'.split(' ')), SJ_PR = new Set('he she they you one who which what'.split(' '));
  const VBX = {}; 'be is am are was were been being'.split(' ').forEach(w => VBX[w] = 'be'); 'have has had having'.split(' ').forEach(w => VBX[w] = 'have'); 'do does did done doing'.split(' ').forEach(w => VBX[w] = 'do');
  const VB_BE = new Set('be have'.split(' ')), VB_REP = new Set('argue suggest show find claim state note report demonstrate indicate propose observe highlight examine investigate explore conclude explain describe contend maintain assert emphasise emphasize reveal'.split(' ')), VB_LIGHT = new Set('make do give take conduct perform undertake provide occur exist involve carry get put use'.split(' '));
  const vbase = l => { l = l.replace(/\u2019/g, "'"); if (VBX[l]) return VBX[l]; const f = E.verbBase(l); if (f !== l) return f; for (const c of E.lemmas(l)) if (c !== l && c.length > 2 && E.wordTier(c) <= 3) return c; return l; };
  function subjectOf(st) { if (!(st.head >= 0)) return null; const tk = st.T[st.head]; if (!tk || !tk.w) return null; const w = tk.l.replace(/\u2019s$|'s$/, ''), pr = SJ_I.has(w) || SJ_PT.has(w) || SJ_PR.has(w);
    if (!pr && (E.isFunc(w) || !/^\p{L}{2,}/u.test(w))) return null;
    return { key: pr ? w : E.stem(w), kind: SJ_I.has(w) ? 'writer' : SJ_PT.has(w) ? 'pointer' : SJ_PR.has(w) ? 'pronoun' : E.isNom(w) ? 'action' : 'named' }; }
  function verbOf(st) { if (!(st.v >= 0 && st.ve >= 0)) return null; const tk = st.T[st.ve]; if (!tk || !tk.w) return null; const b = vbase(tk.l);
    return { base: b, kind: VB_BE.has(b) ? 'be_have' : VB_REP.has(b) ? 'reporting' : VB_LIGHT.has(b) ? 'light' : 'other', passive: (st.passives || []).some(p => st.ve >= p.a && st.ve <= p.b) }; }
  function analyse(text, o) { o = o || {}; text = String(text == null ? '' : text); const id = String(o.doc_id == null ? '' : o.doc_id), keep = o.include_text !== false;
    const A = E.analyze(text, { claim: o.claim || '', title: o.title || '', kind: o.kind || '' }), S = A.sents, R = A.research || {}, X = R.read || null, V = E.rates(S.map(s => s.text).join(' ')).v;
    const by = {}, perS = {}; A.findings.forEach(f => { by[f.lens] = (by[f.lens] || 0) + 1; if (!f.para) perS[f.s] = (perS[f.s] || 0) + 1; });
    const body = A.paras.filter(p => p.ord != null), paraOf = st => A.paras[st.p] && A.paras[st.p].ord != null ? A.paras[st.p].ord + 1 : null, nW = S.reduce((a, s) => a + s.nW, 0), per = v => nW ? r(1000 * v / nW, 2) : null;
    const d = { doc_id: id, engine_version: META.version, text_sha256: sha256(text), n_chars: text.length, n_paragraphs: body.length, n_sentences: S.length, n_words: nW, words_per_sentence: S.length ? r(nW / S.length, 2) : null, longest_sentence_words: S.length ? Math.max(...S.map(s => s.nW)) : null, notes_total: A.findings.length,
      flesch_reading_ease: X ? r(X.fre, 1) : null, flesch_kincaid_grade: X ? r(X.fk, 1) : null, smog_grade: X ? r(X.smog, 1) : null, gunning_fog_grade: X ? r(X.fog, 1) : null, coleman_liau_grade: X ? r(X.cl, 1) : null, ari_grade: X ? r(X.ari, 1) : null, lix: X ? r(X.lix, 1) : null,
      median_words_before_main_verb: R.pre ? r(R.pre.median, 1) : null, max_words_before_main_verb: R.pre ? R.pre.max : null, sentences_12_or_more_before_verb: S.filter(s => (s.preV || 0) >= 12).length,
      passive_per_1000: r(V.passive), nominalization_per_1000: r(V.nominal), be_main_verb_per_1000: r(V.bemain), preposition_per_1000: r(V.prep), possibility_modal_per_1000: r(V.modal), seem_appear_per_1000: r(V.seem), downtoner_per_1000: r(V.down), amplifier_per_1000: r(V.amp),
      first_person_per_1000: r(V.fp), conjunct_per_1000: r(V.conj), it_per_1000: r(V.it), existential_there_per_1000: r(V.there), mattr_100: r(V.mattr, 3), mean_word_length: r(V.wlen, 2),
      mtld: R.lex ? r(R.lex.mtld, 1) : null, lexical_density_pct: R.ld ? r(R.ld.all, 1) : null, on_common_word_lists_pct: R.cover ? pct(R.cover.ngsl + R.cover.nawl, R.cover.n) : null,
      connectives_per_1000: R.conn ? r(R.conn.per, 2) : null, connectives_additive: R.conn ? R.conn.by.add : null, connectives_contrastive: R.conn ? R.conn.by.con : null, connectives_causal: R.conn ? R.conn.by.cau : null, connectives_temporal: R.conn ? R.conn.by.tem : null,
      neighbours_sharing_a_word_pct: R.over ? pct(R.over.lh, R.over.lp) : null, given_content_words_pct: R.given ? pct(R.given.old, R.given.cw) : null,
      hedges_per_1000: R.stance ? r(R.stance.hper, 2) : null, boosters_per_1000: R.stance ? r(R.stance.bper, 2) : null, noun_stacks: R.phrase ? R.phrase.stacks : null, preposition_chains: R.phrase ? R.phrase.chains : null, passives_with_no_agent: R.pas ? R.pas.agentless : null,
      sentences_over_20_words: S.filter(s => s.nW > 20).length, sentences_over_25_words: S.filter(s => s.nW > 25).length, longest_noun_run: S.reduce((a, s) => Math.max(a, s.nnMax || 0), 0), longest_paragraph_sentences: body.reduce((a, p) => Math.max(a, p.sents.length), 0) };
    META.noteLenses.forEach(k => { d['notes_' + k] = by[k] || 0; });
    const SB = S.map(subjectOf), VB = S.map(verbOf);
    const sentences = S.map(st => { const row = { doc_id: id, sentence_id: st.i + 1, paragraph_id: paraOf(st), start: st.s, end: st.e, n_words: st.nW, words_before_main_verb: st.preV == null ? null : st.preV,
      main_verb: st.v != null && st.v >= 0 && st.T[st.v] ? st.text.slice(st.T[st.v].s, st.T[st.ve != null && st.ve >= st.v && st.T[st.ve] ? st.ve : st.v].e) : null, subject: st.head != null && st.head >= 0 && st.T[st.head] ? st.T[st.head].t : null,
      subject_key: (SB[st.i] || {}).key || null, subject_kind: (SB[st.i] || {}).kind || null, verb_base: (VB[st.i] || {}).base || null, verb_kind: (VB[st.i] || {}).kind || null, verb_passive: VB[st.i] ? VB[st.i].passive : null,
      passives: (st.passives || []).length, hedges: st.hedgeN || 0, boosters: st.boostN || 0, citations: st.citeN || 0, link: st.link ? st.link.type : null,
      opens_with_pointer: st.ptr ? st.ptr.w : null, pointer_named: st.ptr ? !!st.ptr.named : null, longest_noun_run: st.nnMax || 0, tense: st.tense || null, notes: perS[st.i] || 0 }; if (keep) row.text = st.text.trim(); return row; });
    const wd = (st, t) => t > 0 ? st.pre[t - 1] : 0;
    sentences.forEach((row, q) => { const st = S[q], tp = st.topic, sp = st.stress, PG = { constant: 'constant', linear: 'linear', ret: 'return', named: 'named', ref: 'pronoun', fresh: 'new' };
      const add = { progression: st.prog ? PG[st.prog] || st.prog : null, opening_start: tp ? wd(st, tp[0]) + 1 : null, opening_end: tp ? st.pre[tp[1]] : null, close_start: sp ? wd(st, sp[0]) + 1 : null, close_end: sp ? st.pre[sp[1]] : null };
      sentences[q] = Object.assign({}, ...Object.keys(row).flatMap(k => k === 'link' ? [{ [k]: row[k] }, add] : [{ [k]: row[k] }])); });
    const GR = new Map(((A.grid && A.grid.terms) || []).map((t, n) => [t.k, { rank: n + 1, cells: t.cells }]));
    const terms = []; S.forEach(st => { const pv = st.i > 0 ? S[st.i - 1] : null, tp = st.topic, sp = st.stress;
      (st.cw || []).forEach((c, n) => { const m = pv ? (pv.cw || []).filter(x => x.k === c.k).pop() : null, row = { doc_id: id, sentence_id: st.i + 1, term_id: n + 1, paragraph_id: paraOf(st), word_index: st.pre[c.i],
        in_opening: !!tp && c.i >= tp[0] && c.i <= tp[1], in_close: !!sp && c.i >= sp[0] && c.i <= sp[1], prev_word_index: m ? pv.pre[m.i] : null, seen_before: !!c.old,
          before_main_verb: c.side ? c.side === 'L' : null, grid_rank: GR.has(c.k) && GR.get(c.k).cells[st.i] !== undefined ? GR.get(c.k).rank : null };
        if (keep) { row.word = st.T[c.i].t; row.term = c.k; } terms.push(row); }); });
    const notes = A.findings.map((f, n) => { const st = S[f.s], has = f.a != null && f.b != null && st, row = { doc_id: id, note_id: n + 1, sentence_id: f.s + 1, paragraph_id: st ? paraOf(st) : null, lens: f.lens, lens_name: META.lenses[f.lens] || f.lens, finding: f.title, severity: f.sev || 2, about_paragraph: !!f.para,
      start: has ? st.s + f.a : null, end: has ? st.s + f.b : null }; if (keep) row.marked_text = has ? st.text.slice(f.a, f.b) : null; row.question = f.q || null; row.explanation = f.detail || null; row.advice = f.tip || null; return row; });
    return { document: d, sentences, notes, terms }; }

  const TEXTF = ['text', 'marked_text', 'word', 'term'], TABLES = ['documents', 'sentences', 'notes', 'terms'];
  const fields = (t, keep) => F[t].filter(f => keep !== false || !TEXTF.includes(f[0]));
  /* A Frictionless Data Package descriptor for the four CSV files. It holds no date, so two runs on the same input write the same bytes. */
  function datapackage(o) { o = o || {}; const res = t => ({ name: t, path: t + '.csv', format: 'csv', mediatype: 'text/csv', encoding: 'utf-8', schema: { fields: fields(t, o.include_text).map(f => ({ name: f[0], type: f[1], description: f[2] })), primaryKey: t === 'documents' ? ['doc_id'] : t === 'sentences' ? ['doc_id', 'sentence_id'] : t === 'terms' ? ['doc_id', 'sentence_id', 'term_id'] : ['doc_id', 'note_id'], missingValues: [''] } });
    const p = { name: 'topic-and-emphasis-results', title: 'Topic & Emphasis: counts and notes for a set of texts', profile: 'tabular-data-package', licenses: [{ name: 'MIT', title: 'MIT License (the software; your texts and these tables are yours)' }],
      sources: [{ title: 'Topic & Emphasis ' + META.version, path: 'https://github.com/benmarwick/topic-and-emphasis' }], engine_version: META.version, resources: TABLES.map(res) };
    if (o.inputs) p.inputs = o.inputs; return p; }
  /* SARIF 2.1.0: the notes as the results of a static analysis, one artifact for each document. */
  const slug = s => String(s).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  function sarif(docs) { const used = new Set(); docs.forEach(d => d.notes.forEach(n => used.add(n.lens))); const rules = META.noteLenses.filter(k => used.has(k)).concat([...used].filter(k => !META.noteLenses.includes(k)).sort());
    const lineOf = (text, off) => { let line = 1, col = 1; for (let i = 0; i < off && i < text.length; i++) { if (text[i] === '\n') { line++; col = 1; } else col++; } return [line, col]; };
    return { $schema: 'https://json.schemastore.org/sarif-2.1.0.json', version: '2.1.0', runs: [{ tool: { driver: { name: 'Topic & Emphasis', version: META.version, informationUri: 'https://github.com/benmarwick/topic-and-emphasis',
        rules: rules.map(k => ({ id: k, name: META.lenses[k] || k, shortDescription: { text: META.lenses[k] || k }, helpUri: 'https://benmarwick.github.io/topic-and-emphasis/#lens-' + slug(META.lenses[k] || k) })) } },
      artifacts: docs.map(d => ({ location: { uri: d.uri }, hashes: { 'sha-256': d.document.text_sha256 } })),
      results: docs.flatMap((d, ai) => d.notes.map(n => { const s = d.sentences[n.sentence_id - 1], a = n.start != null ? n.start : s ? s.start : 0, b = n.end != null ? n.end : s ? s.end : 0, [line, col] = lineOf(d.text || '', a);
        return { ruleId: n.lens, ruleIndex: rules.indexOf(n.lens), level: n.severity >= 3 ? 'warning' : 'note', message: { text: n.finding + (n.question ? ' ' + n.question : '') },
          locations: [{ physicalLocation: { artifactLocation: { uri: d.uri, index: ai }, region: { startLine: line, startColumn: col, charOffset: a, charLength: Math.max(0, b - a) } } }], properties: { sentence_id: n.sentence_id, paragraph_id: n.paragraph_id, advice: n.advice } }; })) }] }; }
  /* One value as a CSV cell (RFC 4180). */
  const cell = v => v == null ? '' : typeof v === 'boolean' ? (v ? 'true' : 'false') : /[",\n\r]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
  function csv(table, rows, keep) { const fs = fields(table, keep).map(f => f[0]); return fs.join(',') + '\n' + rows.map(x => fs.map(k => cell(x[k])).join(',') + '\n').join(''); }
  /* Many documents at once: [{doc_id, text, claim?, kind?, title?}] in, the four tables out. */
  function batch(docs, o) { o = o || {}; const out = { engine_version: META.version, documents: [], sentences: [], notes: [], terms: [] }; (docs || []).forEach((x, i) => { const a = analyse(x.text, { doc_id: x.doc_id == null ? 'doc' + (i + 1) : x.doc_id, claim: x.claim || o.claim, kind: x.kind || o.kind, title: x.title, include_text: o.include_text });
      out.documents.push(a.document); a.sentences.forEach(s => out.sentences.push(s)); a.notes.forEach(n => out.notes.push(n)); a.terms.forEach(x => out.terms.push(x)); }); return out; }
  return { version: META.version, tables: TABLES, analyse, batch, fields: F, columns: (t, keep) => fields(t, keep).map(f => f[0]), datapackage, sarif, csv, sha256, lenses: META.lenses };
}
if (typeof module !== 'undefined' && module.exports) module.exports = makeCore;
