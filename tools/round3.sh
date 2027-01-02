#!/bin/bash
cd /workspace || exit 1
echo "=== build error"
grep -m3 -B2 -A6 -i "error" /tmp/build.log | head -40
echo "=== new archives"
rm -rf /tmp/c31 /tmp/c8 /tmp/p6
unzip -o -q /downloads/chemistry-figures-ad66e83b.zip -d /tmp/c31
unzip -o -q /downloads/chem_model8_2026-8afebffc.zip -d /tmp/c8
unzip -o -q /downloads/physics-model6-figures-1727581b.zip -d /tmp/p6
echo "c31 $(find /tmp/c31 -name '*.webp' | wc -l)  c8 $(find /tmp/c8 -name '*.webp' | wc -l)  p6 $(find /tmp/p6 -name '*.webp' | wc -l)"
cp /downloads/figures_chemistry-mapping-a4a01f55.csv maps/figures_chemistry-mapping-a8e9a49e.csv
cp /downloads/mapping-983544d0.csv maps/figures_chem_model8-mapping.csv
cp /downloads/figures_physics_model6-mapping-296d0e2c.csv maps/figures_physics_model6-mapping.csv
cp /tmp/c31/*.webp banks/ 2>/dev/null
cp /tmp/c8/*.webp banks/ 2>/dev/null
find /tmp/c8 -name '*.webp' -exec cp {} banks/ \;
find /tmp/p6 -name '*.webp' -exec cp {} banks/ \;
echo "=== marks fields present in banks?"
python3 - <<'PY'
import json, glob, os, collections
keys = collections.Counter()
for p in glob.glob('/workspace/banks/*.json'):
    try: rows = json.load(open(p))
    except Exception: continue
    if not isinstance(rows, list): continue
    for r in rows:
        if str(r.get('type')).strip() in ('مقالي', 'essay'):
            keys.update(r.keys())
print('essay row fields:', sorted(k for k in keys if 'mark' in k.lower() or 'درج' in k or 'score' in k.lower()))
print('all essay keys:', sorted(keys))
PY
