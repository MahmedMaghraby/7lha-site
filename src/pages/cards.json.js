// كروت البطاقات السريعة على السيرفر: مادة ← مفتاح الدرس ← الكروت.
// الكروت بتتحقق وقت البيلد: أي كارت مفتاح درسه مش موجود في شجرة الدروس بيتشال،
// عشان الكارت ما يلزقش على درس غلط لو ترتيب المحتوى اتغيّر.
import { chapterTree } from '../lib/dash.js';
import { CARDS } from '../data/cards.js';

export async function GET() {
  const out = {};
  for (const [sid, byLesson] of Object.entries(CARDS)) {
    const tree = chapterTree(sid);
    const valid = new Set();
    tree.forEach((c) => (c.lessons || []).forEach((l) => valid.add(String(l.key))));
    const kept = {};
    for (const [key, list] of Object.entries(byLesson)) {
      if (!valid.has(String(key))) continue;
      if (Array.isArray(list) && list.length) kept[String(key)] = list;
    }
    if (Object.keys(kept).length) out[sid] = kept;
  }
  return new Response(JSON.stringify({ cards: out }), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=600' },
  });
}
