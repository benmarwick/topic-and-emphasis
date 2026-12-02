#!/usr/bin/env python3
"""The data of the link model (docs/link-model-plan.md): GUM's sentences divided at the main verb, each join sorted into
one of six kinds, and the labelled pairs a copy of the meaning model is trained on.

    python3 tools/trials/link_pairs.py pairs --gum model/trial/gum --out model/trial/link-data
    python3 tools/trials/link_pairs.py h1    --gum model/trial/gum --out tools/trials/link_h1_gum_academic.json

A part is the opening of a sentence (the words before the word GUM's parse marks root) or its close (that word and the
words after it), as the page divides a sentence at its main verb.
A join is two sentences in a row within one paragraph, where the second has words before its root. Each join is one of:

  1 shares a stem      the opening shares a content-word stem with the sentence before (the first five letters of a noun,
                       proper noun, lexical verb, adjective or number of four letters or more); the rules see these
  2 no content word    the opening has none of those words; the page marks it "a pointing word"
  3 other words        the opening holds a mention, not a pronoun or a bare pointer, of something the sentence before
                       mentions
  4 pronoun only       the opening has content words, and its only link to the sentence before is a pronoun or pointer
  5 late               the opening does not link, and the close does
  6 no link            neither part mentions anything the sentence before mentions: a fresh start

pairs writes, for the CC BY genres (court, news, interview) and, marked as such, the CC BY-SA genres (bio, voyage):
  train.jsonl, dev.jsonl   one labelled pair to a line: {"a", "b", "label", "from", "doc", "genre", "licence"}.
                           Openings: a join of kind 3 gives the opening and each part of the sentence before that mentions
                           the linked thing, label 1; a join of kind 6 gives the opening and each part of the sentence
                           before, label 0. Mentions: two mentions of one thing, neither a pronoun or bare pointer, that
                           share no content-word stem, one to three sentences apart, give the part that holds the later
                           and the part that holds the earlier, label 1, and three pairs of the later part with a part of a
                           sentence 3 to 12 before it in the same document that mentions nothing it mentions, label 0,
                           drawn with seed 20261201. A pair already written is not written twice, and a part with no letters
                           in it, such as "?", is not paired.
  manifest.json            the commit of GUM, the counts of joins by genre, partition and kind, and of pairs.
GUM's test partition is not read by pairs. The academic documents are never read by pairs. The folder holds GUM's words,
so it goes under model/trial/, which git ignores.

h1 writes the held-out set H1, all joins of GUM's 18 academic documents, as document names, sentence numbers and kinds,
with no words; link_trial.py rebuilds the words from GUM when it runs.
"""
import argparse, collections, io, json, os, random, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'trials')); import decision_items as D

CONTENT = ('NN', 'NP', 'JJ', 'VV', 'CD')            # TreeTagger's tags in GUM's XML: NP proper nouns, VV lexical verbs
KINDS = {1: 'shares a stem', 2: 'no content word', 3: 'other words', 4: 'pronoun only', 5: 'late', 6: 'no link'}
LICENCE = {'court': 'CC BY', 'news': 'CC BY', 'interview': 'CC BY', 'bio': 'CC BY-SA', 'voyage': 'CC BY-SA', 'academic': 'CC BY'}
SEED = 20261201

def content(t): return t['pos'].startswith(CONTENT)
def stems(toks): return {t['w'].lower()[:5] for t in toks if content(t) and len(t['w']) > 3}

def read_doc(gum, doc):
    """Sentences, each with its block, its opening and close as token indices, and the mentions of each part."""
    T, M = D.read_gum(gum, doc); S = collections.OrderedDict()
    for i, t in enumerate(T): S.setdefault(t['s'], []).append(i)
    sents = []
    for s, ix in S.items():
        root = next((i for i in ix if T[i]['rel'] == 'root'), None)
        op = [i for i in ix if root is not None and i < root]; cl = [i for i in ix if root is None or i >= root]   # as the page: the close starts at the main verb
        sents.append({'s': s, 'b': T[ix[0]]['b'], 'all': ix, 'opening': op, 'close': cl, 'root': root})
    def inside(m, span): return bool(span) and m['start'] >= span[0] and m['end'] <= span[-1]
    for x in sents:
        x['m_opening'] = [m for m in M if inside(m, x['opening'])]; x['m_close'] = [m for m in M if inside(m, x['close'])]
        x['m_all'] = [m for m in M if inside(m, x['all'])]
    return T, M, sents

def text(T, span): return D.detok([T[i]['w'] for i in span], [T[i]['glue'] for i in span]) if span else ''

def wordy(x): return any(ch.isalpha() for ch in x)        # a part that is only punctuation, such as "?", is not a pair

def plain(T, m): return not D.is_any_pron(T, m) and not D.is_bare_point(T, m)

def joins(T, sents):
    """Each join of two sentences in a row within one paragraph, with its kind and the parts of the sentence before that
    mention what a kind-3 opening links to."""
    out = []
    for k in range(1, len(sents)):
        prev, cur = sents[k - 1], sents[k]
        if cur['b'] != prev['b'] or not cur['opening']: continue
        before = {m['eid'] for m in prev['m_all']}
        op = [T[i] for i in cur['opening']]
        if stems(op) & stems([T[i] for i in prev['all']]): kind = 1
        elif not any(content(t) for t in op): kind = 2
        else:
            linked = [m for m in cur['m_opening'] if m['eid'] in before]
            if any(plain(T, m) for m in linked): kind = 3
            elif linked: kind = 4
            elif any(m['eid'] in before for m in cur['m_close']): kind = 5
            else: kind = 6
        e = {'k': k, 'kind': kind}
        if kind == 3:
            eids = {m['eid'] for m in cur['m_opening'] if m['eid'] in before and plain(T, m)}
            e['linked_parts'] = [p for p in ('opening', 'close') if any(m['eid'] in eids for m in prev['m_' + p])]
        out.append(e)
    return out

def mention_pairs(T, sents):
    """Two mentions of one thing, neither a pronoun nor a bare pointer, sharing no content-word stem, 1 to 3 sentences apart."""
    where = {}
    for k, x in enumerate(sents):
        for p in ('opening', 'close'):
            for m in x['m_' + p]:
                if plain(T, m) and stems([T[i] for i in range(m['start'], m['end'] + 1)]): where.setdefault(m['eid'], []).append((m['start'], k, p, m))
    out = []
    for e, ms in where.items():
        ms.sort(key=lambda z: z[0])
        for (s0, k0, p0, m0), (s1, k1, p1, m1) in zip(ms, ms[1:]):
            st = lambda m: stems([T[i] for i in range(m['start'], m['end'] + 1)])
            if 1 <= k1 - k0 <= 3 and not (st(m0) & st(m1)): out.append(((k1, p1), (k0, p0)))
    return out

def build_pairs(gum, doc, rnd):
    T, M, sents = read_doc(gum, doc); J = joins(T, sents); rows = []
    part = lambda k, p: text(T, sents[k][p])
    for j in J:
        k = j['k']
        if j['kind'] == 3:
            for p in j['linked_parts']: rows.append((part(k, 'opening'), part(k - 1, p), 1, 'opening'))
        if j['kind'] == 6:
            for p in ('opening', 'close'):
                if sents[k - 1][p]: rows.append((part(k, 'opening'), part(k - 1, p), 0, 'opening'))
    for (k1, p1), (k0, p0) in mention_pairs(T, sents):
        rows.append((part(k1, p1), part(k0, p0), 1, 'mention'))
        mine = {m['eid'] for m in sents[k1]['m_' + p1]}
        far = [(k, p) for k in range(max(0, k1 - 12), k1 - 2) for p in ('opening', 'close')
               if sents[k][p] and not ({m['eid'] for m in sents[k]['m_' + p]} & mine)]
        for k, p in rnd.sample(far, min(3, len(far))): rows.append((part(k1, p1), part(k, p), 0, 'mention'))
    return J, [r for r in rows if wordy(r[0]) and wordy(r[1])]

def cmd_pairs(a):
    os.makedirs(a.out, exist_ok=True); rnd = random.Random(SEED); seen = set()
    files = {p: io.open(os.path.join(a.out, p + '.jsonl'), 'w', encoding='utf-8') for p in ('train', 'dev')}
    man = {'note': 'The data of the link model, from tools/trials/link_pairs.py pairs (docs/link-model-plan.md).', 'gum_commit': D.gum_commit(a.gum),
           'licences': {g: 'text ' + LICENCE[g] + ', annotations CC BY 4.0' for g in D.GENRES_BY + D.GENRES_SA}, 'joins': {}, 'pairs': {}, 'documents': {}}
    for g in D.GENRES_BY + D.GENRES_SA:
        for d in D.gum_docs(a.gum, [g]):
            part = D.partition(a.gum, d); man['documents'].setdefault(g, collections.Counter())[part] += 1
            T, M, sents = read_doc(a.gum, d); J = joins(T, sents)
            c = man['joins'].setdefault(g, {}).setdefault(part, collections.Counter())
            for j in J: c[KINDS[j['kind']]] += 1
            if part == 'test': continue
            _, rows = build_pairs(a.gum, d, rnd)
            for x, y, lab, frm in rows:
                if (x, y) in seen: continue
                seen.add((x, y)); split = 'train' if part == 'train' else 'dev'
                files[split].write(json.dumps({'a': x, 'b': y, 'label': lab, 'from': frm, 'doc': d, 'genre': g, 'licence': LICENCE[g]}, ensure_ascii=False) + '\n')
                key = '%s %s %s' % (split, 'CC BY' if g in D.GENRES_BY else 'CC BY-SA', frm)
                man['pairs'].setdefault(key, collections.Counter())['linked' if lab else 'not linked'] += 1
    for f in files.values(): f.close()
    json.dump(man, io.open(os.path.join(a.out, 'manifest.json'), 'w', encoding='utf-8'), indent=1)
    print(json.dumps({k: man[k] for k in ('joins', 'pairs', 'documents')}, indent=1)); print('wrote', a.out)

def cmd_h1(a):
    docs = D.gum_docs(a.gum, ['academic']); items, counts = [], collections.Counter()
    for d in docs:
        T, M, sents = read_doc(a.gum, d)
        for j in joins(T, sents):
            items.append({'doc': d, 'sentence': sents[j['k']]['s'], 'kind': j['kind']}); counts[KINDS[j['kind']]] += 1
    out = {'note': 'H1 of the link model (docs/link-model-plan.md): every join of GUM\'s academic documents, from tools/trials/link_pairs.py h1. '
                   'A join is the sentence named and the one before it. No words are kept; link_trial.py rebuilds them from GUM at the commit given.',
           'gum_commit': D.gum_commit(a.gum), 'documents': docs, 'kinds': KINDS, 'counts': dict(counts), 'items': items}
    json.dump(out, io.open(os.path.join(ROOT, a.out) if not os.path.isabs(a.out) else a.out, 'w', encoding='utf-8'), indent=1)
    print(json.dumps(out['counts'], indent=1), len(items), 'joins'); print('wrote', a.out)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('step', choices=['pairs', 'h1']); ap.add_argument('--gum', required=True); ap.add_argument('--out', required=True)
    a = ap.parse_args(); {'pairs': cmd_pairs, 'h1': cmd_h1}[a.step](a)
