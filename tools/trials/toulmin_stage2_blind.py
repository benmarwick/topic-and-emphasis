#!/usr/bin/env python3
"""Stage 2 of docs/toulmin-feedback-plan.md on diagrams written without sight of any code.

The earlier run (toulmin_stage2_trial.py) chose its formulas on 8 constructed cases and read 12 more. The same
person wrote those cases and the formulas. This runner takes the formulas as that run froze them and applies them
to the diagrams of trial 11 (set 1) and to a second set written to the same brief (set 2). Each sentence is
embedded inside the built page, as meanEmbed reads it, by the model the page ships.

    python3 tools/trials/toulmin_stage2_blind.py freeze
    python3 tools/trials/toulmin_stage2_blind.py run --set 1 --out docs/trials/results-toulmin-stage2-blind-set1.json
    python3 tools/trials/toulmin_stage2_blind.py lines --from docs/trials/results-toulmin-stage2-blind-set1.json
    python3 tools/trials/toulmin_stage2_blind.py run --set 2 --out docs/trials/results-toulmin-stage2-blind-set2.json

freeze  writes the sha256 of this file into toulmin_stage2_marks.json. run refuses if the two differ.
run     embeds the sentences and scores them against the marks. It refuses to write over a results file.
        Set 2 is refused until the lines chosen on set 1 are in the marks file.
lines   copies the lines that the set 1 run chose, for ideas 4 and 5, into the marks file. Nothing is chosen after that.

The marks, the groups and the rule for a verdict are in toulmin_stage2_marks.json and were written before any model
was run on these diagrams. The results hold numbers and the ids of the diagrams, and none of their words.
"""
import argparse, datetime, hashlib, http.server, importlib.util, io, json, math, os, re, socketserver, sys, threading, time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
MARKS = os.path.join(HERE, 'toulmin_stage2_marks.json')
SETS = {'1': os.path.join('tools', 'trials', 'toulmin_stage1_cases.json'), '2': os.path.join('tools', 'trials', 'toulmin_stage1_cases_2.json')}
TUNING = os.path.join('docs', 'trials', 'results-toulmin-stage2-all-MiniLM-L6-v2-tuning.json')
FILES = {'q8': 'model_quantized.onnx', 'fp16': 'model_fp16.onnx'}
MODEL = 'all-MiniLM-L6-v2'


def sha(path):
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()


def load(path):
    return json.load(io.open(path, encoding='utf-8'))


def key(s):
    return ' '.join(s.split()).strip()


def at_least(share, n):
    return int(math.ceil(share * n - 1e-9))


def at_most(share, n):
    return int(math.floor(share * n + 1e-9))


def auc(planted, others, planted_is_low):
    """The chance that a planted case scores on its side of one of the others. A tie counts as half."""
    if not planted or not others:
        return None
    w = sum((1.0 if (p < o if planted_is_low else p > o) else 0.5 if p == o else 0.0) for p in planted for o in others)
    return round(w / (len(planted) * len(others)), 3)


def choose_line(planted, others, flag_below, widest_midpoint):
    grid = [round(0.01 * k, 2) for k in range(5, 96)]
    flagged = (lambda v, t: v < t) if flag_below else (lambda v, t: v >= t)
    js = [round(sum(flagged(v, t) for v in planted) / len(planted) - sum(flagged(v, t) for v in others) / len(others), 6) for t in grid]
    line, run, top = widest_midpoint(grid, js)
    return {'line': line, 'run_of_ties': run, 'planted_share_less_other_share': round(top, 3)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('step', choices=['freeze', 'run', 'lines'])
    ap.add_argument('--set', choices=['1', '2'])
    ap.add_argument('--out', default='')
    ap.add_argument('--from', dest='src', default='')
    a = ap.parse_args()
    M = load(MARKS)
    me = sha(os.path.abspath(__file__))

    if a.step == 'freeze':
        if M.get('lines_chosen_on_set_1'):
            sys.exit('The lines of set 1 are already in the marks file. This runner is not to change after that.')
        M['runner_sha256'] = me
        json.dump(M, io.open(MARKS, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
        print('frozen: runner sha256', me)
        return

    if M.get('runner_sha256') != me:
        sys.exit('This runner is not the one named in the marks file. Nothing was run.')

    if a.step == 'lines':
        if M.get('lines_chosen_on_set_1'):
            sys.exit('The marks file already has the lines of set 1. Nothing was changed.')
        R = load(a.src)
        if R.get('set') != '1':
            sys.exit('Lines are chosen on set 1 only.')
        M['lines_chosen_on_set_1'] = {
            'from': os.path.relpath(os.path.abspath(a.src), ROOT), 'results_sha256': sha(a.src),
            'written': datetime.datetime.now().strftime('%Y-%m-%d %H:%M'),
            'by_file': {m: {'4_neighbouring_grounds_below': R['by_file'][m]['idea_4']['line_chosen_here']['line'],
                            '5_restated_rebuttal_at_or_above': R['by_file'][m]['idea_5']['line_chosen_here']['line']} for m in R['by_file']},
        }
        json.dump(M, io.open(MARKS, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
        print(json.dumps(M['lines_chosen_on_set_1'], indent=1))
        return

    # ---- run ----
    if not a.set or not a.out:
        sys.exit('run needs --set and --out')
    if os.path.exists(a.out):
        sys.exit('%s is already there. A set is read once. Nothing was run.' % a.out)
    cases_path = os.path.join(ROOT, SETS[a.set])
    if not os.path.exists(cases_path):
        sys.exit('%s is not there yet. Nothing was run.' % SETS[a.set])
    frozen_lines = M.get('lines_chosen_on_set_1')
    if a.set == '2' and not frozen_lines:
        sys.exit('Set 2 is read only after the lines chosen on set 1 are in the marks file. Nothing was run.')
    if a.set == '1' and frozen_lines:
        sys.exit('The lines of set 1 are already frozen. Set 1 is not run again.')

    spec = importlib.util.spec_from_file_location('toulmin_stage2_trial', os.path.join(HERE, 'toulmin_stage2_trial.py'))
    S2 = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(S2)          # the earlier runner: its formulas are used as they are
    from playwright.sync_api import sync_playwright

    tun = load(os.path.join(ROOT, TUNING))
    FZ = M['frozen_from_the_earlier_tuning_set']
    for m in FILES:                       # the marks file must say what the earlier tuning run chose
        t = tun['by_dtype'][m]['tuned']
        w = {k: v for k, v in t['chosen_warrant_formula'].items() if k in FZ[m]['warrant_bridge']}
        if w != FZ[m]['warrant_bridge'] or t['chosen_rebuttal_threshold']['tau_rebut'] != FZ[m]['rebuttal_far_below']:
            sys.exit('The marks file and the earlier tuning results disagree for %s. Nothing was run.' % m)
    ui = io.open(os.path.join(ROOT, 'src', 'ui.js'), encoding='utf-8').read()
    twice = M['the_page_line_for_saying_the_same_thing']
    if not re.search(r'\bMTWICE=%s\b' % re.escape(str(twice)), ui):
        sys.exit('The page no longer has MTWICE=%s. Nothing was run.' % twice)

    D = load(cases_path)['diagrams']
    n = len(D)
    kinds = M['kinds']
    I = M['ideas']
    other = sorted({d['kind'] for d in D if d['kind'] not in kinds})
    texts, seen = [], set()
    for d in D:
        for s in [d['claim']] + d['grounds'] + d['warrant'] + d['rebuttal']:
            k = key(s)
            if k not in seen:
                seen.add(k)
                texts.append(k)

    page_path = os.path.join(ROOT, 'index.html')
    page_sha = sha(page_path)

    class Quiet(http.server.SimpleHTTPRequestHandler):
        def translate_path(self, path):
            return os.path.join(ROOT, path.split('?', 1)[0].split('#', 1)[0].lstrip('/'))

        def log_message(self, *x):
            pass

    by_file = {}
    with socketserver.TCPServer(('127.0.0.1', 0), Quiet) as httpd:
        port = httpd.server_address[1]
        if port in (8767, 8768):
            sys.exit('The port given is one in use by another trial. Run again.')
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox'])
            pg = b.new_page()
            pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
            for mode in ('q8', 'fp16'):
                t0 = time.time()
                vecs = pg.evaluate(
                    """async ([modelName, dt, texts]) => {
                        const T = await meanLib();
                        const rawPipe = await T.pipeline('feature-extraction', modelName, {dtype: dt, device: 'wasm'});
                        MEAN.pipe = (t, o) => rawPipe(t, Object.assign({}, o, {pooling: 'mean', normalize: true}));
                        MEAN.vec.clear();
                        await meanEmbed(texts.map(mkey));
                        return texts.map(t => Array.from(MEAN.vec.get(mkey(t))));
                    }""",
                    [MODEL, mode, texts],
                )
                secs = round(time.time() - t0, 2)
                V = dict(zip(texts, vecs))
                part = lambda ss: S2.vmean([V[key(s)] for s in ss])
                wspec = FZ[mode]['warrant_bridge']
                far = FZ[mode]['rebuttal_far_below']
                rows = []
                for i, d in enumerate(D):
                    o = D[(i + n // 2) % n]
                    vc, vg, vw, vr = V[key(d['claim'])], part(d['grounds']), part(d['warrant']), part(d['rebuttal'])
                    vw2, vr2 = part(o['warrant']), part(o['rebuttal'])
                    sgc = S2.cos(vg, vc)
                    w = S2.score_warrant_metrics(S2.cos(vw, vg), S2.cos(vw, vc), sgc)
                    w2 = S2.score_warrant_metrics(S2.cos(vw2, vg), S2.cos(vw2, vc), sgc)
                    rc, rc2 = round(S2.cos(vr, vc), 4), round(S2.cos(vr2, vc), 4)
                    rows.append({
                        'id': d['id'], 'kind': d['kind'], 'swapped_with': o['id'],
                        'sentences': {'grounds': len(d['grounds']), 'warrant': len(d['warrant']), 'rebuttal': len(d['rebuttal'])},
                        'grounds_to_claim': round(sgc, 4),
                        'warrant': dict(w, accepted_as_a_bridge=bool(S2.eval_formula_accept(w, wspec))),
                        'swapped_warrant': dict(w2, accepted_as_a_bridge=bool(S2.eval_formula_accept(w2, wspec))),
                        'rebuttal_to_claim': rc, 'rebuttal_flagged_far': bool(rc < far),
                        'swapped_rebuttal_to_claim': rc2, 'swapped_rebuttal_flagged_far': bool(rc2 < far),
                    })
                grp = lambda names: [r for r in rows if r['kind'] in names]
                cnt = lambda rs, f: sum(1 for r in rs if f(r))
                mean = lambda xs: round(sum(xs) / len(xs), 3) if xs else None
                span = lambda xs: [round(min(xs), 3), round(max(xs), 3)] if xs else None

                # idea 1: the bridge
                i1 = I['1_bridge']
                so, pl = grp(i1['sound']), grp(i1['planted'])
                acc = lambda r: r['warrant']['accepted_as_a_bridge']
                k_so, k_pl, k_sw = cnt(so, acc), cnt(pl, acc), cnt(rows, lambda r: r['swapped_warrant']['accepted_as_a_bridge'])
                m1 = i1['marks']
                need_so, max_pl, max_sw = at_least(m1['sound_warrants_accepted_at_least'], len(so)), at_most(m1['planted_rules_about_something_else_accepted_at_most'], len(pl)), at_most(m1['swapped_warrants_accepted_at_most'], n)
                idea1 = {
                    'formula': wspec,
                    'sound_warrants': {'accepted': k_so, 'of': len(so), 'mark_at_least': need_so, 'met': k_so >= need_so},
                    'planted_rules_about_something_else': {'accepted': k_pl, 'of': len(pl), 'mark_at_most': max_pl, 'met': k_pl <= max_pl},
                    'swapped_warrants': {'accepted': k_sw, 'of': n, 'mark_at_most': max_sw, 'met': k_sw <= max_sw},
                    'reported_apart': {k: {'accepted': cnt(grp([k]), acc), 'of': len(grp([k]))} for k in i1['reported_apart']},
                    'mean_of_the_lower_closeness': {'sound': mean([r['warrant']['min_cos'] for r in so]), 'planted': mean([r['warrant']['min_cos'] for r in pl]), 'swapped': mean([r['swapped_warrant']['min_cos'] for r in rows])},
                    'the_other_formulas_of_the_earlier_run_for_comparison': {
                        fn: {'spec': {k: v for k, v in sp.items() if k in ('formula', 'tau', 'max_gap', 'tau_floor', 'gamma')},
                             'sound_accepted': cnt(so, lambda r: S2.eval_formula_accept(r['warrant'], sp)), 'planted_accepted': cnt(pl, lambda r: S2.eval_formula_accept(r['warrant'], sp)),
                             'swapped_accepted': cnt(rows, lambda r: S2.eval_formula_accept(r['swapped_warrant'], sp))}
                        for fn, sp in tun['by_dtype'][mode]['tuned']['all_warrant_candidates'].items()},
                }
                idea1['meets_every_mark_on_this_set'] = all(idea1[k]['met'] for k in ('sound_warrants', 'planted_rules_about_something_else', 'swapped_warrants'))

                # idea 3: a rebuttal far from the claim
                i3 = I['3_rebuttal_far']
                re_, ap_ = grp(i3['real']), grp(i3['reported_apart'])
                k_re, k_rs = cnt(re_, lambda r: r['rebuttal_flagged_far']), cnt(rows, lambda r: r['swapped_rebuttal_flagged_far'])
                m3 = i3['marks']
                max_re, need_rs = at_most(m3['real_rebuttals_flagged_at_most'], len(re_)), at_least(m3['swapped_rebuttals_flagged_at_least'], n)
                idea3 = {
                    'flagged_below': far,
                    'real_rebuttals': {'flagged': k_re, 'of': len(re_), 'mark_at_most': max_re, 'met': k_re <= max_re},
                    'swapped_rebuttals': {'flagged': k_rs, 'of': n, 'mark_at_least': need_rs, 'met': k_rs >= need_rs},
                    'reported_apart': {'rebuttal_restates': {'flagged': cnt(ap_, lambda r: r['rebuttal_flagged_far']), 'of': len(ap_)}},
                    'mean_closeness_to_the_claim': {'real': mean([r['rebuttal_to_claim'] for r in re_]), 'swapped': mean([r['swapped_rebuttal_to_claim'] for r in rows]), 'restatements': mean([r['rebuttal_to_claim'] for r in ap_])},
                    'lowest_and_highest': {'real': span([r['rebuttal_to_claim'] for r in re_]), 'swapped': span([r['swapped_rebuttal_to_claim'] for r in rows])},
                }
                idea3['meets_every_mark_on_this_set'] = idea3['real_rebuttals']['met'] and idea3['swapped_rebuttals']['met']

                # idea 4: grounds on a neighbouring claim
                i4 = I['4_neighbouring_grounds']
                p4, s4 = [r['grounds_to_claim'] for r in grp(i4['planted'])], [r['grounds_to_claim'] for r in grp(i4['sound'])]
                chosen4 = choose_line(p4, s4, True, S2.widest_midpoint) if a.set == '1' else None
                line4 = chosen4['line'] if a.set == '1' else frozen_lines['by_file'][mode]['4_neighbouring_grounds_below']
                k_p4, k_s4 = sum(v < line4 for v in p4), sum(v < line4 for v in s4)
                m4 = i4['marks']
                need_p4, max_s4 = at_least(m4['off_topic_grounds_flagged_at_least'], len(p4)), at_most(m4['sound_grounds_flagged_at_most'], len(s4))
                idea4 = {
                    'line': line4, 'the_line_was': 'chosen on this set' if a.set == '1' else 'chosen on set 1 and frozen',
                    'off_topic_grounds': {'flagged': k_p4, 'of': len(p4), 'mark_at_least': need_p4, 'met': k_p4 >= need_p4},
                    'sound_grounds': {'flagged': k_s4, 'of': len(s4), 'mark_at_most': max_s4, 'met': k_s4 <= max_s4},
                    'mean_closeness_to_the_claim': {'off_topic': mean(p4), 'sound': mean(s4)}, 'lowest_and_highest': {'off_topic': span(p4), 'sound': span(s4)},
                    'chance_an_off_topic_ground_is_further_from_its_claim_than_a_sound_one': auc(p4, s4, True),
                }
                if chosen4:
                    idea4['line_chosen_here'] = chosen4
                idea4['meets_every_mark_on_this_set'] = idea4['off_topic_grounds']['met'] and idea4['sound_grounds']['met']

                # idea 5: a rebuttal that restates the claim
                i5 = I['5_restated_rebuttal']
                p5, s5 = [r['rebuttal_to_claim'] for r in grp(i5['planted'])], [r['rebuttal_to_claim'] for r in grp(i5['real'])]
                m5 = i5['marks']
                need_p5, max_s5 = at_least(m5['restatements_flagged_at_least'], len(p5)), at_most(m5['real_rebuttals_flagged_at_most'], len(s5))
                chosen5 = choose_line(p5, s5, False, S2.widest_midpoint) if a.set == '1' else None
                line5 = chosen5['line'] if a.set == '1' else frozen_lines['by_file'][mode]['5_restated_rebuttal_at_or_above']

                def at(line):
                    kp, ks = sum(v >= line for v in p5), sum(v >= line for v in s5)
                    return {'line': line, 'restatements': {'flagged': kp, 'of': len(p5), 'mark_at_least': need_p5, 'met': kp >= need_p5},
                            'real_rebuttals': {'flagged': ks, 'of': len(s5), 'mark_at_most': max_s5, 'met': ks <= max_s5}, 'meets_every_mark_on_this_set': kp >= need_p5 and ks <= max_s5}
                idea5 = {
                    'a_the_page_line': at(twice),
                    'b_the_line_from_set_1': dict(at(line5), the_line_was='chosen on this set' if a.set == '1' else 'chosen on set 1 and frozen'),
                    'mean_closeness_to_the_claim': {'restatements': mean(p5), 'real': mean(s5)}, 'lowest_and_highest': {'restatements': span(p5), 'real': span(s5)},
                    'chance_a_restatement_is_closer_to_its_claim_than_a_real_rebuttal': auc(p5, s5, False),
                }
                if chosen5:
                    idea5['line_chosen_here'] = chosen5

                f = os.path.join(ROOT, 'model', MODEL, 'onnx', FILES[mode])
                by_file[mode] = {'model': {'name': MODEL, 'file': FILES[mode], 'bytes': os.path.getsize(f), 'sha256': sha(f), 'pooling': 'mean', 'run_on': 'WebAssembly, one thread, in batches of eight'},
                                 'seconds_for_%d_sentences' % len(texts): secs, 'idea_1': idea1, 'idea_3': idea3, 'idea_4': idea4, 'idea_5': idea5, 'rows': rows}
            b.close()
        httpd.shutdown()

    if sha(page_path) != page_sha:
        sys.exit('index.html changed while the trial ran. Nothing was written. Run again.')
    out = {
        'note': 'Stage 2 of docs/toulmin-feedback-plan.md on diagrams written without sight of any code, from tools/trials/toulmin_stage2_blind.py. Numbers and ids, and no words of the diagrams.',
        'set': a.set, 'cases': SETS[a.set].replace(os.sep, '/'), 'diagrams': n,
        'by_kind': {k: sum(1 for d in D if d['kind'] == k) for k in kinds}, 'kinds_not_named_in_the_marks': other,
        'unique_sentences_embedded': len(texts), 'the_file_that_decides': M['the_file_that_decides'],
        'sha256': {'runner': me, 'marks_when_run': sha(MARKS), 'cases': sha(cases_path), 'index.html': page_sha, 'the_earlier_runner': sha(os.path.join(HERE, 'toulmin_stage2_trial.py')), 'the_earlier_tuning_results': sha(os.path.join(ROOT, TUNING))},
        'run': datetime.datetime.now().strftime('%Y-%m-%d %H:%M'),
        'by_file': by_file,
    }
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    json.dump(out, io.open(a.out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    for mode in by_file:
        print('=== set %s · %s ===' % (a.set, FILES[mode]))
        print(json.dumps({k: v for k, v in by_file[mode].items() if k.startswith('idea_')}, indent=1))


if __name__ == '__main__':
    main()
