#!/bin/bash
cd /workspace/app || exit 1
echo "=== PAPER_PDF in the old baked content"
grep -n "PAPER_PDF" src/data/content.js | head -5
python3 - <<'PY'
import re
s = open('src/data/content.js', encoding='utf-8').read()
m = re.search(r'PAPER_PDF\s*=\s*\{', s)
if not m:
    print('no PAPER_PDF object')
else:
    i = m.end(); depth = 1
    while depth and i < len(s):
        if s[i] == '{': depth += 1
        elif s[i] == '}': depth -= 1
        i += 1
    body = s[m.end():i-1]
    entries = re.findall(r"([^:\s]+)\s*:\s*'([^']+)'", body)
    print('PAPER_PDF entries:', len(entries))
    for k, v in entries[:60]:
        print(' ', k, '->', v)
PY
echo
echo "=== partial papers: source rows vs published"
python3 - <<'PY'
import json, glob, os, collections
held = json.load(open('/workspace/load-out/held-back.json'))
qs = json.load(open('/workspace/load-out/questions.json'))
pub = collections.Counter(q['paper_slug'] for q in qs)
heldby = collections.Counter(h['file'] for h in held)
rows = []
for p in sorted(glob.glob('/workspace/banks/*.json')):
    base = os.path.basename(p)[:-5]
    if base.startswith('history_batch') or base == 'history_papers':
        continue
    try: data = json.load(open(p))
    except Exception: continue
    if not isinstance(data, list) or not data:
        continue
    # a paper per file unless the file is a multi-paper bank
    labels = {str(r.get('paper') or '') for r in data}
    messy = len(labels) > 1 and any('،' in l for l in labels)
    if messy:
        slug = base
        n_pub = pub.get(slug, 0)
        rows.append((slug, len(data), n_pub, len(data) - n_pub))
    else:
        for l in labels:
            slug = base if len(labels) == 1 else f'{base}-{sorted(labels).index(l) + 1}'
            n_pub = pub.get(slug, 0)
            rows.append((slug, len(data), n_pub, len(data) - n_pub))
            break
part = [r for r in rows if r[3] > 0]
print('papers with fewer published rows than the source file:', len(part))
for slug, src, npub, miss in sorted(part, key=lambda r: -r[3]):
    print(f'  {slug:34} source {src:4} published {npub:4} missing {miss:4}')
PY
