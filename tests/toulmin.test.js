// Stage 1 Toulmin diagram checks: predict-then-compare cues, missing-piece prompts, join checks, and text record.
// Run:  node tests/toulmin.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const j = f => JSON.stringify(read(f).split(/\s+/).join(' '));
const E = new Function('const NGSL_RAW=' + j('src/ngsl.txt') + ';const NAWL_RAW=' + j('src/nawl.txt') + ';' + read('src/engine.js') + ';return E;')();
const ui = read('src/ui.js');
const numBlk = ui.slice(ui.indexOf('const NUMCITE='), ui.indexOf('const MEANROWS='));
const toulBlk = ui.slice(ui.indexOf('/*TOULMIN-START*/'), ui.indexOf('/*TOULMIN-END*/'));
const T = new Function('E', numBlk + '\n' + toulBlk + '\nreturn {TLRT,TOUL,toulKey,toulNorm,toulStems,toulShared,toulGroundCue,toulWarrantCue,toulRebutCue,toulCheck,toulRecord};')(E);

const DRAFT = [
  'A rent cap usually protects tenant stability.',
  'We found that forced moves doubled in the year after the cap was lifted.',
  'Survey records from 420 households showed longer tenancies under the cap (roller, 2022).',
  'Critics reply that caps shrink the supply of rental housing (Diamond, 2019).',
  'In our panel, new building permits stayed level across capped and uncapped districts.'
].join(' ');
const A = E.analyze(DRAFT, {});
const S = A.sents.map(s => s.text.trim());
const mk = o => Object.assign({g: [], w: [], b: [], r: [], wt: '', bt: '', rt: '', qt: '', ra: {}, chk: {}}, o);
const byId = (C, id) => C.checks.find(c => c.id === id);

// 1. Clean diagram: every part filled, joins intact, rebuttal answered later in the draft -> zero open questions
{
  const lay = mk({
    g: [S[1], S[2]],
    wt: 'Fewer forced moves mean a more stable tenancy.',
    bt: 'Housing mobility studies link involuntary moves to unstable tenancies (Desmond, 2016).',
    r: [S[3]],
    ra: {[S[3]]: S[4]}
  });
  const C = T.toulCheck(A, lay, S[0]);
  assert.strictEqual(C.nf, 6, 'all six parts should be counted as filled');
  assert.strictEqual(C.open, 0, 'clean diagram should raise zero open cue questions, got: ' + JSON.stringify(C.checks));
  assert.ok(byId(C, 'g:ok') && byId(C, 'w:ok') && byId(C, 'q:ok') && byId(C, 'b:ok') && byId(C, 'r:ok'), 'every part should report an ok observation');
  assert.strictEqual(A.findings.filter(f => /toulmin|warrant|rebuttal/i.test(f.title)).length, 0, 'Stage 1 must never create engine notes');
}

// 2. Missing pieces: empty Warrant gets "Since …?" and empty Rebuttal gets "Unless …?"
{
  const lay = mk({g: [S[1]]});
  const C = T.toulCheck(A, lay, S[0]);
  const wm = byId(C, 'w:miss'), rm = byId(C, 'r:miss');
  assert.ok(wm && wm.kind === 'miss' && /^Since …\?/.test(wm.q), 'empty warrant should ask Since …?');
  assert.ok(rm && rm.kind === 'miss' && /^Unless …\?/.test(rm.q), 'empty rebuttal should ask Unless …?');
}

// 3. Predict, then compare on Grounds: 2 of 3 grounds have a figure/source/observation; the 3rd does not
{
  const bare = 'Tenants value predictable rent.';
  const lay = mk({g: [S[1], S[2], bare], wt: 'Fewer forced moves mean a more stable tenancy.', r: [S[3]], ra: {[S[3]]: S[4]}});
  const C = T.toulCheck(A, lay, S[0]);
  const gc = byId(C, 'g:cue');
  assert.ok(gc && gc.kind === 'ask', 'partial grounds cue should ask a question');
  assert.strictEqual(gc.seen, 'Two of your three grounds name a figure, a source or an observation.');
  assert.strictEqual(gc.q, 'What would a doubtful reader accept in the third?');
}

// 4. Constructed fault: grounds about the wrong thing (shares no content term with claim or warrant)
{
  const wrong = 'Glacial meltwater rose by 14% across alpine valleys in 2021 (Meier, 2022).';
  const lay = mk({g: [wrong], wt: 'Fewer forced moves mean a more stable tenancy.', r: [S[3]], ra: {[S[3]]: S[4]}});
  const C = T.toulCheck(A, lay, S[0]);
  const gj = byId(C, 'g:join');
  assert.ok(gj && gj.kind === 'ask', 'unrelated grounds should trigger g:join');
  assert.strictEqual(gj.q, 'Do these grounds bear on this claim, or on a neighbouring one?');
}

// 5. Constructed fault: reporting verbs alone ("argue", "show") do not count as a content join
{
  const claim = 'We argue that a rent cap protects tenant stability.';
  const wrong = 'Authors argue that glacial valleys narrowed by 12% (Meier, 2022).';
  const lay = mk({g: [wrong]});
  const C = T.toulCheck(A, lay, claim);
  assert.ok(byId(C, 'g:join'), 'shared reporting verb “argue” must not mask unrelated grounds');
}

// 6. Constructed fault: warrant that is really a second piece of evidence (past tense + figure + study data)
{
  const lay = mk({
    g: [S[1]],
    wt: 'We surveyed 300 tenants in 2020 and found lower eviction rates (Lee, 2021).',
    r: [S[3]],
    ra: {[S[3]]: S[4]}
  });
  const C = T.toulCheck(A, lay, S[0]);
  const we = byId(C, 'w:evid');
  assert.ok(we && we.kind === 'ask', 'evidence sentence in warrant should trigger w:evid');
  assert.ok(/names a figure/.test(we.seen) && /cites a source/.test(we.seen), 'w:evid should name the evidence cues seen: ' + we.seen);
  assert.strictEqual(we.q, 'Is this warrant a general rule, or a second piece of evidence?');
}

// 7. Constructed fault: broken joins on Warrant (shares no term with grounds -> "What in your grounds does this rule apply to?"; shares no term with claim -> w:jc)
{
  const layNoG = mk({g: [S[1]], wt: 'Stable tenancies improve neighbourhood schools.', r: [S[3]], ra: {[S[3]]: S[4]}});
  const C1 = T.toulCheck(A, layNoG, S[0]);
  const jg = byId(C1, 'w:jg');
  assert.ok(jg && jg.q === 'What in your grounds does this rule apply to?', 'warrant without ground terms must ask what in the grounds the rule applies to');

  const layNoC = mk({g: [S[1]], wt: 'Forced moves increase commuter traffic.', r: [S[3]], ra: {[S[3]]: S[4]}});
  const C2 = T.toulCheck(A, layNoC, S[0]);
  const jc = byId(C2, 'w:jc');
  assert.ok(jc && /step to the claim unsaid/.test(jc.q), 'warrant without claim terms must ask about the step to the claim');
}

// 8. Constructed fault: circular "if [grounds] then [claim]" warrant that adds no general principle
{
  const lay = mk({
    g: ['Forced moves rose after lifting the rent cap.'],
    wt: 'If forced moves rise after lifting a rent cap, then a rent cap protects stability.',
    qt: 'usually',
    r: [S[3]],
    ra: {[S[3]]: S[4]}
  });
  const C = T.toulCheck(A, lay, 'A rent cap protects stability.');
  assert.ok(byId(C, 'w:taut'), 'pure if-grounds-then-claim echo should trigger w:taut');
}

// 9. Constructed faults on Rebuttal: restatement of claim, unanswered rebuttal, and answer placed before the rebuttal
{
  const layRest = mk({g: [S[1]], wt: 'Fewer forced moves mean a more stable tenancy.', rt: 'A rent cap protects tenant stability in cities.', ra: {[T.TLRT]: S[4]}});
  const C1 = T.toulCheck(A, layRest, S[0]);
  const rr = byId(C1, 'r:rest');
  assert.ok(rr && /restate the claim/.test(rr.q), 'claim restatement in rebuttal should trigger r:rest');

  const layUnans = mk({g: [S[1]], wt: 'Fewer forced moves mean a more stable tenancy.', r: [S[3]], ra: {}});
  const C2 = T.toulCheck(A, layUnans, S[0]);
  const ra = byId(C2, 'r:ans');
  assert.ok(ra && ra.q === 'Where do you answer this?', 'unanswered rebuttal must ask Where do you answer this?');

  const layOrder = mk({g: [S[1]], wt: 'Fewer forced moves mean a more stable tenancy.', r: [S[3]], ra: {[S[3]]: S[1]}});
  const C3 = T.toulCheck(A, layOrder, S[0]);
  const ro = byId(C3, 'r:order');
  assert.ok(ro && /after raising the objection/.test(ro.q), 'answer preceding rebuttal should trigger r:order');
}

// 10. Qualifier check: hedged grounds with unhedged causal claim triggers q:over
{
  const hDraft = E.analyze('A rent cap causes tenant stability. Preliminary records suggest forced moves may have risen by 8% in 2021. Critics reply that supply may fall (Diamond, 2019). Permits stayed level.', {});
  const hs = hDraft.sents.map(s => s.text.trim());
  const lay = mk({g: [hs[1]], wt: 'Fewer forced moves mean a more stable tenancy.', r: [hs[2]], ra: {[hs[2]]: hs[3]}});
  const C = T.toulCheck(hDraft, lay, hs[0]);
  assert.ok(byId(C, 'q:over'), 'hedged grounds + unhedged causal claim should trigger q:over');
}

// 11. "I checked this" and writer reason settle open questions and appear in Copy the layout as text
{
  const bare = 'Tenants value predictable rent.';
  const lay = mk({g: [S[1], bare], wt: 'Fewer forced moves mean a more stable tenancy.', r: [S[3]], ra: {}});
  const C0 = T.toulCheck(A, lay, S[0]);
  assert.strictEqual(C0.open, 2, 'should start with two open cue questions (g:cue and r:ans)');
  const gKey = byId(C0, 'g:cue').key, rKey = byId(C0, 'r:ans').key;

  lay.chk[gKey] = 'I checked this';
  lay.chk[rKey] = 'Answered in Section 4 with the permit regression';
  const C1 = T.toulCheck(A, lay, S[0]);
  assert.strictEqual(C1.open, 0, 'both questions should be settled once checked');

  const txt = T.toulRecord(A, lay, S[0]);
  assert.ok(txt.includes('What the page’s cues saw:'), 'text export must include cue observations section');
  assert.ok(txt.includes('Writer’s response: I checked this'), 'text export must include "I checked this"');
  assert.ok(txt.includes('Writer’s response: Answered in Section 4 with the permit regression'), 'text export must include the writer’s reason');
}

// 12. Phrase-bank reason frames for an empty Warrant: dynamic only, tagged for giving reasons
{
  const fnBlk = ui.slice(ui.indexOf('function toulReasonFrames(){'), ui.indexOf('const toulS='));
  const tplBlk = ui.slice(ui.indexOf('function phrTpl('), ui.indexOf('function phrList('));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const tipA = s => ' data-tip="' + esc(s) + '"';
  const UEURL = 'https://www.uefap.org/', UEFAP = {cause: ['Reasons and explanations', 'writing-functions-16-reasons']};
  const PHR = {st: 'off', D: null, T: null, err: ''}, state = {tlPhrOpen: true}, store = {get: () => ''};
  const runFrames = new Function('PHR', 'state', 'store', 'UEURL', 'UEFAP', 'tipA', 'esc', 'phrLoad', tplBlk + '\n' + fnBlk + '\nreturn toulReasonFrames;')(PHR, state, store, UEURL, UEFAP, tipA, esc, () => {});

  const offHtml = runFrames();
  assert.ok(offHtml.includes('data-tlphr="1"') && !offHtml.includes('ph-row'), 'before loading, warrant helper offers load button without embedded phrases');

  PHR.D = JSON.parse(read('data/phrases/academic-phrases.json'));
  const tax = JSON.parse(read('data/taxonomy/uefap-functions.json'));
  PHR.T = {tag: tax.phrase_bank_tags};
  PHR.st = 'ready';
  const readyHtml = runFrames();
  assert.ok(readyHtml.includes('Sentence frames for giving reasons (28)'), 'loaded phrase bank should expose the 28 reason frames (categories 23 and 42)');
  assert.ok(readyHtml.includes('data-tlphuse="wt"'), 'each reason frame should have a Put in warrant button');
}

console.log('toulmin.test.js: clean diagram, missing warrant/rebuttal prompts + 28 reason frames, partial grounds count, wrong-topic grounds, reporting-verb trap, evidence-as-warrant, broken joins, circular warrant, rebuttal faults, qualifier mismatch, and tutor text record passed.');
