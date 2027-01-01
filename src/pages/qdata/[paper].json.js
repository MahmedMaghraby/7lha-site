// ملف JSON لكل ورقة: كل أسئلة الورقة مرة واحدة، بيتبني وقت البناء من السنابشوت.
// صفحة السؤال (SSR) بتقرا الملف ده من نفس الموقع بدل ما تسأل سوبابيز وقت الطلب.
import { allQuestions } from '../../data/index.js';

const BY_PAPER = new Map();
for (const q of allQuestions()) {
  let list = BY_PAPER.get(q.paper);
  if (!list) { list = []; BY_PAPER.set(q.paper, list); }
  list.push(q);
}

export function getStaticPaths() {
  return [...BY_PAPER.keys()].map((paper) => ({ params: { paper } }));
}

export function GET({ params }) {
  const list = (BY_PAPER.get(String(params.paper || '')) || [])
    .slice()
    .sort((a, b) => Number(a.qno) - Number(b.qno));
  const body = {
    numbers: list.map((n) => ({ id: n.id, qno: n.qno, subject: n.subject, paper: n.paper })),
    qs: list,
  };
  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=600' },
  });
}
