// بيانات صفحة الدعم المشتركة: مسارات الطالب وأسماء مواده، بتتحسب وقت البيلد.
import { allSubjects } from '../data/index.js';
import { TRACKS, SYSTEMS } from './tracks.js';

const subs = allSubjects();
const have = new Set(subs.map((s) => s.id));
const sysLabel = Object.fromEntries(SYSTEMS.map((s) => [s.id, s.label]));

export const trackMap = Object.fromEntries(
  TRACKS.map((t) => [t.id, {
    label: t.label,
    system: t.system,
    systemLabel: sysLabel[t.system] || '',
    subjects: (t.withShared || t.subjects).filter((id) => have.has(id)),
    names: (t.withShared || t.subjects).filter((id) => have.has(id)).map((id) => subs.find((s) => s.id === id).name),
  }]),
);

// [{id, name}] لكل مادة في كل مسار — الصفحات بتختار مسار الطالب على المتصفح.
export const subjectNames = Object.fromEntries(subs.map((s) => [s.id, s.name]));
