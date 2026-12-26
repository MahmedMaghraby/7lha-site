import json

# paper slug -> (exam_type, year, model_number, round, note_kind)
E = 'استرشادي'
S = 'سنوات'
M = {
    'bio_model1_2026': (E, '2026', 1, None),
    'bio_model2_2026': (E, '2026', 2, None),
    'bio_model3_2026': (E, '2026', 3, None),
    'math_model1_2026': (E, '2026', 1, None),
    'math_model2_2026': (E, '2026', 2, None),
    'math_model3_2026': (E, '2026', 3, None),
    'math_en_model1': (E, '2026', 1, None),
    'math_en_model2': (E, '2026', 2, None),
    'statistics_model1': (E, '2026', 1, None),
    'statistics_model2': (E, '2026', 2, None),
    'statistics_en_model1': (E, '2026', 1, None),
    'statistics_en_model2': (E, '2026', 2, None),
    'biology_en_model1': (E, '2026', 1, None),
    'biology_en_model2': (E, '2026', 2, None),
    'chemistry_en_model1': (E, '2026', 1, None),
    'chemistry_en_model2': (E, '2026', 2, None),
    'physics_en_model1': (E, '2026', 1, None),
    'physics_en_model2': (E, '2026', 2, None),
    'physics-batch1': (E, '2026', 1, None),
    'physics-batch2': (E, '2026', 1, None),
    'physics-batch3': (E, '2026', 1, None),
    'physics-batch4': (E, '2026', 2, None),
    'physics-batch5': (E, '2026', 2, None),
    'physics-batch6': (E, '2026', 2, None),
    'physics_model6_2026': (E, '2026', 6, None),
    'physics_model7_2026': (E, '2026', 7, None),
    'physics_model9_2026': (E, '2026', 9, None),
    'history_all-1': (E, '2026', 1, None),
    'history_all-2': (E, '2026', 9, None),
    'history_all-3': (E, '2026', 3, None),
    'history_all-4': (E, '2026', 2, None),
    'history_all-5': (E, '2026', 5, None),
    'history_all-6': (E, '2026', 4, None),
    'history_all-7': (E, '2026', 7, None),
    'history_all-8': (E, '2026', 6, None),
    'history_all-9': (E, '2026', 10, None),
    'geology_2022': (S, '2022', None, 'دور أول'),
    'geology_2023': (S, '2023', None, 'دور أول'),
    'geology_2024': (S, '2024', None, 'دور أول'),
    'geology_2024_2nd': (S, '2024', None, 'دور ثاني'),
}
for i in range(1, 11):
    M[f'chem_model{i}_2026'] = (E, '2026', i, None)

# left empty on purpose, with the reason kept in the site data
EMPTY = {
    'bio_2025_models': 'البنك جامع ورقتين مطبوعتين مع بعض (استرشادي ٢٠٢٥ ودور أول ٢٠٢٣)',
    'chem2025_model2_2025': 'النسخة المتداولة اللي اتجمعت منها بترقّم غير ترقيم الوزارة',
    'physics-model3': 'الورقة مش محدّد فيها سنة',
    'physics-batch7': 'الورقة مش محدّد فيها سنة',
    'physics-batch8': 'الورقة مش محدّد فيها سنة',
}

papers = json.load(open('/workspace/load-out/papers.json', encoding='utf-8'))
prov = {p['slug']: (p.get('source_kind') or 'unknown') for p in papers}
missing = [p['slug'] for p in papers if p['slug'] not in M and p['slug'] not in EMPTY]
assert not missing, missing

AR_DIGITS = str.maketrans('0123456789', '٠١٢٣٤٥٦٧٨٩')
lines = []
lines.append("// Where each paper came from, for the line under every question.")
lines.append("// exam_type: استرشادي (a ministry guidance model) or سنوات (a past exam paper).")
lines.append("// A field is left empty when the record does not support it: an empty field is")
lines.append("// honest, a wrong number is a lie on every question in the paper.")
lines.append('')
lines.append('export const PAPER_META = {')
for slug, (et, y, mn, rnd) in M.items():
    lines.append("  '%s': { exam_type: '%s', year: '%s', model_number: %s, round: %s, note: '%s' },"
                 % (slug, et, y, mn if mn else 'null', "'%s'" % rnd if rnd else 'null', prov.get(slug, 'unknown')))
for slug, why in EMPTY.items():
    lines.append("  '%s': { exam_type: '', year: '', model_number: null, round: null, note: '%s', why: '%s' },"
                 % (slug, prov.get(slug, 'unknown'), why))
lines.append('};')
lines.append('')
lines.append("""const ORD = ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'];
const AR = (s) => String(s).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

export const metaOf = (pid) => PAPER_META[String(pid || '').split('/').pop()] || null;

// «استرشادي ٢٠٢٦ — النموذج الثالث» or «سنوات ٢٠٢٤ — دور أول». Empty string when
// the paper's own record cannot support the line.
export const sourceLine = (pid) => {
  const m = metaOf(pid);
  if (!m || !m.exam_type || !m.year) return '';
  if (m.exam_type === 'سنوات') return m.round ? `سنوات ${AR(m.year)} — ${m.round}` : '';
  return m.model_number ? `استرشادي ${AR(m.year)} — النموذج ${ORD[m.model_number] || m.model_number}` : '';
};

// Shown only when the paper is not from the ministry's own host.
const NOTES = {
  mirror: 'نسخة متداولة، مش من موقع الوزارة',
  practice: 'نموذج تدريبي، مش ورقة وزارة',
  ministry_named: 'نسخة إنجليزية متداولة، مش متحقق منها من موقع الوزارة',
  unknown: 'مصدر الورقة مش متحقق منه',
  ministry_pdf: '',
};
export const sourceNote = (pid) => {
  const m = metaOf(pid);
  if (!m) return '';
  return NOTES[m.note] || '';
};
""")
open('/workspace/app/src/data/paper-meta.js', 'w', encoding='utf-8').write('\n'.join(lines))
print('wrote paper-meta.js:', len(M), 'filled,', len(EMPTY), 'empty')
