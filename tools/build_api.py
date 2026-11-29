#!/usr/bin/env python3
"""Build the one JavaScript file that the command-line tool and the R and Python packages all run.

    python3 tools/build_api.py            write api/topic-emphasis.bundle.js and copy it, and the shared test cases, into r/ and python/
    python3 tools/build_api.py --check    exit 1 if any copy is out of date (used by the tests)

The bundle holds the word lists, the rule engine (src/engine.js) and the table shaping (api/core.js).
It needs nothing from Node or a browser, so it also runs in the V8 engine that R and Python embed.
"""
import io, json, os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
read = lambda *p: io.open(os.path.join(ROOT, *p), encoding='utf-8').read()
COPIES = [('r', 'topicemphasis', 'inst', 'js'), ('python', 'src', 'topic_emphasis', 'js')]
GOLDEN = [('r', 'topicemphasis', 'tests', 'testthat', 'golden'), ('python', 'tests', 'golden')]


def bundle():
    one = lambda f: json.dumps(' '.join(read('src', f).split()), ensure_ascii=False)
    raw = lambda f: json.dumps(read('src', f).strip(), ensure_ascii=False)
    lists = ('const NGSL_RAW=%s;const NAWL_RAW=%s;const DALE_RAW=%s;const EXCESS_RAW=%s;const SYL_RAW=%s;const JARGON_RAW=%s;const AKL_RAW=%s;const WLISTS_RAW=%s;'
             % (one('ngsl.txt'), one('nawl.txt'), one('dalechall.txt'), one('excess.txt'), raw('syllables.txt'), one('jargon.txt'), raw('akl.txt'), raw('wordlists.txt')))
    version = re.search(r'^version:\s*"?([^"\s]+)', read('CITATION.cff'), re.M).group(1)
    guide = json.loads(read('mcp', 'guide.json'))['lenses']
    skip = {'overview', 'load', 'compare', 'practice', 'skeleton', 'mviews', 'guide'}
    meta = {'version': version, 'lenses': {l['key']: l['name'] for l in guide}, 'noteLenses': [l['key'] for l in guide if l['key'] not in skip]}
    head = ('/*! Topic & Emphasis %s: the rule engine and the tables for researchers, in one file. MIT licence, (c) 2026 Ben Marwick.\n'
            '   Built by tools/build_api.py from src/engine.js and api/core.js. Do not edit; edit those and rebuild.\n'
            '   The word lists keep their own licences: see data/README.md in https://github.com/benmarwick/topic-and-emphasis */\n' % version)
    return (head + 'var TopicEmphasis=(function(){\n' + lists + '\n' + read('src', 'engine.js') + '\n' + read('api', 'core.js').replace(
        "if (typeof module !== 'undefined' && module.exports) module.exports = makeCore;", '') +
        '\nreturn makeCore(E,' + json.dumps(meta, ensure_ascii=False, separators=(',', ':')) + ');\n})();\n'
        "if(typeof module!=='undefined'&&module.exports)module.exports=TopicEmphasis;\n")


def main():
    check = '--check' in sys.argv
    js, stale = bundle(), []
    targets = [os.path.join(ROOT, 'api', 'topic-emphasis.bundle.js')] + [os.path.join(ROOT, *c, 'topic-emphasis.bundle.js') for c in COPIES]
    for t in targets:
        if not os.path.exists(t) or io.open(t, encoding='utf-8').read() != js:
            stale.append(os.path.relpath(t, ROOT))
            if not check:
                os.makedirs(os.path.dirname(t), exist_ok=True)
                io.open(t, 'w', encoding='utf-8', newline='\n').write(js)
    # one version everywhere: CITATION.cff is the source
    version = re.search(r'^version:\s*"?([^"\s]+)', read('CITATION.cff'), re.M).group(1)
    stamps = [(('python', 'src', 'topic_emphasis', '_version.py'), None, '__version__ = "%s"\n' % version),
              (('r', 'topicemphasis', 'DESCRIPTION'), r'^Version: .*$', 'Version: ' + version),
              (('package.json',), r'^  "version": ".*",$', '  "version": "%s",' % version)]
    for rel, pat, new in stamps:
        t = os.path.join(ROOT, *rel)
        old = io.open(t, encoding='utf-8').read() if os.path.exists(t) else None
        want = new if pat is None else (re.sub(pat, new, old, count=1, flags=re.M) if old is not None else None)
        if want is not None and old != want:
            stale.append(os.path.relpath(t, ROOT))
            if not check:
                os.makedirs(os.path.dirname(t), exist_ok=True)
                io.open(t, 'w', encoding='utf-8', newline='\n').write(want)
    src = os.path.join(ROOT, 'tests', 'golden')
    for g in GOLDEN:
        dst = os.path.join(ROOT, *g)
        for f in sorted(os.listdir(src)) if os.path.isdir(src) else []:
            a, b = os.path.join(src, f), os.path.join(dst, f)
            if not os.path.exists(b) or open(a, 'rb').read() != open(b, 'rb').read():
                stale.append(os.path.relpath(b, ROOT))
                if not check:
                    os.makedirs(dst, exist_ok=True)
                    shutil.copyfile(a, b)
    if check and stale:
        print('out of date: ' + ', '.join(stale) + '\nrun: python3 tools/build_api.py')
        sys.exit(1)
    print(('checked' if check else 'wrote') + ' %d files, %d bytes each bundle' % (len(targets), len(js.encode('utf-8'))) + ('' if check else '; updated: ' + (', '.join(stale) or 'nothing')))


if __name__ == '__main__':
    main()
