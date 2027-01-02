import { allSubjects, chaptersOf, chapterQuestions, questionUrl, practiceUrl, paperOf, paperYear, num } from '../../data/index.js';

// فهرس «أخطائي»، مادة مادة. الصفحة بتجيب المواد اللي فيها إجابات بس
// (بتعرفهم من dash-ids.json)، فمابتشيلش نص ٢٩٥٩ سؤال جوه الصفحة.
export function getStaticPaths() {
  return allSubjects().map((s) => ({ params: { subject: s.id }, props: { sid: s.id } }));
}

export async function GET({ props }) {
  const sid = props.sid;
  const name = allSubjects().find((s) => s.id === sid).name;
  const chapters = {};
  const questions = {};
  for (const c of chaptersOf(sid)) {
    const qs = chapterQuestions(sid, c.id);
    if (!qs.length) continue;
    chapters[c.id] = { n: c.name, p: practiceUrl(sid, c) };
    for (const q of qs) {
      questions[q.id] = {
        c: c.id,
        h: questionUrl(q),
        t: String(q.text || '').replace(/\s+/g, ' ').trim().slice(0, 90),
        m: `سؤال ${num(q.qno, sid)} · ${paperOf(q.paper).label} · ${paperYear(q.paper)}`,
        a: typeof q.answer === 'number' ? q.answer : null,
      };
    }
  }
  return new Response(JSON.stringify({ sid, name, chapters, questions }), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' },
  });
}
