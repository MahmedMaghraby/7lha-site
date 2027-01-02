// فهرس الكويز لمادة واحدة: كل سؤال في سطر صغير (المادة، الباب، الدرس،
// رقم الإجابة الصح). الكويز بيختار من الفهرس، والنص والاختيارات والشرح
// بيتنزّلوا بعدين للدروس اللي اتختارت بس — عشان الصفحة ما تنزّلش ٩٧٥ سؤال
// عشان تختار منهم ١٠.
import { allSubjects, questionsOf, paperCleanLabel } from '../../data/index.js';
import { quizReady, lessonKeyOf } from '../../lib/quiz.js';

export function getStaticPaths() {
  return allSubjects().map((s) => ({ params: { subject: s.id }, props: { sid: s.id } }));
}

export async function GET({ props }) {
  const sid = props.sid;
  const lessons = {};
  const papers = {};
  const q = [];
  for (const x of questionsOf(sid)) {
    if (!quizReady(x)) continue;
    const lk = lessonKeyOf(x);
    if (!lessons[lk]) {
      lessons[lk] = { t: String((x.lesson && x.lesson.title) || '').trim() || (lk === 'x' ? 'أسئلة الباب' : `درس ${lk}`), ch: x.ch };
    }
    if (x.paper && !papers[x.paper]) papers[x.paper] = paperCleanLabel(x.paper);
    q.push([x.id, x.ch, lk, x.answer, x.qno, x.paper]);
  }
  return new Response(JSON.stringify({ sid, lessons, papers, q }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}
