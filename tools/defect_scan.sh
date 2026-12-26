#!/bin/bash
cd /workspace || exit 1
# 1) nine re-cut chemistry 2025 model 2 figures, same names
for f in /downloads/chem2025_model2_2025-*.webp; do
  b=$(basename "$f"); b=${b%-????????????.webp}.webp
  cp "$f" "banks/$b"; cp "$f" "app/public/figures/$b"
done
ls banks/chem2025_model2_2025-*.webp | wc -l
ls app/public/figures/chem2025_model2_2025-*.webp | wc -l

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
qs = get('/rest/v1/questions?select=external_id,subject_id,question_no,question_text,choice_a,choice_b,choice_c,choice_d,correct_choice,solution_ar,type')
print('published', len(qs))

Q = re.compile(r'[؟?]')
# a second question starting inside the stem
SECOND = re.compile(r'(?:\(\s*[٢-٩2-9]\s*\)|(?:^|\s)[بجد]\s*\)|س\s*[٢-٩2-9]|السؤال\s+[٢-٩2-9])')
INTERROG = re.compile(r'(?:^|[\s،.:])(ما|ماذا|أي|أى|اذكر|علل|وضح|فسر|احسب|استنتج|قارن|عدد|اكتب|اذكر|بم\s|لماذا|كيف|متى|أين|كم)\b')

merged = []
for q in qs:
    t = str(q.get('question_text') or '')
    marks = len(Q.findall(t))
    if marks >= 2:
        merged.append((q, 'two question marks', marks))
    elif marks == 1:
        after = t[Q.search(t).end():]
        if len(after.strip()) > 25 and INTERROG.search(after.strip()[:60]):
            merged.append((q, 'question continues after the first mark', marks))
        elif SECOND.search(after[:40]) and len(after.strip()) > 15:
            merged.append((q, 'second numbering after the question mark', marks))
print('\nMERGED STEMS:', len(merged))
c = collections.Counter(sid2slug[q['subject_id']] for q, _, _ in merged)
for s, n in c.most_common(): print('  ', s, n)
worst = sorted(merged, key=lambda x: -x[2])[:5]
print('worst five:')
for q, why, marks in worst:
    t = str(q['question_text'])
    m = list(Q.finditer(t))
    j = m[0].start() if m else 0
    print(' ', q['external_id'], '|', why, '| ...', t[max(0, j-60):j+40].replace('\n', ' '), '...')

# truncated stems: no terminal punctuation at all
END_OK = re.compile(r'[.؟!:…)\]\u061f]\s*$')
trunc = [q for q in qs if not END_OK.search(str(q.get('question_text') or '').strip())]
print('\nSTEMS WITHOUT A TERMINAL MARK:', len(trunc))
c = collections.Counter(sid2slug[q['subject_id']] for q in trunc)
for s, n in c.most_common(): print('  ', s, n)
print('samples:')
for q in trunc[:6]:
    print(' ', q['external_id'], '|', str(q['question_text'])[-50:].replace('\n', ' '))

# answers that name a different question number
mism = []
for q in qs:
    s = str(q.get('solution_ar') or '')
    nums = re.findall(r'السؤال\s+([٠-٩0-9]+)', s)
    if nums and str(q['question_no']) not in nums:
        mism.append((q, nums))
print('\nSOLUTIONS THAT NAME ANOTHER QUESTION NUMBER:', len(mism))
for q, nums in mism[:8]:
    print(' ', q['external_id'], '| names', nums, '|', str(q['solution_ar'])[:50].replace('\n', ' '))
PY
