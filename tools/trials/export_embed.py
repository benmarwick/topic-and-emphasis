#!/usr/bin/env python3
"""Make an embedding model's ONNX files for the page when its publisher gives none, and check them against the model itself
(docs/embedding-fair-trial-plan.md).

    python3 tools/trials/export_embed.py --model MongoDB/mdbr-leaf-mt --name mdbr-leaf-mt

It exports the model's token vectors to ONNX at full precision (onnx/model.onnx) with torch.onnx, cuts a copy to 8 bits with
onnxruntime's dynamic quantization (onnx/model_quantized.onnx), as the page's own files are cut, and, if onnxconverter_common is
installed, a 16-bit copy (onnx/model_fp16.onnx). The files go to model/trial/NAME with the model's config, tokenizer and
sentence-transformers files. The check: 24 sentences are embedded by the model in PyTorch and by each ONNX file in onnxruntime,
pooled as the model's own 1_Pooling/config.json says, and compared. A full-precision file whose vectors differ from PyTorch's
(cosine below 0.9999 on any sentence) is a faulty export, and the model is not to be read. The record goes to
docs/trials/fair-embed/export-NAME.json.
"""
import argparse, io, json, os, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap = argparse.ArgumentParser(); ap.add_argument('--model', required=True); ap.add_argument('--name', required=True); ap.add_argument('--opset', type=int, default=17)
a = ap.parse_args()

import numpy as np, torch, onnxruntime as ort
from huggingface_hub import snapshot_download
from transformers import AutoModel, AutoTokenizer

src = snapshot_download(a.model, allow_patterns=['*.json', '*.txt', '*.md', '1_Pooling/*', '*.safetensors', '*.bin'])
out = os.path.join(ROOT, 'model', 'trial', a.name); os.makedirs(os.path.join(out, 'onnx'), exist_ok=True)
for f in ('config.json', 'tokenizer.json', 'tokenizer_config.json', 'special_tokens_map.json', 'vocab.txt', 'README.md', 'modules.json', 'config_sentence_transformers.json'):
    if os.path.exists(os.path.join(src, f)): shutil.copy(os.path.join(src, f), os.path.join(out, f))
if os.path.isdir(os.path.join(src, '1_Pooling')): shutil.copytree(os.path.join(src, '1_Pooling'), os.path.join(out, '1_Pooling'), dirs_exist_ok=True)
P = json.load(open(os.path.join(src, '1_Pooling', 'config.json'))) if os.path.exists(os.path.join(src, '1_Pooling', 'config.json')) else {'pooling_mode_mean_tokens': True}
pool = 'cls' if P.get('pooling_mode_cls_token') else 'mean'

tok = AutoTokenizer.from_pretrained(src); model = AutoModel.from_pretrained(src).eval()
enc = tok(['A short sentence.', 'Another one, a little longer.'], return_tensors='pt', padding=True)
names = [k for k in ('input_ids', 'attention_mask', 'token_type_ids') if k in enc]
dyn = {k: {0: 'batch', 1: 'sequence'} for k in names}; dyn['last_hidden_state'] = {0: 'batch', 1: 'sequence'}
class Wrap(torch.nn.Module):
    def __init__(s, m): super().__init__(); s.m = m
    def forward(s, *x): return s.m(**dict(zip(names, x))).last_hidden_state
torch.onnx.export(Wrap(model), tuple(enc[k] for k in names), os.path.join(out, 'onnx', 'model.onnx'), input_names=names, output_names=['last_hidden_state'], dynamic_axes=dyn, opset_version=a.opset, dynamo=False)
from onnxruntime.quantization import quantize_dynamic, QuantType
quantize_dynamic(os.path.join(out, 'onnx', 'model.onnx'), os.path.join(out, 'onnx', 'model_quantized.onnx'), weight_type=QuantType.QUInt8)
fp16 = False
try:
    import onnx
    from onnxconverter_common import float16
    onnx.save(float16.convert_float_to_float16(onnx.load(os.path.join(out, 'onnx', 'model.onnx')), keep_io_types=True), os.path.join(out, 'onnx', 'model_fp16.onnx')); fp16 = True
except ImportError: pass

S = ['The council lifted its rent cap in January.', 'Tenants moved more often after the change.', 'Glaciers retreat each spring.', 'Rent caps keep tenants in their homes.',
     'The trees lowered the temperature of the streets.', 'Saplings often died before their third year.', 'The study followed the same streets for two years.', 'Volunteers planted a third of the new trees.'] * 3
def pooled(h, m):
    if pool == 'cls': v = h[:, 0]
    else: v = (h * m[..., None]).sum(1) / m.sum(1, keepdims=True)
    return v / np.linalg.norm(v, axis=1, keepdims=True)
e = tok(S, return_tensors='np', padding=True)
with torch.no_grad(): ref = pooled(model(**{k: torch.tensor(e[k]) for k in names}).last_hidden_state.numpy(), e['attention_mask'])
rec = {'note': 'A run of tools/trials/export_embed.py (docs/embedding-fair-trial-plan.md).', 'model': a.model, 'name': a.name, 'pooling': pool, 'files_checked': {}}
for f in ('model.onnx', 'model_quantized.onnx', 'model_fp16.onnx'):
    p = os.path.join(out, 'onnx', f)
    if not os.path.exists(p): rec['files_checked'][f] = 'not made'; continue
    s = ort.InferenceSession(p, providers=['CPUExecutionProvider']); got = pooled(s.run(None, {k: e[k] for k in names})[0], e['attention_mask'])
    c = (got * ref).sum(1); rec['files_checked'][f] = {'megabytes': round(os.path.getsize(p) / 1e6, 1), 'lowest_cosine_with_pytorch': round(float(c.min()), 5)}
rec['export_sound'] = rec['files_checked']['model.onnx']['lowest_cosine_with_pytorch'] >= 0.9999
os.makedirs(os.path.join(ROOT, 'docs', 'trials', 'fair-embed'), exist_ok=True)
p = os.path.join(ROOT, 'docs', 'trials', 'fair-embed', 'export-%s.json' % a.name); json.dump(rec, io.open(p, 'w', encoding='utf-8'), indent=1); print(json.dumps(rec, indent=1)); print('wrote', os.path.relpath(p, ROOT))
if not rec['export_sound']: sys.exit('the full-precision file does not give the vectors of the model in PyTorch: the export is at fault, and the model is not to be read')
