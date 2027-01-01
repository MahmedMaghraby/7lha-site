// بحث على الحافة: الـWorker بيحمّل فهرس الأسئلة مرة واحدة ويخزنه في ذاكرة
// الـisolate، وبيرجّع أول ٦٠ نتيجة بس. المتصفح بيستلم ~٢٠ كيلو بدل ٢ ميجا.
// الفهرس ملف ثابت على الحافة (ASSETS) — مفيش أي قراءة على سوبابيز هنا.
export const prerender = false;

const normWord = (w) =>
  String(w)
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase();

const terms = (q) =>
  String(q || '')
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase()
    .split(/[^\u0600-\u06FF0-9a-zA-Z]+/)
    .filter(Boolean);

const MAX_RESULTS = 60;

// ذاكرة الـisolate: الفهرس يتحلّل مرة واحدة، وكل الطلبات بعدها بتستخدمه.
let IDX = null;
let LOADING = null;

const loadIndex = (env, url) => {
  if (IDX) return Promise.resolve(IDX);
  if (!LOADING) {
    LOADING = (async () => {
      const target = new URL('/search-index.json', url);
      const res = env && env.ASSETS ? await env.ASSETS.fetch(target) : await fetch(target);
      if (!res.ok) throw new Error('index ' + res.status);
      const data = await res.json();
      IDX = Array.isArray(data) ? data : [];
      return IDX;
    })().finally(() => {
      LOADING = null;
    });
  }
  return LOADING;
};

export const GET = async ({ request, url, locals }) => {
  const t0 = Date.now();
  const q = (url.searchParams.get('q') || '').trim();
  const sid = url.searchParams.get('s') || 'all';
  const ch = url.searchParams.get('ch') || 'all';
  const pid = url.searchParams.get('p') || 'all';

  const env = (locals && locals.runtime && locals.runtime.env) || {};

  let items;
  try {
    items = await loadIndex(env, url);
  } catch (e) {
    return new Response(JSON.stringify({ error: 'index_unavailable', detail: String(e && e.message) }), {
      status: 503,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }
  const tLoaded = Date.now();

  const tms = terms(q);
  const out = [];
  let total = 0;
  for (const it of items) {
    if (sid !== 'all' && it.sid !== sid) continue;
    if (ch !== 'all' && String(it.ch) !== String(ch).split(':').pop()) continue;
    if (pid !== 'all' && it.pid !== pid) continue;
    if (tms.length) {
      const words = (it.t + ' ' + it.c + ' ' + it.p + ' ' + it.s).split(/\s+/).map(normWord);
      let hit = true;
      for (const t of tms) {
        let found = false;
        for (const w of words) {
          if (w.includes(t)) {
            found = true;
            break;
          }
        }
        if (!found) {
          hit = false;
          break;
        }
      }
      if (!hit) continue;
    }
    total++;
    if (out.length < MAX_RESULTS) out.push({ id: it.id, u: it.u, t: it.t, c: it.c, p: it.p, y: it.y });
  }
  const tDone = Date.now();

  return new Response(JSON.stringify({ q, total, items: out }), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      // أرقام التشخيص: تحميل الفهرس / الفلترة / الإجمالي — بالمللي
      'x-search-ms': String(tDone - t0),
      'x-search-load-ms': String(tLoaded - t0),
      'x-search-filter-ms': String(tDone - tLoaded),
      'x-search-rows': String(items.length),
    },
  });
};
