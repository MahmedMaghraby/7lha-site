#!/bin/bash
cd /workspace/app || exit 1
python3 - <<'PY'
import json, os, shutil, glob
qs = json.load(open('/workspace/load-out/questions.json'))
need = {os.path.basename(q['image']) for q in qs if q.get('image')}
pub = 'public/figures'
os.makedirs(pub, exist_ok=True)
have = {os.path.basename(p) for p in glob.glob(pub + '/*.webp')}
missing = sorted(need - have)
copied = 0
for name in missing:
    src = os.path.join('/workspace/banks', name)
    if os.path.exists(src):
        shutil.copyfile(src, os.path.join(pub, name))
        copied += 1
have = {os.path.basename(p) for p in glob.glob(pub + '/*.webp')}
print('referenced', len(need), 'in public', len(have), 'copied now', copied, 'still missing', len(need - have))
if need - have:
    print('MISSING', sorted(need - have)[:10])
print('public figures total', len(have))
PY
rm -f /downloads/halha-figures.zip
cd /workspace/app/public/figures && zip -q -9 /downloads/halha-figures.zip *.webp && cd /workspace/app
ls -l /downloads/halha-figures.zip
unzip -l /downloads/halha-figures.zip | tail -2
