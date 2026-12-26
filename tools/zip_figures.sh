#!/bin/bash
cd /workspace/app || exit 1
python3 - <<'PY'
import json, os, shutil, glob
qs = json.load(open('/workspace/load-out/questions.json'))
need = {os.path.basename(q['image']) for q in qs if q.get('image')}
pub = 'public/figures'
have = {os.path.basename(p) for p in glob.glob(pub + '/*.webp')}
copied = 0
for name in sorted(need - have):
    src = os.path.join('/workspace/banks', name)
    if os.path.exists(src):
        shutil.copyfile(src, os.path.join(pub, name)); copied += 1
have = {os.path.basename(p) for p in glob.glob(pub + '/*.webp')}
print('referenced', len(need), 'public', len(have), 'copied', copied, 'missing', len(need - have))
for n in ('chem_model9_2026-13.webp', 'chem_model9_2026-37.webp'):
    p = os.path.join(pub, n)
    print(n, os.path.exists(p), os.path.getsize(p) if os.path.exists(p) else '')
PY
rm -f /downloads/halha-figures.zip
(cd public/figures && zip -q -9 /downloads/halha-figures.zip *.webp)
echo "FILES $(unzip -l /downloads/halha-figures.zip | tail -1 | awk '{print $2}')"
echo "BYTES $(ls -l /downloads/halha-figures.zip | awk '{print $5}')"
