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
// the cases are the page's own, and hold no text from the corpus used in trial 3
assert.ok(!/PubMed|RCT/.test(JSON.stringify(C)) && /Invented texts/.test(C.note));
console.log('trials.test.js: four trials, ' + (C.link.length + C.link_heldout.length) * 3 + ' link pairs and ' + C.nli.length * 3 + ' paragraphs; the write-up matches the results, and neither the mark nor the model that failed is in the page.');
