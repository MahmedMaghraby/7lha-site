#!/usr/bin/env python3
"""Insert the loader payloads into Supabase, in dependency order.

Reads the service-role key from a file path given by --key-file (never from the
command line, never printed). Tables start empty; existing rows are skipped by
slug so a second run does not duplicate anything.

The marks are not this script's business: the loader computed each question's
mark and each paper's total from mark_schemes, and they are carried through as
they are. A payload without them stops the run instead of writing NULL marks,
which is how a new question used to arrive with no mark at all.
"""
import argparse, json, os, re, sys, urllib.request, urllib.error

def slugify(text):
    t = str(text or '').strip()
    t = re.sub(r'[\u064B-\u0652\u0670\u0640]', '', t)
    t = re.sub(r'[^\w\u0600-\u06FF]+', '-', t).strip('-')
    return t or 'chapter'

def call(url, key, table, method='GET', body=None, params=''):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(f'{url}/rest/v1/{table}{params}', data=data, method=method)
    req.add_header('apikey', key)
    req.add_header('Authorization', f'Bearer {key}')
    req.add_header('Content-Type', 'application/json')
    req.add_header('Prefer', 'return=representation')
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            raw = r.read().decode()
            return json.loads(raw) if raw.strip() else []
    except urllib.error.HTTPError as e:
        raise SystemExit(f'{table} {method} failed: {e.code} {e.read().decode()[:400]}')

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--key-file', required=True)
    ap.add_argument('--out', default='/workspace/load-out')
    ap.add_argument('--url', default='https://ylsxufyurxyfojgwywbg.supabase.co')
    ap.add_argument('--reset', action='store_true', help='delete questions, papers and chapters first')
    ap.add_argument('--dry-run', action='store_true',
                    help='check the payloads and print what would be written, without touching the database')
    args = ap.parse_args()

    if args.dry_run:
        key = ''
    else:
        key = open(args.key_file).read().strip()
        if not key.startswith('eyJ'):
            sys.exit('the file does not look like a JWT; refusing to use it')

    if args.reset:
        for table in ('questions', 'papers', 'chapters'):
            call(args.url, key, table, 'DELETE', params='?id=not.is.null')
            print('cleared', table)

    def load(name):
        return json.load(open(os.path.join(args.out, name)))

    subjects = load('subjects.json')
    papers = load('papers.json')
    chapters = load('chapters.json')
    questions = load('questions.json')

    # The marks ride along from the loader. Checked before anything is written:
    # a payload from an older loader has no marks, and posting it would put
    # NULL marks on every question it inserts.
    no_marks = [q['external_id'] for q in questions if not isinstance(q.get('marks'), int) or q['marks'] <= 0]
    if no_marks:
        sys.exit(f'{len(no_marks)} questions in the payload have no marks ({no_marks[:5]}). '
                 'Run tools/load-supabase.py again: the marks come from mark_schemes there, '
                 'and posting a row without one writes a question nobody can score.')
    no_total = [p['slug'] for p in papers if 'total_marks' not in p]
    if no_total:
        sys.exit(f'{len(no_total)} papers in the payload carry no total_marks field ({no_total[:5]}). '
                 'Run tools/load-supabase.py again.')
    empty_total = sorted(p['slug'] for p in papers if p['total_marks'] is None)
    if args.dry_run:
        print(f'dry run: {len(subjects)} subjects, {len(papers)} papers, {len(chapters)} chapters, {len(questions)} questions')
        print(f'  marks carried: {len(questions)} questions, '
              + ', '.join(f'{m} mark(s) x{sum(1 for q in questions if q["marks"] == m)}'
                          for m in sorted({q['marks'] for q in questions})))
        print(f'  paper totals carried: {len(papers) - len(empty_total)}'
              + (f' | left empty on purpose: {len(empty_total)} {empty_total}' if empty_total else ''))
        print('  nothing written (--dry-run)')
        return

    have = {s['slug']: s['id'] for s in call(args.url, key, 'subjects', params='?select=id,slug')}
    new = [s for s in subjects if s['slug'] not in have]
    if new:
        rows = call(args.url, key, 'subjects', 'POST', new)
        for r in rows:
            have[r['slug']] = r['id']
    print('subjects', len(have), f'(+{len(new)})')

    paper_rows = [{'subject_id': have[p['subject_slug']], 'slug': p['slug'], 'label': p['label'],
                   'name_ar': p.get('name_ar') or p['label'], 'year': p['year'] or None, 'kind': p['kind'],
                   'url': p['url'] or None, 'sort_order': i,
                   # computed by the loader from mark_schemes, never typed here
                   'mark_scheme': p['mark_scheme'], 'marks_source': p['marks_source'] or None,
                   'total_marks': p['total_marks']}
                  for i, p in enumerate([x for x in papers if x['subject_slug'] in have])]
    existing = {(r['subject_id'], r['slug']): r['id'] for r in call(args.url, key, 'papers', params='?select=id,subject_id,slug')}
    fresh = [p for p in paper_rows if (p['subject_id'], p['slug']) not in existing]
    if fresh:
        for r in call(args.url, key, 'papers', 'POST', fresh):
            existing[(r['subject_id'], r['slug'])] = r['id']
    print('papers', len(existing), f'(+{len(fresh)})')

    # A paper that already exists still needs its total to follow its questions:
    # add a question to a published paper and the stored total is stale until
    # this runs. Only the three computed columns are touched.
    want = {(r['subject_id'], r['slug']): r for r in paper_rows}
    now = call(args.url, key, 'papers', params='?select=id,subject_id,slug,total_marks,mark_scheme,marks_source')
    for row in now:
        w = want.get((row['subject_id'], row['slug']))
        if not w:
            continue
        patch = {k: w[k] for k in ('total_marks', 'mark_scheme', 'marks_source') if row.get(k) != w[k]}
        if patch:
            call(args.url, key, 'papers', 'PATCH', patch, params=f'?id=eq.{row["id"]}')
            print(f'  paper {row["slug"]}: total_marks {row.get("total_marks")} -> {w["total_marks"]}')

    chapter_rows = []
    seen_slug = set()
    for c in chapters:
        if c['subject_slug'] not in have:
            continue
        base = slugify(c['name_ar'])
        slug = base
        n = 2
        while (c['subject_slug'], slug) in seen_slug:
            slug = f'{base}-{n}'
            n += 1
        seen_slug.add((c['subject_slug'], slug))
        chapter_rows.append({'subject_id': have[c['subject_slug']], 'number': c['number'],
                             'name_ar': c['name_ar'], 'slug': slug, 'sort_order': c['sort_order']})
    existing_ch = {(r['subject_id'], r['name_ar']): r['id'] for r in call(args.url, key, 'chapters', params='?select=id,subject_id,name_ar')}
    fresh_ch = [c for c in chapter_rows if (c['subject_id'], c['name_ar']) not in existing_ch]
    if fresh_ch:
        for r in call(args.url, key, 'chapters', 'POST', fresh_ch):
            existing_ch[(r['subject_id'], r['name_ar'])] = r['id']
    print('chapters', len(existing_ch), f'(+{len(fresh_ch)})')

    subj_slug = {v: k for k, v in have.items()}
    paper_id = {(subj_slug[s], slug): pid for (s, slug), pid in existing.items()}
    chapter_id = {(subj_slug[s], name): cid for (s, name), cid in existing_ch.items()}

    rows = []
    skipped = 0
    for q in questions:
        pid = paper_id.get((q['subject_slug'], q['paper_slug']))
        cid = chapter_id.get((q['subject_slug'], q['chapter_name']))
        if not pid or not cid:
            skipped += 1
            continue
        rows.append({
            'external_id': q['external_id'], 'subject_id': have[q['subject_slug']],
            'paper_id': pid, 'chapter_id': cid, 'question_no': q['question_no'],
            'type': q['type'], 'question_text': q['question_text'],
            'choice_a': q['choice_a'], 'choice_b': q['choice_b'], 'choice_c': q['choice_c'], 'choice_d': q['choice_d'],
            'choice_e': q.get('choice_e') or None,
            'correct_choice': q['correct_choice'], 'solution_ar': q['solution_ar'], 'hint_ar': q['hint_ar'],
            'final_answer': q['final_answer'], 'key_terms': q['key_terms'],
            'image': q['image'] or None, 'image_alt': q['image_alt'] or None,
            'flagged': False, 'flag_reason': None,
            # من mark_schemes عن طريق اللودر، مش محسوبة هنا
            'marks': q['marks'],
            # رقم الورقة المطبوع جانب رقم البنك، لو البنك سجّله
            'printed_number': q.get('printed_number'),
        })
    print('questions to post', len(rows), 'skipped (no paper/chapter)', skipped)
    if skipped:
        sys.exit(f'{skipped} questions have no paper or no chapter, so they cannot be filed. '
                 'A question with no chapter is published under a chapter it does not belong to, '
                 'which is how a student studies the wrong lesson: fix the bank and load it again.')

    done = 0
    for i in range(0, len(rows), 200):
        batch = rows[i:i + 200]
        call(args.url, key, 'questions', 'POST', batch)
        done += len(batch)
        print(f'  posted {done}/{len(rows)}', flush=True)

    counts = call(args.url, key, 'questions', params='?select=subject_id&limit=20000')
    print('rows now in questions:', len(counts))

if __name__ == '__main__':
    main()
