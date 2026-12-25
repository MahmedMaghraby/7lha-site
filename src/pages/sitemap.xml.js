import { allSubjects, chaptersOf, papersOf, paperUrl, subjectUrl, chapterUrl, allQuestions, questionUrl } from '../data/index.js';
const SITE = import.meta.env.SITE_URL || 'https://questions-3s.pages.dev';
export async function GET() {
  const urls = ['/'];
  for (const s of allSubjects()) {
    urls.push(subjectUrl(s.id));
    chaptersOf(s.id).forEach((c) => urls.push(chapterUrl(s.id, c)));
    papersOf(s.id).forEach((pid) => urls.push(paperUrl(s.id, pid)));
    allQuestions().filter((q) => q.subject === s.id).forEach((q) => urls.push(questionUrl(q)));
  }
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE}${encodeURI(u)}</loc><lastmod>2026-12-25</lastmod></url>`).join('\n')}\n</urlset>`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml' } });
}
