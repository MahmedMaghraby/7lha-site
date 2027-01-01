// بحث على الحافة بفهرس مقلوب: الكلمة المطبَّعة → أرقام الأسئلة اللي فيها الكلمة.
// الفهرس ملف ثابت بيتولّد وقت البناء (search-inv.json)، فالطلب بيدوّر في مفاتيح
// الكلمات بس (~٥٤ ألف) ويجمع المرشّحين — مش بيمر على ٢٧٨٣٦ صف ولا بيطبّع نص.
// مفيش أي قراءة على سوبابيز هنا.
export const prerender = false;

const norm = (w) =>
  String(w)
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase();

const MAX_RESULTS = 60;

let INV = null;
let LOADING = null;

const loadIndex = (env, url) => {
  if (INV) return Promise.resolve(INV);
  if (!LOADING) {
    LOADING = (async () => {
      const target = new URL('/search-inv.json', url);
      const res = env && env.ASSETS ? await env.ASSETS.fetch(target) : await fetch(target);
      if (!res.ok) throw new Error('index ' + res.status);
      const data = await res.json();
      INV = { docs: data.d || [], words: data.w || {}, keys: Object.keys(data.w || {}) };
      return INV;
    })().finally(() => {
      LOADING = null;
    });
  }
  return LOADING;
};

export const GET = async ({ url, locals }) => {
  const q = (url.searchParams.get('q') || '').trim();
  const sid = url.searchParams.get('s') || 'all';
  const ch = url.searchParams.get('ch') || 'all';
  const pid = url.searchParams.get('p') || 'all';

  const env = (locals && locals.runtime && locals.runtime.env) || {};

  let inv;
  try {
    inv = await loadIndex(env, url);
  } catch (e) {
    return new Response(JSON.stringify({ error: 'index_unavailable', detail: String(e && e.message) }), {
      status: 503,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  const tms = [...new Set(norm(q).split(/[^\u0600-\u06FF0-9a-zA-Z]+/).filter(Boolean))];

  let cand = null;
  if (tms.length) {
    for (const t of tms) {
      const set = new Set();
      for (let i = 0; i < inv.keys.length; i++) {
        const k = inv.keys[i];
        if (k.indexOf(t) === -1) continue;
        const arr = inv.words[k];
        for (let j = 0; j < arr.length; j++) set.add(arr[j]);
      }
      if (cand === null) {
        cand = set;
      } else {
        const next = new Set();
        for (const x of cand) if (set.has(x)) next.add(x);
        cand = next;
      }
      if (cand.size === 0) break;
    }
  }

  const pool = cand === null ? null : [...cand];
  const items = [];
  let total = 0;
  const scan = pool === null ? null : pool.length;

  const take = (doc) => {
    if (sid !== 'all' && doc[7] !== sid) return;
    if (ch !== 'all' && String(doc[4]) !== String(ch).split(':').pop()) return;
    if (pid !== 'all' && doc[6] !== pid) return;
    total++;
    if (items.length < MAX_RESULTS) items.push({ id: doc[0], u: doc[1], t: doc[2], c: doc[3], p: doc[5], y: doc[9] });
  };

  if (scan === null) {
    // من غير كلمة بحث: بنعرض أول ٦٠ سؤال بعد الفلاتر بس.
    for (let i = 0; i < inv.docs.length; i++) {
      take(inv.docs[i]);
      if (items.length >= MAX_RESULTS && sid === 'all' && ch === 'all' && pid === 'all') break;
    }
  } else {
    for (let i = 0; i < pool.length; i++) take(inv.docs[pool[i]]);
  }

  return new Response(JSON.stringify({ q, total, items }), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'x-search-candidates': String(scan === null ? -1 : scan),
      'x-search-keys': String(inv.keys.length),
    },
  });
};
