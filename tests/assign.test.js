// Assignment links and the record to hand in.  Run:  node tests/assign.test.js
// The link carries plain text only, cut to length; the page shows it escaped, keeps it in this browser, and changes no note.
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ui = read('src/ui.js'), body = read('src/body.html');
const blk = ui.slice(ui.indexOf('const ASGMAX='), ui.indexOf('function asgLoad(')) + ui.slice(ui.indexOf('function asgLink('), ui.indexOf('function asgBar('));
const A = new Function(blk + '\nreturn {ASGMAX,asgClean,asgParse,asgLink,asgSep};')();

// 1. a link is read: name, what to do, and the stages, with anything else in the stages left out
let a = A.asgParse('?task=Lab%20report%202&ask=Revise%20the%20discussion.&stages=41x29');
assert.deepStrictEqual(a, { task: 'Lab report 2', ask: 'Revise the discussion.', stages: [1, 2, 4] });
// 2. no name, no assignment
assert.strictEqual(A.asgParse('?ask=Revise&stages=12'), null);
assert.strictEqual(A.asgParse(''), null);
// 3. text is cut to length, and line breaks and control characters become spaces
a = A.asgParse('?task=' + encodeURIComponent('x'.repeat(200)) + '&ask=' + encodeURIComponent('one\ntwo\u0007three ' + 'y'.repeat(400)));
assert.strictEqual(a.task.length, A.ASGMAX.task);
assert.ok(a.ask.startsWith('one two three') && a.ask.length === A.ASGMAX.ask);
// 4. the builder's link reads back to what was typed, and opens only at a link the page knows
const base = 'https://example.org/topic-and-emphasis/';
const L = A.asgLink(base, { task: 'Essay 1: draft', ask: 'Work on step 1 & 2.', stages: [2, 1, 2], open: '#step1' });
assert.ok(L.startsWith(base + '?') && L.endsWith('#step1'));
assert.deepStrictEqual(A.asgParse(L.slice(L.indexOf('?'), L.indexOf('#'))), { task: 'Essay 1: draft', ask: 'Work on step 1 & 2.', stages: [1, 2] });
assert.ok(!A.asgLink(base, { task: 'x', open: '#lens-old-new"><script>' }).includes('script'), 'an unknown opening is dropped');
assert.strictEqual(A.asgLink(base, { task: '  ' }), '', 'no name, no link');
for (const h of ['#simple', '#step2', '#stage3', '#tutorial']) assert.ok(A.asgLink(base, { task: 'x', open: h }).endsWith(h));
assert.strictEqual(A.asgSep('Essay 1.'), ' ');
assert.strictEqual(A.asgSep('Essay 1'), '. ');
// 5. the banner and the record escape what the link says
const bar = ui.slice(ui.indexOf('function asgBar('), ui.indexOf('function asgRender('));
assert.ok(bar.includes('esc(a.task)') && bar.includes('esc(a.ask)'), 'the banner must escape the assignment text');
const memo = ui.slice(ui.indexOf('function memoBody('), ui.indexOf('function portfolioHTML('));
assert.ok(memo.includes('esc(D.assignment.name)') && memo.includes('esc(D.assignment.what_to_do)'), 'the record must escape the assignment text');
// 6. the record carries the assignment, and says which stages asked for were reviewed
const pf = ui.slice(ui.indexOf('function portfolio('), ui.indexOf('const MEMOCSS='));
assert.ok(pf.includes("'## Assignment'") && pf.includes('assignment:asg') && pf.includes('stages_asked'));
// 7. every control of the banner and the builder has a tooltip, and every field a label
const bld = ui.slice(ui.indexOf('function asgBuilderHTML('), ui.indexOf('function asgBuild('));
for (const tag of (bar + bld).match(/<(button|input|select|textarea)\b[^>]*>/g)) assert.ok(/data-tip=|tipA\(/.test(tag) || /type="checkbox"/.test(tag), 'a control has no tooltip: ' + tag.slice(0, 80));
assert.ok(/\[1,2,3,4\]\.map\(i=>'<label data-tip="[^"]+"><input type="checkbox" data-asgs=/.test(bld), 'each of the four stage boxes sits in a label with a tooltip');
for (const id of ['asgT', 'asgA', 'asgO', 'asgL']) assert.ok(bld.includes('for="' + id + '"') && bld.includes('id="' + id + '"'), 'no label for #' + id);
// 8. the page has the box, the Guide has the builder and the stage links, and erasing the draft erases the assignment
assert.ok(body.includes('<div id="assignBox"></div>'));
const teach = ui.slice(ui.indexOf('function teachHTML('), ui.indexOf('function reorderText('));
assert.ok(teach.includes('asgBuilderHTML()') && teach.includes("lk('#stage1'"));
assert.ok(/\/\^#stage\(\[1-4\]\)\$\//.test(ui.slice(ui.indexOf('function hashGo('), ui.indexOf('function hashDeep('))), 'hashGo opens #stage1 to #stage4');
assert.ok(ui.includes("'ts.toul','ts.assign']"), 'erasing the draft erases the assignment');
// 9. the assignment is read before the first-visit tour, and arriving by an assignment link does not start the tour by itself
{ const i = ui.indexOf('  asgLoad();'), j = ui.indexOf("!store.get('ts.tour')&&!state.asgNew&&");
  assert.ok(i > 0 && j > i, 'asgLoad runs before the tour decision, which skips the tour for a new assignment'); }
// 9. the assignment code touches no note
assert.ok(!/findings\.push|dismissed\[|state\.dismissed=/.test(blk + bar + ui.slice(ui.indexOf('function asgHandIn('), ui.indexOf('const ASGOPEN='))), 'the assignment code must not create or change a note');
console.log('assign.test.js: links read and built, text cut and escaped, stages, the record, tooltips and labels, stage links, erase, and no note touched passed.');
