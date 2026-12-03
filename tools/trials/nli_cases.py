#!/usr/bin/env python3
"""Trial 2, case by case: what an entailment model said of each paragraph, and how sure it was.

    python3 -m http.server 8767 &                      (from the top of the repository)
    python3 tools/trials/nli_cases.py --nli-model trial/NAME --nli-dtype q8,fp16,fp32 --out docs/trials/results-NAME-cases.json
    python3 tools/trials/nli_cases.py --nli-model trial/NAME --cases tools/trials/nli_cases_b.json --out docs/trials/results-NAME-cases-b.json
    python3 tools/trials/nli_cases.py --nli-model trial/NAME --cases tools/trials/nli_cases_b.json --pairs --out docs/trials/results-NAME-pairs.json

--cases reads another file built as tools/trials/cases.json is (its claims under "nli", its method text under "filler"):
Set B of docs/entailment-ettin-plan.md. --pairs reads that file's sentence pairs instead (Set C), each from the first
sentence to the second. For a set of claims, the counts also give how many contradicting inputs were read as support, and
whether the marks of that plan are met.

run_trials.py counts the right answers and keeps nothing else. This keeps the rest, for the write-up: the verdict on every
paragraph, the three probabilities behind it, and how many tokens the model read. It builds the pairs as run_trials.py does
(the same cases, the same split into sentences, the same text in front of a long section, the same batches of four) and counts
the rows again, so that tests/trials.test.js can check that the two agree. It changes nothing in the page.

Needs Playwright with Chrome (CHROME=/path/to/chrome), and the model files in model/.
"""
import argparse, io, json, os, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap = argparse.ArgumentParser()
ap.add_argument('--url', default='http://localhost:8767/index.html')
ap.add_argument('--nli-model', default='nli-deberta-v3-xsmall', help='a sequence-classification model in model/NAME')
ap.add_argument('--nli-dtype', default='q8', help='which ONNX files of that model to run, with commas between: q8, q4, fp16, fp32')
ap.add_argument('--cases', default=os.path.join('tools', 'trials', 'cases.json'), help='a file of claims built as cases.json is')
ap.add_argument('--pairs', action='store_true', help='read the sentence pairs of --cases (Set C) instead of its claims')
ap.add_argument('--out', required=True)
a = ap.parse_args()
C = json.load(io.open(os.path.join(ROOT, a.cases) if not os.path.isabs(a.cases) else a.cases, encoding='utf-8'))
MARKS = {'supports_at_least': 6, 'contradictions_at_least': 6, 'unrelated_at_least': 7, 'contradictions_read_as_support_at_most': 1}   # docs/entailment-ettin-plan.md, set by the author on 2 December 2026

# As in run_trials.py, with one more figure for each pair: the tokens of that pair alone, before the batch is padded.
NLI_JS = """async ([name, dtype, pairs]) => { const T = await meanLib(); window.__nli = window.__nli || {};
  if (!window.__nli[name]) window.__nli[name] = { tok: await T.AutoTokenizer.from_pretrained(name), model: await T.AutoModelForSequenceClassification.from_pretrained(name, { dtype, device: 'wasm' }) };
  const { tok, model } = window.__nli[name], lab = model.config.id2label, out = [];
  for (let i = 0; i < pairs.length; i += 4) { const b = pairs.slice(i, i + 4), inp = tok(b.map(p => p[0]), { text_pair: b.map(p => p[1]), padding: true, truncation: true }), o = await model(inp), L = o.logits, n = L.dims[1];
    b.forEach((p, r) => { const row = Array.from(L.data.subarray(r * n, (r + 1) * n)), mx = Math.max(...row), ex = row.map(v => Math.exp(v - mx)), s = ex.reduce((x, y) => x + y, 0), q = {}; ex.forEach((v, k) => { q[String(lab[k]).slice(0, 3).toLowerCase()] = v / s; });
      q.tokens = tok(p[0], { text_pair: p[1], truncation: true }).input_ids.dims[1]; out.push(q); }); }
  return out; }"""
# What the tokenizer and the config say about length, and whether a very long input is cut.
INFO_JS = """async (name) => { const T = await meanLib(), { tok, model } = window.__nli[name];
  return { transformers_js: T.env.version, threads: T.env.backends.onnx.wasm.numThreads, labels: Object.values(model.config.id2label), max_position_embeddings: model.config.max_position_embeddings,
           tokenizer_model_max_length: tok.model_max_length, tokens_read_of_6000_words: tok(Array(6000).fill('word').join(' '), { text_pair: 'x', truncation: true }).input_ids.dims[1] }; }"""

def best(q): return max(('ent', 'con', 'neu'), key=lambda k: q.get(k, 0))
def said(q): return dict({k: round(q[k], 3) for k in ('ent', 'con', 'neu')}, got=best(q), tokens=q['tokens'])
sents = lambda t: [s.strip() for s in t.replace('? ', '?|').replace('. ', '.|').split('|') if s.strip()]
WANT = {'sup': 'ent', 'con': 'con', 'unr': 'neu'}

whole, each, long_ = [], [], []
for c in ([] if a.pairs else C['nli']):
    for k in ('sup', 'con', 'unr'):
        whole.append([c[k], c['claim']]); each += [[s, c['claim']] for s in sents(c[k])]
        long_.append([C['filler'] * 2 + c[k], c['claim']])

OUT = {'note': 'Trial 2 case by case, from tools/trials/nli_cases.py. For each claim (numbered as in tools/trials/cases.json) and each kind of paragraph: the verdict wanted, the verdict given and its three '
               'probabilities, and the tokens read, for the paragraph whole, for the long section whole, and sentence by sentence. The seconds are one run on one computer and are not a benchmark.',
       'model': a.nli_model, 'cases': os.path.relpath(os.path.join(ROOT, a.cases) if not os.path.isabs(a.cases) else a.cases, ROOT), 'runs': {}}
if a.pairs: OUT['note'] = 'Set C of docs/entailment-ettin-plan.md, pair by pair, from tools/trials/nli_cases.py --pairs: each pair read from the first sentence to the second, the verdict wanted and the verdict given with its three probabilities.'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox'])
    for dtype in [d.strip() for d in a.nli_dtype.split(',') if d.strip()]:
        ctx = b.new_context(viewport={'width': 1320, 'height': 900}); pg = ctx.new_page()   # a fresh page for each file, so that none is read from the one before
        pg.goto(a.url); pg.wait_for_timeout(1200)
        if a.pairs:
            t0 = time.time(); Q = pg.evaluate(NLI_JS, [a.nli_model, dtype, [[x['a'], x['b']] for x in C['pairs']]]); t1 = time.time()
            OUT['tokenizer_and_config'] = pg.evaluate(INFO_JS, a.nli_model); ctx.close()
            rows = [dict(pair=n + 1, want=x['want'], **said(q)) for n, (x, q) in enumerate(zip(C['pairs'], Q))]
            OUT['runs'][dtype] = {'right': sum(r['got'] == r['want'] for r in rows), 'of': len(rows),
                                  'right_by_verdict': {w: sum(r['got'] == w for r in rows if r['want'] == w) for w in ('ent', 'con', 'neu')}, 'seconds': round(t1 - t0, 1), 'pairs': rows}
            print(dtype, OUT['runs'][dtype]['right'], 'of', len(rows)); continue
        t0 = time.time(); W = pg.evaluate(NLI_JS, [a.nli_model, dtype, whole]); t1 = time.time()
        Ea = pg.evaluate(NLI_JS, [a.nli_model, dtype, each]); t2 = time.time()
        Lg = pg.evaluate(NLI_JS, [a.nli_model, dtype, long_]); t3 = time.time()
        OUT['tokenizer_and_config'] = pg.evaluate(INFO_JS, a.nli_model); ctx.close()
        res = {m: {k: 0 for k in WANT} for m in ('whole_paragraph', 'sentence_by_sentence', 'long_section_whole')}; cases = []; i = j = 0
        for n, c in enumerate(C['nli']):
            for k in ('sup', 'con', 'unr'):
                m = len(sents(c[k])); qs = Ea[j:j + m]; j += m
                # sentence by sentence, as in run_trials.py: the strongest entailment or contradiction in any sentence decides; otherwise neither
                e, d = max(q['ent'] for q in qs), max(q['con'] for q in qs); agg = 'ent' if e >= .5 and e >= d else 'con' if d >= .5 else 'neu'
                res['whole_paragraph'][k] += best(W[i]) == WANT[k]; res['sentence_by_sentence'][k] += agg == WANT[k]; res['long_section_whole'][k] += best(Lg[i]) == WANT[k]
                cases.append({'claim': n + 1, 'kind': k, 'want': WANT[k], 'whole_paragraph': said(W[i]), 'long_section_whole': said(Lg[i]), 'sentence_by_sentence': {'got': agg, 'sentences': [said(q) for q in qs]}})
                i += 1
        as_support = {m: sum(1 for x in cases if x['kind'] == 'con' and x[m]['got'] == 'ent') for m in ('whole_paragraph', 'long_section_whole')}
        met = {m: res[m]['sup'] >= MARKS['supports_at_least'] and res[m]['con'] >= MARKS['contradictions_at_least'] and res[m]['unr'] >= MARKS['unrelated_at_least'] for m in ('whole_paragraph', 'long_section_whole')}
        OUT['runs'][dtype] = {'correct_of_' + str(len(C['nli'])): res, 'contradictions_read_as_support': dict(as_support, of=2 * len(C['nli'])),
                              'marks': dict(MARKS, met=all(met.values()) and sum(as_support.values()) <= MARKS['contradictions_read_as_support_at_most']),
                              'seconds': {'load_and_%d_whole_paragraphs' % len(whole): round(t1 - t0, 1), '%d_single_sentences' % len(each): round(t2 - t1, 1), '%d_long_sections' % len(long_): round(t3 - t2, 1)},
                              'cases': cases}
        print(dtype, json.dumps(res), json.dumps(OUT['runs'][dtype]['seconds']))
    b.close()
os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
json.dump(OUT, io.open(a.out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False); print('wrote', a.out)
