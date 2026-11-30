#!/usr/bin/env python3
"""Stage 2 Toulmin trial on the shipped all-MiniLM-L6-v2 encoder (45.30 MB fp16 and 22.97 MB q8).

Tests the three Stage 2 jobs of docs/toulmin-feedback-plan.md inside the real page
(Transformers.js on WebAssembly, 1 thread, batched in eights as meanEmbed reads it):
  1. Warrant bridge similarity: does the warrant connect both grounds and claim,
     separating a zero-stem-overlap paraphrased bridge from grounds-only, claim-only,
     and unrelated rules (plus reporting the inverted-bridge diagnostic trap)?
  2. Unchosen sentences nearest the grounds: do the 2 planted unchosen grounds
     (written without digits or citations so Stage 1 misses them) surface in the top 2
     of the 6 unchosen non-claim sentences?
  3. Rebuttal far from the claim: does cosine closeness flag unrelated and same-field
     adjacent-drift rebuttals without flagging zero-stem-overlap paraphrased rebuttals?

Usage:
  python3 tools/trials/toulmin_stage2_trial.py --set tuning \
      --out docs/trials/results-toulmin-stage2-all-MiniLM-L6-v2-tuning.json
  python3 tools/trials/toulmin_stage2_trial.py --set heldout \
      --from-tuning docs/trials/results-toulmin-stage2-all-MiniLM-L6-v2-tuning.json \
      --out docs/trials/results-toulmin-stage2-all-MiniLM-L6-v2.json
"""
import argparse, hashlib, http.server, io, json, math, os, socketserver, threading, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HONEST_WARRANTS = ['bridge_paraphrase', 'grounds_only', 'claim_only', 'unrelated']
ALL_WARRANTS = ['bridge_paraphrase', 'bridge_lexical', 'grounds_only', 'claim_only', 'unrelated', 'inverted_bridge']
REBUT_KINDS = ['on_topic_paraphrase', 'on_topic_lexical', 'adjacent_drift', 'unrelated']


def cos(u, v):
    return sum(x * y for x, y in zip(u, v))


def vmean(vs):
    out = [sum(col) for col in zip(*vs)]
    q = math.sqrt(sum(x * x for x in out)) or 1.0
    return [x / q for x in out]


def partial_cos(s_ab, s_ac, s_bc):
    den = math.sqrt(max(1e-12, (1.0 - s_ac * s_ac) * (1.0 - s_bc * s_bc)))
    return (s_ab - s_ac * s_bc) / den


def widest_midpoint(grid, scores):
    top = max(scores)
    runs = []
    i = 0
    while i < len(grid):
        if scores[i] == top:
            j = i
            while j + 1 < len(grid) and scores[j + 1] == top:
                j += 1
            runs.append((i, j))
            i = j + 1
        else:
            i += 1
    lo, hi = max(runs, key=lambda r: (r[1] - r[0], -r[0]))
    return grid[(lo + hi) // 2], [grid[lo], grid[hi]], top


def score_warrant_metrics(sg, sc, sgc):
    p_wg = partial_cos(sg, sc, sgc)
    p_wc = partial_cos(sc, sg, sgc)
    return {
        'sg': round(sg, 4),
        'sc': round(sc, 4),
        'sgc': round(sgc, 4),
        'min_cos': round(min(sg, sc), 4),
        'gap': round(abs(sg - sc), 4),
        'balanced_min_05': round(min(sg, sc) - 0.5 * abs(sg - sc), 4),
        'partial_wg_given_c': round(p_wg, 4),
        'partial_wc_given_g': round(p_wc, 4),
        'min_partial': round(min(p_wg, p_wc), 4),
    }


def eval_formula_accept(m, spec):
    name = spec['formula']
    if name == 'min_cos':
        return m['min_cos'] >= spec['tau']
    if name == 'balanced_min':
        return m['min_cos'] >= spec['tau'] and m['gap'] <= spec['max_gap']
    if name == 'partial_cos':
        return m['min_cos'] >= spec['tau_floor'] and m['min_partial'] >= spec['gamma']
    raise ValueError(name)


def rank_score(m, formula_name):
    if formula_name == 'min_cos':
        return m['min_cos']
    if formula_name == 'balanced_min':
        return m['balanced_min_05']
    if formula_name == 'partial_cos':
        return m['min_partial']
    raise ValueError(formula_name)


def tune_on_cases(case_rows):
    # 1. Compare the three continuous ranking metrics on how often bridge_paraphrase beats grounds_only, claim_only, unrelated
    rank_hits = {}
    for fname in ('min_cos', 'balanced_min', 'partial_cos'):
        hits = 0
        for row in case_rows:
            bp = rank_score(row['warrants']['bridge_paraphrase'], fname)
            others = [rank_score(row['warrants'][k], fname) for k in ('grounds_only', 'claim_only', 'unrelated')]
            if bp > max(others):
                hits += 1
        rank_hits[fname] = hits

    # 2. Tune thresholded decision rule for each family on tuning cases only:
    #    net = 2 * bridge_paraphrase_ok + bridge_lexical_ok - 2 * (grounds_only_fp + claim_only_fp) - 4 * unrelated_fp
    candidates = {}

    # Family A: min_cos >= tau
    taus = [round(0.01 * k, 2) for k in range(10, 91)]
    sc_a = []
    for t in taus:
        sp = {'formula': 'min_cos', 'tau': t}
        bp = sum(eval_formula_accept(r['warrants']['bridge_paraphrase'], sp) for r in case_rows)
        bl = sum(eval_formula_accept(r['warrants']['bridge_lexical'], sp) for r in case_rows)
        go = sum(eval_formula_accept(r['warrants']['grounds_only'], sp) for r in case_rows)
        co = sum(eval_formula_accept(r['warrants']['claim_only'], sp) for r in case_rows)
        un = sum(eval_formula_accept(r['warrants']['unrelated'], sp) for r in case_rows)
        sc_a.append(2 * bp + bl - 2 * (go + co) - 4 * un)
    t_best, t_tie, net_a = widest_midpoint(taus, sc_a)
    candidates['min_cos'] = {'formula': 'min_cos', 'tau': t_best, 'tie_range': t_tie, 'tuning_net': net_a, 'tuning_rank_hits_of_8': rank_hits['min_cos']}

    # Family B: min_cos >= tau and gap <= max_gap
    grid_b = [(round(0.01 * t, 2), round(0.02 * g, 2)) for t in range(15, 89) for g in range(2, 21)]
    sc_b = []
    for t, g in grid_b:
        sp = {'formula': 'balanced_min', 'tau': t, 'max_gap': g}
        bp = sum(eval_formula_accept(r['warrants']['bridge_paraphrase'], sp) for r in case_rows)
        bl = sum(eval_formula_accept(r['warrants']['bridge_lexical'], sp) for r in case_rows)
        go = sum(eval_formula_accept(r['warrants']['grounds_only'], sp) for r in case_rows)
        co = sum(eval_formula_accept(r['warrants']['claim_only'], sp) for r in case_rows)
        un = sum(eval_formula_accept(r['warrants']['unrelated'], sp) for r in case_rows)
        sc_b.append(2 * bp + bl - 2 * (go + co) - 4 * un)
    top_b = max(sc_b)
    best_b_pairs = [grid_b[i] for i, v in enumerate(sc_b) if v == top_b]
    mid_b = best_b_pairs[len(best_b_pairs) // 2]
    candidates['balanced_min'] = {'formula': 'balanced_min', 'tau': mid_b[0], 'max_gap': mid_b[1], 'tying_pairs_count': len(best_b_pairs), 'tuning_net': top_b, 'tuning_rank_hits_of_8': rank_hits['balanced_min']}

    # Family C: min_cos >= tau_floor and min_partial >= gamma
    grid_c = [(round(0.02 * t, 2), round(0.02 * g, 2)) for t in range(8, 45) for g in range(-2, 31)]
    sc_c = []
    for t, g in grid_c:
        sp = {'formula': 'partial_cos', 'tau_floor': t, 'gamma': g}
        bp = sum(eval_formula_accept(r['warrants']['bridge_paraphrase'], sp) for r in case_rows)
        bl = sum(eval_formula_accept(r['warrants']['bridge_lexical'], sp) for r in case_rows)
        go = sum(eval_formula_accept(r['warrants']['grounds_only'], sp) for r in case_rows)
        co = sum(eval_formula_accept(r['warrants']['claim_only'], sp) for r in case_rows)
        un = sum(eval_formula_accept(r['warrants']['unrelated'], sp) for r in case_rows)
        sc_c.append(2 * bp + bl - 2 * (go + co) - 4 * un)
    top_c = max(sc_c)
    best_c_pairs = [grid_c[i] for i, v in enumerate(sc_c) if v == top_c]
    mid_c = best_c_pairs[len(best_c_pairs) // 2]
    candidates['partial_cos'] = {'formula': 'partial_cos', 'tau_floor': mid_c[0], 'gamma': mid_c[1], 'tying_pairs_count': len(best_c_pairs), 'tuning_net': top_c, 'tuning_rank_hits_of_8': rank_hits['partial_cos']}

    # Pick winning family on tuning: highest (tuning_rank_hits_of_8, tuning_net), preferring simpler formula on exact tie
    priority = {'min_cos': 3, 'balanced_min': 2, 'partial_cos': 1}
    winner_name = max(('min_cos', 'balanced_min', 'partial_cos'), key=lambda k: (candidates[k]['tuning_rank_hits_of_8'], candidates[k]['tuning_net'], priority[k]))

    # 3. Tune rebuttal-far threshold tau_rebut (flag if cos(R, C) < tau_rebut):
    #    maximize (2 * unrelated_flagged + adjacent_drift_flagged - 2 * on_topic_paraphrase_fp - 2 * on_topic_lexical_fp)
    r_taus = [round(0.01 * k, 2) for k in range(5, 86)]
    sc_r = []
    for t in r_taus:
        un_f = sum(r['rebuttals']['unrelated']['cos_claim'] < t for r in case_rows)
        ad_f = sum(r['rebuttals']['adjacent_drift']['cos_claim'] < t for r in case_rows)
        op_fp = sum(r['rebuttals']['on_topic_paraphrase']['cos_claim'] < t for r in case_rows)
        ol_fp = sum(r['rebuttals']['on_topic_lexical']['cos_claim'] < t for r in case_rows)
        sc_r.append(2 * un_f + ad_f - 2 * op_fp - 2 * ol_fp)
    rt_best, rt_tie, net_r = widest_midpoint(r_taus, sc_r)

    return {
        'chosen_warrant_formula': candidates[winner_name],
        'all_warrant_candidates': candidates,
        'chosen_rebuttal_threshold': {'tau_rebut': rt_best, 'tie_range': rt_tie, 'tuning_net': net_r},
    }


def summarize_cases(case_rows, tuned, pass_marks=None):
    w_spec = tuned['chosen_warrant_formula']
    fname = w_spec['formula']
    tau_r = tuned['chosen_rebuttal_threshold']['tau_rebut']
    n = len(case_rows)

    rank_first_4 = sum(
        rank_score(r['warrants']['bridge_paraphrase'], fname) > max(rank_score(r['warrants'][k], fname) for k in ('grounds_only', 'claim_only', 'unrelated'))
        for r in case_rows
    )
    rank_first_min_cos = sum(
        r['warrants']['bridge_paraphrase']['min_cos'] > max(r['warrants'][k]['min_cos'] for k in ('grounds_only', 'claim_only', 'unrelated'))
        for r in case_rows
    )
    rank_first_partial = sum(
        r['warrants']['bridge_paraphrase']['min_partial'] > max(r['warrants'][k]['min_partial'] for k in ('grounds_only', 'claim_only', 'unrelated'))
        for r in case_rows
    )
    accepted = {k: sum(eval_formula_accept(r['warrants'][k], w_spec) for r in case_rows) for k in ALL_WARRANTS}
    secondary_warrant = {
        fn: {
            'spec_from_tuning': sp,
            'accepted_of_' + str(n): {k: sum(eval_formula_accept(r['warrants'][k], sp) for r in case_rows) for k in ALL_WARRANTS},
        }
        for fn, sp in tuned['all_warrant_candidates'].items()
    }
    mean_min_cos = {k: round(sum(r['warrants'][k]['min_cos'] for r in case_rows) / n, 3) for k in ALL_WARRANTS}
    mean_min_partial = {k: round(sum(r['warrants'][k]['min_partial'] for r in case_rows) / n, 3) for k in ALL_WARRANTS}

    # Task 2: unchosen grounds
    by_g_at_least_1 = sum(r['unchosen_grounds']['by_grounds']['planted_in_top_2'] >= 1 for r in case_rows)
    by_g_both_2 = sum(r['unchosen_grounds']['by_grounds']['planted_in_top_2'] == 2 for r in case_rows)
    by_g_total = sum(r['unchosen_grounds']['by_grounds']['planted_in_top_2'] for r in case_rows)

    by_c_at_least_1 = sum(r['unchosen_grounds']['by_claim']['planted_in_top_2'] >= 1 for r in case_rows)
    by_c_both_2 = sum(r['unchosen_grounds']['by_claim']['planted_in_top_2'] == 2 for r in case_rows)
    by_c_total = sum(r['unchosen_grounds']['by_claim']['planted_in_top_2'] for r in case_rows)

    by_gc_total = sum(r['unchosen_grounds']['by_grounds_and_claim']['planted_in_top_2'] for r in case_rows)

    # Task 3: rebuttal far
    reb_flagged = {k: sum(r['rebuttals'][k]['cos_claim'] < tau_r for r in case_rows) for k in REBUT_KINDS}
    reb_mean_cos = {k: round(sum(r['rebuttals'][k]['cos_claim'] for r in case_rows) / n, 3) for k in REBUT_KINDS}
    reb_sep_exact = sum(
        min(r['rebuttals']['on_topic_paraphrase']['cos_claim'], r['rebuttals']['on_topic_lexical']['cos_claim']) >
        max(r['rebuttals']['adjacent_drift']['cos_claim'], r['rebuttals']['unrelated']['cos_claim'])
        for r in case_rows
    )

    out = {
        'n_cases': n,
        'warrant_bridge': {
            'formula_used': w_spec,
            'bridge_paraphrase_ranks_first_of_4_honest': rank_first_4,
            'rank_first_by_raw_min_cos': rank_first_min_cos,
            'rank_first_by_partial_cos': rank_first_partial,
            'accepted_of_' + str(n): accepted,
            'mean_min_cos': mean_min_cos,
            'mean_min_partial': mean_min_partial,
            'all_three_tuned_formulas_for_comparison': secondary_warrant,
        },
        'unchosen_grounds': {
            'candidates_per_case': 6,
            'planted_per_case': 2,
            'by_closeness_to_chosen_grounds': {
                'cases_with_at_least_1_in_top_2': by_g_at_least_1,
                'cases_with_both_2_in_top_2': by_g_both_2,
                'planted_in_top_2_of_' + str(2 * n): by_g_total,
            },
            'by_closeness_to_claim': {
                'cases_with_at_least_1_in_top_2': by_c_at_least_1,
                'cases_with_both_2_in_top_2': by_c_both_2,
                'planted_in_top_2_of_' + str(2 * n): by_c_total,
            },
            'by_mean_of_grounds_and_claim': {
                'planted_in_top_2_of_' + str(2 * n): by_gc_total,
            },
        },
        'rebuttal_far': {
            'tau_rebut': tau_r,
            'flagged_far_of_' + str(n): reb_flagged,
            'mean_cos_to_claim': reb_mean_cos,
            'cases_where_both_on_topic_beat_both_off_topic': reb_sep_exact,
        },
    }

    if pass_marks and pass_marks.get('n') == n:
        wm = pass_marks['warrant_bridge']
        um = pass_marks['unchosen_grounds']
        rm = pass_marks['rebuttal_far']
        checks = {
            'warrant_rank_first': rank_first_4 >= wm['bridge_paraphrase_ranks_first_of_4_honest_of_12_at_least'],
            'warrant_paraphrase_recall': accepted['bridge_paraphrase'] >= wm['bridge_paraphrase_accepted_of_12_at_least'],
            'warrant_lexical_recall': accepted['bridge_lexical'] >= wm['bridge_lexical_accepted_of_12_at_least'],
            'warrant_grounds_only_fp': accepted['grounds_only'] <= wm['grounds_only_false_accepted_of_12_at_most'],
            'warrant_claim_only_fp': accepted['claim_only'] <= wm['claim_only_false_accepted_of_12_at_most'],
            'warrant_unrelated_fp': accepted['unrelated'] <= wm['unrelated_false_accepted_of_12_at_most'],
            'unchosen_grounds_at_least_1': by_g_at_least_1 >= um['at_least_one_planted_in_top_2_of_12_at_least'],
            'unchosen_grounds_total': by_g_total >= um['planted_in_top_2_total_of_24_at_least'],
            'rebuttal_unrelated_recall': reb_flagged['unrelated'] >= rm['unrelated_flagged_of_12_at_least'],
            'rebuttal_adjacent_drift_recall': reb_flagged['adjacent_drift'] >= rm['adjacent_drift_flagged_of_12_at_least'],
            'rebuttal_paraphrase_fp': reb_flagged['on_topic_paraphrase'] <= rm['on_topic_paraphrase_false_flagged_of_12_at_most'],
            'rebuttal_lexical_fp': reb_flagged['on_topic_lexical'] <= rm['on_topic_lexical_false_flagged_of_12_at_most'],
        }
        out['verdict'] = {
            'checks': checks,
            'warrant_bridge_passes': all(checks[k] for k in ('warrant_rank_first', 'warrant_paraphrase_recall', 'warrant_lexical_recall', 'warrant_grounds_only_fp', 'warrant_claim_only_fp', 'warrant_unrelated_fp')),
            'unchosen_grounds_passes': checks['unchosen_grounds_at_least_1'] and checks['unchosen_grounds_total'],
            'rebuttal_far_passes': all(checks[k] for k in ('rebuttal_unrelated_recall', 'rebuttal_adjacent_drift_recall', 'rebuttal_paraphrase_fp', 'rebuttal_lexical_fp')),
            'all_three_pass': all(checks.values()),
        }
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--model', default='all-MiniLM-L6-v2', help='model path relative to model/, e.g. all-MiniLM-L6-v2 or trial/bge-small-en-v1.5')
    ap.add_argument('--pooling', default='mean', choices=['mean', 'cls'])
    ap.add_argument('--modes', default='fp16,q8', help='comma-separated modes: fp16, q8, q8_single')
    ap.add_argument('--set', required=True, choices=['tuning', 'heldout'])
    ap.add_argument('--from-tuning', default='', help='tuning JSON file whose chosen formula and thresholds are applied unchanged to heldout')
    ap.add_argument('--out', required=True)
    args = ap.parse_args()

    if args.set == 'heldout' and not args.from_tuning:
        raise SystemExit('--set heldout requires --from-tuning so thresholds are never chosen on heldout')

    modes = [m.strip() for m in args.modes.split(',') if m.strip()]
    data = json.load(io.open(os.path.join(ROOT, 'tools', 'trials', 'toulmin_stage2_cases.json'), encoding='utf-8'))
    items = data[args.set]
    tun_prev = json.load(io.open(args.from_tuning, encoding='utf-8')) if args.from_tuning else None

    # Collect unique texts in deterministic order
    texts = []
    seen = set()
    def add_t(s):
        k = ' '.join(s.split()).strip()
        if k not in seen:
            seen.add(k)
            texts.append(k)
        return k

    for it in items:
        add_t(it['claim'])
        for g in it['grounds']:
            add_t(g)
        for w in it['warrants'].values():
            add_t(w)
        for pg in it['draft_extra']['planted_grounds']:
            add_t(pg)
        add_t(it['draft_extra']['background'])
        add_t(it['draft_extra']['method_admin'])
        add_t(it['draft_extra']['implication'])
        for r in it['rebuttals'].values():
            add_t(r)

    # Model metadata & SHA-256
    onnx_dir = os.path.join(ROOT, 'model', args.model, 'onnx')
    file_for_dt = {'fp16': 'model_fp16.onnx', 'q8': 'model_quantized.onnx', 'fp32': 'model.onnx'}
    model_meta = {}
    for mode in modes:
        dt = mode.split('_')[0]
        fn = file_for_dt[dt]
        p = os.path.join(onnx_dir, fn)
        h = hashlib.sha256(open(p, 'rb').read()).hexdigest()
        model_meta[mode] = {
            'name': os.path.basename(args.model),
            'dtype': dt,
            'pooling': args.pooling,
            'batching': 'one_at_a_time' if mode.endswith('_single') else 'batches_of_8',
            'file': fn,
            'bytes': os.path.getsize(p),
            'mb': round(os.path.getsize(p) / 1e6, 2),
            'sha256': h,
        }

    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def translate_path(self, path):
            rel = path.split('?', 1)[0].split('#', 1)[0].lstrip('/')
            return os.path.join(ROOT, rel)
        def log_message(self, *a):
            pass

    results_by_dtype = {}
    with socketserver.TCPServer(('127.0.0.1', 0), QuietHandler) as httpd:
        port = httpd.server_address[1]
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox'])
            pg = b.new_page()
            pg.goto(f'http://127.0.0.1:{port}/index.html', wait_until='networkidle')

            for mode in modes:
                dt = mode.split('_')[0]
                single = mode.endswith('_single')
                t0 = time.time()
                vecs_list = pg.evaluate(
                    """async ([modelName, dt, pool, single, texts]) => {
                        const T = await meanLib();
                        const rawPipe = await T.pipeline('feature-extraction', modelName, {dtype: dt, device: 'wasm'});
                        if (single) {
                            MEAN.pipe = async (t) => {
                                const ts = Array.isArray(t) ? t : [t], rows = [];
                                for (const x of ts) rows.push(Array.from((await rawPipe(x, {pooling: pool, normalize: true})).data));
                                const d = rows[0].length, data = new Float32Array(rows.length * d);
                                rows.forEach((r, i) => data.set(r, i * d));
                                return new T.Tensor('float32', data, [rows.length, d]);
                            };
                        } else {
                            MEAN.pipe = (t, o) => rawPipe(t, Object.assign({}, o, {pooling: pool, normalize: true}));
                        }
                        MEAN.vec.clear();
                        await meanEmbed(texts.map(mkey));
                        return texts.map(t => Array.from(MEAN.vec.get(mkey(t))));
                    }""",
                    [args.model, dt, args.pooling, single, texts],
                )
                elapsed = round(time.time() - t0, 2)
                V = {t: v for t, v in zip(texts, vecs_list)}

                case_rows = []
                for it in items:
                    vc = V[' '.join(it['claim'].split()).strip()]
                    vgs = [V[' '.join(g.split()).strip()] for g in it['grounds']]
                    vg_mean = vmean(vgs)
                    sgc = cos(vg_mean, vc)

                    w_out = {}
                    for wk in ALL_WARRANTS:
                        vw = V[' '.join(it['warrants'][wk].split()).strip()]
                        sg = cos(vw, vg_mean)
                        sc = cos(vw, vc)
                        m = score_warrant_metrics(sg, sc, sgc)
                        m['sg_max_single'] = round(max(cos(vw, x) for x in vgs), 4)
                        w_out[wk] = m

                    # Task 2: unchosen candidates in the draft (chosen ground is grounds[0] -> vgs[0])
                    vg_chosen = vgs[0]
                    vgc_mid = vmean([vg_chosen, vc])
                    pool = [
                        ('planted_1', it['draft_extra']['planted_grounds'][0], True),
                        ('planted_2', it['draft_extra']['planted_grounds'][1], True),
                        ('background', it['draft_extra']['background'], False),
                        ('method_admin', it['draft_extra']['method_admin'], False),
                        ('rebuttal', it['rebuttals']['on_topic_lexical'], False),
                        ('implication', it['draft_extra']['implication'], False),
                    ]
                    def rank_pool(ref_v):
                        scored = sorted(
                            ((cos(V[' '.join(txt.split()).strip()], ref_v), tag, is_pl) for tag, txt, is_pl in pool),
                            reverse=True,
                        )
                        return {
                            'top_2': [tag for _, tag, _ in scored[:2]],
                            'planted_in_top_2': sum(1 for _, _, is_pl in scored[:2] if is_pl),
                            'scores': {tag: round(sc_val, 4) for sc_val, tag, _ in scored},
                        }

                    ug_out = {
                        'by_grounds': rank_pool(vg_chosen),
                        'by_claim': rank_pool(vc),
                        'by_grounds_and_claim': rank_pool(vgc_mid),
                    }

                    # Task 3: rebuttals against claim
                    r_out = {}
                    for rk in REBUT_KINDS:
                        vr = V[' '.join(it['rebuttals'][rk].split()).strip()]
                        r_out[rk] = {
                            'cos_claim': round(cos(vr, vc), 4),
                            'cos_grounds': round(cos(vr, vg_mean), 4),
                        }

                    case_rows.append({
                        'id': it['id'],
                        'field': it['field'],
                        'cos_grounds_claim': round(sgc, 4),
                        'warrants': w_out,
                        'unchosen_grounds': ug_out,
                        'rebuttals': r_out,
                    })

                tuned = tune_on_cases(case_rows) if args.set == 'tuning' else tun_prev['by_dtype'][mode]['tuned']
                summary = summarize_cases(case_rows, tuned, data['pass_marks'] if args.set == 'heldout' else None)
                results_by_dtype[mode] = {
                    'model': model_meta[mode],
                    'seconds_for_' + str(len(texts)) + '_sentences': elapsed,
                    'tuned': tuned,
                    'summary': summary,
                    'cases': case_rows,
                }
            b.close()
        httpd.shutdown()

    payload = {
        'note': f'Stage 2 Toulmin trial on {os.path.basename(args.model)} (pooling={args.pooling}, modes={",".join(modes)}), run in index.html on WebAssembly.',
        'model': args.model,
        'pooling': args.pooling,
        'set': args.set,
        'unique_sentences_embedded': len(texts),
        'pass_marks': data['pass_marks'],
        'by_dtype': results_by_dtype,
    }
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    json.dump(payload, io.open(args.out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    for mode in modes:
        print(f'=== {args.set.upper()} · {os.path.basename(args.model)} · {mode} ({model_meta[mode]["mb"]} MB) ===')
        print(json.dumps(results_by_dtype[mode]['summary'], indent=2))


if __name__ == '__main__':
    main()
