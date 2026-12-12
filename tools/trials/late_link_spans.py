#!/usr/bin/env python3
"""Trial 26, step 1: write down where the page divides each sentence of trial 1's link cases.

The page reads both sets of link cases (cases.json: link, link_heldout) exactly as run_trials.py gives them to it, one
paragraph per case and kind, and this script records for every sentence what the meaning model would be shown: the
opening (the text before the main verb) and the close (from the main verb on), whether the opening has a content word,
and which paragraph the sentence is in. No model is involved. A scorer that works on words (late_link_colbert.py) then
reads these spans, so that it sees the same divisions the page's meaning model sees.

  python3 -m http.server 8767 &      # the page, served from the repository
  python3 tools/trials/late_link_spans.py > tools/trials/late_link_spans.json
"""
import io, json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
C = json.load(io.open(os.path.join(ROOT, 'tools', 'trials', 'cases.json'), encoding='utf-8'))
URL = os.environ.get('PAGE', 'http://localhost:8767/index.html')
order = ['front', 'late', 'none']
out = {'note': 'Where the page divides each sentence of the link cases of trial 1 (gnSpans in src/ui.js). split is the character offset of the main verb; null when the page divides nothing.', 'sets': {}}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox'])
    pg = b.new_context(viewport={'width': 1320, 'height': 900}).new_page()
    pg.goto(URL); pg.wait_for_timeout(1200)
    first = True
    for name in ('link', 'link_heldout'):
        paras, want = [], []
        for k, kind in enumerate(order):
            for i, c in enumerate(C[name]): paras.append(c[0] + ' ' + c[1 + k]); want.append([kind, i])
        pg.evaluate("t=>{newDoc(t,false);run();}" if not first else "t=>{endTour();setSimple(false);newDoc(t,false);run();}", '\n\n'.join(paras)); pg.wait_for_timeout(600); first = False
        got = pg.evaluate("""(()=>{const A=state.A,GN=gnSpans(A);return A.sents.map((st,i)=>{const g=GN[i],v=st.vTok;
          return {text:st.text,para:st.p,split:g?st.T[v].s:null,t:g?g.t:null,s:g?g.s:null,wt:g?g.wt:null,ws:g?g.ws:null,cw:g?g.cw:null};});})()""")
        paras_out = {}
        for s in got: paras_out.setdefault(s['para'], []).append(s)
        keys = sorted(paras_out)
        assert len(keys) == len(want), (len(keys), len(want))
        out['sets'][name] = [{'kind': w[0], 'case': w[1], 'sents': paras_out[k]} for k, w in zip(keys, want)]
    b.close()
json.dump(out, sys.stdout, ensure_ascii=False, indent=1)
