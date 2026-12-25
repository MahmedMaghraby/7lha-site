import { allSubjects } from '../data/index.js';
const SITE = import.meta.env.SITE_URL || 'https://questions-3s.pages.dev';
export async function GET() {
  return new Response(`User-agent: *\nAllow: /\nDisallow: /بحث/\nDisallow: /search-index.json\n\nSitemap: ${SITE}/sitemap.xml\n`, { headers: { 'Content-Type': 'text/plain' } });
}
