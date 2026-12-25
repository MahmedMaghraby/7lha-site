import { allQuestions, chapterById, paperOf, paperYear, questionUrl, subjectInfo } from '../data/index.js';
export async function GET() {
  const items = allQuestions().map((q) => ({
    id: q.id, u: questionUrl(q), t: q.text,
    c: chapterById(q.subject, q.ch).name, ch: q.ch,
    p: paperOf(q.paper).label, pid: q.paper, sid: q.subject, s: subjectInfo(q.subject).name, y: paperYear(q.paper),
  }));
  return new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json' } });
}
