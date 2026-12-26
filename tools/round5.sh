#!/bin/bash
cd /workspace || exit 1
rm -rf /tmp/st3 /tmp/c9
unzip -o -q /downloads/statistics-figures-d2508228.zip -d /tmp/st3
unzip -o -q /downloads/chem_model9_2026-a9cf22da.zip -d /tmp/c9
find /tmp/st3 -name '*.webp' -exec cp {} banks/ \;
find /tmp/c9 -name '*.webp' -exec cp {} banks/ \;
cp /downloads/figures_statistics-mapping-c2a11ea2.csv maps/figures_statistics-mapping.csv
cp /downloads/mapping-247e13f9.csv maps/figures_chem_model9-mapping.csv
echo "stat files $(ls banks/statistics_model1-*.webp | wc -l) | chem9 files $(ls banks/chem_model9_2026-*.webp | wc -l)"
cd app || exit 1
python3 - <<'PY'
p = 'tools/load-supabase.py'
s = open(p, encoding='utf-8').read()
old = "              | {f'physics_model6_2026-{n}' for n in (4, 6, 9, 10, 11, 12, 18, 22, 23, 24, 25, 26, 27, 28, 29, 30, 44, 45)})"
new = ("              | {f'physics_model6_2026-{n}' for n in (4, 6, 9, 10, 11, 12, 18, 22, 23, 24, 25, 26, 27, 28, 29, 30, 44, 45)}\n"
       "              | {'statistics_model1-15', 'statistics_model1-30', 'math_model2_2026-3'})")
if 'statistics_model1-15' not in s:
    assert old in s
    s = s.replace(old, new)
    open(p, 'w', encoding='utf-8').write(s)
    print('added 3 verified figure-less rows')
PY
python3 tools/load-supabase.py 2>&1 | grep -E "statistics |math |chemistry |TOTAL|figures ref"
python3 - <<'PY'
import json, collections
held = json.load(open('/workspace/load-out/held-back.json'))
c = collections.Counter()
for h in held:
    if h['reason'] in ('الشكل مش مربوط', 'ملف الشكل مش موجود'):
        c[(h['reason'], h['subject'])] += 1
for k, v in sorted(c.items()):
    print('COUNT', k[0], '|', k[1], '|', v)
print('total held', len(held))
PY
python3 tools/post-supabase.py --reset --key-file /home/sandbox/.vault/supabase-service-role-250ba7/password 2>&1 | tail -2
rm -f /home/sandbox/.vault/supabase-service-role-250ba7/password
rmdir /home/sandbox/.vault/supabase-service-role-250ba7 2>/dev/null
echo key-gone
SUPABASE_URL='https://ylsxufyurxyfojgwywbg.supabase.co' SUPABASE_ANON_KEY="$(cat /workspace/anon.key)" node tools/fetch-content.mjs 2>&1 | tail -1
cp /workspace/load-out/held-back.json content/held-back.json
ps -ef | grep "[a]stro" | awk '{print $2}' | xargs -r kill
sleep 1
setsid nohup npm run build > /tmp/build.log 2>&1 < /dev/null &
sleep 1
echo build-launched
