#!/usr/bin/env python3
"""Train the link model (docs/link-model-plan.md): a copy of all-MiniLM-L6-v2, taught on GUM's pairs that an opening
which names, in other words, something the sentence before named, is linked to that sentence.

    python3 tools/trials/link_train.py --data model/trial/link-data --gum model/trial/gum --arm L1 --name L1
    python3 tools/trials/link_train.py --data model/trial/link-data --gum model/trial/gum --arm L2 --name L2
    python3 tools/trials/link_train.py ... --limit 64 --name smoke        # a short run to check the setup; its record goes to model/trial/

It reads train.jsonl from --data (made by link_pairs.py pairs). L1 trains on the CC BY genres (court, news, interview);
L2 on those and the CC BY-SA genres (bio, voyage). The settings are fixed here, before any run, and are this page's own
working values, not tuned on any test: CoSENTLoss with scale 20 on the labelled pairs; batches of up to 32 pairs, all
from one document, the documents in an order shuffled with seed 20261201 and each document's pairs shuffled with it;
AdamW at a learning rate of 2e-5, warm-up over the first 10% of updates, then a linear fall to 0; up to 4 passes;
inputs cut at 128 tokens; the model's own mean of token vectors, normalized. --loss mnrl is the one further arm the plan
allows if L1 fails: MultipleNegativesRankingLoss on (part, linked part, unlinked part) from one document.

After each pass, and before the first, the model reads the dev documents of all five genres as the page does, the
same documents for both arms
(link_trial.py), and the pass with the most dev openings of kinds 3 and 6 read right is kept. The stop rule of the plan
is applied to it: at least 3 more right than the start model, with no more than 1 fewer fresh starts. No test set is
read here. The model goes to model/trial/link-models/NAME, which git ignores, and a record of the run to
docs/trials/train-link-NAME.json.
"""
import argparse, io, json, math, os, random, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'trials'))
ap = argparse.ArgumentParser()
ap.add_argument('--model', default='sentence-transformers/all-MiniLM-L6-v2'); ap.add_argument('--data', required=True); ap.add_argument('--gum', required=True)
ap.add_argument('--arm', choices=['L1', 'L2'], required=True); ap.add_argument('--loss', choices=['cosent', 'mnrl'], default='cosent')
ap.add_argument('--name', required=True); ap.add_argument('--limit', type=int, default=0); ap.add_argument('--device', default='')
a = ap.parse_args()
SET = {'loss': a.loss, 'scale': 20.0, 'batch': 32, 'batches': 'one document each', 'learning_rate': 2e-5, 'warmup_share': 0.10, 'passes': 4,
       'max_tokens': 128, 'seed': 20261201, 'arm': a.arm, 'genres': ['court', 'news', 'interview'] + (['bio', 'voyage'] if a.arm == 'L2' else []),
       'dev_genres': ['court', 'news', 'interview', 'bio', 'voyage']}   # both arms are read on the same dev documents, so that they can be compared

import torch
from sentence_transformers import SentenceTransformer
try: from sentence_transformers.sentence_transformer.losses import CoSENTLoss, MultipleNegativesRankingLoss
except ImportError: from sentence_transformers.losses import CoSENTLoss, MultipleNegativesRankingLoss
import link_trial as LT

dev = a.device or ('mps' if torch.backends.mps.is_available() else 'cuda' if torch.cuda.is_available() else 'cpu')
torch.manual_seed(SET['seed'])
model = SentenceTransformer(a.model, device=dev); model.max_seq_length = SET['max_tokens']
prep = getattr(model, 'preprocess', None) or model.tokenize
loss_fn = CoSENTLoss(model, scale=SET['scale']) if a.loss == 'cosent' else MultipleNegativesRankingLoss(model)

rows = [json.loads(l) for l in io.open(os.path.join(a.data, 'train.jsonl'), encoding='utf-8') if l.strip()]
rows = [r for r in rows if r['genre'] in SET['genres']]
rnd = random.Random(SET['seed'])
def batches():
    by = {}
    for r in rows: by.setdefault(r['doc'], []).append(r)
    docs = sorted(by); rnd.shuffle(docs); out = []
    for d in docs:
        R = by[d][:]; rnd.shuffle(R)
        if a.loss == 'mnrl':                                  # (part, linked part, unlinked part), the unlinked one paired with the same part
            neg = {}
            for r in R:
                if not r['label']: neg.setdefault(r['a'], []).append(r['b'])
            R = [(r['a'], r['b'], neg[r['a']][0]) for r in R if r['label'] and neg.get(r['a'])]
        out += [R[i:i + SET['batch']] for i in range(0, len(R), SET['batch'])]
    return out
plan = batches()
if a.limit: plan = plan[:max(1, a.limit // SET['batch'])]
updates = len(plan) * (1 if a.limit else SET['passes']); warm = max(1, int(SET['warmup_share'] * updates))
opt = torch.optim.AdamW(model.parameters(), lr=SET['learning_rate'])
sched = torch.optim.lr_scheduler.LambdaLR(opt, lambda s: (s + 1) / warm if s < warm else max(0.0, (updates - s) / max(1, updates - warm)))

class Live:
    """link_trial's encoder, reading with the model as it is now."""
    def __init__(self): self.cache = {}
    def add(self, texts):
        new = sorted({t for t in texts if t and t not in self.cache})
        if new:
            model.eval()
            with torch.no_grad():
                for t, v in zip(new, model.encode(new, batch_size=32, normalize_embeddings=True, convert_to_numpy=True)): self.cache[t] = [float(x) for x in v]
            model.train()
    def __call__(self, t): return self.cache[t]

def feats(texts):
    f = prep(list(texts)); return {k: (v.to(dev) if hasattr(v, 'to') else v) for k, v in f.items()}

log = {'note': 'A run of tools/trials/link_train.py for the link model (docs/link-model-plan.md).', 'model': a.model, 'name': a.name, 'settings': SET, 'device': dev,
       'pairs': {'linked': sum(r['label'] for r in rows), 'not_linked': sum(not r['label'] for r in rows)}, 'batches_per_pass': len(plan), 'updates': updates,
       'manifest': json.load(io.open(os.path.join(a.data, 'manifest.json'), encoding='utf-8')), 'checks': [], 'loss_by_update': []}
def check(p):
    t0 = time.time(); m = LT.dev_measure(Live(), a.gum, SET['dev_genres']); m['pass'] = p; m['seconds'] = round(time.time() - t0, 1)
    m['right'] = m['kind3_right'] + m['kind6_right']; log['checks'].append(m)
    print('pass %d: dev openings in other words read as linked %d of %d, fresh starts read as fresh %d of %d' % (p, m['kind3_right'], m['kind3_of'], m['kind6_right'], m['kind6_of']), file=sys.stderr)
    return m
start = check(0); best = start; out_dir = os.path.join(ROOT, 'model', 'trial', 'link-models', a.name)
model.train(); t0 = time.time(); step = 0
for p in range(1, (1 if a.limit else SET['passes']) + 1):
    if p > 1: plan = batches()
    for B in plan:
        if a.loss == 'cosent':
            loss = loss_fn([feats(r['a'] for r in B), feats(r['b'] for r in B)], torch.tensor([float(r['label']) for r in B], device=dev))
        else:
            loss = loss_fn([feats(x[0] for x in B), feats(x[1] for x in B), feats(x[2] for x in B)], None)
        loss.backward(); opt.step(); sched.step(); opt.zero_grad(); step += 1; log['loss_by_update'].append(round(loss.item(), 4))
        if step % 20 == 0: print('update %d of %d, loss %.3f, %.0f s' % (step, updates, sum(log['loss_by_update'][-20:]) / 20, time.time() - t0), file=sys.stderr)
    m = check(p)
    if m['right'] > best['right'] and not a.limit: best = m; model.save(out_dir)
log['seconds_training'] = round(time.time() - t0, 1)
gain = best['right'] - start['right']; lost6 = start['kind6_right'] - best['kind6_right']
log['kept'] = {'pass': best['pass'], 'model': os.path.relpath(out_dir, ROOT) if best['pass'] and not a.limit else None, 'dev_right': best['right'], 'start_dev_right': start['right']}
log['stop_rule'] = {'rule': 'at least 3 more dev openings of kinds 3 and 6 read right than the start model, with no more than 1 fewer fresh starts',
                    'gain': gain, 'fewer_fresh_starts': lost6, 'met': gain >= 3 and lost6 <= 1}
if a.limit: log['note'] += ' A short run on %d batches to check the setup; nothing was kept.' % len(plan)
print(json.dumps({k: v for k, v in log.items() if k not in ('loss_by_update', 'manifest', 'checks')}, indent=1))
rec = os.path.join(ROOT, 'model', 'trial', 'train-link-%s.json' % a.name) if a.limit else os.path.join(ROOT, 'docs', 'trials', 'train-link-%s.json' % a.name)   # a short run's record is not kept in git
json.dump(log, io.open(rec, 'w', encoding='utf-8'), indent=1); print('wrote', os.path.relpath(rec, ROOT))
