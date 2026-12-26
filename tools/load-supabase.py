#!/usr/bin/env python3
"""Turn the question-bank JSON files into the four Supabase content tables.

Dry run (default) writes payloads to ./out and prints a per-subject summary.
With --post and SUPABASE_SERVICE_KEY in the environment it upserts them.

Rows flagged by the collector are never published: they go to out/held-back.json
so they can be reviewed and fixed later.
"""
import argparse, json, os, re, sys, glob, urllib.request

SUBJECTS = {
    'الأحياء': 'biology', 'الكيمياء': 'chemistry', 'الفيزياء': 'physics', 'فيزياء': 'physics',
    'التاريخ': 'history', 'رياضيات': 'math', 'الرياضيات البحتة': 'math', 'الرياضيات التطبيقية': 'math',
    'الإحصاء': 'statistics', 'الجيولوجيا': 'geology',
    'biology': 'biology', 'chemistry': 'chemistry', 'physics': 'physics', 'history': 'history',
    'math': 'math', 'statistics': 'statistics', 'geology': 'geology',
    'biology_en': 'biology_en', 'chemistry_en': 'chemistry_en', 'physics_en': 'physics_en', 'math_en': 'math_en',
    'statistics_en': 'statistics_en', 'geology_en': 'geology_en',
}

META = {
    'biology':      ('الأحياء', 'science', 'فصل', 'فصول'),
    'chemistry':    ('الكيمياء', 'science', 'باب', 'أبواب'),
    'physics':      ('الفيزياء', 'science', 'باب', 'أبواب'),
    'math':         ('الرياضيات البحتة', 'science', 'باب', 'أبواب'),
    'statistics':   ('الإحصاء', 'arts', 'باب', 'أبواب'),
    'geology':      ('الجيولوجيا', 'science', 'باب', 'أبواب'),
    'history':      ('التاريخ', 'arts', 'فصل', 'فصول'),
    'biology_en':   ('Biology (English)', 'science', 'Chapter', 'Chapters'),
    'chemistry_en': ('Chemistry (English)', 'science', 'Chapter', 'Chapters'),
    'physics_en':   ('Physics (English)', 'science', 'Chapter', 'Chapters'),
    'math_en':      ('Math (English)', 'science', 'Chapter', 'Chapters'),
    'statistics_en':('Statistics (English)', 'arts', 'Chapter', 'Chapters'),
    'geology_en':   ('Geology (English)', 'science', 'Chapter', 'Chapters'),
}

ORD = {'الأول':1,'الاول':1,'الثاني':2,'الثانى':2,'الثالث':3,'الرابع':4,'الخامس':5,'السادس':6,
       'السابع':7,'الثامن':8,'التاسع':9,'العاشر':10}

def slug(text):
    s = re.sub(r'[^\w\u0600-\u06FF]+', '-', str(text)).strip('-').lower()
    return s or 'paper'

def key_terms_of(row, sid):
    kt = row.get('key_terms')
    if isinstance(kt, dict):
        lang = 'en' if str(sid).endswith('_en') else 'ar'
        picked = kt.get(lang) or kt.get('ar') or kt.get('en') or []
        return [str(x).strip() for x in picked if str(x).strip()]
    if isinstance(kt, list):
        return [str(x).strip() for x in kt if str(x).strip()]
    import re as _re
    return [x.strip() for x in _re.split(r'[،,؛;]', str(kt or '')) if x.strip()]

# A question that talks about a figure cannot be answered without one, so it is
# held back until its figure is bound to it.
FIGURE_REF = re.compile(r'الشكل|المقابل|الرسم|قطعة|منظر|المخطط|كما هو موضح|موضح بالشكل|figure|diagram|shown', re.I)

TYPE_MAP = {'اختيار من متعدد': 'mcq', 'مقالي': 'essay', 'mcq': 'mcq', 'essay': 'essay'}

def ordinal_of_label(label):
    for word, n in ORD.items():
        if word in str(label or ''):
            return n
    return None

def norm_type(value):
    return TYPE_MAP.get(str(value or '').strip(), 'mcq')

def is_flagged(row):
    return str(row.get('flagged', '')).strip().lower() in ('1', 'true', 'yes')

YEAR_RE = re.compile(r'(20[12][0-9])')

AR2LAT = {ord(c): str(i) for i, c in enumerate('٠١٢٣٤٥٦٧٨٩')}

def year_of(text, fallback=''):
    t = str(text or '').translate(AR2LAT)
    for m in YEAR_RE.finditer(t):
        y = int(m.group(1))
        if 2020 <= y <= 2027:
            return str(y)
    return fallback

def chapter_number(row, meta):
    ch = row.get('chapter')
    if isinstance(ch, (int, float)):
        return int(ch)
    s = str(ch or '').strip()
    if re.fullmatch(r'\d+', s):
        return int(s)
    for word, n in ORD.items():
        if word in s:
            return n
    return None

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--banks', default='/workspace/banks')
    ap.add_argument('--out', default='/workspace/load-out')
    ap.add_argument('--post', action='store_true')
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)

    files = sorted(glob.glob(os.path.join(args.banks, '*.json')))

    # Physics: the real ministry models arrive as physics_model<N>_2026.json and
    # replace the batch slices that carry the same model's label. Until a model
    # lands, its batch rows stay, so physics never goes empty.
    physics_real_models = set()
    for path in files:
        m = re.search(r'physics_model(\d+)_20\d\d\.json$', path)
        if m:
            physics_real_models.add(ORD.get('', 0) or int(m.group(1)))
    # history_batch*.json is a subset of history_all.json (checked: every batch
    # question appears in history_all). history_papers.json is an index.
    skip = lambda p: bool(re.search(r'history_batch\d+\.json$', p)) or p.endswith('history_papers.json')

    subjects, papers, chapters, questions, held = {}, {}, {}, [], []
    next_chapter_no = {}
    figures_on_disk = {os.path.basename(p) for p in glob.glob(os.path.join(args.banks, '*.webp'))}
    figures_on_disk |= {os.path.basename(p) for p in glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'figures', '*.webp'))}
    figures = set()
    for path in files:
        if skip(path):
            continue
        rows = json.load(open(path))
        if not isinstance(rows, list) or not rows:
            continue
        sid = SUBJECTS.get(str(rows[0].get('subject', '')).strip())
        if not sid:
            print('SKIP unknown subject', os.path.basename(path), rows[0].get('subject'))
            continue
        base = os.path.basename(path)[:-5]
        name, stream, unit, unit_plural = META[sid]
        subjects[sid] = {'slug': sid, 'name_ar': name, 'name_en': name if sid.endswith('_en') else '',
                         'stream': stream, 'unit_name': unit, 'unit_plural': unit_plural,
                         'sort_order': len(subjects)}
        labels = sorted({str(r.get('paper', '')).strip() for r in rows})
        # a combined source note ("دور أول ٢٣ ، استرشادي ٢٥") means one bank;
        # clean per-model labels mean one paper per label
        messy = len(labels) > 1 and any('،' in l for l in labels)
        if len(labels) > 1 and not messy:
            paper_of_row = {l: f'{slug(base)}-{i + 1}' for i, l in enumerate(labels)}
            for l in labels:
                y = year_of(l) or year_of(base) or ('2026' if sid.endswith('_en') else '')
                papers[f'{sid}/{paper_of_row[l]}'] = {'subject_slug': sid, 'slug': paper_of_row[l], 'label': l,
                                                      'year': y or '', 'kind': 'model', 'url': ''}
        else:
            y = year_of(labels[0]) or year_of(base) or ('2026' if sid.endswith('_en') else '')
            label = f'بنك {y or ""}'.strip() if messy else labels[0]
            paper_of_row = {l: slug(base) for l in labels}
            papers[f'{sid}/{slug(base)}'] = {'subject_slug': sid, 'slug': slug(base), 'label': label,
                                             'year': y or '', 'kind': 'bank' if messy else 'model', 'url': ''}
        for r in rows:
            img = str(r.get('image') or '').strip()
            qid_for_img = f'{paper_of_row.get(str(r.get("paper", "")).strip(), slug(base))}-{r.get("question_no")}'
            if img:
                # canonical name: the question's external_id, so a figure always
                # binds to exactly one row
                old = os.path.basename(img)
                img = f'/figures/{qid_for_img}.webp'
                src = os.path.join(args.banks, old)
                dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'figures', f'{qid_for_img}.webp')
                if os.path.exists(src) and not os.path.exists(dst):
                    os.makedirs(os.path.dirname(dst), exist_ok=True)
                    import shutil as _sh
                    _sh.copyfile(src, dst)
            img_missing = bool(img) and os.path.basename(img) not in figures_on_disk
            if img and img_missing:
                held.append({'file': base, 'subject': sid, 'paper': label,
                             'question_no': r.get('question_no'), 'reason': 'ملف الشكل مش موجود',
                             'flag_reason': r.get('flag_reason'),
                             'question_text': str(r.get('question_text') or '')[:160]})
                continue
            if sid == 'physics' and not base.startswith('physics_model') and (ordinal_of_label(label) in physics_real_models):
                continue  # a real model for this paper has landed; the slice is retired
            if FIGURE_REF.search(str(r.get('question_text') or '')) and not img:
                held.append({'file': base, 'subject': sid, 'paper': label,
                             'question_no': r.get('question_no'), 'reason': 'الشكل مش مربوط',
                             'flag_reason': r.get('flag_reason'),
                             'question_text': str(r.get('question_text') or '')[:160]})
                continue
            if is_flagged(r):
                held.append({'file': base, 'subject': sid, 'paper': label,
                             'question_no': r.get('question_no'), 'reason': 'معلّم من جامع المحتوى',
                             'flag_reason': r.get('flag_reason'),
                             'question_text': str(r.get('question_text') or '')[:160]})
                continue
            ch_name = str(r.get('chapter') or '').strip()
            if ch_name.startswith('الفصل') or ch_name.startswith('الباب'):
                ch_name = ch_name.split(':', 1)[-1].strip() if ':' in ch_name else ch_name
            ch_name = ch_name or f'{unit} 1'
            n = chapter_number(r, META[sid])
            if n is None:
                n = next_chapter_no.setdefault(sid, [1])[0]
                next_chapter_no[sid][0] = n + 1
            ckey = f'{sid}/{ch_name}'
            if ckey not in chapters:
                chapters[ckey] = {'subject_slug': sid, 'number': n, 'name_ar': ch_name, 'sort_order': n}
            if img:
                figures.add(os.path.basename(img))
            row_paper = paper_of_row.get(str(r.get('paper', '')).strip(), slug(base))
            qid = f'{row_paper}-{r.get("question_no")}'
            questions.append({
                'external_id': qid,
                'subject_slug': sid,
                'paper_slug': paper_of_row.get(str(r.get('paper', '')).strip(), slug(base)),
                'chapter_number': n,
                'chapter_name': ch_name,
                'question_no': r.get('question_no'),
                'type': norm_type(r.get('type')),
                'question_text': str(r.get('question_text') or '').strip(),
                'choice_a': r.get('choice_a'), 'choice_b': r.get('choice_b'),
                'choice_c': r.get('choice_c'), 'choice_d': r.get('choice_d'),
                'correct_choice': r.get('correct_choice'),
                'solution_ar': r.get('solution_ar'),
                'hint_ar': r.get('hint_ar'),
                'final_answer': r.get('final_answer'),
                'key_terms': key_terms_of(r, sid),
                'image': img,
                'image_alt': r.get('image_alt') or '',
                'flagged': False,
                'flag_reason': None,
            })

    seen_keys = set()
    uniq = []
    dupes = 0
    for q in questions:
        k = (q['paper_slug'], q['question_no'])
        if k in seen_keys:
            dupes += 1
            continue
        seen_keys.add(k)
        uniq.append(q)
    questions = uniq

    have = {os.path.basename(p) for p in glob.glob(os.path.join(args.banks, '*.webp'))}
    have |= {os.path.basename(p) for p in glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'figures', '*.webp'))}
    missing_figs = sorted(figures - have)
    unused_figs = sorted(have - figures)
    no_terms = sum(1 for q in questions if q['type'] == 'essay' and not q['key_terms'])

    def dump(name, data):
        with open(os.path.join(args.out, name), 'w', encoding='utf-8') as fh:
            json.dump(data, fh, ensure_ascii=False, indent=1)

    dump('subjects.json', list(subjects.values()))
    dump('papers.json', list(papers.values()))
    dump('chapters.json', list(chapters.values()))
    dump('questions.json', questions)
    dump('held-back.json', held)

    per = {}
    for q in questions:
        per.setdefault(q['subject_slug'], {'loaded': 0, 'held': 0, 'papers': set(), 'chapters': set()})
        per[q['subject_slug']]['loaded'] += 1
        per[q['subject_slug']]['papers'].add(q['paper_slug'])
        per[q['subject_slug']]['chapters'].add(q['chapter_number'])
    for h in held:
        per.setdefault(h['subject'], {'loaded': 0, 'held': 0, 'papers': set(), 'chapters': set()})
        per[h['subject']]['held'] += 1

    print(f'{"subject":14} {"loaded":>7} {"held":>6} {"papers":>7} {"chapters":>9}')
    for sid in sorted(per):
        p = per[sid]
        print(f'{sid:14} {p["loaded"]:7} {p["held"]:6} {len(p["papers"]):7} {len(p["chapters"]):9}')
    print(f'{"TOTAL":14} {len(questions):7} {len(held):6} {len(papers):7} {len(chapters):9}')
    print(f'\nfigures referenced {len(figures)}, present {len(have)}, missing {len(missing_figs)}, unused {len(unused_figs)}')
    if missing_figs:
        print('missing (first 8):', missing_figs[:8])
    if unused_figs:
        print('unused (first 8):', unused_figs[:8])
    print(f'essay questions without key_terms: {no_terms}')
    print(f'duplicate (paper, question_no) rows dropped: {dupes}')

    if args.post:
        key = os.environ.get('SUPABASE_SERVICE_KEY')
        url = os.environ.get('SUPABASE_URL', 'https://ylsxufyurxyfojgwywbg.supabase.co')
        if not key:
            sys.exit('SUPABASE_SERVICE_KEY is not set; content tables reject the anon key')
        print('\nposting is not wired yet — the schema still needs the columns listed in the report')

if __name__ == '__main__':
    main()
