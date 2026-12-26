#!/bin/bash
cd /workspace/app || exit 1
for i in $(seq 1 34); do
  if grep -q "\[build\] Complete!" /tmp/build.log 2>/dev/null; then break; fi
  sleep 3
done
tail -2 /tmp/build.log
if ! grep -q "\[build\] Complete!" /tmp/build.log; then echo "BUILD NOT DONE"; exit 1; fi

# every referenced figure must exist in public/figures and in dist/figures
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
print('figures referenced', len(need), '| public now', len(have), '| copied now', copied, '| still missing', len(need - have))
for n in ('chem_model9_2026-13.webp', 'chem_model9_2026-37.webp'):
    p = os.path.join(pub, n)
    print(n, 'exists' if os.path.exists(p) else 'MISSING', (os.path.getsize(p) if os.path.exists(p) else ''))
PY

mkdir -p dist/figures
cp -n public/figures/*.webp dist/figures/ 2>/dev/null
echo "dist figures: $(ls dist/figures/*.webp 2>/dev/null | wc -l)"

rm -f /downloads/halha-figures.zip
(cd public/figures && zip -q -9 /downloads/halha-figures.zip *.webp)
echo "figures zip: $(ls -l /downloads/halha-figures.zip | awk '{print $5}') bytes, $(unzip -l /downloads/halha-figures.zip | tail -1 | awk '{print $2}') files"

rm -f /downloads/halha-dist.zip
(cd dist && zip -q -9 -r /downloads/halha-dist.zip .)
echo "dist zip: $(du -h /downloads/halha-dist.zip | cut -f1)"
