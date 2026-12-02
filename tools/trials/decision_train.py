#!/usr/bin/env python3
"""Train a decision model for route S of job 9 (docs/decision-model-plan.md): LoRA on a Qwen3.5 model, taught to answer
the one prompt of decision_items.py with one letter.

    python3 tools/trials/decision_train.py --model Qwen/Qwen3.5-0.8B --data model/trial/decision-data-gap --limit 500 --name timing
    python3 tools/trials/decision_train.py --model Qwen/Qwen3.5-0.8B --data model/trial/decision-data-gap --name 0.8B-gap

It reads train.jsonl, valid.jsonl and dev-common.jsonl from --data (made by decision_items.py train). For each question it
reads the prompt in one pass, in the plain form (no chat template), and the loss is the cross-entropy of the answer's
letter, with a leading space, at the next position. Only that one token is learned; the prompt is not. The trained model is
read the same way: decision_trial.py with --adapter and without --chat.

Settings, fixed before any run (this page's own working values, not tuned on any test): LoRA rank 16, alpha 32, dropout
0.05, on every linear layer but the output; AdamW, learning rate 2e-4, warm-up over the first 5% of updates, then a linear
fall to 0; 8 questions to an update; one pass over the training questions, in an order shuffled with seed 20261201;
questions longer than 1,024 tokens left out and counted. --dtype bfloat16 halves the memory the weights take, for a
model too large to train in float32 on the trial computer; a run in bfloat16 is a different setting and its record says so. Every --check updates (and at the end) the model is read on
dev-common.jsonl, the same development questions for every mix, and the adapter that did best there is kept. No test set
is read here.

The adapter goes to model/trial/adapters/NAME, which git ignores, and a record of the run to
docs/trials/train-decision-NAME.json: the settings, the data's manifest, the time, the loss, and how the model did on
dev-common.jsonl at each check.
"""
import argparse, io, json, math, os, random, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LETTERS = 'ABCDEFGH'
ap = argparse.ArgumentParser()
ap.add_argument('--model', required=True); ap.add_argument('--data', required=True); ap.add_argument('--name', required=True)
ap.add_argument('--limit', type=int, default=0, help='train on the first N questions only, to time a run; nothing is kept')
ap.add_argument('--check', type=int, default=150, help='read dev-common.jsonl every N updates'); ap.add_argument('--device', default='')
ap.add_argument('--dtype', choices=['float32', 'bfloat16'], default='float32'); ap.add_argument('--max-tokens', type=int, default=1024)
ap.add_argument('--empty-cache', type=int, default=10, help='on Apple silicon, give back unused graphics memory every N updates (0: never)')
a = ap.parse_args()
SET = {'lora_rank': 16, 'lora_alpha': 32, 'lora_dropout': 0.05, 'target_modules': 'all-linear', 'learning_rate': 2e-4, 'warmup_share': 0.05,
       'questions_per_update': 8, 'epochs': 1, 'seed': 20261201, 'max_tokens': a.max_tokens, 'dtype': a.dtype, 'form': 'plain'}

import torch
from transformers import AutoTokenizer
from peft import LoraConfig, get_peft_model
dev = a.device or ('mps' if torch.backends.mps.is_available() else 'cuda' if torch.cuda.is_available() else 'cpu')
dt = torch.float32 if a.dtype == 'float32' else torch.bfloat16
tok = AutoTokenizer.from_pretrained(a.model)
try:
    from transformers import AutoModelForCausalLM; model = AutoModelForCausalLM.from_pretrained(a.model, dtype=dt)
except Exception:
    from transformers import AutoModelForImageTextToText; model = AutoModelForImageTextToText.from_pretrained(a.model, dtype=dt)
model = get_peft_model(model, LoraConfig(r=SET['lora_rank'], lora_alpha=SET['lora_alpha'], lora_dropout=SET['lora_dropout'], target_modules='all-linear', task_type='CAUSAL_LM'))
model.to(dev)
trainable = sum(p.numel() for p in model.parameters() if p.requires_grad); total = sum(p.numel() for p in model.parameters())
LID = []
for L in LETTERS:
    e = tok.encode(' ' + L, add_special_tokens=False)
    if len(e) != 1: sys.exit('the letter %r is %d tokens for this tokenizer' % (L, len(e)))
    LID.append(e[0])

def load(f):
    rows = [json.loads(l) for l in io.open(os.path.join(a.data, f), encoding='utf-8') if l.strip()]
    out, long = [], 0
    for r in rows:
        ids = tok(r['prompt'], return_tensors='pt', add_special_tokens=True)['input_ids'][0]
        if len(ids) > a.max_tokens: long += 1; continue
        k = sum(1 for l in r['prompt'].split('\n') if len(l) > 2 and l[1:3] == '. ' and l[0] in LETTERS)
        out.append({'ids': ids, 'answer': LETTERS.index(r['completion'].strip()), 'n': k, 'source': r.get('source', '')})
    return out, long

train, long_train = load('train.jsonl'); common, long_common = load('dev-common.jsonl')
random.Random(SET['seed']).shuffle(train)
if a.limit: train = train[:a.limit]
updates = math.ceil(len(train) / SET['questions_per_update']); warm = max(1, int(SET['warmup_share'] * updates))
opt = torch.optim.AdamW([p for p in model.parameters() if p.requires_grad], lr=SET['learning_rate'])
sched = torch.optim.lr_scheduler.LambdaLR(opt, lambda s: (s + 1) / warm if s < warm else max(0.0, (updates - s) / max(1, updates - warm)))

def read_common():
    model.eval(); right = 0; by = {}
    with torch.no_grad():
        for q in common:
            v = model(input_ids=q['ids'][None].to(dev)).logits[0, -1].float()
            k = max(range(q['n']), key=lambda i: v[LID[i]].item()); ok = k == q['answer']; right += ok
            s = by.setdefault(q['source'], [0, 0]); s[0] += ok; s[1] += 1
    model.train(); return right, {k: {'right': v[0], 'of': v[1]} for k, v in by.items()}

log = {'note': 'A run of tools/trials/decision_train.py for route S of job 9 (docs/decision-model-plan.md).', 'model': a.model, 'name': a.name, 'settings': SET, 'device': dev,
       'trainable_parameters': trainable, 'parameters': total, 'questions': len(train), 'left_out_longer_than_max_tokens': {'train': long_train, 'dev_common': long_common},
       'updates': updates, 'manifest': json.load(io.open(os.path.join(a.data, 'manifest.json'), encoding='utf-8')), 'checks': [], 'loss_by_update': []}
t0 = time.time(); r0, b0 = read_common(); log['checks'].append({'update': 0, 'dev_common_right': r0, 'of': len(common), 'by_source': b0, 'seconds': round(time.time() - t0, 1)})
print('before training: %d of %d right on dev-common (%.0f s)' % (r0, len(common), time.time() - t0), file=sys.stderr)
best = (r0, 0); out_dir = os.path.join(ROOT, 'model', 'trial', 'adapters', a.name)
model.train(); t0 = time.time(); step = 0; run = 0.0
for i, q in enumerate(train):
    logits = model(input_ids=q['ids'][None].to(dev)).logits[0, -1].float()
    loss = torch.nn.functional.cross_entropy(logits[None], torch.tensor([LID[q['answer']]], device=dev)) / SET['questions_per_update']
    loss.backward(); run += loss.item()
    if (i + 1) % SET['questions_per_update'] == 0 or i + 1 == len(train):
        opt.step(); sched.step(); opt.zero_grad(); step += 1; log['loss_by_update'].append(round(run, 4)); run = 0.0
        if dev == 'mps' and a.empty_cache and step % a.empty_cache == 0: torch.mps.empty_cache()
        if step % 10 == 0:
            mem = ', %.1f GB in use on the graphics processor' % (torch.mps.driver_allocated_memory() / 1e9) if dev == 'mps' else ''
            print('update %d of %d, loss %.3f, %.0f s%s' % (step, updates, sum(log['loss_by_update'][-10:]) / 10, time.time() - t0, mem), file=sys.stderr)
            log.setdefault('progress', []).append({'update': step, 'seconds': round(time.time() - t0, 1), 'gb': round(torch.mps.driver_allocated_memory() / 1e9, 2) if dev == 'mps' else None})
        if step % a.check == 0 or step == updates:
            r, b = read_common(); log['checks'].append({'update': step, 'dev_common_right': r, 'of': len(common), 'by_source': b, 'seconds': round(time.time() - t0, 1)})
            print('update %d: %d of %d right on dev-common' % (step, r, len(common)), file=sys.stderr)
            if r > best[0] and not a.limit: best = (r, step); model.save_pretrained(out_dir)
log['seconds_training'] = round(time.time() - t0, 1); log['seconds_per_question'] = round(log['seconds_training'] / max(1, len(train)), 3)
log['kept'] = {'update': best[1], 'dev_common_right': best[0], 'adapter': os.path.relpath(out_dir, ROOT) if best[1] else None}
if a.limit: log['note'] += ' A timing run on %d questions; no adapter was kept.' % a.limit
print(json.dumps({k: v for k, v in log.items() if k not in ('loss_by_update', 'manifest')}, indent=1))
rec = os.path.join(ROOT, 'docs', 'trials', 'train-decision-%s.json' % a.name)
json.dump(log, io.open(rec, 'w', encoding='utf-8'), indent=1); print('wrote', os.path.relpath(rec, ROOT))
if a.limit: print('%d questions took %.0f s, so the %s would take about %.0f minutes, with checks' % (len(train), log['seconds_training'], 'whole run', log['seconds_per_question'] * len(load('train.jsonl')[0]) / 60))
