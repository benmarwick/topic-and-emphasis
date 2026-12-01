#!/usr/bin/env python3
"""The natural set of job 9 in docs/local-llm-plan.md (who each sentence is about): draw the paragraphs, write a sheet for
each of two labellers, and count how far they agree. A companion to label_sheets.py, which draws jobs 1 to 3; it leaves
that tool, its sheets and docs/trials/natural-sets.json as they are.

    python3 tools/trials/label_sheets_refs.py draw  --skill-ir FOLDER --sheets FOLDER-OUTSIDE-THE-REPOSITORY --avoid docs/trials/natural-sets.json --out docs/trials/natural-sets-refs.json
    python3 tools/trials/label_sheets_refs.py agree --sheets FOLDER-OUTSIDE-THE-REPOSITORY --sets docs/trials/natural-sets-refs.json --out docs/trials/natural-labels-refs.json

The prose is the gold standard of SKILL-IR-Discourse (Wolska et al. 2026; CC BY 4.0), as for jobs 1 to 3. --skill-ir is
its folder skill-ir-discourse.

draw   picks paragraphs of four to eight sentences by rule and by a seed, the same number from each article, and reads none
       of them. A paragraph already drawn for any job in the file named by --avoid is not drawn again. In each paragraph a
       rule finds the words to read: a third-person pronoun (it, they, he, she and their other forms), and this, these or
       those, with the word after it when that word is not a function word. "That" is left out, since it is most often
       not a pointer. The rule only says which words a labeller reads; it decides no answer. Each sheet has a row for each
       of those words, with the paragraph numbered by sentence. The sheets hold the words of the articles, so they go in a
       folder outside the repository. The file named by --out holds only where each item is.
agree  reads the filled sheets and counts the items on which the two labellers agree: both write the same one of before,
       idea and none, or both copy words that share at least half of each one's content words, by stem. It writes numbers and no words
       of the articles.
"""
import argparse, collections, csv, io, json, os, random, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap = argparse.ArgumentParser()
ap.add_argument('step', choices=['draw', 'agree']); ap.add_argument('--skill-ir', default=''); ap.add_argument('--sheets', required=True); ap.add_argument('--sets', default='')
ap.add_argument('--avoid', default='', help='a natural-sets file whose paragraphs are not drawn again'); ap.add_argument('--out', required=True)
ap.add_argument('--seed', type=int, default=20261201); ap.add_argument('--paragraphs', type=int, default=30)
a = ap.parse_args()

NODE = r"""const fs=require('fs'),p=require('path'),R=%s,rd=f=>fs.readFileSync(p.join(R,f),'utf8'),j=f=>JSON.stringify(rd(f).split(/\s+/).join(' '));
const E=new Function('const NGSL_RAW='+j('src/ngsl.txt')+';const NAWL_RAW='+j('src/nawl.txt')+';'+rd('src/engine.js')+';return E;')();
const Q=JSON.parse(fs.readFileSync(0,'utf8')),out=[];
for(const q of Q){
  if(q.do==='stems'){out.push((q.text.match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g)||[]).map(w=>w.toLowerCase()).filter(w=>!E.isFunc(w)).map(w=>E.stem(w)));continue;}
  if(q.do==='func'){out.push(q.words.map(w=>E.isFunc(w.toLowerCase())));continue;}
  out.push(E.analyze(q.text,{}).sents.length);}
console.log(JSON.stringify(out));"""
def engine(queries): return json.loads(subprocess.run(['node', '-e', NODE % json.dumps(ROOT)], input=json.dumps(queries), capture_output=True, text=True, check=True).stdout)
HEAD = ['id', 'the paragraph', 'sentence', 'the words to read', 'which of that pronoun or pointer in the sentence, from 1', 'the words where the paragraph first names what they refer to: copy them, or write before, idea or none']
SHEET = 'refs-labeller-%s.csv'
PRON = set('it its itself they them their theirs themselves he him his himself she her hers herself'.split())
POINT = set('this these those'.split())
WORD = re.compile(r"[A-Za-z][A-Za-z'’-]*")

FUNC = {}
def know(texts):
    """Ask the page's engine once which of these words are function words."""
    new = sorted({m.group(0).lower() for t in texts for m in WORD.finditer(t)} - set(FUNC))
    if new: FUNC.update(zip(new, engine([{'do': 'func', 'words': new}])[0]))

def to_read(sentence):
    """The words a labeller reads in one sentence, by rule, each with its occurrence: [(words, nth)]."""
    know([sentence]); toks = [(m.group(0), m.start(), m.end()) for m in WORD.finditer(sentence)]
    func = [FUNC[t.lower()] for t, _, _ in toks]
    found = []
    for i, (t, s, e) in enumerate(toks):
        l = t.lower()
        if l in PRON: found.append(t)
        elif l in POINT:
            nxt = toks[i + 1] if i + 1 < len(toks) else None
            joined = nxt and sentence[e:nxt[1]].strip() == ''            # the next word follows with nothing but space between
            found.append(t + ' ' + nxt[0] if joined and not func[i + 1] else t)
    seen = collections.Counter(); out = []
    for w in found:                                                   # the occurrence is counted by the pronoun or pointer word alone, in any case
        k = w.split()[0].lower(); out.append((w, seen[k])); seen[k] += 1
    return out

if a.step == 'draw':
    rows = list(csv.DictReader(io.open(os.path.join(a.skill_ir, 'csv', 'goldstandard', 'goldstandard.csv'), newline='', encoding='utf-8')))
    paras = collections.OrderedDict()
    for r in rows: paras.setdefault((r['task_id'], r['paragraph_id']), []).append(r)
    for k in paras: paras[k].sort(key=lambda r: int(r['markable_id']))
    avoid = set()
    if a.avoid:
        for job in json.load(io.open(a.avoid, encoding='utf-8'))['jobs'].values(): avoid |= {(it['article'], it['paragraph']) for it in job['items']}
    arts = list(dict.fromkeys(k[0] for k in paras)); rng = random.Random(a.seed)
    there = [f for f in (SHEET % w for w in 'AB') if os.path.exists(os.path.join(a.sheets, f))]
    if there: sys.exit('These sheets are already in %s and may be labelled: %s. Nothing was written. Draw into an empty folder.' % (a.sheets, ', '.join(there)))
    know([r['text'] for r in rows]); per = -(-a.paragraphs // len(arts)); chosen = []; seen = {}
    for art in arts:
        c = [(pid, ss) for (x, pid), ss in paras.items() if x == art and 4 <= len(ss) <= 8 and (x, pid) not in avoid]; rng.shuffle(c)
        n = engine([{'do': 'count', 'text': ' '.join(s['text'] for s in ss)} for _, ss in c])
        ok = [(pid, ss) for (pid, ss), k in zip(c, n) if k == len(ss)]                  # the page reads the paragraph as the corpus splits it
        ok = [(pid, ss) for pid, ss in ok if any(to_read(s['text']) for s in ss)]      # and the rule finds at least one word to read
        seen[art] = {'paragraphs_of_four_to_eight_sentences_not_drawn_before': len(c), 'that_the_rules_can_measure': len(ok)}
        chosen += [(art, pid, ss) for pid, ss in ok[:per]]
    chosen = chosen[:a.paragraphs]; rng.shuffle(chosen)
    items, sheet = [], []
    for n, (art, pid, ss) in enumerate(chosen):
        para = '\n'.join('%d. %s' % (i + 1, s['text']) for i, s in enumerate(ss))
        for si, s in enumerate(ss):
            for w, nth in to_read(s['text']):
                iid = 'refs-%03d-%02d' % (n + 1, sum(1 for x in items if x['paragraph_n'] == n + 1) + 1)
                items.append({'id': iid, 'paragraph_n': n + 1, 'article': art, 'paragraph': pid, 'sentences': [int(x['markable_id']) for x in ss], 'sentence': si + 1, 'word': w.split()[0].lower(), 'nth': nth})
                sheet.append([iid, para, si + 1, w, nth + 1, ''])
    os.makedirs(a.sheets, exist_ok=True)
    for who in 'AB':
        with io.open(os.path.join(a.sheets, SHEET % who), 'w', newline='', encoding='utf-8') as fh:
            w = csv.writer(fh); w.writerow(HEAD); w.writerows(sheet)
    OUT = {'note': 'Where the items of the natural set of job 9 in docs/local-llm-plan.md are, from tools/trials/label_sheets_refs.py draw. The words of the articles are in the sheets, outside the repository; '
                   'an item keeps only the pronoun or the word this, these or those that the rule found, and which of its kind it is in the sentence, counted from 0. Drawn by rule and by seed from the gold standard of SKILL-IR-Discourse (Wolska et al. 2026; CC BY 4.0), '
                   'the same number of paragraphs from each article, and not read while they were drawn.', 'seed': a.seed, 'articles': arts,
           'jobs': {'refs': {'asked_for_paragraphs': a.paragraphs, 'paragraphs': len(chosen), 'drawn': len(items), 'by_article': seen,
                             'by_kind': dict(collections.Counter('pronoun' if it['word'] in PRON else 'pointer' for it in items)), 'items': items}}}
    json.dump(OUT, io.open(a.out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print('refs: %d paragraphs of %d asked for, %d words to read | %s' % (len(chosen), a.paragraphs, len(items), json.dumps(seen))); print('wrote', a.out, 'and two sheets in', a.sheets)

if a.step == 'agree':
    S = json.load(io.open(a.sets, encoding='utf-8')); L = {}
    for who in 'AB':
        f = os.path.join(a.sheets, SHEET % who)
        if not os.path.exists(f): sys.exit('No sheet %s in %s.' % (SHEET % who, a.sheets))
        L[who] = {r[0]: (r[-1] or '').strip() for r in list(csv.reader(io.open(f, newline='', encoding='utf-8')))[1:]}
    if not any(L['A'].values()) or not any(L['B'].values()): sys.exit('refs not labelled yet')
    special = lambda t: {'none': 'none', 'no': 'none', '-': 'none', 'before': 'before', 'idea': 'idea'}.get(t.lower().strip('. '))
    ids = [it['id'] for it in S['jobs']['refs']['items']]; kind = {it['id']: 'pronoun' if it['word'] in PRON else 'pointer' for it in S['jobs']['refs']['items']}
    both = [i for i in ids if L['A'].get(i) and L['B'].get(i)]; empty = [i for i in ids if i not in both]
    texts = sorted({L[w][i] for w in 'AB' for i in both if not special(L[w][i])})
    st = dict(zip(texts, engine([{'do': 'stems', 'text': t} for t in texts]))) if texts else {}
    rows, agree = [], {}
    for i in both:
        x, y = L['A'][i], L['B'][i]; px, py = special(x), special(y); sx, sy = set(st.get(x, [])), set(st.get(y, [])); shared = sx & sy
        agree[i] = (px == py) if (px or py) else bool(shared) and len(shared) >= len(sx) / 2 and len(shared) >= len(sy) / 2
        rows.append({'id': i, 'kind': kind[i], 'A': px or len(sx), 'B': py or len(sy), 'both_marked': len(shared), 'agree': agree[i]})     # how many content words each copied, and not the words
    ideas = sum(1 for i in both if special(L['A'][i]) == 'idea' and special(L['B'][i]) == 'idea')     # agreed as an idea: reported, and left out of the mark, since coreference models do not follow ideas
    n = sum(agree.values()); by = {k: {'items': sum(1 for i in ids if kind[i] == k), 'agree': sum(1 for i in both if kind[i] == k and agree[i])} for k in ('pronoun', 'pointer')}
    OUT = {'note': 'How far two people agree on the natural set of job 9, from tools/trials/label_sheets_refs.py agree. Numbers, and no words of the articles.',
           'jobs': {'refs': {'items': len(ids), 'labelled_by_both': len(both), 'left_empty_by_one_or_both': len(empty), 'agree': n, 'share_of_all_items': round(n / max(1, len(ids)), 3),
                             'clear_enough_to_test': n >= 2 * len(ids) / 3, 'by_kind': by, 'agreed_as_an_idea': ideas,
                             'rows': rows + [{'id': i, 'kind': kind[i], 'A': 'empty' if not L['A'].get(i) else 'answered', 'B': 'empty' if not L['B'].get(i) else 'answered', 'agree': False} for i in empty]}}}
    json.dump(OUT, io.open(a.out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print('refs items', len(ids), '| labelled by both', len(both), '| left empty by one or both', len(empty), '| agree', n, '| two in three of all items, or more:', n >= 2 * len(ids) / 3, '|', json.dumps(by)); print('wrote', a.out)
