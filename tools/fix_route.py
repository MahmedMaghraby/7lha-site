p = 'src/pages/[subject]/الورقة/[paper]/[qno].astro'
s = open(p, encoding='utf-8').read()
old = """  const parts = Number(process.env.BUILD_PARTS || 2);
  const part = process.env.BUILD_PART || '';
  const idx = 'abcd'.indexOf(part);"""
new = """  const parts = Number(process.env.BUILD_PARTS || 2);
  const part = process.env.BUILD_PART || '';
  // no BUILD_PART means one full build: every question page, never a slice
  const idx = part ? 'abcd'.indexOf(part) : -1;"""
assert old in s, 'pattern missing'
open(p, 'w', encoding='utf-8').write(s.replace(old, new, 1))
print('route fixed: all question pages when BUILD_PART is unset')
