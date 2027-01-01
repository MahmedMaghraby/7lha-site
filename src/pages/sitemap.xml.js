import { allSubjects, chaptersOf, papersOf, paperUrl, subjectUrl, chapterUrl, allQuestions, questionUrl, SITE_URL } from '../data/index.js';
export async function GET() {
  const urls = ['/', '/المواد/', '/حل/', '/حل/شابتر/', '/حل/امتحان/', '/الخصوصية/', '/الشروط/', '/تريكات/'];
  for (const s of allSubjects()) {
    urls.push(subjectUrl(s.id));
    chaptersOf(s.id).forEach((c) => urls.push(chapterUrl(s.id, c)));
    papersOf(s.id).forEach((pid) => urls.push(paperUrl(s.id, pid)));
    allQuestions().filter((q) => q.subject === s.id && q.paper).forEach((q) => urls.push(questionUrl(q)));
  }
  const today = new Date().toISOString().slice(0, 10);
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE_URL}${encodeURI(u)}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml' } });
}
