#!/usr/bin/env python3
"""A look, after trial 24, at the three kinds of model that trial did not read: GPT-2 small, distilgpt2 and the Ettin decoders.

    python3 tools/trials/surprise_look.py               all five models; writes docs/trials/results-surprise-look.json
    python3 tools/trials/surprise_look.py --models openai-community/gpt2

The arithmetic, the scores, the picks and the counting are those of tools/trials/surprise_trial.py, imported unchanged, so
that trial's recorded hash still holds. Only the loader differs: it reads any causal model through AutoModelForCausalLM.

The test sets news2 and news3 are spent: trial 24 read them and its result is known. So nothing here can pass. Every count
is reported for the record, with the configuration each model would have chosen on the choosing sets by trial 24's rules.
A model that does well here earns at most a fresh blind set (news4) and a trial of its own, fixed before it is run.
"""
import argparse, importlib.util, io, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
spec = importlib.util.spec_from_file_location('surprise_trial', os.path.join(ROOT, 'tools', 'trials', 'surprise_trial.py'))
st = importlib.util.module_from_spec(spec); spec.loader.exec_module(st)

MODELS = [('openai-community/gpt2', 'MIT (modified)'), ('distilbert/distilgpt2', 'Apache-2.0'),
          ('jhu-clsp/ettin-decoder-17m', 'MIT'), ('jhu-clsp/ettin-decoder-32m', 'MIT'), ('jhu-clsp/ettin-decoder-68m', 'MIT')]
LICENCE = dict(MODELS)
START = {}

def load_any(name, rev, device):
    import torch
    from transformers import AutoTokenizer, AutoModelForCausalLM
    tok = AutoTokenizer.from_pretrained(name)
    model = AutoModelForCausalLM.from_pretrained(name, torch_dtype=torch.float32).to(device).eval()
    V = model.get_output_embeddings().weight.shape[0]; ends = torch.zeros(V, dtype=torch.bool)
    for i in range(min(V, len(tok))):
        t = tok.decode([i])
        if i == tok.eos_token_id or (t and (t[0].isspace() or t[0] in st.PUNCT)): ends[i] = True
    # the token read first: the model's start token if it has one, else its class token, else its end token
    for which in ('bos_token_id', 'cls_token_id', 'eos_token_id'):
        if getattr(tok, which, None) is not None: START[name] = (which, getattr(tok, which)); break
    info = {'model': name, 'licence': LICENCE.get(name, ''), 'commit': getattr(model.config, '_commit_hash', None), 'parameters': sum(p.numel() for p in model.parameters()),
            'tokens_that_end_a_word': int(ends.sum()), 'start_token': START[name][0], 'tokenizer_marks_word_starts': tok.decode(tok(' cat', add_special_tokens=False)['input_ids'][:1]).startswith(' ')}
    return tok, model, ends.to(device), info

def surprises_any(tok, model, ends, device, text, spans):
    import torch
    enc = tok(text, return_offsets_mapping=True, add_special_tokens=False)
    ids = [START[model.name_or_path][1]] + enc['input_ids']; offsets = [None] + [tuple(o) for o in enc['offset_mapping']]
    with torch.no_grad():
        logp = torch.log_softmax(model(torch.tensor([ids], device=device)).logits[0].float(), -1)
    tok_logp = [0.0] + [float(logp[i - 1, ids[i]]) for i in range(1, len(ids))]
    ends_logp = [float(torch.logsumexp(logp[i][ends], 0)) for i in range(len(ids))]
    out = []
    for a, b in spans:
        idx = st.word_tokens(offsets, a, b); out.append(st.word_surprise(tok_logp, ends_logp, idx) if idx else None)
    return out

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--models', default=','.join(m for m, _ in MODELS)); ap.add_argument('--device', default='cpu')
    a = ap.parse_args(); st.self_test()
    arms = [(m.strip(), 'main') for m in a.models.split(',') if m.strip()]
    st.load, st.surprises = load_any, surprises_any
    rec = {'note': 'A look after trial 24 (docs/trials/RESULTS.md), from tools/trials/surprise_look.py. The test sets were already read in trial 24, so nothing here can pass: the counts are for the record.',
           'surprise_trial_sha256': __import__('hashlib').sha256(io.open(os.path.join(ROOT, 'tools', 'trials', 'surprise_trial.py'), 'rb').read().replace(b'\r\n', b'\n')).hexdigest(), 'device': a.device, 'by_stage': {}}
    for stage in ('choose', 'test'):
        its, rows, info = st.run(stage, a.device, arms)
        counts, base = st.tally(its, rows, st.SETS[stage])
        rec['by_stage'][stage] = {'sets': st.SETS[stage], 'arms': info, 'baselines': base, 'most_surprising_word_at_median': st.where(its, rows), 'counts': counts}
    ch = {}
    for m, _ in arms:
        tot = {c: {o: sum(v[s][o] for s in st.SETS['choose']) for o in ('early', 'last')} for c, v in rec['by_stage']['choose']['counts'].items() if c.startswith(m + '|')}
        best = sorted(tot, key=lambda c: (-(tot[c]['early'] + tot[c]['last']), -min(tot[c].values()), 0 if '|S|' in c else 1, 0 if c.endswith('|one') else 1))[0]
        t = rec['by_stage']['test']['counts'][best]
        ch[m] = {'would_have_chosen': best, 'on_the_choosing_sets': tot[best], 'on_the_test_sets': {s: {o: t[s][o] for o in ('early', 'last')} for s in st.SETS['test']},
                 'would_have_met_the_marks': all(t[s]['early'] >= 9 and t[s]['last'] >= 10 for s in st.SETS['test'])}
    rec['each_model'] = ch
    rec['best_of_any_configuration_on_the_test_sets'] = {s: {o: max(v[s][o] for v in rec['by_stage']['test']['counts'].values()) for o in ('early', 'last')} for s in st.SETS['test']}
    out = os.path.join(ROOT, 'docs', 'trials', 'results-surprise-look.json') if a.models == ','.join(m for m, _ in MODELS) else os.path.join(ROOT, 'model', 'trial', 'results-surprise-look-some.json')
    os.makedirs(os.path.dirname(out), exist_ok=True); json.dump(rec, io.open(out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print(json.dumps({'each_model': ch, 'best_of_any_configuration_on_the_test_sets': rec['best_of_any_configuration_on_the_test_sets']}, indent=1)); print('wrote', os.path.relpath(out, ROOT))

if __name__ == '__main__':
    main()
