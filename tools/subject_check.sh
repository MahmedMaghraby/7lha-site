#!/bin/bash
cd /workspace || exit 1
python3 - <<'PY'
import json, glob, os, re, collections
SUBJ_WORDS = {
    'الجيولوجيا': 'geology', 'الفيزياء': 'physics', 'الكيمياء': 'chemistry',
    'الأحياء': 'biology', 'التاريخ': 'history', 'الرياضيات': 'math', 'الإحصاء': 'statistics',
}
mis = collections.defaultdict(list)
for p in sorted(glob.glob('/workspace/banks/*.json')):
    base = os.path.basename(p)[:-5]
    try: rows = json.load(open(p))
    except Exception: continue
    if not isinstance(rows, list): continue
    for r in rows:
        subj = str(r.get('subject') or '').strip()
        paper = str(r.get('paper') or '')
        for w, slug in SUBJ_WORDS.items():
            if w in paper:
                if w not in subj:
                    mis[(base, subj, paper)].append(r.get('question_no'))
                break
for k, v in mis.items():
    print(k, '->', len(v), 'rows', v[:10])
print('--- history rows with geology-ish text')
rows = json.load(open('/workspace/banks/history_all.json'))
for r in rows:
    t = str(r.get('question_text') or '')
    if 'الجيولوج' in str(r.get('paper') or '') or 'جيولوج' in t[:80]:
        print(r.get('question_no'), '|', str(r.get('paper'))[:60], '|', t[:70].replace('\n', ' '))
PY
