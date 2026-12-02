#!/usr/bin/env python3
"""Write tools/trials/link_parity.json: how the page itself divides and reads the constructed pairs of trial 1, so that
link_trial.py --set parity can check that its copy of the page's rule gives the same kinds (docs/link-model-plan.md).

    python3 -m http.server 8767 &      # from the repository
    python3 tools/trials/link_parity_dump.py [--url http://localhost:8767/index.html]

The drafts are built as run_trials.py builds them for trial 1: each pair of cases.json's "link" and "link_heldout" sets,
the opening sentence and then each of its three second sentences, one paragraph each. For every sentence the file keeps
the page's opening and close (gnSpans), each paragraph's sentences, the kind the page gives the second sentence of each
paragraph, the line for a fresh start, and the page's vector for every opening and close, at the page's own 8 bits. The
sentences are the trial's own, written for it; nothing of GUM is in the file.
"""
import argparse, io, json, os
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap = argparse.ArgumentParser(); ap.add_argument('--url', default='http://localhost:8767/index.html')
ap.add_argument('--out', default=os.path.join(ROOT, 'tools', 'trials', 'link_parity.json')); a = ap.parse_args()
C = json.load(io.open(os.path.join(ROOT, 'tools', 'trials', 'cases.json'), encoding='utf-8'))
OUT = {'note': __doc__.split('\n\n')[0].replace('\n', ' '), 'model': 'all-MiniLM-L6-v2 (q8), as the page ships it', 'drafts': []}
vectors = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox'])
    pg = b.new_context(viewport={'width': 1320, 'height': 900}).new_page(); pg.goto(a.url); pg.wait_for_timeout(1200); first = True
    for name in ('link', 'link_heldout'):
        paras = [c[0] + ' ' + c[1 + k] for k in range(3) for c in C[name]]
        pg.evaluate("t=>{newDoc(t,false);run();}" if not first else "t=>{endTour();setSimple(false);newDoc(t,false);run();}", '\n\n'.join(paras)); pg.wait_for_timeout(600)
        if first: pg.evaluate("meanToggle()"); first = False
        for _ in range(180):
            pg.wait_for_timeout(1000)
            if pg.evaluate("MEAN.st==='ready'&&!!MEAN.M&&MEAN.M.V.length===state.A.sents.length"): break
        got = pg.evaluate("""(()=>{const A=state.A,GN=gnSpans(A),G=MEAN.M.gn,body=A.paras.filter(p=>p.ord!=null&&p.sents.length),kinds={};
          body.forEach(p=>p.sents.forEach((i,x)=>{if(x&&G.s[i])kinds[i]=G.s[i].kind;}));const vec={};
          GN.forEach(g=>{if(g){for(const t of [g.t,g.s])vec[t]=Array.from(MEAN.vec.get(mkey(t)));}});
          return {gn:GN.map(g=>g?{t:g.t,s:g.s,cw:g.cw}:null),paras:body.map(p=>p.sents),kinds,line:G.q,vec};})()""")
        vectors.update(got.pop('vec')); got['name'] = name; got['line'] = round(got['line'], 4); OUT['drafts'].append(got)
    b.close()
json.dump(OUT, io.open(a.out, 'w', encoding='utf-8'), indent=1)
vp = os.path.join(os.path.dirname(a.out), 'link_parity_vectors.json'); json.dump({k: [round(x, 6) for x in v] for k, v in vectors.items()}, io.open(vp, 'w', encoding='utf-8'))
print('wrote', a.out, 'and', vp, '-', sum(len(d['kinds']) for d in OUT['drafts']), 'joins')
