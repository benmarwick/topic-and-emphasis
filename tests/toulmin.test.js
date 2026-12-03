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
  // since the author's decision of 2 December 2026, one grounds sentence with evidence is enough: no question, and the ok row counts them
  assert.ok(!byId(C, 'g:cue'), 'grounds with some evidence should not ask about evidence');
  const gk = byId(C, 'g:ok');
  assert.ok(gk && gk.kind === 'ok' && /^Two of your three grounds name a figure, a source or an observation/.test(gk.seen), 'the ok row says how many grounds carry evidence: ' + (gk && gk.seen));
  // grounds with no evidence at all still ask
  const none = T.toulCheck(A, mk({g: [bare, 'Rent matters a great deal to tenants.'], wt: 'Fewer forced moves mean a more stable tenancy.', r: [S[3]], ra: {[S[3]]: S[4]}}), S[0]);
  const gn = byId(none, 'g:cue');
  assert.ok(gn && gn.kind === 'ask', 'grounds with no evidence should ask');
  assert.strictEqual(gn.seen, 'None of your two grounds names a figure, a source or an observation.');
  assert.strictEqual(gn.q, 'What in them would a doubtful reader accept as evidence?');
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

// 7. Joins of the warrant: an observation that asks for no answer, and no longer a question.
//    Trial 11 found that a sound rule often shares no term with the finding it covers, so a missing term is not read as a fault.
{
  const layNoG = mk({g: [S[1]], wt: 'Stable tenancies improve neighbourhood schools.', r: [S[3]], ra: {[S[3]]: S[4]}});
  const C1 = T.toulCheck(A, layNoG, S[0]);
  const j1 = byId(C1, 'w:join');
  assert.ok(j1 && j1.kind === 'note' && j1.q === 'What in your grounds does this rule apply to?', 'a warrant without ground terms keeps the question about the grounds, as an observation');
  assert.ok(/shares no content term with your grounds\. That can happen in a sound layout\.$/.test(j1.seen), 'the observation says what it saw and that it can happen in a sound layout: ' + j1.seen);
  assert.ok(!byId(C1, 'w:ok') && !byId(C1, 'w:jg') && !byId(C1, 'w:jc'), 'the observation takes the place of the ok row, and the two old questions are gone');
  assert.strictEqual(C1.open, 0, 'an observation is not an open question, got: ' + JSON.stringify(C1.checks.filter(c => c.kind === 'ask')));
  assert.ok(!j1.why && !T.toulRecord(A, layNoG, S[0]).includes('Writer’s response'), 'an observation asks for no response in the text record');

  const layNoC = mk({g: [S[1]], wt: 'Forced moves increase commuter traffic.', r: [S[3]], ra: {[S[3]]: S[4]}});
  const C2 = T.toulCheck(A, layNoC, S[0]);
  const j2 = byId(C2, 'w:join');
  assert.ok(j2 && j2.kind === 'note' && /step to the claim unsaid/.test(j2.q) && /with your claim\./.test(j2.seen), 'a warrant without claim terms keeps the question about the step to the claim, as an observation');
  assert.strictEqual(C2.open, 0, 'an observation is not an open question');

  const layNone = mk({g: [S[1]], wt: 'Glaciers retreat in warm decades.', r: [S[3]], ra: {[S[3]]: S[4]}});
  const j3 = byId(T.toulCheck(A, layNone, S[0]), 'w:join');
  assert.ok(j3 && /with your grounds or your claim\./.test(j3.seen), 'a warrant that shares a term with neither is one observation, not two: ' + (j3 && j3.seen));

  // an evidence sentence placed as the warrant is still asked about, and draws no observation on its joins beside the question
  const layEv = mk({g: [S[1]], wt: 'Glaciers retreated by 12% in 2020 (Meier, 2022).', r: [S[3]], ra: {[S[3]]: S[4]}});
  const C4 = T.toulCheck(A, layEv, S[0]);
  assert.ok(byId(C4, 'w:evid') && !byId(C4, 'w:join'), 'one row for the warrant: the question about evidence');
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
  const W = 'Fewer forced moves mean a more stable tenancy.', own = t => T.toulCheck(A, mk({g: [S[1]], wt: W, rt: t, ra: {[T.TLRT]: S[4]}}), S[0]);
  const rr = byId(own('A rent cap protects tenant stability in cities.'), 'r:rest');
  assert.ok(rr && rr.kind === 'ask' && rr.q === 'Does the rebuttal name a condition under which the claim fails, or restate the claim?', 'claim restatement in rebuttal should trigger r:rest');
  assert.ok(/^Your rebuttal has no word of objection, doubt, exception or denial \(such as /.test(rr.seen), 'r:rest says what the cue did not see: ' + rr.seen);

  // a restatement in other words shares few terms with the claim (trial 11: 3 of 6 shared under half). The cue no longer compares terms.
  assert.ok(byId(own('Limits on what landlords charge keep renters in their homes for longer.'), 'r:rest'), 'a restatement in other words should trigger r:rest');
  // the claim itself placed as the rebuttal is asked about whatever words it has
  assert.strictEqual(byId(own(S[0]), 'r:rest').seen, 'Your rebuttal is the same sentence as your claim.');

  // real objections worded without the cue words of the first build (trial 11: 3 of 8 sound layouts drew a question)
  for (const t of ['It could be objected that most landlords would sell their flats.', 'A landlord might simply take the flat off the market.', 'One could say that tenants stay because they have nowhere else to go.',
    'Some economists argue that caps shrink the supply of rental housing.', 'Rents may already have been falling in those districts.', 'The cap does nothing for people who are looking for a flat.'])
    assert.ok(!byId(own(t), 'r:rest') && byId(own(t), 'r:ok'), 'a real objection should not be asked whether it restates the claim: ' + t);

  // CHOICE, pinned: a bare "if", "when" or "where" is not taken for an exception, because it can as well name a condition under which the claim holds.
  // A writer who answers "Under what condition does the claim fail?" with a bare condition is asked, and can settle it with one tap.
  const rb = byId(own('When rents are capped, tenants stay in their homes.'), 'r:rest');
  assert.ok(rb && /It gives a condition \(“when”\), and a condition can be one under which the claim holds\.$/.test(rb.seen), 'a bare condition is asked about, and the row names the word: ' + (rb && rb.seen));
  assert.ok(byId(own('When landlords can sell to owner-occupiers.'), 'r:rest'), 'a bare condition typed as a fragment is asked about too');
  assert.ok(!byId(own('Unless landlords can sell to owner-occupiers.'), 'r:rest') && !byId(own('Only where vacancy is low does a cap keep tenants in place.'), 'r:rest'), '“unless” and “only where” are words of exception');
  assert.ok(!byId(own('If landlords sell up, the cap protects nobody.'), 'r:rest'), 'a condition with a word of denial is not asked about');

  // LIMIT, pinned: an objection stated flatly, with no word of doubt, exception or denial, is asked about. The writer settles it with a reason or one tap.
  assert.ok(byId(own('Rents were already falling in those districts.'), 'r:rest'), 'known limit: a flat statement of another explanation is asked about');
  // LIMIT, pinned: a restatement hedged with a word of doubt passes the cue. The cue reads words, and "may" is one of its words.
  assert.ok(!byId(own('A rent cap may protect the stability of tenants.'), 'r:rest'), 'known limit: a hedged restatement is not asked about');

  // two rebuttals, one with a cue word and one without
  const C5 = T.toulCheck(A, mk({g: [S[1]], wt: W, r: [S[3]], rt: 'Tenants under a cap keep their homes.', ra: {[S[3]]: S[4], [T.TLRT]: S[4]}}), S[0]);
  assert.strictEqual(byId(C5, 'r:rest').seen, 'One of your two rebuttals has no word of objection, doubt, exception or denial (such as “critics”, “might”, “unless” or “not”).');
  assert.ok(!byId(C5, 'r:cue'), 'the second question about the wording of a rebuttal is folded into the first');

  const layUnans = mk({g: [S[1]], wt: W, r: [S[3]], ra: {}});
  const C2 = T.toulCheck(A, layUnans, S[0]);
  const ra = byId(C2, 'r:ans');
  assert.ok(ra && ra.q === 'Where do you answer this?', 'unanswered rebuttal must ask Where do you answer this?');

  const layOrder = mk({g: [S[1]], wt: W, r: [S[3]], ra: {[S[3]]: S[1]}});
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
  const lay = mk({g: [bare], wt: 'Fewer forced moves mean a more stable tenancy.', r: [S[3]], ra: {}});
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

// 13. Join of the backing: an observation that asks for no answer (trial 11: the backing of 5 of 8 sound layouts shared no term with the warrant)
{
  const lay = mk({g: [S[1]], wt: 'Fewer forced moves mean a more stable tenancy.', bt: 'Urban economists have documented this pattern in many cities (Glaeser, 2011).', r: [S[3]], ra: {[S[3]]: S[4]}});
  const C = T.toulCheck(A, lay, S[0]), bj = byId(C, 'b:join');
  assert.ok(bj && bj.kind === 'note' && bj.q === 'Does it back the warrant, or give another ground for the claim?', 'backing that shares no term with the warrant keeps its question, as an observation');
  assert.ok(/^One of one backing sentence names a source, theory or method\. Your backing shares no content term with your warrant\. That can happen in a sound layout\.$/.test(bj.seen), bj.seen);
  assert.ok(!byId(C, 'b:ok'), 'the observation takes the place of the ok row');
  assert.strictEqual(C.open, 0, 'an observation is not an open question');
  // how a row is drawn: an observation has a class of its own, so it is not drawn as a missing part or as a question
  assert.ok(ui.includes("c.kind==='note'?'note':'miss'") && read('src/head.html').includes('.tl-chk li.note{'), 'an observation row has its own class and style');
}

// 12. Phrase-bank reason frames for an empty Warrant: dynamic only, tagged for giving reasons
{
  const fnBlk = ui.slice(ui.indexOf('function toulReasonFrames(){'), ui.indexOf('const toulS='));
  const tplBlk = ui.slice(ui.indexOf('function phrTpl('), ui.indexOf('function phrList('));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const tipA = s => ' data-tip="' + esc(s) + '"';
  const UEURL = 'https://www.uefap.org/', UEFAP = {cause: ['Reasons and explanations', 'writing-functions-16-reasons']};
  const PHR = {st: 'off', D: null, T: null, err: ''}, state = {tlPhrOpen: true}, store = {get: () => ''};
  const runFrames = new Function('PHR', 'state', 'store', 'UEURL', 'UEFAP', 'tipA', 'esc', 'phrLoad', 'figN', tplBlk + '\n' + fnBlk + '\nreturn toulReasonFrames;')(PHR, state, store, UEURL, UEFAP, tipA, esc, () => {}, k => '(' + k + ')');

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

// 14. Guidance for the two common problems, a draft with no objection and an objection with no answer. It goes by what the writer placed and typed,
//     so it is no cue, and none of it is in the cue code that trial 12 tested.
{
  const cueBlk = ui.slice(ui.indexOf('/*TOULMIN-START*/'), ui.indexOf('/*TOULMIN-END*/'));
  assert.ok(!/toulFrames|toulAnsOpts|toulConCand|argObjObs|TLFR/.test(cueBlk), 'the guidance must stay outside the cue code');
  const fnBlk = ui.slice(ui.indexOf('function toulReasonFrames(){'), ui.indexOf('const toulS='));
  const tplBlk = ui.slice(ui.indexOf('function phrTpl('), ui.indexOf('function phrList('));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const tipA = s => ' data-tip="' + esc(s) + '"', cutT = (t, n) => t.length > n ? t.slice(0, n - 1) + '…' : t;
  const PHR = {st: 'off', D: null, T: null, err: ''}, state = {tlPhrOpen: true}, store = {get: () => ''};
  const G = new Function('PHR', 'state', 'store', 'UEURL', 'UEFAP', 'tipA', 'esc', 'phrLoad', 'cutT', 'figN', tplBlk + '\n' + fnBlk + '\nreturn {toulFrames,toulAnsOpts,toulConCand,TLFR,UEVAL};')(PHR, state, store, 'https://www.uefap.org/', {}, tipA, esc, () => {}, cutT, k => '(' + k + ')');
  const tipped = h => (h.match(/<(?:button|a|summary)\b[^>]*>/g) || []).every(t => / data-tip="[^"]+"/.test(t));

  // sentence frames for the Rebuttal box, as the Warrant box has
  const off = G.toulFrames('r');
  assert.ok(off.includes('Sentence frames for admitting a limitation:') && off.includes('data-tlphr="r"') && !off.includes('ph-row'), 'before loading, the rebuttal helper offers the load button and no frames');
  assert.ok(off.includes('href="https://www.uefap.org/writing-functions-12-evaluating/"') && off.includes('UEFAP: Evaluating other points of view'), 'the rebuttal helper links to UEFAP’s page that has wording for another reader’s view');
  PHR.D = JSON.parse(read('data/phrases/academic-phrases.json')); PHR.st = 'ready';
  const title = n => PHR.D.cats.find(c => c.n === n).title;
  assert.deepStrictEqual([41, 48, 43].map(title), ['Admitting limitations', 'Highlighting limitations (Conclusions section)', 'Minimizing undesired or unexpected results'], 'the phrase bank no longer has these three categories under these numbers');
  const r = G.toulFrames('r');
  assert.ok(r.includes('Sentence frames for admitting a limitation (22)') && (r.match(/data-tlphuse="rt"/g) || []).length === 22, 'the 22 frames of categories 41 and 48, each with a Put in rebuttal button');
  assert.ok(r.includes('For an objection in another reader’s voice:') && r.includes('writing-functions-12-evaluating'), 'the link for another reader’s voice stays once the frames are shown');
  const a = G.toulFrames('a');
  assert.ok(a.includes('Sentence frames for conceding a point and answering it (14)') && (a.match(/data-tlphcopy="1"/g) || []).length === 14, 'the 14 frames of category 43, each with a Copy button');
  assert.ok(!a.includes('data-tlphuse') && !a.includes('uefap'), 'a frame for the answer is copied and not placed, because the answer is a sentence of the draft');
  assert.ok(tipped(off) && tipped(r) && tipped(a), 'every control of the frame lists has a tooltip');
  // each list keeps its own open state: the warrant list being open does not open these two
  assert.ok(!/<details class="tl-phr" data-tlphk="[ra]" open/.test(r + a), 'a list opens only when the writer opens it');
  state.tlPhrOpenR = true; assert.ok(/data-tlphk="r" open/.test(G.toulFrames('r')) && !/data-tlphk="a" open/.test(G.toulFrames('a')));
  assert.ok(ui.includes("toulFrames('r')") && ui.includes("toulFrames('a')") && ui.includes("c('[data-tlphcopy]')") && ui.includes("[e.target.dataset.tlphk]||'tlPhrOpen'"), 'the frame lists are wired into the Rebuttal box, the click handler and the toggle listener');

  // the answer picker: the sentence after the rebuttal first, then every sentence
  const o3 = G.toulAnsOpts(A.sents, 3), groups = o3.split('<optgroup ');
  assert.ok(o3.startsWith('<option value="">Where does the draft answer it?…</option><optgroup label="The sentence after the rebuttal"><option value="4">5. '), 'the sentence after the rebuttal is the first one offered: ' + o3.slice(0, 160));
  assert.strictEqual(groups.length, 3); assert.strictEqual((groups[1].match(/<option /g) || []).length, 1); assert.ok(groups[2].startsWith('label="Every sentence">') && (groups[2].match(/<option /g) || []).length === A.sents.length);
  assert.ok(!o3.includes('value="3"></optgroup>') && groups[1].indexOf('value="3"') < 0, 'the rebuttal’s own sentence is not offered first');
  for (const ri of [null, A.sents.length - 1]) { const o = G.toulAnsOpts(A.sents, ri); assert.ok(!o.includes('<optgroup') && (o.match(/<option /g) || []).length === A.sents.length + 1, 'with no sentence after it, or a rebuttal in the writer’s words, the list is the plain one'); }
  assert.ok(ui.includes('toulAnsOpts(S,ri)'), 'the answer picker uses the ordered list');

  // the empty Rebuttal box points at a paragraph the writer placed on the Argument board as answering an objection
  const B = E.analyze('Rent caps keep tenants in place. Forced moves doubled after the cap was lifted.\n\nCritics reply that caps shrink supply. Permits stayed level in capped districts. The objection does not fit these records.', {}), bs = B.sents;
  const paras = B.paras.filter(p => p.ord != null && p.sents.length); assert.strictEqual(paras.length, 2);
  const c1 = G.toulConCand(B.paras, {[paras[1].ord]: 'con'}, bs, new Set());
  assert.deepStrictEqual(c1.map(x => [x.ord, x.sents.map(s2 => s2.i)]), [[paras[1].ord, paras[1].sents]], 'the sentences of the paragraph placed as answering an objection');
  assert.deepStrictEqual(G.toulConCand(B.paras, {[paras[1].ord]: 'con'}, bs, new Set([bs[paras[1].sents[0]].text.trim()]))[0].sents.map(s2 => s2.i), paras[1].sents.slice(1), 'a sentence already in the layout is not offered again');
  assert.deepStrictEqual(G.toulConCand(B.paras, {[paras[0].ord]: 'sup'}, bs, new Set()), [], 'no paragraph placed as answering an objection, nothing offered');
  assert.ok(ui.includes("(k==='r'&&!has?conC.slice(0,2)") && ui.includes('which you placed as answering an objection:'), 'the offer is made only while the Rebuttal box is empty');

  // the Argument board asks about objections once every paragraph is placed and none answers one
  const argObjObs = new Function(ui.slice(ui.indexOf('function argObjObs('), ui.indexOf('(RESB2.tracer=RESB2.tracer||[]).push((A,R)=>{const S=A.sents,ps=')) + '\nreturn argObjObs;')();
  const Q = ' What would a doubtful reader say, and where do you meet it?';
  assert.strictEqual(argObjObs({sup: 2, qual: 0, con: 0, bg: 1, none: 0}), 'No paragraph qualifies the claim or answers an objection.' + Q);
  assert.strictEqual(argObjObs({sup: 2, qual: 1, con: 0, bg: 0, none: 0}), 'No paragraph answers an objection.' + Q, 'a paragraph that qualifies the claim no longer hides the question');
  assert.strictEqual(argObjObs({sup: 2, qual: 0, con: 1, bg: 0, none: 0}), ''); assert.strictEqual(argObjObs({sup: 1, qual: 0, con: 0, bg: 0, none: 2}), '', 'not asked while a paragraph is still unplaced');
  assert.ok(ui.includes('{const o=argObjObs(cnt);if(o)obs.push(o);}'), 'the board uses the question');
}

// 14. A rebuttal far in meaning from the claim (the author's decision of 2 December 2026): an observation, only with the meaning model on
{
  const withMean = MEAN => new Function('E', 'MEAN', numBlk + '\n' + toulBlk + '\nreturn {toulCheck};')(E, MEAN);
  const lay = () => mk({g: [S[1]], wt: 'Fewer forced moves mean a more stable tenancy.', r: [S[3]], ra: {[S[3]]: S[4]}});
  const cs = v => A.sents.map((x, i) => i === 3 ? v : 0.5);
  const far = (MEAN) => withMean(MEAN).toulCheck(A, lay(), S[0]).checks.find(c => c.id === 'r:far');
  assert.ok(!byId(T.toulCheck(A, lay(), S[0]), 'r:far'), 'no observation without the meaning model');
  assert.ok(!far({on: false, dev: 'wasm', M: {cs: cs(0.1)}}), 'no observation with the meaning model off');
  const f = far({on: true, dev: 'wasm', M: {cs: cs(0.20)}});
  assert.ok(f && f.kind === 'note' && /below this page’s working line of 0\.24/.test(f.seen) && f.q === 'Does it object to this claim, or to another one?', 'a far rebuttal draws an observation: ' + (f && f.seen));
  assert.ok(!far({on: true, dev: 'wasm', M: {cs: cs(0.25)}}), 'at 0.25 the 8-bit line of 0.24 is not crossed');
  assert.ok(far({on: true, dev: 'webgpu', M: {cs: cs(0.25)}}), 'at 0.25 the 16-bit line of 0.26 is crossed');
  assert.strictEqual(withMean({on: true, dev: 'wasm', M: {cs: cs(0.20)}}).toulCheck(A, lay(), S[0]).open, 0, 'an observation is not an open question');
}

// 15. Trial 22: the write-up's table says what the results files of the third set say
{
  const doc = read('docs/trials/RESULTS.md'), J = f => JSON.parse(read('docs/trials/' + f));
  const r = J('results-toulmin-stage1-set3.json'), o = J('results-toulmin-stage1-set3-cues-of-trial-12.json'), q8 = J('results-toulmin-stage2-blind-set3.json').by_file.q8.idea_3;
  assert.strictEqual(r.the_cue_code_is_the_code_that_was_fixed, true, 'the cue code that ran is the code fixed before the set was written');
  const row = (lab, mark, x, y) => '| ' + lab + ' | ' + mark + ' | ' + x + ' | ' + y + ' |';
  const cell = (n, of, bold) => (bold ? '**' : '') + n + ' of ' + of + (bold ? '**' : '');
  assert.ok(doc.includes(row('Grounds that give no evidence, asked about it', 'at least 5 of 6', cell(r.by_kind.grounds_no_evidence.asked, 6), cell(o.by_kind.grounds_no_evidence.asked, 6))));
  assert.ok(doc.includes(row('Grounds that carry some evidence, asked about it', 'at most 3 of 34', cell(r.across_kinds.of_those_asked_about_evidence, 34, !r.each_mark_met.grounds_with_evidence_asked_about_evidence), cell(o.across_kinds.of_those_asked_about_evidence, 34))));
  assert.ok(doc.includes(row('Sound layouts that draw no question', 'at least 6 of 8', cell(r.by_kind.clean.with_no_question, 8), cell(o.by_kind.clean.with_no_question, 8))));
  assert.ok(doc.includes('| Far rebuttal, 8-bit file: real rebuttals flagged | at most 3 of 28 | ' + q8.real_rebuttals.flagged + ' of 28 |') && doc.includes('| Far rebuttal, 8-bit file: swapped rebuttals flagged | at least 37 of 40 | ' + q8.swapped_rebuttals.flagged + ' of 40 |'));
  assert.ok(q8.meets_every_mark_on_this_set, 'the far-rebuttal flag met its marks, as the write-up says');
}

// 16. Trial 23: a count or a share written in words is a figure, and an observation needs no number. A number word alone is not a count.
{
  const has = t => E.countSpans(t).map(([a, b]) => t.slice(a, b));
  for (const [t, want] of [['Of the twelve footbridges, nine swayed.', 'Of the twelve footbridges'], ['About two thirds admitted it.', 'two thirds'], ['They held four times as many fibres.', 'four times as'],
    ['One in five tenants moved.', 'One in five'], ['The figure rose to nine in every hundred.', 'nine in every hundred'], ['Patches had half as many bugs.', 'half as'], ['Two of the three outflows were clear.', 'Two of the three']])
    assert.ok(has(t).some(x => x.includes(want)), 'a count in words should be found: ' + t);
  for (const t of ['One objection is the cost of the scheme.', 'There are two sides to this question.', 'It is one of the most valuable records we have.'])
    assert.deepStrictEqual(has(t), [], 'a number word alone is not a count: ' + t);
  const cue = t => T.toulGroundCue(E.analyze(t, {}).sents[0]);
  assert.ok(cue('Of the twelve footbridges in a survey of complaints, nine had a low mass per metre.').fig, 'a count in words is a figure to the grounds cue');
  assert.ok(cue('In plots at the leading edge of the invasion, the forest floor still had a thick layer of leaf litter.').obs, 'an observation with no number is read');
  assert.ok(cue('Students with a mentor were more often still enrolled in spring than those without one.').obs, 'a comparison between groups is read as an observation');
  assert.ok(!cue('It is obvious that the artists took great pride in their work.').ok, 'an assertion with no evidence is still not read as evidence');
  assert.ok(!cue('Warm light is simply more inviting, and any good designer knows it.').ok, 'an opinion is still not read as evidence');
}

// 17. Trial 23: the write-up's table says what the results files of the fourth set say
{
  const doc = read('docs/trials/RESULTS.md'), J = f => JSON.parse(read('docs/trials/' + f));
  const r = J('results-toulmin-stage1-set4.json'), o = J('results-toulmin-stage1-set4-cues-of-0.52.0.json');
  assert.strictEqual(r.the_cue_code_is_the_code_that_was_fixed, true, 'the cue code that ran is the code fixed before the set was written');
  const row = (lab, mark, x, y) => '| ' + lab + ' | ' + mark + ' | ' + x + ' | ' + y + ' |';
  const cell = (n, of, bold) => (bold ? '**' : '') + n + ' of ' + of + (bold ? '**' : '');
  const sec = doc.slice(doc.indexOf('## 23.'), doc.indexOf('## Not run when the marks were set'));
  assert.ok(sec.includes(row('Grounds that give no evidence, asked about it', 'at least 5 of 6', cell(r.by_kind.grounds_no_evidence.asked, 6, !r.each_mark_met.grounds_no_evidence), cell(o.by_kind.grounds_no_evidence.asked, 6))));
  assert.ok(sec.includes(row('Grounds that carry some evidence, asked about it', 'at most 3 of 34', cell(r.across_kinds.of_those_asked_about_evidence, 34, !r.each_mark_met.grounds_with_evidence_asked_about_evidence), cell(o.across_kinds.of_those_asked_about_evidence, 34))));
  assert.ok(sec.includes(row('Sound layouts that draw no question', 'at least 6 of 8', cell(r.by_kind.clean.with_no_question, 8, !r.each_mark_met.sound_layouts_with_no_question), cell(o.by_kind.clean.with_no_question, 8))));
  assert.ok(sec.includes('| Questions asked in all | | ' + r.across_kinds.questions_in_all + ' | ' + o.across_kinds.questions_in_all + ' |'));
}

console.log('toulmin.test.js: clean diagram, missing warrant/rebuttal prompts + 28 reason frames, partial grounds count, wrong-topic grounds, reporting-verb trap, evidence-as-warrant, joins as observations, circular warrant, rebuttal faults and the pinned choices on conditions and hedges, qualifier mismatch, tutor text record, the guidance for a missing objection and a missing answer, and counts written in words passed.');
