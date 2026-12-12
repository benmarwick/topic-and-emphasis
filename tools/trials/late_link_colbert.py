#!/usr/bin/env python3
"""Trial 26: does a late-interaction (ColBERT) model see the link that arrives after the verb?

Trial 1's rule, as the page runs it (src/ui.js, "given and new, by meaning"), with one thing changed: how close two
spans of text are. The page gives each span one vector and takes the cosine. A late-interaction model gives each word a
vector; two spans are as close as their words are to their best partners on the other side (the mean of the best
matches, taken both ways and averaged). Everything else is the page's:

- ts, tt: the opening against the close and against the opening of the sentence before; ls: the close against both.
- the fresh-start line q: the 75th centile of openings against the closes of sentences 3 to 12 back in the same draft;
  the late line q2: the 90th centile of closes against the spans of those sentences.
- kind: a fresh start ("cold") when the opening is below q; else chain, same or both.
- the mark on trial: "late" when ls >= q2 and ls - max(ts, tt) >= the margin.
- the margin is chosen on the first set alone (run_trials.py --margin-rule first-set): the most late links caught less
  false alarms, the middle of the widest run of margins that tie.

Where the page divides each sentence comes from late_link_spans.json, written by late_link_spans.py from the page.

Scorers:
  minilm          all-MiniLM-L6-v2, one vector per span, as the page does (fp32 here; the page runs 8 bits). A check
                  that this script reproduces the page's counts.
  colbert-alone   each span read on its own, as the page reads spans.
  colbert-context each sentence read whole, and the words of each span taken from it, so that a one-word opening
                  ("Granite") is read in its sentence.

Which ColBERT reading is judged was fixed before the second set was scored: the one with more late links caught less
false alarms on the first set, and colbert-context if they tie.

  pip install pylate sentence-transformers
  python3 tools/trials/late_link_colbert.py --model mixedbread-ai/mxbai-edge-colbert-v0-17m --out docs/trials/results-colbert-mxbai-edge-17m.json
"""
import argparse, io, json, os, sys
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap = argparse.ArgumentParser()
ap.add_argument('--model', default='mixedbread-ai/mxbai-edge-colbert-v0-17m')
ap.add_argument('--spans', default=os.path.join(ROOT, 'tools', 'trials', 'late_link_spans.json'))
ap.add_argument('--out', default='')
ap.add_argument('--margin', type=float, default=None, help='use this margin instead of choosing one on the first set')
a = ap.parse_args()
SP = json.load(io.open(a.spans, encoding='utf-8'))
mkey = lambda s: ' '.join(s.split())
order = ['front', 'late', 'none']

# ---------------------------------------------------------------- the scorers: each turns a set into span representations
def maxsim(A, B):
    if A is None or B is None or not len(A) or not len(B): return None
    S = A @ B.T
    return float(0.5 * (S.max(1).mean() + S.max(0).mean()))

def cos(u, v): return None if u is None or v is None else float(u @ v)

class MiniLM:
    name = 'minilm'
    def __init__(self):
        from sentence_transformers import SentenceTransformer
        self.m = SentenceTransformer('sentence-transformers/all-MiniLM-L6-v2', device='cpu')
    def spans(self, sents):
        texts = sorted({mkey(x) for s in sents for x in (s['t'], s['s']) if x})
        V = dict(zip(texts, self.m.encode(texts, normalize_embeddings=True)))
        return [{'t': V[mkey(s['t'])], 's': V[mkey(s['s'])]} if s['split'] is not None else None for s in sents]
    sim = staticmethod(cos)

class Colbert:
    def __init__(self, name, context):
        from pylate import models
        self.m = models.ColBERT(model_name_or_path=name, device='cpu')
        self.name = 'colbert-context' if context else 'colbert-alone'; self.context = context
        self.tok = self.m.tokenizer
    def doc_tokens(self, text):
        """The model's vector for every token of a text read as a document, with each token's place in the text."""
        import torch
        f = self.m.tokenize([text], is_query=False)
        with torch.no_grad(): o = self.m({k: v for k, v in f.items()})
        E = o['token_embeddings'][0].cpu().numpy()
        E = E / np.linalg.norm(E, axis=1, keepdims=True)
        ids = f['input_ids'][0].tolist()
        # find each of PyLate's own tokens in the text: decode it, and look for it from where the last one ended
        special = set(self.tok.all_special_ids) | set(self.tok.convert_tokens_to_ids([t for t in self.tok.get_added_vocab()]))
        off, at = [], 0
        for t in ids:
            piece = '' if t in special else self.tok.decode([t]).strip()
            if not piece: off.append((0, 0)); continue
            x = text.lower().find(piece.lower(), at)  # the model lowercases what it reads
            assert x >= 0 and not text[at:x].strip(), ('tokens do not line up', text, ids, piece)
            off.append((x, x + len(piece))); at = x + len(piece)
        if not hasattr(self, 'shown'): self.shown = print('token vectors:', E.shape, 'for', repr(text), [self.tok.decode([t]) for t in ids], flush=True)
        return E, off
    def words(self, E, off, lo, hi, text):
        """The tokens inside text[lo:hi], leaving out tokens that are only punctuation."""
        keep = [k for k, (x, y) in enumerate(off) if x >= lo and y <= hi and y > x and any(ch.isalnum() for ch in text[x:y])]
        return E[keep] if keep else None
    def spans(self, sents):
        out = []
        for s in sents:
            if s['split'] is None: out.append(None); continue
            text, k = s['text'], s['split']
            if self.context:
                E, off = self.doc_tokens(text)
                out.append({'t': self.words(E, off, 0, k, text), 's': self.words(E, off, k, len(text), text),
                            'tt': [text[x:y] for (x, y) in off if x < k and any(ch.isalnum() for ch in text[x:y])],
                            'st': [text[x:y] for (x, y) in off if x >= k and any(ch.isalnum() for ch in text[x:y])]})
            else:
                r = {}
                for key, part in (('t', text[:k]), ('s', text[k:])):
                    E, off = self.doc_tokens(part); r[key] = self.words(E, off, 0, len(part), part)
                    r[key + 't'] = [part[x:y] for (x, y) in off if any(ch.isalnum() for ch in part[x:y])]
                r['tt'], r['st'] = r.pop('tt'), r.pop('st')
                out.append(r)
        return out
    sim = staticmethod(maxsim)

# ---------------------------------------------------------------- the page's rule, with the scorer's closeness
def read_set(scorer, paras):
    sents = [s for p in paras for s in p['sents']]
    R = scorer.spans(sents)
    G = lambda i, k: R[i][k] if R[i] is not None else None
    sim = scorer.sim
    gb, gb2 = [], []
    for i in range(len(sents)):
        if R[i] is None: continue
        for j in range(max(0, i - 12), i - 2):
            if R[j] is None: continue
            gb.append(sim(G(i, 't'), G(j, 's')))
            gb2.append(max(sim(G(i, 's'), G(j, 's')), sim(G(i, 's'), G(j, 't'))))
    gb = sorted(x for x in gb if x is not None); gb2 = sorted(x for x in gb2 if x is not None)
    q = gb[int(0.75 * len(gb))] if len(gb) >= 8 else 0.3
    q2 = gb2[int(0.9 * len(gb2))] if len(gb2) >= 8 else 0.45
    rows, at = [], 0
    for p in paras:
        i0, i1 = at, at + 1; at += len(p['sents'])
        s1 = p['sents'][1]
        if R[i0] is None or R[i1] is None: rows.append({'kind_of_pair': p['kind'], 'case': p['case'], 'kind': 'na'}); continue
        if not s1['cw']: rows.append({'kind_of_pair': p['kind'], 'case': p['case'], 'kind': 'point'}); continue
        ts, tt = sim(G(i1, 't'), G(i0, 's')), sim(G(i1, 't'), G(i0, 't'))
        ls = max(sim(G(i1, 's'), G(i0, 's')), sim(G(i1, 's'), G(i0, 't')))
        top = max(ts, tt)
        kind = 'cold' if top < q else 'both' if abs(ts - tt) < 0.05 else 'chain' if ts > tt else 'same'
        row = {'kind_of_pair': p['kind'], 'case': p['case'], 'kind': kind, 'ts': round(ts, 4), 'tt': round(tt, 4), 'ls': round(ls, 4),
               'gap': round(ls - top, 4) if ls >= q2 else None}
        if 'st' in (R[i1] or {}):
            # which word of the close is nearest to a word of the sentence before, and which word that is
            prev = np.vstack([x for x in (G(i0, 't'), G(i0, 's')) if x is not None]); pw = R[i0]['tt'] + R[i0]['st']
            S = G(i1, 's') @ prev.T; k = int(S.max(1).argmax())
            row['closest_words'] = [R[i1]['st'][k], pw[int(S[k].argmax())], round(float(S[k].max()), 3)]
        rows.append(row)
    return {'fresh_start_below': round(q, 4), 'late_link_at_or_above': round(q2, 4), 'pairs': rows}

GRID = [round(.01 * k, 2) for k in range(1, 61)]  # as run_trials.py
def choose_margin(rows):
    net = [sum((1 if r['kind_of_pair'] == 'late' else -1) for r in rows if r.get('gap') is not None and r['gap'] >= m) for m in GRID]
    top = max(net); runs = []; k = 0
    while k < len(GRID):
        if net[k] == top:
            j = k
            while j + 1 < len(GRID) and net[j + 1] == top: j += 1
            runs.append((k, j)); k = j + 1
        else: k += 1
    lo, hi = max(runs, key=lambda r: (r[1] - r[0], -r[0]))
    return GRID[(lo + hi) // 2], top, [GRID[lo], GRID[hi]]

def count(rows, margin):
    tab = {k: {} for k in order}
    for r in rows:
        kind = 'late' if r.get('gap') is not None and r['gap'] >= margin else r['kind']
        tab[r['kind_of_pair']][kind] = tab[r['kind_of_pair']].get(kind, 0) + 1
    meas = lambda d: sum(v for k, v in d.items() if k not in ('na', 'point'))
    linked = lambda d: sum(d.get(k, 0) for k in ('chain', 'same', 'both'))
    return {'marks_by_kind': tab, 'could_be_measured': {k: meas(tab[k]) for k in order},
            'late_marked_late': tab['late'].get('late', 0), 'front_marked_late': tab['front'].get('late', 0), 'unrelated_marked_late': tab['none'].get('late', 0),
            'front_seen_as_linked': linked(tab['front']), 'unrelated_marked_as_a_fresh_start': tab['none'].get('cold', 0)}

def run(scorer):
    first = read_set(scorer, SP['sets']['link'])
    if a.margin is None: margin, top, tie = choose_margin(first['pairs'])
    else: margin, top, tie = a.margin, None, None
    second = read_set(scorer, SP['sets']['link_heldout'])
    return {'margin': margin, 'margins_that_tie': tie, 'late_caught_less_false_alarms_on_first_set': top,
            'first_set': dict(first, **count(first['pairs'], margin)), 'second_set': dict(second, **count(second['pairs'], margin))}

OUT = {'trial': 26, 'model': a.model, 'spans': os.path.relpath(a.spans, ROOT), 'runs': {}}
try:
    from huggingface_hub import model_info
    OUT['revision'] = model_info(a.model).sha
except Exception as e: OUT['revision'] = 'unknown (' + type(e).__name__ + ')'
for sc in (MiniLM(), Colbert(a.model, False), Colbert(a.model, True)):
    OUT['runs'][sc.name] = run(sc)
    r = OUT['runs'][sc.name]
    print(f"{sc.name:16s} margin {r['margin']}: first set late {r['first_set']['late_marked_late']}/{r['first_set']['could_be_measured']['late']} "
          f"front-false {r['first_set']['front_marked_late']}/{r['first_set']['could_be_measured']['front']}; second set late "
          f"{r['second_set']['late_marked_late']}/{r['second_set']['could_be_measured']['late']}, front-false {r['second_set']['front_marked_late']}/"
          f"{r['second_set']['could_be_measured']['front']}, fresh starts {r['second_set']['unrelated_marked_as_a_fresh_start']}/{r['second_set']['could_be_measured']['none']}, "
          f"front linked {r['second_set']['front_seen_as_linked']}/{r['second_set']['could_be_measured']['front']}", flush=True)
net = lambda n: OUT['runs'][n]['late_caught_less_false_alarms_on_first_set']
OUT['judged'] = 'colbert-alone' if net('colbert-alone') > net('colbert-context') else 'colbert-context'
OUT['judged_because'] = 'more late links caught less false alarms on the first set; colbert-context if they tie (fixed before the second set was scored)'
j = OUT['runs'][OUT['judged']]['second_set']
OUT['marks'] = {'late_marked_late': [j['late_marked_late'], j['could_be_measured']['late'], 'at least 5 of 7'],
                'front_marked_late': [j['front_marked_late'], j['could_be_measured']['front'], 'at most 1 of 7'],
                'unrelated_marked_as_a_fresh_start': [j['unrelated_marked_as_a_fresh_start'], j['could_be_measured']['none'], 'at least 5 of 6']}
print('judged:', OUT['judged'], json.dumps(OUT['marks']))
if a.out: io.open(a.out, 'w', encoding='utf-8').write(json.dumps(OUT, ensure_ascii=False, indent=1) + '\n')
