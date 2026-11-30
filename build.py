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
    head, body, engine, ui = read('head.html'), read('body.html'), read('engine.js'), read('ui.js')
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


def app_meta():
    """The version, release date, and dynamic repository counts for the Guide and information box."""
    v = d = ''
    p = os.path.join(ROOT, 'CITATION.cff')
    if os.path.exists(p):
        with io.open(p, encoding='utf-8') as f:
            for line in f:
                if line.startswith('version:'):
                    v = line.split(':', 1)[1].strip().strip('"')
                elif line.startswith('date-released:'):
                    d = line.split(':', 1)[1].strip().strip('"')
    def jload(*rel):
        fp = os.path.join(ROOT, *rel)
        if not os.path.exists(fp):
            return None
        with io.open(fp, encoding='utf-8') as f:
            return json.load(f)
    def fmb(*rel):
        fp = os.path.join(ROOT, *rel)
        return round(os.path.getsize(fp) / 1e6) if os.path.exists(fp) else 0
    phr = jload('data', 'phrases', 'academic-phrases.json') or {'cats': []}
    awl = jload('data', 'lists', 'awl.json') or {'sublists': {}}
    afl = jload('data', 'lists', 'afl.json') or {'formulas': []}
    md = jload('data', 'lists', 'metadiscourse_hyland2005.json') or {}
    pw = jload('data', 'lists', 'plain_words.json') or {'simple': [], 'hidden': []}
    cn = jload('data', 'lists', 'connectives_en_dimlex.json') or {'items': []}
    sh = jload('data', 'lists', 'shell_nouns.json') or {'items': []}
    brill_p = os.path.join(ROOT, 'data', 'pos', 'brill-lexicon.txt')
    brill_n = sum(1 for l in io.open(brill_p, encoding='utf-8') if l.strip() and not l.startswith('#')) if os.path.exists(brill_p) else 0
    vad_p = os.path.join(ROOT, 'data', 'norms', 'vad_Warriner_et_al_2013.tsv')
    vad_n = (sum(1 for l in io.open(vad_p, encoding='utf-8') if l.strip() and not l.startswith('#')) - 1) if os.path.exists(vad_p) else 0
    tdir = os.path.join(ROOT, 'tests')
    tests_n = len([f for f in os.listdir(tdir) if f.endswith('.js')]) if os.path.isdir(tdir) else 0
    mcp_p = os.path.join(ROOT, 'mcp', 'server.js')
    mcp_n = len(re.findall(r"\{\s*name:\s*'[a-z_]+',\s*description:", io.open(mcp_p, encoding='utf-8').read())) if os.path.exists(mcp_p) else 0
    return json.dumps({
        'v': v, 'date': d,
        'tests': tests_n, 'mcp': mcp_n,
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
        'conn': len(cn['items']),
        'shell': len(sh['items']),
        'brill': brill_n,
        'vad': vad_n,
        'meanQ8Mb': fmb('model', 'all-MiniLM-L6-v2', 'onnx', 'model_quantized.onnx'),
        'meanFp16Mb': fmb('model', 'all-MiniLM-L6-v2', 'onnx', 'model_fp16.onnx'),
        'nliMb': fmb('model', 'nli-deberta-v3-xsmall', 'onnx', 'model_quantized.onnx'),
    }, separators=(',', ':'))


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
    with io.open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(standalone(frag))
    print('built index.html')
    if args.fragment:
        with io.open(args.fragment, 'w', encoding='utf-8') as f:
            f.write(frag)
        print('built', args.fragment)


if __name__ == '__main__':
    main()
