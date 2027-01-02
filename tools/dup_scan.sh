#!/bin/bash
cd /workspace/app || exit 1
python3 - <<'PY'
import json, re, collections
qs = json.load(open('/workspace/load-out/questions.json'))
papers = {p['slug']: p for p in json.load(open('/workspace/load-out/papers.json'))}
def norm(t):
    t = re.sub(r'[\u064B-\u0652]', '', str(t or ''))
    t = re.sub(r'[^\w\u0600-\u06FF]+', ' ', t)
    return ' '.join(t.split()).lower()[:120]
by = collections.defaultdict(set)
for q in qs:
    by[q['paper_slug']].add(norm(q['question_text']))
slugs = sorted(by)
print('papers with content overlap inside one subject (same stem text):')
hits = 0
for i, a in enumerate(slugs):
    for b in slugs[i+1:]:
        if papers[a]['subject_slug'] != papers[b]['subject_slug']:
            continue
        inter = by[a] & by[b]
        if len(inter) >= 5:
            hits += 1
            print(f'  {a} ({len(by[a])}) vs {b} ({len(by[b])}): {len(inter)} identical stems')
            print('    e.g.', list(inter)[0][:80])
if not hits:
    print('  none')
PY
