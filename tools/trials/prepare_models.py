#!/usr/bin/env python3
"""What had to be done to two models before the page's library could read them, and how the scores of the five prompts of
trial 7 were gathered. Each step was first done by hand; this file is the record, and it gives the same files again.

    python tools/trials/prepare_models.py repack --src model/trial/Qwen3-1.7B --dst model/trial/Qwen3-1.7B-ext --file model_q4f16.onnx
    python tools/trials/prepare_models.py export --model model/trial/lettucedect-base-modernbert-en-v1
    python tools/trials/prepare_models.py prompts --dir FOLDER --out docs/trials/results-Qwen3-1.7B-toulmin-dev.json

  repack    Trial 7. Qwen3-1.7B is published for WebGPU as one ONNX file of 1.43 GB, and the page's library (Transformers.js
            3.8.1) aborts while it builds a session from it. This writes the same graph with its weights in a data file
            beside it, which is how the library reads large models, and says so in the model's config.json. No weight is
            changed. Needs the onnx package.
  export    Trial 6. LettuceDetect is published as PyTorch weights. This writes onnx/model.onnx (full precision),
            onnx/model_fp16.onnx (16 bits) and onnx/model_quantized.onnx (8 bits) into the model's folder, and then reads
            the 48 restatements of the trial with each file and with PyTorch, to count how often they give the same flag.
            Needs torch, transformers, onnx and onnxruntime, which the lettucedetect package brings, apart from the last two.
  prompts   Trial 7. Gathers the results files of `label_trial.py toulmin --split dev --variant NAME`, one for each of the
            five prompts, into one summary without the rows. They are in FOLDER as toulmin-dev-NAME.json.
"""
import argparse, io, json, os, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap = argparse.ArgumentParser()
ap.add_argument('step', choices=['repack', 'export', 'prompts'])
ap.add_argument('--src', default=''); ap.add_argument('--dst', default=''); ap.add_argument('--file', default='model_q4f16.onnx')
ap.add_argument('--model', default=''); ap.add_argument('--to', default='', help='export: write the ONNX files here in place of the onnx folder of the model')
ap.add_argument('--dir', default=''); ap.add_argument('--out', default='')
a = ap.parse_args()

if a.step == 'repack':
    import onnx
    os.makedirs(os.path.join(a.dst, 'onnx'), exist_ok=True)
    for f in ('generation_config.json', 'tokenizer.json', 'tokenizer_config.json'): shutil.copy(os.path.join(a.src, f), os.path.join(a.dst, f))
    out = os.path.join(a.dst, 'onnx', a.file)
    for f in (out, out + '_data'):
        if os.path.exists(f): os.remove(f)
    onnx.save(onnx.load(os.path.join(a.src, 'onnx', a.file)), out, save_as_external_data=True, all_tensors_to_one_file=True, location=a.file + '_data', size_threshold=1024)
    c = json.load(io.open(os.path.join(a.src, 'config.json'), encoding='utf-8')); c.setdefault('transformers.js_config', {}).setdefault('use_external_data_format', {})[a.file] = 1
    json.dump(c, io.open(os.path.join(a.dst, 'config.json'), 'w', encoding='utf-8'), indent=2)
    print('graph', os.path.getsize(out), 'bytes; data', os.path.getsize(out + '_data'), 'bytes')

if a.step == 'export':
    import numpy as np, onnx, torch, onnxruntime as ort
    from onnxruntime.quantization import quantize_dynamic, QuantType
    from onnxruntime.transformers.float16 import convert_float_to_float16
    from transformers import AutoModelForTokenClassification, AutoTokenizer
    O = a.to or os.path.join(a.model, 'onnx'); os.makedirs(O, exist_ok=True)
    tok = AutoTokenizer.from_pretrained(a.model); model = AutoModelForTokenClassification.from_pretrained(a.model).eval()
    class Logits(torch.nn.Module):
        def __init__(self, m): super().__init__(); self.m = m
        def forward(self, input_ids, attention_mask): return self.m(input_ids=input_ids, attention_mask=attention_mask).logits
    e = tok('Summarize the following text:\npassage 1: A short source.\noutput:', 'A short answer.', return_tensors='pt'); ax = {0: 'batch', 1: 'sequence'}
    torch.onnx.export(Logits(model), (e['input_ids'], e['attention_mask']), os.path.join(O, 'model.onnx'), input_names=['input_ids', 'attention_mask'], output_names=['logits'],
                      dynamic_axes={'input_ids': ax, 'attention_mask': ax, 'logits': ax}, opset_version=17, dynamo=False)
    quantize_dynamic(os.path.join(O, 'model.onnx'), os.path.join(O, 'model_quantized.onnx'), per_channel=True, reduce_range=True, weight_type=QuantType.QUInt8)
    onnx.save(convert_float_to_float16(onnx.load(os.path.join(O, 'model.onnx')), keep_io_types=True, disable_shape_infer=True), os.path.join(O, 'model_fp16.onnx'))
    # the 48 restatements of trial 6, built as the lettucedetect package builds them when there is no question
    C = json.load(io.open(os.path.join(ROOT, 'tools', 'trials', 'cases.json'), encoding='utf-8'))
    sets = [(c['sup'], c['con'], c['sup']) for c in C['nli']] + [(c['con'], c['sup'], c['con']) for c in C['nli']] + [(c['sup'], r['changed'], r['faithful']) for c, r in zip(C['nli'], C['restate'])]
    pairs = [('Summarize the following text:\npassage 1: %s\noutput:' % src, ans) for src, ch, fa in sets for ans in (ch, fa)]
    def flag(L, n, ans): start = n - len(tok(ans, add_special_tokens=False)['input_ids']) - 1; return bool((L[0, start:-1].argmax(-1) == 1).any())
    ref = []
    for p, ans in pairs:
        e = tok(p, ans, return_tensors='pt')
        with torch.no_grad(): L = model(**e).logits.numpy()
        ref.append((L, flag(L, e['input_ids'].shape[1], ans)))
    for f in ('model.onnx', 'model_fp16.onnx', 'model_quantized.onnx'):
        s = ort.InferenceSession(os.path.join(O, f), providers=['CPUExecutionProvider']); same = 0; far = 0.0
        for (p, ans), (L, fr) in zip(pairs, ref):
            e = tok(p, ans, return_tensors='np'); G = s.run(None, {'input_ids': e['input_ids'], 'attention_mask': e['attention_mask']})[0]
            same += flag(G, e['input_ids'].shape[1], ans) == fr; far = max(far, float(np.abs(G - L).max()))
        print(f, os.path.getsize(os.path.join(O, f)), 'bytes; the flag PyTorch gives on', same, 'of', len(pairs), 'restatements; largest difference in a logit', round(far, 3))

if a.step == 'prompts':
    out = {'note': 'Choosing a prompt for trial 7, from tools/trials/label_trial.py toulmin --split dev, gathered by tools/trials/prepare_models.py prompts. Five variants were scored on the same 159 passages, '
                   '40 of each label where the essays had them, from 49 of the first 150 essays of the PERSUADE 2.0 training file in a seeded order. The variant with the highest macro-F1 was then run once '
                   'on the test essays. Guessing gives .25.', 'variants': {}}
    for v in ('local', 'essay', 'examples', 'asked', 'begun'):
        R = json.load(io.open(os.path.join(a.dir, 'toulmin-dev-%s.json' % v), encoding='utf-8'))
        out['variants'][v] = {k: R[k] for k in ('items', 'essays', 'accuracy', 'macro_f1', 'by_label', 'said_for_each_gold_label', 'first_choice_was_a_label', 'tokens_in_a_prompt', 'system_prompt')}
        out['variants'][v]['answer_begun_with'] = R.get('answer_begun_with', ''); out['variants'][v]['seconds_each_item_median'] = R['seconds']['each_item_median']
    out['chosen'] = max(out['variants'], key=lambda v: out['variants'][v]['macro_f1'])
    json.dump(out, io.open(a.out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False); print('chosen:', out['chosen'], {v: x['macro_f1'] for v, x in out['variants'].items()})
