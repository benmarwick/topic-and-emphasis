#!/usr/bin/env python3
"""The meaning model, on equal terms (docs/embedding-fair-trial-plan.md; trial 25).

    python3 tools/trials/fair_embed_trial.py --fetch                          download each candidate into model/trial/ (ignored by git)
    python3 tools/trials/fair_embed_trial.py --stage 1 --biosses PATH         trial 8's nine sets, by rank, for every candidate and MiniLM
    python3 tools/trials/fair_embed_trial.py --stage 2                        gate 4 with every model's lines chosen the same way, for the
                                                                              candidates stage 1 passed, on trial 10's held-out cases and
                                                                              the fresh set tools/trials/fair_cases.json

It starts its own local server on --port and runs tools/trials/embed_trial.py and tools/trials/scale_trial.py, which need
Playwright with Chromium (and CHROME=/path/to/chrome for embed_trial.py, as before). Every per-model file goes to
docs/trials/fair-embed/, and the summaries to docs/trials/results-fair-embed-stage1.json and -stage2.json.
"""
import argparse, hashlib, io, json, os, re, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUTDIR = os.path.join(ROOT, 'docs', 'trials', 'fair-embed')
MAX_BYTES = 60_000_000
# name in model/trial, repository and revision of the ONNX files, and the repository whose sentence-transformers files give the
# pooling and any default prompt. The five read in trial 8 are fetched at the revisions trial 8 recorded and read with the pooling
# and prefix trial 8 used. The three new ones take pooling and prefix from their own files, by the rule of the plan.
CANDIDATES = [
    {'name': 'mdbr-leaf-mt', 'repo': 'MongoDB/mdbr-leaf-mt', 'rev': None, 'st_repo': 'MongoDB/mdbr-leaf-mt', 'new': True},
    {'name': 'mxbai-embed-xsmall-v1', 'repo': 'mixedbread-ai/mxbai-embed-xsmall-v1', 'rev': None, 'st_repo': 'mixedbread-ai/mxbai-embed-xsmall-v1', 'new': True},
    {'name': 'granite-embedding-small-english-r2', 'repo': 'onnx-community/granite-embedding-small-english-r2-ONNX', 'rev': None, 'st_repo': 'ibm-granite/granite-embedding-small-english-r2', 'new': True},
    {'name': 'bge-small-en-v1.5', 'repo': 'Xenova/bge-small-en-v1.5', 'rev': 'ea104da', 'pooling': 'cls', 'prefix': '', 'licence': 'mit'},
    {'name': 'gte-small', 'repo': 'Xenova/gte-small', 'rev': '5927d17', 'pooling': 'mean', 'prefix': '', 'licence': 'mit'},
    {'name': 'e5-small-v2', 'repo': 'Xenova/e5-small-v2', 'rev': '02af799', 'pooling': 'mean', 'prefix': 'query: ', 'licence': 'mit'},
    {'name': 'snowflake-arctic-embed-s', 'repo': 'Snowflake/snowflake-arctic-embed-s', 'rev': 'e596f50', 'pooling': 'cls', 'prefix': '', 'licence': 'apache-2.0'},
    {'name': 'all-MiniLM-L12-v2', 'repo': 'Xenova/all-MiniLM-L12-v2', 'rev': 'beeb2e4', 'pooling': 'mean', 'prefix': '', 'licence': 'apache-2.0'},
]
FILES = ['config.json', 'tokenizer.json', 'tokenizer_config.json', 'special_tokens_map.json', 'vocab.txt', 'README.md', 'modules.json',
         '1_Pooling/config.json', 'config_sentence_transformers.json', 'onnx/model_quantized.onnx', 'onnx/model_fp16.onnx', 'onnx/model.onnx',
         'onnx/model_quantized.onnx_data', 'onnx/model_fp16.onnx_data', 'onnx/model.onnx_data']

def folder(c): return os.path.join(ROOT, 'model', 'trial', c['name'])

def fetch():
    from huggingface_hub import hf_hub_download
    from huggingface_hub.utils import EntryNotFoundError
    for c in CANDIDATES:
        got = []
        for f in FILES:
            try: hf_hub_download(c['repo'], f, revision=c['rev'], local_dir=folder(c)); got.append(f)
            except EntryNotFoundError: pass
            except Exception as e:
                if '404' in str(e) or 'Entry Not Found' in str(e): pass
                else: raise
        if c.get('st_repo') and c['st_repo'] != c['repo']:          # the pooling and prompts, from the model's own repository
            for f in ('1_Pooling/config.json', 'config_sentence_transformers.json', 'README.md'):
                if not os.path.exists(os.path.join(folder(c), f)):
                    try: hf_hub_download(c['st_repo'], f, local_dir=folder(c)); got.append(f + ' (from ' + c['st_repo'] + ')')
                    except Exception: pass
        print(c['name'], ':', ', '.join(got))

def settings(c):
    """Pooling, prefix, licence and the 8-bit file of a candidate, and why it is left out, if it is."""
    d = folder(c); q8 = [os.path.join(d, 'onnx', f) for f in ('model_quantized.onnx', 'model_quantized.onnx_data') if os.path.exists(os.path.join(d, 'onnx', f))]
    s = {'name': c['name'], 'source': c['repo'] + (' at ' + c['rev'] if c['rev'] else ''), 'read_in_trial_8': not c.get('new')}
    if not c['rev']:                                                     # the commit fetched, as the download recorded it
        md = os.path.join(d, '.cache', 'huggingface', 'download', 'onnx', 'model_quantized.onnx.metadata')
        if os.path.exists(md): s['source'] += ' at ' + open(md).readline().strip()[:7]
    if not q8: s['left_out'] = 'no 8-bit ONNX file (onnx/model_quantized.onnx); export it with tools/trials/export_embed.py first'; return s
    s['q8_bytes'] = sum(os.path.getsize(f) for f in q8)
    h = hashlib.sha256()
    for f in q8: h.update(open(f, 'rb').read())
    s['q8_sha256'] = h.hexdigest()
    if s['q8_bytes'] > MAX_BYTES: s['left_out'] = '8-bit file of %.1f MB, over the 60 MB the page allows' % (s['q8_bytes'] / 1e6); return s
    if c.get('new'):
        pool = os.path.join(d, '1_Pooling', 'config.json')
        if not os.path.exists(pool): s['left_out'] = 'no 1_Pooling/config.json to say how the embedding is taken'; return s
        P = json.load(open(pool))
        s['pooling'] = 'cls' if P.get('pooling_mode_cls_token') else 'mean' if P.get('pooling_mode_mean_tokens') else 'last_token' if P.get('pooling_mode_lasttoken') else None
        if not s['pooling']: s['left_out'] = 'a pooling the page cannot do: ' + json.dumps(P); return s
        # A Dense module after the pooling (modules.json) is part of the model as trained. Pooling alone would skip it, so such a
        # model is read through its own sentence_embedding output, which the ONNX file must have (the run fails if it has not).
        mj = os.path.join(d, 'modules.json'); M = json.load(open(mj)) if os.path.exists(mj) else []
        s['output'] = 'sentence_embedding' if any(m.get('type', '').endswith('.Dense') for m in M) else ''
        st = os.path.join(d, 'config_sentence_transformers.json'); S = json.load(open(st)) if os.path.exists(st) else {}
        s['prefix'] = (S.get('prompts') or {}).get(S.get('default_prompt_name') or '', '') if S.get('default_prompt_name') else ''
        rd = os.path.join(d, 'README.md'); m = re.search(r'^license:\s*(\S+)', open(rd, encoding='utf-8').read(), re.M) if os.path.exists(rd) else None
        s['licence'] = m.group(1) if m else ''
        if s['licence'].lower() not in ('apache-2.0', 'mit', 'bsd-3-clause', 'cc-by-4.0'): s['left_out'] = 'licence "%s" is not one the page can ship' % s['licence']; return s
    else:
        s.update(pooling=c['pooling'], prefix=c['prefix'], licence=c['licence'], output='')
    for k in ('model_fp16.onnx', 'model.onnx'): s['has_' + k.replace('.onnx', '').replace('model_', '').replace('model', 'fp32')] = os.path.exists(os.path.join(d, 'onnx', k))
    return s

def run(cmd):
    print('$', ' '.join(cmd), file=sys.stderr); r = subprocess.run(cmd, cwd=ROOT, text=True, capture_output=True)
    sys.stderr.write(r.stdout[-1500:] + r.stderr[-1500:]); return r.returncode

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--fetch', action='store_true'); ap.add_argument('--stage', type=int, choices=[1, 2])
    ap.add_argument('--biosses', default=''); ap.add_argument('--port', type=int, default=8768)
    a = ap.parse_args()
    if a.fetch: fetch(); return
    if not a.stage: ap.error('give --fetch, --stage 1 or --stage 2')
    os.makedirs(OUTDIR, exist_ok=True); py = sys.executable; url = 'http://127.0.0.1:%d/index.html' % a.port
    server = subprocess.Popen([py, '-m', 'http.server', str(a.port), '--bind', '127.0.0.1'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.5)
    try:
        if a.stage == 1:
            if not a.biosses or not os.path.exists(a.biosses): sys.exit('stage 1 needs --biosses, the rows of BIOSSES as JSON, as in trial 8')
            base = os.path.join(OUTDIR, 'results-embed-all-MiniLM-L6-v2-one-at-a-time.json')
            run([py, 'tools/trials/embed_trial.py', '--url', url, '--model', 'all-MiniLM-L6-v2', '--pooling', 'mean', '--biosses', a.biosses, '--licence', 'apache-2.0', '--source', "the repository's own copy, model/all-MiniLM-L6-v2", '--out', base])
            rows = []
            for c in CANDIDATES:
                s = settings(c)
                if 'left_out' not in s:
                    out = os.path.join(OUTDIR, 'results-embed-%s.json' % c['name'])
                    rc = run([py, 'tools/trials/embed_trial.py', '--url', url, '--model', 'trial/' + c['name'], '--pooling', s['pooling'], '--prefix', s['prefix'].replace('\n', '\\n'),
                              '--output', s['output'], '--biosses', a.biosses, '--baseline', base, '--serve', 'yes', '--licence', s['licence'], '--source', s['source'], '--out', out])
                    if rc or not os.path.exists(out): s['left_out'] = 'the run failed (exit %d)' % rc
                    else:
                        R = json.load(io.open(out, encoding='utf-8')); J = R['against_the_shipped_model']
                        s.update(file=os.path.relpath(out, ROOT), by_set=J['by_set'], no_loss=J['no_loss'], gain=J['gain'], passes=bool(J['no_loss'] and J['gain']), seconds=R.get('seconds'))
                rows.append(s)
            rec = {'note': 'Stage 1 of docs/embedding-fair-trial-plan.md: trial 8\'s nine sets, by rank, every model read one text at a time on WebAssembly, against all-MiniLM-L6-v2 read the same way in the same run. Marks: no loss and a gain, as in trial 8.',
                   'baseline': os.path.relpath(base, ROOT), 'candidates': rows, 'go_on_to_stage_2': [s['name'] for s in rows if s.get('passes')]}
            p = os.path.join(ROOT, 'docs', 'trials', 'results-fair-embed-stage1.json'); json.dump(rec, io.open(p, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
            for s in rows: print('%-36s %s' % (s['name'], s.get('left_out') or ('no loss %s, gain %s' % (s['no_loss'], s['gain']))))
            print('go on to stage 2:', rec['go_on_to_stage_2'] or 'none'); print('wrote', os.path.relpath(p, ROOT))
        else:
            p1 = os.path.join(ROOT, 'docs', 'trials', 'results-fair-embed-stage1.json')
            if not os.path.exists(p1): sys.exit('run --stage 1 first')
            chk = json.loads(subprocess.run(['node', 'tools/trials/fair_cases_check.js'], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
            if chk['problems']: sys.exit('tools/trials/fair_cases.json is missing or fails its check: ' + json.dumps(chk['problems'][:5]))
            S1 = json.load(io.open(p1, encoding='utf-8')); rows = []
            for name in S1['go_on_to_stage_2']:
                c = next(x for x in CANDIDATES if x['name'] == name); s = settings(c)
                out = os.path.join(OUTDIR, 'results-scale-%s.json' % name)
                rc = run([py, 'tools/trials/scale_trial.py', '--url', url, '--model', 'trial/' + name, '--pooling', s['pooling'], '--prefix', s['prefix'].replace('\n', '\\n'),
                          '--output', s['output'], '--licence', s['licence'], '--source', s['source'], '--against', 'tuned', '--fresh', 'tools/trials/fair_cases.json', '--out', out])
                if rc or not os.path.exists(out): rows.append(dict(name=name, failed='the run failed (exit %d)' % rc)); continue
                R = json.load(io.open(out, encoding='utf-8'))
                held, fr, gpu = R['against_minilm_at_tuned_lines']['q8_wasm'], R['fresh']['against_minilm_at_tuned_lines']['q8_wasm'], R['webgpu_fp16_check']['passes_meanGpu_check_against_fp32']
                rows.append({'name': name, 'file': os.path.relpath(out, ROOT), 'lines': R['recalibrated_lines'], 'minilm_lines_by_the_same_rule': R['baseline_minilm']['lines_if_tuned_by_same_rule'],
                             'held_out_cases': held, 'fresh_set': fr, 'webgpu_fp16_within_0_03': gpu, 'q8_bytes': s['q8_bytes'],
                             'passes': bool(held['all_lines_pass'] and fr['all_lines_pass'] and gpu)})
            win = sorted([r for r in rows if r.get('passes')], key=lambda r: (-r['fresh_set']['total_true_positives']['candidate'], r['fresh_set']['total_false_alarms']['candidate'], r['q8_bytes']))
            rec = {'note': 'Stage 2 of docs/embedding-fair-trial-plan.md: gate 4 with every model\'s five lines chosen by the same rule on the same tuning cases, all-MiniLM-L6-v2 included, judged on trial 10\'s held-out cases and on the fresh set tools/trials/fair_cases.json.',
                   'fresh_set_sha256': hashlib.sha256(open(os.path.join(ROOT, 'tools', 'trials', 'fair_cases.json'), 'rb').read().replace(b'\r\n', b'\n')).hexdigest(),
                   'candidates': rows, 'decision': ('replace all-MiniLM-L6-v2 with ' + win[0]['name']) if win else 'all-MiniLM-L6-v2 stays: no candidate passed every mark'}
            p = os.path.join(ROOT, 'docs', 'trials', 'results-fair-embed-stage2.json'); json.dump(rec, io.open(p, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
            for r in rows: print('%-36s %s' % (r['name'], r.get('failed') or 'held-out %s, fresh %s, WebGPU %s' % (r['held_out_cases']['all_lines_pass'], r['fresh_set']['all_lines_pass'], r['webgpu_fp16_within_0_03'])))
            print('decision:', rec['decision']); print('wrote', os.path.relpath(p, ROOT))
    finally:
        server.terminate()

if __name__ == '__main__':
    main()
