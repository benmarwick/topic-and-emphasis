#!/usr/bin/env python3
"""List the files the browser fetches when the meaning model, and then the entailment model, are switched on.

    python3 -m http.server 8767 --bind 127.0.0.1        (from the repository root, in another terminal)
    python3 tools/fetched_files.py

The sizes that the page states for its optional models are sums of these files (FETCHED in build.py). Run this when the
library or a model changes, and bring those lists into line with what it prints. It needs Playwright and a browser, and
it reads the requests of the processor path only: a headless browser has no graphics processor.
"""
import os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8767/'


def show(urls, label):
    total = 0
    print(label)
    for u in sorted(set(urls)):
        rel = u.split(BASE)[-1].split('?')[0]
        f = os.path.join(ROOT, rel)
        size = os.path.getsize(f) if os.path.isfile(f) else None
        total += size or 0
        print('   %-66s %s' % (rel, '%.2f MB' % (size / 1e6) if size is not None else '(not a file of the repository)'))
    print('   in all %.1f MB' % (total / 1e6))


with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page()
    seen = []
    pg.on('request', lambda r: seen.append(r.url))
    pg.goto(BASE + 'index.html')
    pg.wait_for_timeout(1200)
    n = len(seen)
    pg.click('#btnMean')
    pg.wait_for_function("() => MEAN.st === 'ready' || MEAN.st === 'unavail'", timeout=120000)
    show(seen[n:], 'When the meaning model is switched on (' + pg.evaluate("() => MEAN.st + ', ' + (MEAN.dev || '')") + '):')
    n = len(seen)
    pg.evaluate("() => nliLoad()")
    pg.wait_for_function("() => NLI.st === 'ready' || NLI.st === 'error'", timeout=120000)
    show(seen[n:], 'When the entailment model is loaded after it (' + pg.evaluate("() => NLI.st") + '):')
    b.close()
