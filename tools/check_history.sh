#!/bin/bash
cd /workspace/app || exit 1
python3 - <<'PY'
import json, urllib.request
K = open('/workspace/anon.key').read().strip()
U = 'https://ylsxufyurxyfojgwywbg.supabase.co'
def get(p):
    r = urllib.request.Request(U + p, headers={'apikey': K, 'Authorization': 'Bearer ' + K})
    return json.load(urllib.request.urlopen(r, timeout=30))
subs = {s['slug']: s['id'] for s in get('/rest/v1/subjects?select=id,slug')}
paps = {p['id']: p for p in get('/rest/v1/papers?select=id,slug,name_ar,label,subject_id')}
hist = subs['history']
rows = get(f'/rest/v1/questions?select=external_id,paper_id,question_no,question_text&subject_id=eq.{hist}&limit=1000')
odd = [r for r in rows
       if 'جيولوج' in (r.get('question_text') or '')[:120]
       or 'الجيولوجيا' in str(paps.get(r['paper_id'], {}).get('name_ar') or '')]
print('history rows', len(rows), 'with geology markers', len(odd))
for r in odd[:10]:
    p = paps.get(r['paper_id'], {})
    print(' ', r['external_id'], '|', p.get('slug'), '|', p.get('name_ar'), '|', (r.get('question_text') or '')[:60])
# any row whose paper belongs to another subject
for slug, sid in subs.items():
    qs = get(f'/rest/v1/questions?select=external_id,paper_id&subject_id=eq.{sid}&limit=1000')
    bad = [q for q in qs if paps.get(q['paper_id'], {}).get('subject_id') != sid]
    if bad:
        print('MISFILED', slug, len(bad), [b['external_id'] for b in bad[:6]])
PY
