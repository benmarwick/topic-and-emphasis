#!/usr/bin/env python3
"""Questions for route S of job 9 (docs/decision-model-plan.md): one pronoun or pointer marked in a paragraph, and lettered
options for what it refers to. The same prompt is used for training and for every test.

    python3 tools/trials/decision_items.py t3    --gum GUM-FOLDER --out tools/trials/coref_t3_gum_academic.json
    python3 tools/trials/decision_items.py train --gum GUM-FOLDER [--no-gum] [--gap GAP-FOLDER] [--winogrande FILE ...] [--with-sa] --out FOLDER

t3     builds T3 from the 18 academic documents of GUM (Zeldes 2017): every pronoun and every this, these, those or that
       which GUM marks as a mention. The file keeps where each item is (token numbers, entity numbers and the GUM commit),
       and no words of the articles; the runner rebuilds the text from a GUM folder at that commit.
train  writes train.jsonl and valid.jsonl for mlx-lm ({"prompt": ..., "completion": " B"}) and manifest.json, from GUM's
       documents whose text is CC BY (court, news, interview; with --with-sa also biographies and WikiVoyage, CC BY-SA),
       GAP (Webster et al. 2018; Apache 2.0) and WinoGrande (Sakaguchi et al. 2020; CC BY 4.0). GUM's academic writing
       is never used. GUM's train partition goes to train.jsonl and its dev partition to valid.jsonl, its test partition
       to neither; GAP's development file to train and validation file to valid, its test file to neither; WinoGrande's
       train file to train and dev file to valid. Write it outside the repository, for example in model/trial/, which git
       ignores: the files hold the texts.

How a GUM item is made. The context is the paragraph of the mention up to the end of its sentence, with the paragraph
before when the mention is in the first or second sentence of its own, at most 8 sentences. An option is an entity with a
mention in the context before the target that is not a pronoun or a bare pointer; it is shown by its longest such mention
of at most 12 tokens. The 7 entities mentioned nearest before the target are offered, in an order shuffled by the item's
id, and "none of these" comes last. The answer is the target's entity. An item is left out when that entity is mentioned
before the target only outside the context, or only by a pronoun in it, or is not among the 7; it answers "none of these"
when the entity is not mentioned before the target in the document at all. Each left-out item is counted.
"""
import argparse, csv, glob, hashlib, io, json, os, random, re, subprocess, sys

PRON = {w: k for k, ws in {'it': 'it its itself', 'they': 'they them their theirs themselves', 'he': 'he him his himself', 'she': 'she her hers herself'}.items() for w in ws.split()}
POINT = {'this': 'it', 'that': 'it', 'these': 'they', 'those': 'they'}
LETTERS = 'ABCDEFGH'
NONE = 'none of these'
OTHER_PRON = set('i me my mine myself we us our ours ourselves you your yours yourself yourselves one oneself'.split())
PRON_TAGS = ('PRP', 'PRP$', 'PP', 'PP$')                  # Penn and TreeTagger, which GUM's XML uses
PLURAL_TAGS = ('NNS', 'NNPS', 'NPS')
BLOCKS = {'p', 'head', 'item', 'caption', 'quote', 'l', 'sp', 'note', 'figure', 'row', 'cell'}
ACADEMIC = 'academic'
GENRES_BY = ['court', 'news', 'interview']        # text CC BY (GUM LICENSE.md)
GENRES_SA = ['bio', 'voyage']                     # text CC BY-SA

def prompt(text, target, options):
    """The one prompt: the paragraph with the target in brackets, the question, the lettered options, and 'Answer:'."""
    return 'Paragraph: %s\n\nWho or what does [%s] refer to?\n%s\nAnswer:' % (text, target, '\n'.join('%s. %s' % (LETTERS[i], o) for i, o in enumerate(options)))

def shuffled(xs, key):
    r = random.Random(int(hashlib.sha256(key.encode()).hexdigest()[:12], 16)); xs = list(xs); r.shuffle(xs); return xs

# ---------------------------------------------------------------- GUM
def read_gum(gum, doc):
    """Tokens of one GUM document with sentence, block, PTB tag and relation, and its mentions as token spans."""
    toks, s, b, opened, inw = [], -1, -1, False, 0
    for line in io.open(os.path.join(gum, 'xml', doc + '.xml'), encoding='utf-8'):
        line = line.rstrip('\n')
        if line.startswith('<'):
            m = re.match(r'<([a-z]+)', line)
            if m and m.group(1) in BLOCKS: b += 1; opened = True
            if m and m.group(1) == 's':
                s += 1
                if not opened: b += 1; opened = True     # a sentence outside any block starts one of its own
            if line.startswith('</') and line[2:].split('>')[0] in BLOCKS: opened = False
            if line.startswith('<w>') or line.startswith('<w '): inw = 1
            if line.startswith('</w>'): inw = 0
            continue
        if not line.strip(): continue
        f = line.split('\t'); toks.append({'w': f[0], 'pos': f[1], 'rel': f[5] if len(f) > 5 else '', 's': s, 'b': b, 'glue': inw > 1})
        if inw: inw += 1                                   # the parts of one word, such as Eye - Tracking, are joined with no space
    ann = [l.rstrip('\n').split('\t') for l in io.open(os.path.join(gum, 'coref', 'gum', 'conll', doc + '.conll'), encoding='utf-8') if l.strip() and not l.startswith('#')]
    if len(ann) != len(toks): raise SystemExit('%s: %d tokens in the XML and %d in the CoNLL file' % (doc, len(toks), len(ann)))
    stack, ments = {}, []
    for i, row in enumerate(ann):
        col = row[2] if len(row) > 2 else '_'
        for m in re.finditer(r'(\()?([a-z]+)-(\d+)((?:-[^()|]*)?)(\))?', col):
            op, typ, eid, _, cl = m.groups()
            if op: stack.setdefault(eid, []).append((i, typ))
            if cl:
                st, t = stack[eid].pop(); ments.append({'start': st, 'end': i, 'eid': int(eid), 'type': t})
    return toks, ments

def detok(ws, glue=None):
    out = ''
    for k, w in enumerate(ws):
        if glue and glue[k] and out: out += w; continue
        if not out or re.match(r"^([,.;:!?%)\]}]|'s|'re|'ve|'ll|'d|'m|n't|’s)$", w, re.I) or out.endswith(('(', '[', '{', '“')) or (out.endswith('"') and out.count('"') % 2 == 1): out += w
        else: out += ' ' + w
    return out

def is_pron(T, m): return m['start'] == m['end'] and T[m['start']]['w'].lower() in PRON and T[m['start']]['pos'] in PRON_TAGS
def is_any_pron(T, m): return m['start'] == m['end'] and (T[m['start']]['w'].lower() in PRON or T[m['start']]['w'].lower() in OTHER_PRON)
def is_bare_point(T, m): return m['start'] == m['end'] and T[m['start']]['w'].lower() in POINT
def kind_of(T, m):
    w = T[m['start']]['w'].lower()
    if is_pron(T, m): return 'pronoun'
    if w in POINT and T[m['start']]['pos'] == 'DT': return 'pointer'
    return None

def gum_items(gum, doc, stats, reach=False):
    T, M = read_gum(gum, doc); items = []
    sent_start = {}; [sent_start.setdefault(t['s'], i) for i, t in enumerate(T)]
    sent_block = {t['s']: t['b'] for t in T}
    for m in sorted(M, key=lambda x: (x['start'], -x['end'])):
        k = kind_of(T, m)
        if not k: continue
        stats['targets'] = stats.get('targets', 0) + 1
        s = T[m['start']]['s']; b = sent_block[s]
        sents = sorted({t['s'] for t in T if t['b'] == b and t['s'] <= s})
        if sents.index(s) < 2: sents = sorted({t['s'] for t in T if t['b'] == b - 1} | set(sents))
        sents = sents[-8:]; c0 = sent_start[sents[0]]; c1 = max(i for i, t in enumerate(T) if t['s'] == s)
        before = [x for x in M if x['end'] < m['start'] and x['start'] >= c0]
        ents = {}
        for x in before:
            e = ents.setdefault(x['eid'], {'last': -1, 'labels': []}); e['last'] = max(e['last'], x['end'])
            if not is_any_pron(T, x) and not is_bare_point(T, x): e['labels'].append(x)
        ok = {e: v for e, v in ents.items() if v['labels']}
        near = sorted(ok, key=lambda e: -ok[e]['last'])[:7]
        earlier_anywhere = any(x['eid'] == m['eid'] and x['end'] < m['start'] for x in M)
        if m['eid'] in near: ans = m['eid']
        elif m['eid'] in ok: stats['left_out_not_among_the_7_nearest'] = stats.get('left_out_not_among_the_7_nearest', 0) + 1; continue
        elif earlier_anywhere: stats['left_out_named_only_outside_the_context_or_by_a_pronoun'] = stats.get('left_out_named_only_outside_the_context_or_by_a_pronoun', 0) + 1; continue
        else: ans = None
        opts = []
        for e in near:
            L = ok[e]['labels']; short = [x for x in L if x['end'] - x['start'] < 12]
            lab = max(short, key=lambda x: (x['end'] - x['start'], x['end'])) if short else max(L, key=lambda x: x['end'])
            opts.append({'eid': e, 'span': [lab['start'], min(lab['end'], lab['start'] + 11)], 'cut': lab['end'] - lab['start'] >= 12})
        iid = '%s:%d-%d' % (doc, m['start'], m['end'])
        opts = shuffled(opts, iid)
        # the two rules the route has to beat
        prev = [i for i, t in enumerate(T) if t['s'] == s - 1]
        subj = next((i for i in prev if T[i]['rel'].startswith('nsubj')), None)
        inside = sorted([x for x in M if subj is not None and x['start'] <= subj <= x['end'] and x['eid'] in near], key=lambda x: x['end'] - x['start'])
        cls = PRON.get(T[m['start']]['w'].lower()) or POINT[T[m['start']]['w'].lower()]
        def plural(e): return any(T[x['end']]['pos'] in PLURAL_TAGS for x in ok[e]['labels']) or any(x['eid'] == e and (PRON.get(T[x['start']]['w'].lower()) == 'they' or T[x['start']]['w'].lower() in ('these', 'those')) for x in before)
        def person(e): return any(x['eid'] == e and x['type'] == 'person' for x in before)
        def fits(e): return (cls in ('he', 'she') and person(e) and not plural(e)) or (cls == 'it' and not person(e) and not plural(e)) or (cls == 'they' and plural(e))
        fit = next((e for e in sorted(near, key=lambda e: -ok[e]['last']) if fits(e)), None)
        nearest = max(near, key=lambda e: ok[e]['last']) if near else None
        items.append({'id': iid, 'doc': doc, 'kind': k, 'target': [m['start'], m['end']], 'context': [c0, c1], 'options': opts, 'answer': ans,
                      'rule_subject_before': inside[0]['eid'] if inside else None, 'rule_nearest_that_fits': fit if fit is not None else nearest})
        if reach:                                                     # for decision_holdback.py: the options that fit and are named close before
            r0 = sent_start.get(s - 1, sent_start[s])
            items[-1]['fit_in_reach'] = sorted({x['eid'] for x in M if x['start'] >= r0 and x['end'] < m['start'] and x['eid'] in near and fits(x['eid'])})
        stats['items'] = stats.get('items', 0) + 1; stats[k] = stats.get(k, 0) + 1
        if ans is None: stats['answer_none'] = stats.get('answer_none', 0) + 1
    return items, T

def gum_render(T, it):
    """The prompt, the letters' meaning and the answer's letter, for a GUM item."""
    a, b = it['target']; c0, c1 = it['context']
    G = lambda i, j: (lambda seg: [False] + [t['glue'] for t in seg[1:]])(T[i:j + 1])
    ws = [t['w'] for t in T[c0:c1 + 1]]; ws[a - c0] = '[' + ws[a - c0]; ws[b - c0] = ws[b - c0] + ']'
    text = detok(ws, G(c0, c1)); target = detok([t['w'] for t in T[a:b + 1]], G(a, b))
    labels = [detok([t['w'] for t in T[o['span'][0]:o['span'][1] + 1]], G(*o['span'])) + ('…' if o['cut'] else '') for o in it['options']] + [NONE]
    eids = [o['eid'] for o in it['options']] + [None]
    return prompt(text, target, labels), eids

def gum_docs(gum, genres):
    return sorted(os.path.basename(f)[:-6] for g in genres for f in glob.glob(os.path.join(gum, 'coref', 'gum', 'conll', 'GUM_%s_*.conll' % g)))

def partition(gum, doc):
    head = io.open(os.path.join(gum, 'xml', doc + '.xml'), encoding='utf-8').readline()
    m = re.search(r'partition="([a-z]+)"', head); return m.group(1) if m else 'train'

def gum_commit(gum):
    try: return subprocess.run(['git', '-C', gum, 'rev-parse', 'HEAD'], capture_output=True, text=True, check=True).stdout.strip()
    except Exception: return None

# ---------------------------------------------------------------- GAP and WinoGrande
def gap_rows(path):
    for r in csv.DictReader(io.open(path, encoding='utf-8'), delimiter='\t'):
        o = int(r['Pronoun-offset']); t = r['Text']; p = r['Pronoun']
        if t[o:o + len(p)] != p: continue
        text = t[:o] + '[' + p + ']' + t[o + len(p):]
        names = shuffled([('A', r['A']), ('B', r['B'])], 'gap:' + r['ID'])
        ans = 'A' if r['A-coref'].upper() == 'TRUE' else 'B' if r['B-coref'].upper() == 'TRUE' else None
        opts = [n for _, n in names] + [NONE]; letter = LETTERS[[k for k, _ in names].index(ans)] if ans else LETTERS[len(opts) - 1]
        yield {'prompt': prompt(text, p, opts), 'completion': ' ' + letter}

def winogrande_rows(path):
    if path.endswith('.parquet'):
        import pandas as pd; rows = pd.read_parquet(path).to_dict('records')
    else: rows = [json.loads(l) for l in io.open(path, encoding='utf-8') if l.strip()]
    for r in rows:
        if str(r.get('answer', '')) not in ('1', '2') or r['sentence'].count('_') != 1: continue
        names = shuffled([('1', r['option1']), ('2', r['option2'])], 'wg:' + str(r.get('qID', r['sentence'])))
        opts = [n for _, n in names] + [NONE]; letter = LETTERS[[k for k, _ in names].index(str(r['answer']))]
        yield {'prompt': prompt(r['sentence'].replace('_', '[_]'), '_', opts), 'completion': ' ' + letter}

# ---------------------------------------------------------------- commands
if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('step', choices=['t3', 'train']); ap.add_argument('--gum', default=''); ap.add_argument('--out', required=True); ap.add_argument('--no-gum', action='store_true', help='train: leave GUM out of the training questions (dev-common.jsonl still uses its dev partition)')
    ap.add_argument('--gap', default=''); ap.add_argument('--winogrande', nargs='*', default=[]); ap.add_argument('--with-sa', action='store_true')
    a = ap.parse_args()
    if a.step == 't3':
        stats, items = {}, []
        docs = gum_docs(a.gum, [ACADEMIC])
        for d in docs: items += gum_items(a.gum, d, stats)[0]
        OUT = {'note': 'T3 of docs/decision-model-plan.md: every pronoun and pointer that GUM marks as a mention in its %d academic documents, as questions with lettered options, from tools/trials/decision_items.py t3. '
                       'Token and entity numbers only; the runner rebuilds the words from a GUM folder at the commit below. GUM (Zeldes 2017): text of the academic documents CC BY 4.0, annotations CC BY 4.0. '
                       'answer is the entity GUM gives the target, or null for "none of these". rule_subject_before is the entity named by the subject of the sentence before, by GUM\'s own relations, or null; rule_nearest_that_fits is the nearest option whose number and person fit the target, or the nearest option if none fits.' % len(docs),
               'gum_commit': gum_commit(a.gum), 'documents': docs, 'counts': stats, 'items': items}
        json.dump(OUT, io.open(a.out, 'w', encoding='utf-8'), indent=0); print(json.dumps(stats))
    else:
        os.makedirs(a.out, exist_ok=True); man = {'sources': {}, 'note': 'Training questions for route S of job 9, from tools/trials/decision_items.py train. GUM academic writing is not used.'}
        sets = {'train': [], 'valid': []}
        genres = GENRES_BY + (GENRES_SA if a.with_sa else []); common = []
        for g in (genres if a.gum else []):
            for d in gum_docs(a.gum, [g]):
                part = partition(a.gum, d)
                if part == 'test': continue
                st = {}; its, T = gum_items(a.gum, d, st)
                for it in its:
                    p, eids = gum_render(T, it); row = {'prompt': p, 'completion': ' ' + LETTERS[eids.index(it['answer'])], 'source': 'gum-' + g}
                    if part != 'train': common.append(row)
                    if not a.no_gum: sets['train' if part == 'train' else 'valid'].append(row)
        if a.gap:
            for f, part in [('gap-development.tsv', 'train'), ('gap-validation.tsv', 'valid')]:
                for r in gap_rows(os.path.join(a.gap, f)):
                    r['source'] = 'gap'; sets[part].append(r)
                    if part == 'valid': common.append(r)
        for f in a.winogrande:
            part = 'valid' if re.search(r'dev|valid', f) else 'train'                  # the path, since the parquet files are named 0000.parquet
            for r in winogrande_rows(f): r['source'] = 'winogrande'; sets[part].append(r)
        for part, rows in sets.items():
            rows = shuffled(rows, 'mix:' + part)
            with io.open(os.path.join(a.out, part + '.jsonl'), 'w', encoding='utf-8') as fh:
                for r in rows: fh.write(json.dumps({'prompt': r['prompt'], 'completion': r['completion']}, ensure_ascii=False) + '\n')
            man['sources'][part] = {s: sum(1 for r in rows if r['source'] == s) for s in sorted({r['source'] for r in rows})}
            man['sources'][part]['answers'] = {L: sum(1 for r in rows if r['completion'] == ' ' + L) for L in LETTERS}
        with io.open(os.path.join(a.out, 'dev-common.jsonl'), 'w', encoding='utf-8') as fh:
            for r in common: fh.write(json.dumps({'prompt': r['prompt'], 'completion': r['completion'], 'source': r['source']}, ensure_ascii=False) + '\n')
        man['dev_common'] = {s: sum(1 for r in common if r['source'] == s) for s in sorted({r['source'] for r in common})}
        man['note'] += ' dev-common.jsonl holds the same development questions for every mix (GAP validation and the dev partition of GUM\'s CC BY genres), to choose between mixes on.'
        man['gum_commit'] = gum_commit(a.gum) if a.gum else None; man['gum_genres'] = genres if a.gum and not a.no_gum else []
        man['licences'] = {'gum-court, gum-news, gum-interview': 'text CC BY (2.5 or 4.0), annotations CC BY 4.0', 'gum-bio, gum-voyage': 'text CC BY-SA 3.0, annotations CC BY 4.0', 'gap': 'Apache 2.0', 'winogrande': 'CC BY 4.0'}
        json.dump(man, io.open(os.path.join(a.out, 'manifest.json'), 'w', encoding='utf-8'), indent=1); print(json.dumps(man['sources']))
