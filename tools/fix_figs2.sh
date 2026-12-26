#!/bin/bash
cd /workspace || exit 1
# remove the junk double-extension copies
rm -f banks/*.webp.webp app/public/figures/*.webp.webp
# newest file per question number wins
python3 - <<'PY'
import glob, os, re, shutil
for qno in (18, 25, 26, 30, 32, 34, 35, 36, 45):
    cands = glob.glob(f'/downloads/chem2025_model2_2025-{qno}-*.webp')
    if not cands:
        print('none for', qno); continue
    newest = max(cands, key=os.path.getmtime)
    name = f'chem2025_model2_2025-{qno}.webp'
    for d in ('/workspace/banks', '/workspace/app/public/figures'):
        shutil.copyfile(newest, os.path.join(d, name))
    print(qno, os.path.basename(newest), os.path.getsize(newest))
print('canonical now:')
for p in sorted(glob.glob('/workspace/app/public/figures/chem2025_model2_2025-*.webp')):
    print(' ', os.path.basename(p), os.path.getsize(p))
PY
cd app || exit 1
python3 - <<'PY'
import json, re, collections, urllib.request
K = open('/workspace/anon.key').read().strip()
U = 'https://ylsxufyurxyfojgwywbg.supabase.co'
def get(p):
    out, start = [], 0
    while True:
        r = urllib.request.Request(U + p + f'&limit=1000&offset={start}',
                                   headers={'apikey': K, 'Authorization': 'Bearer ' + K})
        rows = json.load(urllib.request.urlopen(r, timeout=40)); out += rows
        if len(rows) < 1000: return out
        start += 1000
subs = {s['slug']: s['id'] for s in get('/rest/v1/subjects?select=id,slug')}
sid2slug = {v: k for k, v in subs.items()}
qs = get('/rest/v1/questions?select=external_id,subject_id,question_no,question_text,image')
END_OK = re.compile(r'[.؟?!:…)\]\u061f]\s*$')
trunc = [q for q in qs if not END_OK.search(str(q.get('question_text') or '').strip())]
print('\nNO TERMINAL MARK:', len(trunc))
for s, n in collections.Counter(sid2slug[q['subject_id']] for q in trunc).most_common():
    print('  ', s, n)
for q in trunc:
    print('   ', q['external_id'], '|', str(q['question_text'])[-40:].replace('\n', ' '))
# and how many published rows point at a chem2025 model2 figure that exists
missing = [q['external_id'] for q in qs if q.get('image') and q['external_id'].startswith('chem2025_model2_2025-')]
print('\nchem2025 model2 rows with a figure:', len(missing), sorted(missing))
PY
