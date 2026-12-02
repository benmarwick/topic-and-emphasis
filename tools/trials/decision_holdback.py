#!/usr/bin/env python3
"""A rule that holds back route S's answer where the question has the shape of a hard case (docs/decision-model-plan.md,
option 3, point 5). It needs no model and reads nothing again: it is applied to the saved results of decision_trial.py.

    python3 tools/trials/decision_holdback.py --gum GUM_CHECKOUT --name 4B-all-bf16 [--out docs/trials/results-holdback-4B-all-bf16.json]

The rule, fixed before it was applied to any result. Count the options that fit the target and are mentioned, in any way
(a name, a description or a pronoun), between the start of the sentence before the target's sentence and the target. An
option fits as in the rule "the nearest option that fits": for he and she, a person and not plural; for it, this and
that, not a person and not plural; for they, these and those, plural. For T1 and T2 the fit is the case's own "fits" label.
Where two or more options fit and are mentioned there, the answer is held back, and the page would show nothing.

What decides it, fixed with the rule:
  - Development first: the dev partition of GUM's CC BY genres, the 207 GUM questions of dev-common.jsonl. If the rule does
    not remove wrong answers at twice the rate it hides right ones there, T3 is not read, and the rule fails at development.
    (GAP's 454 development questions are left out: GAP gives every pronoun two names that fit, by design.)
  - T3, read once: it passes if (a) of the pronouns shown that the model links, at least 85 in 100 are right, and of the
    pointers shown at least 2 in 3; (b) it removes wrong answers at at least twice the rate it hides right ones; and (c) it
    shows at least half of T3's questions.
  - T1 and T2 are built with two candidates in the sentence before, so they are reported, with no mark.
"""
import argparse, io, json, math, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'trials')); import decision_items as D
ap = argparse.ArgumentParser(); ap.add_argument('--gum', required=True); ap.add_argument('--name', required=True); ap.add_argument('--out', default='')
a = ap.parse_args()
J = lambda f: json.load(io.open(os.path.join(ROOT, 'docs', 'trials', f), encoding='utf-8'))

def gum_reach(docs):
    out = []
    for d in docs:
        its, _ = D.gum_items(a.gum, d, {}, reach=True); out += its
    return out

def tally(rows, hold):
    R = [r for r in rows]; S = [r for r in R if not hold(r)]; H = [r for r in R if hold(r)]
    wrong, right = [r for r in R if not r['right']], [r for r in R if r['right']]
    o = {'items': len(R), 'held_back': len(H), 'shown': len(S), 'right_of_shown': sum(r['right'] for r in S),
         'wrong_held_back': sum(not r['right'] for r in H), 'of_wrong': len(wrong), 'right_held_back': sum(r['right'] for r in H), 'of_right': len(right)}
    o['wrong_removed_share'] = round(o['wrong_held_back'] / max(1, len(wrong)), 3); o['right_hidden_share'] = round(o['right_held_back'] / max(1, len(right)), 3)
    o['removes_wrong_at_twice_the_rate'] = o['wrong_held_back'] / max(1, len(wrong)) >= 2 * o['right_held_back'] / max(1, len(right))
    return o

OUT = {'note': 'The hold-back rule of route S, from tools/trials/decision_holdback.py, applied to saved results with no new reading.', 'name': a.name, 'gum_commit': D.gum_commit(a.gum)}
# development: the GUM questions of dev-common.jsonl, rebuilt in the order decision_items.py train writes them
dev = []
for g in D.GENRES_BY:
    dev += gum_reach([d for d in D.gum_docs(a.gum, [g]) if D.partition(a.gum, d) not in ('train', 'test')])
rows = [r for r in J('results-decision-%s-dev-common.json' % a.name)['rows'] if r['id'].startswith('gum-')]
if len(rows) != len(dev): sys.exit('dev-common has %d GUM rows and the rebuild %d' % (len(rows), len(dev)))
for r, it in zip(rows, dev):
    if r['n_options'] != len(it['options']) + 1: sys.exit('the rebuild does not match row ' + r['id'])
    r['fit_in_reach'] = it['fit_in_reach']
OUT['dev_gum'] = tally(rows, lambda r: len(r['fit_in_reach']) >= 2)
OUT['dev_passes'] = OUT['dev_gum']['removes_wrong_at_twice_the_rate']
# T1 and T2: the cases' own labels
def case_reach(path):
    F = json.load(io.open(os.path.join(ROOT, path), encoding='utf-8')); m = {}
    for c in F['heldout']:
        M = c['mentions']; p = M[c['planted']]; s = p['s']; cls = D.PRON.get(p['text'].lower()) or D.POINT.get(p['text'].lower())
        named = {x['e'] for x in M if x['how'] == 'name' and x['s'] < s}
        m[c['id']] = sorted({x['e'] for i, x in enumerate(M) if x['e'] in named and c['entities'][x['e']]['fits'] == cls and (x['s'] == s - 1 or (x['s'] == s and i < c['planted']))})
    return m
for t, path in (('t1', 'tools/trials/coref_cases.json'), ('t2', 'tools/trials/coref_cases_t2.json')):
    reach = case_reach(path); R = J('results-decision-%s-%s.json' % (a.name, t))['rows']
    for r in R: r['fit_in_reach'] = reach[r['id']]
    h = lambda r: len(r['fit_in_reach']) >= 2
    OUT[t] = dict(tally(R, h), hard_held_back=sum(h(r) for r in R if not r['owner_is_previous_subject']), hard=sum(not r['owner_is_previous_subject'] for r in R))
# T3, only if development passes
if OUT['dev_passes']:
    T3 = {it['id']: it for it in gum_reach(json.load(io.open(os.path.join(ROOT, 'tools', 'trials', 'coref_t3_gum_academic.json'), encoding='utf-8'))['documents'])}
    R = J('results-decision-%s-t3.json' % a.name)['rows']
    for r in R:
        if r['id'] not in T3: sys.exit('T3 question %s is not in the rebuild' % r['id'])
        r['fit_in_reach'] = T3[r['id']]['fit_in_reach']; r['answer_is_none'] = T3[r['id']]['answer'] is None
    h = lambda r: len(r['fit_in_reach']) >= 2
    OUT['t3'] = tally(R, h); OUT['t3']['by_kind'] = {}
    for k in ('pronoun', 'pointer'):
        K = [r for r in R if r['kind'] == k]; S = [r for r in K if not h(r)]; L = [r for r in S if not r['answer_is_none']]
        OUT['t3']['by_kind'][k] = dict(tally(K, h), shown_and_linked=len(L), right_of_linked=sum(r['right'] for r in L))
    P, Q = OUT['t3']['by_kind']['pronoun'], OUT['t3']['by_kind']['pointer']
    OUT['t3']['marks'] = {'pronouns_linked_shown_right_85': P['right_of_linked'] >= math.ceil(0.85 * P['shown_and_linked']),
                          'pointers_shown_right_two_in_three': Q['right_of_shown'] >= math.ceil(2 * Q['shown'] / 3),
                          'removes_wrong_at_twice_the_rate': OUT['t3']['removes_wrong_at_twice_the_rate'], 'shows_half': OUT['t3']['shown'] >= len(R) / 2}
    OUT['t3']['passes'] = all(OUT['t3']['marks'].values())
else: OUT['t3'] = 'not read: the rule failed at development'
print(json.dumps(OUT, indent=1))
if a.out: json.dump(OUT, io.open(os.path.join(ROOT, a.out), 'w', encoding='utf-8'), indent=1); print('wrote', a.out)
