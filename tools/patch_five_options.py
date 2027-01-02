import re

FIVE = "['أ', 'ب', 'ج', 'د', 'هـ']"
files = [
    ('src/data/content.auto.js', "const LETTERS = ['أ', 'ب', 'ج', 'د'];"),
    ('src/components/QuestionBody.astro', "const letters = ['أ', 'ب', 'ج', 'د'];"),
    ('src/components/PracticeApp.jsx', "const letters = ['أ', 'ب', 'ج', 'د'];"),
    ('src/components/QuizApp.jsx', "const letters = ['أ', 'ب', 'ج', 'د'];"),
]
for path, old in files:
    s = open(path, encoding='utf-8').read()
    if "'هـ'" in s:
        continue
    new = old.replace("['أ', 'ب', 'ج', 'د']", FIVE)
    assert old in s, path
    open(path, 'w', encoding='utf-8').write(s.replace(old, new))
    print('five letters:', path)

# the fifth option is optional: drop trailing empties instead of rejecting the row
p = 'src/data/content.auto.js'
s = open(p, encoding='utf-8').read()
old = """      const choices = type === 'mcq'
        ? ['choice_a', 'choice_b', 'choice_c', 'choice_d', 'choice_e'].map((k) => String(r[k] ?? '').trim())
        : null;"""
new = """      const rawChoices = ['choice_a', 'choice_b', 'choice_c', 'choice_d', 'choice_e']
        .map((k) => String(r[k] ?? '').trim());
      while (rawChoices.length && !rawChoices[rawChoices.length - 1]) rawChoices.pop();
      const choices = type === 'mcq' ? rawChoices : null;"""
if old in s:
    s = s.replace(old, new)
    open(p, 'w', encoding='utf-8').write(s)
    print('trailing-empty trim: baked builder')

old2 = """      ? ['choice_a', 'choice_b', 'choice_c', 'choice_d', 'choice_e'].map((k) => String(q[k] ?? '').trim())
      : null;"""
if old2 in s:
    new2 = """      ? (() => {
          const c = ['choice_a', 'choice_b', 'choice_c', 'choice_d', 'choice_e'].map((k) => String(q[k] ?? '').trim());
          while (c.length && !c[c.length - 1]) c.pop();
          return c;
        })()
      : null;"""
    s = s.replace(old2, new2)
    open(p, 'w', encoding='utf-8').write(s)
    print('trailing-empty trim: snapshot builder')
