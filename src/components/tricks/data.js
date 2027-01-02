import phys from '../../data/tricks/physics_relations.json';
import chem from '../../data/tricks/chem_relations.json';
import arRel from '../../data/tricks/arabic_relations.json';
import arTricks from '../../data/tricks/arabic_tricks.json';
import bio from '../../data/tricks/biology_relations.json';
import mathPure from '../../data/tricks/math_pure.json';
import mathApplied from '../../data/tricks/math_applied.json';
import mathStat from '../../data/tricks/math_statistics.json';
import mathLaws from '../../data/tricks/math_laws.json';
import chemLaws from '../../data/tricks/chem_laws.json';
import physLaws from '../../data/tricks/physics_laws.json';
import { graphSpec } from '../../lib/graph-spec.js';

const withSpec = (r) => ({ ...r, spec: graphSpec(r) });
// أرقام الكروت بالعربي عشان متتخلطش لاتيني في واجهة عربية («65 علاقة» جنب «٢١٦ علاقة»).
const arNum = (n) => String(n).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);

const physics = Object.entries(phys.relations_by_lesson).flatMap(([lesson, list]) =>
  list.map((r) => withSpec({ ...r, lesson, subject: 'physics' })));

const chemistry = Object.entries(chem.lessons).flatMap(([chapter, arr]) =>
  arr.map((r) => withSpec({ ...r, chapter, subject: 'chemistry' })));

const arabic = arRel.lessons.flatMap((l) =>
  (l.relationships || []).map((r) => withSpec({ ...r, lesson: l.lesson, unit: l.unit, subject: 'arabic' })));

const tricks = (arTricks.tricks || []).map((t) => ({ ...t, subject: 'arabic', lesson: t.skill }));

// الأحياء: lessons[] → groups[] → relations[]
const biology = (bio.lessons || []).flatMap((l) =>
  (l.groups || []).flatMap((g) =>
    (g.relations || []).map((r) => withSpec({ ...r, lesson: l.title, chapter: l.chapter, group: g.title, subject: 'biology' }))));

// الرياضيات والإحصاء: lessons[] → relationships[]
const prettyUnit = (u) => {
  const m = String(u || '').match(/^stat_u(\d+)\.html$/);
  if (!m) return u;
  return 'الوحدة ' + ['الأولى','الثانية','الثالثة','الرابعة','الخامسة','السادسة'][Number(m[1]) - 1];
};
const fromLessons = (file, subject) => (file.lessons || []).flatMap((l) =>
  (l.relationships || []).map((r) => withSpec({ ...r, lesson: l.lesson, chapter: prettyUnit(l.unit), subject })));

const mathPureRows = fromLessons(mathPure, 'math');
const mathAppliedRows = fromLessons(mathApplied, 'math');
const statRows = fromLessons(mathStat, 'statistics');
// القوانين: نفس الشكل لكل مادة (law_ar · symbols · when_to_use · source).
// `kind: 'law'` هو اللي بيخلي الرندر يعرضها كارت قانون مش كارت علاقة.
// ملفات المحتوى الجديدة بتيجي بأسماء حقول تانية (name_ar · formula · when_to_use_ar)،
// فبنتقبل الشكلين ونوحّدهم هنا بدل ما نغيّر ملفات المصدر.
const lawRowsOf = (file, subject, chapter, chapterOf) => (file.laws || []).map((l) => {
  const law = l.law_ar || l.name_ar || '';
  const symbols = l.symbols || l.formula || '';
  const when = l.when_to_use || l.when_to_use_ar || '';
  return {
    ...l, kind: 'law', subject,
    lesson: l.lesson || chapter,
    chapter: (chapterOf && chapterOf(l)) || l.chapter || chapter,
    law_ar: law, formula_ar: l.formula_ar || l.formula || '',
    symbols, when_to_use: when,
    problem_ar: when, fix_ar: symbols,
  };
});
// باب قانون الكيمياء من رقم الدرس في `lesson` (١-١ … ٥-٣)، والأسماء نفس أبواب
// مادة الكيمياء في الموقع — مش أسماء مخترعة.
const CHEM_CHAPTERS = { '١': 'العناصر الانتقالية', '٢': 'التحليل الكيميائي', '٣': 'الاتزان الكيميائي', '٤': 'الكيمياء الكهربية', '٥': 'الكيمياء العضوية' };
const chemChapterOf = (l) => {
  const m = String((l && l.lesson) || '').match(/^([١-٥])-/);
  return (m && CHEM_CHAPTERS[m[1]]) || 'قوانين الكيمياء';
};
const lawRows = lawRowsOf(mathLaws, 'statistics', 'قوانين الإحصاء');
const chemLawRows = lawRowsOf(chemLaws, 'chemistry', 'قوانين الكيمياء', chemChapterOf);
const physLawRows = lawRowsOf(physLaws, 'physics', 'قوانين الفيزياء');

// درس → باب، من الداتا نفسها (كل علاقة فيها chapter/unit).
const groupOf = (rows, key) => {
  const map = new Map();
  for (const r of rows) {
    let ch = (key === 'unit' ? r.unit : r.chapter) || 'علاقات عامة';
    if (ch === 'عام') ch = 'علاقات عامة';
    const m = String(ch).match(/^stat_u(\d+)\.html$/);
    if (m) ch = 'الوحدة ' + ['الأولى','الثانية','الثالثة','الرابعة','الخامسة','السادسة'][Number(m[1]) - 1];
    if (!map.has(ch)) map.set(ch, new Set());
    map.get(ch).add(r.lesson || r.skill || 'علاقات عامة');
  }
  return [...map.entries()].map(([chapter, set]) => ({ chapter, lessons: [...set] }));
};

export const GROUPS = {
  physics: groupOf(physics.concat(physLawRows), 'chapter'),
  chemistry: groupOf(chemistry.concat(chemLawRows), 'chapter'),
  biology: groupOf(biology, 'chapter'),
  math: groupOf(mathPureRows.concat(mathAppliedRows), 'chapter'),
  statistics: groupOf(statRows.concat(lawRows), 'chapter'),
  // كروت النحو الـ١٨ بقت جوه نفس التجميع: التريكات بتحمل unit (النحو — الوحدة …).
  arabic: groupOf(arabic.concat(tricks), 'unit'),
};

export const SUBJECTS = [
  { id: 'physics',   label: 'الفيزياء',       note: `${arNum(physics.length)} علاقة`,  lessons: [...new Set(physics.map((r) => r.lesson))] },
  { id: 'chemistry', label: 'الكيمياء',       note: `${arNum(chemistry.length)} علاقة + ${arNum(chemLawRows.length)} قانون`, lessons: [...new Set(chemistry.map((r) => r.lesson))] },
  { id: 'biology',    label: 'الأحياء',        note: `${arNum(biology.length)} علاقة`,  lessons: [...new Set(biology.map((r) => r.lesson))] },
  { id: 'math',       label: 'الرياضيات',      note: `${arNum(mathPureRows.length + mathAppliedRows.length)} علاقة`, lessons: [...new Set(mathPureRows.concat(mathAppliedRows).map((r) => r.lesson))] },
  { id: 'statistics', label: 'الإحصاء',        note: `${arNum(statRows.length)} علاقة + ${arNum(lawRows.length)} قانون`, lessons: [...new Set(statRows.concat(lawRows).map((r) => r.lesson))] },
  { id: 'arabic',     label: 'اللغة العربية',  note: `${arNum(arabic.length + tricks.length)} كارت`, lessons: [...new Set(arabic.map((r) => r.lesson))] },
];

export const ROWS = {
  physics: physics.concat(physLawRows),
  chemistry: chemistry.concat(chemLawRows),
  biology,
  math: mathPureRows.concat(mathAppliedRows),
  statistics: statRows.concat(lawRows),
  arabic: arabic.concat(tricks),
};

// أرقام سطر المصدر عربية زي باقي الواجهة («· س٣» مش «· س3»).
const arDigits = (v) => String(v == null ? '' : v).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
export const sourceLabel = (r) => {
  if (typeof r.source === 'string') return arDigits(r.source);
  if (r.source && r.source.paper) return arDigits(r.source.paper) + (r.source.printed_number ? ' · س' + arDigits(r.source.printed_number) : '');
  return '';
};

export const matches = (r, q) => {
  if (!q) return true;
  const hay = [r.var_a, r.var_b, r.lesson, r.chapter, r.formula_ar, r.explanation_ar, r.problem_ar, r.fix_ar, r.skill, r.branch, r.unit]
    .filter(Boolean).join(' ');
  return hay.includes(q);
};
