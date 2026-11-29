#!/usr/bin/env python3
"""Trials of the optional models, run in the page itself so that they test what a reader would get.

    python3 -m http.server 8767 &                      (from the top of the repository)
    python3 tools/trials/run_trials.py [--pubmed PATH/TO/PubMed_20k_RCT] [--nli-model NAME] [--out docs/trials/results.json]

Needs Playwright with Chrome (CHROME=/path/to/chrome), and the model files in model/.
  1  link     the mark "its link arrives after the verb" on constructed pairs (meaning model)
  2  nli      a claim against a whole paragraph, against each of its sentences, and against a paragraph whose deciding
              sentence lies past the model's 512-token window (entailment model). --nli-model runs the same cases with
              another sequence-classification model placed in model/NAME, such as a long-window one.
  3  moves    the label of a sentence in a structured abstract: the page's rules, the entailment model with no examples,
              and the meaning model with 20 examples of each label. Needs --pubmed (github.com/Franck-Dernoncourt/pubmed-rct);
              the sentences are read from that folder and are not kept.
"""
import argparse, io, json, os, subprocess, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap = argparse.ArgumentParser()
ap.add_argument('--url', default='http://localhost:8767/index.html')
ap.add_argument('--pubmed', default='')
ap.add_argument('--nli-model', default='nli-deberta-v3-xsmall', help='a sequence-classification model in model/NAME, for trials 2 and 3')
ap.add_argument('--nli-dtype', default='q8', help='which ONNX file of that model to load: q8, q4, fp16, fp32')
ap.add_argument('--embed-model', default='', help='an embedding model in model/NAME, in place of the one the page ships, for trials 1 and 3. It must work with the feature-extraction pipeline')
ap.add_argument('--embed-pooling', default='mean', help='mean or cls, as the embedding model was trained')
ap.add_argument('--embed-dtype', default='q8')
ap.add_argument('--out', default=os.path.join(ROOT, 'docs', 'trials', 'results.json'))
ap.add_argument('--n', type=int, default=60, help='sentences of each label in trial 3')
ap.add_argument('--margin', type=float, default=0.19, help='trial 1: how much closer than the opening the part after the verb must be')
ap.add_argument('--only', default='', help='link, nli or moves: run one trial and keep the other results in --out as they are')
a = ap.parse_args()
C = json.load(io.open(os.path.join(ROOT, 'tools', 'trials', 'cases.json'), encoding='utf-8'))
OUT = json.load(io.open(a.out, encoding='utf-8')) if a.only and os.path.exists(a.out) else {}
OUT['models'] = {'meaning': (a.embed_model + ' (' + a.embed_dtype + ', ' + a.embed_pooling + ' pooling)') if a.embed_model else 'all-MiniLM-L6-v2 (q8)', 'entailment': a.nli_model + ' (' + a.nli_dtype + ')'}

NLI_JS = """async ([name, pairs]) => { const NLI_DTYPE = "__DT__"; const T = await meanLib(); window.__nli = window.__nli || {};
  if (!window.__nli[name]) window.__nli[name] = { tok: await T.AutoTokenizer.from_pretrained(name), model: await T.AutoModelForSequenceClassification.from_pretrained(name, { dtype: NLI_DTYPE, device: 'wasm' }) };
  const { tok, model } = window.__nli[name], lab = model.config.id2label, out = [];
  for (let i = 0; i < pairs.length; i += 4) { const b = pairs.slice(i, i + 4), inp = tok(b.map(p => p[0]), { text_pair: b.map(p => p[1]), padding: true, truncation: true }), o = await model(inp), L = o.logits, n = L.dims[1];
    b.forEach((p, r) => { const row = Array.from(L.data.subarray(r * n, (r + 1) * n)), mx = Math.max(...row), ex = row.map(v => Math.exp(v - mx)), s = ex.reduce((x, y) => x + y, 0), q = {}; ex.forEach((v, k) => { q[String(lab[k]).slice(0, 3).toLowerCase()] = v / s; }); q.tokens = inp.input_ids.dims[1]; out.push(q); }); }
  return out; }"""
NLI_JS = NLI_JS.replace('__DT__', a.nli_dtype)
# Another embedding model takes the place of the page's own before the meaning model is switched on. The page then uses it for everything.
SWAP_JS = """async ([name, pool, dtype]) => { const T = await meanLib(), p = await T.pipeline('feature-extraction', name, { dtype, device: 'wasm' });
  MEAN.pipe = (t, o) => p(t, Object.assign({}, o, { pooling: pool })); MEAN.vec.clear(); return true; }"""
EMB_JS = "async (texts) => { await meanEmbed(texts.map(mkey)); return texts.map(t => Array.from(MEAN.vec.get(mkey(t)))); }"

def best(q): return max(('ent', 'con', 'neu'), key=lambda k: q.get(k, 0))
def cos(u, v): return sum(x * y for x, y in zip(u, v))

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox'])
    pg = b.new_context(viewport={'width': 1320, 'height': 900}).new_page()
    pg.goto(a.url); pg.wait_for_timeout(1200)
    if a.embed_model: pg.evaluate(SWAP_JS, [a.embed_model, a.embed_pooling, a.embed_dtype])

    # ---- 1 the link that arrives after the verb: the pairs the margin was set on, then pairs written afterwards
    order = ['front', 'late', 'none']; linked = lambda d: sum(d.get(k, 0) for k in ('chain', 'same', 'both')); first = True
    for name in (['link', 'link_heldout'] if a.only in ('', 'link') else []):
        paras, want = [], []
        for k, kind in enumerate(order):
            for c in C[name]: paras.append(c[0] + ' ' + c[1 + k]); want.append(kind)
        pg.evaluate("t=>{newDoc(t,false);run();}" if not first else "t=>{endTour();setSimple(false);newDoc(t,false);run();}", '\n\n'.join(paras)); pg.wait_for_timeout(600)
        if first: pg.evaluate("meanToggle()"); first = False
        for _ in range(180):
            pg.wait_for_timeout(1000)
            if pg.evaluate("MEAN.st==='ready'&&!!MEAN.M&&MEAN.M.V.length===state.A.sents.length"): break
        got = pg.evaluate("(()=>{const G=MEAN.M.gn;return {q:G.q,q2:G.q2,kinds:state.A.paras.filter(p=>p.ord!=null).map(p=>{const x=G.s[p.sents[1]];return x?{kind:x.kind,ts:x.ts,tt:x.tt,ls:x.ls}:null})}})()")
        tab = {k: {} for k in order}
        for w, g in zip(want, got['kinds']):
            kind = g['kind'] if g else 'none found'
            # the rule on trial: what follows the verb is close to the sentence before, and closer than the opening by the margin
            if g and g.get('ls') is not None and kind not in ('na', 'point') and g['ls'] >= got['q2'] and g['ls'] - max(g['ts'], g['tt']) >= a.margin: kind = 'late'
            tab[w][kind] = tab[w].get(kind, 0) + 1
        meas = lambda d: sum(v for k, v in d.items() if k not in ('na', 'point', 'none found'))
        OUT[name] = {'pairs_of_each_kind': len(C[name]), 'margin': a.margin, 'fresh_start_below': round(got['q'], 3), 'late_link_at_or_above': round(got['q2'], 3), 'marks_by_kind': tab,
                     'could_be_measured': {k: meas(tab[k]) for k in order},
                     'late_marked_late': tab['late'].get('late', 0), 'front_marked_late': tab['front'].get('late', 0), 'unrelated_marked_late': tab['none'].get('late', 0),
                     'front_marked_as_opening_on_the_last_sentence': linked(tab['front']), 'unrelated_marked_as_a_fresh_start': tab['none'].get('cold', 0), 'unrelated_marked_as_linked': linked(tab['none'])}
        print('1', name, json.dumps(OUT[name]))

    # ---- 2 a claim against a paragraph
    if a.only in ('', 'nli'):
        sents = lambda t: [s.strip() for s in t.replace('? ', '?|').replace('. ', '.|').split('|') if s.strip()]
        whole, each, long_ = [], [], []
        for c in C['nli']:
            for k in ('sup', 'con', 'unr'):
                whole.append([c[k], c['claim']]); each += [[s, c['claim']] for s in sents(c[k])]
                long_.append([C['filler'] * 2 + c[k], c['claim']])
        W = pg.evaluate(NLI_JS, [a.nli_model, whole]); Ea = pg.evaluate(NLI_JS, [a.nli_model, each]); Lg = pg.evaluate(NLI_JS, [a.nli_model, long_])
        WANT = {'sup': 'ent', 'con': 'con', 'unr': 'neu'}; res = {m: {k: 0 for k in WANT} for m in ('whole_paragraph', 'sentence_by_sentence', 'long_section_whole', 'long_section_sentence_by_sentence')}; i = j = 0
        for c in C['nli']:
            for k in ('sup', 'con', 'unr'):
                n = len(sents(c[k])); qs = Ea[j:j + n]; j += n
                # sentence by sentence: the strongest entailment or contradiction in any sentence decides; otherwise neither
                e, d = max(q['ent'] for q in qs), max(q['con'] for q in qs); agg = 'ent' if e >= .5 and e >= d else 'con' if d >= .5 else 'neu'
                res['whole_paragraph'][k] += best(W[i]) == WANT[k]; res['sentence_by_sentence'][k] += agg == WANT[k]
                res['long_section_whole'][k] += best(Lg[i]) == WANT[k]; res['long_section_sentence_by_sentence'][k] += agg == WANT[k]   # the filler sentences bear on no claim, so they leave the decision as it was
                i += 1
        OUT['nli'] = {'model': a.nli_model, 'claims': len(C['nli']), 'correct_of_' + str(len(C['nli'])): res, 'tokens_whole_paragraph_max': max(q['tokens'] for q in W), 'tokens_long_section': max(q['tokens'] for q in Lg),
                      'words_long_section': len((C['filler'] * 2 + C['nli'][0]['sup']).split())}
        print('2 nli', json.dumps(OUT['nli']))

    # ---- 3 the label of a sentence in a structured abstract
    if a.pubmed and a.only in ('', 'moves'):
        LAB = ['BACKGROUND', 'OBJECTIVE', 'METHODS', 'RESULTS', 'CONCLUSIONS']
        def read(f, per, skip=0):
            by = {l: [] for l in LAB}
            for n, line in enumerate(io.open(os.path.join(a.pubmed, f), encoding='utf-8')):
                if '\t' not in line: continue
                l, t = line.rstrip('\n').split('\t', 1)
                if l in by and len(t.split()) >= 8 and n % 7 == skip: by[l].append(t)
            return [(l, t) for l in LAB for t in by[l][:per]]
        test, shots = read('test.txt', a.n), read('dev.txt', 20, 3)
        # (a) the page's own rules, each sentence read alone
        js = ("const fs=require('fs'),p=require('path'),R=%s,rd=f=>fs.readFileSync(p.join(R,f),'utf8'),j=f=>JSON.stringify(rd(f).split(/\\s+/).join(' '));"
              "const E=new Function('const NGSL_RAW='+j('src/ngsl.txt')+';const NAWL_RAW='+j('src/nawl.txt')+';'+rd('src/engine.js')+';return E;')();"
              "const T=JSON.parse(fs.readFileSync(0,'utf8'));console.log(JSON.stringify(T.map(t=>{const s=E.analyze(t,{}).sents[0];return s?s.move||null:null;})));") % json.dumps(ROOT)
        mv = json.loads(subprocess.run(['node', '-e', js], input=json.dumps([t for _, t in test]), capture_output=True, text=True, check=True).stdout)
        MAP = {'context': 'BACKGROUND', 'gap': 'BACKGROUND', 'aim': 'OBJECTIVE', 'method': 'METHODS', 'result': 'RESULTS', 'interp': 'CONCLUSIONS', 'limit': 'CONCLUSIONS', 'impl': 'CONCLUSIONS'}
        said = [m for m in mv if m]; right = sum(1 for (l, _), m in zip(test, mv) if m and MAP.get(m) == l)
        # (b) the entailment model with no examples
        HYP = {'BACKGROUND': 'This sentence gives background, or says what is already known.', 'OBJECTIVE': 'This sentence states the aim of the study.', 'METHODS': 'This sentence describes how the study was done.',
               'RESULTS': 'This sentence reports a result of the study.', 'CONCLUSIONS': 'This sentence states a conclusion, or what the results mean.'}
        Q = pg.evaluate(NLI_JS, [a.nli_model, [[t, HYP[l]] for _, t in test for l in LAB]])
        zs = sum(1 for n, (l, _) in enumerate(test) if LAB[max(range(5), key=lambda k: Q[5 * n + k]['ent'])] == l)
        # (c) the meaning model with 20 examples of each label: the nearest mean vector
        V = pg.evaluate(EMB_JS, [t for _, t in shots] + [t for _, t in test]); VS, VT = V[:len(shots)], V[len(shots):]
        cen = {l: [sum(c) / 20 for c in zip(*[v for (sl, _), v in zip(shots, VS) if sl == l])] for l in LAB}
        fs = sum(1 for (l, _), v in zip(test, VT) if max(LAB, key=lambda k: cos(v, cen[k])) == l)
        OUT['moves'] = {'sentences': len(test), 'of_each_label': a.n, 'chance': 0.2, 'rules_gave_a_label_to': len(said), 'rules_right_when_they_gave_one': round(right / max(1, len(said)), 3), 'rules_right_of_all': round(right / len(test), 3),
                        'entailment_model_no_examples': round(zs / len(test), 3), 'meaning_model_20_examples_each': round(fs / len(test), 3)}
        print('3 moves', json.dumps(OUT['moves']))
    b.close()
os.makedirs(os.path.dirname(a.out), exist_ok=True)
json.dump(OUT, io.open(a.out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False); print('wrote', a.out)
