#!/bin/bash
cd /workspace || exit 1
rm -rf /tmp/c30 /tmp/c7
unzip -o -q /downloads/chemistry-figures-54a2a290.zip -d /tmp/c30
unzip -o -q /downloads/chem_model7_2026-a4a99bbb.zip -d /tmp/c7
echo "30of77 files: $(ls /tmp/c30/*.webp 2>/dev/null | wc -l) / sub $(ls /tmp/c30/chem_model7_2026/*.webp 2>/dev/null | wc -l)"
find /tmp/c30 -name '*.webp' | head -3
find /tmp/c7 -name '*.webp' | head -3
echo "--- mapping rows"; wc -l /downloads/figures_chemistry-mapping-b4fb3fbd.csv /downloads/mapping-4dea279f.csv
python3 - <<'PY'
import json
for f, qs in (('chem_model2_2026', (10, 27)), ('chem_model4_2026', (9, 23, 33, 34, 41))):
    rows = json.load(open('/workspace/banks/%s.json' % f))
    for r in rows:
        if r.get('question_no') in qs:
            print(f, r.get('question_no'), 'flagged=', r.get('flagged'), '|', str(r.get('flag_reason'))[:70])
PY
