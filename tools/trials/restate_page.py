#!/usr/bin/env python3
"""Trial 6 in the page: LettuceDetect, exported to ONNX, on the restatements of tools/trials/restate_trial.py.

    python3 -m http.server 8767 &                      (from the top of the repository)
    python3 tools/trials/restate_page.py --model trial/NAME --dtype q8,fp16,fp32 --reference docs/trials/results-NAME.json --out docs/trials/results-NAME-page.json

The model is published as PyTorch weights, so its ONNX files have to be made first and put in model/trial/NAME/onnx/ (model.onnx,
model_fp16.onnx, model_quantized.onnx). This script then reads the same 48 restatements in the page's own library, on WebAssembly
with one thread, as the page would. The input is built as the lettucedetect package builds it when there is no question. A
restatement is flagged when some token of it is more likely than not to be unsupported. --reference is the results file of
restate_trial.py, to count how often the page gives the flag that PyTorch gave.
"""
import argparse, io, json, os, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap = argparse.ArgumentParser()
ap.add_argument('--url', default='http://localhost:8767/index.html')
ap.add_argument('--model', required=True, help='a token-classification model in model/NAME, with ONNX files')
ap.add_argument('--dtype', default='q8', help='which ONNX files to run, with commas between: q8, fp16, fp32')
ap.add_argument('--reference', default='', help='the results file of restate_trial.py for the same model')
ap.add_argument('--out', required=True)
a = ap.parse_args()
C = json.load(io.open(os.path.join(ROOT, 'tools', 'trials', 'cases.json'), encoding='utf-8')); N = len(C['nli'])
REF = json.load(io.open(a.reference, encoding='utf-8')) if a.reference else None

def sent_spans(t):
    out, i = [], 0
    for s in [s.strip() for s in t.replace('? ', '?|').replace('. ', '.|').split('|') if s.strip()]:
        j = t.index(s, i); out.append((j, j + len(s))); i = j + len(s)
    return out
SETS = {'as_written': [(c['sup'], c['con'], c['sup']) for c in C['nli']], 'reversed': [(c['con'], c['sup'], c['con']) for c in C['nli']],
        'reworded': [(c['sup'], r['changed'], r['faithful']) for c, r in zip(C['nli'], C['restate'])]}
PAIRS = [(name, n + 1, kind, 'Summarize the following text:\npassage 1: %s\noutput:' % src, ans) for name, tr in SETS.items() for n, (src, ch, fa) in enumerate(tr) for kind, ans in (('changed', ch), ('faithful', fa))]

# For each pair: the probability that each token of the answer is unsupported, and how far into the answer each token ends.
JS = """async ([name, dtype, pairs]) => { const T = await meanLib(); window.__tc = window.__tc || {};
  if (!window.__tc[dtype]) window.__tc[dtype] = { tok: await T.AutoTokenizer.from_pretrained(name), model: await T.AutoModelForTokenClassification.from_pretrained(name, { dtype, device: 'wasm' }) };
  const { tok, model } = window.__tc[dtype], out = [];
  for (const [prompt, answer] of pairs) { const inp = tok(prompt, { text_pair: answer, truncation: true }), ids = Array.from(inp.input_ids.data).map(Number), n = ids.length;
    const na = tok(answer, { add_special_tokens: false }).input_ids.dims[1], start = n - na - 1, t0 = performance.now(), L = (await model(inp)).logits, ms = performance.now() - t0, d = L.data, toks = [];
    for (let i = start; i < n - 1; i++) { const x = d[i * 2], y = d[i * 2 + 1], p = 1 / (1 + Math.exp(x - y)); toks.push({ p, end: tok.decode(ids.slice(start, i + 1)).length }); }
    out.push({ tokens: n, ms, toks }); }
  return out; }"""

OUT = {'note': 'Trial 6 in the page, from tools/trials/restate_page.py: LettuceDetect as ONNX files made for this trial, read by the page\'s library on WebAssembly with one thread. '
               'The seconds are one run on one computer.', 'model': a.model, 'pass_mark': {'changed_flagged_at_least': 6, 'faithful_flagged_at_most': 1, 'of': N, 'judged_on': 'as_written'}, 'runs': {}}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox'])
    for dtype in [d.strip() for d in a.dtype.split(',') if d.strip()]:
        ctx = b.new_context(); pg = ctx.new_page(); pg.goto(a.url); pg.wait_for_timeout(1200)
        t0 = time.time(); R = pg.evaluate(JS, [a.model, dtype, [[pr, an] for _, _, _, pr, an in PAIRS]]); wall = time.time() - t0; ctx.close()
        sets = {name: {'changed_flagged': 0, 'changed_flagged_on_the_change': 0, 'changed_with_a_span_elsewhere': 0, 'faithful_flagged': 0, 'of': N, 'cases': []} for name in SETS}; same = 0
        for (name, n, kind, _, ans), r in zip(PAIRS, R):
            last2 = sent_spans(ans)[-2:]; cut = last2[0][0]; hot = [(t['end'], t['p']) for t in r['toks'] if t['p'] >= .5]
            on = sum(1 for e, _ in hot if e > cut); flagged = bool(hot); S = sets[name]
            if kind == 'changed': S['changed_flagged'] += flagged; S['changed_flagged_on_the_change'] += on > 0; S['changed_with_a_span_elsewhere'] += len(hot) - on > 0
            else: S['faithful_flagged'] += flagged
            S['cases'].append({'claim': n, 'kind': kind, 'flagged': flagged, 'tokens_marked': len(hot), 'of_them_in_the_last_two_sentences': on, 'highest_probability_of_any_token': round(max(t['p'] for t in r['toks']), 3)})
            if REF: same += flagged == next(c for c in REF['sets'][name]['cases'] if c['claim'] == n)[kind]['flagged']
        J = sets['as_written']
        OUT['runs'][dtype] = {'sets': sets, 'passes': J['changed_flagged'] >= 6 and J['faithful_flagged'] <= 1, 'same_flag_as_pytorch': {'same': same, 'of': len(PAIRS)} if REF else None,
                              'seconds': {'load_and_%d_restatements' % len(PAIRS): round(wall, 1), 'each_restatement_median': round(sorted(r['ms'] for r in R)[len(R) // 2] / 1000, 2)}, 'tokens_largest': max(r['tokens'] for r in R)}
        print(dtype, json.dumps({k: {x: y for x, y in v.items() if x != 'cases'} for k, v in sets.items()}), 'passes', OUT['runs'][dtype]['passes'], 'same as PyTorch', OUT['runs'][dtype]['same_flag_as_pytorch'], OUT['runs'][dtype]['seconds'])
    b.close()
os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
json.dump(OUT, io.open(a.out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False); print('wrote', a.out)
