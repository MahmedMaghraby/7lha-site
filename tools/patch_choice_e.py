import re

# 1) loader: carry the fifth option through when a bank has one
p = 'tools/load-supabase.py'
s = open(p, encoding='utf-8').read()
old = """                'choice_c': r.get('choice_c'), 'choice_d': r.get('choice_d'),"""
new = """                'choice_c': r.get('choice_c'), 'choice_d': r.get('choice_d'),
                'choice_e': r.get('choice_e') or r.get('choice_5'),"""
if "'choice_e':" not in s:
    assert old in s
    s = s.replace(old, new)
    open(p, 'w', encoding='utf-8').write(s)
    print('loader: choice_e')

# 2) poster: send it, null when absent
p = 'tools/post-supabase.py'
s = open(p, encoding='utf-8').read()
old = "            'choice_a': q['choice_a'], 'choice_b': q['choice_b'], 'choice_c': q['choice_c'], 'choice_d': q['choice_d'],"
new = ("            'choice_a': q['choice_a'], 'choice_b': q['choice_b'], 'choice_c': q['choice_c'], 'choice_d': q['choice_d'],\n"
       "            'choice_e': q.get('choice_e') or None,")
if "'choice_e'" not in s:
    assert old in s
    s = s.replace(old, new)
    open(p, 'w', encoding='utf-8').write(s)
    print('poster: choice_e')

# 3) snapshot: carry it to the site
p = 'tools/fetch-content.mjs'
s = open(p, encoding='utf-8').read()
old = "        choice_a: q.choice_a, choice_b: q.choice_b, choice_c: q.choice_c, choice_d: q.choice_d,"
new = ("        choice_a: q.choice_a, choice_b: q.choice_b, choice_c: q.choice_c, choice_d: q.choice_d,\n"
       "        choice_e: q.choice_e || '',")
if 'choice_e' not in s:
    assert old in s
    s = s.replace(old, new)
    open(p, 'w', encoding='utf-8').write(s)
    print('snapshot: choice_e')

# 4) the site: a fifth choice only when the row has one
p = 'src/data/content.auto.js'
s = open(p, encoding='utf-8').read()
s = s.replace("? ['choice_a', 'choice_b', 'choice_c', 'choice_d'].map((k) => String(r[k] ?? '').trim())",
              "? ['choice_a', 'choice_b', 'choice_c', 'choice_d', 'choice_e'].map((k) => String(r[k] ?? '').trim())")
s = s.replace("? ['choice_a', 'choice_b', 'choice_c', 'choice_d'].map((k) => String(q[k] ?? '').trim())",
              "? ['choice_a', 'choice_b', 'choice_c', 'choice_d', 'choice_e'].map((k) => String(q[k] ?? '').trim())")
open(p, 'w', encoding='utf-8').write(s)
print('content: five choices where present')
