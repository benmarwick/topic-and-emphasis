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
# single files copied as they are: (source, copy)
FILES = [(('data', 'norms', 'ranges.json'), ('r', 'topicemphasis', 'inst', 'extdata', 'ranges.json'))]
GOLDEN = [('r', 'topicemphasis', 'tests', 'testthat', 'golden'), ('r', 'ggtopicemphasis', 'tests', 'testthat', 'golden'), ('python', 'tests', 'golden')]


def expand_properties(js):
    """Write \\p{L}, \\p{N}, \\p{Lu}, \\p{M} and \\p{Extended_Pictographic} out as code point ranges.

    The V8 engine inside R's V8 package is built without the Unicode property tables, and refuses such a pattern.
    The ranges are in api/unicode-ranges.json, so the bundle does not depend on the Unicode version of whatever builds it.
    A pattern inside a string (new RegExp("...")) has its backslashes doubled, and keeps them doubled.
    Inside a character class the ranges go in bare; elsewhere they get brackets of their own.
    """
    R = json.loads(read('api', 'unicode-ranges.json'))['ranges']

    def ranges(prop, bs):
        cp = lambda c: bs + ('u%04X' % c if c <= 0xFFFF else 'u{%X}' % c)
        return ''.join(cp(a) if a == b else cp(a) + '-' + cp(b) for a, b in R[prop])

    def in_class(i):
        # the nearest unescaped bracket before i, on the same line: "[" means we are inside a class
        j, start = i - 1, js.rfind('\n', 0, i)
        while j > start:
            c = js[j]
            if c in '[]':
                k, n = j - 1, 0
                while k >= 0 and js[k] == '\\':
                    n += 1; k -= 1
                if n % 2 == 0 or (n % 4 == 0):      # not escaped (a doubled backslash in a string is one in the pattern)
                    return c == '['
                if n % 4 == 2:                       # "\\[" in a string: an escaped bracket in the pattern
                    j = k; continue
            j -= 1
        return False

    out, last = [], 0
    for m in re.finditer(r'(\\\\|\\)p\{(L|Lu|N|M|Extended_Pictographic)\}', js):
        bs = m.group(1); body = ranges(m.group(2), bs)
        out.append(js[last:m.start()]); out.append(body if in_class(m.start()) else '[' + body + ']'); last = m.end()
    out.append(js[last:])
    res = ''.join(out)
    assert not re.search(r'\\[pP]\{', res), 'a Unicode property escape is left in the bundle'
    return res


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
    return (head + 'var TopicEmphasis=(function(){\n' + lists + '\n' + expand_properties(read('src', 'engine.js')) + '\n' + expand_properties(read('api', 'core.js')).replace(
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
    for a, b in ((os.path.join(ROOT, *x), os.path.join(ROOT, *y)) for x, y in FILES):
        if not os.path.exists(b) or open(a, 'rb').read() != open(b, 'rb').read():
            stale.append(os.path.relpath(b, ROOT))
            if not check:
                os.makedirs(os.path.dirname(b), exist_ok=True)
                shutil.copyfile(a, b)
    if check and stale:
        print('out of date: ' + ', '.join(stale) + '\nrun: python3 tools/build_api.py')
        sys.exit(1)
    print(('checked' if check else 'wrote') + ' %d files, %d bytes each bundle' % (len(targets), len(js.encode('utf-8'))) + ('' if check else '; updated: ' + (', '.join(stale) or 'nothing')))


if __name__ == '__main__':
    main()
