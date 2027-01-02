#!/bin/bash
cd /workspace || exit 1
rm -rf /tmp/chen /tmp/sten
unzip -o -q /downloads/chemistry-figures-e1db6bbe.zip -d /tmp/chen
unzip -o -q /downloads/statistics-figures-c962c175.zip -d /tmp/sten
find /tmp/chen -name '*.webp' -exec cp {} banks/ \;
find /tmp/sten -name '*.webp' -exec cp {} banks/ \;
cp /downloads/figures_chemistry-mapping-e12fee82.csv maps/figures_chemistry-mapping-a8e9a49e.csv
cp /downloads/figures_statistics-mapping-7194c8b3.csv maps/figures_statistics-mapping.csv
cd app || exit 1
python3 tools/load-supabase.py 2>&1 | grep -E "chemistry_en|statistics |TOTAL|figures ref"
python3 tools/post-supabase.py --reset --key-file /home/sandbox/.vault/supabase-service-role-250ba7/password 2>&1 | tail -2
rm -f /home/sandbox/.vault/supabase-service-role-250ba7/password
rmdir /home/sandbox/.vault/supabase-service-role-250ba7 2>/dev/null
echo key-gone
SUPABASE_URL='https://ylsxufyurxyfojgwywbg.supabase.co' SUPABASE_ANON_KEY="$(cat /workspace/anon.key)" node tools/fetch-content.mjs 2>&1 | tail -1
cp /workspace/load-out/held-back.json content/held-back.json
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
print('referenced', len(need), 'public', len(have), 'missing', len(need - have))
PY
# only the files that were not in the snapshot zip already
rm -rf /tmp/newfigs && mkdir -p /tmp/newfigs
find public/figures -name '*.webp' -newer /downloads/halha-figures.zip -exec cp {} /tmp/newfigs/ \;
ls /tmp/newfigs | wc -l
rm -f /downloads/halha-figures-batch.zip
(cd /tmp/newfigs && zip -q -9 /downloads/halha-figures-batch.zip *.webp)
echo "batch $(unzip -l /downloads/halha-figures-batch.zip | tail -1 | awk '{print $2}') files"
