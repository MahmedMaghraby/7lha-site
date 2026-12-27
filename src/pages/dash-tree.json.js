import { allSubjects, chaptersOf, practiceUrl } from '../data/index.js';
import { chapterTree } from '../lib/dash.js';

// شجرة اللوحة: مادة ← باب ← درس، وكل درس فيه كام سؤال وفين يبدأ.
// بتتبني وقت البيلد من نفس بيانات الأسئلة، عشان الصفحة تفضل ثابتة وسريعة.
export async function GET() {
  const out = {};
  for (const s of allSubjects()) {
    const chapters = chapterTree(s.id);
    if (!chapters.length) continue;
    const raw = chaptersOf(s.id);
    out[s.id] = chapters.map((c) => {
      const href = practiceUrl(s.id, raw.find((x) => x.id === c.id) || { slug: c.id, name: c.name });
      return {
        id: c.id,
        name: c.name,
        count: c.count,
        href,
        loose: c.loose.length,
        lessons: c.lessons.map((l) => ({
          key: l.key,
          title: l.title || `درس ${l.key}`,
          count: l.questions.length,
          href,
        })),
      };
    });
  }
  return new Response(JSON.stringify(out), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' },
  });
}
