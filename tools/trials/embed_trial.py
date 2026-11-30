#!/usr/bin/env python3
"""The experiment of docs/embedding-model-plan.md: another meaning model set beside the one the page ships, on the jobs the page
gives that model, each scored in a way that is free of the model's scale.

    python3 -m http.server 8768 &                      (from the top of the repository)
    python3 tools/trials/embed_trial.py --out docs/trials/results-embed-all-MiniLM-L6-v2.json            (the model as shipped)
    python3 tools/trials/embed_trial.py --model trial/NAME --pooling cls --out docs/trials/results-embed-NAME.json \\
        --baseline docs/trials/results-embed-all-MiniLM-L6-v2.json --serve yes

Needs Playwright with Chrome (CHROME=/path/to/chrome), and the model files in model/. The model is read by the page's own
library on WebAssembly with one thread, one text at a time, and takes the place of the page's own model before the meaning
model is switched on, as in run_trials.py. With no --model the page's own model is read as the page reads it, in batches of eight.
The two readings of one model differ a little, so the shipped model is run both ways, and a candidate is judged against
the reading that matches its own (--model all-MiniLM-L6-v2).

The nine sets, and the one count that each gives (docs/embedding-model-plan.md says where each comes from):
  1  twice     of the 8 closest pairs of a draft that are not neighbours, how many are planted restatements (two drafts: of 16)
  2  denial    of the 4 pairs of a statement and its denial, how many are among those 8 closest (two drafts: of 8; fewer is better)
  3  flow      unrelated openings seen as a fresh start, and front links seen as linked, by the page's own test (two sets of pairs)
  4  outline   paragraphs in which the sentence nearest the average of the others is the planted point (of 12)
  5  claim     claims whose two paragraphs are the two nearest of the 24 (of 8)
  6  source    sentences of a rewording whose nearest source sentence is the one they reword (of 80)
  7  rewrite   pairs in which the faithful rewording is closer to its source than the changed one (of 8)
  8  terms     of the 10 closest pairs of terms, how many are planted as two names for one thing
  9  people    rank correlation with closeness as five experts marked it (BIOSSES; read from --biosses, kept outside the repository)

--set tuning reads the cases for choosing a setting: the tuning draft for sets 1 and 2, the first set of pairs for set 3 and
the tuning paragraphs for set 4. --set heldout reads the others. With --baseline, each count is set against the shipped
model's and the marks of the plan are applied: no loss, and a gain.
"""
import argparse, hashlib, io, json, math, os, random, subprocess, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap = argparse.ArgumentParser()
ap.add_argument('--url', default='http://localhost:8768/index.html')
ap.add_argument('--model', default='', help='an embedding model in model/NAME; without it, the page\'s own model as shipped')
ap.add_argument('--dtype', default='q8'); ap.add_argument('--pooling', default='mean', help='mean, cls or last_token')
ap.add_argument('--output', default='', help='sentence_embedding: take that output of the model itself in place of pooling')
ap.add_argument('--prefix', default='', help='text put in front of every input; \\n in it is read as a new line')
ap.add_argument('--set', default='heldout', choices=['tuning', 'heldout']); ap.add_argument('--biosses', default='', help='the rows of BIOSSES as JSON, for set 9')
ap.add_argument('--baseline', default='', help='the results file of the shipped model read as this model is read, one text at a time, to apply the marks'); ap.add_argument('--baseline-as-the-page-reads-it', default='', help='the results file of the shipped model as the page reads it, in batches of eight, for a second comparison that is reported and not judged')
ap.add_argument('--again', default='', help='a results file of this script: read the counts from it, and only set them against the baselines again'); ap.add_argument('--serve', default='', help='yes or no: could the page serve this model itself? It decides how many sets a gain needs')
ap.add_argument('--licence', default=''); ap.add_argument('--source', default=''); ap.add_argument('--out', required=True)
a = ap.parse_args(); PREFIX = a.prefix.replace('\\n', '\n')
rd = lambda *f: json.load(io.open(os.path.join(ROOT, *f), encoding='utf-8'))
C, L, EC = rd('tools', 'trials', 'cases.json'), rd('tools', 'trials', 'llm_cases.json'), rd('tools', 'trials', 'embed_cases.json')

SWAP_JS = """async ([name, pool, dtype, prefix, output]) => { const T = await meanLib(); let one;
  if (output) { const tok = await T.AutoTokenizer.from_pretrained(name), model = await T.AutoModel.from_pretrained(name, { dtype, device: 'wasm' });
    one = async t => (await model(tok([prefix + t], { padding: true, truncation: true })))[output].normalize(2, -1); }
  else { const p = await T.pipeline('feature-extraction', name, { dtype, device: 'wasm' }); one = t => p(prefix + t, { pooling: pool, normalize: true }); }
  MEAN.pipe = async (t, o) => { const ts = Array.isArray(t) ? t : [t], rows = []; for (const x of ts) rows.push(Array.from((await one(x)).data));
    const d = rows[0].length, data = new Float32Array(rows.length * d); rows.forEach((r, i) => data.set(r, i * d)); return new T.Tensor('float32', data, [rows.length, d]); };
  MEAN.vec.clear(); return true; }"""
EMB_JS = "async (texts) => { await meanEmbed(texts.map(mkey)); return texts.map(t => Array.from(MEAN.vec.get(mkey(t)))); }"
TIME_JS = "async (texts) => { MEAN.vec.clear(); const t0 = performance.now(); await meanEmbed(texts.map(mkey)); return (performance.now() - t0) / 1000; }"

sents = lambda t: [s.strip() for s in t.replace('? ', '?|').replace('. ', '.|').split('|') if s.strip()]
def cos(u, v): return sum(x * y for x, y in zip(u, v))
def mean(vs): o = [sum(c) for c in zip(*vs)]; q = math.sqrt(sum(x * x for x in o)) or 1; return [x / q for x in o]
def ranks(xs):
    order = sorted(range(len(xs)), key=lambda i: xs[i]); r = [0.0] * len(xs); i = 0
    while i < len(order):
        j = i
        while j + 1 < len(order) and xs[order[j + 1]] == xs[order[i]]: j += 1
        for k in range(i, j + 1): r[order[k]] = (i + j) / 2 + 1
        i = j + 1
    return r
def spearman(x, y):
    a, b = ranks(x), ranks(y); ma, mb = sum(a) / len(a), sum(b) / len(b)
    return sum((p - ma) * (q - mb) for p, q in zip(a, b)) / math.sqrt(sum((p - ma) ** 2 for p in a) * sum((q - mb) ** 2 for q in b))

def against(S, file):
    """The marks of the plan: no loss, and a gain, against the shipped model's counts in another results file."""
    B = json.load(io.open(file, encoding='utf-8'))['sets']; cmp_ = {}; better = worse = 0
    for k in sorted(S):
        if k.startswith('9') or k not in B: continue
        d = S[k]['count'] - B[k]['count']; d = -d if S[k].get('fewer_is_better') else d; cmp_[k] = {'this': S[k]['count'], 'shipped': B[k]['count'], 'of': S[k]['of'], 'better_by': d}; better += d >= 2; worse += d < -1
    need = 3 if a.serve == 'yes' else 5; r9 = None
    if '9 people' in S and '9 people' in B:
        x, y, m = S['9 people']['closeness_of_each_pair'], B['9 people']['closeness_of_each_pair'], S['9 people']['marks']; r9 = round(S['9 people']['rank_correlation'] - B['9 people']['rank_correlation'], 3)
        rng = random.Random(20261129); ds = []
        for _ in range(2000):
            idx = [rng.randrange(len(m)) for _ in m]; ds.append(spearman([x[i] for i in idx], [m[i] for i in idx]) - spearman([y[i] for i in idx], [m[i] for i in idx]))
        ds.sort(); cmp_['9 people'] = {'this': S['9 people']['rank_correlation'], 'shipped': B['9 people']['rank_correlation'], 'higher_by': r9, 'middle_95_of_2000_resamples_of_the_pairs': [round(ds[50], 3), round(ds[1949], 3)]}
    return {'baseline': os.path.basename(file), 'by_set': cmp_, 'sets_better_by_two_or_more': better, 'sets_worse_by_more_than_one': worse, 'the_page_could_serve_it': a.serve == 'yes', 'sets_a_gain_needs': need,
            'no_loss': worse == 0 and (r9 is None or r9 >= 0), 'gain': better >= need and r9 is not None and r9 >= 0.03}

if a.again:
    OUT = json.load(io.open(a.again, encoding='utf-8'))
    for key, file in (('against_the_shipped_model', a.baseline), ('against_the_shipped_model_as_the_page_reads_it', a.baseline_as_the_page_reads_it)):
        OUT.pop(key, None)
        if file: OUT[key] = against(OUT['sets'], file)
    json.dump(OUT, io.open(a.out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False); j = OUT.get('against_the_shipped_model') or {}
    print(OUT['model']['name'], '|', {k: v.get('better_by', v.get('higher_by')) for k, v in (j.get('by_set') or {}).items()}, '| no loss', j.get('no_loss'), '| gain', j.get('gain')); raise SystemExit

def draft(d):
    """The 40 sentences of a draft in order, and which pairs of places are planted: the first of each pair in the first half, the second in the other half, moved on by seven so that no pair is of neighbours."""
    pairs = [(k, p) for k in ('restate', 'near', 'denial') for p in d[k]]; n = len(pairs); s = [None] * (2 * n); kind = {}
    for i, (k, p) in enumerate(pairs): j = n + (i + 7) % n; s[i], s[j] = p[0], p[1]; kind[(i, j)] = k
    return s, kind

OUT = {'note': 'The experiment of docs/embedding-model-plan.md, from tools/trials/embed_trial.py. Constructed cases, which can fail a model and cannot pass one, and one set marked by people. The seconds are one run on one computer.',
       'set': a.set, 'model': {'name': os.path.basename(a.model) if a.model else 'all-MiniLM-L6-v2', 'as_shipped': not a.model, 'dtype': a.dtype if a.model else 'q8', 'pooling': a.output or (a.pooling if a.model else 'mean'), 'prefix': PREFIX,
                               'licence': a.licence, 'source': a.source, 'read_by': 'Transformers.js on WebAssembly, one thread' + (', one text at a time' if a.model else ', as the page reads it')}}
folder = os.path.join(ROOT, 'model', a.model if a.model else 'all-MiniLM-L6-v2', 'onnx'); fn = {'q8': 'model_quantized.onnx', 'fp16': 'model_fp16.onnx', 'fp32': 'model.onnx', 'q4': 'model_q4.onnx'}[OUT['model']['dtype']]
files = [f for f in (os.path.join(folder, fn), os.path.join(folder, fn + '_data')) if os.path.exists(f)]; h = hashlib.sha256()
for f in files:
    with open(f, 'rb') as fh:
        for chunk in iter(lambda: fh.read(1 << 24), b''): h.update(chunk)
OUT['model'].update({'files': [os.path.basename(f) for f in files], 'bytes': sum(os.path.getsize(f) for f in files), 'sha256': h.hexdigest()})

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox'])
    pg = b.new_context(viewport={'width': 1320, 'height': 900}).new_page(); pg.goto(a.url); pg.wait_for_timeout(1200); t_load = time.time()
    if a.model: pg.evaluate(SWAP_JS, [a.model, a.pooling, a.dtype, PREFIX, a.output])
    # ---- set 3: the page's own picture of each second sentence, as in trial 1
    order = ['front', 'late', 'none']; first = True; flow = {}
    for name, cs in ([('link', C['link'])] if a.set == 'tuning' else [('link_heldout', C['link_heldout']), ('link_third', L['link_third'])]):
        paras, want = [], []
        for k, kind in enumerate(order):
            for c in cs: paras.append(c[0] + ' ' + c[1 + k]); want.append(kind)
        pg.evaluate("t=>{newDoc(t,false);run();}" if not first else "t=>{endTour();setSimple(false);newDoc(t,false);run();}", '\n\n'.join(paras)); pg.wait_for_timeout(600)
        if first: pg.evaluate("meanToggle()"); first = False
        for _ in range(900):
            pg.wait_for_timeout(1000)
            if pg.evaluate("MEAN.st==='ready'&&!!MEAN.M&&MEAN.M.V.length===state.A.sents.length"): break
        got = pg.evaluate("(()=>{const G=MEAN.M.gn;return {q:G.q,kinds:state.A.paras.filter(p=>p.ord!=null).map(p=>{const x=G.s[p.sents[1]];return x?x.kind:null})}})()")
        tab = {k: {} for k in order}
        for w, kind in zip(want, got['kinds']): tab[w][kind or 'none found'] = tab[w].get(kind or 'none found', 0) + 1
        meas = lambda d: sum(v for k, v in d.items() if k not in ('na', 'point', 'none found'))
        flow[name] = {'fresh_start_below': round(got['q'], 3), 'could_be_measured': {k: meas(tab[k]) for k in order}, 'unrelated_seen_as_a_fresh_start': tab['none'].get('cold', 0),
                      'front_links_seen_as_linked': sum(tab['front'].get(k, 0) for k in ('chain', 'same', 'both')), 'marks_by_kind': tab}
    OUT['seconds_to_load_and_read_the_pairs'] = round(time.time() - t_load, 1)
    emb = lambda texts: [v for i in range(0, len(texts), 60) for v in pg.evaluate(EMB_JS, texts[i:i + 60])]
    # ---- gate 2: the time to read 24 sentences and 200, with nothing kept from before
    clock = [s for d in [EC['twice_tuning']] + EC['twice'] for s in draft(d)[0]] + [s for c in L['point'] + L['point_tuning'] for s in c['sentences']]
    OUT['seconds'] = {'24_sentences': round(pg.evaluate(TIME_JS, clock[:24]), 2), '200_sentences': round(pg.evaluate(TIME_JS, clock[:200]), 2)}
    # ---- sets 1 and 2: the closest pairs of a draft that are not neighbours
    tw = []
    for d in ([EC['twice_tuning']] if a.set == 'tuning' else EC['twice']):
        s, kind = draft(d); V = emb(s); pr = sorted(((cos(V[i], V[j]), i, j) for i in range(len(s)) for j in range(i + 2, len(s))), reverse=True); top = [kind.get((i, j), 'other') for _, i, j in pr[:8]]
        rank = {k: sorted(1 + n for n, (_, i, j) in enumerate(pr) if kind.get((i, j)) == k) for k in ('restate', 'near', 'denial')}
        tw.append({'planted_among_the_8_closest': top.count('restate'), 'denials_among_the_8_closest': top.count('denial'), 'the_8_closest': top, 'places_of_the_planted_pairs': rank['restate'], 'places_of_the_denials': rank['denial'], 'places_of_the_near_pairs': rank['near'], 'pairs_ranked': len(pr)})
    S = {'1 twice': {'count': sum(t['planted_among_the_8_closest'] for t in tw), 'of': 8 * len(tw), 'drafts': tw}, '2 denial': {'count': sum(t['denials_among_the_8_closest'] for t in tw), 'of': 4 * len(tw), 'fewer_is_better': True}}
    S['3 flow'] = {'count': sum(f['unrelated_seen_as_a_fresh_start'] + f['front_links_seen_as_linked'] for f in flow.values()), 'of': sum(f['could_be_measured']['none'] + f['could_be_measured']['front'] for f in flow.values()), 'sets': flow}
    # ---- set 4: the sentence nearest the average of the others, which is the page's test in Reverse outline
    ps = L['point_tuning'] if a.set == 'tuning' else L['point']; hit = []
    for c in ps:
        V = emb(c['sentences']); loo = [cos(V[i], mean([v for j, v in enumerate(V) if j != i])) for i in range(len(V))]; hit.append(1 + max(range(len(V)), key=lambda i: loo[i]))
    S['4 outline'] = {'count': sum(h == c['point'] for h, c in zip(hit, ps)), 'of': len(ps), 'picked': hit, 'planted': [c['point'] for c in ps]}
    if a.set == 'heldout':
        # ---- set 5: the paragraphs nearest each claim
        claims = emb([c['claim'] for c in C['nli']]); paras = emb([c[k] for c in C['nli'] for k in ('sup', 'con', 'unr')]); n5 = 0; places = []
        for i, cv in enumerate(claims):
            o = sorted(range(len(paras)), key=lambda j: -cos(cv, paras[j])); own = sorted(o.index(3 * i + k) + 1 for k in (0, 1)); places.append(own); n5 += own == [1, 2]
        S['5 claim'] = {'count': n5, 'of': len(claims), 'places_of_its_two_paragraphs': places}
        # ---- sets 6 and 7: rewordings against their sources
        src = [sents(c['sup']) for c in C['nli']]; flat = [(i, k) for i, ss in enumerate(src) for k in range(len(ss))]; SV = emb([src[i][k] for i, k in flat]); n6 = {'faithful': 0, 'changed': 0}; tot = 0
        for i, r in enumerate(C['restate']):
            for which in ('faithful', 'changed'):
                ss = sents(r[which]); V = emb(ss)
                for k, v in enumerate(V): tot += 1; n6[which] += flat[max(range(len(flat)), key=lambda j: cos(v, SV[j]))] == (i, k)
        S['6 source'] = {'count': n6['faithful'] + n6['changed'], 'of': tot, 'by_kind': n6}
        P = emb([c['sup'] for c in C['nli']]); F = emb([r['faithful'] for r in C['restate']]); G = emb([r['changed'] for r in C['restate']]); gaps = [round(cos(P[i], F[i]) - cos(P[i], G[i]), 3) for i in range(len(P))]
        S['7 rewrite'] = {'count': sum(g > 0 for g in gaps), 'of': len(gaps), 'faithful_less_changed': gaps}
        # ---- set 8: the closest pairs of terms
        T = EC['terms']; terms = [x for k in ('same', 'near') for pr in T[k] for x in pr]; TV = emb(terms); planted = {frozenset(pr): k for k in ('same', 'near') for pr in T[k]}
        pr = sorted(((cos(TV[i], TV[j]), terms[i], terms[j]) for i in range(len(terms)) for j in range(i + 1, len(terms)) if terms[i][:4].lower() != terms[j][:4].lower()), reverse=True)
        top = [planted.get(frozenset((x, y)), 'other') for _, x, y in pr[:10]]
        S['8 terms'] = {'count': top.count('same'), 'of': 10, 'the_10_closest': top, 'near_pairs_among_them': top.count('near'), 'places_of_the_planted_pairs': sorted(1 + n for n, (_, x, y) in enumerate(pr) if planted.get(frozenset((x, y))) == 'same')}
        # ---- set 9: closeness as people marked it
        if a.biosses:
            rows = [r['row'] for r in json.load(io.open(a.biosses, encoding='utf-8'))['rows']]; A1 = emb([r['sentence1'] for r in rows]); A2 = emb([r['sentence2'] for r in rows]); cs = [round(cos(u, v), 4) for u, v in zip(A1, A2)]
            S['9 people'] = {'rank_correlation': round(spearman(cs, [r['score'] for r in rows]), 3), 'pairs': len(rows), 'set': 'BIOSSES', 'closeness_of_each_pair': cs, 'marks': [r['score'] for r in rows]}
    try:
        rss = [int(x.split()[0]) for x in subprocess.run(['ps', '-axo', 'rss,command'], capture_output=True, text=True).stdout.splitlines() if 'headless' in x and '--type=renderer' in x]; OUT['renderer_memory_mb_at_the_end'] = round(max(rss) / 1024) if rss else None
    except Exception: pass
    b.close()
OUT['sets'] = S

for key, file in (('against_the_shipped_model', a.baseline), ('against_the_shipped_model_as_the_page_reads_it', a.baseline_as_the_page_reads_it)):
    if file: OUT[key] = against(S, file)
os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
json.dump(OUT, io.open(a.out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print(OUT['model']['name'], '|', {k: (v.get('count'), v.get('of')) if 'count' in v else v.get('rank_correlation') for k, v in S.items()}, '| seconds', OUT['seconds'], '| MB', round(OUT['model']['bytes'] / 1e6, 1))
if a.baseline: print('   against the shipped model, read the same way:', {k: v.get('better_by', v.get('higher_by')) for k, v in OUT['against_the_shipped_model']['by_set'].items()}, '| no loss', OUT['against_the_shipped_model']['no_loss'], '| gain', OUT['against_the_shipped_model']['gain'])
print('wrote', a.out)
