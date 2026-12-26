#!/bin/bash
cd /workspace || exit 1
cp /tmp/c30/*.webp banks/
cp /tmp/c7/chem_model7_2026/*.webp banks/
cp /downloads/figures_chemistry-mapping-b4fb3fbd.csv maps/figures_chemistry-mapping-a8e9a49e.csv
cp /downloads/mapping-4dea279f.csv maps/figures_chem_model7-mapping.csv
ls maps/
cd app || exit 1
python3 - <<'PY'
p = 'tools/load-supabase.py'
s = open(p, encoding='utf-8').read()
s = s.replace("CROP_NEEDS_REDO = {'chem_model2_2026-27'}", "CROP_NEEDS_REDO = set()")
s = s.replace("""                          'chem_model2_2026-10'}""", "}")
open(p, 'w', encoding='utf-8').write(s)
print('unheld 27 and 10')
PY
python3 tools/load-supabase.py 2>&1 | tail -18
