// فهرس مقلوب للبحث على الحافة: كلمة مطبَّعة → أرقام الأسئلة اللي فيها الكلمة.
// بيتولّد وقت البناء زي search-index.json، فالـWorker بيقراه من ASSETS مرة
// واحدة ويحتفظ بيه في ذاكرة الـisolate — مفيش أي قراءة على سوبابيز.
import { allQuestions, chapterById, paperOf, paperYear, questionUrl, subjectInfo } from '../data/index.js';

const norm = (w) =>
  String(w)
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase();

export async function GET() {
  const docs = [];
  const words = new Map();

  allQuestions().forEach((q, i) => {
    const ch = chapterById(q.subject, q.ch);
    const p = q.paper ? paperOf(q.paper) : null;
    const s = subjectInfo(q.subject);
    docs.push([q.id, questionUrl(q), q.text, ch ? ch.name : '', q.ch, p ? p.label : '', q.paper, q.subject, s.name, paperYear(q.paper) || '']);

    const text = norm([q.text, ch ? ch.name : '', p ? p.label : '', s.name].join(' '));
    for (const w of text.split(/[^\u0600-\u06FF0-9a-zA-Z]+/)) {
      if (!w) continue;
      let arr = words.get(w);
      if (!arr) {
        arr = [];
        words.set(w, arr);
      }
      if (arr[arr.length - 1] !== i) arr.push(i);
    }
  });

  const out = { d: docs, w: Object.fromEntries(words) };
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json' } });
}
