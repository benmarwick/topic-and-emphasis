#!/usr/bin/env python3
"""The natural sets of docs/local-llm-plan.md: draw the items, write a sheet for each of two labellers, and count how far they agree.

    python3 tools/trials/label_sheets.py draw  --skill-ir FOLDER --sheets FOLDER-OUTSIDE-THE-REPOSITORY --out docs/trials/natural-sets.json
    python3 tools/trials/label_sheets.py agree --sheets FOLDER-OUTSIDE-THE-REPOSITORY --sets docs/trials/natural-sets.json --out docs/trials/natural-labels.json

The plan asks for published prose labelled by two people working apart. The prose here is the gold standard of
SKILL-IR-Discourse (Wolska et al. 2026; CC BY 4.0): five published articles in international relations, already split into
paragraphs and sentences. --skill-ir is its folder skill-ir-discourse.

draw   picks the items by rule and by a seed, the same number from each article, and reads none of them. It writes two
       sheets for each job, one for each labeller, with nothing filled in and nothing of what the rules or a model found.
       The sheets hold the words of the articles, so they go in a folder outside the repository. The file named by --out
       holds only where each item is: its article, its paragraph and its sentences.
         news    job 1. A sentence with the two before it in its paragraph. The labeller copies the words that are its news.
         links   job 2. Two neighbouring sentences that share no content word by stem. The labeller says whether the second
                 refers back to the first in other words, and copies the words that do it, or writes none.
         point   job 3. A paragraph of four to eight sentences. The labeller gives the number of the sentence that states
                 its point, or none.
       Only items the page's rules can measure are drawn: a main verb is found, and for a pair the test of trial 1 is met.
agree  reads the filled sheets and counts, for each job, the items on which the two labellers agree. It writes numbers
       and no words of the articles.
"""
import argparse, collections, csv, io, json, os, random, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap = argparse.ArgumentParser()
ap.add_argument('step', choices=['draw', 'agree']); ap.add_argument('--skill-ir', default=''); ap.add_argument('--sheets', required=True); ap.add_argument('--sets', default=''); ap.add_argument('--out', required=True)
ap.add_argument('--seed', type=int, default=20261129); ap.add_argument('--news', type=int, default=60); ap.add_argument('--links', type=int, default=150); ap.add_argument('--point', type=int, default=40)
a = ap.parse_args()

NODE = r"""const fs=require('fs'),p=require('path'),R=%s,rd=f=>fs.readFileSync(p.join(R,f),'utf8'),j=f=>JSON.stringify(rd(f).split(/\s+/).join(' '));
const E=new Function('const NGSL_RAW='+j('src/ngsl.txt')+';const NAWL_RAW='+j('src/nawl.txt')+';'+rd('src/engine.js')+';return E;')();
const Q=JSON.parse(fs.readFileSync(0,'utf8')),out=[];
const stems=t=>(t.match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g)||[]).map(w=>w.toLowerCase()).filter(w=>!E.isFunc(w)).map(w=>E.stem(w));
const span=st=>{if(st.vTok==null||st.vTok<0)return null;let wt=0,ws=0;st.T.forEach((tk,i)=>{if(tk.w){if(i<st.vTok)wt++;else ws++;}});if(!wt||ws<2)return null;return{cw:st.cw.some(c=>c.i<st.vTok)};};
for(const q of Q){
  if(q.do==='stems'){out.push(stems(q.text));continue;}
  const A=E.analyze(q.text,{}),S=A.sents,s=S[S.length-1],r={sentences:S.length,words:s?s.T.filter(t=>t.w).length:0,verb:!!(s&&s.vTok>=0),verb_at:s&&s.vTok>=0?s.T[s.vTok].s:null};
  if(q.do==='pair'&&S.length===2){const e=span(S[0]),g=span(S[1]);r.measurable=!!(e&&g&&g.cw);const first=new Set(S[0].cw.map(c=>c.k));r.shared=S[1].cw.filter(c=>first.has(c.k)).length;}
  out.push(r);}
console.log(JSON.stringify(out));"""
def engine(queries): return json.loads(subprocess.run(['node', '-e', NODE % json.dumps(ROOT)], input=json.dumps(queries), capture_output=True, text=True, check=True).stdout)
def content(texts): return dict(zip(texts, engine([{'do': 'stems', 'text': t} for t in texts]))) if texts else {}
JOBS = {'news': ['id', 'the two sentences before', 'the sentence', 'its news: copy the words'], 'links': ['id', 'sentence 1', 'sentence 2', 'the words of sentence 2 that refer back, or none'],
        'point': ['id', 'the paragraph', 'the number of the sentence that states its point, or none']}

if a.step == 'draw':
    rows = list(csv.DictReader(io.open(os.path.join(a.skill_ir, 'csv', 'goldstandard', 'goldstandard.csv'), newline='', encoding='utf-8')))
    paras = collections.OrderedDict()
    for r in rows: paras.setdefault((r['task_id'], r['paragraph_id']), []).append(r)
    for k in paras: paras[k].sort(key=lambda r: int(r['markable_id']))
    arts = list(dict.fromkeys(k[0] for k in paras)); rng = random.Random(a.seed)
    # every candidate, in a seeded order within its article
    cand = {j: {x: [] for x in arts} for j in JOBS}
    for (art, pid), ss in paras.items():
        for i in range(2, len(ss)): cand['news'][art].append((pid, [ss[i - 2], ss[i - 1], ss[i]]))
        for i in range(1, len(ss)): cand['links'][art].append((pid, [ss[i - 1], ss[i]]))
        if 4 <= len(ss) <= 8: cand['point'][art].append((pid, ss))
    def usable(job, got):
        if job == 'news': return got['sentences'] == 3 and got['verb'] and 8 <= got['words'] <= 45
        if job == 'links': return got['sentences'] == 2 and got.get('measurable') and got.get('shared') == 0
        return True
    OUT = {'note': 'Where the items of the natural sets of docs/local-llm-plan.md are, from tools/trials/label_sheets.py draw. The words are in the sheets, outside the repository. '
                   'Drawn by rule and by seed from the gold standard of SKILL-IR-Discourse (Wolska et al. 2026; CC BY 4.0), the same number from each article, and not read while they were drawn.', 'seed': a.seed, 'articles': arts, 'jobs': {}}
    os.makedirs(a.sheets, exist_ok=True)
    there = [f for f in ('%s-labeller-%s.csv' % (j, w) for j in JOBS for w in 'AB') if os.path.exists(os.path.join(a.sheets, f))]
    if there: sys.exit('These sheets are already in %s and may be labelled: %s. Nothing was written. Draw into an empty folder.' % (a.sheets, ', '.join(there)))
    for job in JOBS:
        want = {'news': a.news, 'links': a.links, 'point': a.point}[job]; per = -(-want // len(arts)); chosen = []; seen = {}
        for art in arts:
            c = cand[job][art]; rng.shuffle(c)
            got = engine([{'do': 'pair' if job == 'links' else 'last', 'text': ' '.join(s['text'] for s in ss)} for _, ss in c]) if job != 'point' else engine([{'do': 'last', 'text': ' '.join(s['text'] for s in ss)} for _, ss in c])
            ok = [(pid, ss) for (pid, ss), g in zip(c, got) if (usable(job, g) if job != 'point' else g['sentences'] == len(ss))]; seen[art] = {'candidates': len(c), 'that_the_rules_can_measure': len(ok)}
            chosen += [(art, pid, ss) for pid, ss in ok[:per]]
        chosen = chosen[:want] if len(chosen) > want else chosen; rng.shuffle(chosen)
        items = [{'id': '%s-%03d' % (job, n + 1), 'article': art, 'paragraph': pid, 'sentences': [int(s['markable_id']) for s in ss]} for n, (art, pid, ss) in enumerate(chosen)]
        OUT['jobs'][job] = {'asked_for': want, 'drawn': len(items), 'by_article': seen, 'items': items}
        for who in 'AB':
            with io.open(os.path.join(a.sheets, '%s-labeller-%s.csv' % (job, who)), 'w', newline='', encoding='utf-8') as fh:
                w = csv.writer(fh); w.writerow(JOBS[job])
                for it, (art, pid, ss) in zip(items, chosen):
                    t = [s['text'] for s in ss]
                    w.writerow([it['id'], ' '.join(t[:2]), t[2], ''] if job == 'news' else [it['id'], t[0], t[1], ''] if job == 'links' else [it['id'], '\n'.join('%d. %s' % (i + 1, x) for i, x in enumerate(t)), ''])
        print(job, 'drawn', len(items), 'of', want, '|', json.dumps(seen))
    json.dump(OUT, io.open(a.out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False); print('wrote', a.out, 'and six sheets in', a.sheets)

if a.step == 'agree':
    S = json.load(io.open(a.sets, encoding='utf-8')); OUT = {'note': 'How far two people agree on the natural sets, from tools/trials/label_sheets.py agree. Numbers, and no words of the articles.', 'jobs': {}}
    for job in JOBS:
        L = {}
        for who in 'AB':
            f = os.path.join(a.sheets, '%s-labeller-%s.csv' % (job, who))
            if not os.path.exists(f): L = None; break
            L[who] = {r[0]: (r[-1] or '').strip() for r in list(csv.reader(io.open(f, newline='', encoding='utf-8')))[1:]}
        if not L or not any(L['A'].values()) or not any(L['B'].values()): print(job, 'not labelled yet'); continue
        ids = [it['id'] for it in S['jobs'][job]['items']]; both = [i for i in ids if L['A'].get(i) and L['B'].get(i)]; empty = [i for i in ids if i not in both]     # left empty by one labeller or both: counted as not agreed
        none = lambda t: t.lower().strip('. ') in ('none', 'no', '-')
        if job == 'point':
            num = lambda t: 'none' if none(t) else (int(re.sub(r'\D', '', t)) if re.sub(r'\D', '', t) else None); lab = {i: (num(L['A'][i]), num(L['B'][i])) for i in both}; agree = {i: x == y and x is not None for i, (x, y) in lab.items()}
            rows = [{'id': i, 'A': lab[i][0], 'B': lab[i][1], 'agree': agree[i]} for i in both]
        else:
            st = content(sorted({L[w][i] for w in 'AB' for i in both if not none(L[w][i])})); rows = []; agree = {}
            for i in both:
                x, y = L['A'][i], L['B'][i]; nx, ny = none(x), none(y); sx, sy = set(st.get(x, [])), set(st.get(y, [])); shared = sx & sy
                # the same answer: both none, or the words of each are at least half the other's, by content word
                agree[i] = (nx and ny) if (nx or ny) else bool(shared) and len(shared) >= len(sx) / 2 and len(shared) >= len(sy) / 2
                rows.append({'id': i, 'A': 'none' if nx else len(sx), 'B': 'none' if ny else len(sy), 'both_marked': len(shared), 'agree': agree[i]})     # how many content words each marked, and not the words
        n = sum(agree.values()); OUT['jobs'][job] = {'items': len(ids), 'labelled_by_both': len(both), 'left_empty_by_one_or_both': len(empty), 'agree': n, 'share_of_all_items': round(n / max(1, len(ids)), 3), 'clear_enough_to_test': n >= 2 * len(ids) / 3,
                                                    'rows': rows + [{'id': i, 'A': 'empty' if not L['A'].get(i) else 'answered', 'B': 'empty' if not L['B'].get(i) else 'answered', 'agree': False} for i in empty]}
        print(job, 'items', len(ids), '| labelled by both', len(both), '| left empty by one or both', len(empty), '| agree', n, '| two in three of all items, or more:', n >= 2 * len(ids) / 3)
    json.dump(OUT, io.open(a.out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False); print('wrote', a.out)
