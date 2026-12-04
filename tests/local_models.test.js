// The stored models, and the question a slow device is asked.  Run:  node tests/local_models.test.js
// Removing touches only the files under this page's own model/ address; a slow device is asked, not left to stall; and
// neither changes a note.
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ui = read('src/ui.js'), body = read('src/body.html');

// 1. removal, run against a stand-in for the browser's storage: two caches, this page's files and another site's
const blk = ui.slice(ui.indexOf('const STORE={'), ui.indexOf('function storeHTML('));
function fakeCaches(files) {
  const store = {};
  for (const [name, url, size] of files) (store[name] = store[name] || new Map()).set(url, size);
  const resp = size => ({ headers: { get: k => (k === 'content-length' ? String(size) : null) }, clone: () => ({ blob: async () => ({ size }) }) });
  return {
    store,
    keys: async () => Object.keys(store),
    open: async n => ({
      keys: async () => [...store[n].keys()].map(url => ({ url })),
      match: async k => (store[n].has(k.url) ? resp(store[n].get(k.url)) : undefined),
      delete: async url => store[n].delete(url),
    }),
  };
}
const PAGE = 'https://benmarwick.github.io/topic-and-emphasis/';
const C = fakeCaches([
  ['transformers-cache', PAGE + 'model/all-MiniLM-L6-v2/onnx/model_quantized.onnx', 23e6],
  ['transformers-cache', PAGE + 'model/all-MiniLM-L6-v2/tokenizer.json', 7e5],
  ['transformers-cache', PAGE + 'model/nli-deberta-v3-xsmall/onnx/model_quantized.onnx', 95e6],
  ['transformers-cache', 'https://benmarwick.github.io/other-site/model/x.onnx', 5e6],
  ['other-cache', 'https://benmarwick.github.io/topic-and-emphasis/index.html', 1e5],
]);
const S = new Function('caches', 'location', 'state', 'renderDynamic', blk + '\nreturn {STORE,storeBase,storeScan,storeRemove};')(C, { href: PAGE + 'index.html#lens-guide' }, { lens: 'grid' }, () => {});
(async () => {
  assert.strictEqual(S.storeBase(), PAGE + 'model/');
  await S.storeScan();
  assert.strictEqual(S.STORE.list.length, 3, 'only the files under this page\'s model/ address are listed');
  assert.deepStrictEqual([...new Set(S.STORE.list.map(f => f.model))].sort(), ['all-MiniLM-L6-v2', 'nli-deberta-v3-xsmall']);
  await S.storeRemove();
  assert.match(S.STORE.msg, /^Removed 3 files, 118\.7 MB\./);
  assert.strictEqual(C.store['transformers-cache'].size, 1, 'another site\'s file in the same cache stays');
  assert.ok(C.store['transformers-cache'].has('https://benmarwick.github.io/other-site/model/x.onnx'));
  assert.strictEqual(C.store['other-cache'].size, 1, 'the page itself is not a model file and stays');
  await new Promise(r => setTimeout(r, 0));
  assert.strictEqual(S.STORE.list.length, 0, 'the list is read again after removing');

  // 2. a browser that hides its storage: the page says so and offers no button
  const H = new Function('caches', 'location', 'state', 'renderDynamic', blk + '\nreturn {STORE,storeScan};')(undefined, { href: PAGE }, { lens: 'grid' }, () => {});
  await H.storeScan();
  assert.strictEqual(H.STORE.list, null);

  // 3. the slow device: a working value of this page's own, said to be so, and a question rather than a stall
  assert.match(ui, /const MSLOW=30;/);
  assert.match(ui, /MSLOW is this page's own working value/);
  const guide = ui.slice(ui.indexOf("id=\"guide-models\""), ui.indexOf("id=\"guide-models\"") + 6000);
  assert.ok(/storeHTML\(\)/.test(guide), 'the storage panel sits in the Guide\'s section on the models');
  assert.ok(/more than '\+MSLOW\+' seconds, a working value of this page/.test(guide), 'the Guide gives the value from MSLOW, as the page\'s own');
  assert.match(ui, /function meanToggle\(\)\{MEAN\.slow=null;/, 'switching the model on or off clears the question');
  assert.match(ui, /if\(MEAN\.slow\)return head\.replace\('panel res mean','panel res mean askopen'\)/, 'the question opens its box');
  assert.match(ui, /p\.classList\.contains\('askopen'\)\)d\.open=true/);
  assert.match(ui, /if\(e&&e\.slow\)\{MEAN\.slow=e\.slow;renderDynamic\(\);return;\}/, 'a slow read stops and asks');

  // 4. every new control has a tooltip
  const slowHTML = ui.slice(ui.indexOf('function meanSlowHTML('), ui.indexOf('/* What this page keeps'));
  const storeH = ui.slice(ui.indexOf('function storeHTML('), ui.indexOf('function storeHTML(') + 3000);
  for (const src of [slowHTML, storeH]) {
    const btns = src.split('<button').slice(1);
    assert.ok(btns.length >= 1);
    for (const b of btns) assert.ok(/^[^>]*(data-tip|'\+tipA\()/.test(b), 'tooltip on <button' + b.slice(0, 60));
  }
  assert.ok(slowHTML.split('<button').length - 1 >= 2, 'two choices when slow');
  assert.ok(/data-storerm/.test(storeH), 'the remove button is in the panel');

  // 5. nothing here reaches the engine or the receipt
  const eng = read('src/engine.js');
  assert.ok(!/MSLOW|STORE\b|storeRemove/.test(eng));
  assert.match(body, /The stored models/);
  console.log('local models: ok');
})().catch(e => { console.error(e); process.exit(1); });
