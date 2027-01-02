#!/bin/bash
cd /workspace || exit 1
rm -rf /tmp/st5 /tmp/c10
unzip -o -q /downloads/statistics-figures-199dfc23.zip -d /tmp/st5
unzip -o -q /downloads/chem_model10_2026-cc2c6a50.zip -d /tmp/c10
find /tmp/st5 -name '*.webp' -exec cp {} banks/ \;
find /tmp/c10 -name '*.webp' -exec cp {} banks/ \;
cp /downloads/figures_statistics-mapping-ef2b84d2.csv maps/figures_statistics-mapping.csv
cp /downloads/mapping-cbe499c1.csv maps/figures_chem_model10-mapping.csv
echo "stat files $(ls banks/statistics_model*.webp | wc -l) | chem10 files $(ls banks/chem_model10_2026-*.webp | wc -l)"
cd app || exit 1
python3 tools/load-supabase.py 2>&1 | grep -E "chemistry |statistics |TOTAL|figures ref"
python3 tools/post-supabase.py --reset --key-file /home/sandbox/.vault/supabase-service-role-250ba7/password 2>&1 | tail -2
rm -f /home/sandbox/.vault/supabase-service-role-250ba7/password
rmdir /home/sandbox/.vault/supabase-service-role-250ba7 2>/dev/null
echo key-gone
SUPABASE_URL='https://ylsxufyurxyfojgwywbg.supabase.co' SUPABASE_ANON_KEY="$(cat /workspace/anon.key)" node tools/fetch-content.mjs 2>&1 | tail -1
cp /workspace/load-out/held-back.json content/held-back.json
python3 - <<'PY'
import json, csv, collections
held = json.load(open('/workspace/app/content/held-back.json'))
with open('/workspace/app/content/held-back-figures.csv', 'w', encoding='utf-8', newline='') as fh:
    w = csv.writer(fh)
    w.writerow(['subject', 'paper', 'question_no', 'reason', 'question_text'])
    for h in sorted(held, key=lambda h: (h['subject'], h['paper'], str(h['question_no']))):
        w.writerow([h['subject'], h['paper'], h['question_no'], h['reason'], ' '.join(str(h['question_text']).split())])
c = collections.Counter(h['reason'] for h in held)
print('held', len(held), dict(c))
qs = json.load(open('/workspace/load-out/questions.json'))
chem = [q for q in qs if q['subject_slug'] == 'chemistry']
print('chemistry published', len(chem), 'with figure', sum(1 for q in chem if q['image']))
PY
ps -ef | grep "[a]stro" | awk '{print $2}' | xargs -r kill
sleep 1
setsid nohup npm run build > /tmp/build.log 2>&1 < /dev/null &
sleep 1
echo build-launched
