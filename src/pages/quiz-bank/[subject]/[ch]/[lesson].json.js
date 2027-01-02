// بنك الكويز: أسئلة درس واحد كاملة (نص واختيارات وإجابة وشرح). الكويز بينزّل
// الدروس اللي اتختارت بس، مش المادة كلها.
import { allSubjects, questionsOf, paperCleanLabel, questionUrl } from '../../../../data/index.js';
import { qForClient } from '../../../../lib/qa.js';
import { quizReady, lessonKeyOf } from '../../../../lib/quiz.js';

export function getStaticPaths() {
  const paths = [];
  for (const s of allSubjects()) {
    const seen = new Set();
    for (const x of questionsOf(s.id)) {
      if (!quizReady(x)) continue;
      // السؤال اللي مالوش درس ميتحطّش في المسار: Astro بيرفض باراميتر اختياري
      // بقيمة '' وبيوقّع البناء كله (Missing parameter: lesson).
      const lk = lessonKeyOf(x);
      if (!lk) continue;
      const k = `${x.ch}|${lk}`;
      if (seen.has(k)) continue;
      seen.add(k);
      paths.push({ params: { subject: s.id, ch: String(x.ch), lesson: lk }, props: { sid: s.id, ch: x.ch, lesson: lk } });
    }
  }
  return paths;
}

export async function GET({ props }) {
  const out = [];
  for (const x of questionsOf(props.sid)) {
    if (!quizReady(x) || x.ch !== props.ch || lessonKeyOf(x) !== props.lesson) continue;
    const c = qForClient(x);
    out.push({
      i: c.id,
      t: c.text,
      c: c.choices,
      a: c.answer,
      s: c.solution,
      se: c.solutionEn,
      h: c.hint,
      he: c.hintEn,
      img: c.image,
      alt: c.imageAlt,
      q: c.no,
      p: x.paper ? paperCleanLabel(x.paper) : '',
      u: questionUrl(x),
    });
  }
  return new Response(JSON.stringify(out), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}
