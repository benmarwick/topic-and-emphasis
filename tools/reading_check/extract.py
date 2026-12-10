import json, re, sys, pathlib
G = pathlib.Path('/home/claude/gitenberg')
def take(path, a, b):
    lines = path.read_text(encoding='utf-8').splitlines()[a-1:b]
    paras, cur = [], []
    for l in lines:
        if l.strip(): cur.append(l.strip())
        elif cur: paras.append(' '.join(cur)); cur = []
    if cur: paras.append(' '.join(cur))
    paras = [re.sub(r'\s*--\s*', '—', p) for p in paras]
    return '\n\n'.join(paras)
a = next(G.glob('*1228')) / '1228.txt'
b = next(G.glob('*2009')) / '2009.txt'
out = [{'doc_id': 'intro-1859', 'text': take(a, 308, 470)}, {'doc_id': 'intro-1872', 'text': take(b, 692, 847)}]
with open('/home/claude/ff/mark/intro.jsonl', 'w') as f:
    for o in out: f.write(json.dumps(o, ensure_ascii=False) + '\n')
for o in out: print(o['doc_id'], len(o['text'].split()), 'words', o['text'].count('\n\n') + 1, 'paragraphs')
