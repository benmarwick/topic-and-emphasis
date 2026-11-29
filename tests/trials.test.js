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
// the cases are the page's own, and hold no text from the corpus used in trial 3
assert.ok(!/PubMed|RCT/.test(JSON.stringify(C)) && /Invented texts/.test(C.note));
console.log('trials.test.js: three trials, ' + (C.link.length + C.link_heldout.length) * 3 + ' link pairs and ' + C.nli.length * 3 + ' paragraphs; the write-up matches the results, and the mark that failed is not in the page.');
