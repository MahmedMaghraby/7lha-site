"""يحوّل ملفات شروح المارك داون (geo_batch_*.md) لصيغة ingest.

الشكل المتوقع لكل سؤال:
    ## سؤال ٨ | `geo_model2_2025-q8`
    **الإجابة المخزّنة:** …
    ### تحليل السؤال
    …
    ### الإجابة وليه
    …
    ### ليه الباقي غلط
    - **أ) الكويت:** …
    ### أخطاء شائعة
    …
    ### اللي يتغير في الإجابة
    …

الخرج: JSON فيه صف لكل سؤال، سطر واحد لكل جزء (عارض الموقع بيعمل خطوة مرقّمة
من كل سطر).
"""
import json, re, sys

SECTIONS = {
    'تحليل السؤال': 'التحليل',
    'الإجابة وليه': 'ليه الإجابة صح',
    'ليه الباقي غلط': 'ليه الباقي غلط',
    'أخطاء شائعة': 'أخطاء شائعة',
    'اللي يتغير في الإجابة': 'اللي بيتغيّر',
}


def clean(t):
    t = re.sub(r'\*\*(.+?)\*\*', r'\1', t)      # البولد بيتبقى نص
    t = re.sub(r'`(.+?)`', r'\1', t)
    t = re.sub(r'\s+', ' ', t)
    return t.strip(' -—·')


def parse(path):
    txt = open(path, encoding='utf-8').read()
    blocks = re.split(r'\n##\s+', txt)[1:]
    out = []
    for b in blocks:
        head = b.split('\n', 1)[0]
        m = re.search(r'`([a-z0-9_\-]+?)-q?(\d+)`', head)
        if not m:
            print('  !! عنوان من غير id:', head[:60], file=sys.stderr)
            continue
        slug, qno = m.group(1), int(m.group(2))
        body = b
        parts = {}
        for sec_title, label in SECTIONS.items():
            mm = re.search(r'###\s*' + re.escape(sec_title) + r'\s*\n(.*?)(?=\n###|\n##|\Z)', body, re.S)
            if mm:
                raw = mm.group(1)
                lines = [clean(x) for x in raw.split('\n') if clean(x)]
                parts[label] = ' · '.join(lines)
        lines = ['%s: %s' % (k, v) for k, v in parts.items() if v]
        if not lines:
            print('  !! %s-%d من غير أجزاء' % (slug, qno), file=sys.stderr)
            continue
        out.append({
            'paper_slug': slug,
            'question_no': qno,
            'solution_ar': '\n'.join(lines),
            'answer_provenance': 'computed',
        })
    return out


if __name__ == '__main__':
    rows = []
    for p in sys.argv[1:]:
        got = parse(p)
        print('%s → %d صف' % (p.split('/')[-1], len(got)))
        rows += got
    json.dump({'questions': rows}, open('/tmp/geo_md.json', 'w'), ensure_ascii=False)
    print('الإجمالي:', len(rows), '→ /tmp/geo_md.json')
