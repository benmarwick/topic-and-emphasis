// Checks by rule what tools/trials/toulmin_stage2_cases.json says of its own cases. It reads the file and prints counts.
// Run:  node tools/trials/toulmin_stage2_check_cases.js
// A stem is shared as the cues of stage 1 count it (toulStems and toulShared in src/ui.js). A planted ground has no cue when
// toulGroundCue finds no figure and no source in it.
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), j = f => JSON.stringify(read(f).split(/\s+/).join(' '));
const E = new Function('const NGSL_RAW=' + j('src/ngsl.txt') + ';const NAWL_RAW=' + j('src/nawl.txt') + ';' + read('src/engine.js') + ';return E;')();
const ui = read('src/ui.js'), numBlk = ui.slice(ui.indexOf('const NUMCITE='), ui.indexOf('const MEANROWS=')), toulBlk = ui.slice(ui.indexOf('/*TOULMIN-START*/'), ui.indexOf('/*TOULMIN-END*/'));
const T = new Function('E', numBlk + '\n' + toulBlk + '\nreturn {toulStems,toulShared,toulGroundCue};')(E);
const C = JSON.parse(read('tools/trials/toulmin_stage2_cases.json'));
const one = t => ({ text: t, st: E.analyze(/[.!?]$/.test(t) ? t : t + '.', {}).sents[0] });
const shared = (a, b) => T.toulShared(T.toulStems([one(a)]), T.toulStems(b.map(one))).length;
const out = {};
for (const set of ['tuning', 'heldout']) {
  const t = { cases: 0, bridge_in_other_words_shares_no_stem_with_grounds: 0, bridge_in_other_words_shares_no_stem_with_claim: 0, rule_about_grounds_only_shares_a_stem_with_grounds: 0, rule_about_grounds_only_shares_no_stem_with_claim: 0,
    rule_about_claim_only_shares_a_stem_with_claim: 0, rule_about_claim_only_shares_no_stem_with_grounds: 0, unrelated_rule_shares_no_stem_with_either: 0, rebuttal_in_other_words_shares_no_stem_with_claim: 0,
    rebuttal_in_same_words_shares_a_stem_with_claim: 0, rebuttal_on_neighbouring_matter_shares_no_stem_with_claim: 0, unrelated_rebuttal_shares_no_stem_with_claim: 0, planted_grounds: 0, planted_grounds_with_no_figure_and_no_source: 0 };
  for (const it of C[set]) { const W = it.warrants, R = it.rebuttals, G = it.grounds, c = [it.claim]; t.cases++;
    t.bridge_in_other_words_shares_no_stem_with_grounds += shared(W.bridge_paraphrase, G) === 0; t.bridge_in_other_words_shares_no_stem_with_claim += shared(W.bridge_paraphrase, c) === 0;
    t.rule_about_grounds_only_shares_a_stem_with_grounds += shared(W.grounds_only, G) > 0; t.rule_about_grounds_only_shares_no_stem_with_claim += shared(W.grounds_only, c) === 0;
    t.rule_about_claim_only_shares_a_stem_with_claim += shared(W.claim_only, c) > 0; t.rule_about_claim_only_shares_no_stem_with_grounds += shared(W.claim_only, G) === 0;
    t.unrelated_rule_shares_no_stem_with_either += shared(W.unrelated, G) === 0 && shared(W.unrelated, c) === 0;
    t.rebuttal_in_other_words_shares_no_stem_with_claim += shared(R.on_topic_paraphrase, c) === 0; t.rebuttal_in_same_words_shares_a_stem_with_claim += shared(R.on_topic_lexical, c) > 0;
    t.rebuttal_on_neighbouring_matter_shares_no_stem_with_claim += shared(R.adjacent_drift, c) === 0; t.unrelated_rebuttal_shares_no_stem_with_claim += shared(R.unrelated, c) === 0;
    for (const p of it.draft_extra.planted_grounds) { t.planted_grounds++; const q = T.toulGroundCue(one(p).st); t.planted_grounds_with_no_figure_and_no_source += !(q.fig || q.src); } }
  out[set] = t; }
console.log(JSON.stringify(out, null, 1));
