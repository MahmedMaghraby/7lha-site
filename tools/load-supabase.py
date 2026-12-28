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
    # البكالوريا: مواد نزلت بعد ما اللودر اتكتب، فكانت بتتخطى كلها
    'اللغة العربية': 'arabic', 'arabic': 'arabic',
    'الجغرافيا': 'geography', 'geography': 'geography',
    'البرمجة والذكاء الاصطناعي': 'programming-ai', 'programming-ai': 'programming-ai',
    'programming-ai_en': 'programming-ai_en', 'physics_bac2_en': 'physics_bac2_en',
}

META = {
    'biology':      ('الأحياء', 'science', 'فصل', 'فصول'),
    'chemistry':    ('الكيمياء', 'science', 'باب', 'أبواب'),
    'physics':      ('الفيزياء', 'science', 'باب', 'أبواب'),
    'math':         ('الرياضيات البحتة', 'science', 'باب', 'أبواب'),
    'statistics':   ('الإحصاء', 'arts', 'باب', 'أبواب'),
    'geology':      ('الجيولوجيا', 'science', 'باب', 'أبواب'),
    'history':      ('التاريخ', 'arts', 'فصل', 'فصول'),
    'geography':    ('الجغرافيا', 'arts', 'وحدة', 'وحدات'),
    'arabic':       ('اللغة العربية', 'arts', 'باب', 'أبواب'),
    'biology_en':   ('Biology (English)', 'science', 'Chapter', 'Chapters'),
    'chemistry_en': ('Chemistry (English)', 'science', 'Chapter', 'Chapters'),
    'physics_en':   ('Physics (English)', 'science', 'Chapter', 'Chapters'),
    'math_en':      ('Math (English)', 'science', 'Chapter', 'Chapters'),
    'statistics_en':('Statistics (English)', 'arts', 'Chapter', 'Chapters'),
    'geology_en':   ('Geology (English)', 'science', 'Chapter', 'Chapters'),
    'programming-ai':    ('البرمجة والذكاء الاصطناعي', 'science', 'وحدة', 'وحدات'),
    'programming-ai_en': ('Programming and Artificial Intelligence', 'science', 'وحدة', 'وحدات'),
    'physics_bac2_en':   ('Physics (Baccalaureate)', 'science', 'وحدة', 'وحدات'),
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

# Papers nobody could trace to a source. Kept in the archive, never published:
# a physics paper with no known origin is how wrong answers got in before.
UNSOURCED_PAPERS = {'نموذج تدريبي (2)'}

# A second copy of a paper we already publish in full: same printed
# model, different mirror. Retired so its questions are not served twice.
RETIRED_BANKS = {'physics-batch9'}

# The figure agent checked these pages by eye and the paper has no drawing:
# they publish as figure-less, never as "waiting for a figure".
NO_DRAWING = ({'physics-batch1-13'}
              | {f'bio_2025_models-{n}' for n in (19, 30, 78, 79, 135, 137)}
              | {f'physics_model9_2026-{n}' for n in (1, 2, 7, 9, 11, 12, 13, 16, 18, 20, 23, 24, 25, 26, 27, 28, 30, 31, 35, 38, 41, 42)}
              | {f'physics_model6_2026-{n}' for n in (4, 6, 9, 10, 11, 12, 18, 22, 23, 24, 25, 26, 27, 28, 29, 30, 44, 45)}
              | {'statistics_model1-15', 'statistics_model1-30', 'math_model2_2026-3'}) | {f'physics_model7_2026-{n}' for n in
    (1, 2, 5, 11, 15, 17, 18, 19, 21, 22, 24, 26, 27, 29, 30, 31, 33, 37, 38, 41, 42, 43, 45, 46)}

# No embedded drawing was found on these pages, but it was not verified, so they
# stay held rather than being published as figure-less on a guess.
UNVERIFIED_NO_DRAWING = {'bio_model2_2026-24', 'bio_model2_2026-26', 'bio_model3_2026-6', 'bio_model3_2026-18',
}

# The figure agent delivered a crop that is unusable (it bleeds the neighbouring
# question stems), so the row must not publish figure-less while a clean crop is
# still coming.
CROP_NEEDS_REDO = set()

# Flags the collector itself resolved: the row's own derivation beats the
# third-party answer key that came with the PDF, so the row publishes.
PUBLISH_DESPITE_FLAG = {'physics_model9_2026-6', 'physics_model9_2026-35'}

# Banks that landed before their drawings did. Every row in them declares a
# figure, so publishing now would either serve a question with no figure or
# label it "no drawing in the paper" when the drawing exists. They wait, and the
# physics batch slice carrying the same label stays in place until they land.
PENDING_FIGURE_BANKS = set()

# Partial banks that already name their drawings: a row waits for its own file
# even when the stem does not talk about the figure.
STRICT_MISSING = set()

PROV_PAREN = re.compile(r'\([^)]*(?:مرآة|إعادة نشر|نسخة|\.pdf|\.com|\.net|Drive|Physics_AR|nezakr|moadla|aloostaz)[^)]*\)', re.I)

def clean_name(label, year):
    """The paper's own name, without the mirror or the capture date."""
    t = str(label or '').strip()
    if re.fullmatch(r'[a-z0-9._-]+', t, re.I):
        return t
    first = re.split(r'\s*[\u2014\u2013]\s*', t)[0].strip()
    first = PROV_PAREN.sub('', first).strip(' -\u2014\u2013')
    first = re.sub(r'\s{2,}', ' ', first)
    if not re.search(r'[0-9\u0660-\u0669]{4}', first):
        y = str(year or '').strip()
        if y:
            first = f'{first} {y}'
    return first or t

PAPER_PDF = {
    'history_all-1': 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/History_3_Secondary_1.pdf',
    'history_all-4': 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/History_3_Secondary_2.pdf',
'bio_model1_2026': 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Biology_AR_3_Secondary_1.pdf', 'bio_model2_2026': 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Biology_AR_3_Secondary_2.pdf', 'chem_model1_2026': 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Chemistry_AR_3_Secondary_1.pdf', 'chem_model2_2026': 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Chemistry_AR_3_Secondary_2.pdf', 'physics-batch1': 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Physics_AR_3_Secondary_1.pdf', 'physics-batch2': 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Physics_AR_3_Secondary_1.pdf', 'physics-batch3': 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Physics_AR_3_Secondary_1.pdf', 'physics-batch4': 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Physics_AR_3_Secondary_2.pdf', 'physics-batch5': 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Physics_AR_3_Secondary_2.pdf', 'physics-batch6': 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Physics_AR_3_Secondary_2.pdf'}

AR_LETTER = {'a': 'أ', 'b': 'ب', 'c': 'ج', 'd': 'د', 'e': 'هـ'}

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
    years = [int(m.group(1)) for m in YEAR_RE.finditer(t) if 2020 <= int(m.group(1)) <= 2027]
    # "2025/2026" is the 2026 school year
    return str(max(years)) if years else fallback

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

# A paper with no printed scheme falls back to this one. It is in the table
# itself, labelled "افتراض لما الدرجات مش مطبوعة", so the fallback is visible
# in the data rather than buried in this file.
# ترتيب الوحدات الثابت لمادة، للي كتابها مرتّب مش زي ترتيب الأسئلة في الورقة.
# الجغرافيا: الورقة ٢٠٢٣ بتبدأ بـ«العلاقات الدولية» فلو اتقرأت الأول الوحدات
# بتترقّم ٤،٣،٢،١. الترتيب هنا هو ترتيب كتاب الوزارة، مش ترتيب الملفات.
CHAPTER_ORDER = {
    'geography': [
        'الدولة في الجغرافيا السياسية',
        'المشكلات السياسية',
        'التكتلات الاقتصادية والأحلاف العسكرية',
        'العلاقات الدولية والنظام الدولي الجديد',
    ],
}

DEFAULT_MARK_SCHEME = 'flat_1'


def _supabase_get(key, url, path):
    req = urllib.request.Request(f'{url}/rest/v1/{path}',
                                 headers={'apikey': key, 'Authorization': f'Bearer {key}'})
    with urllib.request.urlopen(req, timeout=30) as fh:
        return json.load(fh)


def fetch_mark_rules(path=None):
    """The mark rules: every scheme, and which scheme each paper prints.

    A mark typed into a row is a value somebody wrote once; the scheme is what
    the paper prints ("1-32 بدرجة، 33-44 بدرجتين"). Deriving the mark here is
    the difference between a new question arriving with its printed mark and
    arriving with whatever the collector guessed, which nobody would notice.

    Two things are read: the mark_schemes table (the rule per scheme) and the
    papers table (which scheme each paper already prints). A bank file does not
    carry the scheme, so without the second read every paper would silently
    fall back to the flat default and a 47-mark ministry paper would load as 35.
    The anon key can read neither, so this needs the service key, or a snapshot
    taken with --dump-marks.
    """
    if path:
        with open(path, encoding='utf-8') as fh:
            blob = json.load(fh)
        if isinstance(blob, list):  # just the table, no paper bindings
            rows, paper_rows = blob, []
        else:
            rows = blob.get('schemes') or []
            paper_rows = blob.get('papers') or {}
            if isinstance(paper_rows, dict):
                paper_rows = [{'slug': k, 'mark_scheme': v} for k, v in paper_rows.items()]
    else:
        key = os.environ.get('SUPABASE_SERVICE_KEY')
        if not key:
            sys.exit('mark_schemes cannot be read with the anon key: set SUPABASE_SERVICE_KEY, '
                     'or pass --mark-schemes with a snapshot taken by --dump-marks. Without the '
                     'scheme every question would ship with a guessed mark, which is what this replaced.')
        url = os.environ.get('SUPABASE_URL', 'https://ylsxufyurxyfojgwywbg.supabase.co').rstrip('/')
        try:
            rows = _supabase_get(key, url, 'mark_schemes?select=*')
            paper_rows = _supabase_get(key, url, 'papers?select=slug,mark_scheme')
        except Exception as exc:
            sys.exit(f'mark_schemes: could not read the tables ({exc})')
    schemes = {}
    for row in rows:
        slug_ = str(row.get('slug') or '').strip()
        if slug_:
            schemes[slug_] = row
    if not schemes:
        sys.exit('mark_schemes came back empty: a load with no scheme has no marks at all')
    printed = {}
    for row in paper_rows or []:
        slug_ = str(row.get('slug') or '').strip()
        scheme_ = str(row.get('mark_scheme') or '').strip()
        if slug_ and scheme_:
            printed[slug_] = scheme_
    return schemes, printed


def printed_no(row):
    """رقم السؤال كما هو مطبوع في الورقة، لو البنك سجّله.

    رقم البنك (question_no) هو اللي بيتعمل بيه external_id، وبيختلف عن المطبوع
    لما الورقة تتقسّم أو تترقّم من جديد. حجب صف كان بيتأخر لأن اللي بيبلّغ
    بيشوف الرقم المطبوع ومش لاقيه في الداتا. القيمة دي بتتخزن جانب رقم البنك،
    ومش بنخمّنها: لو البنك مش قايلها تفضل فاضية.
    """
    for key in ('printed_number', 'printed_no', 'printed'):
        v = row.get(key)
        if v is None or str(v).strip() == '':
            continue
        try:
            return int(v)
        except (TypeError, ValueError):
            m = re.search(r'\d+', str(v).translate(AR2LAT))
            if m:
                return int(m.group(0))
    return None


def marks_for(scheme, question_no):
    """The mark the paper prints for this question number, or None.

    None means the number is outside every section of the scheme. That is never
    a mark to guess: the row is held and listed, because a question published
    with the wrong mark is exactly the silent error this exists to stop.
    """
    try:
        n = int(question_no)
    except (TypeError, ValueError):
        return None
    for sec in scheme.get('sections') or []:
        try:
            lo, hi, marks = int(sec['from']), int(sec['to']), int(sec['marks'])
        except (KeyError, TypeError, ValueError):
            continue
        if lo <= n <= hi:
            return marks
    return None


def verify_figure_manifest(root):
    """Every committed figure must match its stamp, and nothing may sit unstamped.

    The figure maps always had a manifest, so a swapped map stopped the run. The
    images had none, so one agent could overwrite another agent's cut at the same
    path and nothing noticed: same name, different bytes, and the site keeps
    serving whatever was committed last. This is the same guard for the images.
    A deliberate re-cut is not a failure, so it has to be named:
    tools/stamp_figures.py --update <name> re-stamps it in a commit that says so.
    """
    import hashlib as _h
    manifest = os.path.join(root, 'tools', 'figures-manifest.txt')
    if not os.path.exists(manifest):
        raise SystemExit('STOP: tools/figures-manifest.txt is missing, so a changed '
                         'figure cannot be detected. Restore it or run tools/stamp_figures.py.')
    listed = {}
    for line in open(manifest, encoding='utf-8'):
        line = line.strip()
        if not line or line.startswith('#'):
            continue
        digest, path = line.split(None, 1)
        listed[path.strip()] = digest
    figdir = os.path.join(root, 'public', 'figures')
    on_disk = ({'public/figures/' + n for n in os.listdir(figdir) if n.lower().endswith('.webp')}
               if os.path.isdir(figdir) else set())
    missing = sorted(p for p in listed if p not in on_disk)
    unlisted = sorted(p for p in on_disk if p not in listed)
    changed = []
    for p in sorted(set(listed) & on_disk):
        got = _h.sha256(open(os.path.join(root, p), 'rb').read()).hexdigest()
        if got != listed[p]:
            changed.append(p)
    if missing or unlisted or changed:
        raise SystemExit(
            'STOP: the figures do not match tools/figures-manifest.txt.\n'
            '  changed (a file that was already stamped, re-cut): %s\n'
            '  missing (stamped but not on disk): %s\n'
            '  unstamped (on disk, not in the manifest): %s\n'
            'A re-cut is a decision, not an accident: name it with '
            'tools/stamp_figures.py --update <name>, or --add for a new figure.'
            % (', '.join(changed[:6]) or 'none', ', '.join(missing[:6]) or 'none',
               ', '.join(unlisted[:6]) or 'none'))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--banks', default='/workspace/banks')
    ap.add_argument('--out', default='/workspace/load-out')
    # The maps live in the repo, not on someone's disk: a crop on a disk is not
    # a crop, and a map on a disk is not a map. They are the authority for which
    # questions have a drawing, so they are versioned with the figures they
    # describe and replaced in the same commit when the figure agent re-cuts.
    default_maps = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'figure-maps')
    ap.add_argument('--maps', default=default_maps, help='folder with the figure agents mapping CSVs')
    ap.add_argument('--post', action='store_true')
    ap.add_argument('--mark-schemes', default=None,
                    help='JSON copy of the mark_schemes table, for a run without SUPABASE_SERVICE_KEY')
    ap.add_argument('--dump-marks', default=None,
                    help='write the mark rules to this file and stop, so a run without the service key can use them')
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    schemes, printed_schemes = fetch_mark_rules(args.mark_schemes)
    if args.dump_marks:
        with open(args.dump_marks, 'w', encoding='utf-8') as fh:
            json.dump({'schemes': list(schemes.values()), 'papers': printed_schemes}, fh, ensure_ascii=False, indent=1)
        print(f'wrote {len(schemes)} mark schemes and {len(printed_schemes)} paper bindings to {args.dump_marks}')
        return

    files = sorted(glob.glob(os.path.join(args.banks, '*.json')))

    # Physics: the real ministry models arrive as physics_model<N>_2026.json and
    # replace the batch slices that carry the same model's label. Until a model
    # lands, its batch rows stay, so physics never goes empty.
    physics_real_models = set()
    for path in files:
        if os.path.basename(path)[:-5] in PENDING_FIGURE_BANKS:
            continue
        m = re.search(r'physics_model(\d+)_20\d\d\.json$', path)
        if m:
            physics_real_models.add(ORD.get('', 0) or int(m.group(1)))
    # history_batch*.json is a subset of history_all.json (checked: every batch
    # question appears in history_all). history_papers.json is an index.
    skip = lambda p: (bool(re.search(r'history_batch\d+\.json$', p))
                       or p.endswith('history_papers.json')
                       or os.path.basename(p)[:-5] in RETIRED_BANKS)

    subjects, papers, chapters, questions, held = {}, {}, {}, [], []
    # which scheme each paper prints, taken from the bank rows when they say so
    paper_scheme = {}
    next_chapter_no = {}
    # The figure agent's mapping files are the authority for "this paper has a
    # drawing for this question". A row that refers to a figure and is not in
    # here never had one, so it publishes as figure-less instead of being held.
    # A partial set of maps is worse than none: it passes every check and
    # silently resolves half the figures, so the set is checked against the
    # manifest before anything is read. An empty folder used to mean "no
    # drawings known" and quietly held forty-three rows.
    map_files = sorted(glob.glob(os.path.join(args.maps, '*.csv')))
    if not map_files:
        sys.exit(f'no figure maps in {args.maps}: the maps decide which questions have a drawing, '
                 'and without them rows get held that have pictures. Restore the folder.')
    manifest_path = os.path.join(args.maps, 'MANIFEST.txt')
    if not os.path.exists(manifest_path):
        sys.exit(f'no MANIFEST.txt in {args.maps}: without the list of maps the folder belongs with, '
                 'a half-delivered set would pass as complete and resolve half the figures.')
    # The manifest is the figure agent's, not ours: sha256, row count, filename.
    # Names alone cannot catch two maps exchanged, which keeps every count right
    # and silently rebinds two questions to the wrong pictures. So a file that
    # does not hash to what the manifest says stops the load, and so does a file
    # in the folder the manifest does not name.
    wanted = []
    for line in open(manifest_path, encoding='utf-8'):
        s = line.strip()
        if not s or s.startswith('#'):
            continue
        parts = s.split()
        if len(parts) < 3:
            sys.exit(f'MANIFEST.txt line is not "<sha256> <rows> <filename>": {s!r}')
        wanted.append({'sha256': parts[0].lower(), 'rows': int(parts[1]), 'name': parts[2]})
    if not wanted:
        sys.exit(f'MANIFEST.txt in {args.maps} names no maps')
    have = {os.path.basename(p) for p in map_files}
    absent = [w['name'] for w in wanted if w['name'] not in have]
    if absent:
        sys.exit(f'{len(absent)} figure maps named in MANIFEST.txt are not in {args.maps}: '
                 f'{absent}. A partial set rebinds rows to the wrong figure, so nothing is loaded.')
    unnamed = sorted(have - {w['name'] for w in wanted})
    if unnamed:
        sys.exit(f'{len(unnamed)} files in {args.maps} are not named by MANIFEST.txt: {unnamed}. '
                 'An unnamed map is either a stale generation or a new one the manifest has not caught up with.')
    import hashlib
    for w in wanted:
        path = os.path.join(args.maps, w['name'])
        digest = hashlib.sha256(open(path, 'rb').read()).hexdigest()
        if digest != w['sha256']:
            sys.exit(f'{w["name"]} does not match MANIFEST.txt (sha256 {digest[:12]} on disk, '
                     f'{w["sha256"][:12]} in the manifest). Regenerating the manifest from this copy would '
                     'only record whatever it now holds: the map has to come from the figure agent again.')
        rows = len([l for l in open(path, encoding='utf-8').read().splitlines()[1:] if l.strip()])
        if rows != w['rows']:
            sys.exit(f'{w["name"]} has {rows} rows but MANIFEST.txt says {w["rows"]}')
    print(f'figure maps: {len(wanted)} files, all matching MANIFEST.txt, from {args.maps}')
    has_figure = set()
    for csv_path in map_files:
        with open(csv_path, encoding='utf-8') as fh:
            for line in fh.read().splitlines()[1:]:
                first = line.split(',')[0].strip()
                if first:
                    has_figure.add(first)

    verify_figure_manifest(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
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
                                                      'name_ar': clean_name(l, y), 'year': y or '', 'kind': 'model', 'url': PAPER_PDF.get(paper_of_row[l], '')}
        else:
            y = year_of(labels[0]) or year_of(base) or ('2026' if sid.endswith('_en') else '')
            label = f'بنك {y or ""}'.strip() if messy else labels[0]
            paper_of_row = {l: slug(base) for l in labels}
            papers[f'{sid}/{slug(base)}'] = {'subject_slug': sid, 'slug': slug(base), 'label': label,
                                             'name_ar': clean_name(label, y), 'year': y or '',
                                             'kind': 'bank' if messy else 'model',
                                             'url': PAPER_PDF.get(slug(base), '')}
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
            # a delivered figure binds even when the row never named one: the
            # mapping plus the file is the binding
            if not img and qid_for_img in has_figure and f'{qid_for_img}.webp' in figures_on_disk:
                img = f'/figures/{qid_for_img}.webp'
            img_missing = bool(img) and os.path.basename(img) not in figures_on_disk
            if img and img_missing:
                if (FIGURE_REF.search(str(r.get('question_text') or '')) or base in STRICT_MISSING) and qid_for_img not in NO_DRAWING:
                    held.append({'file': base, 'subject': sid, 'paper': label,
                                 'question_no': r.get('question_no'), 'reason': 'ملف الشكل مش موجود',
                                 'flag_reason': r.get('flag_reason'),
                                 'question_text': str(r.get('question_text') or '')[:160]})
                    continue
                img = ''
            if base in PENDING_FIGURE_BANKS:
                held.append({'file': base, 'subject': sid, 'paper': label,
                             'question_no': r.get('question_no'), 'reason': 'مستني ملفات الشكل',
                             'flag_reason': r.get('flag_reason'),
                             'question_text': str(r.get('question_text') or '')[:160]})
                continue
            if str(label).strip() in UNSOURCED_PAPERS:
                held.append({'file': base, 'subject': sid, 'paper': label,
                             'question_no': r.get('question_no'), 'reason': 'الورقة من غير مصدر معروف',
                             'flag_reason': r.get('flag_reason'),
                             'question_text': str(r.get('question_text') or '')[:160]})
                continue
            if sid == 'physics' and not base.startswith('physics_model') and (ordinal_of_label(label) in physics_real_models):
                continue  # a real model for this paper has landed; the slice is retired
            if qid_for_img in CROP_NEEDS_REDO and not img:
                held.append({'file': base, 'subject': sid, 'paper': label,
                             'question_no': r.get('question_no'), 'reason': 'الشكل محتاج قص تاني',
                             'flag_reason': r.get('flag_reason'),
                             'question_text': str(r.get('question_text') or '')[:160]})
                continue
            if FIGURE_REF.search(str(r.get('question_text') or '')) and not img:
                if qid_for_img in UNVERIFIED_NO_DRAWING:
                    held.append({'file': base, 'subject': sid, 'paper': label,
                                 'question_no': r.get('question_no'), 'reason': 'الشكل مش متأكد إنه مش موجود',
                                 'flag_reason': r.get('flag_reason'),
                                 'question_text': str(r.get('question_text') or '')[:160]})
                    continue
                if qid_for_img in NO_DRAWING or qid_for_img not in has_figure:
                    pass  # confirmed, or never had one: publish figure-less
                else:
                    held.append({'file': base, 'subject': sid, 'paper': label,
                                 'question_no': r.get('question_no'), 'reason': 'الشكل مش مربوط',
                                 'flag_reason': r.get('flag_reason'),
                                 'question_text': str(r.get('question_text') or '')[:160]})
                    continue
            if is_flagged(r) and qid_for_img not in PUBLISH_DESPITE_FLAG:
                held.append({'file': base, 'subject': sid, 'paper': label,
                             'question_no': r.get('question_no'), 'reason': 'معلّم من جامع المحتوى',
                             'flag_reason': r.get('flag_reason'),
                             'question_text': str(r.get('question_text') or '')[:160]})
                continue
            ch_name = str(r.get('chapter') or '').strip()
            if ch_name.startswith('الفصل') or ch_name.startswith('الباب'):
                ch_name = ch_name.split(':', 1)[-1].strip() if ':' in ch_name else ch_name
            # الشابتر وحدة التجميع: السؤال لازم يعرف تابعلأي باب، ومفيش سؤال
            # بيتنشر من غير باب. البنك اللي اسم بابه مش مطابق لاسم في المادة
            # بيتوقف صفه في held-back.json بسببه، بدل ما ينشر على أول باب
            # (وده كان بيحط السؤال في باب غلط من غير ما حد ياخد باله).
            if not ch_name:
                held.append({'file': base, 'subject': sid, 'paper': label,
                             'question_no': r.get('question_no'), 'reason': 'السؤال مالوش باب',
                             'flag_reason': r.get('flag_reason'),
                             'question_text': str(r.get('question_text') or '')[:160]})
                continue
            n = chapter_number(r, META[sid])
            if n is None:
                fixed = CHAPTER_ORDER.get(sid) or []
                for i, nm in enumerate(fixed, 1):
                    if nm.strip() == ch_name.strip():
                        n = i
                        break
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
            declared = str(r.get('mark_scheme') or '').strip()
            if declared and not paper_scheme.get(row_paper):
                paper_scheme[row_paper] = declared
            scheme_slug = paper_scheme.get(row_paper) or printed_schemes.get(row_paper) or DEFAULT_MARK_SCHEME
            scheme = schemes.get(scheme_slug)
            if scheme is None:
                sys.exit(f'{row_paper} prints mark scheme {scheme_slug!r}, which is not in mark_schemes '
                         f'({", ".join(sorted(schemes))}). A paper whose scheme is unknown cannot load: '
                         'every mark in it would be a guess.')
            marks = marks_for(scheme, r.get('question_no'))
            if marks is None:
                held.append({'file': base, 'subject': sid, 'paper': label,
                             'question_no': r.get('question_no'),
                             'reason': f'السؤال {r.get("question_no")} مش داخل في أي شريحة من {scheme_slug}',
                             'flag_reason': r.get('flag_reason'),
                             'question_text': str(r.get('question_text') or '')[:160]})
                continue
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
                'choice_e': r.get('choice_e') or r.get('choice_5'),
                'correct_choice': AR_LETTER.get(str(r.get('correct_choice') or '').strip().lower(),
                                                r.get('correct_choice')),
                'solution_ar': r.get('solution_ar'),
                'hint_ar': r.get('hint_ar'),
                'final_answer': r.get('final_answer'),
                'key_terms': key_terms_of(r, sid),
                'image': img,
                'image_alt': r.get('image_alt') or '',
                'flagged': False,
                'flag_reason': ('الشكل غير موجود في الورقة الأصلية'
                                if (FIGURE_REF.search(str(r.get('question_text') or '')) and not img) else None),
                # مش مكتوبة في الداتا: محسوبة من mark_schemes بالشريحة اللي السؤال واقع فيها
                'marks': marks,
                'mark_scheme': scheme_slug,
                # رقم الورقة المطبوع جانب رقم البنك
                'printed_number': printed_no(r),
            })

    # two papers in the same subject cannot share a display name: the site builds
    # its paper URLs from it
    by_name = {}
    for pkey, pv in papers.items():
        by_name.setdefault((pv['subject_slug'], pv.get('name_ar') or pv['label']), []).append(pkey)
    for (_sid, nm), keys in by_name.items():
        if len(keys) < 2:
            continue
        for i, pkey in enumerate(sorted(keys)):
            pv = papers[pkey]
            host = re.search(r'([a-z0-9-]+\.[a-z]{2,})', str(pv['label']), re.I)
            suffix = ('مرآة ' + host.group(1)) if host else f'نسخة {i + 1}'
            pv['name_ar'] = f'{nm} — {suffix}'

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

    # a paper or chapter with nothing published is not shown at all
    used_papers = {q['paper_slug'] for q in questions}
    used_chapters = {(q['subject_slug'], q['chapter_name']) for q in questions}
    papers = {k: v for k, v in papers.items() if v['slug'] in used_papers}
    chapters = {k: v for k, v in chapters.items() if (v['subject_slug'], v['name_ar']) in used_chapters}

    # الورقة: مجموع أسئلتها من نفس الشرائح، مش رقم مكتوب في الداتا. ورقة من غير
    # أسئلة مالهاش مجموع خالص، وده مقصود: الأوراق التلاتة اللي مجموعها فاضي
    # بتفضل فاضية.
    total_of = {}
    for q in questions:
        total_of[q['paper_slug']] = total_of.get(q['paper_slug'], 0) + q['marks']
    for pv in papers.values():
        pv['mark_scheme'] = paper_scheme.get(pv['slug']) or printed_schemes.get(pv['slug']) or DEFAULT_MARK_SCHEME
        pv['marks_source'] = schemes[pv['mark_scheme']].get('marks_source') or ''
        pv['total_marks'] = total_of.get(pv['slug'])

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
    per_mark = {}
    for q in questions:
        per_mark[q['marks']] = per_mark.get(q['marks'], 0) + 1
    no_total = sorted(pv['slug'] for pv in papers.values() if pv['total_marks'] is None)
    on_default = sorted(pv['slug'] for pv in papers.values() if pv['mark_scheme'] == DEFAULT_MARK_SCHEME)
    print(f'\nmarks from mark_schemes ({", ".join(sorted(schemes))}): {len(questions)} questions -> '
          + ', '.join(f'{m} mark(s) x{n}' for m, n in sorted(per_mark.items())))
    print(f'paper totals computed from those marks: {len(papers) - len(no_total)}'
          f' | left empty, no questions: {len(no_total)}' + (f' {no_total}' if no_total else ''))
    print(f'papers on the {DEFAULT_MARK_SCHEME} fallback (no scheme printed): {len(on_default)}')
    no_printed = [q['external_id'] for q in questions if q['printed_number'] is None]
    differs = [q['external_id'] for q in questions
               if q['printed_number'] is not None and int(q['printed_number']) != int(q['question_no'])]
    print(f'printed_number carried from the bank: {len(questions) - len(no_printed)} of {len(questions)}'
          + (f' | missing: {len(no_printed)}' if no_printed else '')
          + (f' | differs from the bank number: {len(differs)} {differs[:6]}' if differs else ''))

    if args.post:
        key = os.environ.get('SUPABASE_SERVICE_KEY')
        url = os.environ.get('SUPABASE_URL', 'https://ylsxufyurxyfojgwywbg.supabase.co')
        if not key:
            sys.exit('SUPABASE_SERVICE_KEY is not set; content tables reject the anon key')
        print('\nposting is not wired yet — the schema still needs the columns listed in the report')

if __name__ == '__main__':
    main()
