// Where each paper came from, for the line under every question.
// exam_type: استرشادي (a ministry guidance model) or سنوات (a past exam paper).
// A field is left empty when the record does not support it: an empty field is
// honest, a wrong number is a lie on every question in the paper.

export const PAPER_META = {
  'bio_model1_2026': { exam_type: 'استرشادي', year: '2026', model_number: 1, round: null, note: 'ministry_pdf' },
  'bio_model2_2026': { exam_type: 'استرشادي', year: '2026', model_number: 2, round: null, note: 'ministry_pdf' },
  'bio_model3_2026': { exam_type: 'استرشادي', year: '2026', model_number: 3, round: null, note: 'unknown' },
  'math_model1_2026': { exam_type: 'استرشادي', year: '2026', model_number: 1, round: null, note: 'unknown' },
  'math_model2_2026': { exam_type: 'استرشادي', year: '2026', model_number: 2, round: null, note: 'unknown' },
  'math_model3_2026': { exam_type: 'استرشادي', year: '2026', model_number: 3, round: null, note: 'unknown' },
  'math_en_model1': { exam_type: 'استرشادي', year: '2026', model_number: 1, round: null, note: 'unknown' },
  'math_en_model2': { exam_type: 'استرشادي', year: '2026', model_number: 2, round: null, note: 'unknown' },
  'statistics_model1': { exam_type: 'استرشادي', year: '2026', model_number: 1, round: null, note: 'unknown' },
  'statistics_model2': { exam_type: 'استرشادي', year: '2026', model_number: 2, round: null, note: 'unknown' },
  'statistics_en_model1': { exam_type: 'استرشادي', year: '2026', model_number: 1, round: null, note: 'unknown' },
  'statistics_en_model2': { exam_type: 'استرشادي', year: '2026', model_number: 2, round: null, note: 'unknown' },
  'biology_en_model1': { exam_type: 'استرشادي', year: '2026', model_number: 1, round: null, note: 'unknown' },
  'biology_en_model2': { exam_type: 'استرشادي', year: '2026', model_number: 2, round: null, note: 'unknown' },
  'chemistry_en_model1': { exam_type: 'استرشادي', year: '2026', model_number: 1, round: null, note: 'unknown' },
  'chemistry_en_model2': { exam_type: 'استرشادي', year: '2026', model_number: 2, round: null, note: 'unknown' },
  'physics_en_model1': { exam_type: 'استرشادي', year: '2026', model_number: 1, round: null, note: 'unknown' },
  'physics_en_model2': { exam_type: 'استرشادي', year: '2026', model_number: 2, round: null, note: 'unknown' },
  'physics_model1_2026': { exam_type: 'استرشادي', year: '2026', model_number: 1, round: null, note: 'ministry_pdf' },
  'physics_model2_2026': { exam_type: 'استرشادي', year: '2026', model_number: 2, round: null, note: 'ministry_pdf' },
  'physics-batch1': { exam_type: 'استرشادي', year: '2026', model_number: 1, round: null, note: 'ministry_pdf' },
  'physics-batch2': { exam_type: 'استرشادي', year: '2026', model_number: 1, round: null, note: 'ministry_pdf' },
  'physics-batch3': { exam_type: 'استرشادي', year: '2026', model_number: 1, round: null, note: 'ministry_pdf' },
  'physics-batch4': { exam_type: 'استرشادي', year: '2026', model_number: 2, round: null, note: 'ministry_pdf' },
  'physics-batch5': { exam_type: 'استرشادي', year: '2026', model_number: 2, round: null, note: 'ministry_pdf' },
  'physics-batch6': { exam_type: 'استرشادي', year: '2026', model_number: 2, round: null, note: 'ministry_pdf' },
  'physics_model1_2026': { exam_type: 'استرشادي', year: '2026', model_number: 1, round: null, note: 'unknown' },
  'physics_model2_2026': { exam_type: 'استرشادي', year: '2026', model_number: 2, round: null, note: 'unknown' },
  'physics_model6_2026': { exam_type: 'استرشادي', year: '2026', model_number: 6, round: null, note: 'unknown' },
  'physics_model7_2026': { exam_type: 'استرشادي', year: '2026', model_number: 7, round: null, note: 'ministry_named' },
  'physics_model9_2026': { exam_type: 'استرشادي', year: '2026', model_number: 9, round: null, note: 'ministry_named' },
  'history_all-1': { exam_type: 'استرشادي', year: '2026', model_number: 1, round: null, note: 'ministry_pdf' },
  'history_all-2': { exam_type: 'استرشادي', year: '2026', model_number: 9, round: null, note: 'mirror' },
  'history_all-3': { exam_type: 'استرشادي', year: '2026', model_number: 3, round: null, note: 'mirror' },
  'history_all-4': { exam_type: 'استرشادي', year: '2026', model_number: 2, round: null, note: 'ministry_pdf' },
  'history_all-5': { exam_type: 'استرشادي', year: '2026', model_number: 5, round: null, note: 'mirror' },
  'history_all-6': { exam_type: 'استرشادي', year: '2026', model_number: 4, round: null, note: 'mirror' },
  'history_all-7': { exam_type: 'استرشادي', year: '2026', model_number: 7, round: null, note: 'mirror' },
  'history_all-8': { exam_type: 'استرشادي', year: '2026', model_number: 6, round: null, note: 'mirror' },
  'history_all-9': { exam_type: 'استرشادي', year: '2026', model_number: 10, round: null, note: 'mirror' },
  'geology_2022': { exam_type: 'سنوات', year: '2022', model_number: null, round: 'دور أول', note: 'unknown' },
  'geology_2023': { exam_type: 'سنوات', year: '2023', model_number: null, round: 'دور أول', note: 'unknown' },
  'geology_2024': { exam_type: 'سنوات', year: '2024', model_number: null, round: 'دور أول', note: 'unknown' },
  'geology_2024_2nd': { exam_type: 'سنوات', year: '2024', model_number: null, round: 'دور ثاني', note: 'unknown' },
  'chem_model1_2026': { exam_type: 'استرشادي', year: '2026', model_number: 1, round: null, note: 'ministry_pdf' },
  'chem_model2_2026': { exam_type: 'استرشادي', year: '2026', model_number: 2, round: null, note: 'ministry_pdf' },
  'chem_model3_2026': { exam_type: 'استرشادي', year: '2026', model_number: 3, round: null, note: 'unknown' },
  'chem_model4_2026': { exam_type: 'استرشادي', year: '2026', model_number: 4, round: null, note: 'unknown' },
  'chem_model5_2026': { exam_type: 'استرشادي', year: '2026', model_number: 5, round: null, note: 'unknown' },
  'chem_model6_2026': { exam_type: 'استرشادي', year: '2026', model_number: 6, round: null, note: 'unknown' },
  'chem_model7_2026': { exam_type: 'استرشادي', year: '2026', model_number: 7, round: null, note: 'unknown' },
  'chem_model8_2026': { exam_type: 'استرشادي', year: '2026', model_number: 8, round: null, note: 'unknown' },
  'chem_model9_2026': { exam_type: 'استرشادي', year: '2026', model_number: 9, round: null, note: 'unknown' },
  'chem_model10_2026': { exam_type: 'استرشادي', year: '2026', model_number: 10, round: null, note: 'unknown' },
  'bio_2025_models': { exam_type: '', year: '', model_number: null, round: null, note: 'unknown', why: 'البنك جامع ورقتين مطبوعتين مع بعض (استرشادي ٢٠٢٥ ودور أول ٢٠٢٣)' },
  'chem2025_model2_2025': { exam_type: '', year: '', model_number: null, round: null, note: 'mirror', why: 'النسخة المتداولة اللي اتجمعت منها بترقّم غير ترقيم الوزارة' },
  'physics-model3': { exam_type: '', year: '', model_number: null, round: null, note: 'mirror', why: 'الورقة مش محدّد فيها سنة' },
  'physics-batch7': { exam_type: '', year: '', model_number: null, round: null, note: 'unknown', why: 'الورقة مش محدّد فيها سنة' },
  'physics-batch8': { exam_type: '', year: '', model_number: null, round: null, note: 'unknown', why: 'الورقة مش محدّد فيها سنة' },
};

const ORD = ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'];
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
// Shown once, at the top of the paper page only - never under a question.
// Worded by what the paper is, not by what we could not prove: mirror and unknown
// read the same to a student because from where he sits they are the same thing.
const NOTES = {
  mirror: 'نسخة متداولة من الورقة',
  practice: 'نموذج تدريبي',
  ministry_named: 'نسخة متداولة من الورقة',
  unknown: 'نسخة متداولة من الورقة',
  ministry_pdf: '',
};
export const sourceNote = (pid) => {
  const m = metaOf(pid);
  if (!m) return '';
  return NOTES[m.note] || '';
};
