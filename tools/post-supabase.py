#!/usr/bin/env python3
"""Insert the loader payloads into Supabase, in dependency order.

Reads the service-role key from a file path given by --key-file (never from the
command line, never printed). Tables start empty; existing rows are skipped by
slug so a second run does not duplicate anything.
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
    args = ap.parse_args()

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

    have = {s['slug']: s['id'] for s in call(args.url, key, 'subjects', params='?select=id,slug')}
    new = [s for s in subjects if s['slug'] not in have]
    if new:
        rows = call(args.url, key, 'subjects', 'POST', new)
        for r in rows:
            have[r['slug']] = r['id']
    print('subjects', len(have), f'(+{len(new)})')

    paper_rows = [{'subject_id': have[p['subject_slug']], 'slug': p['slug'], 'label': p['label'],
                   'name_ar': p.get('name_ar') or p['label'], 'year': p['year'] or None, 'kind': p['kind'],
                   'url': p['url'] or None, 'sort_order': i}
                  for i, p in enumerate([x for x in papers if x['subject_slug'] in have])]
    existing = {(r['subject_id'], r['slug']): r['id'] for r in call(args.url, key, 'papers', params='?select=id,subject_id,slug')}
    fresh = [p for p in paper_rows if (p['subject_id'], p['slug']) not in existing]
    if fresh:
        for r in call(args.url, key, 'papers', 'POST', fresh):
            existing[(r['subject_id'], r['slug'])] = r['id']
    print('papers', len(existing), f'(+{len(fresh)})')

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
        })
    print('questions to post', len(rows), 'skipped (no paper/chapter)', skipped)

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
