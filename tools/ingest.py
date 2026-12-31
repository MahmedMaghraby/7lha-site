"""إدخال دفعة أسئلة أو شروح في أمر واحد.

    python3 tools/ingest.py FILE [--commit] [--paper SLUG] [--map old=new ...]

الافتراضي dry-run: مفيش أي كتابة غير بـ--commit.

بيدعم شكلين:
  1) دفعة أسئلة كاملة (JSON أو CSV) — بتتسلّم لـqload زي ما هي.
  2) دفعة شروح — صفوف فيها analysis_ar / answer_why_ar / why_others_wrong_ar …
     دي بتكتب solution_ar وsolution_en **بس**. الاختيارات مبتتلمسش أبدًا،
     لأن `options` فيها الغلط بس.

قاعدة الـslug: لو الملف فيه paper_slug بنستخدمه. لو فاضي، بنشتق من external_id
بشيل آخر رقم — وبس لو النتيجة تطابق ورقة موجودة **بالظبط**. صفر مطابقة أو أكتر
من واحدة ⇒ نقف ونطبع الاحتمالات، ومفيش أي كتابة.

سطر واحد لكل ورقة: paper · rows new · rows updated · conflicts · verdict
"""
import json, sys, os, csv, argparse, re, unicodedata
from difflib import SequenceMatcher

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import qload

_get = qload._get

PACK_MAP = {
    'question': 'question_text',
    'answer': 'final_answer',
    'stored_answer': 'final_answer',
    'model_answer': 'final_answer',
    'solution': 'solution_ar',
    'solution_3part': 'solution_ar',
    'explanation': 'solution_ar',
    'hint': 'hint_ar',
    'answer_provenance': 'answer_provenance',
    'source': 'answer_provenance',
    'figure_file': 'image',
    '_figure_file': 'image',
    'img': 'image',
    'stored_letter': 'correct_choice',
}
META = ('note', 'page', 'source_page', 'source_url', 'answer_page', 'answer_url',
        'answer_note', 'updated_at', 'incomplete', 'exclude_reason', 'included',
        'needs_book_check')

PROV = {}

EXPL_FIELDS = ('analysis_ar', 'answer_why_ar', 'why_others_wrong_ar',
               'common_mistakes_ar', 'what_changes_ar')
CHOICE_COLS = ('choice_a', 'choice_b', 'choice_c', 'choice_d', 'choice_e')


def read_rows(path):
    if path.lower().endswith('.sql'):
        rows = read_sql(path)
        ids = [r['__id'] for r in rows]
        got = {}
        for i in range(0, len(ids), 200):
            for q in _get('questions?select=id,question_no,paper_id&id=in.(%s)' % ','.join(ids[i:i+200])):
                got[q['id']] = q
        missing = [i for i in ids if i not in got]
        if missing:
            raise SystemExit('!! %d id مش موجود في الداتابيز — مفيش كتابة: %s' % (len(missing), missing[:3]))
        pids = sorted({q['paper_id'] for q in got.values()})
        if len(pids) != 1:
            raise SystemExit('!! الملف بيلمس %d ورقة مختلفة — مرفوض' % len(pids))
        pslug = _get('papers?select=slug&id=eq.%s' % pids[0])[0]['slug']
        for r in rows:
            q = got[r.pop('__id')]
            r['paper_slug'] = pslug
            r['question_no'] = q['question_no']
        return rows
    if path.lower().endswith('.json'):
        d = json.load(open(path, encoding='utf-8'))
        rows = (d.get('questions') or d.get('rows')) if isinstance(d, dict) else d
        rows = list(rows or [])
        # الورقة ممكن تكون في رأس الملف مش في كل صف
        top = (d.get('paper') or d.get('paper_slug')) if isinstance(d, dict) else None
        if isinstance(top, dict):
            top = top.get('slug')
        if top:
            for r in rows:
                r.setdefault('paper_slug', top)
                if not r.get('paper_slug'):
                    r['paper_slug'] = top
        return rows
    with open(path, encoding='utf-8-sig') as f:
        return list(csv.DictReader(f))


def read_sql(path):
    """ملف UPDATE ... WHERE id = '...' → صفوف (id + الأعمدة اللي بتتكتب).
    بيرفض لو الأعمدة فيها أي حاجة غير solution_ar / solution_en."""
    sql = open(path, encoding='utf-8').read()
    stmts = re.findall(r"UPDATE\s+questions\s+SET\s+(.*?)\s+WHERE\s+id\s*=\s*'([0-9a-fA-F-]{8,})'\s*;?",
                       sql, re.S | re.I)
    if not stmts:
        raise SystemExit('!! مفيش UPDATE مفهوم في الملف')
    rows = []
    for body, qid in stmts:
        vals = {}
        for m in re.finditer(r"(solution_ar|solution_en)\s*=\s*\$sol\$(.*?)\$sol\$", body, re.S):
            vals[m.group(1)] = m.group(2)
        if not vals:
            raise SystemExit('!! UPDATE من غير solution_ar/solution_en: %s' % qid)
        # نشيل نصوص الحل الأول، وإلا علامة = جوه الشرح بتتحسب عمود
        bare = re.sub(r"\$sol\$.*?\$sol\$", '', body, flags=re.S)
        other = [c for c in re.findall(r"(\w+)\s*=\s*", bare) if c not in ('solution_ar', 'solution_en')]
        if other:
            raise SystemExit('!! UPDATE بيلمس أعمدة تانية (%s) — مرفوض: %s' % (', '.join(sorted(set(other))), qid))
        rows.append({'__id': qid, **vals})
    return rows


def norm(t):
    t = unicodedata.normalize('NFKC', str(t or ''))
    t = re.sub('[\u064b-\u0652\u0670\u0640]', '', t)          # تشكيل وتطويل
    t = t.replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا').replace('ى', 'ي').replace('ة', 'ه')
    t = re.sub(r'\s+', ' ', t).strip()
    return t


def is_explanation_batch(rows):
    return any(any(k in r for k in EXPL_FIELDS) for r in rows)


def compose_solution(r):
    """سلسلة واحدة مقروءة، **سطر لكل جزء** — لأن عارض الموقع بيعمل خطوة مرقّمة
    من كل سطر. عنوان في سطر لوحده = خطوة مرقّمة فاضية، فالعنوان بيلزق في أول
    سطر من نصه."""
    def line(label, val):
        v = ' '.join(str(val or '').split())
        return '%s: %s' % (label, v) if v else ''
    parts = []
    parts.append(line('التحليل', r.get('analysis_ar')))
    parts.append(line('ليه الإجابة صح', r.get('answer_why_ar')))
    ww = r.get('why_others_wrong_ar')
    if ww:
        if isinstance(ww, dict):
            ww = [{'choice': k, 'reason': v} for k, v in ww.items()]
        bits = []
        for item in ww:
            if isinstance(item, dict):
                c = str(item.get('choice') or item.get('option') or '').strip()
                why = ' '.join(str(item.get('reason') or item.get('why') or '').split())
                if c or why:
                    bits.append('%s — %s' % (c, why) if c else why)
            elif str(item).strip():
                bits.append(' '.join(str(item).split()))
        if bits:
            parts.append(line('ليه الباقي غلط', ' · '.join(bits)))
    parts.append(line('أخطاء شائعة', r.get('common_mistakes_ar')))
    parts.append(line('اللي بيتغيّر', r.get('what_changes_ar')))
    return '\n'.join([x for x in parts if x])


def paper_index():
    # PostgREST بيرجّع ١٠٠٠ صف كحد أقصى، والورق ٢١١٠ — من غير ترقيم نصهم بيغيب
    out, off = [], 0
    while True:
        d = _get('papers?select=id,slug,subject_id&limit=1000&offset=%d' % off)
        out += d
        if len(d) < 1000:
            break
        off += 1000
    return out


def resolve_slug(row, papers, forced):
    if forced:
        return forced, 'forced'
    s = row.get('paper_slug') or ''
    s = s.get('slug') if isinstance(s, dict) else str(s).strip()
    if s:
        return s, 'from file'
    ext = (row.get('external_id') or '').strip()
    if not ext:
        return None, 'مفيش external_id'
    cand = re.sub(r'-\d+$', '', ext)
    hits = [p for p in papers if p['slug'] == cand]
    if len(hits) == 1:
        return cand, 'from external_id'
    near = [p['slug'] for p in papers
            if cand and SequenceMatcher(None, p['slug'], cand).ratio() > 0.85]
    return None, ('0 مطابقة' if not hits else '%d مطابقة' % len(hits)) + \
        (' — أقرب: ' + ', '.join(near[:4]) if near else '')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('file')
    ap.add_argument('--commit', action='store_true')
    ap.add_argument('--paper', default=None)
    ap.add_argument('--force', action='store_true')
    ap.add_argument('--map', action='append', default=[])
    a = ap.parse_args()

    extra = {}
    for m in a.map:
        k, _, v = m.partition('=')
        extra[k.strip()] = v.strip()

    rows = read_rows(a.file)
    if not rows:
        print('!! الملف فاضي'); return 2
    expl = is_explanation_batch(rows)
    papers = paper_index()

    groups, unresolved = {}, []
    for r in rows:
        slug, why = resolve_slug(r, papers, a.paper)
        if not slug:
            unresolved.append((r.get('external_id') or r.get('question_no'), why))
            continue
        groups.setdefault(slug, []).append(r)

    if unresolved:
        print('!! %d صف من غير ورقة محددة — مفيش أي كتابة.' % len(unresolved))
        for u in unresolved[:6]:
            print('   %s → %s' % u)
        return 3

    byid = {p['slug']: p for p in papers}
    global PROV
    PROV = {}
    plan, ok = [], True
    for slug, grp in sorted(groups.items()):
        p = byid.get(slug)
        if not p:
            print('%s · - · - · - · ✗ الورقة مش موجودة' % slug); ok = False; continue
        db = _get('questions?select=question_no,question_text,correct_choice,answer_provenance,solution_ar,solution_en,%s'
                  '&paper_id=eq.%s' % (','.join(CHOICE_COLS), p['id']))
        existing = {c['question_no']: c for c in db}
        for c in db:
            PROV[(slug, c['question_no'])] = (c.get('answer_provenance') or '').strip()
        new = upd = conf = skip = 0
        dups, problems = set(), []
        for r in grp:
            qno = int(r.get('question_no') or 0)
            if qno in dups:
                conf += 1; problems.append((qno, 'رقم مكرر جوه الملف')); continue
            dups.add(qno)
            row = existing.get(qno)
            if not row:
                new += 1
                if expl:
                    conf += 1; problems.append((qno, 'السؤال مش موجود في الورقة — شرح بلا سؤال'))
                continue
            if expl:
                # شرح موجود بالفعل ⇒ متكتبهوش تاني (وكيلين ممكن يشتغلوا على نفس الورقة)
                if str(row.get('solution_ar') or '').strip() and not a.force:
                    skip += 1
                    continue
                # stored_key لازم يطابق نص أحد الاختيارات — وإلا بنكتب شرح على السؤال الغلط
                key = norm(r.get('stored_key'))
                opts = [norm(row.get(c)) for c in CHOICE_COLS if row.get(c)]
                if key and key not in opts:
                    best = max([SequenceMatcher(None, key, o).ratio() for o in opts] or [0])
                    if best < 0.90:
                        conf += 1
                        problems.append((qno, 'stored_key مش مطابق لأي اختيار (أقرب %.2f)' % best))
                        continue
                upd += 1
            else:
                # نفس القاعدة على دفعات الأسئلة: شرح موجود بالفعل مايتكتبش عليه
                if str(row.get('solution_ar') or '').strip() and not a.force and str(r.get('solution_ar') or '').strip():
                    skip += 1
                    continue
                a_, b_ = norm(r.get('question') or r.get('question_text')), norm(row.get('question_text'))
                if a_ and b_ and a_ != b_:
                    conf += 1; problems.append((qno, 'نص مختلف عن الموجود'))
                else:
                    upd += 1
        verdict = '✓ نضيف' if conf == 0 else '✗ %d مشكلة' % conf
        if conf:
            ok = False
        print('%s · %d new · %d upd · %d skipped · %d conflicts · %s'
              % (slug, new, upd, skip, conf, verdict))
        for pr in problems[:4]:
            print('     س%s: %s' % pr)
        plan.append((slug, grp))

    if not a.commit:
        print('— dry-run: مفيش أي كتابة. زوّد --commit للتنفيذ.')
        return 0 if ok else 1
    if not ok:
        print('!! فيه مشاكل — مفيش كتابة حتى مع --commit. صلّح الملف الأول.')
        return 1

    tmpdir = '/tmp/ingest'
    os.makedirs(tmpdir, exist_ok=True)
    total = 0
    for slug, grp in plan:
        out = []
        for r in grp:
            r = dict(r)
            if expl:
                body = {'question_no': int(r.get('question_no') or 0)}
                sol = compose_solution(r)
                if sol:
                    body['solution_ar'] = sol
                if str(r.get('solution_en') or '').strip():
                    body['solution_en'] = str(r['solution_en']).strip()
                if str(r.get('status') or 'ok').strip().lower() != 'ok':
                    body['flagged'] = True
                    reason = str(r.get('block_reason') or r.get('status') or '').strip()
                    old = PROV.get((slug, body['question_no']), '')
                    line = 'flag_reason: ' + reason
                    body['answer_provenance'] = (old + ' | ' + line) if old else line
                out.append(body)
                continue
            for k, v in list(r.items()):
                tgt = PACK_MAP.get(k) or extra.get(k)
                if tgt and tgt != k:
                    if not str(r.get(tgt) or '').strip():
                        r[tgt] = v
                    r.pop(k, None)
            for k in list(r.keys()):
                if k in META:
                    r.pop(k)
            r['question_no'] = int(r.get('question_no') or 0)
            out.append(r)
        for r in out:
            r['paper_slug'] = slug
        path = os.path.join(tmpdir, slug + '.json')
        json.dump({'questions': out}, open(path, 'w'), ensure_ascii=False)
        total += qload.upsert_questions(path)
    print('== اتكتب %d صف. شغّل: node tools/fetch-content.mjs ثم كوميت.' % total)
    return 0


if __name__ == '__main__':
    sys.exit(main())
