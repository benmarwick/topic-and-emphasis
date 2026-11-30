#!/usr/bin/env python3
"""Trials of a small generative model that is limited to choosing a label and never writes prose.

    python3 -m http.server 8767 &                      (from the top of the repository)
    python3 tools/trials/label_trial.py toulmin --persuade PATH --split test --variant essay --out docs/trials/results-NAME-toulmin.json
    python3 tools/trials/label_trial.py nli --out docs/trials/results-NAME-nli.json
    python3 tools/trials/label_trial.py restate --out docs/trials/results-NAME-restate.json
    python3 tools/trials/label_trial.py moves --pubmed PATH/TO/PubMed_20k_RCT --out docs/trials/results-NAME-moves.json

The model runs in the page's own library on WebGPU, so Playwright starts the full Chromium (channel "chromium"), which has a
graphics adapter where the headless shell has none. The model reads a prompt with its "thinking" switched off, and the script
reads the scores it gives to the first token of each label at the place where its answer would start. The label with the
highest score is the answer. Nothing is sampled and no text is generated, so the same input gives the same label.

  toulmin   the role of a marked passage in a school essay: claim, evidence, counterclaim, rebuttal (or all seven labels of the
            corpus with --labels 7, which trial 7 did not run). The essays are PERSUADE 2.0 (Crossley et al. 2024; CC BY 4.0), read from --persuade, a
            folder with persuade_corpus_2.0_train.csv and persuade_corpus_2.0_test.csv. They are not kept: the results
            file has essay ids and labels only. --split dev takes the same number of passages of each label from the training file, for choosing a prompt; --split
            test takes essays from the test file, to be run once with the prompt that was chosen.
  research  the role of a marked sentence in a paragraph of a research article: claim, support, attack or none. The sentences are the gold
            standard of SKILL-IR-Discourse (Wolska et al. 2026; CC BY 4.0), five articles in international relations labelled by
            experts, read from --skill-ir. One prompt, written before it was run, and no sentences set aside for choosing it.
  nli       trial 2 again: a claim against a paragraph, and against a long section. Marks: 6, 6 and 7 of 8.
  restate   trial 6 again: a restatement against its source. Marks: at least 6 of 8 changed, at most 1 of 8 faithful.
  moves     trial 3 again: the label of a sentence in a structured abstract. Needs --pubmed.
"""
import argparse, collections, csv, io, json, os, random, statistics, sys, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap = argparse.ArgumentParser()
ap.add_argument('task', choices=['toulmin', 'research', 'nli', 'restate', 'moves'])
ap.add_argument('--url', default='http://localhost:8767/index.html')
ap.add_argument('--model', default='trial/Qwen3-1.7B-ext', help='a text-generation model in model/NAME')
ap.add_argument('--dtype', default='q4f16')
ap.add_argument('--out', required=True)
ap.add_argument('--persuade', default='', help='toulmin: the folder with the two PERSUADE 2.0 files')
ap.add_argument('--split', default='dev', choices=['dev', 'test'])
ap.add_argument('--essays', type=int, default=0, help='toulmin: with --split test, how many essays to draw (200 if not given); with --split dev, how many passages of each label (40 if not given)')
ap.add_argument('--labels', type=int, default=4, choices=[4, 7])
ap.add_argument('--variant', default='essay', help='toulmin: local, essay, examples, asked or begun. The other tasks have one prompt each, and begun adds the start of the answer to it')
ap.add_argument('--seed', type=int, default=20261129)
ap.add_argument('--pubmed', default='')
ap.add_argument('--skill-ir', default='', help='research: the folder skill-ir-discourse of the SKILL-IR-Discourse corpus')
ap.add_argument('--sentences', type=int, default=1000, help='research: how many sentences of the gold standard to draw')
ap.add_argument('--n', type=int, default=60, help='moves: sentences of each label, drawn as run_trials.py draws them')
a = ap.parse_args()
C = json.load(io.open(os.path.join(ROOT, 'tools', 'trials', 'cases.json'), encoding='utf-8'))
BEGUN = 'Label:' if a.variant == 'begun' else ''          # with --variant begun the answer is begun for the model, and it has only to give the label

LOAD_JS = """async ([name, dtype]) => { const T = await meanLib(), t0 = performance.now();
  window.__lm = { tok: await T.AutoTokenizer.from_pretrained(name), model: await T.AutoModelForCausalLM.from_pretrained(name, { dtype, device: 'webgpu' }) };
  return { seconds: (performance.now() - t0) / 1000, transformers_js: T.env.version }; }"""
# For each prompt: the scores of the first token of each label, where the answer would start. One token is asked for and thrown away.
LABEL_JS = """async ([items, words, begun]) => { const T = await meanLib(), { tok, model } = window.__lm, ids = words.map(w => Number(tok(w, { add_special_tokens: false }).input_ids.data[0])), out = [];
  for (const messages of items) { const text = tok.apply_chat_template(messages, { tokenize: false, add_generation_prompt: true, enable_thinking: false }) + begun, inp = tok(text, { add_special_tokens: false }); let got = null;
    class Cap extends T.LogitsProcessor { _call(_, logits) { if (!got) { const d = logits.data; let top = 0; for (let i = 1; i < d.length; i++) if (d[i] > d[top]) top = i; got = { l: ids.map(i => d[i]), top }; } return logits; } }
    const lp = new T.LogitsProcessorList(); lp.push(new Cap()); const t0 = performance.now(); await model.generate({ ...inp, max_new_tokens: 1, do_sample: false, logits_processor: lp });
    out.push({ l: got.l, top: ids.includes(got.top), word: tok.decode([got.top]), n: inp.input_ids.dims[1], ms: performance.now() - t0 }); }
  return { ids, out, first: text0(tok, items[0]) }; function text0(tok, m) { return tok.apply_chat_template(m, { tokenize: false, add_generation_prompt: true, enable_thinking: false }) + begun; } }"""

def words_of(t, n, tail=False):
    w = t.split(); return ' '.join(w[-n:] if tail else w[:n])

# ---------------------------------------------------------------- the tasks: each gives labels, the words used for them, and items
DEF = collections.OrderedDict([
    ('Lead', 'an introduction that opens the essay and points toward the position'),
    ('Position', "the writer's opinion or conclusion on the main question"),
    ('Claim', "a statement that supports the writer's position"),
    ('Counterclaim', "a statement that goes against the writer's position, or gives an opposing reason"),
    ('Rebuttal', 'a statement that answers a counterclaim and argues against it'),
    ('Evidence', 'ideas, examples or facts that support a claim, a counterclaim or a rebuttal'),
    ('Concluding Statement', 'a closing statement that restates the position and the claims')])
FOUR = ['Claim', 'Evidence', 'Counterclaim', 'Rebuttal']

def persuade(name):
    """The essays of one file, each with its annotated passages in order and where each one sits in the text."""
    csv.field_size_limit(10 ** 9); E = collections.OrderedDict()
    with io.open(os.path.join(a.persuade, 'persuade_corpus_2.0_%s.csv' % name), newline='', encoding='utf-8', errors='replace') as fh:
        for r in csv.DictReader(fh):
            e = E.setdefault(r['essay_id_comp'], {'text': r['full_text'], 'assignment': r['assignment'], 'grade': r['grade_level'], 'els': [], 'at': 0})
            if r['discourse_type'] == 'Unannotated': continue
            t = r['discourse_text'].strip(); i = e['text'].find(t, e['at']) if t else -1
            if i < 0 and t: i = e['text'].find(t)                 # the offsets in the file do not match the text, so each passage is found by its words
            if i < 0: continue
            e['at'] = i + len(t); e['els'].append({'type': r['discourse_type'], 'start': i, 'end': i + len(t)})
    return E

def toulmin_items():
    labels = FOUR if a.labels == 4 else list(DEF); rng = random.Random(a.seed)
    train = persuade('train'); ids = sorted(train); rng.shuffle(ids); per_label = a.essays or 40
    dev, shots_from = ids[:150], ids[150:350]                              # the first 150 training essays are for choosing a prompt, the next 200 give the worked examples
    if a.split == 'dev': E, chosen = train, dev
    else:
        E = persuade('test'); chosen = sorted(E); random.Random(a.seed + 1).shuffle(chosen); chosen = chosen[:a.essays or 200]
    head = ('You are reading a persuasive essay written by a school student. One passage of the essay is marked with [[ and ]]. Say what the marked passage does in the argument. Choose one label.\n'
            + '\n'.join('%s: %s.' % (l, DEF[l]) for l in labels) + '\nAnswer with the label only.')
    head2 = ('You label passages from persuasive essays written by school students. Each passage does one of these things in the argument.\n' + '\n'.join('%s: %s.' % (l, DEF[l]) for l in labels)
             + '\nReply with one word, the label.')
    if a.variant in ('asked', 'begun'): head = head2
    shots = ''
    if a.variant == 'examples':
        per = {l: [] for l in labels}
        for k in shots_from:
            for el in train[k]['els']:
                t = train[k]['text'][el['start']:el['end']]
                if el['type'] in per and len(per[el['type']]) < 1 and 12 <= len(t.split()) <= 30: per[el['type']].append((words_of(train[k]['text'][:el['start']], 15, True), t))
        shots = 'Examples, each with the words that come before the passage:\n' + '\n'.join('... %s [[%s]]\nLabel: %s' % (b, t, l) for l in labels for b, t in per[l]) + '\n\n'
    items = []; taken = collections.Counter()
    for k in chosen:
        e = E[k]; tx = e['text']
        for n, el in enumerate(e['els']):
            if el['type'] not in labels: continue
            if a.split == 'dev':                                             # for choosing a prompt, the same number of passages of each label, since counterclaims and rebuttals are rare
                if taken[el['type']] >= per_label: continue
                taken[el['type']] += 1
            before, t, after = tx[:el['start']], tx[el['start']:el['end']], tx[el['end']:]
            if a.variant in ('asked', 'begun'):
                user = ('The question the student was set: %s\n\nThe essay opens: %s ...\n\nJust before the passage: ... %s\n\nPASSAGE: %s\n\nJust after the passage: %s ...\n\nWhat does the PASSAGE do in the argument? Reply with one word: %s.'
                        % (words_of(e['assignment'], 80), words_of(tx, 40), words_of(before, 60, True) or '(the essay starts here)', t, words_of(after, 30) or '(the essay ends here)', ', '.join(labels[:-1]) + ' or ' + labels[-1]))
                items.append({'id': '%s:%d' % (k, n), 'gold': el['type'], 'messages': [{'role': 'system', 'content': head2}, {'role': 'user', 'content': user}]}); continue
            if a.variant == 'local': body = 'The essay opens: %s ...\n\nThe passage in its place:\n... %s [[%s]] %s ...' % (words_of(tx, 40), words_of(before, 60, True), t, words_of(after, 30))
            else:
                if len(tx.split()) > 800: before, after = ('... ' + words_of(before, 450, True)) if len(before.split()) > 450 else before, (words_of(after, 300) + ' ...') if len(after.split()) > 300 else after
                body = 'The essay:\n%s[[%s]]%s' % (before, t, after)
            user = '%sThe question the student was set: %s\n\n%s\n\nWhich label fits the passage marked with [[ and ]]?' % (shots, words_of(e['assignment'], 80), body)
            items.append({'id': '%s:%d' % (k, n), 'gold': el['type'], 'messages': [{'role': 'system', 'content': head}, {'role': 'user', 'content': user}]})
    return labels, [l.split()[0] for l in labels], items, {'answer_begun_with': BEGUN, 'essays': len(set(i['id'].split(':')[0] for i in items)), 'split': a.split, 'variant': a.variant, 'seed': a.seed, 'system_prompt': head}

def research_items():
    labels = ['Claim', 'Support', 'Attack', 'None']; rows = []
    with io.open(os.path.join(a.skill_ir, 'csv', 'goldstandard', 'goldstandard.csv'), newline='', encoding='utf-8') as fh:
        for r in csv.DictReader(fh): rows.append(r)
    paras = collections.OrderedDict()
    for r in rows: paras.setdefault((r['task_id'], r['paragraph_id']), []).append(r)
    pool = [r for r in rows if r['argumentation'] in labels]; random.Random(a.seed).shuffle(pool); pool = pool[:a.sentences]
    head = ('You label sentences from research articles in international relations. Each sentence does one of these things in the argument of its paragraph.\nClaim: a statement that the authors put forward and that a reader could dispute.\n'
            'Support: a reason, a fact or an example given for a claim.\nAttack: a reason, a fact or an example given against a claim.\nNone: the sentence is not part of the argument.\nReply with one word, the label.')
    items = []
    for r in pool:
        par = paras[(r['task_id'], r['paragraph_id'])]; k = par.index(r)
        user = ('Earlier in the paragraph: %s\n\nSENTENCE: %s\n\nLater in the paragraph: %s\n\nWhat does the SENTENCE do in the argument? Reply with one word: Claim, Support, Attack or None.'
                % (words_of(' '.join(x['text'] for x in par[:k]), 150, True) or '(the paragraph starts here)', r['text'], words_of(' '.join(x['text'] for x in par[k + 1:]), 80) or '(the paragraph ends here)'))
        items.append({'id': '%s:%s:%s' % (r['task_id'], r['paragraph_id'], r['markable_id']), 'gold': r['argumentation'], 'messages': [{'role': 'system', 'content': head}, {'role': 'user', 'content': user}]})
    return labels, labels, items, {'answer_begun_with': BEGUN, 'articles': len(set(r['task_id'] for r in pool)), 'sentences_in_the_gold_standard': len(rows), 'variant': a.variant, 'seed': a.seed, 'system_prompt': head}

def nli_items():
    labels = ['Supports', 'Contradicts', 'Unrelated']; want = {'sup': 'Supports', 'con': 'Contradicts', 'unr': 'Unrelated'}
    head = ('You are given a claim and a passage from a report. Decide what the passage does to the claim. Choose one label.\nSupports: the findings in the passage show that the claim is true.\n'
            'Contradicts: the findings in the passage show that the claim is false.\nUnrelated: the passage is about something else.\nAnswer with the label only.')
    items = []
    for n, c in enumerate(C['nli']):
        for k in ('sup', 'con', 'unr'):
            for form, text in (('whole_paragraph', c[k]), ('long_section_whole', C['filler'] * 2 + c[k])):
                items.append({'id': '%d:%s:%s' % (n + 1, k, form), 'gold': want[k], 'form': form, 'kind': k, 'messages': [{'role': 'system', 'content': head}, {'role': 'user', 'content': 'Claim: %s\n\nPassage: %s\n\nWhich label fits?' % (c['claim'], text)}]})
    return labels, labels, items, {'answer_begun_with': BEGUN, 'system_prompt': head}

def restate_items():
    labels = ['Faithful', 'Changed']
    head = ('You are given a source and a restatement of it. Decide whether the restatement keeps the facts of the source. Choose one label.\nFaithful: every fact in the restatement is in the source, in the same or in other words.\n'
            'Changed: the restatement states a fact that the source does not state, or that goes against the source.\nAnswer with the label only.')
    sets = {'as_written': [(c['sup'], c['con'], c['sup']) for c in C['nli']], 'reversed': [(c['con'], c['sup'], c['con']) for c in C['nli']],
            'reworded': [(c['sup'], r['changed'], r['faithful']) for c, r in zip(C['nli'], C['restate'])]}
    items = []
    for name, triples in sets.items():
        for n, (src, ch, fa) in enumerate(triples):
            for gold, text in (('Changed', ch), ('Faithful', fa)):
                items.append({'id': '%s:%d:%s' % (name, n + 1, gold), 'gold': gold, 'form': name, 'messages': [{'role': 'system', 'content': head}, {'role': 'user', 'content': 'Source: %s\n\nRestatement: %s\n\nWhich label fits?' % (src, text)}]})
    return labels, labels, items, {'answer_begun_with': BEGUN, 'system_prompt': head}

def moves_items():
    LAB = ['BACKGROUND', 'OBJECTIVE', 'METHODS', 'RESULTS', 'CONCLUSIONS']; labels = [l.capitalize() for l in LAB]
    by = {l: [] for l in LAB}
    for n, line in enumerate(io.open(os.path.join(a.pubmed, 'test.txt'), encoding='utf-8')):     # the sentences run_trials.py draws for trial 3
        if '\t' not in line: continue
        l, t = line.rstrip('\n').split('\t', 1)
        if l in by and len(t.split()) >= 8 and n % 7 == 0: by[l].append(t)
    head = ('You are given one sentence from the abstract of a medical study. Say what the sentence does. Choose one label.\nBackground: what was already known, or why the study was needed.\nObjective: the aim of the study.\n'
            'Methods: how the study was done.\nResults: what the study found.\nConclusions: what the findings mean.\nAnswer with the label only.')
    items = [{'id': '%s:%d' % (l, k), 'gold': l.capitalize(), 'messages': [{'role': 'system', 'content': head}, {'role': 'user', 'content': 'Sentence: %s\n\nWhich label fits?' % t}]} for l in LAB for k, t in enumerate(by[l][:a.n])]
    return labels, labels, items, {'answer_begun_with': BEGUN, 'of_each_label': a.n, 'system_prompt': head}

labels, words, items, about = {'toulmin': toulmin_items, 'research': research_items, 'nli': nli_items, 'restate': restate_items, 'moves': moves_items}[a.task]()
print(a.task, len(items), 'items', collections.Counter(i['gold'] for i in items).most_common(), file=sys.stderr)

# ---------------------------------------------------------------- run
got = {}; t_start = time.time(); loaded = None; first = None
with sync_playwright() as p:
    def start():
        b = p.chromium.launch(channel='chromium', args=['--no-sandbox']); pg = b.new_page(); pg.goto(a.url); pg.wait_for_timeout(1200)
        return b, pg, pg.evaluate(LOAD_JS, [a.model, a.dtype])
    b, pg, loaded = start(); k = 0; fails = 0
    while k < len(items):
        batch = items[k:k + 20]
        try: r = pg.evaluate(LABEL_JS, [[i['messages'] for i in batch], [' ' + w for w in words] if BEGUN else words, BEGUN])
        except Exception as e:                                               # a page that dies is started again, and the batch is read again
            fails += 1; print('restart after', str(e)[:120], file=sys.stderr)
            if fails > 5: raise
            try: b.close()
            except Exception: pass
            b, pg, _ = start(); continue
        assert len(set(r['ids'])) == len(words), 'two labels start with the same token: %r' % list(zip(words, r['ids']))
        first = first or r['first']
        for i, o in zip(batch, r['out']): got[i['id']] = o
        k += 20
        if k % 200 == 0: print(k, 'of', len(items), round(time.time() - t_start), 's', file=sys.stderr)
    b.close()

# ---------------------------------------------------------------- count
import math
rows = []
for i in items:
    o = got[i['id']]; mx = max(o['l']); ex = [math.exp(v - mx) for v in o['l']]; s = sum(ex); pr = [round(v / s, 3) for v in ex]
    rows.append(dict({k: i[k] for k in ('id', 'gold', 'form', 'kind') if k in i}, said=labels[max(range(len(labels)), key=lambda j: o['l'][j])], p=pr, first_choice_was_a_label=bool(o['top']), first_choice=o.get('word', ''), tokens=o['n']))

def tally(rows):
    n = len(rows); acc = sum(r['gold'] == r['said'] for r in rows) / max(1, n); per = {}; conf = {g: {s: 0 for s in labels} for g in labels}
    for r in rows: conf[r['gold']][r['said']] += 1
    for l in labels:
        tp = conf[l][l]; fp = sum(conf[g][l] for g in labels) - tp; fn = sum(conf[l].values()) - tp
        pr, rc = tp / max(1, tp + fp), tp / max(1, tp + fn); per[l] = {'n': tp + fn, 'precision': round(pr, 3), 'recall': round(rc, 3), 'f1': round(2 * pr * rc / max(1e-9, pr + rc), 3)}
    big = max(labels, key=lambda l: per[l]['n']); present = [l for l in labels if per[l]['n']]
    return {'n': n, 'accuracy': round(acc, 3), 'macro_f1': round(sum(per[l]['f1'] for l in present) / max(1, len(present)), 3), 'by_label': per, 'said_for_each_gold_label': conf,
            'always_saying_the_commonest_label': {'label': big, 'accuracy': round(per[big]['n'] / max(1, n), 3), 'macro_f1': round((2 * per[big]['n'] / max(1, n + per[big]['n'])) / max(1, len(present)), 3)}}

OUT = {'note': 'From tools/trials/label_trial.py. A generative model limited to a label: the scores of the first token of each label are read where the answer would start, with thinking off, and nothing is generated. '
               'The seconds are one run on one computer.', 'task': a.task, 'model': a.model, 'dtype': a.dtype, 'device': 'webgpu', 'transformers_js': loaded['transformers_js'], 'labels': labels}
OUT.update(about)
if a.task in ('nli', 'restate'):
    OUT['by_form'] = {}
    for form in dict.fromkeys(r['form'] for r in rows):
        sub = [r for r in rows if r['form'] == form]; t = tally(sub)
        OUT['by_form'][form] = {'correct_of_8': {l: t['said_for_each_gold_label'][l][l] for l in labels}, 'said_for_each_gold_label': t['said_for_each_gold_label']}
else: OUT.update(tally(rows))
tk = [r['tokens'] for r in rows]
OUT['first_choice_was_a_label'] = sum(r['first_choice_was_a_label'] for r in rows); OUT['items'] = len(rows)
OUT['tokens_in_a_prompt'] = {'median': statistics.median(tk), 'largest': max(tk)}
OUT['seconds'] = {'load': round(loaded['seconds'], 1), 'all_items': round(sum(got[i['id']]['ms'] for i in items) / 1000, 1), 'each_item_median': round(statistics.median(got[i['id']]['ms'] for i in items) / 1000, 2), 'page_restarts': fails}
OUT['a_prompt_as_the_model_read_it'] = first if a.task in ('nli', 'restate') else 'not kept: it has text of the corpus'
OUT['rows'] = rows
os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
json.dump(OUT, io.open(a.out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print(json.dumps({k: v for k, v in OUT.items() if k not in ('rows', 'note', 'system_prompt', 'a_prompt_as_the_model_read_it')}, indent=1)); print('wrote', a.out)
