#!/usr/bin/env python3
"""Route S of job 9 (docs/decision-model-plan.md): a decision model, read from one pass.

    python3 tools/trials/decision_trial.py --set t1-tuning --backend hf  --model Qwen/Qwen3.5-0.8B
    python3 tools/trials/decision_trial.py --set t1        --backend mlx --model mlx-community/Qwen3.5-0.8B-MLX-8bit [--adapter FOLDER]
    python3 tools/trials/decision_trial.py --set t3 --gum GUM-FOLDER --backend hf --model ... --out docs/trials/results-decision-NAME-t3.json
    python3 tools/trials/decision_trial.py --set t2 --show 2                       print the first two prompts, run nothing
    python3 tools/trials/decision_trial.py --set t1 --scores FILE                  score probabilities saved by --save

Sets: gap-dev (GAP's validation file, 454 questions, development data on which settings may be chosen), t1-tuning (the 4
tuning paragraphs of trial 14), t1 (its 12 held-out paragraphs), t2 (24 paragraphs written and
frozen before any training, tools/trials/coref_cases_t2.json), t3 (every pronoun and pointer in GUM's 18 academic
documents, tools/trials/coref_t3_gum_academic.json, rebuilt from a GUM folder at the commit the file names).

For t1 and t2 the question is put about the planted pronoun, and a case the file sets aside after the second reading is
left out. The options are the entities the key names before the
planted sentence, each shown by its first naming, in an order shuffled by the case's id, and "none of these" last. The
paragraph runs to the end of the planted sentence. This is stage A of the plan: the options come from the key.

The model reads the prompt once. The probabilities of the option letters at the next position are read and renormalised
over the letters offered; nothing is generated. --chat wraps the prompt in the model's chat template, with thinking off
where the template has a switch for it, and reads the letters without a leading space. With --prefill as well, the
question goes in the user's turn without 'Answer:', the model's reply is begun with 'Answer:', and the letters are read with
a leading space, as in the plain prompt. The share of the whole next-token
probability that falls on the offered letters is reported too, to show whether the model has taken up the format.

Marks, set in the plan before any run:
  t1  at least 9 of 12 right, and at least 4 of the 6 where the owner is not the subject of the sentence before
  t2  at least 18 of 24 right, and at least 8 of the 12 where it is not
      (with cases set aside, the same shares of what is left, rounded up: 17 of 22, and 7 of 10)
  t3  of the pronouns it links (its top choice is not "none of these"), at least 85 in 100 linked as GUM links them;
      pointers right in at least two in three; and for each kind, a share right at least 15 points above the rule
      "the subject of the sentence before" and the rule "the nearest option that fits"
For t3 it also reports, for lines from 0.5 to 0.95 on the top probability, how many items are shown and how many of
those are right; the line for silence is chosen on development data, not here.
"""
import argparse, hashlib, io, json, math, os, random, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import decision_items as D

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap = argparse.ArgumentParser()
ap.add_argument('--set', required=True, choices=['gap-dev', 'file', 't1-tuning', 't1', 't2', 't3']); ap.add_argument('--gum', default=''); ap.add_argument('--gap', default=''); ap.add_argument('--file', default='', help='with --set file: a JSONL of prompt and completion, such as dev-common.jsonl')
ap.add_argument('--backend', choices=['hf', 'mlx', 'fake'], default=None); ap.add_argument('--model', default=''); ap.add_argument('--adapter', default='')
ap.add_argument('--chat', action='store_true'); ap.add_argument('--prefill', action='store_true', help='with --chat: the question goes in the user turn and the reply begins with "Answer:"'); ap.add_argument('--debug', type=int, default=0, help='print the end of the first N prompts as the model reads them, and its ten likeliest next tokens'); ap.add_argument('--device', default=''); ap.add_argument('--fake', default='')
ap.add_argument('--show', type=int, default=0); ap.add_argument('--scores', default=''); ap.add_argument('--save', default=''); ap.add_argument('--out', default='')
ap.add_argument('--limit', type=int, default=0, help='only the first N items, to time a run')
a = ap.parse_args()

# ---------------------------------------------------------------- the items
def at(sent, text, nth):
    import re
    k = 0
    for m in re.finditer(r'(?<![A-Za-z0-9])' + re.escape(text) + r'(?![A-Za-z0-9])', sent):
        if k == nth: return m.start()
        k += 1
    return -1

def case_items(path, part):
    F = json.load(io.open(os.path.join(ROOT, path), encoding='utf-8')); C = F[part]; out = []; aside = set(F.get('set_aside', [])) if part == 'heldout' else set()
    for c in C:
        if c['id'] in aside: continue
        M = c['mentions']; p = M[c['planted']]; s = p['s']
        sents = list(c['sentences'][:s + 1]); pos = at(sents[s], p['text'], p['nth'])
        sents[s] = sents[s][:pos] + '[' + p['text'] + ']' + sents[s][pos + len(p['text']):]
        named = []
        for m in M:
            if m['how'] == 'name' and m['s'] < s and m['e'] not in [e for e, _ in named]: named.append((m['e'], m['text']))
        named = D.shuffled(named, c['id'])
        labels = [t for _, t in named] + [D.NONE]; eids = [e for e, _ in named] + [None]
        other = 'B' if p['e'] == 'A' else 'A'
        out.append({'id': c['id'], 'kind': 'pronoun', 'prompt': D.prompt(' '.join(sents), p['text'], labels), 'eids': eids, 'answer': p['e'],
                    'owner_is_previous_subject': c['owner_is_previous_subject'], 'rule_subject_before': p['e'] if c['owner_is_previous_subject'] else other})
    return out

def t3_items():
    S = json.load(io.open(os.path.join(ROOT, 'tools/trials/coref_t3_gum_academic.json'), encoding='utf-8'))
    if not a.gum: sys.exit('--set t3 needs --gum, a GUM folder at commit %s' % S['gum_commit'])
    have = D.gum_commit(a.gum)
    if have and have != S['gum_commit']: print('warning: GUM folder is at %s, and T3 was built at %s' % (have[:8], S['gum_commit'][:8]), file=sys.stderr)
    cache, out = {}, []
    for it in S['items']:
        if it['doc'] not in cache: cache[it['doc']] = D.read_gum(a.gum, it['doc'])[0]
        p, eids = D.gum_render(cache[it['doc']], it)
        out.append({'id': it['id'], 'kind': it['kind'], 'prompt': p, 'eids': eids, 'answer': it['answer'], 'rule_subject_before': it['rule_subject_before'], 'rule_nearest_that_fits': it['rule_nearest_that_fits']})
    return out

def gap_items():
    if not a.gap: sys.exit('--set gap-dev needs --gap, the folder of GAP (github.com/google-research-datasets/gap-coreference)')
    out = []
    for n, r in enumerate(D.gap_rows(os.path.join(a.gap, 'gap-validation.tsv'))):
        k = sum(1 for l in r['prompt'].split('\n') if len(l) > 2 and l[1:3] == '. ' and l[0] in D.LETTERS)
        eids = list(D.LETTERS[:k - 1]) + [None]; ans = r['completion'].strip()
        out.append({'id': 'gap-validation-%d' % n, 'kind': 'pronoun', 'prompt': r['prompt'], 'eids': eids, 'answer': None if ans == D.LETTERS[k - 1] else ans, 'rule_subject_before': None})
    return out

def file_items():
    out = []
    for n, line in enumerate(io.open(a.file, encoding='utf-8')):
        r = json.loads(line); k = sum(1 for l in r['prompt'].split('\n') if len(l) > 2 and l[1:3] == '. ' and l[0] in D.LETTERS)
        eids = list(D.LETTERS[:k - 1]) + [None]; ans = r['completion'].strip()
        out.append({'id': '%s-%d' % (r.get('source', 'item'), n), 'kind': r.get('source', 'item'), 'prompt': r['prompt'], 'eids': eids, 'answer': None if ans == D.LETTERS[k - 1] else ans, 'rule_subject_before': None})
    return out

items = {'file': file_items, 'gap-dev': gap_items, 't1-tuning': lambda: case_items('tools/trials/coref_cases.json', 'tuning'), 't1': lambda: case_items('tools/trials/coref_cases.json', 'heldout'),
         't2': lambda: case_items('tools/trials/coref_cases_t2.json', 'heldout'), 't3': t3_items}[a.set]()
if a.limit: items = items[:a.limit]
if a.show:
    for it in items[:a.show]: print('-----', it['id'], 'answer:', D.LETTERS[it['eids'].index(it['answer'])]); print(it['prompt'])
    sys.exit(0)

# ---------------------------------------------------------------- the model
def softmax(xs):
    m = max(xs); e = [math.exp(x - m) for x in xs]; s = sum(e); return [x / s for x in e]

def letters_hf():
    import torch
    from transformers import AutoTokenizer
    dev = a.device or ('mps' if torch.backends.mps.is_available() else 'cuda' if torch.cuda.is_available() else 'cpu')
    tok = AutoTokenizer.from_pretrained(a.model)
    try:
        from transformers import AutoModelForCausalLM; model = AutoModelForCausalLM.from_pretrained(a.model, torch_dtype=torch.bfloat16 if dev != 'cpu' else torch.float32)
    except Exception:
        from transformers import AutoModelForImageTextToText; model = AutoModelForImageTextToText.from_pretrained(a.model, torch_dtype=torch.bfloat16 if dev != 'cpu' else torch.float32)
    if a.adapter:
        from peft import PeftModel; model = PeftModel.from_pretrained(model, a.adapter)
    model = model.to(dev).eval()
    def ids_of(text): return tok(text, return_tensors='pt', add_special_tokens=not a.chat)['input_ids'].to(dev)
    def last_logits(text):
        with torch.no_grad(): return model(input_ids=ids_of(text)).logits[0, -1].float()
    return tok, last_logits, (lambda v, i: v[i].item()), (lambda v: torch.logsumexp(v, 0).item()), dev

def letters_mlx():
    import mlx.core as mx
    from mlx_lm import load
    model, tok = load(a.model, adapter_path=a.adapter or None)
    def last_logits(text):
        ids = tok.encode(text) if not a.chat else tok.encode(text, add_special_tokens=False)
        return model(mx.array(ids)[None])[0, -1].astype(mx.float32)
    return tok, last_logits, (lambda v, i: v[i].item()), (lambda v: mx.logsumexp(v).item()), 'mlx'

def wrap(tok, p):
    if not a.chat: return p
    user = p[:-len('Answer:')].rstrip() if a.prefill else p
    for kw in ({'enable_thinking': False}, {}):
        try: return tok.apply_chat_template([{'role': 'user', 'content': user}], tokenize=False, add_generation_prompt=True, **kw) + ('Answer:' if a.prefill else '')
        except TypeError: continue
    sys.exit('the tokenizer has no chat template')

def letter_ids(tok):
    ids = []
    for L in D.LETTERS:
        e = tok.encode(L if a.chat and not a.prefill else ' ' + L, add_special_tokens=False)
        if len(e) != 1: sys.exit('the letter %r is %d tokens for this tokenizer; the reading needs one' % (L, len(e)))
        ids.append(e[0])
    return ids

probs, mass, t0, load_secs = {}, {}, time.time(), None
if a.scores:
    S = json.load(io.open(a.scores, encoding='utf-8')); probs = S['probabilities']; mass = S.get('letter_mass', {}); name = S.get('model', os.path.basename(a.scores)); dev = S.get('device')
elif a.backend == 'fake':
    F = json.load(io.open(a.fake, encoding='utf-8')); name = 'fake:' + os.path.basename(a.fake); dev = None
    for it in items: probs[it['id']] = softmax(F[it['id']][:len(it['eids'])])
elif a.backend:
    tok, last, pick, lse, dev = (letters_hf if a.backend == 'hf' else letters_mlx)(); L = letter_ids(tok); name = a.model + (' + ' + a.adapter if a.adapter else '')
    load_secs = round(time.time() - t0, 1); t0 = time.time()
    for n, it in enumerate(items):
        text = wrap(tok, it['prompt']); v = last(text); xs = [pick(v, L[i]) for i in range(len(it['eids']))]
        if n < a.debug:
            z = lse(v)
            try: import torch; vals, idx = torch.topk(v, 10); top = list(zip(idx.tolist(), vals.tolist()))
            except Exception:
                import mlx.core as mx; idx = mx.argsort(-v)[:10].tolist(); top = [(i, v[i].item()) for i in idx]
            print('----- %s, the end of what the model reads:' % it['id'], file=sys.stderr); print(repr(text[-160:]), file=sys.stderr)
            print('  likeliest next tokens: ' + ', '.join('%r %.3f' % (tok.decode([i]), math.exp(x - z)) for i, x in top), file=sys.stderr)
        probs[it['id']] = softmax(xs); mass[it['id']] = math.exp(math.log(sum(math.exp(x - max(xs)) for x in xs)) + max(xs) - lse(v))
        if n % 25 == 0: print('%d of %d, %.0f s' % (n + 1, len(items), time.time() - t0), file=sys.stderr)
else: sys.exit('Give --backend, --scores or --show.')
secs = round(time.time() - t0, 1)
if a.save: json.dump({'model': name, 'set': a.set, 'chat': a.chat, 'prefill': a.prefill, 'device': dev, 'probabilities': probs, 'letter_mass': mass}, io.open(a.save, 'w', encoding='utf-8'))

# ---------------------------------------------------------------- the score
rows = []
for it in items:
    P = probs[it['id']]; k = max(range(len(P)), key=lambda i: P[i]); pick = it['eids'][k]
    rows.append({'id': it['id'], 'kind': it['kind'], 'n_options': len(P), 'chose': D.LETTERS[k], 'answer': D.LETTERS[it['eids'].index(it['answer'])], 'right': pick == it['answer'],
                 'chose_none': pick is None, 'p_top': round(P[k], 4), 'letter_mass': round(mass[it['id']], 4) if it['id'] in mass else None,
                 'owner_is_previous_subject': it.get('owner_is_previous_subject'), 'rule_subject_before_right': it['rule_subject_before'] == it['answer'],
                 'rule_nearest_that_fits_right': (it['rule_nearest_that_fits'] == it['answer']) if 'rule_nearest_that_fits' in it else None})
n = len(rows); right = sum(r['right'] for r in rows)
OUT = {'note': 'Route S of job 9 in docs/decision-model-plan.md, from tools/trials/decision_trial.py.', 'set': a.set, 'model': name, 'backend': a.backend or 'scores', 'chat': a.chat, 'prefill': a.prefill,
       'device': dev, 'seconds_to_load': load_secs, 'seconds': secs if a.backend not in (None, 'fake') else None, 'items': n, 'right': right,
       'letters_chosen': {L: sum(r['chose'] == L for r in rows) for L in D.LETTERS if any(r['chose'] == L for r in rows)},
       'mean_share_of_probability_on_the_offered_letters': round(sum(r['letter_mass'] for r in rows if r['letter_mass'] is not None) / max(1, sum(r['letter_mass'] is not None for r in rows)), 3) if mass else None}
if a.set == 'file':
    OUT['file'] = os.path.basename(a.file); OUT['by_source'] = {s: {'items': sum(1 for r in rows if r['kind'] == s), 'right': sum(r['right'] for r in rows if r['kind'] == s)} for s in sorted({r['kind'] for r in rows})}; OUT['mark'] = None
elif a.set == 'gap-dev':
    OUT['chose_none'] = sum(r['chose_none'] for r in rows); OUT['answer_is_none'] = sum(r['answer'] == D.LETTERS[r['n_options'] - 1] for r in rows); OUT['mark'] = None
elif a.set in ('t1-tuning', 't1', 't2'):
    ps = [r for r in rows if r['owner_is_previous_subject']]; nps = [r for r in rows if not r['owner_is_previous_subject']]
    OUT.update({'where_the_owner_is_the_subject_before': {'right': sum(r['right'] for r in ps), 'of': len(ps)}, 'where_it_is_not': {'right': sum(r['right'] for r in nps), 'of': len(nps)},
                'chose_none': sum(r['chose_none'] for r in rows), 'rule_subject_of_the_sentence_before': {'right': sum(r['rule_subject_before_right'] for r in rows), 'of': n}})
    # the plan's marks are 9 of 12 and 4 of 6 (T1), 18 of 24 and 8 of 12 (T2); with cases set aside after the second reading
    # they keep their shares, rounded up
    share = {'t1': (9 / 12, 4 / 6), 't2': (18 / 24, 8 / 12)}.get(a.set)
    need = (math.ceil(share[0] * n - 1e-9), math.ceil(share[1] * len(nps) - 1e-9)) if share else None
    OUT['mark'] = {'right_needed': need[0], 'where_it_is_not_needed': need[1], 'met': right >= need[0] and OUT['where_it_is_not']['right'] >= need[1]} if need else None
else:
    by = {}
    for k in ('pronoun', 'pointer'):
        R = [r for r in rows if r['kind'] == k]; linked = [r for r in R if not r['chose_none']]
        share = lambda xs, f: round(sum(f(r) for r in xs) / max(1, len(xs)), 3)
        by[k] = {'items': len(R), 'right': sum(r['right'] for r in R), 'share_right': share(R, lambda r: r['right']), 'linked': len(linked), 'right_of_linked': sum(r['right'] for r in linked),
                 'share_right_of_linked': share(linked, lambda r: r['right']), 'answer_is_none': sum(r['answer'] == D.LETTERS[r['n_options'] - 1] for r in R),
                 'rule_subject_before': share(R, lambda r: r['rule_subject_before_right']), 'rule_nearest_that_fits': share(R, lambda r: r['rule_nearest_that_fits_right'])}
        by[k]['beats_both_rules_by_15_points'] = by[k]['share_right'] >= max(by[k]['rule_subject_before'], by[k]['rule_nearest_that_fits']) + 0.15
    OUT['by_kind'] = by
    OUT['mark'] = {'pronouns_right_of_linked_needed': 0.85, 'pointers_right_needed': round(2 / 3, 3),
                   'met': by['pronoun']['share_right_of_linked'] >= 0.85 and by['pointer']['share_right'] >= 2 / 3 and by['pronoun']['beats_both_rules_by_15_points'] and by['pointer']['beats_both_rules_by_15_points']}
    OUT['lines_for_silence'] = [{'line': t, 'shown': sum(r['p_top'] >= t for r in rows), 'right_of_shown': sum(r['right'] for r in rows if r['p_top'] >= t)} for t in (0.5, 0.6, 0.7, 0.8, 0.9, 0.95)]
OUT['rows'] = rows
print(json.dumps({k: v for k, v in OUT.items() if k != 'rows'}, indent=1))
if a.out: json.dump(OUT, io.open(a.out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False); print('wrote', a.out)
