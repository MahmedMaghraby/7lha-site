// صفحة السؤال كانت بتقرا من Supabase وقت كل طلب (٤ استعلامات للزيارة). ده كان
// بياكل egress الداتابيز وبيخلّي الموقع واقف على سوبابيز. دلوقتي بتقرا من
// السنابشوت اللي جوه البناء نفسه — صفر استعلامات.
import { allQuestions } from '../data/index.js';
import { subjectPath } from './site.js';

// خريطة الورقة → أسئلتها، مرة واحدة عند البناء.
const BY_PAPER = new Map();
for (const q of allQuestions()) {
  let list = BY_PAPER.get(q.paper);
  if (!list) { list = []; BY_PAPER.set(q.paper, list); }
  list.push(q);
}

export function loadStaticQuestion(params) {
  const paper = String((params && params.paper) || '');
  const qno = Number(params && params.qno);
  if (!paper || !Number.isFinite(qno)) return null;
  const list = BY_PAPER.get(paper);
  if (!list || !list.length) return null;
  const q = list.find((x) => Number(x.qno) === qno);
  if (!q) return null;
  // المسار في اللينك لازم يطابق المادة الصح، وإلا الصفحة دي بتتخدم من مسار تاني.
  if (String(params.subject || '') !== subjectPath(q.subject)) return null;
  return {
    q,
    numbers: list
      .slice()
      .sort((a, b) => Number(a.qno) - Number(b.qno))
      .map((n) => ({ id: n.id, qno: n.qno, subject: n.subject, paper: n.paper })),
  };
}
