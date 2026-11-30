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
  assert.ok(!/Qwen/i.test(ui), 'the page names a model that failed its trial'); }

// the cases are the page's own, and hold no text from the corpus used in trial 3
assert.ok(!/PubMed|RCT/.test(JSON.stringify(C)) && /Invented texts/.test(C.note));
console.log('trials.test.js: seven trials, ' + (C.link.length + C.link_heldout.length) * 3 + ' link pairs and ' + C.nli.length * 3 + ' paragraphs; the write-up matches the results, and neither the mark that failed nor any model on trial is in the page.');
