import { allQuestions, chapterById, paperOf, paperYear, questionUrl, subjectInfo } from '../data/index.js';
export async function GET() {
  const items = allQuestions().map((q) => {
    const ch = chapterById(q.subject, q.ch);
    const p = q.paper ? paperOf(q.paper) : null;
    return {
      id: q.id,
      u: questionUrl(q),
      t: q.text,
      c: ch ? ch.name : '',
      ch: q.ch,
      p: p ? p.label : '',
      pid: q.paper,
      sid: q.subject,
      s: subjectInfo(q.subject).name,
      y: paperYear(q.paper),
    };
  });
  return new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json' } });
}
