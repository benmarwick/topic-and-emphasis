#!/usr/bin/env python3
"""Typical ranges for the Overview's "Beside other writing" card (data/norms/ranges.json).

Two published tables, neither of which holds any text:
  * micusp_biber, in the R package mda.biber (D. W. Brown, MIT): 67 counts for each of the 828 A-grade papers of the Michigan Corpus of
    Upper-level Student Papers, made with pseudobibeR. From it: the 5th, 25th, 50th, 75th and 95th percentiles of thirteen counts, for
    all papers, for the two levels, and for each of the 17 disciplines.
  * the abstract-level table of Plavén-Sigray et al. (2017, MIT): Flesch reading ease and words per sentence of abstracts from 123 journals,
    here for 2006 to 2015.
It also checks the page's own counts against pseudobibeR's on the 170 MICUSP papers whose text is in the R package cmu.textstat
(micusp_mini), and writes the agreement beside the ranges. Only the agreement is kept; no text of a paper is written anywhere.

    git clone https://github.com/browndw/mda.biber; git clone https://github.com/browndw/cmu.textstat; git clone https://github.com/wiheto/readabilityinscience
    python3 tools/make_ranges.py /path/to/the/three/clones

Needs Node (for the page's rule engine) and nothing else outside the standard library.
"""
import csv, json, os, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, HERE)
import rda
SRC = sys.argv[1] if len(sys.argv) > 1 else '.'
B = rda.frame(rda.load(os.path.join(SRC, 'mda.biber', 'data', 'micusp_biber.rda'))['micusp_biber'])
M = rda.frame(rda.load(os.path.join(SRC, 'cmu.textstat', 'data', 'micusp_meta.rda'))['micusp_meta'])
MINI = rda.frame(rda.load(os.path.join(SRC, 'cmu.textstat', 'data', 'micusp_mini.rda'))['micusp_mini'])
# the page's count -> the column or columns of the reference table it is set beside
MAP = {'passive': ['f_17_agentless_passives', 'f_18_by_passives'], 'nominal': ['f_14_nominalizations'], 'bemain': ['f_19_be_main_verb'], 'prep': ['f_39_prepositions'],
       'modal': ['f_52_modal_possibility'], 'down': ['f_46_downtoners'], 'amp': ['f_48_amplifiers'], 'seem': ['f_58_verb_seem'], 'conj': ['f_45_conjuncts'],
       'it': ['f_09_pronoun_it'], 'there': ['f_20_existential_there'], 'fp': ['f_06_first_person_pronouns'], 'mattr': ['f_43_type_token'], 'wlen': ['f_44_mean_word_length']}
col = {k: [sum(B[c][i] for c in cs) for i in range(len(B['doc_id']))] for k, cs in MAP.items()}
def pct(v, dp):
    v = sorted(v); q = lambda p: v[int(round(p * (len(v) - 1)))]
    return [round(q(p), dp) for p in (.05, .25, .5, .75, .95)]
DP = {'mattr': 3, 'wlen': 2}
meta = {d: i for i, d in enumerate(M['doc_id'])}
def group(pred):
    ix = [i for i, d in enumerate(B['doc_id']) if d in meta and pred(meta[d])]
    return {'n': len(ix), 'f': {k: pct([col[k][i] for i in ix], DP.get(k, 1)) for k in MAP}}
groups = {'ALL': dict(group(lambda j: True), name='All 828 papers')}
groups['UG'] = dict(group(lambda j: M['level_cat'][j] == 'G0'), name='Final-year undergraduates')
groups['GR'] = dict(group(lambda j: M['level_cat'][j] != 'G0'), name='Graduate students')
for code in sorted(set(M['discipline_cat'])):
    name = next(M['paper_discipline'][j] for j in range(len(M['doc_id'])) if M['discipline_cat'][j] == code)
    name = {'Industrial and Operational Engineering': 'Industrial and Operations Engineering'}.get(name, name)   # the department's own name
    groups[code] = dict(group(lambda j, c=code: M['discipline_cat'][j] == c), name=name)
# agreement of the page's counts with the reference's own, on the papers whose text is public
bix = {d: i for i, d in enumerate(B['doc_id'])}
pairs = {'doc_id': MINI['doc_id'], 'text': MINI['text'], 'ref': {k: [col[k][bix[d]] for d in MINI['doc_id']] for k in MAP}}
with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as t:
    json.dump(pairs, t)
valid = json.loads(subprocess.run(['node', os.path.join(HERE, 'validate_ranges.js'), t.name], capture_output=True, text=True, check=True).stdout)
os.unlink(t.name)
# abstracts: Flesch reading ease and words per sentence, 2006 to 2015
fre, wps = [], []
with open(os.path.join(SRC, 'readabilityinscience', 'data', 'abstracts', 'concatenatedLangDataSMALL.csv'), newline='') as f:
    for r in csv.DictReader(f):
        try:
            y, s, w = int(float(r['year'])), float(r['sentenceCount']), float(r['wordCount'])
            if 2006 <= y <= 2015 and s >= 3 and w >= 50:
                fre.append(float(r['flesch'])); wps.append(w / s)
        except ValueError:
            pass
out = {'micusp': {'n': len(B['doc_id']), 'groups': groups, 'valid': valid}, 'abstracts': {'n': len(fre), 'years': '2006–2015', 'fre': pct(fre, 1), 'wps': pct(wps, 1)}}
p = os.path.join(ROOT, 'data', 'norms', 'ranges.json')
json.dump(out, open(p, 'w'), ensure_ascii=False, separators=(',', ':'))
print('wrote', p, os.path.getsize(p), 'bytes ·', len(groups), 'groups ·', len(fre), 'abstracts')
for k, v in valid.items():
    print('  %-8s r %.3f  ratio %.3f  median difference %.2f' % (k, v['r'], v['ratio'], v['mad']))
