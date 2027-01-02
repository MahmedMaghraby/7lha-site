#!/bin/bash
cd /workspace/app || exit 1
for i in $(seq 1 30); do
  if grep -q "\[build\] Complete!" /tmp/build.log 2>/dev/null; then break; fi
  sleep 3
done
tail -2 /tmp/build.log
if ! grep -q "\[build\] Complete!" /tmp/build.log; then echo "BUILD NOT DONE"; exit 1; fi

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
    print(n, 'exists' if os.path.exists(p) else 'MISSING', os.path.getsize(p) if os.path.exists(p) else '')
PY

mkdir -p dist/figures
cp -n public/figures/*.webp dist/figures/ 2>/dev/null
echo "dist figures: $(ls dist/figures/*.webp 2>/dev/null | wc -l)"

rm -f /downloads/halha-figures.zip
(cd public/figures && zip -q -9 /downloads/halha-figures.zip *.webp)
echo "figures zip bytes $(ls -l /downloads/halha-figures.zip | awk '{print $5}') files $(unzip -l /downloads/halha-figures.zip | tail -1 | awk '{print $2}')"

rm -f /downloads/halha-dist.zip
(cd dist && zip -q -9 -r /downloads/halha-dist.zip .)
echo "dist zip $(du -h /downloads/halha-dist.zip | cut -f1)"

rm -f /downloads/halha-astro-utf8-v3.zip
zip -q -9 -r /downloads/halha-astro-utf8-v3.zip . -x "node_modules/*" -x "dist/*" -x ".git/*" -x ".astro/*"
echo "source zip $(du -h /downloads/halha-astro-utf8-v3.zip | cut -f1)"

python3 - <<'PY'
import json, urllib.request
K = open('/workspace/anon.key').read().strip()
U = 'https://ylsxufyurxyfojgwywbg.supabase.co'
def count(t, extra=''):
    req = urllib.request.Request(f'{U}/rest/v1/{t}?select=id{extra}', method='HEAD')
    req.add_header('apikey', K); req.add_header('Authorization', 'Bearer ' + K)
    req.add_header('Prefer', 'count=exact'); req.add_header('Range', '0-0')
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.headers.get('Content-Range', '').split('/')[-1]
def get(p):
    r = urllib.request.Request(U + p, headers={'apikey': K, 'Authorization': 'Bearer ' + K})
    return json.load(urllib.request.urlopen(r, timeout=30))
subs = {s['slug']: s['id'] for s in get('/rest/v1/subjects?select=id,slug')}
print('DB questions', count('questions'), 'papers', count('papers'), 'chapters', count('chapters'), 'figures', count('questions', '&image=not.is.null'))
for slug in ('biology','chemistry','physics','history','geology','math','statistics','biology_en','chemistry_en','physics_en','math_en','statistics_en'):
    print(' ', slug, count('questions', f'&subject_id=eq.{subs[slug]}'), 'figs', count('questions', f'&subject_id=eq.{subs[slug]}&image=not.is.null'))
PY
