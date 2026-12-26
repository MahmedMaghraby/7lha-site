// لوحة الطالب: تجميع أسئلة المادة على باب، وجوه الباب على درس.
// الدرس بييجي من questions.lesson (رقم + عنوان)؛ السؤال اللي ملهوش درس
// بيفضل في الباب من غير ما يتحط في درس غلط.
import { allQuestions, chaptersOf } from '../data/index.js';

const lessonKey = (q) => (q.lesson && q.lesson.number != null ? String(q.lesson.number) : '');

const byNumber = (a, b) => {
  const pa = String(a).split('-').map((x) => parseInt(x, 10) || 0);
  const pb = String(b).split('-').map((x) => parseInt(x, 10) || 0);
  return pa[0] - pb[0] || (pa[1] || 0) - (pb[1] || 0) || String(a).localeCompare(String(b));
};

export const chapterTree = (sid) => {
  const qs = allQuestions()
    .filter((q) => q.subject === sid)
    .sort((a, b) => a.ch - b.ch || a.qno - b.qno);
  const out = [];
  for (const c of chaptersOf(sid)) {
    const list = qs.filter((q) => q.ch === c.id);
    if (!list.length) continue;
    const map = new Map();
    const loose = [];
    for (const q of list) {
      const k = lessonKey(q);
      if (!k) {
        loose.push(q);
        continue;
      }
      if (!map.has(k)) map.set(k, { key: k, title: String(q.lesson.title || '').trim(), questions: [] });
      map.get(k).questions.push(q);
    }
    out.push({
      id: c.id,
      name: c.name,
      count: list.length,
      lessons: [...map.values()].sort((a, b) => byNumber(a.key, b.key)),
      loose,
    });
  }
  return out;
};

// الأسئلة اللي على الموقع لكل مادة، عشان صفحة اللوحة تعد اللي اتحل بالظبط
// مش بالتقريب: الـid هو نفس اللي بيتحفظ على الجهاز.
export const subjectQuestionIds = () => {
  const out = {};
  for (const q of allQuestions()) (out[q.subject] = out[q.subject] || []).push(q.id);
  return out;
};
