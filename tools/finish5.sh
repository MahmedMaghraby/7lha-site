#!/bin/bash
cd /workspace/app || exit 1
for i in $(seq 1 33); do
  if grep -q "\[build\] Complete!" /tmp/build.log 2>/dev/null; then break; fi
  sleep 3
done
if ! grep -q "\[build\] Complete!" /tmp/build.log; then echo "BUILD NOT DONE"; exit 1; fi
tail -2 /tmp/build.log
python3 - <<'PY'
import json, os, shutil, glob
qs = json.load(open('/workspace/load-out/questions.json'))
need = {os.path.basename(q['image']) for q in qs if q.get('image')}
pub = 'public/figures'
have = {os.path.basename(p) for p in glob.glob(pub + '/*.webp')}
for name in sorted(need - have):
    src = os.path.join('/workspace/banks', name)
    if os.path.exists(src):
        shutil.copyfile(src, os.path.join(pub, name))
have = {os.path.basename(p) for p in glob.glob(pub + '/*.webp')}
print('figures referenced', len(need), '| public', len(have), '| missing', len(need - have))
PY
mkdir -p dist/figures
cp -n public/figures/*.webp dist/figures/ 2>/dev/null
echo "dist figures $(ls dist/figures/*.webp 2>/dev/null | wc -l)"
rm -f /downloads/halha-dist.zip
(cd dist && zip -q -9 -r /downloads/halha-dist.zip .)
echo "dist zip $(du -h /downloads/halha-dist.zip | cut -f1)"
