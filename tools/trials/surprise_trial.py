#!/usr/bin/env python3
"""Word surprise as a second reader of the news of a sentence (docs/surprise-model-plan.md, job 1 of docs/local-llm-plan.md).

    python3 tools/trials/surprise_trial.py --self-test        the arithmetic, on worked examples; needs no model
    python3 tools/trials/surprise_trial.py --stage choose     stage 1 on the choosing sets; writes docs/trials/results-surprise-choose.json
    python3 tools/trials/surprise_trial.py --stage test       stage 2 on news2 and news3; writes docs/trials/results-surprise-test.json

Nine arms: pythia-14m, -31m and -70m (EleutherAI, Apache-2.0), each at checkpoints step1000, step8000 and step143000.
For each content word of a target sentence (the page's engine says which words those are), it finds the surprise in bits
with the passage before it (S) and without (S0), with the correction of Pimentel & Meister (2024) for a tokenizer that marks
the start of a word. Two scores, S and D = S - S0, and two picks, "one" and "phrase", make four configurations per arm.
Stage 1 counts them all on the choosing sets and chooses one by the rules of the plan. Stage 2 judges only that one, on
the two test sets, against the marks of job 1, and counts the rest for the record. Stage 2 refuses to run if this file has
changed since stage 1, or if news3 is missing or fails tools/trials/news3_check.js.
"""
import argparse, hashlib, io, json, math, os, statistics, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ARMS = [(s, r) for s in ('14m', '31m', '70m') for r in ('step1000', 'step8000', 'step143000')]
TAG = {'step1000': 'early', 'step8000': 'mid', 'step143000': 'final'}
SETS = {'choose': ['news_tuning', 'news2_tuning', 'news'], 'test': ['news2', 'news3']}
MARKS = {'early': 9 / 12, 'last': 10 / 12}
PUNCT = set('.,;:!?)]}"\'’”—–-/')
LN2 = math.log(2)

# ------------------------------------------------------------------ the arithmetic, which needs no model
def word_tokens(offsets, a, b):
    """The indices of the tokens that overlap the characters [a, b). offsets[i] is (start, end), or None for the start token."""
    return [i for i, o in enumerate(offsets) if o is not None and o[0] < b and o[1] > a and o[1] > o[0]]

def word_surprise(tok_logp, ends_logp, idx):
    """Surprise in bits of a word made of the tokens idx (consecutive, each > 0).
    tok_logp[i]: natural log-probability of token i given the tokens before it.
    ends_logp[i]: natural log of the probability that the token after token i ends a word (begins with a space or punctuation, or is the end token).
    Pimentel & Meister (2024): p(word | before) = p(its tokens | before) * P(the next token ends the word | before, word) / P(the next token ends a word | before)."""
    j, k = idx[0], idx[-1]
    assert idx == list(range(j, k + 1)) and j >= 1, idx
    lp = sum(tok_logp[i] for i in idx) + ends_logp[k] - ends_logp[j - 1]
    return -lp / LN2

def lands(planted, pick):
    both = len(set(planted) & set(pick))
    return bool(pick) and both >= len(set(planted)) / 2 and both >= len(set(pick)) / 2

def picks(cw, score):
    """cw: the target's content words in order, each with 'k' (stem), 'wi' (place among all words) and the score. Returns the stems of the two picks."""
    if not cw: return {'one': [], 'phrase': []}
    top = max(range(len(cw)), key=lambda i: (cw[i][score], -i))
    med = statistics.median(c[score] for c in cw); run = [top]
    i = top
    while i > 0 and cw[i - 1]['wi'] == cw[i]['wi'] - 1 and cw[i - 1][score] >= med: i -= 1; run.insert(0, i)
    i = top
    while i < len(cw) - 1 and cw[i + 1]['wi'] == cw[i]['wi'] + 1 and cw[i + 1][score] >= med: i += 1; run.append(i)
    return {'one': [cw[top]['k']], 'phrase': [cw[x]['k'] for x in run]}

def need(share, n): return math.ceil(share * n - 1e-9)

def choose(counts):
    """counts: {config: {'early': n, 'last': n}} on the choosing sets. The plan's rules, in order."""
    size = {'14m': 0, '31m': 1, '70m': 2}; step = {'step1000': 0, 'step8000': 1, 'step143000': 2}
    def key(c):
        s, r, sc, pk = c.split('|'); n = counts[c]
        return (-(n['early'] + n['last']), -min(n['early'], n['last']), size[s], step[r], 0 if sc == 'S' else 1, 0 if pk == 'one' else 1)
    return sorted(counts, key=key)[0]

def self_test():
    # a made-up passage " the cat sat." after a start token; offsets as a fast tokenizer may give them, with the space inside the token
    offsets = [None, (0, 4), (4, 8), (8, 12), (12, 13)]                          # <s> " the" " cat" " sat" "."
    assert word_tokens(offsets, 5, 8) == [2] and word_tokens(offsets, 9, 12) == [3]
    offsets2 = [None, (1, 4), (5, 8), (9, 12), (12, 13)]                         # the same, with the space left out of each token
    assert word_tokens(offsets2, 5, 8) == [2]
    tok_logp = [0.0, math.log(0.5), math.log(0.1), math.log(0.2), math.log(0.9)]
    ends = [math.log(0.8), math.log(0.6), math.log(0.7), math.log(0.95), math.log(0.99)]
    # "cat" is token 2: p = 0.1 * P(end | ..cat) / P(end | ..the) = 0.1 * 0.7 / 0.6
    got = word_surprise(tok_logp, ends, [2]); want = -math.log2(0.1 * 0.7 / 0.6)
    assert abs(got - want) < 1e-12, (got, want)
    # a word of two tokens, 3 and 4: p = 0.2 * 0.9 * P(end | after 4) / P(end | after 2)
    assert abs(word_surprise(tok_logp, ends, [3, 4]) - (-math.log2(0.2 * 0.9 * 0.99 / 0.7))) < 1e-12
    # landing, as in trial 9
    assert lands(['crack', 'spillway'], ['crack']) and not lands(['a', 'b', 'c'], ['a']) and lands(['a', 'b', 'c'], ['a', 'b']) and not lands(['a'], ['a', 'x', 'y'])
    # picks: the top word, and its neighbours with no word between whose score is at least the median
    cw = [{'k': 'this', 'wi': 0, 'S': 5.0}, {'k': 'pupil', 'wi': 2, 'S': 3.0}, {'k': 'score', 'wi': 3, 'S': 4.0}, {'k': 'fifty-on', 'wi': 4, 'S': 9.0}, {'k': 'point', 'wi': 5, 'S': 6.0}]
    p = picks(cw, 'S'); assert p['one'] == ['fifty-on'] and p['phrase'] == ['fifty-on', 'point'], p
    # the choice: most landings, then the weaker order, then smaller, earlier, S, one
    c = {'31m|step1000|S|one': {'early': 20, 'last': 20}, '14m|step8000|D|one': {'early': 22, 'last': 18}, '14m|step1000|S|phrase': {'early': 20, 'last': 20}}
    assert choose(c) == '14m|step1000|S|phrase', choose(c)
    print('self-test passed: tokens of a word, word surprise with the end term, landing, picks and the choice.')

# ------------------------------------------------------------------ the page's engine: content words, which are old, and the baselines
NODE = r"""const fs=require('fs'),p=require('path'),R=%s,rd=f=>fs.readFileSync(p.join(R,f),'utf8'),j=f=>JSON.stringify(rd(f).split(/\s+/).join(' '));
const E=new Function('const NGSL_RAW='+j('src/ngsl.txt')+';const NAWL_RAW='+j('src/nawl.txt')+';'+rd('src/engine.js')+';return E;')();
const Q=JSON.parse(fs.readFileSync(0,'utf8')),out=[];
const stems=t=>(t.match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g)||[]).map(w=>w.toLowerCase()).filter(w=>!E.isFunc(w)).map(w=>E.stem(w));
for(const q of Q){
  if(q.do==='stems'){out.push(stems(q.text));continue;}
  const A=E.analyze(q.text,{}),S=A.sents,s=S[S.length-1],W=s.T.map((t,i)=>[t,i]).filter(x=>x[0].w),ord=new Map(W.map((x,n)=>[x[1],n]));
  const third=W.slice(W.length-Math.ceil(W.length/3)).map(x=>x[0]);
  out.push({sentences:S.length,text:s.text,words:W.length,cw:s.cw.map(c=>({w:s.T[c.i].t,s:s.T[c.i].s,e:s.T[c.i].e,k:c.k,old:!!c.old,wi:ord.get(c.i)})),
    last_third:third.length?s.text.slice(third[0].s,third[third.length-1].e):'',last_third_stems:third.length?stems(s.text.slice(third[0].s,third[third.length-1].e)):[],new_words:s.cw.filter(c=>!c.old).map(c=>s.T[c.i].t)});}
console.log(JSON.stringify(out));"""
def engine(queries): return json.loads(subprocess.run(['node', '-e', NODE % json.dumps(ROOT)], input=json.dumps(queries), capture_output=True, text=True, check=True).stdout)

# ------------------------------------------------------------------ the models
def load(size, rev, device):
    import torch
    from transformers import AutoTokenizer, GPTNeoXForCausalLM
    name = 'EleutherAI/pythia-' + size
    tok = AutoTokenizer.from_pretrained(name, revision=rev)
    model = GPTNeoXForCausalLM.from_pretrained(name, revision=rev, torch_dtype=torch.float32).to(device).eval()
    V = model.get_output_embeddings().weight.shape[0]; ends = torch.zeros(V, dtype=torch.bool)
    for i in range(V):
        if i >= len(tok): continue
        t = tok.decode([i])
        if i == tok.eos_token_id or (t and (t[0].isspace() or t[0] in PUNCT)): ends[i] = True
    info = {'model': name, 'revision': rev, 'commit': getattr(model.config, '_commit_hash', None), 'parameters': sum(p.numel() for p in model.parameters()),
            'tokens_that_end_a_word': int(ends.sum())}
    return tok, model, ends.to(device), info

def surprises(tok, model, ends, device, text, spans):
    """Surprise in bits of each span [a, b) of text, read after the start token."""
    import torch
    enc = tok(text, return_offsets_mapping=True, add_special_tokens=False)
    ids = [tok.bos_token_id if tok.bos_token_id is not None else tok.eos_token_id] + enc['input_ids']
    offsets = [None] + [tuple(o) for o in enc['offset_mapping']]
    with torch.no_grad():
        logp = torch.log_softmax(model(torch.tensor([ids], device=device)).logits[0].float(), -1)
    tok_logp = [0.0] + [float(logp[i - 1, ids[i]]) for i in range(1, len(ids))]
    ends_logp = [float(torch.logsumexp(logp[i][ends], 0)) for i in range(len(ids))]
    out = []
    for a, b in spans:
        idx = word_tokens(offsets, a, b)
        if not idx: out.append(None); continue
        out.append(word_surprise(tok_logp, ends_logp, idx))
    return out

# ------------------------------------------------------------------ a run
def items_of(L, sets):
    its = []
    for name in sets:
        for n, x in enumerate(L[name]):
            for order in ('last', 'early'):
                its.append({'id': '%s-%d-%s' % (name, n + 1, order), 'set': name, 'order': order, 'context': x['context'], 'target': x[order], 'news': x['news'], 'old': x.get('old', '')})
    return its

def run(stage, device, arms):
    L = json.load(io.open(os.path.join(ROOT, 'tools', 'trials', 'llm_cases.json'), encoding='utf-8'))
    for s in SETS[stage]:
        if s not in L: sys.exit('llm_cases.json has no set "%s"' % s)
    its = items_of(L, SETS[stage])
    R = engine([{'text': ' '.join(it['context']) + ' ' + it['target']} for it in its] + [{'do': 'stems', 'text': it['news']} for it in its])
    n = len(its)
    for it, r, ps in zip(its, R[:n], R[n:]):
        if r['sentences'] != 3: sys.exit('%s: the engine reads %d sentences, not 3' % (it['id'], r['sentences']))
        it['rules'] = r; it['planted'] = ps
        it['base'] = {'the last third of the sentence': lands(ps, r['last_third_stems']),
                      'the content words not used before': lands(ps, [c['k'] for c in r['cw'] if not c['old']])}
    rows = {it['id']: {'set': it['set'], 'order': it['order'], 'old': it['old'], 'news': it['news'], 'baselines': it['base'], 'arms': {}} for it in its}
    info = {}
    for size, rev in arms:
        arm = size + '|' + rev; t0 = time.time()
        tok, model, ends, info[arm] = load(size, rev, device)
        for it in its:
            r = it['rules']; ctx = ' '.join(it['context']) + ' '
            full = ctx + it['target']; off = full.rfind(r['text']); bare = ' ' + it['target']; off0 = bare.rfind(r['text'])
            S = surprises(tok, model, ends, device, full, [(off + c['s'], off + c['e']) for c in r['cw']])
            S0 = surprises(tok, model, ends, device, bare, [(off0 + c['s'], off0 + c['e']) for c in r['cw']])
            cw = [dict(c, S=s, S0=s0, D=(s - s0) if s is not None and s0 is not None else None) for c, s, s0 in zip(r['cw'], S, S0)]
            ok = [c for c in cw if c['S'] is not None and c['D'] is not None]
            got = {}
            for sc in ('S', 'D'):
                p = picks(ok, sc)
                for pk in ('one', 'phrase'): got[sc + '|' + pk] = {'pick': p[pk], 'lands': lands(it['planted'], p[pk])}
            top = max(ok, key=lambda c: c['S']) if ok else None
            rows[it['id']]['arms'][arm] = {'words': [{k: (round(c[k], 3) if isinstance(c[k], float) else c[k]) for k in ('w', 'k', 'old', 'S', 'S0', 'D')} for c in cw], 'picks': got,
                                           'most_surprising_word_at': round(top['wi'] / max(1, r['words'] - 1), 3) if top else None}
        info[arm]['seconds_per_target'] = round((time.time() - t0) / len(its), 3)
        print('%s %s: done in %.0f s' % (size, rev, time.time() - t0), file=sys.stderr)
    return its, rows, info

def tally(its, rows, sets):
    """{config: {set: {'early': n, 'last': n, 'of': n, halves...}}} and the baselines."""
    out, base = {}, {}
    arms = list(next(iter(rows.values()))['arms'])
    for arm in arms:
        for conf in ('S|one', 'S|phrase', 'D|one', 'D|phrase'):
            c = out.setdefault(arm + '|' + conf, {})
            for s in sets:
                mine = [it for it in its if it['set'] == s]
                d = {o: sum(rows[it['id']]['arms'][arm]['picks'][conf]['lands'] for it in mine if it['order'] == o) for o in ('early', 'last')}; d['of'] = len(mine) // 2
                halves = [h for h in dict.fromkeys(it['old'] for it in mine) if h]
                if halves: d['by_how_the_old_is_said'] = {h: {o: sum(rows[it['id']]['arms'][arm]['picks'][conf]['lands'] for it in mine if it['order'] == o and it['old'] == h) for o in ('early', 'last')} for h in halves}
                c[s] = d
    for s in sets:
        mine = [it for it in its if it['set'] == s]
        base[s] = {b: {o: sum(it['base'][b] for it in mine if it['order'] == o) for o in ('early', 'last')} for b in its[0]['base']}
    return out, base

def where(its, rows):
    """The median place of the most surprising content word, 0 the first word and 1 the last, in each order, for each arm."""
    arms = list(next(iter(rows.values()))['arms'])
    return {arm: {o: round(statistics.median([rows[it['id']]['arms'][arm]['most_surprising_word_at'] for it in its if it['order'] == o and rows[it['id']]['arms'][arm]['most_surprising_word_at'] is not None]), 3) for o in ('early', 'last')} for arm in arms}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--self-test', action='store_true'); ap.add_argument('--stage', choices=['choose', 'test'])
    ap.add_argument('--device', default='cpu', help='cpu by default, so that two runs give the same figures')
    ap.add_argument('--arms', default='all', help='for a quick check only, e.g. 14m|step1000; a stage run must read all nine')
    a = ap.parse_args()
    if a.self_test: self_test(); return
    if not a.stage: ap.error('give --stage choose or --stage test, or --self-test')
    self_test()
    me = hashlib.sha256(io.open(os.path.abspath(__file__), 'rb').read()).hexdigest()
    arms = ARMS if a.arms == 'all' else [tuple(x.split('|')) for x in a.arms.split(',')]
    choice_file = os.path.join(ROOT, 'docs', 'trials', 'results-surprise-choose.json')
    if a.stage == 'test':
        if not os.path.exists(choice_file): sys.exit('run --stage choose first')
        C = json.load(io.open(choice_file, encoding='utf-8'))
        if C['runner_sha256'] != me: sys.exit('this file has changed since stage 1 (sha256 %s, was %s): the method must not change between the stages' % (me[:12], C['runner_sha256'][:12]))
        chk = json.loads(subprocess.run(['node', os.path.join(ROOT, 'tools', 'trials', 'news3_check.js')], capture_output=True, text=True, check=True).stdout)
        if chk['problems'] or chk['passages'] != 12: sys.exit('news3 is missing or fails its check: ' + json.dumps(chk['problems'][:5]))
    its, rows, info = run(a.stage, a.device, arms)
    counts, base = tally(its, rows, SETS[a.stage])
    rec = {'note': 'A run of tools/trials/surprise_trial.py (docs/surprise-model-plan.md). Constructed cases only: they can fail a method and cannot pass one.',
           'stage': a.stage, 'sets': SETS[a.stage], 'runner_sha256': me, 'device': a.device, 'arms': info, 'baselines': base,
           'most_surprising_word_at_median': where(its, rows), 'counts': counts}
    if a.stage == 'choose':
        if a.arms != 'all': rec['note'] += ' A quick check on some arms only: not a stage 1 run, and no choice is made.'
        else:
            tot = {c: {o: sum(v[s][o] for s in SETS['choose']) for o in ('early', 'last')} for c, v in counts.items()}
            ch = choose(tot); rec['choice'] = {'configuration': ch, 'rules': 'most landings in both orders; then most in the weaker order; then the smaller model, the earlier checkpoint, score S before D, pick one before phrase', 'its_count': tot[ch], 'of': len(its) // 2}
    else:
        ch = C['choice']['configuration']; v = counts[ch]
        res = {s: dict(v[s], needs={o: need(MARKS[o], v[s]['of']) for o in MARKS}, meets=all(v[s][o] >= need(MARKS[o], v[s]['of']) for o in MARKS)) for s in SETS['test']}
        rec['judged'] = {'configuration': ch, 'by_set': res, 'passes': all(r['meets'] for r in res.values())}
    rec['rows'] = rows
    out = os.path.join(ROOT, 'docs', 'trials', 'results-surprise-%s.json' % a.stage) if a.arms == 'all' else os.path.join(ROOT, 'model', 'trial', 'results-surprise-%s-quick.json' % a.stage)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    json.dump(rec, io.open(out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print(json.dumps({k: rec[k] for k in ('choice', 'judged') if k in rec}, indent=1)); print('wrote', os.path.relpath(out, ROOT))

if __name__ == '__main__':
    main()
