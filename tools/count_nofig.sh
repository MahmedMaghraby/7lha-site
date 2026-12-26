#!/bin/bash
cd /workspace/app || exit 1
python3 - <<'PY'
import json, re, collections, urllib.request

K = open('/workspace/anon.key').read().strip()
U = 'https://ylsxufyurxyfojgwywbg.supabase.co'

def get(p):
    out = []
    start = 0
    while True:
        r = urllib.request.Request(U + p + f'&limit=1000&offset={start}',
                                   headers={'apikey': K, 'Authorization': 'Bearer ' + K})
        rows = json.load(urllib.request.urlopen(r, timeout=40))
        out += rows
        if len(rows) < 1000:
            return out
        start += 1000

subs = {s['slug']: s['id'] for s in get('/rest/v1/subjects?select=id,slug')}
paps = {p['id']: p for p in get('/rest/v1/papers?select=id,slug,subject_id')}
qs = get('/rest/v1/questions?select=id,external_id,subject_id,paper_id,question_text,choice_a,choice_b,choice_c,choice_d,image,type')
print('published rows', len(qs))

FIG = re.compile(r'الشكل|المقابل|الرسم|الرسم البياني|الأشكال|المخطط|قطعة|منظر|موضح بالشكل|كما هو موضح', re.I)
DRAW_OPT = re.compile(r'الشكل|الرسم|المخطط|أشكال', re.I)

text_ref = [q for q in qs if not q.get('image') and FIG.search(q.get('question_text') or '')]
# options that are themselves drawings: every option empty, or options pointing at figures
opt_ref = [q for q in qs if not q.get('image') and q not in text_ref and (
    all(not (q.get(k) or '').strip() for k in ('choice_a', 'choice_b', 'choice_c', 'choice_d'))
    or any(DRAW_OPT.search(q.get(k) or '') for k in ('choice_a', 'choice_b', 'choice_c', 'choice_d')))]

by = collections.Counter()
for q in text_ref:
    by[('text', [s for s, i in subs.items() if i == q['subject_id']][0])] += 1
for q in opt_ref:
    by[('options', [s for s, i in subs.items() if i == q['subject_id']][0])] += 1

print('\nTOTAL text-referencing, no figure:', len(text_ref))
print('TOTAL drawing-options, no figure:', len(opt_ref))
for k in sorted(by):
    print(' ', k[0], k[1], by[k])

print('\nsamples:')
for q in (text_ref + opt_ref)[:12]:
    print(' ', q['external_id'], '|', (q['question_text'] or '')[:70].replace('\n', ' '))

json.dump([q['external_id'] for q in text_ref + opt_ref], open('/tmp/nofig.json', 'w'))
PY
