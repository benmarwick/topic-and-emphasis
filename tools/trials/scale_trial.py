#!/usr/bin/env python3
"""Gate 4 of docs/embedding-model-plan.md (trial 10): setting the page's fixed lines for another meaning model on tuning
cases, testing them once on held-out cases against all-MiniLM-L6-v2 at its own lines, and checking the half-precision
file on WebGPU.

    .venv/bin/python3 tools/trials/scale_trial.py --out docs/trials/results-scale-bge-small-en-v1.5.json

Needs Playwright with Chromium (channel "chromium", which has WebGPU on Apple Silicon and desktop graphics adapters), a
local server at --url, and the model files in model/. Every model is read in batches of eight, as meanEmbed in src/ui.js
reads its model, with MEAN.vec cleared before each set so that one set never alters the batches of another.

The lines tested, how each is chosen on tuning cases, and what the held-out cases count:
  1  MTWICE   (0.72 on MiniLM; Clutter) non-neighbouring sentence pairs of a 40-sentence draft. Tuned on twice_tuning in
              embed_cases.json; tested on the two drafts of twice (16 planted restatements, 16 near pairs, 8 denials and
              1,442 other pairs), both uncapped and capped at 8 a draft as the page shows them, and on the two first
              halves s[:20] (342 pairs with no planted restatement).
  2  MPARA    (0.70 on MiniLM; Source overlap) each draft sentence's closest sentence in a 5-sentence source. Tuned on
              subjects 0..3 of cases.json (20 faithful reworded sentences against 20 unrelated sentences in the same
              setting); tested on subjects 4..7 (20 faithful, 20 unrelated).
  3  MPAIR    (0.45 on MiniLM; Term tracker) single-word pairs that do not share their first four letters. Tuned on the
              10 same-thing and 10 near pairs of embed_cases.json; tested on the 20 same-thing and 20 near pairs of
              scale_cases.json, and on a 20-term set with no synonyms (the first word of each near pair, 190 pairs).
  4  NLIMIN   (0.30 on MiniLM; Claim tracer and Ending check) closeness to a claim below which nli-deberta-v3-xsmall is
              not asked to read the pair. Tuned on subjects 0..3 of cases.json and twice_tuning denials (12 contradicting
              pairs against 60 cross-subject unrelated pairs) by true-positive rate less false-positive rate; tested on
              subjects 4..7 and twice denials (16 contradicting pairs, 60 cross-subject and 20 same-setting unrelated
              pairs), and end to end with nli-deberta-v3-xsmall.
  5  BAR      (0.50 on MiniLM; Meaning views, Abstract & ending) whether a 5-sentence closing paragraph takes up a claim.
              Tuned on subjects 0..3 (8 on-subject endings against 8 off-subject endings); tested on subjects 4..7.
  6  MVARC    (0.75 on MiniLM; Meaning views, Thread) repetition arcs for sentences at least three apart (j >= i + 3),
              capped at 5 a draft. Tuned on twice_tuning; tested on twice and its restatement-free first halves.
  7  MVTAU    (0.15 on MiniLM; Meaning views, Topics) temperature of the topic-share streamgraph. Chosen on a 4-paragraph
              draft from subjects 0..3 so that the mean largest topic share matches MiniLM's at 0.15; checked on subjects
              4..7 and on the Guide's example draft (GEX).

Where a contiguous run of candidate lines (0.01, 0.02, ..., 0.99) ties on the tuning score, the middle of the widest run
is chosen, as in trial 5.

Two options added for docs/embedding-fair-trial-plan.md (trial 25); without them the script does what it did for trial 10:
  --against tuned   judge the candidate against MiniLM at MiniLM's own lines chosen by the same rule on the same tuning cases,
                    in place of MiniLM's hand-set lines. Both are reported.
  --fresh FILE      also read a fresh held-out set (tools/trials/fair_cases.json), in the shapes and counts of the held-out cases
                    above, and judge the candidate on it the same way.
"""
import argparse, hashlib, io, json, math, os, statistics, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap = argparse.ArgumentParser()
ap.add_argument('--url', default='http://127.0.0.1:8768/index.html')
ap.add_argument('--model', default='trial/bge-small-en-v1.5')
ap.add_argument('--pooling', default='cls', choices=['mean', 'cls', 'last_token'])
ap.add_argument('--prefix', default='')
ap.add_argument('--licence', default='mit')
ap.add_argument('--source', default='Xenova/bge-small-en-v1.5 at ea104da')
ap.add_argument('--out', default=os.path.join(ROOT, 'docs', 'trials', 'results-scale-bge-small-en-v1.5.json'))
ap.add_argument('--against', default='shipped', choices=['shipped', 'tuned'], help='MiniLM at its hand-set lines (trial 10), or at lines chosen by the same rule')
ap.add_argument('--fresh', default='', help='a fresh held-out set in the shapes of fair_cases.json')
ap.add_argument('--output', default='', help='sentence_embedding: take that output of the model itself in place of pooling, as embed_trial.py does')
a = ap.parse_args()
PREFIX = a.prefix.replace('\\n', '\n')

rd = lambda *f: json.load(io.open(os.path.join(ROOT, *f), encoding='utf-8'))
C, L, EC, SC = rd('tools', 'trials', 'cases.json'), rd('tools', 'trials', 'llm_cases.json'), rd('tools', 'trials', 'embed_cases.json'), rd('tools', 'trials', 'scale_cases.json')
# a fresh held-out set, read into the shapes of the held-out cases: its subjects as cases.json, its drafts as twice, its terms as scale_cases.json
FR = json.load(io.open(a.fresh, encoding='utf-8')) if a.fresh else None
FC = {'nli': FR['subjects'], 'restate': [{'faithful': x['faithful']} for x in FR['subjects']]} if FR else None

MINILM_LINES = {'MTWICE': 0.72, 'MPARA': 0.70, 'MPAIR': 0.45, 'NLIMIN': 0.30, 'BAR': 0.50, 'MVARC': 0.75, 'MVTAU': 0.15}
MEANCHK = ['Rent caps keep tenants in their homes.', 'Tenants stay longer when rents are capped.', 'Glaciers retreat each spring.']
MINILM_REF = [0.7125, 0.1355]

INIT_JS = """async ([name, pool, dtype, device, prefix, output]) => {
  const T = await meanLib();
  let gpuInfo = null;
  if (device === 'webgpu') {
    if (!navigator.gpu) return { ok: false, error: 'no navigator.gpu' };
    const ad = await navigator.gpu.requestAdapter();
    if (!ad) return { ok: false, error: 'no adapter' };
    const f16 = !!(ad.features && ad.features.has('shader-f16'));
    gpuInfo = { shader_f16: f16, vendor: ad.info ? ad.info.vendor : '', architecture: ad.info ? ad.info.architecture : '' };
    if (dtype === 'fp16' && !f16) return { ok: false, error: 'no shader-f16', gpu: gpuInfo };
  }
  const t0 = performance.now();
  const pre = t => Array.isArray(t) ? t.map(x => prefix + x) : prefix + t;
  if (output) {
    const tok = await T.AutoTokenizer.from_pretrained(name), model = await T.AutoModel.from_pretrained(name, { dtype, device });
    MEAN.pipe = async (t, o) => (await model(tok(pre(Array.isArray(t) ? t : [t]), { padding: true, truncation: true })))[output].normalize(2, -1);
  } else {
    const p = await T.pipeline('feature-extraction', name, { dtype, device });
    MEAN.pipe = (t, o) => p(pre(t), Object.assign({}, o, { pooling: pool, normalize: true }));
  }
  const load_s = (performance.now() - t0) / 1000;
  MEAN.vec.clear();
  return { ok: true, load_seconds: Math.round(load_s * 100) / 100, transformers_js: T.env.version, gpu: gpuInfo };
}"""

# Clear MEAN.vec before each call so batching by 8 in meanEmbed depends only on this list of texts, as on a fresh draft.
BATCH_JS = """async (texts) => {
  MEAN.vec.clear();
  await meanEmbed(texts.map(mkey));
  return texts.map(t => Array.from(MEAN.vec.get(mkey(t))));
}"""

TIME_JS = """async (texts) => {
  MEAN.vec.clear();
  const t0 = performance.now();
  await meanEmbed(texts.map(mkey));
  return (performance.now() - t0) / 1000;
}"""

NLI_JS = """async (pairs) => {
  const T = await meanLib();
  if (!window.__nli_shipped) {
    window.__nli_shipped = {
      tok: await T.AutoTokenizer.from_pretrained('nli-deberta-v3-xsmall'),
      model: await T.AutoModelForSequenceClassification.from_pretrained('nli-deberta-v3-xsmall', { dtype: 'q8', device: 'wasm' })
    };
  }
  const { tok, model } = window.__nli_shipped, lab = model.config.id2label, out = [];
  for (let i = 0; i < pairs.length; i += 6) {
    const b = pairs.slice(i, i + 6), inp = tok(b.map(p => mkey(p[0])), { text_pair: b.map(p => mkey(p[1])), padding: true, truncation: true });
    const o = await model(inp), L = o.logits, n = L.dims[1];
    b.forEach((p, r) => {
      const row = Array.from(L.data.subarray(r * n, (r + 1) * n)), mx = Math.max(...row), ex = row.map(v => Math.exp(v - mx)), s = ex.reduce((x, y) => x + y, 0), q = {};
      ex.forEach((v, k) => { q[String(lab[k]).slice(0, 3).toLowerCase()] = v / s; });
      out.push(q);
    });
  }
  return out;
}"""

sents = lambda t: [s.strip() for s in t.replace('? ', '?|').replace('. ', '.|').split('|') if s.strip()]
def cos(u, v): return sum(x * y for x, y in zip(u, v))
def vmean(vs):
    o = [sum(c) for c in zip(*vs)]
    q = math.sqrt(sum(x * x for x in o)) or 1.0
    return [x / q for x in o]

def draft(d):
    pairs = [(k, p) for k in ('restate', 'near', 'denial') for p in d[k]]
    n = len(pairs); s = [None] * (2 * n); kind = {}
    for i, (k, p) in enumerate(pairs):
        j = n + (i + 7) % n
        s[i], s[j] = p[0], p[1]
        kind[(i, j)] = k
    return s, kind

def choose_line(pos, neg, mode='diff'):
    """Grid 0.01..0.99; pick the middle of the widest contiguous run of lines that achieve the highest score."""
    grid = [round(0.01 * k, 2) for k in range(1, 100)]
    if mode == 'diff':
        scores = [sum(x >= g for x in pos) - sum(y >= g for y in neg) for g in grid]
    elif mode == 'j':
        scores = [sum(x >= g for x in pos) / max(1, len(pos)) - sum(y >= g for y in neg) / max(1, len(neg)) for g in grid]
    else:
        raise ValueError(mode)
    top = max(scores); runs = []; k = 0
    while k < len(grid):
        if abs(scores[k] - top) < 1e-12:
            j = k
            while j + 1 < len(grid) and abs(scores[j + 1] - top) < 1e-12:
                j += 1
            runs.append((k, j)); k = j + 1
        else:
            k += 1
    lo, hi = max(runs, key=lambda r: (r[1] - r[0], -r[0]))
    chosen = grid[(lo + hi) // 2]
    return {
        'chosen': chosen,
        'ties': [grid[lo], grid[hi]],
        'tuning_score': round(top, 4),
        'tuning_pos_let_through': sum(x >= chosen for x in pos),
        'tuning_pos_of': len(pos),
        'tuning_neg_let_through': sum(y >= chosen for y in neg),
        'tuning_neg_of': len(neg),
    }

def kmeans_4(V):
    """Exact replica of mvKmeans in src/ui.js for k = 4 (drafts of 14 sentences or more)."""
    n = len(V); k = 2 if n < 6 else (3 if n < 14 else 4); cen = [V[0]]
    while len(cen) < k:
        b, bv = 0, 2.0
        for i, v in enumerate(V):
            m = max(cos(c, v) for c in cen)
            if m < bv: bv, b = m, i
        cen.append(V[b])
    asg = [0] * n
    for _ in range(12):
        asg = [max(range(len(cen)), key=lambda q: cos(cen[q], v)) for v in V]
        for q in range(k):
            m = [v for v, a_ in zip(V, asg) if a_ == q]
            if m: cen[q] = vmean(m)
    seen = []; lab = []
    for a_ in asg:
        if a_ not in seen: seen.append(a_)
        lab.append(seen.index(a_))
    ctrs = [vmean([v for v, l in zip(V, lab) if l == q]) for q in range(len(seen))]
    return [ [cos(c, v) for c in ctrs] for v in V ]

def topic_shares(sims, tau):
    P = []
    for s in sims:
        mx = max(s); ex = [math.exp((x - mx) / tau) for x in s]; tot = sum(ex)
        P.append([x / tot for x in ex])
    return {
        'mean_top_share': round(sum(max(p) for p in P) / len(P), 4),
        'mixed_under_60pct': sum(max(p) < 0.60 for p in P),
        'sentences': len(P),
    }

def sha_and_bytes(model_dir, dtype):
    fn = {'q8': 'model_quantized.onnx', 'fp16': 'model_fp16.onnx', 'fp32': 'model.onnx'}[dtype]
    p = os.path.join(ROOT, 'model', model_dir, 'onnx', fn)
    files = [f for f in (p, p + '_data') if os.path.exists(f)]
    h = hashlib.sha256()
    for f in files:
        with open(f, 'rb') as fh:
            for chunk in iter(lambda: fh.read(1 << 24), b''):
                h.update(chunk)
    return {'files': [os.path.basename(f) for f in files], 'bytes': sum(os.path.getsize(f) for f in files), 'sha256': h.hexdigest()}

def measure_all(pg, gex_sents):
    """Embed every tuning, held-out, and timing set once in this configuration, returning raw cosines and vectors."""
    emb = lambda ts: pg.evaluate(BATCH_JS, ts)
    raw = {}
    # 0. MEANCHK self-check
    vc = emb(MEANCHK)
    raw['meanchk'] = [round(cos(vc[0], vc[1]), 4), round(cos(vc[0], vc[2]), 4)]
    # Timings: 24 sentences, 200 sentences, and a 600-item full-draft batch (sentences + pre/post-verb spans + terms)
    clock_sents = [s for d in [EC['twice_tuning']] + EC['twice'] for s in draft(d)[0]] + [s for c in L['point'] + L['point_tuning'] for s in c['sentences']]
    spans_extra = []
    for s in clock_sents[:200]:
        w = s.split()
        if len(w) >= 6:
            mid = len(w) // 2
            spans_extra.append(' '.join(w[:mid]))
            spans_extra.append(' '.join(w[mid:]))
    full_600 = (clock_sents[:200] + spans_extra + [w for k in ('same', 'near') for pr in SC['terms'][k] for w in pr])[:600]
    raw['seconds'] = {
        '24_sentences': round(pg.evaluate(TIME_JS, clock_sents[:24]), 3),
        '200_sentences': round(pg.evaluate(TIME_JS, clock_sents[:200]), 3),
        '600_items_full_draft': round(pg.evaluate(TIME_JS, full_600), 3),
    }

    # 1 & 6. Clutter (MTWICE) and Thread (MVARC): tuning draft and two held-out drafts + clean 20-sentence halves
    def score_draft(d):
        s, kind = draft(d); V = emb(s)
        pairs = [(cos(V[i], V[j]), i, j, kind.get((i, j), 'other')) for i in range(len(s)) for j in range(i + 2, len(s))]
        clean_V = emb(s[:20])
        clean_pairs = [(cos(clean_V[i], clean_V[j]), i, j) for i in range(20) for j in range(i + 2, 20)]
        return {'pairs': pairs, 'clean': clean_pairs}
    raw['twice_tuning'] = score_draft(EC['twice_tuning'])
    raw['twice_heldout'] = [score_draft(d) for d in EC['twice']]

    # 2. Source overlap (MPARA): subjects 0..3 tuning, 4..7 held-out
    def score_source(idxs, C=C):
        pos, neg = [], []
        for i in idxs:
            sv = emb(sents(C['nli'][i]['sup']))
            fv = emb(sents(C['restate'][i]['faithful']))
            uv = emb(sents(C['nli'][i]['unr']))
            pos += [max(cos(v, s) for s in sv) for v in fv]
            neg += [max(cos(v, s) for s in sv) for v in uv]
        return {'pos': pos, 'neg': neg}
    raw['source_tuning'] = score_source(range(0, 4))
    raw['source_heldout'] = score_source(range(4, 8))

    # 3. Term tracker (MPAIR): EC['terms'] tuning, SC['terms'] held-out + 20 synonym-free words
    def score_terms(T):
        words = list(dict.fromkeys(w for k in ('same', 'near') for pr in T[k] for w in pr))
        W = dict(zip(words, emb(words)))
        pos = [cos(W[a_], W[b_]) for a_, b_ in T['same']]
        neg = [cos(W[a_], W[b_]) for a_, b_ in T['near']]
        clean_words = [pr[0] for pr in T['near']]
        CW = dict(zip(clean_words, emb(clean_words)))
        clean = [cos(CW[clean_words[i]], CW[clean_words[j]])
                 for i in range(len(clean_words)) for j in range(i + 1, len(clean_words))
                 if clean_words[i][:4].lower() != clean_words[j][:4].lower()]
        return {'pos': pos, 'neg': neg, 'clean': clean}
    raw['terms_tuning'] = score_terms(EC['terms'])
    raw['terms_heldout'] = score_terms(SC['terms'])

    # 4. NLIMIN: subjects 0..3 + twice_tuning denials (tuning), subjects 4..7 + twice denials (held-out)
    def score_nlimin(idxs, d_list, C=C):
        claims = [C['nli'][i]['claim'] for i in idxs]
        CV = emb(claims)
        con_sents = [sents(C['nli'][i]['con']) for i in idxs]
        unr_sents = [sents(C['nli'][i]['unr']) for i in idxs]
        CON_V = [emb(ss) for ss in con_sents]
        UNR_V = [emb(ss) for ss in unr_sents]
        pos, cross_unr, same_unr, nli_cand = [], [], [], []
        # Last 2 sentences of each con paragraph carry the altered/contradicting facts
        for k, i in enumerate(idxs):
            for s_idx in (3, 4):
                c_val = cos(CV[k], CON_V[k][s_idx])
                pos.append(c_val)
                nli_cand.append({'kind': 'con_deciding', 'claim_i': i, 'sent': con_sents[k][s_idx], 'claim': claims[k], 'cos': c_val})
            for s_idx in (0, 1, 2):
                nli_cand.append({'kind': 'con_setup', 'claim_i': i, 'sent': con_sents[k][s_idx], 'claim': claims[k], 'cos': cos(CV[k], CON_V[k][s_idx])})
            for s_idx in range(5):
                c_same = cos(CV[k], UNR_V[k][s_idx])
                same_unr.append(c_same)
                nli_cand.append({'kind': 'unr_same_setting', 'claim_i': i, 'sent': unr_sents[k][s_idx], 'claim': claims[k], 'cos': c_same})
            for m in range(len(idxs)):
                if m == k: continue
                for s_idx in range(5):
                    c_cross = cos(CV[k], UNR_V[m][s_idx])
                    cross_unr.append(c_cross)
                    nli_cand.append({'kind': 'unr_other_subject', 'claim_i': i, 'sent': unr_sents[m][s_idx], 'claim': claims[k], 'cos': c_cross})
        for d in d_list:
            for s1, s2 in d['denial']:
                dv = emb([s1, s2])
                pos.append(cos(dv[0], dv[1]))
        return {'pos': pos, 'cross_unr': cross_unr, 'same_unr': same_unr, 'nli_cand': nli_cand}
    raw['nlimin_tuning'] = score_nlimin(range(0, 4), [EC['twice_tuning']])
    raw['nlimin_heldout'] = score_nlimin(range(4, 8), EC['twice'])

    # 5. BAR (Abstract & ending echoData): 8 on-topic endings vs 8 off-topic endings
    def score_bar(idxs, C=C):
        pos, neg = [], []
        claims = [C['nli'][i]['claim'] for i in idxs]
        CV = emb(claims)
        sup_v = [emb(sents(C['nli'][i]['sup'])) for i in idxs]
        con_v = [emb(sents(C['nli'][i]['con'])) for i in idxs]
        unr_v = [emb(sents(C['nli'][i]['unr'])) for i in idxs]
        for k in range(len(idxs)):
            pos.append(max(cos(CV[k], v) for v in sup_v[k]))
            pos.append(max(cos(CV[k], v) for v in con_v[k]))
            neg.append(max(cos(CV[k], v) for v in unr_v[k]))
            neg.append(max(cos(CV[k], v) for v in sup_v[(k + 1) % len(idxs)]))
        return {'pos': pos, 'neg': neg}
    raw['bar_tuning'] = score_bar(range(0, 4))
    raw['bar_heldout'] = score_bar(range(4, 8))

    # 7. MVTAU: 4-paragraph drafts (20 sentences) for tuning (0..3) and held-out (4..7), plus Guide's GEX
    raw['tau_tuning_sims'] = kmeans_4(emb([s for i in range(0, 4) for s in sents(C['nli'][i]['sup'])]))
    raw['tau_heldout_sims'] = kmeans_4(emb([s for i in range(4, 8) for s in sents(C['nli'][i]['sup'])]))
    raw['tau_gex_sims'] = kmeans_4(emb(gex_sents))
    # the fresh held-out set, under the same keys as the held-out cases, so that eval_heldout reads it unchanged
    if FR:
        n = len(FC['nli'])
        raw['fresh'] = {'twice_heldout': [score_draft(d) for d in FR['drafts']], 'source_heldout': score_source(range(n), FC),
                        'terms_heldout': score_terms(FR['terms']), 'nlimin_heldout': score_nlimin(range(n), FR['drafts'], FC), 'bar_heldout': score_bar(range(n), FC),
                        'tau_heldout_sims': kmeans_4(emb([s for i in range(n) for s in sents(FC['nli'][i]['sup'])])), 'tau_gex_sims': raw['tau_gex_sims']}
    return raw

def tune_lines(raw, target_tau_share):
    # 1. MTWICE on twice_tuning
    p1 = [v for v, i, j, k in raw['twice_tuning']['pairs'] if k == 'restate']
    n1 = [v for v, i, j, k in raw['twice_tuning']['pairs'] if k in ('near', 'other')]
    t_mtwice = choose_line(p1, n1, 'diff')
    # 2. MPARA on source_tuning
    t_mpara = choose_line(raw['source_tuning']['pos'], raw['source_tuning']['neg'], 'diff')
    # 3. MPAIR on terms_tuning
    t_mpair = choose_line(raw['terms_tuning']['pos'], raw['terms_tuning']['neg'], 'diff')
    # 4. NLIMIN on nlimin_tuning (TPR - FPR)
    t_nlimin = choose_line(raw['nlimin_tuning']['pos'], raw['nlimin_tuning']['cross_unr'], 'j')
    # 5. BAR on bar_tuning
    t_bar = choose_line(raw['bar_tuning']['pos'], raw['bar_tuning']['neg'], 'diff')
    # 6. MVARC on twice_tuning (j >= i + 3)
    p6 = [v for v, i, j, k in raw['twice_tuning']['pairs'] if j >= i + 3 and k == 'restate']
    n6 = [v for v, i, j, k in raw['twice_tuning']['pairs'] if j >= i + 3 and k in ('near', 'other')]
    t_mvarc = choose_line(p6, n6, 'diff')
    # 7. MVTAU on tau_tuning_sims to match MiniLM's mean_top_share at 0.15
    taus = [round(0.01 * k, 2) for k in range(1, 35)]
    best_tau = min(taus, key=lambda tau: abs(topic_shares(raw['tau_tuning_sims'], tau)['mean_top_share'] - target_tau_share))
    t_mvtau = {'chosen': best_tau, 'target_mean_top_share': target_tau_share, **topic_shares(raw['tau_tuning_sims'], best_tau)}
    lines = {
        'MTWICE': t_mtwice['chosen'], 'MPARA': t_mpara['chosen'], 'MPAIR': t_mpair['chosen'],
        'NLIMIN': t_nlimin['chosen'], 'BAR': t_bar['chosen'], 'MVARC': t_mvarc['chosen'], 'MVTAU': best_tau,
    }
    return lines, {'MTWICE': t_mtwice, 'MPARA': t_mpara, 'MPAIR': t_mpair, 'NLIMIN': t_nlimin, 'BAR': t_bar, 'MVARC': t_mvarc, 'MVTAU': t_mvtau}

def eval_heldout(raw, lines, nli_verdicts):
    """Count what the lines let through and stop on every untouched held-out set."""
    out = {}
    # 1. MTWICE
    L1 = lines['MTWICE']
    unc_res = unc_fa = unc_den = top_res = top_fa = top_den = clean_fa = clean_top_fa = 0
    for d in raw['twice_heldout']:
        above = sorted([x for x in d['pairs'] if x[0] >= L1], key=lambda x: -x[0])
        unc_res += sum(x[3] == 'restate' for x in above)
        unc_fa += sum(x[3] in ('near', 'other') for x in above)
        unc_den += sum(x[3] == 'denial' for x in above)
        shown = above[:8]
        top_res += sum(x[3] == 'restate' for x in shown)
        top_fa += sum(x[3] in ('near', 'other') for x in shown)
        top_den += sum(x[3] == 'denial' for x in shown)
        ca = [v for v, i, j in d['clean'] if v >= L1]
        clean_fa += len(ca); clean_top_fa += min(8, len(ca))
    out['MTWICE'] = {
        'line': L1,
        'uncapped': {'restate_of_16': unc_res, 'false_alarms_of_1458': unc_fa, 'denials_of_8': unc_den},
        'shown_top_8_per_draft': {'restate_of_16': top_res, 'false_alarms': top_fa, 'denials_of_8': top_den},
        'clean_20_sent_halves_false_alarms_of_342': clean_fa,
        'clean_20_sent_halves_shown': clean_top_fa,
    }
    # 2. MPARA
    L2 = lines['MPARA']
    out['MPARA'] = {
        'line': L2,
        'faithful_of_20': sum(v >= L2 for v in raw['source_heldout']['pos']),
        'unrelated_false_alarms_of_20': sum(v >= L2 for v in raw['source_heldout']['neg']),
    }
    # 3. MPAIR
    L3 = lines['MPAIR']
    clean_terms_above = sum(v >= L3 for v in raw['terms_heldout']['clean'])
    out['MPAIR'] = {
        'line': L3,
        'same_of_20': sum(v >= L3 for v in raw['terms_heldout']['pos']),
        'near_false_alarms_of_20': sum(v >= L3 for v in raw['terms_heldout']['neg']),
        'synonym_free_20_terms_false_alarms_of_' + str(len(raw['terms_heldout']['clean'])): clean_terms_above,
        'synonym_free_20_terms_shown_top_8': min(8, clean_terms_above),
    }
    # 4. NLIMIN
    L4 = lines['NLIMIN']
    cands = raw['nlimin_heldout']['nli_cand']
    con_paras_caught = set()
    nli_fa_cross = nli_fa_same = sent_to_nli_unr = 0
    for c_item, verd in zip(cands, nli_verdicts):
        if c_item['cos'] >= L4:
            if c_item['kind'].startswith('unr_'):
                sent_to_nli_unr += 1
            if verd['con'] >= 0.5:
                if c_item['kind'].startswith('con_'):
                    con_paras_caught.add(c_item['claim_i'])
                elif c_item['kind'] == 'unr_other_subject':
                    nli_fa_cross += 1
                elif c_item['kind'] == 'unr_same_setting':
                    nli_fa_same += 1
    out['NLIMIN'] = {
        'line': L4,
        'contradicting_pairs_let_through_of_16': sum(v >= L4 for v in raw['nlimin_heldout']['pos']),
        'cross_subject_unrelated_let_through_of_60': sum(v >= L4 for v in raw['nlimin_heldout']['cross_unr']),
        'same_setting_unrelated_let_through_of_20': sum(v >= L4 for v in raw['nlimin_heldout']['same_unr']),
        'with_nli_model': {
            'contradicting_claims_caught_of_4': len(con_paras_caught),
            'unrelated_pairs_sent_to_nli_of_80': sent_to_nli_unr,
            'false_contradictions_cross_subject_of_60': nli_fa_cross,
            'false_contradictions_same_setting_of_20': nli_fa_same,
        },
    }
    # 5. BAR
    L5 = lines['BAR']
    out['BAR'] = {
        'line': L5,
        'on_subject_endings_joined_of_8': sum(v >= L5 for v in raw['bar_heldout']['pos']),
        'off_subject_endings_falsely_joined_of_8': sum(v >= L5 for v in raw['bar_heldout']['neg']),
    }
    # 6. MVARC
    L6 = lines['MVARC']
    arc_res = arc_fa = arc_den = arc_clean = 0
    for d in raw['twice_heldout']:
        above = sorted([x for x in d['pairs'] if x[2] >= x[1] + 3 and x[0] >= L6], key=lambda x: -x[0])[:5]
        arc_res += sum(x[3] == 'restate' for x in above)
        arc_fa += sum(x[3] in ('near', 'other') for x in above)
        arc_den += sum(x[3] == 'denial' for x in above)
        arc_clean += sum(v >= L6 for v, i, j in d['clean'] if j >= i + 3)
    out['MVARC'] = {
        'line': L6,
        'shown_top_5_per_draft': {'restate_of_16': arc_res, 'false_alarms': arc_fa, 'denials_of_8': arc_den},
        'clean_20_sent_halves_false_alarms_of_306': arc_clean,
    }
    # 7. MVTAU
    L7 = lines['MVTAU']
    out['MVTAU'] = {
        'tau': L7,
        'heldout_4_topics': topic_shares(raw['tau_heldout_sims'], L7),
        'guide_example_gex': topic_shares(raw['tau_gex_sims'], L7),
    }
    return out

def flat_cosines(raw):
    """Every held-out pair cosine in fixed order, to measure precision drift between q8, fp16 WebGPU, and fp32."""
    vals = list(raw['meanchk'])
    for d in raw['twice_heldout']:
        vals += [x[0] for x in d['pairs']]
    vals += raw['source_heldout']['pos'] + raw['source_heldout']['neg']
    vals += raw['terms_heldout']['pos'] + raw['terms_heldout']['neg'] + raw['terms_heldout']['clean']
    vals += raw['nlimin_heldout']['pos'] + raw['nlimin_heldout']['cross_unr'] + raw['nlimin_heldout']['same_unr']
    vals += raw['bar_heldout']['pos'] + raw['bar_heldout']['neg']
    return vals

def compare_drift(a_vals, b_vals):
    diffs = sorted(abs(x - y) for x, y in zip(a_vals, b_vals))
    n = len(diffs)
    return {
        'pairs_compared': n,
        'median_abs_diff': round(statistics.median(diffs), 5),
        'p99_abs_diff': round(diffs[min(n - 1, int(0.99 * n))], 5),
        'max_abs_diff': round(diffs[-1], 5),
    }

def judge_against_minilm(cand_h, base_h):
    """Apply pre-set Gate 4 pass marks across the five pass/stop lines on held-out cases."""
    checks = {
        'MTWICE_shown': {
            'cand_pos': cand_h['MTWICE']['shown_top_8_per_draft']['restate_of_16'],
            'base_pos': base_h['MTWICE']['shown_top_8_per_draft']['restate_of_16'],
            'cand_fa': cand_h['MTWICE']['shown_top_8_per_draft']['false_alarms'],
            'base_fa': base_h['MTWICE']['shown_top_8_per_draft']['false_alarms'],
            'cand_clean_fa': cand_h['MTWICE']['clean_20_sent_halves_false_alarms_of_342'],
            'base_clean_fa': base_h['MTWICE']['clean_20_sent_halves_false_alarms_of_342'],
        },
        'MPARA': {
            'cand_pos': cand_h['MPARA']['faithful_of_20'],
            'base_pos': base_h['MPARA']['faithful_of_20'],
            'cand_fa': cand_h['MPARA']['unrelated_false_alarms_of_20'],
            'base_fa': base_h['MPARA']['unrelated_false_alarms_of_20'],
        },
        'MPAIR': {
            'cand_pos': cand_h['MPAIR']['same_of_20'],
            'base_pos': base_h['MPAIR']['same_of_20'],
            'cand_fa': cand_h['MPAIR']['near_false_alarms_of_20'],
            'base_fa': base_h['MPAIR']['near_false_alarms_of_20'],
        },
        'NLIMIN': {
            'cand_pos': cand_h['NLIMIN']['contradicting_pairs_let_through_of_16'],
            'base_pos': base_h['NLIMIN']['contradicting_pairs_let_through_of_16'],
            'cand_fa': cand_h['NLIMIN']['with_nli_model']['false_contradictions_cross_subject_of_60'] + cand_h['NLIMIN']['with_nli_model']['false_contradictions_same_setting_of_20'],
            'base_fa': base_h['NLIMIN']['with_nli_model']['false_contradictions_cross_subject_of_60'] + base_h['NLIMIN']['with_nli_model']['false_contradictions_same_setting_of_20'],
        },
        'BAR': {
            'cand_pos': cand_h['BAR']['on_subject_endings_joined_of_8'],
            'base_pos': base_h['BAR']['on_subject_endings_joined_of_8'],
            'cand_fa': cand_h['BAR']['off_subject_endings_falsely_joined_of_8'],
            'base_fa': base_h['BAR']['off_subject_endings_falsely_joined_of_8'],
        },
    }
    for k, c in checks.items():
        c['pos_diff'] = c['cand_pos'] - c['base_pos']
        c['fa_diff'] = c['cand_fa'] - c['base_fa']
        clean_ok = True if 'cand_clean_fa' not in c else (c['cand_clean_fa'] <= c['base_clean_fa'] + 1)
        c['passes'] = (c['pos_diff'] >= -1) and (c['fa_diff'] <= 1) and clean_ok
    tot_cand_pos = sum(c['cand_pos'] for c in checks.values())
    tot_base_pos = sum(c['base_pos'] for c in checks.values())
    tot_cand_fa = sum(c['cand_fa'] for c in checks.values())
    tot_base_fa = sum(c['base_fa'] for c in checks.values())
    return {
        'by_line': checks,
        'total_true_positives': {'candidate': tot_cand_pos, 'minilm': tot_base_pos},
        'total_false_alarms': {'candidate': tot_cand_fa, 'minilm': tot_base_fa},
        'all_lines_pass': all(c['passes'] for c in checks.values()) and tot_cand_pos >= tot_base_pos,
    }

with sync_playwright() as p:
    b = p.chromium.launch(channel='chromium', args=['--no-sandbox'])
    pg = b.new_context(viewport={'width': 1320, 'height': 900}).new_page()
    pg.goto(a.url); pg.wait_for_timeout(1200)
    gex_sents = pg.evaluate("(()=>{const A=E.analyze(GEX,{});return A.sents.map(s=>s.text.trim());})()")

    # Run shipped NLI model once on the 100 held-out (sentence, claim) pairs used by NLIMIN
    tmp_init = pg.evaluate(INIT_JS, ['all-MiniLM-L6-v2', 'mean', 'q8', 'wasm', ''])
    assert tmp_init['ok'], tmp_init
    base_raw = measure_all(pg, gex_sents)
    nli_pairs = [[x['sent'], x['claim']] for x in base_raw['nlimin_heldout']['nli_cand']]
    nli_verdicts = pg.evaluate(NLI_JS, nli_pairs)
    nli_verdicts_fresh = pg.evaluate(NLI_JS, [[x['sent'], x['claim']] for x in base_raw['fresh']['nlimin_heldout']['nli_cand']]) if FR else None

    # Also check MiniLM fp16 on WebGPU for direct comparison
    minilm_gpu_init = pg.evaluate(INIT_JS, ['all-MiniLM-L6-v2', 'mean', 'fp16', 'webgpu', ''])
    minilm_gpu_chk = pg.evaluate(BATCH_JS, MEANCHK) if minilm_gpu_init.get('ok') else None
    minilm_gpu_ref = [round(cos(minilm_gpu_chk[0], minilm_gpu_chk[1]), 4), round(cos(minilm_gpu_chk[0], minilm_gpu_chk[2]), 4)] if minilm_gpu_chk else None
    minilm_gpu_sec = {
        '24_sentences': round(pg.evaluate(TIME_JS, [s for d in [EC['twice_tuning']] for s in draft(d)[0]][:24]), 3),
        '200_sentences': round(pg.evaluate(TIME_JS, ([s for d in [EC['twice_tuning']] + EC['twice'] for s in draft(d)[0]] + [s for c in L['point'] + L['point_tuning'] for s in c['sentences']])[:200]), 3),
    } if minilm_gpu_init.get('ok') else None

    target_tau_share = topic_shares(base_raw['tau_tuning_sims'], MINILM_LINES['MVTAU'])['mean_top_share']
    base_heldout = eval_heldout(base_raw, MINILM_LINES, nli_verdicts)
    # Also record what MiniLM's own tuning lines would have been by the same rule, for reference
    minilm_tuned_lines, minilm_tuning_detail = tune_lines(base_raw, target_tau_share)

    # Run candidate in three modes: fp32 wasm, q8 wasm, fp16 webgpu
    runs = {}
    for key, dtype, device in (('fp32_wasm', 'fp32', 'wasm'), ('q8_wasm', 'q8', 'wasm'), ('fp16_webgpu', 'fp16', 'webgpu')):
        init_res = pg.evaluate(INIT_JS, [a.model, a.pooling, dtype, device, PREFIX, a.output])
        assert init_res['ok'], f"{key} failed: {init_res}"
        runs[key] = {'init': init_res, 'file': sha_and_bytes(a.model, dtype), 'raw': measure_all(pg, gex_sents)}
        print(key, '| meanchk:', runs[key]['raw']['meanchk'], '| seconds:', runs[key]['raw']['seconds'])

    # Root-cause checks for the fp16 WebGPU discrepancy: same fp16 file on WASM, fp32 file on WebGPU, and q4f16 on WebGPU
    diag = {}
    for dkey, dtype, device in (('fp16_wasm', 'fp16', 'wasm'), ('fp32_webgpu', 'fp32', 'webgpu'), ('q4f16_webgpu', 'q4f16', 'webgpu')):
        try:
            ir = pg.evaluate(INIT_JS, [a.model, a.pooling, dtype, device, PREFIX, a.output])
            if ir.get('ok'):
                vc = pg.evaluate(BATCH_JS, MEANCHK)
                diag[dkey] = {'ok': True, 'meanchk': [round(cos(vc[0], vc[1]), 4), round(cos(vc[0], vc[2]), 4)]}
            else:
                diag[dkey] = {'ok': False, 'error': ir.get('error', '')}
        except Exception as e:
            diag[dkey] = {'ok': False, 'error': str(e).splitlines()[0][:120]}
    b.close()

# Tune lines on candidate q8_wasm tuning sets ONLY, then test both q8_wasm and fp16_webgpu at those exact lines
cand_lines, cand_tuning = tune_lines(runs['q8_wasm']['raw'], target_tau_share)
q8_heldout = eval_heldout(runs['q8_wasm']['raw'], cand_lines, nli_verdicts)
fp16_gpu_heldout = eval_heldout(runs['fp16_webgpu']['raw'], cand_lines, nli_verdicts)
fp32_heldout = eval_heldout(runs['fp32_wasm']['raw'], cand_lines, nli_verdicts)

# Also record what breaks if MiniLM's uncalibrated lines are used with candidate q8_wasm
uncalibrated_heldout = eval_heldout(runs['q8_wasm']['raw'], MINILM_LINES, nli_verdicts)

q8_judge = judge_against_minilm(q8_heldout, base_heldout)
gpu_judge = judge_against_minilm(fp16_gpu_heldout, base_heldout)
# MiniLM at its own lines chosen by the same rule (docs/embedding-fair-trial-plan.md)
base_heldout_tuned = eval_heldout(base_raw, minilm_tuned_lines, nli_verdicts)
q8_judge_tuned = judge_against_minilm(q8_heldout, base_heldout_tuned)
gpu_judge_tuned = judge_against_minilm(fp16_gpu_heldout, base_heldout_tuned)
fresh = None
if FR:
    def ev(raw, lines): return eval_heldout(raw['fresh'], lines, nli_verdicts_fresh)
    f_base_shipped, f_base_tuned = ev(base_raw, MINILM_LINES), ev(base_raw, minilm_tuned_lines)
    f_q8, f_gpu = ev(runs['q8_wasm']['raw'], cand_lines), ev(runs['fp16_webgpu']['raw'], cand_lines)
    fresh = {'file': os.path.relpath(os.path.abspath(a.fresh), ROOT), 'sha256': hashlib.sha256(io.open(a.fresh, 'rb').read()).hexdigest(),
             'note': 'Counts are read under the labels of the held-out cases; the fresh set has the same counts by design (20 faithful and 20 unrelated, 16 restatements and 8 denials over two drafts, 16 contradicting pairs, 8 and 8 endings, 20 and 20 terms), except the number of other pairs in a draft.',
             'minilm_at_shipped_lines': f_base_shipped, 'minilm_at_tuned_lines': f_base_tuned, 'candidate_q8_wasm': f_q8, 'candidate_fp16_webgpu': f_gpu,
             'against_minilm_at_shipped_lines': {'q8_wasm': judge_against_minilm(f_q8, f_base_shipped), 'fp16_webgpu': judge_against_minilm(f_gpu, f_base_shipped)},
             'against_minilm_at_tuned_lines': {'q8_wasm': judge_against_minilm(f_q8, f_base_tuned), 'fp16_webgpu': judge_against_minilm(f_gpu, f_base_tuned)}}

fp32_chk = runs['fp32_wasm']['raw']['meanchk']
q8_chk = runs['q8_wasm']['raw']['meanchk']
gpu_chk = runs['fp16_webgpu']['raw']['meanchk']
webgpu_self_check = {
    'sentences': MEANCHK,
    'fp32_wasm': fp32_chk,
    'q8_wasm': q8_chk,
    'fp16_webgpu': gpu_chk,
    'proposed_MEANREF_from_fp32': fp32_chk,
    'max_diff_fp16_webgpu_vs_fp32': round(max(abs(a_ - b_) for a_, b_ in zip(gpu_chk, fp32_chk)), 4),
    'max_diff_fp16_webgpu_vs_q8': round(max(abs(a_ - b_) for a_, b_ in zip(gpu_chk, q8_chk)), 4),
    'tolerance_in_ui_js': 0.03,
    'passes_meanGpu_check_against_fp32': all(abs(a_ - b_) <= 0.03 for a_, b_ in zip(gpu_chk, fp32_chk)),
    'passes_meanGpu_check_against_q8': all(abs(a_ - b_) <= 0.03 for a_, b_ in zip(gpu_chk, q8_chk)),
    'adapter': runs['fp16_webgpu']['init']['gpu'],
    'drift_across_all_heldout_pairs': {
        'fp16_webgpu_vs_fp32_wasm': compare_drift(flat_cosines(runs['fp16_webgpu']['raw']), flat_cosines(runs['fp32_wasm']['raw'])),
        'fp16_webgpu_vs_q8_wasm': compare_drift(flat_cosines(runs['fp16_webgpu']['raw']), flat_cosines(runs['q8_wasm']['raw'])),
        'q8_wasm_vs_fp32_wasm': compare_drift(flat_cosines(runs['q8_wasm']['raw']), flat_cosines(runs['fp32_wasm']['raw'])),
    },
    'minilm_fp16_webgpu_for_comparison': {
        'MEANREF_in_ui_js': MINILM_REF,
        'fp16_webgpu': minilm_gpu_ref,
        'q8_wasm': base_raw['meanchk'],
        'seconds': minilm_gpu_sec,
    },
    'diagnostic_modes_on_meanchk': diag,
}

def range_summary(raw):
    return {
        'MPARA_heldout_faithful_min_max': [round(min(raw['source_heldout']['pos']), 3), round(max(raw['source_heldout']['pos']), 3)],
        'MPARA_heldout_unrelated_min_max': [round(min(raw['source_heldout']['neg']), 3), round(max(raw['source_heldout']['neg']), 3)],
        'MPAIR_heldout_same_min_max': [round(min(raw['terms_heldout']['pos']), 3), round(max(raw['terms_heldout']['pos']), 3)],
        'MPAIR_heldout_near_min_max': [round(min(raw['terms_heldout']['neg']), 3), round(max(raw['terms_heldout']['neg']), 3)],
    }

OUT = {
    'note': 'Gate 4 of docs/embedding-model-plan.md (trial 10: the meaning scale and the half-precision WebGPU check), from tools/trials/scale_trial.py. '
            'Every model is read in batches of eight as the page reads its model. Each line for the candidate was chosen on tuning cases alone, '
            'and tested once on held-out cases (including tools/trials/scale_cases.json) against all-MiniLM-L6-v2 at its shipped lines.',
    'candidate': {
        'name': os.path.basename(a.model),
        'pooling': a.output or a.pooling,
        'prefix': PREFIX,
        'licence': a.licence,
        'source': a.source,
        'transformers_js': runs['q8_wasm']['init']['transformers_js'],
        'files': {k: runs[k]['file'] for k in ('q8_wasm', 'fp16_webgpu', 'fp32_wasm')},
        'seconds': {k: dict(runs[k]['raw']['seconds'], load=runs[k]['init']['load_seconds']) for k in ('q8_wasm', 'fp16_webgpu', 'fp32_wasm')},
    },
    'baseline_minilm': {
        'name': 'all-MiniLM-L6-v2',
        'dtype': 'q8',
        'pooling': 'mean',
        'file': sha_and_bytes('all-MiniLM-L6-v2', 'q8'),
        'shipped_lines': MINILM_LINES,
        'lines_if_tuned_by_same_rule': minilm_tuned_lines,
        'seconds': base_raw['seconds'],
        'heldout_at_shipped_lines': base_heldout,
        'heldout_ranges': range_summary(base_raw),
    },
    'recalibrated_lines': cand_lines,
    'candidate_q8_heldout_ranges': range_summary(runs['q8_wasm']['raw']),
    'tuning_details': cand_tuning,
    'heldout': {
        'q8_wasm_at_recalibrated_lines': q8_heldout,
        'fp16_webgpu_at_recalibrated_lines': fp16_gpu_heldout,
        'fp32_wasm_at_recalibrated_lines': fp32_heldout,
        'q8_wasm_if_left_at_minilm_lines': uncalibrated_heldout,
    },
    'against_minilm_at_shipped_lines': {
        'q8_wasm': q8_judge,
        'fp16_webgpu': gpu_judge,
    },
    'webgpu_fp16_check': webgpu_self_check,
}
OUT['baseline_minilm']['heldout_at_tuned_lines'] = base_heldout_tuned
OUT['against_minilm_at_tuned_lines'] = {'q8_wasm': q8_judge_tuned, 'fp16_webgpu': gpu_judge_tuned}
OUT['judged_against'] = a.against
if fresh: OUT['fresh'] = fresh

os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
json.dump(OUT, io.open(a.out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print('recalibrated lines:', cand_lines)
J = q8_judge_tuned if a.against == 'tuned' else q8_judge
if fresh: print('fresh set, q8_wasm against MiniLM at its', a.against, 'lines: pass', fresh['against_minilm_at_' + a.against + '_lines']['q8_wasm']['all_lines_pass'])
print('q8_wasm pass (against MiniLM at its ' + a.against + ' lines):', J['all_lines_pass'], '| totals TP:', J['total_true_positives'], 'FA:', J['total_false_alarms'])
print('fp16_webgpu pass:', gpu_judge['all_lines_pass'], '| self-check vs fp32:', webgpu_self_check['passes_meanGpu_check_against_fp32'], 'max diff:', webgpu_self_check['max_diff_fp16_webgpu_vs_fp32'])
print('wrote', a.out)
