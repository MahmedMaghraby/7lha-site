import re

# The site's option letters are Arabic, but many banks store the answer as a Latin
# letter. Accept both, plus digits, so no row is silently dropped from the site.
helper = """const ANSWER_LETTERS = {
  'أ': 0, 'ا': 0, 'a': 0, 'A': 0, '1': 0, '١': 0,
  'ب': 1, 'b': 1, 'B': 1, '2': 1, '٢': 1,
  'ج': 2, 'c': 2, 'C': 2, '3': 2, '٣': 2,
  'د': 3, 'd': 3, 'D': 3, '4': 3, '٤': 3,
  'هـ': 4, 'ه': 4, 'e': 4, 'E': 4, '5': 4, '٥': 4,
};
export const answerIndex = (v) => {
  const t = String(v ?? '').trim();
  if (t in ANSWER_LETTERS) return ANSWER_LETTERS[t];
  return -1;
};
"""

p = 'src/data/content.auto.js'
s = open(p, encoding='utf-8').read()
if 'ANSWER_LETTERS' not in s:
    s = s.replace("const LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ'];", helper + "\nconst LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ'];", 1)
s = s.replace("const answer = type === 'mcq' ? LETTERS.indexOf(String(r.correct_choice ?? '').trim()) : null;",
              "const answer = type === 'mcq' ? answerIndex(r.correct_choice) : null;")
s = s.replace("const answer = type === 'mcq' ? LETTERS.indexOf(String(q.correct_choice ?? '').trim()) : null;",
              "const answer = type === 'mcq' ? answerIndex(q.correct_choice) : null;")
open(p, 'w', encoding='utf-8').write(s)
print('content.auto.js: answers accept Arabic and Latin letters')
print('remaining LETTERS.indexOf uses:', s.count('LETTERS.indexOf'))

# the loader writes the Arabic letter, so new loads never store the Latin form
p = 'tools/load-supabase.py'
s = open(p, encoding='utf-8').read()
old = "                'correct_choice': r.get('correct_choice'),"
new = """                'correct_choice': AR_LETTER.get(str(r.get('correct_choice') or '').strip().lower(),
                                                r.get('correct_choice')),"""
if 'AR_LETTER' not in s:
    s = s.replace("TYPE_MAP = {", "AR_LETTER = {'a': 'أ', 'b': 'ب', 'c': 'ج', 'd': 'د', 'e': 'هـ'}\n\nTYPE_MAP = {", 1)
    assert old in s
    s = s.replace(old, new)
    open(p, 'w', encoding='utf-8').write(s)
    print('loader: correct_choice normalised to the Arabic letter')
