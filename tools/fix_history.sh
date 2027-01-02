#!/bin/bash
cd /workspace || exit 1
python3 - <<'PY'
import json, glob, os, re, collections

# 1) history_all rows whose paper field names a geology exam
p = '/workspace/banks/history_all.json'
rows = json.load(open(p))
fixed = 0
for r in rows:
    if 'الجيولوجيا' in str(r.get('paper') or ''):
        r['paper'] = 'امتحان التاريخ 2024 - الدور الثاني'
        fixed += 1
if fixed:
    json.dump(rows, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('history_all rows retitled', fixed)

# 2) any other paper field naming a subject the row does not belong to
AR = {'history': 'التاريخ', 'physics': 'الفيزياء', 'chemistry': 'الكيمياء', 'biology': 'الأحياء',
      'geology': 'الجيولوجيا', 'math': 'الرياضيات', 'statistics': 'الإحصاء'}
ALIAS = {'history': 'history', 'التاريخ': 'history', 'physics': 'physics', 'فيزياء': 'physics',
         'الفيزياء': 'physics', 'chemistry': 'chemistry', 'الكيمياء': 'chemistry',
         'biology': 'biology', 'الأحياء': 'biology', 'geology': 'geology', 'الجيولوجيا': 'geology',
         'math': 'math', 'رياضيات': 'math', 'الرياضيات': 'math', 'statistics': 'statistics', 'الإحصاء': 'statistics'}
bad = collections.defaultdict(list)
for f in sorted(glob.glob('/workspace/banks/*.json')):
    base = os.path.basename(f)[:-5]
    try: rs = json.load(open(f))
    except Exception: continue
    if not isinstance(rs, list): continue
    for r in rs:
        subj = ALIAS.get(str(r.get('subject') or '').strip())
        paper = str(r.get('paper') or '')
        for slug, word in AR.items():
            if word in paper and slug != subj:
                bad[(base, subj, paper)].append(r.get('question_no'))
for k, v in bad.items():
    print('MISMATCH', k, len(v), v[:6])
if not bad:
    print('no other paper/subject mismatches')
PY
cd app || exit 1
python3 tools/load-supabase.py 2>&1 | grep -E "history|TOTAL|figures ref"
python3 tools/post-supabase.py --reset --key-file /home/sandbox/.vault/supabase-service-role-250ba7/password 2>&1 | tail -2
rm -f /home/sandbox/.vault/supabase-service-role-250ba7/password
rmdir /home/sandbox/.vault/supabase-service-role-250ba7 2>/dev/null
echo key-gone
SUPABASE_URL='https://ylsxufyurxyfojgwywbg.supabase.co' SUPABASE_ANON_KEY="$(cat /workspace/anon.key)" node tools/fetch-content.mjs 2>&1 | tail -1
ps -ef | grep "[a]stro" | awk '{print $2}' | xargs -r kill
sleep 1
setsid nohup npm run build > /tmp/build.log 2>&1 < /dev/null &
sleep 1
echo build-launched
