import { SITE_URL } from '../data/index.js';
export async function GET() {
  return new Response(`User-agent: *\nAllow: /\nDisallow: /بحث/\nDisallow: /search-index.json\n\nSitemap: ${SITE_URL}/sitemap.xml\n`, { headers: { 'Content-Type': 'text/plain' } });
}
