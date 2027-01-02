#!/bin/bash
cd /workspace/app || exit 1
echo "=== build log tail"
tail -6 /tmp/build.log
echo "=== astro running: $(ps -ef | grep -c '[a]stro')"
echo "=== essay mark words in stems"
python3 - <<'PY'
import json, glob, re, collections
n = 0
hits = collections.Counter()
for p in glob.glob('/workspace/banks/*.json'):
    try: rows = json.load(open(p))
    except Exception: continue
    if not isinstance(rows, list): continue
    for r in rows:
        if str(r.get('type')).strip() in ('مقالي', 'essay'):
            n += 1
            t = str(r.get('question_text') or '')
            for m in re.findall(r'\([^)]*درج[^)]*\)|درجت\w*|درجات', t):
                hits[m] += 1
print('essay rows scanned', n, 'with a marks mention', sum(hits.values()), dict(hits.most_common(5)))
PY
python3 - <<'PY'
p = 'tools/load-supabase.py'
s = open(p, encoding='utf-8').read()
s = s.replace("STRICT_MISSING = {'physics_model6_2026'}", "STRICT_MISSING = set()")
old = "              | {f'physics_model9_2026-{n}' for n in (1, 2, 7, 9, 11, 12, 13, 16, 18, 20, 23, 24, 25, 26, 27, 28, 30, 31, 35, 38, 41, 42)})"
new = ("              | {f'physics_model9_2026-{n}' for n in (1, 2, 7, 9, 11, 12, 13, 16, 18, 20, 23, 24, 25, 26, 27, 28, 30, 31, 35, 38, 41, 42)}\n"
       "              | {f'physics_model6_2026-{n}' for n in (4, 6, 9, 10, 11, 12, 18, 22, 23, 24, 25, 26, 27, 28, 29, 30, 44, 45)})")
assert old in s
s = s.replace(old, new)
open(p, 'w', encoding='utf-8').write(s)
print('loader patched for model6 figures')
PY
python3 tools/load-supabase.py 2>&1 | tail -18
