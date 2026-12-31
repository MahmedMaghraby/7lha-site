import phys from '../../data/tricks/physics_relations.json';
import chem from '../../data/tricks/chem_relations.json';
import arRel from '../../data/tricks/arabic_relations.json';
import arTricks from '../../data/tricks/arabic_tricks.json';
import { graphSpec } from '../../lib/graph-spec.js';

const withSpec = (r) => ({ ...r, spec: graphSpec(r) });

const physics = Object.entries(phys.relations_by_lesson).flatMap(([lesson, list]) =>
  list.map((r) => withSpec({ ...r, lesson, subject: 'physics' })));

const chemistry = Object.entries(chem.lessons).flatMap(([chapter, arr]) =>
  arr.map((r) => withSpec({ ...r, chapter, subject: 'chemistry' })));

const arabic = arRel.lessons.flatMap((l) =>
  (l.relationships || []).map((r) => withSpec({ ...r, lesson: l.lesson, unit: l.unit, subject: 'arabic' })));

const tricks = (arTricks.tricks || []).map((t) => ({ ...t, subject: 'arabic', lesson: t.skill }));

// درس → باب، من الداتا نفسها (كل علاقة فيها chapter/unit).
const groupOf = (rows, key) => {
  const map = new Map();
  for (const r of rows) {
    let ch = (key === 'unit' ? r.unit : r.chapter) || 'علاقات عامة';
    if (ch === 'عام') ch = 'علاقات عامة';
    if (!map.has(ch)) map.set(ch, new Set());
    map.get(ch).add(r.lesson || r.skill || 'علاقات عامة');
  }
  return [...map.entries()].map(([chapter, set]) => ({ chapter, lessons: [...set] }));
};

export const GROUPS = {
  physics: groupOf(physics, 'chapter'),
  chemistry: groupOf(chemistry, 'chapter'),
  arabic: groupOf(arabic, 'unit'),
};

export const SUBJECTS = [
  { id: 'physics',   label: 'الفيزياء',       note: `${physics.length} علاقة`,  lessons: [...new Set(physics.map((r) => r.lesson))] },
  { id: 'chemistry', label: 'الكيمياء',       note: `${chemistry.length} علاقة`, lessons: [...new Set(chemistry.map((r) => r.lesson))] },
  { id: 'arabic',    label: 'اللغة العربية',  note: `${arabic.length + tricks.length} كارت`, lessons: [...new Set(arabic.map((r) => r.lesson))] },
];

export const ROWS = { physics, chemistry, arabic: arabic.concat(tricks) };

export const sourceLabel = (r) => {
  if (typeof r.source === 'string') return r.source;
  if (r.source && r.source.paper) return r.source.paper + (r.source.printed_number ? ' · س' + r.source.printed_number : '');
  return '';
};

export const matches = (r, q) => {
  if (!q) return true;
  const hay = [r.var_a, r.var_b, r.lesson, r.chapter, r.formula_ar, r.explanation_ar, r.problem_ar, r.fix_ar, r.skill, r.branch, r.unit]
    .filter(Boolean).join(' ');
  return hay.includes(q);
};
