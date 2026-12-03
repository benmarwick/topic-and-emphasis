#!/usr/bin/env python3
"""Make an entailment model's files for the page, and check them against the model itself (docs/entailment-ettin-plan.md,
gate 2).

    python3 tools/trials/export_nli.py --model dleemiller/finecat-nli-v2-xs --name finecat-nli-v2-xs
    python3 tools/trials/export_nli.py --model dleemiller/EttinX-nli-xs --name EttinX-nli-xs
    python3 tools/trials/export_nli.py --model dleemiller/EttinX-nli-xxs --name EttinX-nli-xxs --onnx-from onnx-community/EttinX-nli-xxs-ONNX

Without --onnx-from it exports the model to ONNX (onnx/model.onnx, full precision) with torch.onnx, then cuts a copy to 8
bits with onnxruntime's dynamic quantization (onnx/model_quantized.onnx), as the page's own files are cut. With --onnx-from
it downloads a published browser copy instead and exports nothing. Either way the files go to model/trial/NAME, which git
ignores, with the model's config and tokenizer, laid out as Transformers.js reads them.

The check: the model in PyTorch, and each ONNX file in onnxruntime, read trial 2's 24 paragraphs and 24 long sections
(tools/trials/cases.json), and their verdicts are compared. A full-precision file that disagrees with PyTorch on any input
is a faulty export and is not to be judged. The 8-bit file may disagree; how often is recorded, since that is the cut to 8
bits and not the export. It also records the labels the config names, and the window the config and tokenizer give.

The labels are taken from the model's config. When they are generic (LABEL_0 ...), --labels gives them in order, from the
model's card, and they are written into the exported config: the page reads the first three letters of each.
The record goes to docs/trials/export-NAME.json.
"""
import argparse, io, json, os, shutil, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap = argparse.ArgumentParser()
ap.add_argument('--model', required=True); ap.add_argument('--name', required=True)
ap.add_argument('--onnx-from', default='', help='a published ONNX copy to download in place of exporting')
ap.add_argument('--labels', default='', help='the labels in order, with commas, when the config gives generic ones')
ap.add_argument('--opset', type=int, default=17)
a = ap.parse_args()

import numpy as np, torch
from transformers import AutoConfig, AutoModelForSequenceClassification, AutoTokenizer
import onnxruntime as ort

out = os.path.join(ROOT, 'model', 'trial', a.name); os.makedirs(os.path.join(out, 'onnx'), exist_ok=True)
cfg = AutoConfig.from_pretrained(a.model)
labels = [cfg.id2label[i] for i in range(cfg.num_labels)]
if a.labels:
    given = [x.strip() for x in a.labels.split(',')]
    if len(given) != cfg.num_labels: sys.exit('--labels gives %d labels and the model has %d' % (len(given), cfg.num_labels))
    if not all(l.upper().startswith('LABEL_') for l in labels) and [l.lower() for l in labels] != [g.lower() for g in given]:
        sys.exit('the config already names its labels %s, which differ from --labels' % labels)
    labels = given
if sorted(l[:3].lower() for l in labels) != ['con', 'ent', 'neu']: sys.exit('the labels %s are not entailment, neutral and contradiction; give them with --labels' % labels)
cfg.id2label = dict(enumerate(labels)); cfg.label2id = {l: i for i, l in enumerate(labels)}
tok = AutoTokenizer.from_pretrained(a.model)
model = AutoModelForSequenceClassification.from_pretrained(a.model, config=cfg, attn_implementation='eager').eval()
cfg.save_pretrained(out); tok.save_pretrained(out)

t0 = time.time()
if a.onnx_from:
    from huggingface_hub import snapshot_download
    src = snapshot_download(a.onnx_from, allow_patterns=['onnx/model.onnx', 'onnx/model_quantized.onnx'])
    for f in ('model.onnx', 'model_quantized.onnx'):
        if os.path.exists(os.path.join(src, 'onnx', f)): shutil.copy(os.path.join(src, 'onnx', f), os.path.join(out, 'onnx', f))
    how = 'downloaded from ' + a.onnx_from
else:
    enc = tok(['A short premise.'], ['A hypothesis.'], return_tensors='pt')
    names = [k for k in ('input_ids', 'attention_mask', 'token_type_ids') if k in enc]
    dyn = {k: {0: 'batch', 1: 'sequence'} for k in names}; dyn['logits'] = {0: 'batch'}
    torch.onnx.export(model, tuple(enc[k] for k in names), os.path.join(out, 'onnx', 'model.onnx'), input_names=names, output_names=['logits'],
                      dynamic_axes=dyn, opset_version=a.opset, dynamo=False)
    from onnxruntime.quantization import quantize_dynamic, QuantType
    quantize_dynamic(os.path.join(out, 'onnx', 'model.onnx'), os.path.join(out, 'onnx', 'model_quantized.onnx'), weight_type=QuantType.QUInt8)
    how = 'exported with torch.onnx (opset %d) and cut to 8 bits with onnxruntime quantize_dynamic (QUInt8)' % a.opset

# the check, on trial 2's inputs
C = json.load(io.open(os.path.join(ROOT, 'tools', 'trials', 'cases.json'), encoding='utf-8'))
inputs = [(c[k], c['claim']) for c in C['nli'] for k in ('sup', 'con', 'unr')] + [(C['filler'] * 2 + c[k], c['claim']) for c in C['nli'] for k in ('sup', 'con', 'unr')]
def soft(x): e = np.exp(x - x.max(-1, keepdims=True)); return e / e.sum(-1, keepdims=True)
with torch.no_grad():
    P = np.stack([soft(model(**tok(p, h, return_tensors='pt')).logits[0].numpy()) for p, h in inputs])
rec = {'note': 'A run of tools/trials/export_nli.py (docs/entailment-ettin-plan.md, gate 2).', 'model': a.model, 'name': a.name, 'files': how, 'labels': labels,
       'max_position_embeddings': getattr(cfg, 'max_position_embeddings', None), 'tokenizer_model_max_length': tok.model_max_length,
       'inputs': len(inputs), 'tokens_longest_input': max(len(tok(p, h)['input_ids']) for p, h in inputs), 'seconds': round(time.time() - t0, 1), 'files_checked': {}}
for f in ('model.onnx', 'model_quantized.onnx'):
    path = os.path.join(out, 'onnx', f)
    if not os.path.exists(path): rec['files_checked'][f] = 'missing'; continue
    s = ort.InferenceSession(path, providers=['CPUExecutionProvider']); want = [i.name for i in s.get_inputs()]
    Q = np.stack([soft(s.run(None, {k: v for k, v in tok(p, h, return_tensors='np').items() if k in want})[0][0]) for p, h in inputs])
    agree = int((Q.argmax(-1) == P.argmax(-1)).sum())
    rec['files_checked'][f] = {'megabytes': round(os.path.getsize(path) / 1e6, 1), 'verdicts_as_pytorch': agree, 'of': len(inputs), 'largest_probability_difference': round(float(np.abs(Q - P).max()), 4)}
full = rec['files_checked'].get('model.onnx')
rec['export_sound'] = isinstance(full, dict) and full['verdicts_as_pytorch'] == full['of']
print(json.dumps(rec, indent=1))
p = os.path.join(ROOT, 'docs', 'trials', 'export-%s.json' % a.name); json.dump(rec, io.open(p, 'w', encoding='utf-8'), indent=1); print('wrote', os.path.relpath(p, ROOT))
if not rec['export_sound']: sys.exit('the full-precision file does not give the verdicts of the model in PyTorch: the export is at fault, and the model is not to be judged')
