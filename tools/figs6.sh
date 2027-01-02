#!/bin/bash
cd /workspace || exit 1
python3 - <<'PY'
import glob, os, re, shutil
pairs = {
    'chem_model9_2026-37': 'chem_model9_2026-37',
    'chem_model10_2026-9': 'chem_model10_2026-9',
    'chem_model10_2026-12': 'chem_model10_2026-12',
    'chem_model10_2026-22': 'chem_model10_2026-22',
    'chem_model10_2026-30': 'chem_model10_2026-30',
    'chem_model10_2026-32': 'chem_model10_2026-32',
}
for stem in pairs:
    cands = glob.glob(f'/downloads/{stem}-????????.webp')
    if not cands:
        print('none for', stem); continue
    newest = max(cands, key=os.path.getmtime)
    name = stem + '.webp'
    for d in ('/workspace/banks', '/workspace/app/public/figures'):
        shutil.copyfile(newest, os.path.join(d, name))
    print(name, os.path.getsize(newest))
PY
cd app || exit 1
python3 - <<'PY'
import json, os, glob
qs = json.load(open('/workspace/load-out/questions.json'))
need = sorted({os.path.basename(q['image']) for q in qs if q.get('image') and ('chem_model9' in q['image'] or 'chem_model10' in q['image'])})
have = {os.path.basename(p) for p in glob.glob('/workspace/app/public/figures/*.webp')}
print('chem model9/10 rows with a figure:', len(need), '| all present:', all(n in have for n in need))
PY
grep -E "page\(s\) built|Complete!" /tmp/build_check.log | tail -2
