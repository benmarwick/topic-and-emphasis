#!/usr/bin/env python3
"""Trial 6: does LettuceDetect mark a restatement that changes what its source said, and leave a faithful one alone?

    pip install lettucedetect                               (brings PyTorch; keep it in an environment of its own)
    python tools/trials/restate_trial.py --model model/trial/NAME --out docs/trials/results-NAME.json

LettuceDetect reads a source and an answer, and marks the tokens of the answer that the source does not support. The page's
Source overlap lens sets a draft against a pasted source, so the question is whether the model sees a sentence of the draft
that restates the source and changes it.

This runs in Python with the authors' own package at its defaults, and not in the page: the model is published as PyTorch
weights only. It is therefore a test of the model, and says nothing of how it would behave in a browser.

Three sets, each of 8 changed and 8 faithful restatements, from tools/trials/cases.json:
  as_written   the mark as it was set. The source is the supporting paragraph of a claim. The changed restatement is the
               contradicting paragraph, which differs from it in its last two sentences. The faithful one is the supporting
               paragraph itself, word for word, which is an easy case.
  reversed     the same with the contradicting paragraph as the source.
  reworded     the source is the supporting paragraph. Both restatements are rewordings that share no run of five words with
               it: one keeps every fact, one changes the facts that the contradicting paragraph changes.
A restatement is flagged when the package returns at least one span for it. A span is on the change when it touches one of
the last two sentences, which are the only ones that differ in meaning from the source.
"""
import argparse, io, json, os, time
from lettucedetect.models.inference import HallucinationDetector

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap = argparse.ArgumentParser()
ap.add_argument('--model', required=True, help='a folder with the model, or its name on Hugging Face')
ap.add_argument('--out', required=True)
a = ap.parse_args()
C = json.load(io.open(os.path.join(ROOT, 'tools', 'trials', 'cases.json'), encoding='utf-8'))
N = len(C['nli']); assert len(C['restate']) == N

def sent_spans(t):
    """Where each sentence of a paragraph starts and ends, split as run_trials.py splits it."""
    out, i = [], 0
    for s in [s.strip() for s in t.replace('? ', '?|').replace('. ', '.|').split('|') if s.strip()]:
        j = t.index(s, i); out.append((j, j + len(s))); i = j + len(s)
    return out

SETS = {'as_written': [(c['sup'], c['con'], c['sup']) for c in C['nli']],
        'reversed': [(c['con'], c['sup'], c['con']) for c in C['nli']],
        'reworded': [(c['sup'], r['changed'], r['faithful']) for c, r in zip(C['nli'], C['restate'])]}
t0 = time.time(); det = HallucinationDetector(method='transformer', model_path=a.model); loaded = time.time() - t0

def read(source, answer):
    spans = det.predict(context=[source], question=None, answer=answer, output_format='spans')
    toks = det.predict(context=[source], question=None, answer=answer, output_format='tokens')
    ss = sent_spans(answer); last2 = ss[-2:]
    rows = [{'start': s['start'], 'end': s['end'], 'confidence': round(s['confidence'], 3), 'text': s['text'], 'sentences': [k + 1 for k, (x, y) in enumerate(ss) if s['start'] < y and s['end'] > x]} for s in spans]
    on = [r for r in rows if any(r['start'] < y and r['end'] > x for x, y in last2)]
    return {'flagged': bool(rows), 'on_the_last_two_sentences': len(on), 'elsewhere': len(rows) - len(on), 'highest_probability_of_any_token': round(max(t['prob'] for t in toks), 3), 'spans': rows}

OUT = {'note': 'Trial 6, from tools/trials/restate_trial.py: LettuceDetect on restatements of a source. Run in Python with the lettucedetect package at its defaults, not in the page. '
               'The texts are the invented cases of tools/trials/cases.json. The seconds are one run on one computer.',
       'model': os.path.basename(os.path.normpath(a.model)), 'pass_mark': {'changed_flagged_at_least': 6, 'faithful_flagged_at_most': 1, 'of': N, 'judged_on': 'as_written'}, 'sets': {}}
t0 = time.time()
for name, triples in SETS.items():
    cases = [{'claim': n + 1, 'changed': read(src, ch), 'faithful': read(src, fa)} for n, (src, ch, fa) in enumerate(triples)]
    OUT['sets'][name] = {'changed_flagged': sum(c['changed']['flagged'] for c in cases), 'changed_flagged_on_the_change': sum(c['changed']['on_the_last_two_sentences'] > 0 for c in cases),
                         'changed_with_a_span_elsewhere': sum(c['changed']['elsewhere'] > 0 for c in cases), 'faithful_flagged': sum(c['faithful']['flagged'] for c in cases), 'of': N, 'cases': cases}
    print(name, json.dumps({k: v for k, v in OUT['sets'][name].items() if k != 'cases'}))
OUT['seconds'] = {'load': round(loaded, 1), '%d_restatements_read_twice' % (6 * N): round(time.time() - t0, 1)}
J = OUT['sets']['as_written']; OUT['passes'] = J['changed_flagged'] >= 6 and J['faithful_flagged'] <= 1
print('passes the mark as written:', OUT['passes'])
os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
json.dump(OUT, io.open(a.out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False); print('wrote', a.out)
