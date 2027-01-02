// مسح كاش صفحة سؤال واحدة بعد تصحيح أو حجب.
// الكاش على الـedge ١٠ دقايق، وده كافي لمعظم الحالات؛ ده للمستعجل.
// المفتاح من متغير بيئة PURGE_KEY، ولو مش موجود مفيش مسح (مش بنفتحه للكل).
export const prerender = false;

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});

export async function GET({ request, url, locals }) {
  const expected = (locals && locals.runtime && locals.runtime.env && locals.runtime.env.PURGE_KEY) || '';
  const given = url.searchParams.get('k') || '';
  if (!expected || given !== expected) return json({ ok: false, error: 'unauthorized' }, 401);
  const target = url.searchParams.get('u') || '';
  if (!target.startsWith('/')) return json({ ok: false, error: 'u must be a path like /subject/...' }, 400);
  const href = new URL(target, url.origin).href;
  let deleted = false;
  try {
    deleted = await caches.default.delete(new Request(href));
  } catch (e) {
    return json({ ok: false, error: String(e && e.message || e) }, 500);
  }
  return json({ ok: true, url: href, deleted });
}
