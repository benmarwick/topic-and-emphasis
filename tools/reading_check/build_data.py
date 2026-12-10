import json, re
d = json.load(open('intro_analysis.json'))
S = d['sentences']
def toks(t):
    out = []
    for raw in t.split():
        for part in re.split(r'(—)', raw):
            if not part or part == '—':
                if part and out: out[-1]['post'] += part
                continue
            m = re.match(r"^([\(\[\"'‘“]*)(.*?)([\.,;:!?\)\]\"'’”]*)$", part)
            pre, core, post = m.groups()
            if not core: core, pre, post = part, '', ''
            out.append({'w': core, 'pre': pre, 'post': post})
    return out
def norm(w): return re.sub(r"[^a-z0-9']", '', w.lower())
def find(tk, word, near, before=None):
    if not word: return None
    first = norm(word.split()[0])
    hits = [i for i, t in enumerate(tk) if norm(t['w']) == first and (before is None or i <= before)]
    if not hits: return None
    return min(hits, key=lambda i: abs(i - near))
by = {}
for r in S:
    by.setdefault(r['doc_id'], []).append(r)
items, seen = [], {}
for doc in ['intro-1859', 'intro-1872']:
    rows = by[doc]
    for k, r in enumerate(rows):
        t = r['text']
        ed = doc[-4:]
        if t in seen:
            items[seen[t]]['eds'].append({'ed': ed, 'n': k + 1, 'p': r['paragraph_id']})
            continue
        tk = toks(t)
        wb = r['words_before_main_verb']
        v = find(tk, r['main_verb'], wb if wb is not None else 0)
        nv = len(r['main_verb'].split()) if r['main_verb'] else 0
        verb = list(range(v, min(len(tk), v + nv))) if v is not None else []
        s = find(tk, r['subject'], (v if v is not None else 0) - 1, before=v)
        prev = rows[k - 1]['text'] if k > 0 and rows[k - 1]['paragraph_id'] == r['paragraph_id'] else ''
        seen[t] = len(items)
        items.append({'id': 's%02d' % (len(items) + 1), 'text': t, 'tok': tk, 'prev': prev,
                      'eds': [{'ed': ed, 'n': k + 1, 'p': r['paragraph_id']}],
                      'rule': {'verb': verb, 'subj': s, 'verb_text': r['main_verb'], 'subj_text': r['subject'], 'verb_base': r['verb_base']}})
miss = [it['id'] for it in items if it['rule']['verb_text'] and not it['rule']['verb']]
print(len(items), 'distinct; both editions:', sum(len(i['eds']) == 2 for i in items), '; unmatched verbs:', miss)
print('tokens/sentence max', max(len(i['tok']) for i in items))
json.dump(items, open('items.json', 'w'), ensure_ascii=False)
