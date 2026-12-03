#!/usr/bin/env python3
"""The far-rebuttal flag of trial 13 on the third set of diagrams (tools/trials/toulmin_stage1_cases_3.json), before
it enters the page as an observation (docs/toulmin-feedback-plan.md, the author's decision of 2 December 2026).

    python3 tools/trials/toulmin_far_set3.py --out docs/trials/results-toulmin-stage2-blind-set3.json

toulmin_stage2_blind.py is frozen: its sha256 is in toulmin_stage2_marks.json, and it may not change now that the lines
of set 1 are fixed. So this does not change it. It loads that runner unchanged, points its second set at the third set's
file, and runs it with the formulas, lines and marks frozen for trial 13. The marks are shares, so they scale to the
size of the set. Only the far-rebuttal counts (idea 3) bear on this decision; the others are reported as the runner
gives them. The results file is then marked as the third set, with a note saying how it was run.
"""
import argparse, importlib.util, io, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
ap = argparse.ArgumentParser(); ap.add_argument('--out', required=True); a = ap.parse_args()
spec = importlib.util.spec_from_file_location('toulmin_stage2_blind', os.path.join(HERE, 'toulmin_stage2_blind.py'))
B = importlib.util.module_from_spec(spec); spec.loader.exec_module(B)
B.SETS['2'] = os.path.join('tools', 'trials', 'toulmin_stage1_cases_3.json')
sys.argv = [os.path.join(HERE, 'toulmin_stage2_blind.py'), 'run', '--set', '2', '--out', a.out]
B.main()
R = json.load(io.open(a.out, encoding='utf-8'))
R['set'] = '3'
R['note_of_this_run'] = ('The third set, tools/trials/toulmin_stage1_cases_3.json, run by tools/trials/toulmin_far_set3.py through the frozen runner '
                         'toulmin_stage2_blind.py, unchanged, with its second set pointed at the third set\'s file. Where the runner says "set 2" or '
                         '"chosen on set 1 and frozen", it means this set and the lines frozen for trial 13. Only idea 3, the far rebuttal, decides here.')
json.dump(R, io.open(a.out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False); print('marked', a.out, 'as the third set')
