import re

# 1) fetch-content: carry the clean name through the snapshot
p = 'tools/fetch-content.mjs'
s = open(p, encoding='utf-8').read()
if 'name_ar: p.name_ar' not in s:
    s = s.replace("        label: p.label || p.slug,", "        label: p.label || p.slug,\n        name_ar: p.name_ar || '',")
    open(p, 'w', encoding='utf-8').write(s)
    print('fetch-content patched')

# 2) content.auto.js: clean name in the title, raw provenance and one badge
p = 'src/data/content.auto.js'
s = open(p, encoding='utf-8').read()
helper = """// A paper's own name is what a student should read. Anything about the mirror it
// came from, or the capture date, stays in `provenance` and shows as one badge.
export const badgeOf = (label) => {
  const t = String(label || '');
  const mirror = t.match(/مرآة\\s*([a-z0-9.-]+\\.[a-z]{2,})/i);
  if (mirror) return `مرآة ${mirror[1]}`;
  if (/إعادة نشر/.test(t)) return 'نسخة إعادة نشر';
  if (/غير موثّق|غير رسمي/.test(t)) return 'نسخة غير رسمية';
  return '';
};

export function buildAuto() {"""
if 'export const badgeOf' not in s:
    s = s.replace('export function buildAuto() {', helper, 1)

old_snap = """    const label = p.label || p.slug;
    papers[p.slug] = {
      id: p.slug,
      year: yearOf(p.year),
      subject: p.subject_slug,
      label,
      short: `${meta.name || p.subject_slug} — ${label}`,
      full: `${label} — ${meta.name || p.subject_slug} — ${yearOf(p.year)}`,"""
new_snap = """    const clean = String(p.name_ar || p.label || p.slug).trim();
    const provenance = String(p.label || '').trim();
    papers[p.slug] = {
      id: p.slug,
      year: yearOf(p.year),
      subject: p.subject_slug,
      label: clean,
      provenance,
      badge: badgeOf(provenance),
      short: `${meta.name || p.subject_slug} — ${clean}`,
      full: `${clean} — ${meta.name || p.subject_slug} — ${yearOf(p.year)}`,"""
if old_snap in s:
    s = s.replace(old_snap, new_snap)
    print('snapshot papers patched')

old_auto = """      subject: sid,
      label: explicit || (isBank ? `بنك ${year}` : slugLabel ? raw : `استرشادي ${ORDINAL_SHORT[ord] || word} ${year}`.trim()),"""
new_auto = """      subject: sid,
      provenance: raw,
      badge: badgeOf(raw),
      label: explicit || (isBank ? `بنك ${year}` : slugLabel ? raw : `استرشادي ${ORDINAL_SHORT[ord] || word} ${year}`.trim()),"""
if old_auto in s:
    s = s.replace(old_auto, new_auto)
    print('baked papers patched')
open(p, 'w', encoding='utf-8').write(s)

# 3) loader: two papers must never share a display name inside one subject
p = 'tools/load-supabase.py'
s = open(p, encoding='utf-8').read()
old = "    seen_keys = set()"
new = """    # two papers in the same subject cannot share a display name: the site builds
    # its paper URLs from it
    by_name = {}
    for pkey, pv in papers.items():
        by_name.setdefault((pv['subject_slug'], pv.get('name_ar') or pv['label']), []).append(pkey)
    for (_sid, nm), keys in by_name.items():
        if len(keys) < 2:
            continue
        for pkey in sorted(keys):
            pv = papers[pkey]
            raw = str(pv['label'])
            host = re.search(r'([a-z0-9-]+\\.[a-z]{2,})', raw, re.I)
            pv['name_ar'] = f"{pv.get('name_ar') or nm} — {'مرآة ' + host.group(1) if host else raw[:24]}"

    seen_keys = set()"""
if 'by_name.setdefault' not in s:
    s = s.replace(old, new, 1)
    open(p, 'w', encoding='utf-8').write(s)
    print('loader patched')
