#!/usr/bin/env python3
"""Job 9 of docs/local-llm-plan.md, route E (an encoder made for coreference), on the constructed cases.

    python3 tools/trials/coref_trial.py --backend fcoref   --set tuning
    python3 tools/trials/coref_trial.py --backend fcoref   --set heldout --out docs/trials/results-coref-f-coref.json
    python3 tools/trials/coref_trial.py --backend lingmess --set heldout --out docs/trials/results-coref-lingmess.json
    python3 tools/trials/coref_trial.py --predictions FILE  --set heldout          score clusters a model wrote elsewhere

Each paragraph of tools/trials/coref_cases.json is joined with single spaces and given to the model whole. The model
returns clusters: lists of character spans in that text. Each span goes to the mention of the key it overlaps most, by
characters shared over characters covered, and that mention is then in the span's cluster. For the planted pronoun:
    right      its cluster holds a naming, synonym or pointer of its owner and none of the other entity of the pair
    wrong      its cluster holds one of the other entity and none of the owner
    merged     its cluster holds both
    unlinked   the pronoun is in no cluster, or in one with neither, such as a cluster with a thing the key does not name
Other pronouns in the cluster do not say whose it is, since a model that puts two pronouns together has not said which
entity they name.
The plan's mark is on the held-out set: right on at least 9 of 12. Beside it, the rule "the subject of the sentence before"
(right on 6 of 12 by design), and for every other mention of the key whether it sits in one cluster with the first naming of
its entity, by how it names it (repeat, synonym, pronoun, pointer). The cases were written before any model was run on them;
change a setting on the tuning set only, and read the held-out set once.

--backend fcoref and lingmess need fastcoref (MIT; Python 3.11 to 3.13; install it from its GitHub repository, then
python -m spacy download en_core_web_sm), which fetches biu-nlp/f-coref or biu-nlp/lingmess-coref from Hugging Face on
first use; its spans end one past the last character. --backend maverick needs maverick-coref, whose code and models are
CC BY-NC-SA 4.0, so it can be trialled and not shipped with this MIT page; its spans end on the last character, and one is
added. The maverick path is written from its code and not yet run. --predictions reads {case id: [[[start, end], ...], ...]} with end exclusive, so that any
route (a decision model, a generative model) can be scored the same way. --dump FILE writes the clusters a backend found
in that form.
"""
import argparse, io, json, math, os, re, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap = argparse.ArgumentParser()
ap.add_argument('--backend', choices=['fcoref', 'lingmess', 'maverick'], default=None); ap.add_argument('--predictions', default='')
ap.add_argument('--set', choices=['tuning', 'heldout'], required=True); ap.add_argument('--device', default='cpu'); ap.add_argument('--model', default='')
ap.add_argument('--cases', default=os.path.join(ROOT, 'tools', 'trials', 'coref_cases.json')); ap.add_argument('--out', default=''); ap.add_argument('--dump', default=''); ap.add_argument('--label', default='', help='with --predictions: the model that wrote the clusters')
a = ap.parse_args()
if bool(a.backend) == bool(a.predictions): sys.exit('Give one of --backend and --predictions.')
F = json.load(io.open(a.cases, encoding='utf-8')); ASIDE = set(F.get('set_aside', [])) if a.set == 'heldout' else set()
C = [c for c in F[a.set] if c['id'] not in ASIDE]     # a case set aside after the second reading is left out

def esc(s): return re.escape(s)
def at(sent, text, nth):
    """Where the nth whole-word occurrence of the words starts in the sentence, or -1, as coref_check_cases.js finds it."""
    k = 0
    for m in re.finditer(r'(?<![A-Za-z0-9])' + esc(text) + r'(?![A-Za-z0-9])', sent):
        if k == nth: return m.start()
        k += 1
    return -1

def layout(c):
    """The paragraph as one text, and each mention of the key as a character span in it."""
    text, starts = '', []
    for s in c['sentences']: starts.append(len(text) + (1 if text else 0)); text = (text + ' ' + s) if text else s
    spans = []
    for m in c['mentions']:
        p = at(c['sentences'][m['s']], m['text'], m['nth'])
        if p < 0: sys.exit('%s: mention "%s" not found; run node tools/trials/coref_check_cases.js' % (c['id'], m['text']))
        spans.append((starts[m['s']] + p, starts[m['s']] + p + len(m['text'])))
    return text, spans

def run_backend(texts):
    t0 = time.time()
    if a.backend in ('fcoref', 'lingmess'):
        from fastcoref import FCoref, LingMessCoref
        model = (FCoref if a.backend == 'fcoref' else LingMessCoref)(**({'model_name_or_path': a.model} if a.model else {}), device=a.device)
        preds = model.predict(texts=texts)
        out = [[[list(sp) for sp in cl] for cl in p.get_clusters(as_strings=False)] for p in preds]
        name = a.model or ('biu-nlp/f-coref' if a.backend == 'fcoref' else 'biu-nlp/lingmess-coref')
    else:
        from maverick import Maverick
        model = Maverick(**({'hf_name_or_path': a.model} if a.model else {}), device=a.device)
        out = []
        for t in texts:
            r = model.predict(t)
            out.append([[[s, e + 1] for s, e in cl] for cl in r['clusters_char_offsets']])     # its char offsets are taken to be inclusive
        name = a.model or 'sapienzanlp/maverick-mes-ontonotes'
    return out, name, round(time.time() - t0, 1)

texts, keys = zip(*[layout(c) for c in C])
if a.backend: clusters, name, secs = run_backend(list(texts))
else:
    P = json.load(io.open(a.predictions, encoding='utf-8')); clusters = [P.get(c['id'], []) for c in C]; name = a.label or os.path.basename(a.predictions); secs = None
if a.dump: json.dump({c['id']: cl for c, cl in zip(C, clusters)}, io.open(a.dump, 'w', encoding='utf-8'), indent=1)

def jac(x, y):
    i = min(x[1], y[1]) - max(x[0], y[0])
    return i / (max(x[1], y[1]) - min(x[0], y[0])) if i > 0 else 0.0
def assign(spans, cls):
    """Which cluster each mention of the key is in. A mention and a span a model returns are matched when each is the
    other's closest, by characters shared over characters covered, so that "his" and "his colleague", or "The city's" and
    "The city's inspector", are told apart."""
    flat = [(k, tuple(sp)) for k, cl in enumerate(cls) for sp in cl]
    best_span = {i: max(range(len(flat)), key=lambda f: jac(spans[i], flat[f][1])) for i in range(len(spans))} if flat else {}
    best_key = {f: max(range(len(spans)), key=lambda i: jac(spans[i], flat[f][1])) for f in range(len(flat))}
    return {i: flat[f][0] for i, f in best_span.items() if jac(spans[i], flat[f][1]) > 0 and best_key[f] == i}

rows, how = [], {}
tally = {'right': 0, 'wrong': 0, 'merged': 0, 'unlinked': 0}
for c, cls, spans in zip(C, clusters, keys):
    M = c['mentions']; p = M[c['planted']]; other = 'B' if p['e'] == 'A' else 'A'; g = assign(spans, cls)
    k = g.get(c['planted'])
    members = set() if k is None else {M[i]['e'] for i, kk in g.items() if kk == k and M[i]['how'] != 'pronoun'}     # who a cluster is comes from its names, synonyms and pointers, not from other pronouns
    own, oth = p['e'] in members, other in members
    v = 'right' if own and not oth else 'wrong' if oth and not own else 'merged' if own and oth else 'unlinked'; tally[v] += 1
    rows.append({'id': c['id'], 'pronoun': p['text'], 'owner_is_previous_subject': c['owner_is_previous_subject'], 'model': v, 'with_the_subject_before': v == ('right' if c['owner_is_previous_subject'] else 'wrong'), 'rule_subject_before': 'right' if c['owner_is_previous_subject'] else 'wrong', 'clusters': len(cls)})
    # every other mention: in one cluster with the first naming of its entity?
    for i, m in enumerate(M):
        if m['how'] == 'name' or i == c['planted']: continue
        first = next(j for j, x in enumerate(M) if x['e'] == m['e'] and x['how'] == 'name')
        h = how.setdefault(m['how'], {'mentions': 0, 'with_first_naming': 0}); h['mentions'] += 1; h['with_first_naming'] += int(g.get(i) is not None and g.get(i) == g.get(first))

prev = sum(1 for c in C if c['owner_is_previous_subject']); n = len(C)
# the marks of the plan: 9 of 12 for the held-out set of coref_cases.json (T1); 18 of 24, and 8 of the 12 where the owner
# is not the subject before, for coref_cases_t2.json (T2); none for a tuning set or another file
base = os.path.basename(a.cases); right_not = sum(1 for c, r in zip(C, rows) if not c['owner_is_previous_subject'] and r['model'] == 'right')
if a.set == 'heldout' and base == 'coref_cases.json': MARK = {'right_needed': 9, 'met': tally['right'] >= 9}
elif a.set == 'heldout' and base == 'coref_cases_t2.json':
    nn = sum(1 for c in C if not c['owner_is_previous_subject']); r1, r2 = math.ceil(0.75 * n - 1e-9), math.ceil(2 / 3 * nn - 1e-9)     # 18 of 24 and 8 of 12, in shares
    MARK = {'right_needed': r1, 'where_it_is_not_needed': r2, 'met': tally['right'] >= r1 and right_not >= r2}
else: MARK = {'right_needed': None, 'met': None}
OUT = {'note': 'Job 9 of docs/local-llm-plan.md, route E, on the %s set of %s, from tools/trials/coref_trial.py.' % (a.set, os.path.relpath(a.cases, ROOT)),
       'model': name, 'backend': a.backend or 'predictions', 'device': a.device if a.backend else None, 'seconds': secs, 'set': a.set, 'paragraphs': n,
       'planted': dict(tally, of=n), 'mark': MARK,
       'rule_subject_of_the_sentence_before': {'right': prev, 'of': n},
       'planted_where_the_owner_is_the_subject_before': {'right': sum(1 for r in rows if r['owner_is_previous_subject'] and r['model'] == 'right'), 'of': prev},
       'planted_where_it_is_not': {'right': sum(1 for r in rows if not r['owner_is_previous_subject'] and r['model'] == 'right'), 'of': n - prev},
       'planted_put_with_the_entity_named_in_the_subject_before': {'n': sum(r['with_the_subject_before'] for r in rows), 'of': n},
       'other_mentions_with_their_first_naming': how, 'rows': rows}
print(json.dumps({k: v for k, v in OUT.items() if k != 'rows'}, indent=1))
for r in rows: print('%-9s %-5s owner is subject before: %-5s  model: %-8s' % (r['id'], r['pronoun'], r['owner_is_previous_subject'], r['model']))
if a.out: json.dump(OUT, io.open(a.out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False); print('wrote', a.out)
