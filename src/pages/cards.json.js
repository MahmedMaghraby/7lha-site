// كروت البطاقات السريعة على السيرفر: مادة ← مفتاح الدرس ← الكروت.
// الكروت التجريبية بتتلزق بأول درس حقيقي في الفيزياء وقت البيلد، عشان
// المفتاح يفضل صح مهما اتغيّر ترتيب الدروس في المحتوى.
import { chapterTree } from '../lib/dash.js';
import { DEMO_SUBJECT, DEMO_CARDS } from '../data/cards.js';

export async function GET() {
  const out = {};
  let demo = null;
  const tree = chapterTree(DEMO_SUBJECT);
  const ch = tree[0];
  const lesson = ch && ch.lessons[0];
  if (lesson) {
    out[DEMO_SUBJECT] = { [String(lesson.key)]: DEMO_CARDS };
    demo = {
      subject: DEMO_SUBJECT,
      chapter: ch.name,
      key: String(lesson.key),
      title: lesson.title || `درس ${lesson.key}`,
      count: DEMO_CARDS.length,
    };
  }
  return new Response(JSON.stringify({ cards: out, demo }), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=600' },
  });
}
