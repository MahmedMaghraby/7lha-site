import { useEffect, useMemo, useState } from 'react';

const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = (n) => String(n).replace(/[0-9]/g, (d) => AR[+d]);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/* تطبيع حرف بحرف: بيشيل التشكيل من الكلمة الواحدة بس، فمفيش أي إزاحة
   في الفهارس وبالتالي التظليل بيقع على الكلمة الصح. */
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

function highlight(text, tms) {
  if (!tms.length) return esc(text);
  const parts = String(text).split(/(\s+)/);
  return parts
    .map((part) => {
      if (/^\s+$/.test(part) || !part) return esc(part);
      const n = normWord(part);
      return tms.some((t) => n.includes(t)) ? '<mark>' + esc(part) + '</mark>' : esc(part);
    })
    .join('');
}

/* الفهرس ١٦ ميجا: مش بنجيبه غير لما الطالب يبدأ يكتب أو يدوس على خانة البحث.
   قبل كده كان بيتحمّل مع فتح الصفحة، فالصفحة كانت بتفضل ميتة ٨–١٥ ثانية
   بتحمّل فهرس محدش طلبه. */
let indexPromise = null;
const loadIndex = () => {
  if (!indexPromise) indexPromise = fetch('/search-index.json').then((r) => r.json()).catch(() => []);
  return indexPromise;
};

export default function SearchApp({ subjects = [], chapters = [], papers = [] }) {
  const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams('');
  const [q, setQ] = useState(params.get('q') || '');
  const [sid, setSid] = useState(params.get('s') || 'all');
  const [ch, setCh] = useState(params.get('ch') || 'all');
  const [pid, setPid] = useState(params.get('p') || 'all');
  const [items, setItems] = useState([]);
  const [ready, setReady] = useState(false);
  // بنبدأ نحمّل الفهرس لما الطالب يلمس البحث، أو لو دخل على لينك فيه بحث/فلتر جاهز
  const [started, setStarted] = useState(() => !!(params.get('q') || params.get('s') || params.get('ch') || params.get('p')));

  // ثانية بعد ثانية: نص بيقول للطالب إحنا فين بدل سكوت ٨ ثواني.
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    if (ready || !started) return;
    const t = setInterval(() => setSecs((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [ready, started]);

  useEffect(() => {
    if (!started) return;
    let live = true;
    loadIndex().then((d) => { if (live) { setItems(Array.isArray(d) ? d : []); setReady(true); } })
      .catch(() => { if (live) setReady(true); });
    return () => { live = false; };
  }, [started]);

  const tms = useMemo(() => terms(q), [q]);

  const list = useMemo(() => {
    const hay = (it) => `${it.t} ${it.c} ${it.p} ${it.s}`;
    return items.filter((it) => {
      if (sid !== 'all' && it.sid !== sid) return false;
      if (ch !== 'all' && String(it.ch) !== String(ch).split(':').pop()) return false;
      if (pid !== 'all' && it.pid !== pid) return false;
      if (!tms.length) return true;
      const words = hay(it).split(/\s+/).map(normWord);
      return tms.every((t) => words.some((w) => w.includes(t)));
    });
  }, [items, sid, ch, pid, tms]);

  const syncUrl = (next) => {
    const s = { q: next.q ?? q, sid: next.sid ?? sid, ch: next.ch ?? ch, pid: next.pid ?? pid };
    const p = new URLSearchParams();
    if (s.q) p.set('q', s.q);
    if (s.sid !== 'all') p.set('s', s.sid);
    if (s.ch !== 'all') p.set('ch', String(s.ch).split(':').pop());
    if (s.pid !== 'all') p.set('p', s.pid);
    const str = p.toString();
    history.replaceState(null, '', location.pathname + (str ? '?' + str : ''));
  };

  const shown = list.slice(0, 60);

  return (
    <div className="search-page">
      <form className="searchblock" id="sf" action="/بحث/" method="get" role="search" onSubmit={(e) => { e.preventDefault(); syncUrl({ q: q.trim() }); }}>
        <label className="field">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.6" /><path d="M15.6 15.6 20 20" /></svg>
          <input type="search" name="q" id="q" placeholder="اكتب كلمة أو جملة من السؤال" aria-label="ابحث في نص الأسئلة" enterkeyhint="search" value={q}
            onFocus={() => setStarted(true)}
            onChange={(e) => { setQ(e.target.value); setStarted(true); syncUrl({ q: e.target.value }); }} />
        </label>
        <button className="sbtn" type="submit">ابحث</button>
      </form>

      <div className="chips sr-chips" role="group" aria-label="المادة">
        <span className="lbl">المادة</span>
        <a className={'chip' + (sid === 'all' ? ' on' : '')} href="/بحث/" onClick={(e) => { e.preventDefault(); setSid('all'); setCh('all'); syncUrl({ sid: 'all', ch: 'all' }); }}>الكل</a>
        {subjects.map((s) => (
          <a key={s.id} className={'chip' + (sid === s.id ? ' on' : '')} href={'/بحث/?s=' + s.id}
            onClick={(e) => { e.preventDefault(); setSid(s.id); setCh('all'); syncUrl({ sid: s.id, ch: 'all' }); }}>{s.name}</a>
        ))}
      </div>

      <div className="sr-filters">
        <span className="lbl">الباب</span>
        <select value={ch} onChange={(e) => { setCh(e.target.value); syncUrl({ ch: e.target.value }); }}
          className="sr-sel" aria-label="الباب">
          <option value="all">كل الأبواب</option>
          {subjects.map((s) => (
            <optgroup key={s.id} label={s.name}>
              {chapters.filter((c) => c.sid === s.id).map((c) => (<option key={s.id + ':' + c.id} value={s.id + ':' + c.id}>{c.name}</option>))}
            </optgroup>
          ))}
        </select>
        <span className="lbl">الورقة</span>
        <select value={pid} onChange={(e) => { setPid(e.target.value); syncUrl({ pid: e.target.value }); }}
          className="sr-sel" aria-label="الورقة">
          <option value="all">كل الأوراق</option>
          {papers.map((p) => (<option key={p.id} value={p.id}>{p.s} — {p.label}</option>))}
        </select>
      </div>

      <div className="sect">
        <b>{!started ? 'دوّر في الأسئلة' : !ready ? 'بندوّر…' : tms.length ? ar(list.length) + ' نتيجة' : ar(list.length) + ' سؤالًا'}</b>
        <span className="sm">
          {!started
            ? 'اكتب كلمة من نص السؤال، أو دوس على الخانة فوق وابدأ'
            : !ready
            ? `بنجهّز الفهرس${secs ? ' — ' + ar(secs) + ' ث' : ''}`
            : tms.length
              ? (tms.length > 1 ? 'بيدور على الكلمات كلها مع بعض' : 'بيدور في نص السؤال وعنوان الباب والورقة')
              : 'كل الأسئلة المحمّلة'}
        </span>
      </div>

      {!started && (
        <div className="emptybox">
          <p>اكتب كلمة أو جملة من نص السؤال.</p>
          <p className="sm">البحث بيدوّر في نص الأسئلة كلها — ٢٨ ألف سؤال من امتحانات الوزارة.</p>
        </div>
      )}

      {started && !ready && (
        <>
          <div className="sr-prog" role="progressbar" aria-label="بيجهّز فهرس الأسئلة" aria-valuetext={'بيجيب الفهرس' + (secs ? ' — ' + ar(secs) + ' ث' : '')}>
            <i />
          </div>
          <div className="sr-skel" aria-hidden="true">
            <div className="sr-skel-card" />
            <div className="sr-skel-card" />
            <div className="sr-skel-card" />
          </div>
        </>
      )}

      <div id="results">
        {ready && shown.map((it) => (
          <a className="res" key={it.id} href={it.u}>
            <span className="qt" dangerouslySetInnerHTML={{ __html: highlight(it.t, tms) }} />
            <span className="rm">{it.c} · {it.p}{it.y && String(it.p).indexOf(it.y) === -1 ? ' · ' + it.y : ''}</span>
          </a>
        ))}
      </div>

      {list.length > shown.length && <p className="sm" style={{ marginTop: 12 }}>بنعرض أول {ar(shown.length)} نتيجة من {ar(list.length)}. ضيّق البحث بالباب أو الورقة.</p>}

      {ready && list.length === 0 && (
        <div className="emptybox">
          <p>مفيش نتائج لـ «{q}».</p>
          <p className="sm">جرّب كلمة واحدة من نص السؤال، أو اختار المادة من فوق واتصفح الأبواب.</p>
          <p style={{ marginTop: 16 }}><a className="btn-sm" href="/حل/شابتر/">اتصفح الأبواب</a></p>
        </div>
      )}
    </div>
  );
}
