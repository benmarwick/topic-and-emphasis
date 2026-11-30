#!/usr/bin/env python3
"""The trial of a language model that docs/local-llm-plan.md sets out: jobs 1 to 3, on their constructed cases.

    python3 tools/trials/run_llm_trials.py --server http://127.0.0.1:1234/v1 --model MODEL --name NAME --set heldout \\
        --weights FOLDER --source WHERE --licence WHICH --out docs/trials/results-llm-NAME.json

It talks to a model served on this computer in the OpenAI chat format (LM Studio, Ollama and the llama.cpp server each
offer one). It needs Node, for the page's own rule engine, and nothing else. No text leaves the computer.

  news    job 1. Which words of a sentence are its news? The model copies words from the sentence.
  links   job 2. Does the second of two sentences refer back to the first with no word repeated, and with which words?
          A rule then places those words before or after the main verb.
  point   job 3. Which sentence states the point of a paragraph? The model gives a number, or none.

The arms, as the plan names them:
  A   the model is given the text and the task
  B   A, and what the rules found (the main verb, the last third, the words new by stem, and so on)
  D   B, asked three times with sampling on, and an answer is kept only if it passes the checks (copied exactly, number in
      range) and comes back the same each time. Arm C adds what the small models found. On these constructed cases they
      have nothing to add to jobs 1 and 2, so C is not run here.

--set tuning reads the cases set aside for changing a prompt. --set heldout reads the others, once, after the prompts in
tools/trials/prompts/ are fixed. The pass marks are those of the plan and are not moved.

How an answer is scored, fixed before any model was run:
  news    The pick lands on the planted words when it shares at least half of their content words, and at least half of
          the pick's own content words are among them. Content words and their stems are the engine's.
  links   The copied words are found in the second sentence. If they start at or after its main verb the link is placed
          after the verb, and otherwise before it. Words that are not in the sentence place nothing. The counts are of
          the pairs the page could measure, by the test of trial 1.
  point   The number is the number of the planted sentence.
  An answer that cannot be read counts as a miss for a mark that asks for "at least", and does not count as a false alarm.
"""
import argparse, glob, hashlib, io, json, math, os, re, subprocess, sys, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap = argparse.ArgumentParser()
ap.add_argument('--server', default='http://127.0.0.1:1234/v1'); ap.add_argument('--model', required=True, help='the name the server knows the model by')
ap.add_argument('--name', default='', help='a name for the results file and the write-up')
ap.add_argument('--set', default='tuning', choices=['tuning', 'heldout']); ap.add_argument('--jobs', default='news,links,point'); ap.add_argument('--arms', default='A,B')
ap.add_argument('--out', required=True); ap.add_argument('--max-tokens', type=int, default=6000); ap.add_argument('--sampling-temperature', type=float, default=0.7)
ap.add_argument('--weights', default='', help='the folder or file of the model, to record its size and SHA-256'); ap.add_argument('--source', default=''); ap.add_argument('--licence', default='')
ap.add_argument('--prompt-version', default='1', help='a label for the version of the prompts, kept with a tuning run')
ap.add_argument('--news-set', default='news', help='job 1: which set of llm_cases.json to read (news, or news2, the set written after the first was found at fault); its tuning cases are NAME_tuning')
ap.add_argument('--news-prompt', default='news', help='job 1: which file of tools/trials/prompts/ to use')
a = ap.parse_args()
rd = lambda *f: io.open(os.path.join(ROOT, *f), encoding='utf-8').read()
C, L = json.loads(rd('tools', 'trials', 'cases.json')), json.loads(rd('tools', 'trials', 'llm_cases.json'))
PROMPT = {k: rd('tools', 'trials', 'prompts', (a.news_prompt if k == 'news' else k) + '.txt') for k in ('system', 'news', 'links', 'point')}
def fill(t, **kw):
    for k, v in kw.items(): t = t.replace('{' + k + '}', v)
    return t
JOBS, ARMS = [j.strip() for j in a.jobs.split(',') if j.strip()], [x.strip() for x in a.arms.split(',') if x.strip()]

# ---------------------------------------------------------------- what the rules found, from the page's own engine
NODE = r"""const fs=require('fs'),p=require('path'),R=%s,rd=f=>fs.readFileSync(p.join(R,f),'utf8'),j=f=>JSON.stringify(rd(f).split(/\s+/).join(' '));
const E=new Function('const NGSL_RAW='+j('src/ngsl.txt')+';const NAWL_RAW='+j('src/nawl.txt')+';'+rd('src/engine.js')+';return E;')();
const Q=JSON.parse(fs.readFileSync(0,'utf8')),out=[];
const stems=t=>(t.match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g)||[]).map(w=>w.toLowerCase()).filter(w=>!E.isFunc(w)).map(w=>E.stem(w));
// the page's test of whether a pair can be measured (gnSpans in src/ui.js): a main verb, a word before it and two from it on
const span=st=>{if(st.vTok==null||st.vTok<0)return null;let wt=0,ws=0;st.T.forEach((tk,i)=>{if(tk.w){if(i<st.vTok)wt++;else ws++;}});if(!wt||ws<2)return null;return{cw:st.cw.some(c=>c.i<st.vTok)};};
for(const q of Q){
  if(q.do==='stems'){out.push(stems(q.text));continue;}
  const A=E.analyze(q.text,{}),S=A.sents,s=S[S.length-1],W=s.T.filter(t=>t.w),v=s.vTok>=0?s.T[s.vTok]:null,third=W.slice(W.length-Math.ceil(W.length/3));
  const r={sentences:S.length,text:s.text,words:W.length,verb:v?v.t:null,verb_at:v?v.s:null,opening:v?s.text.slice(0,v.s).trim():null,
    last_third:third.length?s.text.slice(third[0].s,third[third.length-1].e):'',new_words:s.cw.filter(c=>!c.old).map(c=>s.T[c.i].t),old_words:s.cw.filter(c=>c.old).map(c=>s.T[c.i].t)};
  if(q.do==='pair'){const e=span(S[0]),g=S[1]?span(S[1]):null;r.measurable=!!(S.length===2&&e&&g&&g.cw);const first=new Set(S[0].cw.map(c=>c.k));r.repeated=S[1]?S[1].cw.filter(c=>first.has(c.k)).map(c=>S[1].T[c.i].t):[];}
  if(q.do==='para'){r.set_apart=(A.paras[0].emphPts||[]).map(k=>k+1);}
  out.push(r);}
console.log(JSON.stringify(out));"""
def engine(queries): return json.loads(subprocess.run(['node', '-e', NODE % json.dumps(ROOT)], input=json.dumps(queries), capture_output=True, text=True, check=True).stdout)

# ---------------------------------------------------------------- the server
def ask(user, temperature):
    body = {'model': a.model, 'temperature': temperature, 'max_tokens': a.max_tokens, 'messages': [{'role': 'system', 'content': PROMPT['system'].strip()}, {'role': 'user', 'content': user}]}
    req = urllib.request.Request(a.server.rstrip('/') + '/chat/completions', data=json.dumps(body).encode('utf-8'), headers={'Content-Type': 'application/json'}); t0 = time.time()
    try: d = json.load(urllib.request.urlopen(req, timeout=900))
    except Exception as e: return {'said': '', 'answer': None, 'error': str(e)[:200], 'seconds': round(time.time() - t0, 1), 'thinking_tokens': 0}
    m = d['choices'][0]['message']; text = re.sub(r'<think>.*?</think>', '', m.get('content') or '', flags=re.S).strip(); obj = None
    for cand in re.findall(r'\{[^{}]*\}', text)[::-1]:                    # the last JSON object in the reply
        try: obj = json.loads(cand); break
        except Exception: pass
    u = d.get('usage') or {}; think = (u.get('completion_tokens_details') or {}).get('reasoning_tokens') or (len(m.get('reasoning_content') or '') // 4)
    return {'said': text[:300], 'answer': obj if isinstance(obj, dict) else None, 'seconds': round(time.time() - t0, 1), 'thinking_tokens': think, 'tokens_out': u.get('completion_tokens')}

# ---------------------------------------------------------------- the items of each job
SETS = {'news': a.news_set + '_tuning' if a.set == 'tuning' else a.news_set, 'point': 'point_tuning' if a.set == 'tuning' else 'point'}
items = []
if 'news' in JOBS:
    cs = L[SETS['news']]; R = engine([{'do': 'last', 'text': ' '.join(c['context']) + ' ' + c[o]} for c in cs for o in ('last', 'early')]); P = engine([{'do': 'stems', 'text': c['news']} for c in cs]); k = 0
    for n, c in enumerate(cs):
        for o in ('last', 'early'):
            r = R[k]; k += 1; assert r['sentences'] == 3 and r['verb'], (c[o], r)
            rules = ('\nWhat the page\'s rules found in the sentence:\n- its main verb: "%s"\n- the words in its last third: "%s"\n- the content words that the passage has not used: %s\n- the content words that the passage has used: %s\n'
                     % (r['verb'], r['last_third'], ', '.join(r['new_words']) or 'none', ', '.join(r['old_words']) or 'none'))
            items.append({'job': 'news', 'id': '%s:%d:%s' % (SETS['news'], n + 1, o), 'kind': o, 'old': c.get('old', ''), 'sentence': c[o], 'planted': P[n], 'rules': r,
                          'prompt': {x: fill(PROMPT['news'], context=' '.join(c['context']), sentence=c[o], rules=rules if x == 'B' else '') for x in 'AB'}})
if 'links' in JOBS:
    for name, cs in ([('link', C['link'])] if a.set == 'tuning' else [('link_heldout', C['link_heldout']), ('link_third', L['link_third'])]):
        R = engine([{'do': 'pair', 'text': c[0] + ' ' + c[1 + k]} for k in range(3) for c in cs]); i = 0
        for k, kind in enumerate(('front', 'late', 'none')):
            for n, c in enumerate(cs):
                r = R[i]; i += 1; second = c[1 + k]
                rules = ('\nWhat the page\'s rules found in sentence 2:\n- its main verb: "%s"\n- the words before that verb: "%s"\n- content words that sentence 1 also uses: %s\n' % (r['verb'], r['opening'], ', '.join(r['repeated']) or 'none')) if r['verb'] else ''
                items.append({'job': 'links', 'id': '%s:%d:%s' % (name, n + 1, kind), 'set': name, 'kind': kind, 'sentence': second, 'rules': r,
                              'prompt': {x: fill(PROMPT['links'], first=c[0], second=second, rules=rules if x == 'B' else '') for x in 'AB'}})
if 'point' in JOBS:
    cs = L[SETS['point']]; R = engine([{'do': 'para', 'text': ' '.join(c['sentences'])} for c in cs])
    for n, (c, r) in enumerate(zip(cs, R)):
        assert r['sentences'] == len(c['sentences'])
        rules = '\nWhat the page\'s rules found: %s\n' % ('sentence %s is set apart from its neighbours by its length.' % ' and '.join(map(str, r['set_apart'])) if r['set_apart'] else 'no sentence is set apart from its neighbours by its length.')
        para = '\n'.join('%d. %s' % (i + 1, s) for i, s in enumerate(c['sentences']))
        items.append({'job': 'point', 'id': '%s:%d' % (SETS['point'], n + 1), 'kind': c['place'], 'planted': c['point'], 'n': len(c['sentences']), 'rules': r, 'prompt': {x: fill(PROMPT['point'], paragraph=para, rules=rules if x == 'B' else '') for x in 'AB'}})
print(len(items), 'items;', a.set, 'set; arms', ARMS, file=sys.stderr)

# ---------------------------------------------------------------- read an answer, and check it as a rule would
def norm(t): return re.sub(r'\s+', ' ', str(t)).strip().strip('.').strip()
def read(it, ans):
    """What the answer says, and whether it passes the checks of arm D: copied exactly, number in range."""
    if ans is None: return {'ok': False, 'pick': None}
    if it['job'] == 'news':
        w = norm(ans.get('words', '')); at = it['sentence'].lower().find(w.lower()) if w else -1
        return {'ok': at >= 0 and 0 < len(w.split()) <= it['rules']['words'] / 2, 'pick': w, 'copied': at >= 0, 'words': len(w.split())}
    if it['job'] == 'links':
        w = norm(ans.get('link', ''))
        if w.lower() in ('none', ''): return {'ok': w.lower() == 'none', 'pick': 'none' if w else None, 'placed': 'none' if w else None}
        at = it['sentence'].lower().find(w.lower()); v = it['rules']['verb_at']
        return {'ok': at >= 0, 'pick': w, 'copied': at >= 0, 'placed': None if at < 0 or v is None else ('after' if at >= v else 'before')}
    s = ans.get('sentence'); s = 'none' if str(s).strip().lower() == 'none' else (int(s) if str(s).strip().isdigit() else None)
    return {'ok': s == 'none' or (isinstance(s, int) and 1 <= s <= it['n']), 'pick': s}

def lands(planted, pick_stems): both = len(set(planted) & set(pick_stems)); return bool(pick_stems) and both >= len(set(planted)) / 2 and both >= len(set(pick_stems)) / 2
def right(it, got, stems_of):
    if got['pick'] is None: return False
    if it['job'] == 'news': return lands(it['planted'], stems_of[got['pick']])
    if it['job'] == 'links': return {'late': got.get('placed') == 'after', 'front': got.get('placed') == 'before', 'none': got.get('placed') == 'none'}[it['kind']]
    return got['pick'] == it['planted']

# ---------------------------------------------------------------- run
t_all = time.time(); runs = {x: {} for x in ARMS}
for n, it in enumerate(items):
    for x in ARMS:
        if x in ('A', 'B'): r = ask(it['prompt'][x], 0); runs[x][it['id']] = dict(r, **read(it, r['answer']))
        else:                                                              # D: three sampled runs of arm B's prompt; kept only if each passes the checks and all three say the same
            three = [ask(it['prompt']['B'], a.sampling_temperature) for _ in range(3)]; got = [read(it, r['answer']) for r in three]
            same = all(g['ok'] for g in got) and len({json.dumps([g['pick'], g.get('placed')]) for g in got}) == 1
            runs[x][it['id']] = dict(got[0] if same else {'pick': None}, shown=same, said=[r['said'] for r in three], seconds=round(sum(r['seconds'] for r in three), 1), thinking_tokens=sum(r['thinking_tokens'] for r in three))
    if (n + 1) % 10 == 0: print(n + 1, 'of', len(items), round(time.time() - t_all), 's', file=sys.stderr)

# ---------------------------------------------------------------- count, against the marks of the plan
picks = sorted({r['pick'] for x in ARMS for r in runs[x].values() if isinstance(r.get('pick'), str)} | {it['rules']['last_third'] for it in items if it['job'] == 'news'}
               | {' '.join(it['rules']['new_words']) for it in items if it['job'] == 'news'})
stems_of = dict(zip(picks, engine([{'do': 'stems', 'text': p} for p in picks]))) if picks else {}
def need(share, n, least=True): return math.ceil(share * n - 1e-9) if least else math.floor(share * n + 1e-9)
OUT = {'news_set': a.news_set, 'news_prompt': a.news_prompt, 'answer_stopped_at_tokens': a.max_tokens, 'note': 'The trial of docs/local-llm-plan.md, from tools/trials/run_llm_trials.py. Constructed cases only: they can fail a job and cannot pass one. The seconds are one run on one computer.',
       'set': a.set, 'prompt_version': a.prompt_version, 'arms': ARMS, 'judged_arm': 'A', 'server': a.server, 'temperature': {'A': 0, 'B': 0, 'D': a.sampling_temperature},
       'answer_held_to_a_schema_by_the_server': False, 'prompts_sha256': {k: hashlib.sha256(v.encode('utf-8')).hexdigest()[:16] for k, v in PROMPT.items()}, 'jobs': {}}
m = {'name': a.name or a.model, 'served_as': a.model, 'source': a.source, 'licence': a.licence}
if a.weights:
    files = sorted(f for f in (glob.glob(os.path.join(a.weights, '**', '*'), recursive=True) if os.path.isdir(a.weights) else [a.weights]) if os.path.isfile(f)); h = hashlib.sha256(); size = 0
    for f in files:
        size += os.path.getsize(f)
        if f.endswith(('.safetensors', '.gguf', '.onnx', '.onnx_data', '.bin')):
            with open(f, 'rb') as fh:
                for chunk in iter(lambda: fh.read(1 << 24), b''): h.update(chunk)
    m.update({'folder': os.path.basename(os.path.normpath(a.weights)), 'bytes': size, 'sha256_of_the_weight_files_in_name_order': h.hexdigest()})
OUT['model'] = m
for job in JOBS:
    its = [it for it in items if it['job'] == job]; J = {'items': len(its), 'by_arm': {}}
    for x in ARMS:
        R = runs[x]; ok = lambda it: right(it, R[it['id']], stems_of)
        if job == 'news':
            c = {o: sum(ok(it) for it in its if it['kind'] == o) for o in ('last', 'early')}; n = len(its) // 2
            c.update({'of': n, 'passes': c['early'] >= need(9 / 12, n) and c['last'] >= need(10 / 12, n)})
            halves = [h for h in dict.fromkeys(it['old'] for it in its) if h]              # where a set says how its old words are said, the counts for each half
            if halves: c['by_how_the_old_is_said'] = {h: dict({o: sum(ok(it) for it in its if it['kind'] == o and it['old'] == h) for o in ('last', 'early')}, of=sum(it['old'] == h for it in its) // 2) for h in halves}
        elif job == 'links':
            c = {}
            for name in dict.fromkeys(it['set'] for it in its):
                me = [it for it in its if it['set'] == name and it['rules']['measurable']]; by = lambda kind: [it for it in me if it['kind'] == kind]
                s = {'late_placed_after_the_verb': sum(ok(it) for it in by('late')), 'front_called_late': sum(R[it['id']].get('placed') == 'after' for it in by('front')), 'unrelated_called_none': sum(ok(it) for it in by('none')),
                     'front_placed_before_the_verb': sum(ok(it) for it in by('front')), 'could_be_measured': {k: len(by(k)) for k in ('front', 'late', 'none')}}
                s['needs'] = {'late_at_least': need(5 / 7, len(by('late'))), 'front_called_late_at_most': need(1 / 7, len(by('front')), False), 'none_at_least': need(5 / 6, len(by('none')))}
                s['passes'] = s['late_placed_after_the_verb'] >= s['needs']['late_at_least'] and s['front_called_late'] <= s['needs']['front_called_late_at_most'] and s['unrelated_called_none'] >= s['needs']['none_at_least']; c[name] = s
            c['passes'] = all(v['passes'] for v in c.values())
        else:
            c = {p: sum(ok(it) for it in its if it['kind'] == p) for p in ('first', 'middle', 'last')}; c.update({'right': sum(ok(it) for it in its), 'of': len(its)}); c['passes'] = c['right'] >= need(10 / 12, len(its))
        c['passed_the_checks'] = sum(bool(R[it['id']].get('ok')) for it in its); c['could_not_be_read'] = sum(R[it['id']].get('pick') is None for it in its)
        if x == 'D': c['shown'] = sum(bool(R[it['id']].get('shown')) for it in its)
        c['seconds_each_median'] = sorted(R[it['id']]['seconds'] for it in its)[len(its) // 2]; c['thinking_tokens_median'] = sorted(R[it['id']]['thinking_tokens'] for it in its)[len(its) // 2]
        J['by_arm'][x] = c
    if job == 'news':                                                      # what the model has to beat: two guesses that need no model
        n = len(its) // 2
        halves = [h for h in dict.fromkeys(it['old'] for it in its) if h]
        J['baselines'] = {b: dict({o: sum(lands(it['planted'], stems_of[pick(it)]) for it in its if it['kind'] == o) for o in ('last', 'early')}, of=n,
                                  **({'by_how_the_old_is_said': {h: {o: sum(lands(it['planted'], stems_of[pick(it)]) for it in its if it['kind'] == o and it['old'] == h) for o in ('last', 'early')} for h in halves}} if halves else {}))
                          for b, pick in (('the last third of the sentence', lambda it: it['rules']['last_third']), ('the content words not used before', lambda it: ' '.join(it['rules']['new_words'])))}
    if job == 'point': J['baselines'] = {'the first sentence': sum(it['planted'] == 1 for it in its), 'the last sentence': sum(it['planted'] == it['n'] for it in its), 'the sentence the rules find set apart by its length': sum(it['planted'] in it['rules']['set_apart'] for it in its), 'of': len(its)}
    J['rows'] = [dict({'id': it['id'], 'kind': it['kind']}, **{x: {k: v for k, v in runs[x][it['id']].items() if k in ('pick', 'placed', 'ok', 'copied', 'shown', 'said', 'error', 'seconds', 'thinking_tokens')} for x in ARMS},
                      **({'right': {x: right(it, runs[x][it['id']], stems_of) for x in ARMS}})) for it in its]
    OUT['jobs'][job] = J
OUT['seconds'] = round(time.time() - t_all)
os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
json.dump(OUT, io.open(a.out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
for job, J in OUT['jobs'].items(): print(job, json.dumps({'by_arm': J['by_arm'], 'baselines': J.get('baselines')}))
print('wrote', a.out, 'in', OUT['seconds'], 's')
