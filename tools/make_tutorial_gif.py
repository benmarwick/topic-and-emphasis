#!/usr/bin/env python3
"""An animated GIF of the tutorial, for the README: every step of the first-visit tutorial, walked by pressing
the page's own buttons, at laptop proportions (1280 x 800). Two frames a step, so that the pulse shows, and
every step stays on screen for at least three seconds (PAUSE), longer where there is a task to read. The
animation opens on a title card that stays for SPLASH seconds, so that a reader who arrives in the middle
of the loop can tell where it begins.

    python3 build.py
    python3 -m http.server 8767 &
    CHROME=/usr/bin/google-chrome python3 tools/make_tutorial_gif.py http://localhost:8767/index.html

Needs Playwright and ffmpeg. Writes docs/tutorial.gif.
"""
import os, pathlib, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8767/index.html'
W, H, PAUSE, SPLASH = 1280, 800, 3.2, 3.5
HOLD = PAUSE / 2
tmp = pathlib.Path(tempfile.mkdtemp())
frames = []

def shot(pg, secs=HOLD):
    f = tmp / ('f%03d.png' % len(frames))
    pg.screenshot(path=str(f))
    frames.append((f, secs))

with sync_playwright() as p:
    kw = {'args': ['--no-sandbox']}
    if os.environ.get('CHROME'):
        kw['executable_path'] = os.environ['CHROME']
    b = p.chromium.launch(**kw)
    pg = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1, color_scheme='light').new_page()
    pg.goto(URL)
    pg.wait_for_timeout(1800)
    n = 0
    while pg.evaluate("!!state.tour") and n < 60:
        n += 1
        pg.wait_for_timeout(1050)
        st = pg.evaluate("(()=>{const S=state.tour.step||{},q=s=>!!document.querySelector(s);return {kind:S.kind,pulse:S.pulse||'',pv:q('#pNotes [data-pvgo]'),fix:q('#pNotes [data-fix]'),next:!document.querySelector('#tourNext').hidden}})()")
        pg.mouse.move(W - 4, H - 4)
        shot(pg); pg.wait_for_timeout(620); shot(pg, HOLD + (0.8 if st['kind'] in ('task', 'beat', 'fin') else 0))
        if st['next']:
            pg.wait_for_timeout(300); pg.click('#tourNext')
        elif st['kind'] == 'tap':
            pg.click(st['pulse'] + ' .sn')
        elif st['kind'] == 'task' and st['pv']:
            pg.click('#pNotes [data-pvgo]')
        elif st['kind'] == 'task' and st['fix'] and 'data-fix' in st['pulse']:
            pg.click('#pNotes [data-fix]')
        else:
            pg.click('#tourShow')
    pg.wait_for_timeout(900); pg.mouse.move(W - 4, H - 4); shot(pg, 4.0)
    # the title card: drawn in the page itself, so that it is in the page's own type and colours
    secs = sum(d for _, d in frames)
    mins = 'about a minute and a half' if 75 <= secs < 105 else 'about %d minutes' % round(secs / 60) if secs >= 105 else 'about a minute'
    pg.evaluate("""([n,mins])=>{const d=document.createElement('div');d.id='gifSplash';
      d.style.cssText='position:fixed;inset:0;z-index:99999;background:var(--sheet);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:var(--ink);gap:0';
      d.innerHTML='<div style="font:600 15px/1 var(--f-mono,monospace);letter-spacing:.22em;text-transform:uppercase;color:var(--teal)">Tutorial · starts here</div>'+
        '<div style="width:64px;height:3px;background:var(--teal);margin:26px 0 30px"></div>'+
        '<div style="font:500 84px/1.05 var(--f-text);letter-spacing:-.01em">Topic &amp; Emphasis</div>'+
        '<div style="font:400 30px/1.35 var(--f-text);color:var(--ink2);margin-top:26px;max-width:860px">A tour of the page, then four notes<br>cleared one at a time.</div>'+
        '<div style="font:500 15px/1 var(--f-mono,monospace);letter-spacing:.08em;color:var(--ink3);margin-top:44px">'+n+' steps · '+mins+' · then it starts again</div>';
      document.body.appendChild(d);}""", [n, mins])
    pg.wait_for_timeout(250)
    f = tmp / 'splash.png'
    pg.screenshot(path=str(f))
    frames.insert(0, (f, SPLASH))
    b.close()

lst = tmp / 'list.txt'
lst.write_text(''.join("file '%s'\nduration %.2f\n" % (f, d) for f, d in frames) + "file '%s'\n" % frames[-1][0])
out = ROOT / 'docs' / 'tutorial.gif'
pal = tmp / 'pal.png'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(lst), '-vf', 'palettegen=max_colors=128:stats_mode=diff', str(pal)], check=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(lst), '-i', str(pal), '-lavfi', 'paletteuse=dither=none:diff_mode=rectangle', '-fps_mode', 'vfr', '-loop', '0', str(out)], check=True)
per = [frames[i][1] + frames[i + 1][1] for i in range(1, len(frames) - 1, 2)]
print('wrote', out, len(frames), 'frames', round(out.stat().st_size / 1e6, 2), 'MB', round(sum(d for _, d in frames)), 's · title card', SPLASH, 's · shortest step', round(min(per), 2), 's')
