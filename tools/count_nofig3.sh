#!/bin/bash
cd /workspace/app || exit 1
python3 - <<'PY'
import json, re, collections, urllib.request, glob, csv, importlib.util

spec = importlib.util.spec_from_file_location('ld', '/workspace/app/tools/load-supabase.py')
ld = importlib.util.module_from_spec(spec); spec.loader.exec_module(ld)
NO_DRAWING = set(ld.NO_DRAWING); UNVERIFIED = set(ld.UNVERIFIED_NO_DRAWING)

examined = set()
for p in glob.glob('/workspace/maps/*.csv'):
    with open(p, encoding='utf-8') as fh:
        rd = csv.reader(fh); head = next(rd, [])
        idx = head.index('paper_file') if 'paper_file' in head else None
        for row in rd:
            if idx is not None and len(row) > idx and row[idx].strip():
                examined.add(row[idx].strip())
            if row and row[0].strip():
                examined.add(row[0].strip().rsplit('-', 1)[0])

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
paps = {p['id']: p for p in get('/rest/v1/papers?select=id,slug,subject_id')}
qs = get('/rest/v1/questions?select=external_id,subject_id,paper_id,question_text,choice_a,choice_b,choice_c,choice_d,image,type')

FIG = re.compile(r'الشكل|الأشكال|المقابل|الرسم|المخطط|موضح بالشكل|كما هو موضح', re.I)
hits = []
for q in qs:
    if q.get('image'): continue
    txt = q.get('question_text') or ''
    opts = [q.get(k) or '' for k in ('choice_a', 'choice_b', 'choice_c', 'choice_d')]
    why = []
    if FIG.search(txt): why.append('stem')
    if q.get('type') != 'essay':
        if all(not o.strip() for o in opts): why.append('options-are-drawings')
        elif any(FIG.search(o) for o in opts): why.append('option-names-a-figure')
    if why: hits.append((q, why))

def klass(q):
    eid = q['external_id']
    if eid in NO_DRAWING: return 'no drawing exists in the paper (verified)'
    if eid in UNVERIFIED: return 'page never verified'
    if paps.get(q['paper_id'], {}).get('slug', '') in examined: return 'paper checked, this row has no drawing'
    return 'paper never put through a figure pass'

tab = collections.Counter()
for q, why in hits: tab[(sid2slug[q['subject_id']], klass(q))] += 1
print('published', len(qs), '| pointing at a figure with no figure attached:', len(hits))
print('\nby subject + evidence:')
for k in sorted(tab): print(f'  {k[0]:14} {k[1]:44} {tab[k]}')
print('\nby subject:')
for s, n in collections.Counter(sid2slug[q['subject_id']] for q, _ in hits).most_common():
    print(f'  {s:14} {n}')
print('\nthe two rows main cited:')
for q in qs:
    if q['external_id'] in ('geology_2023-4', 'physics-batch6-12'):
        print(' ', q['external_id'], '| type', q.get('type'), '| image', q.get('image'),
              '| opts', [ (q.get(k) or '')[:20] for k in ('choice_a','choice_b','choice_c','choice_d')],
              '|', (q['question_text'] or '')[:60].replace('\n',' '))
print('\nfull list (external_id | why | evidence):')
for q, why in sorted(hits, key=lambda x: x[0]['external_id']):
    print(' ', q['external_id'], '|', ','.join(why), '|', klass(q))
PY
