#!/bin/bash
cd /workspace || exit 1
# clean up the mis-named copies, then redo with the correct suffix strip (8 hex chars)
rm -f banks/chem2025_model2_2025-*[0-9a-f].webp app/public/figures/chem2025_model2_2025-*[0-9a-f].webp 2>/dev/null
python3 - <<'PY'
import glob, os, shutil, re
for f in sorted(glob.glob('/downloads/chem2025_model2_2025-*.webp')):
    b = os.path.basename(f)
    m = re.match(r'(chem2025_model2_2025-\d+)-[0-9a-f]{8}\.webp$', b)
    if not m:
        print('skip', b); continue
    name = m.group(1) + '.webp'
    for d in ('/workspace/banks', '/workspace/app/public/figures'):
        shutil.copyfile(f, os.path.join(d, name))
print('replaced', len(glob.glob('/workspace/app/public/figures/chem2025_model2_2025-*.webp')), 'chem2025 model2 figures')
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
qs = get('/rest/v1/questions?select=external_id,subject_id,question_no,question_text,solution_ar,type')
Q = re.compile(r'[؟?]')
PART = re.compile(r'\(\s*[١-٩1-9]\s*\)|(?:^|\s)[أ-د]\s*\)')
INTERROG = re.compile(r'(?:^|[\s،.:])(ما|ماذا|أي|أى|اذكر|علل|وضح|فسر|احسب|استنتج|قارن|عدد|اكتب|بم\s|لماذا|كيف|متى|أين|كم|which|what|why|how)\b', re.I)
glued, multipart = [], []
for q in qs:
    t = str(q.get('question_text') or '')
    if len(Q.findall(t)) < 2:
        continue
    (multipart if PART.search(t) else glued).append(q)
print('\nSTEMS WITH 2+ QUESTION MARKS:', len(glued) + len(multipart))
print('  multi-part question, legitimate (has (١)/(أ) markers):', len(multipart))
print('  TWO QUESTIONS GLUED, no part markers:', len(glued))
for s, n in collections.Counter(sid2slug[q['subject_id']] for q in glued).most_common():
    print('   ', s, n)
print('  glued ids:')
for q in glued:
    t = str(q['question_text'])
    m = list(Q.finditer(t))
    j = m[0].start()
    print('   ', q['external_id'], '| ...', t[max(0, j-55):j+35].replace('\n', ' '), '...')

END_OK = re.compile(r'[.؟?!:…)\]\u061f]\s*$')
trunc = [q for q in qs if not END_OK.search(str(q.get('question_text') or '').strip())]
print('\nSTEMS ENDING WITH NO TERMINAL MARK AT ALL:', len(trunc))
for s, n in collections.Counter(sid2slug[q['subject_id']] for q in trunc).most_common():
    print('  ', s, n)
for q in trunc[:8]:
    print('   ', q['external_id'], '|', str(q['question_text'])[-45:].replace('\n', ' '))
PY
