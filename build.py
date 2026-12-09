#!/usr/bin/env python3
"""Build Topic & Stress from the pieces in src/.

    python3 build.py                 writes index.html, a complete page that runs on its own
    python3 build.py --fragment F    also writes F, the same page without the outer
                                     <html>, <head> and <body> tags, for hosts that add their own
"""
import argparse, io, json, os, re

ROOT = os.path.dirname(os.path.abspath(__file__))


def read(name):
    with io.open(os.path.join(ROOT, 'src', name), encoding='utf-8') as f:
        return f.read()


def fragment():
    head, body, engine, ui = read('head.html'), fill(read('body.html')), read('engine.js'), read('ui.js')
    ngsl = ' '.join(read('ngsl.txt').split())
    nawl = ' '.join(read('nawl.txt').split())
    lists = ('\n/* Word lists: New General Service List 1.2 and New Academic Word List 1.2, '
             'by C. Browne, B. Culligan and J. Phillips, newgeneralservicelist.com. '
             'Licensed CC BY-SA 4.0. */\n'
             'const NGSL_RAW="' + ngsl + '";\nconst NAWL_RAW="' + nawl + '";'
             '\n/* Familiar words of the New Dale-Chall formula (Chall & Dale 1995), as listed in '
             'github.com/words/dale-chall (MIT). Style words from the excess-vocabulary list of '
             'Kobak et al. (2025), github.com/berenslab/llm-excess-vocab (MIT). */\n'
             'const DALE_RAW="' + ' '.join(read('dalechall.txt').split()) + '";\n'
             'const EXCESS_RAW="' + ' '.join(read('excess.txt').split()) + '";'
             '\n/* Syllable counts for words the spelling rule gets wrong, from the CMU Pronouncing '
             'Dictionary, Copyright (C) 1993-2015 Carnegie Mellon University, BSD 2-clause licence. '
             'General science jargon: Plaven-Sigray et al. (2017), github.com/wiheto/readabilityinscience (MIT). */\n'
             'const SYL_RAW="' + read('syllables.txt').strip() + '";\n'
             'const JARGON_RAW="' + ' '.join(read('jargon.txt').split()) + '";'
             '\n/* The Academic Keyword List: Paquot, M. (2010). Academic Vocabulary in Learner Writing. Continuum, 56-58. '
             'Licensed CC BY 4.0, uclouvain.be/en/research-institutes/ilc/cecl/the-academic-keyword-list-akl. '
             'Hedges, weasels, fillers and buzzwords: github.com/words (MIT), Copyright (c) Titus Wormer. */\n'
             'const AKL_RAW="' + read('akl.txt').strip() + '";\n'
             'const WLISTS_RAW="' + read('wordlists.txt').strip() + '";')
    # how each count tracks judged reading ease (tests/validation), shown in the Guide
    vpath = os.path.join(ROOT, 'tests', 'validation', 'results.json')
    valid = 'null'
    if os.path.exists(vpath):
        with io.open(vpath, encoding='utf-8') as f:
            valid = json.dumps(json.load(f), ensure_ascii=False, separators=(',', ':'))
    vendor = ('\n<script>\n/*! Rough Notation 0.5.1 with the parts of Rough.js 4.6.6 it uses, (c) Preet Shihn, MIT licence, '
              'github.com/rough-stuff/rough-notation. Bundled and minified; see lib/README.md. */\n' +
              read(os.path.join('vendor', 'rough-notation.min.js')).strip() +
              '\n/*! canvas-confetti 1.9.4, (c) Kiril Vatev, ISC licence, github.com/catdad/canvas-confetti. '
              'Bundled and minified; see lib/README.md. */\n' +
              read(os.path.join('vendor', 'confetti.min.js')).strip() + '\n</script>')
    return (head + body + vendor + '\n<script>\n/*ENGINE-START*/' + lists + engine +
            '/*ENGINE-END*/\nconst VALID=' + valid + ';\nconst APP=' + app_meta() + ';\nconst GSHOTS=' + guide_shots() + ';\nconst RANGES=' + ranges() + ';\n' + ui + '</script>\n')


def ranges():
    """Where a count sits in two published tables (tools/make_ranges.py): percentiles only, no text."""
    p = os.path.join(ROOT, 'data', 'norms', 'ranges.json')
    if not os.path.exists(p):
        return 'null'
    with io.open(p, encoding='utf-8') as f:
        return json.dumps(json.load(f), ensure_ascii=False, separators=(',', ':'))


def guide_shots():
    """The screenshots that the Guide shows for pictures its example cannot draw (tools/make_guide_shots.py)."""
    p = os.path.join(ROOT, 'data', 'guide', 'shots.json')
    if not os.path.exists(p):
        return '[]'
    with io.open(p, encoding='utf-8') as f:
        return json.dumps(json.load(f), ensure_ascii=False, separators=(',', ':'))


# The files the browser fetches when each optional part is switched on. A size is the sum of its files, in MB of a
# million bytes. The lists for the processor were read from the page's own requests (tools/fetched_files.py prints
# them again). The list for the graphics processor follows from the code, which asks for the half-precision file there.
_MINI, _NLI, _LIB = 'model/all-MiniLM-L6-v2/', 'model/nli-deberta-v3-xsmall/', 'model/lib-next/'
FETCHED = {
    'meanMb': [_MINI + f for f in ('config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/model_quantized.onnx')],
    'meanGpuMb': [_MINI + f for f in ('config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/model_fp16.onnx')],
    'runtimeMb': [_LIB + f for f in ('transformers.min.js', 'ort-wasm-simd-threaded.jsep.mjs', 'ort-wasm-simd-threaded.jsep.wasm')],
    'nliMb': [_NLI + f for f in ('config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/model_quantized.onnx')],
}
# Harper: every script and the program file in its folder. This is the folder's content and was not read from the page's requests.
HARPER_DIR = 'lib/harper/dist'


def figures():
    """Every figure the page states about itself and its data, counted from the files. Nothing here is typed by hand.

    The page reads them through fig() and figN(), src/body.html asks for one with {{fig:key}}, and
    tools/sync_figures.js checks the README and mcp/guide.json against them. A file that is missing stops the build,
    because a figure of nought would be wrong.
    """
    def need(*rel):
        fp = os.path.join(ROOT, *rel)
        if not os.path.exists(fp):
            raise SystemExit('build.py cannot count a figure: ' + os.path.join(*rel) + ' is missing')
        return fp
    def jload(*rel):
        with io.open(need(*rel), encoding='utf-8') as f:
            return json.load(f)
    def rows(*rel):
        return sum(1 for l in io.open(need(*rel), encoding='utf-8') if l.strip() and not l.startswith('#'))
    v = d = ''
    for line in io.open(need('CITATION.cff'), encoding='utf-8'):
        if line.startswith('version:'):
            v = line.split(':', 1)[1].strip().strip('"')
        elif line.startswith('date-released:'):
            d = line.split(':', 1)[1].strip().strip('"')
    phr, awl, afl = jload('data', 'phrases', 'academic-phrases.json'), jload('data', 'lists', 'awl.json'), jload('data', 'lists', 'afl.json')
    md, pw = jload('data', 'lists', 'metadiscourse_hyland2005.json'), jload('data', 'lists', 'plain_words.json')
    F = {
        'v': v, 'date': d,
        'ngsl': len(read('ngsl.txt').split()),
        'nawl': len(read('nawl.txt').split()),
        'syl': len(read('syllables.txt').split()),
        'phr': sum(len(c['items']) for c in phr['cats']),
        'phrCats': len(phr['cats']),
        'awl': sum(len(x) for x in awl['sublists'].values()),
        'afl': len(afl['formulas']),
        'md': sum(len(x) for g in ('interactive', 'interactional') for x in md.get(g, {}).values()),
        'mdKinds': sum(len(md.get(g, {})) for g in ('interactive', 'interactional')),
        'plain': len(pw['simple']),
        'hidden': len(pw['hidden']),
        'conn': len(jload('data', 'lists', 'connectives_en_dimlex.json')['items']),
        'shell': len(jload('data', 'lists', 'shell_nouns.json')['items']),
        'brill': rows('data', 'pos', 'brill-lexicon.txt'),
        'vad': rows('data', 'norms', 'vad_Warriner_et_al_2013.tsv') - 1,
        'mwe': rows('data', 'norms', 'mwe_concreteness_Muraki_et_al_2022.tsv') - 1,
        'passages': jload('tests', 'validation', 'results.json')['passages'],
    }
    for k, files in FETCHED.items():
        F[k] = round(sum(os.path.getsize(need(*f.split('/'))) for f in files) / 1e6)
    # The size of each optional file that src/ui.js names, so that the page can state it from the path its loader fetches
    # (figSize()). Only the files the page names are measured: a file that merely sits in a data folder is not.
    ui = read('ui.js')
    named = set(re.findall(r"'((?:data|lib)/[A-Za-z0-9_./-]+\.[a-z]+)'", ui))
    m = re.search(r"NORMF=\{([^}]*)\}", ui)
    named |= {'data/norms/' + f for f in re.findall(r":'([^']+)'", m.group(1))} if m else set()
    F['sizes'] = {f: os.path.getsize(os.path.join(ROOT, *f.split('/'))) for f in sorted(named) if os.path.isfile(os.path.join(ROOT, *f.split('/')))}
    hd = need(*HARPER_DIR.split('/'))
    F['harperMb'] = round(sum(os.path.getsize(os.path.join(hd, f)) for f in os.listdir(hd) if f.endswith(('.js', '.wasm'))) / 1e6)
    return F


def app_meta():
    """The figures as the page reads them (const APP)."""
    return json.dumps(figures(), separators=(',', ':'))


def fill(html):
    """Write each figure that src/body.html asks for as {{fig:key}}: a plain number, with commas from 1,000.

    A figure below ten is written as a word in prose (numWord() in src/ui.js), so the markup may not ask for one here.
    """
    F = figures()
    def sub(m):
        k = m.group(1)
        if k not in F or not isinstance(F[k], int):
            raise SystemExit('src/body.html asks for a figure the build does not count: ' + k)
        if F[k] < 10:
            raise SystemExit('src/body.html asks for ' + k + ', which is below ten and is written as a word: state it from src/ui.js with figN()')
        return format(F[k], ',')
    return re.sub(r'\{\{fig:([A-Za-z0-9]+)\}\}', sub, html)


# What a bare page needs that an embedding host would otherwise supply.
SHELL_HEAD = ('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
              '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
              '<style>:root{color-scheme:light;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)}'
              'body{margin:0;font:14px system-ui,-apple-system,"Segoe UI",sans-serif}'
              'img{max-width:100%}[hidden]{display:none!important}</style>\n')


def standalone(frag):
    cut = frag.index('</style>') + len('</style>')
    return SHELL_HEAD + frag[:cut] + '\n</head>\n<body>\n' + frag[cut:].lstrip('\n') + '</body>\n</html>\n'


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--fragment', metavar='FILE', help='also write the page without its outer tags')
    args = ap.parse_args()
    frag = fragment()
    with io.open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(standalone(frag))
    print('built index.html')
    if args.fragment:
        with io.open(args.fragment, 'w', encoding='utf-8', newline='\n') as f:
            f.write(frag)
        print('built', args.fragment)


if __name__ == '__main__':
    main()
