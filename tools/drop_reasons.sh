#!/bin/bash
cd /workspace/app || exit 1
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
paps = {p['id'] for p in get('/rest/v1/papers?select=id')}
qs = get('/rest/v1/questions?select=external_id,subject_id,paper_id,type,choice_a,choice_b,choice_c,choice_d,choice_e,correct_choice,question_text')
print('db rows', len(qs))
LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ']
why = collections.Counter()
bysub = collections.Counter()
examples = collections.defaultdict(list)
for q in qs:
    subj = sid2slug[q['subject_id']]
    if q['paper_id'] not in paps:
        why['paper missing'] += 1; bysub[('paper missing', subj)] += 1; continue
    if str(q.get('type')).strip() == 'essay':
        continue
    ch = [str(q.get(k) or '').strip() for k in ('choice_a', 'choice_b', 'choice_c', 'choice_d', 'choice_e')]
    while ch and not ch[-1]:
        ch.pop()
    ans = LETTERS.index(str(q.get('correct_choice') or '').strip()) if str(q.get('correct_choice') or '').strip() in LETTERS else -1
    if ans < 0:
        why['answer letter not one of the five'] += 1
        bysub[('answer letter not one of the five', subj)] += 1
        if len(examples['ans']) < 8: examples['ans'].append((q['external_id'], repr(q.get('correct_choice'))))
    elif any(not c for c in ch):
        why['an option is empty'] += 1
        bysub[('an option is empty', subj)] += 1
        if len(examples['opt']) < 8: examples['opt'].append((q['external_id'], ch))
print('\nrows the content layer would drop:')
for k, v in why.most_common():
    print(' ', k, v)
print('\nby subject:')
for k, v in sorted(bysub.items()):
    print('  ', k[1], '|', k[0], v)
print('\nexamples:', dict(examples))
PY
