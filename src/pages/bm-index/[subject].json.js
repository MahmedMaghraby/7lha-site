import { allSubjects, questionsOf, questionUrl, paperOf, paperYear, num } from '../../data/index.js';

// فهرس المحفوظات، مادة مادة: كل سؤال ومكانه وسطر تعريفي قصير.
// الصفحة بتجيب فهرس المواد اللي فيها محفوظات بس (بتعرفهم من dash-ids.json)،
// عشان تفضل خفيفة على الموبايل.
export function getStaticPaths() {
  return allSubjects().map((s) => ({ params: { subject: s.id }, props: { sid: s.id } }));
}

export async function GET({ props }) {
  const sid = props.sid;
  const name = allSubjects().find((s) => s.id === sid).name;
  const questions = {};
  for (const q of questionsOf(sid)) {
    questions[q.id] = {
      s: sid,
      h: questionUrl(q),
      t: String(q.text || '').replace(/\s+/g, ' ').trim().slice(0, 90),
      m: `سؤال ${num(q.qno, sid)} · ${paperOf(q.paper).label} · ${paperYear(q.paper)}`,
    };
  }
  return new Response(JSON.stringify({ sid, name, questions }), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' },
  });
}
