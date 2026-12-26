#!/bin/bash
cd /workspace || exit 1
python3 - <<'PY'
import json, glob, os, collections

papers = {
    'bio_2025_models': 'الأحياء بنك 2025',
    'bio_model1_2026': 'النموذج الأول 2026',
    'bio_model2_2026': 'النموذج الثاني 2026',
    'bio_model3_2026': 'النموذج الثالث 2026',
    'biology_en_model1': 'Biology English model 1',
    'biology_en_model2': 'Biology English model 2',
}
held = json.load(open('/workspace/load-out/held-back.json'))
heldby = collections.defaultdict(list)
for h in held:
    if h['subject'] in ('biology', 'biology_en'):
        heldby[h['file']].append((h['question_no'], h['reason']))

def ranges(nums):
    nums = sorted(int(n) for n in nums if str(n).strip().isdigit())
    out, start, prev = [], None, None
    for n in nums:
        if start is None:
            start = prev = n
        elif n == prev + 1:
            prev = n
        else:
            out.append((start, prev)); start = prev = n
    if start is not None:
        out.append((start, prev))
    return ', '.join(f'{a}' if a == b else f'{a}-{b}' for a, b in out)

allfields = collections.Counter()
for base, label in papers.items():
    path = f'/workspace/banks/{base}.json'
    rows = json.load(open(path))
    for r in rows:
        allfields.update(r.keys())
    nums = [r.get('question_no') for r in rows]
    print(f'\n{label}  ({base}.json)')
    print('  source rows:', len(rows), '| question_no in file order:', nums)
    print('  compact:', ranges(nums), '| duplicates:', [n for n, c in collections.Counter(nums).items() if c > 1])
    h = heldby.get(base, [])
    print('  held:', len(h), h if h else '-')
print('\nfields present in the biology banks:')
print(' ', sorted(allfields))
PY
