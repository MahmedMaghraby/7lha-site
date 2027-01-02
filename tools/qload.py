"""لودر أسئلة موحّد: يقبل الأسماء البديلة، يرفض بصوت عالي، ويتحقق بعد الكتابة.
الاستخدام: from qload import upsert_questions ; upsert_questions('/path/file.json')
"""
import json, urllib.request, urllib.parse, sys
K = open('/home/sandbox/.vault/supabase-service-role-250ba7/password').read().strip()
B = 'https://ylsxufyurxyfojgwywbg.supabase.co/rest/v1/'
COLS = ('subject_id','paper_id','chapter_id','lesson_id','question_no','printed_number','type',
        'question_text','choice_a','choice_b','choice_c','choice_d','choice_e','correct_choice',
        'solution_ar','solution_en','final_answer','hint_ar','hint_en','image','image_alt',
        'part','marks','needs_figure','has_dispute','flagged','answer_provenance','key_terms','external_id')
# أعمدة الصور: أي ملف بيسمّي عمود الصورة باسم تاني، الصورة كانت بتضيع بصمت
# (العمود الغريب بيتشال). بنحوّله لـ`image` وبنحط اسم الملف في /figures/.
FIG_ALIAS = ('_figure_file', 'figure_file', 'image_file', 'figure', 'img')
# شرح بلغة المادة: سويتش الموقع «عربي/لغات» مش «عربي/إنجليزي»، فـ`solution_en`
# هو خانة «شرح بلغة المادة». أي شرح فرنسي/ألماني/إسباني/إيطالي/صيني بيروح هناك.
LANG_SOL = ('solution_fr', 'solution_de', 'solution_es', 'solution_it', 'solution_zh')
ALIAS = {'answer_source':'answer_provenance','source':'answer_provenance',
         'question_ar':'question_text','question_en':'question_text','question_type':'type',
         'answer':'correct_choice','solution':'solution_ar','final':'final_answer','mark':'marks'}

def _req(path, method='GET', body=None, prefer=None):
    h = {'apikey':K,'Authorization':'Bearer '+K,'Content-Type':'application/json'}
    if prefer: h['Prefer'] = prefer
    r = urllib.request.Request(B+urllib.parse.quote(path, safe="?&=().,*:%/"), headers=h,
        data=(json.dumps(body).encode() if body is not None else None), method=method)
    try:
        resp = urllib.request.urlopen(r); t = resp.read().decode()
        return resp.status, (json.loads(t) if t.strip() else None)
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()[:300]

def _get(p):
    r = urllib.request.Request(B+urllib.parse.quote(p, safe='?&=().,*:%/'),
                               headers={'apikey':K,'Authorization':'Bearer '+K})
    return json.load(urllib.request.urlopen(r))

def normalise(row):
    """يرجّع (body, options) — يحوّل الأسماء البديلة ويستخرج الاختيارات."""
    r = dict(row)
    if not (r.get('solution_en') or '').strip():
        for k in LANG_SOL:
            v = r.get(k)
            if isinstance(v, str) and v.strip():
                r['solution_en'] = v
                print(f'   ↪ {k} → solution_en')
                break
    if not (r.get('image') or '').strip():
        for k in FIG_ALIAS:
            v = (r.get(k) or '').strip() if isinstance(r.get(k), str) else ''
            if v:
                r['image'] = v if v.startswith('/') else '/figures/' + v
                break
    for a, t in ALIAS.items():
        if a in r and t not in r: r[t] = r.pop(a)
    if 'options_ar' in r or 'options' in r:
        opts = r.pop('options_ar', None) or r.pop('options', None) or []
        for i, k in enumerate(('choice_a','choice_b','choice_c','choice_d','choice_e')):
            if i < len(opts) and not r.get(k): r[k] = opts[i]
    unknown = [k for k in r if k not in COLS and k not in
               ('id','paper_slug','chapter_number','lesson_number','lesson_slug','chapter_no','lesson_no')]
    # أعمدة وصفية معروفة ومش بتتحفظ (توثيق/تتبّع) — مش خطأ.
    META = ('note','page','source_page','source_url','answer_page','answer_url',
            'answer_note','updated_at','incomplete','exclude_reason','included')
    hard = [k for k in unknown if k not in META]
    if hard:
        raise SystemExit('!! عمود مجهول في الملف: %s — الملف مرفوض بالكامل بدل ما العمود يضيع بصمت' % ', '.join(sorted(hard)))
    unknown = [k for k in unknown if k in META]
    body = {k: v for k, v in r.items() if k in COLS}
    return body, unknown

EXIT_ON_REJECT = True

def _exit_if_rejected(path, total, want, slugs):
    """الخطأ الصامت أخطر من أي فجوة: أي صف مش اتحمّل ⇒ exit code غير صفر واسم الورقة."""
    if total >= want: return
    print(f'!! FAILED {path}: {total}/{want} صف اتحمّل — ناقص {want-total}', file=sys.stderr)
    print(f'!! الورق: {", ".join(slugs)}', file=sys.stderr)
    if EXIT_ON_REJECT:
        sys.exit(1)

def upsert_questions(path, paper_slug=None, subject_slug=None):
    """يجمّع الصفوف بالورقة (paper_slug) ويحمّل كل ورقة لوحدها — ملف واحد ممكن
    يكون فيه سبع ورق، ولو حمّلناهم كلهم على أول ورقة الصفوف الباقية بتتصادم."""
    d = json.load(open(path))
    rows = ((d.get('questions') or d.get('rows')) if isinstance(d, dict) else (d if isinstance(d, list) else [])) or []
    if not rows: print(f'!! {path}: مفيش صفوف'); return 0
    groups = {}
    for r in rows:
        groups.setdefault(r.get('paper_slug') or paper_slug, []).append(r)
    if len(groups) > 1:
        total = 0
        for slug, grp in groups.items():
            total += _load_group(path, slug, grp, d)
        print(f'== {path.split("/")[-1]}: {len(groups)} ورقة، {total}/{len(rows)} صف')
        _exit_if_rejected(path, total, len(rows), sorted(groups))
        return total
    total = _load_group(path, next(iter(groups)), rows, d)
    _exit_if_rejected(path, total, len(rows), list(groups))
    return total

def _load_group(path, slug, rows, d):
    if not slug: print(f'!! {path}: صفوف بدون paper_slug — مرفوضة'); return 0
    p = _get(f'papers?select=id,subject_id&slug=eq.{slug}')
    if not p:
        print(f'!! الورقة "{slug}" مش موجودة في الداتابيز — مرفوض، مش هيتم أي كتابة'); return 0
    pid, sub = p[0]['id'], p[0]['subject_id']
    lessons = {str(l['number']): l for l in _get(f'lessons?select=id,number,chapter_id&subject_id=eq.{sub}')}
    existing = {c['question_no']: (c.get('question_text') or '') for c in
                _get(f'questions?select=question_no,question_text&paper_id=eq.{pid}')}
    have = set(existing)
    # حارس الدهس: رقم موجود ونص السؤال مختلف ⇒ الملف مش نفس الورقة (دفعة جزئية أو ترقيم
    # دفعة مش ترقيم ورقة). الرفض أفضل من إن صفوف موجودة تتكتب عليها بصمت.
    clash = []
    for r in rows:
        if r['question_no'] in existing:
            a = ' '.join(str(r.get('question_text') or '').split())
            b = ' '.join(str(existing[r['question_no']] or '').split())
            if a and b and a != b:
                clash.append((r['question_no'], b[:60], a[:60]))
    if clash:
        print(f'!! {slug}: {len(clash)} سؤال رقمه موجود ونصه مختلف — الملف مرفوض كله (مفيش أي كتابة)')
        for c in clash[:5]: print(f'   س{c[0]}: في الداتابيز «{c[1]}» | في الملف «{c[2]}»')
        return 0
    # تحذير: لو رقم السؤال في الملف مش مطابق للرقم المطبوع، الملف مرقّم بترقيم
    # الدفعة مش ترقيم الورقة — التحميل بالرقم ده بيدهس أسئلة موجودة.
    mismatched = [r for r in rows if r.get('printed_number') not in (None, '') and str(r['printed_number']) != str(r['question_no'])]
    # استثناء: أوراق البنود بفروع (دينية · إيطالي · إسباني · كتب الوزارة) رقمها
    # المطبوع بيتكرر والفرع في part/section — الاختلاف فيها مقصود.
    if mismatched and all((r.get('part') or r.get('section')) for r in mismatched):
        mismatched = []
    if mismatched:
        print(f'!! {slug}: {len(mismatched)} صف رقمه في الملف ({mismatched[0]["question_no"]}) مش رقمه المطبوع ({mismatched[0]["printed_number"]})')
        print('   الملف مرقّم بترقيم الدفعة — الاستخدام الصح: question_no = printed_number. الرفض أفضل من الدهس.')
        return 0
    # الدرس جزء من هوية السؤال: الصف اللي درسُه مش مطابق كان بيتكتب بـlesson_id فاضي
    # بصمت، والسؤال بيبقى ظاهر في الداتابيز ومش بيوصل للطالب من صفحة الدرس.
    # دلوقتي الملف بيترفض كله — نفس منطق حرّاس الترقيم والدهس فوق.
    # الاستثناء الوحيد: ملف بيعلن صراحة `"no_lesson": true` (بنك/كتاب مالوش دروس).
    if not (isinstance(d, dict) and d.get('no_lesson')):
        no_ln = [r.get('question_no') for r in rows if not (r.get('lesson_number') or r.get('lesson_no'))]
        bad_ln = sorted({str(r.get('lesson_number') or r.get('lesson_no')) for r in rows
                         if (r.get('lesson_number') or r.get('lesson_no'))
                         and str(r.get('lesson_number') or r.get('lesson_no')) not in lessons})
        if no_ln or bad_ln:
            print(f'!! {slug}: الدرس مش مطابق — الصفوف دي كانت هتتكتب بـlesson_id فاضي (مرفوض، مفيش أي كتابة)')
            if no_ln: print(f'   {len(no_ln)} صف من غير lesson_number: س{no_ln[:8]}')
            if bad_ln: print(f'   أرقام دروس مش موجودة في المادة: {bad_ln[:8]} — الدروس المتاحة: {sorted(lessons, key=lambda x: (len(x), x))[:12]}')
            print('   لو الورقة فعلًا مالهاش دروس، حدّد في الملف: "no_lesson": true')
            return 0
    ok, bad, weird = 0, [], set()
    patch_batch, post_batch = [], []
    for r in rows:
        body, unknown = normalise(r)
        weird |= set(unknown)
        ln = r.get('lesson_number') or r.get('lesson_no')
        if ln and str(ln) in lessons:
            body['lesson_id'] = lessons[str(ln)]['id']; body['chapter_id'] = lessons[str(ln)]['chapter_id']
        elif not ln:
            # مسموح بس في الملفات اللي بتعلن "no_lesson": true (اتحرس فوق).
            pass
        if r['question_no'] in have:
            patch_batch.append((r['question_no'], body))
        else:
            body.update({'paper_id':pid,'subject_id':sub,'question_no':r['question_no'],
                         'external_id':r.get('external_id') or f"{slug}-{r['question_no']}"})
            post_batch.append((r['question_no'], body))
    # الإدخال الجديد: دفعة واحدة كبيرة (أسرع بكتير من صف-صف)
    for i in range(0, len(post_batch), 40):
        chunk = post_batch[i:i+40]
        st, dd = _req('questions', 'POST', [b for _, b in chunk], 'return=minimal')
        if st < 300: ok += len(chunk)
        else:
            for qno, b in chunk:   # فشل الدفعة ⇒ نجرب صف-صف عشان نعرف الغلط
                st2, dd2 = _req('questions', 'POST', [b], 'return=minimal')
                if st2 < 300: ok += 1
                else: bad.append((qno, st2, str(dd2)[:120]))
    for qno, body in patch_batch:
        st, dd = _req(f'questions?paper_id=eq.{pid}&question_no=eq.{qno}', 'PATCH', body, 'return=minimal')
        if st < 300: ok += 1
        else: bad.append((qno, st, str(dd)[:120]))
    now = len(_get(f'questions?select=id&paper_id=eq.{pid}'))
    print(f'{slug}: applied {ok}/{len(rows)} | paper now {now} | rejected {len(bad)}')
    if weird: print(f'!! أعمدة غريبة اتجاهلت: {sorted(weird)}')
    for b in bad[:5]: print('   ✗', b)
    if bad: print(f'!! {len(bad)} صف مرفوض — الشغل ناقص')
    return ok
