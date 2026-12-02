#!/usr/bin/env python3
"""The line for silence of route S (docs/decision-model-plan.md): chosen on development questions, then applied to the
held-out sets from their saved results, with no new reading.

    python3 tools/trials/decision_silence.py --name 2B-all [--out docs/trials/results-silence-2B-all.json]

It reads docs/trials/results-decision-NAME-dev-common.json (decision_trial.py --set file on dev-common.jsonl) and chooses
the lowest line on the top probability, in steps of 0.01 from 0.50 to 0.99, at which at least 90 in 100 of the questions
shown are right and at least 100 are shown. Both numbers are this page's own working values, set before any line was
chosen. It then applies that line to results-decision-NAME-t1.json, -t2.json and -t3.json and reports, for each, how many
questions are shown and how many of those are right; for T3 by kind, with the share of the pronouns shown and linked that
are linked as GUM links them, which is what the plan's mark counts.
"""
import argparse, io, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap = argparse.ArgumentParser(); ap.add_argument('--name', required=True); ap.add_argument('--out', default='')
ap.add_argument('--precision', type=float, default=0.90); ap.add_argument('--min-shown', type=int, default=100)
a = ap.parse_args()
J = lambda s: json.load(io.open(os.path.join(ROOT, 'docs', 'trials', 'results-decision-%s-%s.json' % (a.name, s)), encoding='utf-8'))

dev = J('dev-common')['rows']; grid = [round(0.50 + 0.01 * i, 2) for i in range(50)]
curve = [{'line': t, 'shown': sum(r['p_top'] >= t for r in dev), 'right_of_shown': sum(r['right'] for r in dev if r['p_top'] >= t)} for t in grid]
ok = [c for c in curve if c['shown'] >= a.min_shown and c['right_of_shown'] >= a.precision * c['shown']]
if not ok: sys.exit('no line from 0.50 to 0.99 shows %d or more development questions with %d%% right' % (a.min_shown, 100 * a.precision))
line = ok[0]['line']

def apply(rows):
    S = [r for r in rows if r['p_top'] >= line]
    out = {'items': len(rows), 'shown': len(S), 'right_of_shown': sum(r['right'] for r in S)}
    if rows and rows[0].get('owner_is_previous_subject') is not None:
        H = [r for r in rows if not r['owner_is_previous_subject']]; HS = [r for r in H if r['p_top'] >= line]
        out['hard_cases'] = {'items': len(H), 'shown': len(HS), 'right_of_shown': sum(r['right'] for r in HS)}
    return out

OUT = {'note': 'The line for silence of route S, from tools/trials/decision_silence.py: chosen on dev-common.jsonl, then applied to the saved results of the held-out sets.',
       'name': a.name, 'rule': {'precision': a.precision, 'min_shown': a.min_shown, 'grid': '0.50 to 0.99 by 0.01'}, 'line': line,
       'dev_common': dict(next(c for c in curve if c['line'] == line), items=len(dev)), 'dev_curve': curve}
for s in ('t1', 't2'): OUT[s] = apply(J(s)['rows'])
t3 = J('t3')['rows']; OUT['t3'] = apply(t3); OUT['t3']['by_kind'] = {}
for k in ('pronoun', 'pointer'):
    R = [r for r in t3 if r['kind'] == k]; S = [r for r in R if r['p_top'] >= line]; L = [r for r in S if not r['chose_none']]
    OUT['t3']['by_kind'][k] = {'items': len(R), 'shown': len(S), 'right_of_shown': sum(r['right'] for r in S), 'shown_and_linked': len(L), 'right_of_linked': sum(r['right'] for r in L)}
print(json.dumps({k: v for k, v in OUT.items() if k != 'dev_curve'}, indent=1))
if a.out: json.dump(OUT, io.open(os.path.join(ROOT, a.out) if not os.path.isabs(a.out) else a.out, 'w', encoding='utf-8'), indent=1); print('wrote', a.out)
