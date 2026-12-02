#!/usr/bin/env python3
"""Read joins as the page does, with a meaning model, for the link model's tests (docs/link-model-plan.md).

    python3 tools/trials/link_trial.py --set selfcheck --model sentence-transformers/all-MiniLM-L6-v2
    python3 tools/trials/link_trial.py --set parity    --model sentence-transformers/all-MiniLM-L6-v2
    python3 tools/trials/link_trial.py --set dev       --model PATH --gum model/trial/gum [--genres all]
    python3 tools/trials/link_trial.py --set h1        --model PATH --gum model/trial/gum --out docs/trials/results-link-NAME-h1.json
    python3 tools/trials/link_trial.py --set h2        --model PATH --gum model/trial/gum --out docs/trials/results-link-NAME-h2.json
    python3 tools/trials/link_trial.py --marks docs/trials/results-link-START-h1.json docs/trials/results-link-NAME-h1.json

The page's rule, copied from src/ui.js ("given and new, by meaning"). Each sentence that has an opening (the words before
its main verb) and a close (the verb and what follows, at least two words) is read; a sentence without both is "na", and a sentence whose opening has no content word is
"point". The line for a fresh start is taken from the draft: the closeness of each opening to the close of every sentence
3 to 12 before it, and the score three quarters of the way up those, or 0.30 when there are fewer than 8. For the second
sentence on of each paragraph, top is the higher of the opening's closeness to the close and to the opening of the
sentence before. Below the line it is "back" if an earlier sentence of the paragraph is at or above the line and closer
than top, and otherwise "cold", a fresh start. At or above the line it is "both" when the two scores are within 0.05,
"chain" when the close is nearer and "same" when the opening is. The Topic grid's reading is also given: whole sentences,
and a join is close when it scores at or above three quarters of all the pairs of sentences no more than 60 apart.

For GUM the opening and close come from GUM's parse (link_pairs.py), and a paragraph is GUM's block. For --set parity
they come from the page itself, in tools/trials/link_parity.json (link_parity_dump.py), on the constructed pairs of
trial 1: the rule here must give the page's kind for every join but at most one, with this model at full precision where
the page reads at 8 bits; with --backend vectors, on the page's own vectors, it must give every one.

What is counted, for each of the six kinds of join of link_pairs.py: how many were read as each page kind, and the grid's
reading. Of the joins the page reads (not "na" and not "point"), one of kind 3 is right when it is not read as a fresh
start, and one of kind 6 is right when it is. Which joins are "na" depends on GUM's parse and not on the model, so two
models are compared on the same joins.
--marks compares two results of H1 by the marks the author set on 2 December 2026.
"""
import argparse, io, json, math, os, re, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'trials'))
MEANCHK = ['Rent caps keep tenants in their homes.', 'Tenants stay longer when rents are capped.', 'Glaciers retreat each spring.']
MEANREF = [0.7125, 0.1355]           # src/ui.js: the shipped model's closeness for the first sentence with the second and third
MEANTOL = 0.03                       # the page's own tolerance for that check
MARKS = {'kind3_gain_at_least': 6, 'kind6_loss_at_most': 4, 'kind1_loss_at_most': 5, 'set3_below_shipped_at_most': 1}

def cos(u, v): return sum(x * y for x, y in zip(u, v))

def page_read(N, paras, GN, G):
    """N sentences; paras, lists of sentence indices; GN[i], None or {'t', 's', 'cw'}; G(text), a unit vector."""
    gb = []
    for i in range(N):
        g = GN[i]
        if not g: continue
        tv = G(g['t'])
        for j in range(max(0, i - 12), i - 2):
            e = GN[j]
            if e: gb.append(cos(tv, G(e['s'])))
    gb.sort(); gq = gb[int(math.floor(0.75 * len(gb)))] if len(gb) >= 8 else 0.3
    out = {}
    for p in paras:
        for x, i in enumerate(p):
            if not x: continue
            g, e = GN[i], GN[p[x - 1]]
            if not g or not e: out[i] = {'kind': 'na'}; continue
            tv = G(g['t']); ts, tt = cos(tv, G(e['s'])), cos(tv, G(e['t'])); back = None
            for y in range(x - 1):
                b = GN[p[y]]
                if not b: continue
                c = max(cos(tv, G(b['s'])), cos(tv, G(b['t'])))
                if back is None or c > back: back = c
            top = max(ts, tt)
            if not g['cw']: kind = 'point'
            elif top < gq: kind = 'back' if back is not None and back >= gq and back > top else 'cold'
            elif abs(ts - tt) < 0.05: kind = 'both'
            else: kind = 'chain' if ts > tt else 'same'
            out[i] = {'kind': kind, 'ts': round(ts, 4), 'tt': round(tt, 4)}
    return out, gq

def grid_read(V):
    n = len(V); allp = sorted(cos(V[i], V[j]) for i in range(n) for j in range(i + 1, min(n, i + 61)))
    if not allp: return {}, None
    q75 = allp[min(len(allp) - 1, int(math.floor(0.75 * len(allp))))]
    return {i: n >= 4 and cos(V[i], V[i - 1]) >= q75 for i in range(1, n)}, q75

# ---------------------------------------------------------------- encoders
class Encoder:
    def __init__(self, a):
        self.cache, self.backend = {}, a.backend
        if a.backend == 'st':
            from sentence_transformers import SentenceTransformer
            import torch
            dev = a.device or ('mps' if torch.backends.mps.is_available() else 'cuda' if torch.cuda.is_available() else 'cpu')
            self.m = SentenceTransformer(a.model, device=dev); self.name = a.model
        elif a.backend == 'vectors':
            self.cache = {k: v for k, v in json.load(io.open(a.vectors, encoding='utf-8')).items()}; self.name = 'vectors from ' + a.vectors
        else: self.name = 'fake'                                    # for tests: a bag of hashed words, nothing learnt
    def fake(self, t):
        v = [0.0] * 64
        for w in re.findall(r'[a-z]+', t.lower()): v[sum(map(ord, w[:5])) % 64] += 1
        n = math.sqrt(sum(x * x for x in v)) or 1.0; return [x / n for x in v]
    def add(self, texts):
        new = sorted({t for t in texts if t and t not in self.cache})
        if not new: return
        if self.backend == 'st':
            for t, v in zip(new, self.m.encode(new, batch_size=32, normalize_embeddings=True, convert_to_numpy=True)): self.cache[t] = [float(x) for x in v]
        elif self.backend == 'vectors': raise SystemExit('no page vector for %r' % new[0])
        else:
            for t in new: self.cache[t] = self.fake(t)
    def __call__(self, t): return self.cache[t]

# ---------------------------------------------------------------- GUM
def gum_draft(gum, doc):
    import link_pairs as L
    T, M, sents = L.read_doc(gum, doc); J = {j['k']: j['kind'] for j in L.joins(T, sents)}
    GN, texts, whole, paras = [], [], [], []
    for k, x in enumerate(sents):
        t, s = L.text(T, x['opening']), L.text(T, x['close'])
        words = lambda span: sum(1 for i in span if any(ch.isalnum() for ch in T[i]['w']))
        GN.append({'t': t, 's': s, 'cw': any(L.content(T[i]) for i in x['opening'])} if words(x['opening']) >= 1 and words(x['close']) >= 2 else None)   # as gnSpans
        texts += [t, s]; whole.append(L.text(T, x['all']))
        if k and x['b'] == sents[k - 1]['b']: paras[-1].append(k)
        else: paras.append([k])
    return GN, paras, whole, J, [x['s'] for x in sents], texts

def read_gum(enc, gum, docs):
    rows = []
    for d in docs:
        GN, paras, whole, J, snum, texts = gum_draft(gum, d)
        enc.add(texts + whole); got, gq = page_read(len(GN), paras, GN, enc)
        grid, q75 = grid_read([enc(t) for t in whole])
        for k, kind in J.items():
            rows.append({'doc': d, 'sentence': snum[k], 'kind': kind, 'page': got.get(k, {'kind': 'na'})['kind'], 'grid_close': grid.get(k)})
    return rows

def tally(rows):
    by = {}
    for r in rows:
        b = by.setdefault(str(r['kind']), {'joins': 0, 'page': {}, 'grid_close': 0})
        b['joins'] += 1; b['page'][r['page']] = b['page'].get(r['page'], 0) + 1; b['grid_close'] += bool(r['grid_close'])
    for k, b in by.items():
        b['read_as_fresh_start'] = b['page'].get('cold', 0); b['read'] = b['joins'] - b['page'].get('na', 0) - b['page'].get('point', 0)
        if k == '3': b['right'] = b['read'] - b['read_as_fresh_start']
        if k == '6': b['right'] = b['read_as_fresh_start']
    return dict(sorted(by.items()))

def dev_measure(enc, gum, genres):
    """For training: the dev openings of kinds 3 and 6 read right, from link_pairs's dev partition of these genres."""
    import decision_items as D
    docs = [d for g in genres for d in D.gum_docs(gum, [g]) if D.partition(gum, d) == 'dev']
    t = tally(read_gum(enc, gum, docs))
    k3, k6 = t.get('3', {'joins': 0, 'right': 0}), t.get('6', {'joins': 0, 'right': 0})
    return {'kind3_right': k3['right'], 'kind3_of': k3.get('read', 0), 'kind6_right': k6['right'], 'kind6_of': k6.get('read', 0), 'by_kind': t}

def marks(start, trained, set3=None):
    s, t = start['by_kind'], trained['by_kind']
    gain = t['3']['right'] - s['3']['right']; loss6 = s['6']['right'] - t['6']['right']; loss1 = t['1']['read_as_fresh_start'] - s['1']['read_as_fresh_start']
    out = {'marks': MARKS, 'kind3_gain': gain, 'kind6_loss': loss6, 'kind1_more_read_as_fresh_start': loss1,
           'kind3_met': gain >= MARKS['kind3_gain_at_least'], 'kind6_met': loss6 <= MARKS['kind6_loss_at_most'], 'kind1_met': loss1 <= MARKS['kind1_loss_at_most']}
    if set3 is not None: out['set3'] = set3; out['set3_met'] = set3 >= 18 - MARKS['set3_below_shipped_at_most']
    out['met'] = all(v for k, v in out.items() if k.endswith('_met'))
    return out

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--set', choices=['selfcheck', 'parity', 'dev', 'h1', 'h2'], default='')
    ap.add_argument('--model', default='sentence-transformers/all-MiniLM-L6-v2'); ap.add_argument('--backend', choices=['st', 'vectors', 'fake'], default='st')
    ap.add_argument('--vectors', default=''); ap.add_argument('--device', default=''); ap.add_argument('--gum', default='')
    ap.add_argument('--genres', choices=['by', 'all'], default='all', help='for dev and h2: the CC BY genres, or those and the CC BY-SA genres')
    ap.add_argument('--parity', default=os.path.join(ROOT, 'tools', 'trials', 'link_parity.json'))
    ap.add_argument('--marks', nargs=2, metavar=('START', 'TRAINED'), help='two results of h1'); ap.add_argument('--set3', type=int, default=None)
    ap.add_argument('--out', default='')
    a = ap.parse_args()
    if a.marks:
        J = lambda f: json.load(io.open(f, encoding='utf-8')); print(json.dumps(marks(J(a.marks[0]), J(a.marks[1]), a.set3), indent=1)); sys.exit(0)
    enc = Encoder(a); t0 = time.time()
    OUT = {'note': 'A reading of tools/trials/link_trial.py for the link model (docs/link-model-plan.md).', 'set': a.set, 'model': enc.name}
    if a.set == 'selfcheck':
        enc.add(MEANCHK); v = [enc(t) for t in MEANCHK]; got = [round(cos(v[0], v[1]), 4), round(cos(v[0], v[2]), 4)]
        OUT.update({'closeness': got, 'page_reference': MEANREF, 'difference': [round(abs(x - y), 4) for x, y in zip(got, MEANREF)], 'tolerance': MEANTOL,
                    'within': all(abs(x - y) <= MEANTOL for x, y in zip(got, MEANREF))})
    elif a.set == 'parity':
        P = json.load(io.open(a.parity, encoding='utf-8')); agree = n = 0; diff = []
        for dr in P['drafts']:
            GN = dr['gn']; enc.add([g[k] for g in GN if g for k in ('t', 's')]); got, gq = page_read(len(GN), dr['paras'], GN, enc)
            for i, want in dr['kinds'].items():
                k = got.get(int(i), {'kind': 'na'})['kind']; n += 1; agree += k == want
                if k != want: diff.append({'draft': dr['name'], 'sentence': int(i), 'page': want, 'here': k})
            dr['line_here'] = round(gq, 4)
        OUT.update({'joins': n, 'same_kind': agree, 'differ': diff, 'lines': {d['name']: {'page': d['line'], 'here': d['line_here']} for d in P['drafts']},
                    'passes': n - agree <= (0 if a.backend == 'vectors' else 1)})
    else:
        import decision_items as D
        if not a.gum: sys.exit('--gum is needed')
        G = D.GENRES_BY + (D.GENRES_SA if a.genres == 'all' else [])
        if a.set == 'h1':
            H = json.load(io.open(os.path.join(ROOT, 'tools', 'trials', 'link_h1_gum_academic.json'), encoding='utf-8'))
            if D.gum_commit(a.gum) not in (None, H['gum_commit']): sys.exit('GUM is not at the commit H1 was built from')
            rows = read_gum(enc, a.gum, H['documents'])
            if sorted((r['doc'], r['sentence'], r['kind']) for r in rows) != sorted((x['doc'], x['sentence'], x['kind']) for x in H['items']): sys.exit('the joins read here are not H1\'s')
        else:
            part = {'dev': 'dev', 'h2': 'test'}[a.set]
            rows = read_gum(enc, a.gum, [d for g in G for d in D.gum_docs(a.gum, [g]) if D.partition(a.gum, d) == part]); OUT['genres'] = G
        OUT.update({'joins': len(rows), 'by_kind': tally(rows), 'rows': rows})
    OUT['seconds'] = round(time.time() - t0, 1)
    print(json.dumps({k: v for k, v in OUT.items() if k != 'rows'}, indent=1))
    if a.out: json.dump(OUT, io.open(os.path.join(ROOT, a.out) if not os.path.isabs(a.out) else a.out, 'w', encoding='utf-8'), indent=1); print('wrote', a.out)
