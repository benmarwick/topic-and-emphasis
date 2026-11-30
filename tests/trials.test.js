// The trials of the optional models: the write-up says what the results file says, and a mark that failed its trial is not in the page.
// Run:  node tests/trials.test.js      (the trials themselves are run by tools/trials/run_trials.py and need a browser and the models)
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const R = JSON.parse(read('docs/trials/results.json')), doc = read('docs/trials/RESULTS.md'), C = JSON.parse(read('tools/trials/cases.json')), ui = read('src/ui.js');
const has = (s, why) => assert.ok(doc.includes(s), 'RESULTS.md does not say “' + s + '” (' + why + ')');

// 1 the link after the verb: both sets, as counted
for (const k of ['link', 'link_heldout']) { const L = R[k], m = L.could_be_measured; assert.strictEqual(L.pairs_of_each_kind, 8); assert.strictEqual(C[k].length, 8); assert.ok(C[k].every(c => c.length === 4));
  assert.strictEqual(L.margin, 0.19); assert.ok(m.late <= 8 && m.front <= 8 && m.none <= 8); }
has('| late links marked as late | ' + R.link.late_marked_late + ' of ' + R.link.could_be_measured.late + ' | **' + R.link_heldout.late_marked_late + ' of ' + R.link_heldout.could_be_measured.late + '** |', 'late links');
has('| front links wrongly marked as late | ' + R.link.front_marked_late + ' of ' + R.link.could_be_measured.front + ' | ' + R.link_heldout.front_marked_late + ' of ' + R.link_heldout.could_be_measured.front + ' |', 'false alarms');
has('| unrelated sentences seen as a fresh start | ' + R.link.unrelated_marked_as_a_fresh_start + ' of ' + R.link.could_be_measured.none + ' | ' + R.link_heldout.unrelated_marked_as_a_fresh_start + ' of ' + R.link_heldout.could_be_measured.none + ' |', 'fresh starts');
// it failed on the pairs it was not tuned on, so the page must not show it
assert.ok(R.link_heldout.late_marked_late / R.link_heldout.could_be_measured.late < 0.5, 'the mark now passes: reconsider shipping it, and rewrite RESULTS.md');
assert.ok(!/kind==='late'|late:\['its link arrives/.test(ui) && !/gn-kl/.test(read('src/head.html')), 'the page shows a mark that failed its trial');

// 2 a claim against a paragraph
{ const N = R.nli.correct_of_8, row = (name, k) => '| ' + name + ' | ' + (k === 'whole_paragraph' ? '**' + N[k].sup + '**' : N[k].sup) + ' | ' + (k === 'long_section_whole' ? '**' + N[k].con + '**' : N[k].con) + ' | ' + N[k].unr + ' |';
  assert.strictEqual(R.nli.claims, 8); assert.strictEqual(C.nli.length, 8); assert.strictEqual(R.nli.tokens_long_section, 512);
  has(row('the whole paragraph (about 80 tokens)', 'whole_paragraph'), 'whole paragraph'); has(row('sentence by sentence', 'sentence_by_sentence'), 'by sentence');
  has(row('a long section, whole (cut at 512 tokens)', 'long_section_whole'), 'long section'); has(row('a long section, sentence by sentence', 'long_section_sentence_by_sentence'), 'long section by sentence'); }

// 3 the label of a sentence
{ const M = R.moves, pc = v => Math.round(100 * v) + '%'; assert.strictEqual(M.sentences, 300);
  has('where they gave a label (' + M.rules_gave_a_label_to + ' of 300 sentences) | ' + pc(M.rules_right_when_they_gave_one), 'rules'); has('over all 300 | ' + pc(M.rules_right_of_all), 'rules, all');
  has('| ' + pc(M.entailment_model_no_examples) + ' |', 'entailment model'); has('| ' + pc(M.meaning_model_20_examples_each) + ' |', 'meaning model'); }
// 4 a long-window entailment model on the cases of trial 2: each file of its weights against the pass marks, which are not to be moved
{ const NAME = 'ModernBERT-base-nli', MARK = { sup: 6, con: 6, unr: 7 }, F = { q8: '8 bits', fp32: 'full precision', fp16: '16 bits' }, J = f => JSON.parse(read('docs/trials/' + f));
  const X = {}, K = J('results-' + NAME + '-cases.json'), ROWS = ['whole_paragraph', 'long_section_whole'], KINDS = ['sup', 'con', 'unr'];
  has('at least 6 of 8 supports, 6 of 8 contradictions and 7 of 8 unrelated', 'the pass marks as they were set');
  for (const d in F) { const N = (X[d] = J('results-' + NAME + '-' + d + '.json').nli).correct_of_8;
    assert.strictEqual(X[d].model, 'trial/' + NAME); assert.strictEqual(X[d].claims, 8); assert.ok(X[d].tokens_long_section > 512, d + ': the long section was cut, so its row shows nothing');
    // the record of each case counts the same rows as the runner
    for (const m of ROWS.concat('sentence_by_sentence')) assert.deepStrictEqual(K.runs[d].correct_of_8[m], N[m], d + ': nli_cases.py and run_trials.py disagree on ' + m);
    assert.strictEqual(K.runs[d].cases.length, 24);
    // it failed, so nothing is built on it
    assert.ok(!ROWS.every(m => KINDS.every(k => N[m][k] >= MARK[k])), d + ': this file now passes: look at its size, licence and speed, and rewrite RESULTS.md'); }
  assert.ok(!/ModernBERT-base-nli/i.test(ui), 'the page names a model that failed its trial');
  // the table, with a figure in bold where it misses its mark
  const row = (name, N, bold) => '| ' + name + ' | ' + KINDS.map(k => bold && N[k] < MARK[k] ? '**' + N[k] + '**' : N[k]).join(' | ') + ' |';
  for (const d of ['q8', 'fp32']) { const N = X[d].correct_of_8, q = d === 'q8';
    has(row(F[d] + ': the whole paragraph' + (q ? ' (up to ' + X[d].tokens_whole_paragraph_max + ' tokens)' : ''), N.whole_paragraph, true), F[d] + ', whole paragraph');
    has(row(F[d] + ': a long section, whole' + (q ? ' (up to ' + X[d].tokens_long_section + ' tokens, none cut)' : ''), N.long_section_whole, true), F[d] + ', long section');
    has(row(F[d] + ': sentence by sentence', N.sentence_by_sentence, false), F[d] + ', by sentence'); }
  has(row('the shipped model, from trial 2: the whole paragraph', R.nli.correct_of_8.whole_paragraph, false), 'the shipped model beside it');
  // what the write-up says of single cases
  const verdicts = d => [].concat(...ROWS.map(m => K.runs[d].cases.map(c => c[m].got))), differ = (a, b) => verdicts(a).filter((v, i) => v !== verdicts(b)[i]).length;
  const read_as = (d, kind, got) => ROWS.reduce((n, m) => n + K.runs[d].cases.filter(c => c.kind === kind && c[m].got === got).length, 0);
  assert.deepStrictEqual(X.fp16.correct_of_8, X.fp32.correct_of_8, '16 bits and full precision no longer count the same'); assert.strictEqual(differ('fp16', 'fp32'), 0, '16 bits and full precision no longer agree on all 48');
  has('disagree on ' + differ('q8', 'fp32') + ' of the 48 paragraphs and long sections', '8 bits against full precision');
  assert.deepStrictEqual([read_as('q8', 'con', 'ent'), read_as('fp32', 'con', 'ent'), read_as('fp16', 'con', 'ent')], [3, 1, 1], 'contradictions read as support: RESULTS.md says three, one and one');
  for (const d in F) { assert.strictEqual(read_as(d, 'sup', 'con'), 0, d + ': a supporting paragraph, read whole, was taken for a contradiction'); assert.strictEqual(read_as(d, 'unr', 'neu'), 16, d + ': an unrelated paragraph, read whole, was given a verdict');
    assert.strictEqual(K.runs[d].cases.filter(c => c.kind === 'sup' && c.sentence_by_sentence.got === 'con').length, 2, d + ': sentence by sentence, RESULTS.md says two supporting paragraphs were read as contradictions'); }
  const T = K.tokenizer_and_config; assert.strictEqual(T.max_position_embeddings, 2048); assert.strictEqual(T.tokens_read_of_6000_words, 6004); has('6,000 words came back as 6,004 tokens', 'nothing cuts the input'); }
// 5 a larger embedding model on the pairs of trial 1: the marks set under "Not run here" before it was run
{ const J = f => JSON.parse(read('docs/trials/' + f)), Q = J('results-embeddinggemma-300m-q8.json'), F = J('results-embeddinggemma-300m-fp32.json'), M = J('results-all-MiniLM-L6-v2-first-set-margin.json');
  const of = (L, k, d) => L[k] + ' of ' + L.could_be_measured[d], cell = (L, k, d, miss) => miss ? '**' + of(L, k, d) + '**' : of(L, k, d);
  const pass = L => L.late_marked_late >= 5 && L.front_marked_late <= 1 && L.unrelated_marked_as_a_fresh_start >= 5;
  has('at least 5 of 7 late links, at most 1 of 7 false alarms, and at least 5 of 6 fresh starts', 'the pass marks as they were set');
  for (const X of [Q, F]) { assert.ok(/embeddinggemma-300m/.test(X.models.meaning) && /sentence_embedding/.test(X.models.meaning) && X.models.meaning.includes('task: sentence similarity | query: '), 'the results file does not say how the model was read');
    assert.ok(X.link.margin_rule && X.link.margins_that_tie && X.link_heldout.margin === X.link.margin, 'the margin was not chosen on the first set alone'); assert.deepStrictEqual(X.link_heldout.could_be_measured, { front: 7, late: 7, none: 6 });
    assert.ok(!pass(X.link_heldout), 'EmbeddingGemma now passes: look at its size, licence and speed, and rewrite RESULTS.md'); }
  const l = Q.link, h = Q.link_heldout, g = F.link_heldout, row = (name, mark, k, d, miss) => '| ' + name + ' | ' + (mark ? mark + ' ' : '') + '| ' + of(l, k, d) + ' | ' + cell(h, k, d, miss(h)) + ' | ' + cell(g, k, d, miss(g)) + ' |';
  has(row('late links marked as late', 'at least 5 of 7', 'late_marked_late', 'late', L => L.late_marked_late < 5), 'late links'); has(row('front links wrongly marked as late', 'at most 1 of 7', 'front_marked_late', 'front', L => L.front_marked_late > 1), 'false alarms');
  has(row('unrelated sentences marked as late', '', 'unrelated_marked_late', 'none', () => false), 'unrelated marked late'); has(row('front links seen as linked', '', 'front_marked_as_opening_on_the_last_sentence', 'front', () => false), 'front links linked');
  has(row('unrelated sentences seen as a fresh start', 'at least 5 of 6', 'unrelated_marked_as_a_fresh_start', 'none', L => L.unrelated_marked_as_a_fresh_start < 5), 'fresh starts');
  has('It gave ' + Q.link.margin + ' at 8 bits and ' + F.link.margin + ' at full precision', 'the margins chosen');
  for (const d of ['q8', 'fp32']) { const X = J('results-embeddinggemma-300m-' + d + '-margin-0.19.json'); assert.strictEqual(X.link.margin, 0.19); assert.strictEqual(X.link_heldout.late_marked_late, 0, 'RESULTS.md says 0 of 7 late links at 0.19'); }
  assert.ok(/all-MiniLM-L6-v2/.test(M.models.meaning) && M.link.margin_rule); has('Given a margin by the same rule (' + M.link.margin + '), it marked ' + of(M.link_heldout, 'late_marked_late', 'late'), 'the shipped model by the same rule'); assert.strictEqual(M.link_heldout.front_marked_late, 1);
  assert.strictEqual(h.unrelated_marked_as_linked, 6); assert.strictEqual(R.link_heldout.unrelated_marked_as_a_fresh_start, 3); assert.ok(!/embeddinggemma/i.test(ui), 'the page names a model that failed its trial'); }

// 6 LettuceDetect on restatements of a source: in Python with its authors' package, then as ONNX files in the page
{ const J = f => JSON.parse(read('docs/trials/' + f)), P = J('results-lettucedect-base-modernbert-en-v1.json'), G = J('results-lettucedect-base-modernbert-en-v1-page.json'), mark = P.pass_mark;
  assert.deepStrictEqual(mark, { changed_flagged_at_least: 6, faithful_flagged_at_most: 1, of: 8, judged_on: 'as_written' }); assert.deepStrictEqual(G.pass_mark, mark); has('flag at least 6 of 8 contradicting restatements and at most 1 of 8 faithful ones', 'the pass mark as it was set');
  assert.strictEqual(C.restate.length, 8); assert.ok(C.restate.every(r => r.faithful && r.changed && r.faithful !== r.changed) && /written before any model was run/.test(C.note));
  const row = (name, S) => '| ' + name + ' | ' + S.changed_flagged + ' | ' + (S.faithful_flagged > mark.faithful_flagged_at_most ? '**' + S.faithful_flagged + '**' : S.faithful_flagged) + ' |', ok = S => S.changed_flagged >= 6 && S.faithful_flagged <= 1;
  has(row('in Python: as written (judged)', P.sets.as_written), 'as written'); has(row('in Python: reversed', P.sets.reversed), 'reversed'); has(row('in Python: reworded', P.sets.reworded), 'reworded');
  has(row('in the page, full precision: as written', G.runs.fp32.sets.as_written), 'page, as written'); has(row('in the page, full precision: reworded', G.runs.fp32.sets.reworded), 'page, reworded');
  has(row('in the page, 8 bits: as written', G.runs.q8.sets.as_written), 'page at 8 bits, as written'); has(row('in the page, 8 bits: reworded', G.runs.q8.sets.reworded), 'page at 8 bits, reworded');
  // it passes the mark as written everywhere, and fails the same test on rewordings everywhere: RESULTS.md says both
  assert.strictEqual(P.passes, true); assert.ok(ok(P.sets.as_written) && !ok(P.sets.reworded)); for (const d of ['fp32', 'fp16', 'q8']) assert.ok(G.runs[d].passes && ok(G.runs[d].sets.as_written) && !ok(G.runs[d].sets.reworded), d + ' in the page');
  assert.strictEqual(P.sets.as_written.changed_flagged_on_the_change, 8); assert.strictEqual(P.sets.as_written.changed_with_a_span_elsewhere, 0);
  for (const d of ['fp32', 'fp16']) assert.deepStrictEqual(G.runs[d].same_flag_as_pytorch, { same: 48, of: 48 }, d + ' no longer gives the flag that PyTorch gave');
  for (const s in G.runs.fp32.sets) for (const k of ['changed_flagged', 'faithful_flagged']) assert.strictEqual(G.runs.fp16.sets[s][k], G.runs.fp32.sets[s][k], '16 bits and full precision differ');
  has('The 8-bit file gave it on ' + G.runs.q8.same_flag_as_pytorch.same + ' of 48', '8 bits against PyTorch'); assert.ok(!/lettucedect|LettuceDetect/i.test(ui), 'the page names a model that is not shipped'); }

// 7 a small generative model limited to a label: the marks that the Toulmin plan set for a trained classifier, and the cases of trials 2, 3 and 6
{ const J = f => JSON.parse(read('docs/trials/results-Qwen3-1.7B-' + f + '.json')), T = J('toulmin'), D = J('toulmin-dev'), S = J('research'), N = J('nli'), X = J('restate'), M = J('moves');
  const f2 = v => v === 0 ? '0' : v.toFixed(2).replace(/^0/, ''), pc = v => Math.round(100 * v) + '%', miss = (v, m) => v < m ? '**' + f2(v) + '**' : f2(v);
  assert.ok(read('docs/toulmin-feedback-plan.md').includes('macro-F1 is at least .70 on the first and .60 on the second, with counterclaim and rebuttal at .60 or better, in a download of 60 MB or less'), 'the marks in the plan have moved');
  // the prompt was chosen on training essays, by the highest macro-F1 of five, and the test essays were read once with it
  assert.strictEqual(Object.keys(D.variants).length, 5); assert.ok(Object.values(D.variants).every(v => v.items === 159 && v.macro_f1 <= D.variants[D.chosen].macro_f1)); assert.strictEqual(T.variant, D.chosen); assert.strictEqual(T.split, 'test'); assert.strictEqual(T.essays, 200);
  const lo = Math.min(...Object.values(D.variants).map(v => v.macro_f1)), hi = D.variants[D.chosen].macro_f1; has('Macro-F1 ran from ' + f2(lo) + ' to ' + f2(hi) + ', where guessing gives .25', 'the five prompts');
  // no text of either corpus is kept
  for (const R7 of [T, S, M]) { assert.ok(/^not kept/.test(R7.a_prompt_as_the_model_read_it)); assert.ok(R7.rows.every(r => Object.keys(r).every(k => ['id', 'gold', 'said', 'p', 'first_choice_was_a_label', 'first_choice', 'tokens'].includes(k) && String(r[k]).length < 40))); }
  const L = T.by_label, B = T.always_saying_the_commonest_label, K = T.said_for_each_gold_label;
  has('| ' + T.items.toLocaleString('en-US') + ' passages of ' + T.essays + ' test essays | pass mark | Qwen3-1.7B | always "claim" | ArguLens, as published |', 'the test set'); assert.strictEqual(B.label, 'Claim');
  has('| macro-F1 | at least .70 | ' + miss(T.macro_f1, .7) + ' | ' + f2(B.macro_f1) + ' | .73 |', 'macro-F1'); has('| correct | | ' + pc(T.accuracy) + ' | ' + pc(B.accuracy) + ' | 83% |', 'correct');
  has('| F1 for claim (' + L.Claim.n + ' passages) | | ' + f2(L.Claim.f1) + ' | | .81 |', 'claim'); has('| F1 for evidence (' + L.Evidence.n + ') | | ' + f2(L.Evidence.f1) + ' | | .86 |', 'evidence');
  has('| F1 for counterclaim (' + L.Counterclaim.n + ') | at least .60 | ' + miss(L.Counterclaim.f1, .6) + ' | | .60 |', 'counterclaim'); has('| F1 for rebuttal (' + L.Rebuttal.n + ') | at least .60 | ' + miss(L.Rebuttal.f1, .6) + ' | | .64 |', 'rebuttal');
  assert.ok(!(T.macro_f1 >= .7 && L.Counterclaim.f1 >= .6 && L.Rebuttal.f1 >= .6), 'Qwen now meets the marks on PERSUADE: rewrite RESULTS.md');
  has('It found ' + K.Counterclaim.Counterclaim + ' of the ' + L.Counterclaim.n + ' counterclaims and ' + K.Rebuttal.Rebuttal + ' of the ' + L.Rebuttal.n + ' rebuttals', 'the rare labels');
  has('It called ' + K.Evidence.Claim + ' of the ' + L.Evidence.n + ' pieces of evidence a claim, and ' + K.Claim.Evidence + ' of the ' + L.Claim.n + ' claims evidence', 'the common labels');
  // research prose
  const G = S.by_label, GB = S.always_saying_the_commonest_label; assert.strictEqual(S.sentences_in_the_gold_standard, 2491); assert.strictEqual(S.answer_begun_with, '');
  has('| ' + S.items + ' gold-standard sentences of ' + S.articles + ' articles | Qwen3-1.7B | always "claim" |', 'research prose'); has('| macro-F1 | ' + f2(S.macro_f1) + ' | ' + f2(GB.macro_f1) + ' |', 'research macro-F1'); has('| correct | ' + pc(S.accuracy) + ' | ' + pc(GB.accuracy) + ' |', 'research correct');
  has('| F1 for claim (' + G.Claim.n + ' sentences) | ' + f2(G.Claim.f1) + ' | |', 'research claim'); has('| F1 for support (' + G.Support.n + ') | ' + f2(G.Support.f1) + ' | |', 'support'); has('| F1 for attack (' + G.Attack.n + ') | ' + f2(G.Attack.f1) + ' | |', 'attack'); has('| F1 for none (' + G.None.n + ') | ' + f2(G.None.f1) + ' | |', 'none');
  // the cases of trials 2, 6 and 3
  const b = (v, bad) => bad ? '**' + v + '**' : String(v), three = c => b(c.Supports, c.Supports < 6) + ', ' + b(c.Contradicts, c.Contradicts < 6) + ' and ' + b(c.Unrelated, c.Unrelated < 7);
  has('| 2, the whole paragraph: supports, contradicts and unrelated, of 8 | 6, 6 and 7 | ' + three(N.by_form.whole_paragraph.correct_of_8) + ' |', 'trial 2, paragraph'); has('| 2, a long section, whole: the same | 6, 6 and 7 | ' + three(N.by_form.long_section_whole.correct_of_8) + ' |', 'trial 2, long section');
  const two = c => b(c.Changed, c.Changed < 6) + ' and ' + b(8 - c.Faithful, 8 - c.Faithful > 1);
  has('| 6, as written: changed and faithful restatements flagged, of 8 | at least 6, at most 1 | ' + two(X.by_form.as_written.correct_of_8) + ' |', 'trial 6, as written'); has('| 6, reworded: the same | | ' + two(X.by_form.reworded.correct_of_8) + ' |', 'trial 6, reworded');
  has('| 3, the label of a sentence in an abstract: correct, of ' + M.items + ' | none was set | ' + pc(M.accuracy) + ' |', 'trial 3'); has('It called ' + M.said_for_each_gold_label.Conclusions.Results + ' of the 60 conclusions a result', 'trial 3, conclusions');
  assert.ok(!/Qwen3-1\.7B/i.test(ui), 'the page names a model that failed its trial'); }

// 8 other meaning models beside the shipped one, on the jobs the page gives it: the marks the author set in docs/embedding-model-plan.md before the run
{ const J = n => JSON.parse(read('docs/trials/results-embed-' + n + '.json')), names = ['all-MiniLM-L6-v2-one-at-a-time', 'all-MiniLM-L12-v2', 'gte-small', 'e5-small-v2', 'bge-small-en-v1.5', 'snowflake-arctic-embed-s', 'embeddinggemma-300m', 'Qwen3-Embedding-0.6B'];
  const X = names.map(J), base = X[0].sets, page = J('all-MiniLM-L6-v2'), full = J('Qwen3-Embedding-0.6B-fp32'), plan = read('docs/embedding-model-plan.md'), EC = JSON.parse(read('tools/trials/embed_cases.json'));
  for (const m of ['no more than one item below', 'higher by at least .03', 'better by two items or more on at least three sets', 'better on at least five of sets 1 to 8', 'They are now set and do not move']) assert.ok(plan.includes(m), 'the plan no longer says “' + m + '”');
  // the cases written for it: two held-out drafts and one for tuning, each of 8 restating pairs, 8 near pairs and 4 denials; and 10 and 10 pairs of terms
  for (const d of EC.twice.concat([EC.twice_tuning])) assert.deepStrictEqual([d.restate.length, d.near.length, d.denial.length], [8, 8, 4]); assert.strictEqual(EC.twice.length, 2); assert.deepStrictEqual([EC.terms.same.length, EC.terms.near.length], [10, 10]); assert.ok(/before any model was run on them, the shipped one included/.test(EC.note));
  // every model was read on the held-out cases, at 8 bits, one text at a time; the page's own reading of its model is kept beside them
  X.forEach((x, i) => { assert.strictEqual(x.set, 'heldout'); assert.strictEqual(x.model.dtype, 'q8'); assert.ok(/one text at a time/.test(x.model.read_by) && x.model.sha256.length === 64 && x.model.licence, names[i] + ': the record of the model is short'); });
  assert.ok(/as the page reads it/.test(page.model.read_by) && page.model.sha256 === X[0].model.sha256, 'the two readings of the shipped model are not of one file'); assert.strictEqual(full.model.dtype, 'fp32');
  // the marks, counted again from the counts
  const keys = ['1 twice', '2 denial', '3 flow', '4 outline', '5 claim', '6 source', '7 rewrite', '8 terms'], serve = n => !/embeddinggemma|Qwen3/.test(n);
  const judge = (S, B, canServe) => { let better = 0, worse = 0; for (const k of keys) { let d = S[k].count - B[k].count; if (S[k].fewer_is_better) d = -d; better += d >= 2; worse += d < -1; }
    const r9 = Math.round((S['9 people'].rank_correlation - B['9 people'].rank_correlation) * 1000) / 1000; return { no_loss: worse === 0 && r9 >= 0, gain: better >= (canServe ? 3 : 5) && r9 >= 0.03 }; };
  X.slice(1).forEach((x, i) => { const n = names[i + 1], a = x.against_the_shipped_model, j = judge(x.sets, base, serve(n)); assert.strictEqual(a.baseline, 'results-embed-all-MiniLM-L6-v2-one-at-a-time.json'); assert.strictEqual(a.the_page_could_serve_it, serve(n));
    assert.deepStrictEqual([a.no_loss, a.gain], [j.no_loss, j.gain], n + ': the marks in the file are not what the counts give'); const b = x.against_the_shipped_model_as_the_page_reads_it, jb = judge(x.sets, page.sets, serve(n)); assert.deepStrictEqual([b.no_loss, b.gain], [jb.no_loss, jb.gain], n + ', against the page\'s reading'); });
  // the table
  const label = { '1 twice': 'A point made twice: planted pairs among the 8 closest', '2 denial': 'A statement and its denial among the 8 closest (fewer is better)', '3 flow': 'Fresh starts and front links seen as such', '4 outline': 'The planted point is the sentence nearest the rest',
    '5 claim': 'A claim\'s two paragraphs are the two nearest', '6 source': 'The nearest source sentence is the one reworded', '7 rewrite': 'The faithful rewording is the closer one', '8 terms': 'Two names for one thing among the 10 closest pairs' }, f2 = v => v.toFixed(2).replace(/^0/, ''), yn = v => v ? 'yes' : '**no**';
  for (const k of keys) has('| ' + k.split(' ')[0] + '. ' + label[k] + ' | ' + base[k].of + ' | ' + X.map(x => x.sets[k].count).join(' | ') + ' |', 'set ' + k);
  has('| 9. Rank correlation with five experts, on ' + base['9 people'].pairs + ' pairs | | ' + X.map(x => f2(x.sets['9 people'].rank_correlation)).join(' | ') + ' |', 'set 9');
  has('| No loss | | | ' + X.slice(1).map(x => yn(x.against_the_shipped_model.no_loss)).join(' | ') + ' |', 'no loss'); has('| A gain | | | ' + X.slice(1).map(x => yn(x.against_the_shipped_model.gain)).join(' | ') + ' |', 'a gain');
  has('| Seconds to read 200 sentences | | ' + X.map(x => { const t = x.seconds['200_sentences']; return t < 10 ? t.toFixed(1) : String(Math.round(t)); }).join(' | ') + ' |', 'seconds'); has('| The 8-bit file, MB | | ' + X.map(x => Math.round(x.model.bytes / 1e6)).join(' | ') + ' |', 'sizes');
  // what the write-up says of single results
  const met = names.slice(1).filter((n, i) => X[i + 1].against_the_shipped_model.no_loss && X[i + 1].against_the_shipped_model.gain); assert.deepStrictEqual(met, ['bge-small-en-v1.5', 'Qwen3-Embedding-0.6B'], 'RESULTS.md says which two candidates meet both marks');
  assert.strictEqual(page.sets['7 rewrite'].count, 8); assert.strictEqual(base['7 rewrite'].count, 6); assert.strictEqual(X[4].against_the_shipped_model_as_the_page_reads_it.no_loss, false);
  const fresh = x => Object.values(x.sets['3 flow'].sets).reduce((n, s) => n + s.unrelated_seen_as_a_fresh_start, 0); assert.deepStrictEqual(X.map(fresh), [4, 3, 10, 0, 6, 13, 0, 6], 'fresh starts seen, of 13');
  const lead = X.slice(1).map(x => x.against_the_shipped_model.by_set['9 people'].middle_95_of_2000_resamples_of_the_pairs[0] > 0); assert.deepStrictEqual(lead, [false, true, false, false, false, false, false], 'only gte-small\'s lead on set 9 stays above zero');
  assert.deepStrictEqual([full.sets['1 twice'].count, full.sets['2 denial'].count, Math.round(full.seconds['200_sentences'])], [11, 2, 86]); assert.ok(!/Qwen3-Embedding|bge-small|gte-small|arctic-embed/i.test(ui), 'the page names a model that is on trial'); }

// 9 a language model that only picks: the first gate of docs/local-llm-plan.md for jobs 1 to 3, on constructed cases, against the marks the plan set
{ const J = f => JSON.parse(read(f)), R9 = J('docs/trials/results-llm-Qwen3.6-35B-A3B.json'), T9 = J('docs/trials/results-llm-Qwen3.6-35B-A3B-tuning.json'), L = J('tools/trials/llm_cases.json'), plan = read('docs/local-llm-plan.md');
  // the marks are the plan's, and the cases are as the plan asks
  for (const m of ['News early: the pick lands on the planted words in at least 9 of 12. News last: at least 10 of 12.', 'at least 5 in 7 late links placed after the verb, at most 1 in 7 front links called late, at least 5 in 6 unrelated openings called "none"', 'four of each: at least 10 of 12']) assert.ok(plan.includes(m), 'the plan no longer sets the mark “' + m + '”');
  assert.strictEqual(L.news.length, 12); assert.ok(L.news.every(c => c.last.includes(c.news) && c.early.includes(c.news) && c.last.replace(/\.$/, '').endsWith(c.news) && !c.early.replace(/\.$/, '').endsWith(c.news)));
  assert.strictEqual(L.link_third.length, 8); assert.ok(L.link_third.every(c => c.length === 4)); assert.strictEqual(L.point.length, 12); assert.deepStrictEqual(['first', 'middle', 'last'].map(p => L.point.filter(c => c.place === p).length), [4, 4, 4]);
  assert.ok(/written by a language model/.test(L.note) && /before any model was run/.test(L.note));
  // one version of the prompts: the files that read the tuning cases are the files that read the held-out cases, and they are the files in the repository
  const sha = t => require('crypto').createHash('sha256').update(t, 'utf8').digest('hex').slice(0, 16);
  assert.strictEqual(T9.set, 'tuning'); assert.strictEqual(R9.set, 'heldout'); assert.deepStrictEqual(T9.prompts_sha256, R9.prompts_sha256);
  for (const k of ['system', 'news', 'links', 'point']) assert.strictEqual(sha(read('tools/trials/prompts/' + k + '.txt')), R9.prompts_sha256[k], 'tools/trials/prompts/' + k + '.txt is not the prompt that was run');
  assert.strictEqual(R9.judged_arm, 'A'); assert.strictEqual(R9.model.licence, 'Apache-2.0'); assert.ok(R9.model.sha256_of_the_weight_files_in_name_order.length === 64 && R9.model.bytes > 2e10);
  const N = R9.jobs.news, K = R9.jobs.links, P = R9.jobs.point, of = (v, n, miss) => (miss ? '**' : '') + v + ' of ' + n + (miss ? '**' : ''), a = N.by_arm.A, b = N.by_arm.B, base = N.baselines, t3 = base['the last third of the sentence'], nw = base['the content words not used before'];
  has('| 1. News that comes early: picks that land on it | at least 9 of 12 | ' + of(a.early, 12, a.early < 9) + ' | ' + of(b.early, 12, b.early < 9) + ' | ' + of(t3.early, 12) + ' by the last third of the sentence; ' + of(nw.early, 12) + ' by the content words not used before |', 'job 1, news early');
  has('| 1. News that comes last: picks that land on it | at least 10 of 12 | ' + of(a.last, 12, a.last < 10) + ' | ' + of(b.last, 12, b.last < 10) + ' | ' + of(t3.last, 12) + ' by the last third; ' + of(nw.last, 12) + ' by the content words not used before |', 'job 1, news last');
  assert.strictEqual(a.passes, a.early >= 9 && a.last >= 10); assert.strictEqual(a.passes, false, 'job 1 now passes in the judged arm: rewrite RESULTS.md');
  for (const [set, name, m1] of [['link_heldout', 'Second', R.link_heldout], ['link_third', 'Third', null]]) { const x = K.by_arm.A[set], y = K.by_arm.B[set], c = x.could_be_measured, nd = x.needs;
    has('| 2. ' + name + ' set: late links placed after the verb | at least ' + nd.late_at_least + ' of ' + c.late + ' | ' + of(x.late_placed_after_the_verb, c.late, x.late_placed_after_the_verb < nd.late_at_least) + ' | ' + of(y.late_placed_after_the_verb, c.late, y.late_placed_after_the_verb < nd.late_at_least) + ' | ' + (m1 ? m1.late_marked_late + ' of ' + m1.could_be_measured.late + ' by the meaning model (trial 1)' : '') + (m1 ? ' |' : '|'), set + ', late links');
    has('| 2. ' + name + ' set: front links called late | at most ' + nd.front_called_late_at_most + ' of ' + c.front + ' | ' + of(x.front_called_late, c.front, x.front_called_late > nd.front_called_late_at_most) + ' | ' + of(y.front_called_late, c.front, y.front_called_late > nd.front_called_late_at_most) + ' | ' + (m1 ? m1.front_marked_late + ' of ' + m1.could_be_measured.front + ' |' : '|'), set + ', false alarms');
    has('| 2. ' + name + ' set: unrelated openings called "none" | at least ' + nd.none_at_least + ' of ' + c.none + ' | ' + of(x.unrelated_called_none, c.none, x.unrelated_called_none < nd.none_at_least) + ' | ' + of(y.unrelated_called_none, c.none, y.unrelated_called_none < nd.none_at_least) + ' | ' + (m1 ? m1.unrelated_marked_as_a_fresh_start + ' of ' + m1.could_be_measured.none + ' |' : '|'), set + ', none');
    assert.ok(x.passes, set + ' no longer passes in the judged arm'); }
  assert.deepStrictEqual(K.by_arm.A.link_heldout.could_be_measured, R.link_heldout.could_be_measured, 'job 2 does not count the pairs that trial 1 could measure');
  const pb = P.baselines; has('| 3. The planted sentence | at least 10 of 12 | ' + of(P.by_arm.A.right, 12, P.by_arm.A.right < 10) + ' | ' + of(P.by_arm.B.right, 12, P.by_arm.B.right < 10) + ' | ' + of(pb['the first sentence'], 12) + ' by the first sentence; ' + of(pb['the last sentence'], 12) + ' by the last; ' + of(J('docs/trials/results-embed-all-MiniLM-L6-v2.json').sets['4 outline'].count, 12) + ' by the sentence nearest the rest in the meaning model (set 4 of trial 8) |', 'job 3');
  assert.strictEqual(J('docs/trials/results-embed-all-MiniLM-L6-v2-one-at-a-time.json').sets['4 outline'].count, J('docs/trials/results-embed-all-MiniLM-L6-v2.json').sets['4 outline'].count, 'the two readings of the shipped model differ on the 12 paragraphs, so RESULTS.md has to say which one it gives');
  // what the write-up says of single answers
  const late = ['link_heldout', 'link_third'].reduce((n, s) => n + K.by_arm.A[s].late_placed_after_the_verb, 0), lateN = ['link_heldout', 'link_third'].reduce((n, s) => n + K.by_arm.A[s].could_be_measured.late, 0), none = ['link_heldout', 'link_third'].reduce((n, s) => n + K.by_arm.A[s].unrelated_called_none, 0);
  has('The model placed ' + late + ' of the ' + lateN + ' late links after the verb, called no front link late, and called all ' + none + ' unrelated openings "none"', 'job 2 in words');
  assert.strictEqual(N.rows.filter(r => r.kind === 'last' && r.A.pick === null && r.A.thinking_tokens >= 5999).length, 2, 'RESULTS.md says two answers were cut off at the limit'); assert.strictEqual(a.passed_the_checks, 17); assert.strictEqual(b.passed_the_checks, 17);
  const both = (x, o) => N.rows.filter(r => r.kind === o && r.right[x] && r[x].ok).length; has('arm A has ' + both('A', 'early') + ' of 12 early and ' + both('A', 'last') + ' of 12 last, and arm B has ' + both('B', 'early') + ' and ' + both('B', 'last'), 'picks that land and pass the check');
  for (const j of [N, K, P]) assert.ok(j.rows.every(r => typeof r.A.said === 'string' && r.A.said.length <= 300), 'a results file keeps more of an answer than its first 300 characters');
  assert.ok(!/Qwen3\.6|run_llm/i.test(ui), 'the page names a model on trial'); }

// 9, the second set for job 1: written after the first was found at fault, read once with the same prompt, and able to fail the job or leave it open
{ const J = f => JSON.parse(read(f)), S2 = J('docs/trials/results-llm-Qwen3.6-35B-A3B-news2.json'), T2 = J('docs/trials/results-llm-Qwen3.6-35B-A3B-news2-tuning.json'), R9 = J('docs/trials/results-llm-Qwen3.6-35B-A3B.json'), L = J('tools/trials/llm_cases.json');
  // the cases: twelve, six of each kind, and the other-words half says what each old phrase points back to
  assert.strictEqual(L.news2.length, 12); assert.strictEqual(L.news2_tuning.length, 6); for (const k of ['news2', 'news2_tuning']) assert.strictEqual(L[k].filter(c => c.old === 'repeated').length, L[k].length / 2);
  assert.ok(L.news2.concat(L.news2_tuning).every(c => c.last.replace(/\.$/, '').endsWith(c.news) && c.early.includes(c.news) && !c.early.replace(/\.$/, '').endsWith(c.news) && (c.old === 'repeated' || (c.old === 'other words' && Object.keys(c.points_back).length >= 2))));
  // the same prompt and the same model as the first reading, a higher limit, and the tuning cases read before the held-out ones
  assert.strictEqual(S2.set, 'heldout'); assert.strictEqual(S2.news_set, 'news2'); assert.strictEqual(T2.set, 'tuning'); assert.strictEqual(T2.news_set, 'news2'); assert.strictEqual(S2.answer_stopped_at_tokens, 16000); assert.strictEqual(S2.judged_arm, 'A');
  assert.deepStrictEqual(S2.prompts_sha256, R9.prompts_sha256); assert.deepStrictEqual(T2.prompts_sha256, R9.prompts_sha256); assert.strictEqual(S2.model.sha256_of_the_weight_files_in_name_order, R9.model.sha256_of_the_weight_files_in_name_order);
  assert.ok(S2.jobs.news.rows.every(r => /^news2:/.test(r.id)) && !S2.jobs.links && !S2.jobs.point, 'the second reading read something other than the second set');
  const N = S2.jobs.news, a = N.by_arm.A, b = N.by_arm.B, t3 = N.baselines['the last third of the sentence'], nw = N.baselines['the content words not used before'], of = (v, miss) => (miss ? '**' : '') + v + ' of 12' + (miss ? '**' : '');
  has('| News that comes early | at least 9 of 12 | ' + of(a.early, a.early < 9) + ' | ' + of(b.early, b.early < 9) + ' | ' + of(t3.early) + ' | ' + of(nw.early) + ' |', 'second set, news early');
  has('| News that comes last | at least 10 of 12 | ' + of(a.last, a.last < 10) + ' | ' + of(b.last, b.last < 10) + ' | ' + of(t3.last) + ' | ' + of(nw.last) + ' |', 'second set, news last');
  const h = (x, k) => x.by_how_the_old_is_said[k].early + ' and ' + x.by_how_the_old_is_said[k].last;
  has('| Old words repeated: early and last, of 6 | | ' + [a, b, t3, nw].map(x => h(x, 'repeated')).join(' | ') + ' |', 'second set, old words repeated'); has('| Old words said in other words: early and last, of 6 | | ' + [a, b, t3, nw].map(x => h(x, 'other words')).join(' | ') + ' |', 'second set, other words');
  // it met the marks, which leaves job 1 open: RESULTS.md says so, and says that the first miss is kept
  assert.strictEqual(a.passes, a.early >= 9 && a.last >= 10); assert.strictEqual(a.passes, true, 'the second set no longer meets the marks: RESULTS.md says job 1 stays open'); has('job 1 stays open', 'the decision'); has('that miss is recorded as it fell', 'the first miss');
  assert.strictEqual(N.rows.filter(r => r.A.pick === null && r.A.thinking_tokens >= 15999).length, 1, 'RESULTS.md says one answer was still cut off'); assert.strictEqual(a.passed_the_checks, 22); assert.strictEqual(b.passed_the_checks, 18);
  const both = (x, o) => N.rows.filter(r => r.kind === o && r.right[x] && r[x].ok).length; has('arm A has ' + both('A', 'early') + ' of 12 early and ' + both('A', 'last') + ' of 12 last, and arm B has ' + both('B', 'early') + ' and ' + both('B', 'last'), 'second set, picks that land and pass the check');
  // the natural sets: where the items are, and no words of the articles
  const NS = J('docs/trials/natural-sets.json'); assert.deepStrictEqual(Object.keys(NS.jobs).map(k => NS.jobs[k].drawn), [60, 150, 40]); assert.strictEqual(NS.articles.length, 5);
  for (const k in NS.jobs) { assert.ok(NS.jobs[k].items.every(i => Object.keys(i).join() === 'id,article,paragraph,sentences' && i.sentences.every(Number.isInteger)), 'natural-sets.json keeps more than where an item is'); assert.ok(NS.articles.every(x => NS.jobs[k].items.filter(i => i.article === x).length === NS.jobs[k].drawn / 5), k + ' is not drawn evenly from the five articles'); }
  const lab = read('docs/trials/LABELLING.md'); for (const t of ['60 sentences', '150 pairs', '40 paragraphs', 'no model has been run on these items for these jobs', 'It counts as not agreed', 'for the author to set before anyone labels']) assert.ok(lab.includes(t), 'LABELLING.md no longer says “' + t + '”'); }

// 10 gate 4 for bge-small-en-v1.5: resetting the fixed lines on tuning cases, testing held-out cases (including scale_cases.json), and checking 16-bit WebGPU
{ const S10 = JSON.parse(read('docs/trials/results-scale-bge-small-en-v1.5.json')), SC = JSON.parse(read('tools/trials/scale_cases.json')), EC = JSON.parse(read('tools/trials/embed_cases.json'));
  // scale_cases.json holds 20 same and 20 near pairs, none in embed_cases.json and none sharing its first four letters
  assert.deepStrictEqual([SC.terms.same.length, SC.terms.near.length], [20, 20]);
  const ecSet = new Set([].concat(EC.terms.same, EC.terms.near).map(p => p.slice().sort().join('|')));
  for (const k of ['same', 'near']) for (const [a, b] of SC.terms[k]) {
    assert.ok(a.slice(0, 4).toLowerCase() !== b.slice(0, 4).toLowerCase(), 'scale_cases pair shares first four letters: ' + a + ', ' + b);
    assert.ok(!ecSet.has([a, b].sort().join('|')), 'scale_cases repeats a pair of embed_cases: ' + a + ', ' + b);
  }
  for (const m of ['q8_wasm', 'fp16_webgpu', 'fp32_wasm']) assert.strictEqual(S10.candidate.files[m].sha256.length, 64, m + ': missing sha256');
  assert.strictEqual(S10.candidate.licence, 'mit');
  assert.deepStrictEqual(S10.baseline_minilm.shipped_lines, { MTWICE: 0.72, MPARA: 0.7, MPAIR: 0.45, NLIMIN: 0.3, BAR: 0.5, MVARC: 0.75, MVTAU: 0.15 });
  // both q8 WASM and fp16 WebGPU fail Gate 4, and fp16 WebGPU fails the 0.03 self-check
  const JQ = S10.against_minilm_at_shipped_lines.q8_wasm, JG = S10.against_minilm_at_shipped_lines.fp16_webgpu, W = S10.webgpu_fp16_check;
  assert.strictEqual(JQ.all_lines_pass, false); assert.strictEqual(JG.all_lines_pass, false);
  assert.strictEqual(W.passes_meanGpu_check_against_fp32, false); assert.strictEqual(W.passes_meanGpu_check_against_q8, false);
  assert.ok(W.max_diff_fp16_webgpu_vs_fp32 > 0.1, 'fp16 WebGPU now stays near fp32: check RESULTS.md');
  assert.deepStrictEqual(W.diagnostic_modes_on_meanchk.fp16_wasm.meanchk, W.fp32_wasm, 'fp16 on WASM no longer matches fp32');
  assert.deepStrictEqual(W.diagnostic_modes_on_meanchk.fp32_webgpu.meanchk, W.fp32_wasm, 'fp32 on WebGPU no longer matches fp32 WASM');
  assert.strictEqual(W.diagnostic_modes_on_meanchk.q4f16_webgpu.ok, false);
  // check the fixed-lines table in RESULTS.md
  const BM = S10.baseline_minilm.heldout_at_shipped_lines, HQ = S10.heldout.q8_wasm_at_recalibrated_lines, HG = S10.heldout.fp16_webgpu_at_recalibrated_lines, L = S10.recalibrated_lines;
  const f2 = v => v.toFixed(2), cell = (tp, fa, badTp, badFa, clean) => (badTp ? '**' + tp + '**' : tp) + ', ' + (badFa ? '**' + fa + '**' : fa) + (clean != null ? ' (clean: ' + clean + ')' : '');
  const row10 = (label, ml, btp, bfa, bcl, cl, qk, qcl, gk, gcl) => {
    const q = JQ.by_line[qk], g = JG.by_line[gk];
    return '| ' + label + ' | ' + f2(ml) + ' | ' + cell(btp, bfa, false, false, bcl) + ' | ' + f2(cl) + ' | ' + cell(q.cand_pos, q.cand_fa, q.pos_diff < -1, q.fa_diff > 1, qcl) + ' | ' + cell(g.cand_pos, g.cand_fa, g.pos_diff < -1, g.fa_diff > 1, gcl) + ' |';
  };
  has(row10('`MTWICE`: Clutter, top 8 a draft (16 restatements; clean halves of 342 pairs)', 0.72, 1, 1, BM.MTWICE.clean_20_sent_halves_false_alarms_of_342, L.MTWICE, 'MTWICE_shown', HQ.MTWICE.clean_20_sent_halves_false_alarms_of_342, 'MTWICE_shown', HG.MTWICE.clean_20_sent_halves_false_alarms_of_342), 'trial 10, MTWICE');
  has(row10('`MPARA`: Source overlap (20 faithful, 20 same-setting unrelated)', 0.70, 20, 0, null, L.MPARA, 'MPARA', null, 'MPARA', null), 'trial 10, MPARA');
  has(row10('`MPAIR`: Term tracker, `scale_cases.json` (20 same, 20 near; 190 clean)', 0.45, 16, 14, BM.MPAIR.synonym_free_20_terms_false_alarms_of_190, L.MPAIR, 'MPAIR', HQ.MPAIR.synonym_free_20_terms_false_alarms_of_190, 'MPAIR', HG.MPAIR.synonym_free_20_terms_false_alarms_of_190), 'trial 10, MPAIR');
  has(row10('`NLIMIN`: NLI filter (16 contradictions; NLI false contradictions of 80)', 0.30, 16, 0, null, L.NLIMIN, 'NLIMIN', null, 'NLIMIN', null), 'trial 10, NLIMIN');
  has(row10('`BAR`: Abstract & ending (8 on-subject, 8 off-subject endings)', 0.50, 8, 0, null, L.BAR, 'BAR', null, 'BAR', null), 'trial 10, BAR');
  has('| Total across the five lines | | ' + JQ.total_true_positives.minilm + ', ' + JQ.total_false_alarms.minilm + ' | | **' + JQ.total_true_positives.candidate + '**, ' + JQ.total_false_alarms.candidate + ' | **' + JG.total_true_positives.candidate + '**, ' + JG.total_false_alarms.candidate + ' |', 'trial 10, totals');
  // check the WebGPU check table and prose figures in RESULTS.md
  const f4 = v => v.toFixed(4);
  has('| `all-MiniLM-L6-v2`, 16-bit WebGPU | ' + f4(W.minilm_fp16_webgpu_for_comparison.fp16_webgpu[0]) + ' | ' + f4(W.minilm_fp16_webgpu_for_comparison.fp16_webgpu[1]) + ' | 0.0005 | ' + f2(W.minilm_fp16_webgpu_for_comparison.seconds['200_sentences']) + ' |', 'trial 10, MiniLM WebGPU');
  has('| `bge-small-en-v1.5`, full-precision WASM (reference) | ' + f4(W.fp32_wasm[0]) + ' | ' + f4(W.fp32_wasm[1]) + ' | 0 | ' + f2(S10.candidate.seconds.fp32_wasm['200_sentences']) + ' |', 'trial 10, BGE fp32 WASM');
  has('| `bge-small-en-v1.5`, 8-bit WASM | ' + f4(W.q8_wasm[0]) + ' | ' + f4(W.q8_wasm[1]) + ' | 0.0075 | ' + f2(S10.candidate.seconds.q8_wasm['200_sentences']) + ' |', 'trial 10, BGE q8 WASM');
  has('| `bge-small-en-v1.5`, 16-bit WebGPU | **' + f4(W.fp16_webgpu[0]) + '** | **' + f4(W.fp16_webgpu[1]) + '** | **' + f4(W.max_diff_fp16_webgpu_vs_fp32) + '** | ' + f2(S10.candidate.seconds.fp16_webgpu['200_sentences']) + ' |', 'trial 10, BGE fp16 WebGPU');
  has('shifts the ' + W.drift_across_all_heldout_pairs.fp16_webgpu_vs_fp32_wasm.pairs_compared.toLocaleString('en-US') + ' held-out pairs by a median of ' + W.drift_across_all_heldout_pairs.fp16_webgpu_vs_fp32_wasm.median_abs_diff.toFixed(3) + ' and up to ' + W.drift_across_all_heldout_pairs.fp16_webgpu_vs_fp32_wasm.max_abs_diff.toFixed(3), 'trial 10, pair drift');
  // the shipped model and its lines remain in the page
  assert.ok(ui.includes('const MTWICE=0.72,MPARA=0.7,MPAIR=0.45') && ui.includes('const NLIMIN=0.3;') && !/bge-small/i.test(ui), 'the page altered its model or its lines after a failed trial'); }

// Trials 11 and 12 ran cue code that the page may since have changed. A copy of each is kept beside the cases, and its sha256 is checked here.
const jj = f => JSON.stringify(read(f).split(/\s+/).join(' ')), Eng = new Function('const NGSL_RAW=' + jj('src/ngsl.txt') + ';const NAWL_RAW=' + jj('src/nawl.txt') + ';' + read('src/engine.js') + ';return E;')();
const blockOf = t => t.slice(t.indexOf('/*TOULMIN-START*/'), t.indexOf('/*TOULMIN-END*/')), shaOf = t => require('crypto').createHash('sha256').update(t).digest('hex'), KEPT = {};
function cuesOf(f, sha) { if (!KEPT[f]) { const b = blockOf(read(f)); assert.strictEqual(shaOf(b), sha, f + ' is not the cue code that was run. It is a record and is not to be edited');
    const fn = new Function('E', ui.slice(ui.indexOf('const NUMCITE='), ui.indexOf('const MEANROWS=')) + '\n' + b + '\nreturn {toulCheck,toulGroundCue};')(Eng);
    const all = c => fn.toulCheck(Eng.analyze(c.draft, {}), { g: c.grounds, w: c.warrant, b: c.backing, r: c.rebuttal, wt: '', bt: '', rt: '', qt: c.qualifier || '', ra: c.answers || {}, chk: {} }, c.claim).checks;
    KEPT[f] = { ask: c => all(c).filter(k => k.kind === 'ask').map(k => k.id), note: c => all(c).filter(k => k.kind === 'note').map(k => k.id), ground: (c, g) => fn.toulGroundCue(Eng.analyze(c.draft, {}).sents.find(x => x.text.trim() === g)) }; }
  return KEPT[f]; }

// 11 the cues of the Toulmin layout on diagrams written without sight of them: the three faults the plan names, against a mark fixed before the diagrams were written
{ const J = f => JSON.parse(read(f)), F = J('tools/trials/toulmin_stage1_cases.json'), R11 = J('docs/trials/results-toulmin-stage1.json'), ASK = F.the_question_that_belongs_to_each_fault, B = R11.by_kind;
  assert.ok(read('docs/toulmin-feedback-plan.md').includes('a warrant that is really evidence, grounds about the wrong thing, a rebuttal that is a restatement'), 'the plan no longer names the three faults that are judged');
  assert.deepStrictEqual(F.judged, ['warrant_is_evidence', 'grounds_off_topic', 'rebuttal_restates']); assert.deepStrictEqual([F.mark.at_least, F.mark.of], [5, 6]); assert.strictEqual(F.diagrams.length, 34);
  assert.deepStrictEqual(['clean', 'warrant_is_evidence', 'grounds_off_topic', 'rebuttal_restates', 'warrant_not_about_grounds', 'rebuttal_unanswered'].map(k => F.diagrams.filter(c => c.kind === k).length), [8, 6, 6, 6, 4, 4]);
  assert.ok(/no cue word/.test(F.note) && /fixed before any diagram was written or run/.test(F.note)); assert.strictEqual(F.what_the_writer_said_of_its_method, 'I opened no file and used no tool.'); assert.ok(read('tools/trials/toulmin_stage1_brief.md').includes('bears on a neighbouring claim and not on this one') && !/shares? no|content term|w:evid|g:join|r:rest/.test(read('tools/trials/toulmin_stage1_brief.md')), 'the brief is not the brief the writer was given');
  for (const k in ASK) assert.ok(ui.includes(ASK[k].question), 'the page no longer asks “' + ASK[k].question + '”');
  // The record of trial 11 was made with the cue code as it was at commit 37a591c. The cues were then reworked in the light of it, so the page may no longer
  // give this record, and these 34 diagrams are spent as a test. A copy of that cue code is kept, and the record is what the copy gives today.
  assert.ok(!R11.cue_code_sha256 && R11.rows.length === 34, 'results-toulmin-stage1.json is the record of trial 11 and is not to be written again: tools/trials/toulmin_stage1_trial.js will not write over it');
  for (const c of F.diagrams) assert.deepStrictEqual(cuesOf('tools/trials/toulmin_stage1_cues_trial11.js', 'f67542e0561f2397ceb8d65ba87885a57c768fe38354ec9f511ef98504b74382').ask(c), R11.rows.find(r => r.id === c.id).asked.map(x => x.id), c.id + ': the kept copy of the cues of trial 11 no longer gives the record of trial 11. If the engine changed how it reads these sentences, say so in RESULTS.md');
  // the table, with a figure in bold where a judged fault misses its mark
  const row = (name, k, judged) => { const miss = judged && B[k].asked < F.mark.at_least; return '| ' + name + (judged ? ' (judged)' : '') + ' | "' + ASK[k].question + '" | ' + (miss ? '**' : '') + B[k].asked + ' of ' + B[k].diagrams + (miss ? '**' : '') + ' | ' + B[k].diagrams_with_another_question + ' |'; };
  has(row('A warrant that is really evidence', 'warrant_is_evidence', true), 'warrant as evidence'); has(row('Grounds about the wrong thing', 'grounds_off_topic', true), 'grounds off the subject'); has(row('A rebuttal that restates the claim', 'rebuttal_restates', true), 'rebuttal that restates');
  has(row('A warrant that applies to nothing in the grounds', 'warrant_not_about_grounds', false), 'warrant not about the grounds'); has(row('A rebuttal that the draft never answers', 'rebuttal_unanswered', false), 'rebuttal unanswered');
  const cl = B.clean, q = cl.questions_by_kind; has('Of the ' + cl.diagrams + ' sound diagrams, ' + cl.with_no_question + ' drew no question. The other ' + (cl.diagrams - cl.with_no_question) + ' drew ' + cl.questions + ' between them: the backing shares no term with the warrant (' + q['b:join'] + '), the warrant shares no term with the grounds (' + q['w:jg'] + '), the warrant shares no term with the claim (' + q['w:jc'] + '), the rebuttal has no word of condition or objection (' + q['r:cue'] + '), and the warrant looks like evidence (' + q['w:evid'] + ')', 'the sound diagrams');
  assert.strictEqual(Object.values(q).reduce((x, y) => x + y, 0), cl.questions); assert.strictEqual(R11.left_out_by_the_rule_check.length, 0);
  assert.strictEqual(R11.meets_the_mark, F.judged.every(k => B[k].diagrams === F.mark.of && B[k].asked >= F.mark.at_least)); assert.strictEqual(R11.meets_the_mark, false, 'the cues now meet the mark on all three judged faults: rewrite trial 11');
  assert.strictEqual(F.judged.filter(k => B[k].asked >= F.mark.at_least).length, 1); has('The cues met the mark on one of the three judged faults', 'the decision of trial 11'); }

// 12 the cues reworked after trial 11, on a second set written without sight of them, against marks fixed before that set was written
{ const J = f => JSON.parse(read(f)), F1 = J('tools/trials/toulmin_stage1_cases.json'), F2 = J('tools/trials/toulmin_stage1_cases_2.json'), R12 = J('docs/trials/results-toulmin-stage1-set2.json'), RT = J('docs/trials/results-toulmin-stage1-rework-tuning.json'), RO = J('docs/trials/results-toulmin-stage1-set2-cues-of-trial-11.json');
  const SHA12 = 'd8280a26d40402136f33aff575f5b60835d4d2617a77451003b4873fae87bfcb', NEW = cuesOf('tools/trials/toulmin_stage1_cues_trial12.js', SHA12), OLD = cuesOf('tools/trials/toulmin_stage1_cues_trial11.js', 'f67542e0561f2397ceb8d65ba87885a57c768fe38354ec9f511ef98504b74382'), ASK = F2.the_question_that_belongs_to_each_fault, B = R12.by_kind, X = R12.across_kinds, XO = RO.across_kinds;
  // what was fixed, and that the code that ran is the code that was fixed
  assert.strictEqual(F2.cue_code_sha256, SHA12); assert.strictEqual(R12.cue_code_sha256, SHA12); assert.strictEqual(R12.the_cue_code_is_the_code_that_was_fixed, true); assert.strictEqual(RT.cue_code_sha256, SHA12);
  assert.deepStrictEqual(F2.judged, ['warrant_is_evidence', 'rebuttal_restates']); assert.deepStrictEqual([F2.mark.at_least, F2.mark.of], [5, 6]);
  assert.deepStrictEqual([F2.quiet_marks.sound_layouts_with_no_question.at_least, F2.quiet_marks.sound_layouts_with_no_question.of, F2.quiet_marks.real_rebuttals_asked_whether_they_restate.at_most, F2.quiet_marks.real_rebuttals_asked_whether_they_restate.of], [6, 8, 3, 28]);
  assert.ok(F2.not_expected_to_be_found.grounds_off_topic && /before any diagram of this set was written/.test(F2.note));
  // the second set: the same kinds and numbers, other subjects, and the brief of the first set with one paragraph added
  assert.deepStrictEqual(['clean', 'warrant_is_evidence', 'grounds_off_topic', 'rebuttal_restates', 'warrant_not_about_grounds', 'rebuttal_unanswered'].map(k => F2.diagrams.filter(c => c.kind === k).length), [8, 6, 6, 6, 4, 4]);
  const subj = new Set(F1.diagrams.map(c => c.subject.toLowerCase())); assert.ok(F2.diagrams.every(c => !subj.has(c.subject.toLowerCase())) && new Set(F2.diagrams.map(c => c.subject)).size === 34, 'a subject of the first set is used again');
  const b1 = read('tools/trials/toulmin_stage1_brief.md').split('\n---\n')[1].trim(), b2 = read('tools/trials/toulmin_stage1_brief_2.md').split('\n---\n').pop().trim(), added = b2.split('\n').filter(l => !b1.split('\n').includes(l) && l.trim());
  assert.ok(added.length === 1 && /^Do not use any of these 34 subjects/.test(added[0]) && F1.diagrams.every(c => added[0].includes(c.subject)), 'the second brief is not the first with one paragraph added');
  assert.ok(b2.split('\n').filter(l => l.trim()).length === b1.split('\n').filter(l => l.trim()).length + 1 && !/shares? no|content term|w:evid|g:join|r:rest|objection, doubt/.test(b2), 'the second brief names a cue');
  assert.strictEqual(F2.what_the_writer_said_of_its_method, 'I opened the brief and no other file, and used no other tool.'); assert.deepStrictEqual(F2.tools_in_the_record_of_the_writers_run, ['Read', 'SubagentHandback']);
  for (const k in ASK) assert.ok(blockOf(read('tools/trials/toulmin_stage1_cues_trial12.js')).includes(ASK[k].question), 'the reworked cues do not ask “' + ASK[k].question + '”');
  // each record is what the kept copy of its cue code gives today
  for (const [Fx, Rx, K, what] of [[F2, R12, NEW, 'the reworked cues on the second set'], [F1, RT, NEW, 'the reworked cues on the first set'], [F2, RO, OLD, 'the cues of trial 11 on the second set']]) for (const c of Fx.diagrams) { const r = Rx.rows.find(x => x.id === c.id);
    assert.deepStrictEqual(K.ask(c), r.asked.map(x => x.id), c.id + ': the record of ' + what + ' is not what the kept copy gives'); assert.deepStrictEqual(K.note(c), r.observations_that_ask_for_no_answer.map(x => x.id), c.id + ': the observations of ' + what + ' differ'); }
  assert.strictEqual(R12.left_out_by_the_rule_check.length, 0); assert.ok(/not planned before the run/i.test(RO.said_of_this_run) && /record of tuning and not a test/.test(RT.note));
  // the marks, as the results file counts them
  const m = R12.each_mark_met; assert.deepStrictEqual(m, { warrant_is_evidence: B.warrant_is_evidence.asked >= 5, rebuttal_restates: B.rebuttal_restates.asked >= 5, sound_layouts_with_no_question: B.clean.with_no_question >= 6, real_rebuttals_asked_whether_they_restate: X.of_those_asked_whether_the_rebuttal_restates_the_claim <= 3 });
  assert.strictEqual(Object.values(m).filter(Boolean).length, 1); assert.strictEqual(R12.meets_the_mark, false, 'the reworked cues now meet every mark: rewrite trial 12'); assert.strictEqual(RT.meets_the_mark, true);
  const bold = (ok, t) => ok ? t : '**' + t + '**';
  has('| A warrant that is really evidence is asked "' + ASK.warrant_is_evidence.question + '" (judged) | at least 5 of 6 | ' + bold(m.warrant_is_evidence, B.warrant_is_evidence.asked + ' of ' + B.warrant_is_evidence.diagrams) + ' |', 'trial 12: warrant as evidence');
  has('| A rebuttal that restates the claim is asked "' + ASK.rebuttal_restates.question + '" (judged) | at least 5 of 6 | ' + bold(m.rebuttal_restates, B.rebuttal_restates.asked + ' of ' + B.rebuttal_restates.diagrams) + ' |', 'trial 12: restated rebuttal');
  has('| Sound layouts that draw no question | at least 6 of 8 | ' + bold(m.sound_layouts_with_no_question, B.clean.with_no_question + ' of ' + B.clean.diagrams) + ' |', 'trial 12: sound layouts');
  has('| Real rebuttals that are asked the question that belongs to a restatement | at most 3 of 28 | ' + bold(m.real_rebuttals_asked_whether_they_restate, X.of_those_asked_whether_the_rebuttal_restates_the_claim + ' of ' + X.diagrams_with_a_real_rebuttal) + ' |', 'trial 12: real rebuttals');
  has('| Grounds about the wrong thing are asked "' + ASK.grounds_off_topic.question + '" | none | ' + B.grounds_off_topic.asked + ' of ' + B.grounds_off_topic.diagrams + ' |', 'trial 12: grounds');
  has('| A warrant that applies to nothing in the grounds draws the observation on its joins | none | ' + B.warrant_not_about_grounds.asked + ' of ' + B.warrant_not_about_grounds.diagrams + ' |', 'trial 12: warrant not about the grounds'); assert.strictEqual(ASK.warrant_not_about_grounds.kind, 'note');
  has('| A rebuttal that the draft never answers is asked "' + ASK.rebuttal_unanswered.question + '" | none | ' + B.rebuttal_unanswered.asked + ' of ' + B.rebuttal_unanswered.diagrams + ' |', 'trial 12: rebuttal unanswered');
  const q = B.clean.questions_by_kind; has('The 8 sound layouts drew ' + B.clean.questions + ' questions between them: a grounds sentence names no figure, source or observation (' + q['g:cue'] + '), the grounds share no term with the claim (' + q['g:join'] + '), the claim has no qualifier (' + q['q:none'] + '), and the rebuttal has no word of objection or doubt (' + q['r:rest'] + ')', 'trial 12: the sound layouts');
  assert.strictEqual(Object.values(q).reduce((x, y) => x + y, 0), B.clean.questions);
  // beside the cues of trial 11, counted from the rows of the two records in the same way
  const cnt = (Rx, f) => Rx.rows.filter(f).length, asks = (r, ...ids) => r.asked.some(a => ids.includes(a.id)), of = (Rx, f, g) => cnt(Rx, r => f(r) && g(r)) + ' of ' + cnt(Rx, f), tot = Rx => Rx.rows.reduce((n, r) => n + r.asked.length, 0);
  const rest = r => r.kind === 'rebuttal_restates', real = r => !rest(r), sw = r => r.kind !== 'warrant_is_evidence' && r.kind !== 'warrant_not_about_grounds', any = () => true, cmp = (name, f) => has('| ' + name + ' | ' + f(RO) + ' | ' + f(R12) + ' |', 'trial 12, beside the cues of trial 11: ' + name);
  cmp('Questions asked in all', tot); assert.strictEqual(tot(RO), XO.questions_in_all);
  cmp('Restatements asked the question that belongs to them', Rx => of(Rx, rest, r => asks(r, 'r:rest'))); cmp('Restatements asked any question about the wording of the rebuttal', Rx => of(Rx, rest, r => asks(r, 'r:rest', 'r:cue')));
  cmp('Real rebuttals asked a question about their wording', Rx => of(Rx, real, r => asks(r, 'r:rest', 'r:cue'))); cmp('Sound warrants asked about their joins', Rx => of(Rx, sw, r => asks(r, 'w:jg', 'w:jc')));
  cmp('Diagrams asked about the join of the backing', Rx => of(Rx, any, r => asks(r, 'b:join'))); cmp('Diagrams asked about a figure, source or observation in the grounds', Rx => of(Rx, any, r => asks(r, 'g:cue')));
  cmp('Sound layouts that draw no question', Rx => of(Rx, r => r.kind === 'clean', r => !r.asked.length));
  // what the write-up says of the tuning record, of the grounds of the two sets, and of the counts made after the run
  has('the reworked cues ask the rebuttal\'s question of ' + RT.by_kind.rebuttal_restates.asked + ' of 6 restatements and of ' + RT.across_kinds.of_those_asked_whether_the_rebuttal_restates_the_claim + ' of 28 real rebuttals, and ' + RT.by_kind.clean.with_no_question + ' of the 8 sound layouts draw no question', 'trial 12: the tuning record');
  const gs = Fx => Fx.diagrams.flatMap(c => c.grounds.map(g => NEW.ground(c, g)));
  assert.ok(F1.diagrams.every(c => c.grounds.length === 1) && F2.diagrams.every(c => c.grounds.length === 2)); const g1 = gs(F1), g2 = gs(F2);
  has('Every diagram of the first set places one grounds sentence, and all ' + g1.filter(c => c.src).length + ' cite a source. Every diagram of the second places two, and none of the ' + g2.length + ' cites one. The cue sees a figure or an observation in ' + g2.filter(c => c.ok).length + ' of the ' + g2.length, 'trial 12: how the grounds of the two sets differ');
  assert.ok(g1.length === 34 && g1.every(c => c.src) && g2.length === 68 && !g2.some(c => c.src));
  has('it asked ' + cnt(R12, r => asks(r, 'g:cue')) + ' of the 34 diagrams here, ' + cnt(R12, r => r.kind === 'clean' && asks(r, 'g:cue')) + ' of the 8 sound ones among them', 'trial 12: the cue for grounds'); has('With that one question left out, ' + cnt(R12, r => r.kind === 'clean' && r.asked.every(a => a.id === 'g:cue')) + ' of the 8 sound layouts would draw none', 'trial 12: without the cue for grounds');
  has('It was asked of ' + B.grounds_off_topic.asked + ' of the 6 diagrams whose grounds are about the wrong thing, and of ' + cnt(R12, r => r.kind !== 'grounds_off_topic' && asks(r, 'g:join')) + ' of the 28 others', 'trial 12: grounds on another subject');
  has('It was shown on ' + B.warrant_not_about_grounds.asked + ' of the 4 planted rules about something else and on ' + X.of_those_shown_the_observation_on_the_warrant + ' of the ' + X.diagrams_with_a_sound_warrant + ' sound warrants', 'trial 12: the observation on the warrant');
  has('it asked ' + tot(R12) + ' against ' + tot(RO) + ', and it asked ' + of(R12, real, r => asks(r, 'r:rest')).replace(' of 28', '') + ' of 28 real rebuttals about their wording against ' + XO.of_those_asked_whether_the_rebuttal_restates_the_claim + ' of 28', 'trial 12: fewer questions');
  has('The reworked cues met one of their four marks', 'the decision of trial 12'); has('**' + B.rebuttal_restates.asked + ' of 6**', 'trial 12: the restated rebuttal in bold');
  // While the reworked cues are in the page, the test of the page's cue code pins the two limits that the write-up cites. If the author takes the rework
  // out of the page, tests/toulmin.test.js goes back with it and this check does not apply.
  if (shaOf(blockOf(ui)) === SHA12) { const tt = read('tests/toulmin.test.js'); assert.ok(/LIMIT, pinned: a restatement hedged with a word of doubt passes the cue/.test(tt) && /LIMIT, pinned: an objection stated flatly/.test(tt), 'tests/toulmin.test.js no longer pins the two limits that trial 12 cites'); } }

// 13 the shipped meaning model on the joins of a Toulmin layout: an earlier run on constructed cases, and two sets of diagrams written without sight of any code
{ const J = f => JSON.parse(read(f)), H = J('docs/trials/results-toulmin-stage2-all-MiniLM-L6-v2.json'), S1 = J('docs/trials/results-toulmin-stage2-blind-set1.json'), S2 = J('docs/trials/results-toulmin-stage2-blind-set2.json'), M = J('tools/trials/toulmin_stage2_marks.json'), PM = H.pass_marks;
  const runner = shaOf(read('tools/trials/toulmin_stage2_blind.py')); assert.strictEqual(M.runner_sha256, runner, 'tools/trials/toulmin_stage2_blind.py is not the runner whose sha256 the marks file records'); assert.strictEqual(S1.sha256.runner, runner); assert.strictEqual(S2.sha256.runner, runner);
  assert.strictEqual(M.the_file_that_decides, 'q8'); assert.strictEqual(S1.sha256['index.html'], S2.sha256['index.html']); assert.strictEqual(S2.sha256.cases, shaOf(read('tools/trials/toulmin_stage1_cases_2.json')), 'the second set is not the file the meaning model was run on');
  assert.strictEqual(M.lines_chosen_on_set_1.results_sha256, shaOf(read('docs/trials/results-toulmin-stage2-blind-set1.json')), 'the lines for set 2 were not taken from this record of set 1');
  // the earlier run on its 12 held-out cases
  const hq = H.by_dtype.q8.summary, hf = H.by_dtype.fp16.summary, bo = (ok, v) => ok ? String(v) : '**' + v + '**', hrow = (lead, what, mark, f, ok) => has((lead ? '| ' + lead + ' | ' : '| | ') + what + ' | ' + mark + ' | ' + bo(ok(f(hq)), f(hq)) + ' | ' + bo(ok(f(hf)), f(hf)) + ' |', 'trial 13, earlier run: ' + what), W = PM.warrant_bridge, U = PM.unchosen_grounds, RB = PM.rebuttal_far;
  hrow('1. Bridge', 'The bridge in other words scores above the three rules that are no bridge', 'at least ' + W.bridge_paraphrase_ranks_first_of_4_honest_of_12_at_least + ' of 12', x => x.warrant_bridge.bridge_paraphrase_ranks_first_of_4_honest, v => v >= W.bridge_paraphrase_ranks_first_of_4_honest_of_12_at_least);
  hrow('', 'The bridge in other words is accepted', 'at least ' + W.bridge_paraphrase_accepted_of_12_at_least + ' of 12', x => x.warrant_bridge.accepted_of_12.bridge_paraphrase, v => v >= W.bridge_paraphrase_accepted_of_12_at_least);
  hrow('', 'The bridge in the same words is accepted', 'at least ' + W.bridge_lexical_accepted_of_12_at_least + ' of 12', x => x.warrant_bridge.accepted_of_12.bridge_lexical, v => v >= W.bridge_lexical_accepted_of_12_at_least);
  hrow('', 'A rule about the grounds only is accepted', 'at most ' + W.grounds_only_false_accepted_of_12_at_most + ' of 12', x => x.warrant_bridge.accepted_of_12.grounds_only, v => v <= W.grounds_only_false_accepted_of_12_at_most);
  hrow('', 'A rule about the claim only is accepted', 'at most ' + W.claim_only_false_accepted_of_12_at_most + ' of 12', x => x.warrant_bridge.accepted_of_12.claim_only, v => v <= W.claim_only_false_accepted_of_12_at_most);
  hrow('', 'An unrelated rule is accepted', '0 of 12', x => x.warrant_bridge.accepted_of_12.unrelated, v => v <= W.unrelated_false_accepted_of_12_at_most);
  hrow('2. Unchosen sentences', 'Cases with a planted ground among the two nearest of six', 'at least ' + U.at_least_one_planted_in_top_2_of_12_at_least + ' of 12', x => x.unchosen_grounds.by_closeness_to_chosen_grounds.cases_with_at_least_1_in_top_2, v => v >= U.at_least_one_planted_in_top_2_of_12_at_least);
  hrow('', 'Planted grounds among the two nearest', 'at least ' + U.planted_in_top_2_total_of_24_at_least + ' of 24', x => x.unchosen_grounds.by_closeness_to_chosen_grounds.planted_in_top_2_of_24, v => v >= U.planted_in_top_2_total_of_24_at_least);
  hrow('3. Rebuttal far from the claim', 'An unrelated rebuttal is flagged', '12 of 12', x => x.rebuttal_far.flagged_far_of_12.unrelated, v => v >= RB.unrelated_flagged_of_12_at_least);
  hrow('', 'A rebuttal on a neighbouring matter is flagged', 'at least ' + RB.adjacent_drift_flagged_of_12_at_least + ' of 12', x => x.rebuttal_far.flagged_far_of_12.adjacent_drift, v => v >= RB.adjacent_drift_flagged_of_12_at_least);
  hrow('', 'A rebuttal on the point, in other words, is flagged', 'at most ' + RB.on_topic_paraphrase_false_flagged_of_12_at_most + ' of 12', x => x.rebuttal_far.flagged_far_of_12.on_topic_paraphrase, v => v <= RB.on_topic_paraphrase_false_flagged_of_12_at_most);
  hrow('', 'A rebuttal on the point, in the same words, is flagged', 'at most ' + RB.on_topic_lexical_false_flagged_of_12_at_most + ' of 12', x => x.rebuttal_far.flagged_far_of_12.on_topic_lexical, v => v <= RB.on_topic_lexical_false_flagged_of_12_at_most);
  assert.ok(!hq.verdict.warrant_bridge_passes && !hq.verdict.unchosen_grounds_passes && hq.verdict.rebuttal_far_passes, 'the verdicts of the earlier run changed: rewrite trial 13');
  // the two blind sets, for the two model files
  const cell = o => bo(o.met, o.accepted != null ? o.accepted : o.flagged), brow = (lead, what, mark, f) => has((lead ? '| ' + lead + ' | ' : '| | ') + what + ' | ' + mark + ' | ' + [S1.by_file.q8, S1.by_file.fp16, S2.by_file.q8, S2.by_file.fp16].map(x => cell(f(x))).join(' | ') + ' |', 'trial 13, blind sets: ' + what);
  const L1 = M.lines_chosen_on_set_1.by_file, two = n => n.toFixed(2);
  brow('1. Bridge', 'Sound warrants accepted', 'at least 14 of 18', x => x.idea_1.sound_warrants); brow('', 'Planted rules about something else accepted', 'at most 1 of 4', x => x.idea_1.planted_rules_about_something_else); brow('', 'Swapped warrants accepted', 'at most 1 of 34', x => x.idea_1.swapped_warrants);
  brow('3. Rebuttal far from the claim', 'Real rebuttals flagged', 'at most 3 of 28', x => x.idea_3.real_rebuttals); brow('', 'Swapped rebuttals flagged', 'at least 31 of 34', x => x.idea_3.swapped_rebuttals);
  brow('4. Grounds on a neighbouring claim', 'Grounds about the wrong thing flagged, at the line chosen on set 1 (' + two(L1.q8['4_neighbouring_grounds_below']) + ' and ' + two(L1.fp16['4_neighbouring_grounds_below']) + ')', 'at least 5 of 6', x => x.idea_4.off_topic_grounds); brow('', 'Sound grounds flagged', 'at most 3 of 28', x => x.idea_4.sound_grounds);
  brow('5. Rebuttal that restates the claim', 'Restatements flagged at the page\'s line of ' + M.the_page_line_for_saying_the_same_thing, 'at least 5 of 6', x => x.idea_5.a_the_page_line.restatements); brow('', 'Real rebuttals flagged at ' + M.the_page_line_for_saying_the_same_thing, 'at most 3 of 28', x => x.idea_5.a_the_page_line.real_rebuttals);
  brow('', 'Restatements flagged at the line chosen on set 1 (' + two(L1.q8['5_restated_rebuttal_at_or_above']) + ' and ' + two(L1.fp16['5_restated_rebuttal_at_or_above']) + ')', 'at least 5 of 6', x => x.idea_5.b_the_line_from_set_1.restatements); brow('', 'Real rebuttals flagged at that line', 'at most 3 of 28', x => x.idea_5.b_the_line_from_set_1.real_rebuttals);
  for (const [Sx, n] of [[S1, 1], [S2, 2]]) { const x = Sx.by_file.q8; assert.strictEqual(x.idea_4.line, L1.q8['4_neighbouring_grounds_below']); assert.strictEqual(x.idea_5.b_the_line_from_set_1.line, L1.q8['5_restated_rebuttal_at_or_above']);
    assert.ok(!x.idea_1.meets_every_mark_on_this_set && x.idea_3.meets_every_mark_on_this_set && !x.idea_4.meets_every_mark_on_this_set && !x.idea_5.a_the_page_line.meets_every_mark_on_this_set && !x.idea_5.b_the_line_from_set_1.meets_every_mark_on_this_set, 'a verdict on set ' + n + ' changed: rewrite trial 13'); }
  const a = S2.by_file.q8.idea_3; has('it flagged ' + a.real_rebuttals.flagged + ' of 28 real rebuttals, against a mark of at most ' + a.real_rebuttals.mark_at_most + ', and ' + a.swapped_rebuttals.flagged + ' of 34 swapped ones, against a mark of at least ' + a.swapped_rebuttals.mark_at_least, 'trial 13: the far rebuttal on set 2');
  has('The lowest real rebuttal of set 2 scored ' + two(a.lowest_and_highest.real[0]), 'trial 13: the lowest real rebuttal of set 2'); has('The half-precision file flagged ' + S2.by_file.fp16.idea_3.real_rebuttals.flagged + ' of the 28 real rebuttals there and missed that mark', 'trial 13: the half-precision file on set 2');
  const r1 = S1.by_file.q8.idea_1.reported_apart, r2 = S2.by_file.q8.idea_1.reported_apart; has('On set 1, ' + r1.warrant_is_evidence.accepted + ' of the 6 warrants that are really evidence were accepted as a bridge', 'trial 13: reported apart, set 1'); has('On set 2 it was ' + r2.warrant_is_evidence.accepted + ' of 6 and none of 6', 'trial 13: reported apart, set 2');
  assert.ok(r1.grounds_off_topic.accepted === 0 && r2.grounds_off_topic.accepted === 0 && S1.by_file.q8.idea_3.reported_apart.rebuttal_restates.flagged === 0 && S2.by_file.q8.idea_3.reported_apart.rebuttal_restates.flagged === 0);
  has('The flag for a rebuttal far from the claim has not failed.', 'the decision of trial 13');
  // nothing of stage 2 is in the page
  assert.ok(!/bridge score|toulBridge|rebuttal is far from/i.test(ui), 'an idea of stage 2 that failed its trial, or was not decided, is in the page'); }

// the cases are the page's own, and hold no text from the corpus used in trial 3
assert.ok(!/PubMed|RCT/.test(JSON.stringify(C)) && /Invented texts/.test(C.note));
console.log('trials.test.js: thirteen trials, ' + (C.link.length + C.link_heldout.length) * 3 + ' link pairs and ' + C.nli.length * 3 + ' paragraphs; the write-up matches the results, and neither the mark that failed nor any model on trial is in the page.');
