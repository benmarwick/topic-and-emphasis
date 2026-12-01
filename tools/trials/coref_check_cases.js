// Checks by rule what tools/trials/coref_cases.json says of its own cases (job 9 of docs/local-llm-plan.md).
// Run:  node tools/trials/coref_check_cases.js          prints counts, and exits 1 if any case is not what the file says it is
//       COREF_CASES=tools/trials/coref_cases_t2.json node tools/trials/coref_check_cases.js     the same for T2 of docs/decision-model-plan.md
// It checks that every mention is where the key puts it, that a synonym shares no stem with the first naming of its
// entity, that a pronoun fits its entity, that the planted pronoun could go to either A or B by grammar, and, with the
// page's own main verb, whether its owner is named in the subject of the sentence before.
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), j = f => JSON.stringify(read(f).split(/\s+/).join(' '));
const E = new Function('const NGSL_RAW=' + j('src/ngsl.txt') + ';const NAWL_RAW=' + j('src/nawl.txt') + ';' + read('src/engine.js') + ';return E;')();
const FILE = process.env.COREF_CASES || 'tools/trials/coref_cases.json', C = JSON.parse(read(FILE));
const SETS = ['tuning', 'heldout'].filter(s => C[s]);

const PRON = { it: 'it', its: 'it', itself: 'it', they: 'they', them: 'they', their: 'they', theirs: 'they', themselves: 'they', he: 'he', him: 'he', his: 'he', himself: 'he', she: 'she', her: 'she', hers: 'she', herself: 'she' };
const POINTER = /^(this|these|that|those)\s+\S/i;
const stems = t => new Set((t.match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) || []).map(w => w.toLowerCase()).filter(w => !E.isFunc(w)).map(w => E.stem(w.replace(/['’]s$/, ''))));
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// where the nth whole-word occurrence of the words starts in the sentence, or -1
const at = (sent, text, nth) => { const re = new RegExp('(^|[^A-Za-z0-9])(' + esc(text) + ')(?![A-Za-z0-9])', 'g'); let m, k = 0; while ((m = re.exec(sent))) { if (k++ === nth) return m.index + m[1].length; re.lastIndex = m.index + 1; } return -1; };
// the words before the main verb, as the page finds it, or null when it finds no verb
const subject = sent => { const st = E.analyze(sent, {}).sents[0]; return st && st.vTok != null && st.vTok >= 0 ? st.T[st.vTok].s : null; };

const bad = [], out = {};
for (const set of SETS) {
  const t = { cases: 0, mentions: 0, mentions_found_where_the_key_puts_them: 0, synonyms: 0, synonyms_sharing_no_stem_with_the_first_naming: 0, repeats: 0, repeats_sharing_a_stem_with_an_earlier_mention: 0,
    pointers: 0, pointers_that_open_with_this_these_that_or_those: 0, pronouns: 0, pronouns_that_fit_their_entity: 0, planted: 0, planted_that_fit_both_A_and_B: 0, planted_with_A_and_B_both_named_before: 0,
    planted_owner_in_the_subject_before: 0, planted_other_in_the_subject_before: 0, flag_agrees_with_the_page_main_verb: 0, cases_with_a_synonym_and_a_pointer: 0, planted_by_pronoun: {} };
  for (const c of C[set]) {
    t.cases++; const S = c.sentences, M = c.mentions, where = M.map(m => at(S[m.s] || '', m.text, m.nth));
    const fail = (why) => bad.push(set + ' ' + c.id + ': ' + why);
    M.forEach((m, i) => {
      t.mentions++; if (where[i] >= 0) t.mentions_found_where_the_key_puts_them++; else fail('mention ' + i + ' "' + m.text + '" (nth ' + m.nth + ') is not in sentence ' + m.s);
      if (!c.entities[m.e]) fail('mention ' + i + ' names an entity the key does not list: ' + m.e);
      const earlier = M.filter((x, k) => x.e === m.e && (x.s < m.s || (x.s === m.s && where[k] < where[i])));
      if (!earlier.length && m.how !== 'name') fail('mention ' + i + ' "' + m.text + '" is the first of its entity and is not a naming');
      const first = M.find((x, k) => x.e === m.e && x.how === 'name');
      if (m.how === 'synonym') { t.synonyms++; const sh = first ? [...stems(m.text)].filter(x => stems(first.text).has(x)) : ['no naming']; if (!sh.length) t.synonyms_sharing_no_stem_with_the_first_naming++; else fail('synonym "' + m.text + '" shares ' + sh.join(', ') + ' with "' + (first || {}).text + '"'); }
      if (m.how === 'repeat') { t.repeats++; if (earlier.some(x => [...stems(m.text)].some(y => stems(x.text).has(y)))) t.repeats_sharing_a_stem_with_an_earlier_mention++; else fail('repeat "' + m.text + '" shares no stem with an earlier mention'); }
      if (m.how === 'pointer') { t.pointers++; if (POINTER.test(m.text)) t.pointers_that_open_with_this_these_that_or_those++; else fail('pointer "' + m.text + '" does not open with this, these, that or those'); }
      if (m.how === 'pronoun') { t.pronouns++; const p = PRON[m.text.toLowerCase()]; if (p && c.entities[m.e] && c.entities[m.e].fits === p) t.pronouns_that_fit_their_entity++; else fail('pronoun "' + m.text + '" does not fit entity ' + m.e); }
    });
    if (M.some(m => m.how === 'synonym') && M.some(m => m.how === 'pointer')) t.cases_with_a_synonym_and_a_pointer++; else fail('no synonym or no pointer');
    const p = M[c.planted]; t.planted++;
    if (!p || p.how !== 'pronoun') { fail('the planted mention is not a pronoun'); continue; }
    const kind = PRON[p.text.toLowerCase()]; t.planted_by_pronoun[kind] = (t.planted_by_pronoun[kind] || 0) + 1;
    if (!['A', 'B'].includes(p.e)) fail('the planted pronoun goes to neither A nor B');
    const other = p.e === 'A' ? 'B' : 'A';
    if (c.entities.A.fits === kind && c.entities.B.fits === kind) t.planted_that_fit_both_A_and_B++; else fail('the planted pronoun does not fit both A and B');
    if (['A', 'B'].every(e => M.some(m => m.e === e && m.s < p.s))) t.planted_with_A_and_B_both_named_before++; else fail('A and B are not both named before the planted pronoun');
    const prev = S[p.s - 1], cut = prev == null ? null : subject(prev);
    if (cut == null) { fail('the page finds no main verb in the sentence before the planted pronoun'); continue; }
    const inSubj = e => M.some((m, k) => m.e === e && m.s === p.s - 1 && where[k] >= 0 && where[k] < cut);
    const own = inSubj(p.e), oth = inSubj(other); if (own) t.planted_owner_in_the_subject_before++; if (oth) t.planted_other_in_the_subject_before++;
    if (own !== oth && own === c.owner_is_previous_subject) t.flag_agrees_with_the_page_main_verb++;
    else fail('owner_is_previous_subject is ' + c.owner_is_previous_subject + ', but by the main verb the page finds the owner is ' + (own ? '' : 'not ') + 'in the subject before and the other is ' + (oth ? '' : 'not ') + 'in it');
  }
  out[set] = t;
}
out.rule_subject_of_the_sentence_before_on_heldout = { right: out.heldout.planted_owner_in_the_subject_before, of: out.heldout.planted };
out.problems = bad;
if (require.main === module) { console.log(JSON.stringify(out, null, 1)); if (bad.length) process.exit(1); }
module.exports = out;
