#!/bin/bash
cd /workspace/app || exit 1
python3 - <<'PY'
import json, urllib.request, re
K = open('/workspace/anon.key').read().strip()
U = 'https://ylsxufyurxyfojgwywbg.supabase.co'
def get(p):
    r = urllib.request.Request(U + p, headers={'apikey': K, 'Authorization': 'Bearer ' + K})
    return json.load(urllib.request.urlopen(r, timeout=30))
subs = {s['slug']: s['id'] for s in get('/rest/v1/subjects?select=id,slug')}
paps = {p['id']: p for p in get('/rest/v1/papers?select=id,slug,name_ar,label')}
rows = get(f"/rest/v1/questions?select=external_id,paper_id,question_no,question_text&subject_id=eq.{subs['history']}&limit=1000")
GEO = re.compile(r'صخور|الصخور|طبقات|حفري|معادن|معدن|براكين|زلازل|تجوية|رسوبي|ناري|متحول|جيولوج')
hits = [r for r in rows if GEO.search((r.get('question_text') or '')[:160])]
print('history rows', len(rows), '| geology vocabulary hits', len(hits))
for r in hits[:8]:
    print(' ', r['external_id'], '|', paps.get(r['paper_id'], {}).get('name_ar'), '|', (r.get('question_text') or '')[:70].replace('\n', ' '))
PY
python3 tools/post-supabase.py --reset --key-file /home/sandbox/.vault/supabase-service-role-250ba7/password 2>&1 | tail -2
rm -f /home/sandbox/.vault/supabase-service-role-250ba7/password
rmdir /home/sandbox/.vault/supabase-service-role-250ba7 2>/dev/null
echo key-gone
SUPABASE_URL='https://ylsxufyurxyfojgwywbg.supabase.co' SUPABASE_ANON_KEY="$(cat /workspace/anon.key)" node tools/fetch-content.mjs 2>&1 | tail -1
cp /workspace/load-out/held-back.json content/held-back.json
python3 - <<'PY'
import json, csv
held = json.load(open('/workspace/app/content/held-back.json'))
with open('/workspace/app/content/held-back-figures.csv', 'w', encoding='utf-8', newline='') as fh:
    w = csv.writer(fh)
    w.writerow(['subject', 'paper', 'question_no', 'reason', 'question_text'])
    for h in sorted(held, key=lambda h: (h['subject'], h['paper'], str(h['question_no']))):
        w.writerow([h['subject'], h['paper'], h['question_no'], h['reason'], ' '.join(str(h['question_text']).split())])
print('held', len(held))
PY
setsid nohup npm run build > /tmp/build.log 2>&1 < /dev/null &
sleep 1
echo build-launched
