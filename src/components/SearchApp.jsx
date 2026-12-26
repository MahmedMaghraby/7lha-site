import { useEffect, useMemo, useState } from 'react';

const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = (n) => String(n).replace(/[0-9]/g, (d) => AR[+d]);
const norm = (s) => String(s || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\u0600-\u06FF0-9a-zA-Z\s]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function mark(text, term) {
  if (!term) return esc(text);
  const n = norm(text);
  let out = '', i = 0;
  for (;;) {
    const at = n.indexOf(term, i);
    if (at === -1) break;
    out += esc(text.slice(i, at)) + '<mark>' + esc(text.slice(at, at + term.length)) + '</mark>';
    i += term.length;
  }
  return out + esc(text.slice(i));
}

export default function SearchApp({ subjects = [], papers = [], chapters = [] }) {
  const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams('');
  const [q, setQ] = useState(params.get('q') || '');
  const [sid, setSid] = useState(params.get('s') || 'all');
  const [plab, setPlab] = useState(params.get('pl') || 'all');
  const [ch, setCh] = useState(params.get('ch') || 'all');
  const [items, setItems] = useState([]);

  useEffect(() => {
    let live = true;
    fetch('/search-index.json').then((r) => r.json()).then((d) => { if (live) setItems(d); }).catch(() => {});
    return () => { live = false; };
  }, []);

  const term = norm(q);
  const list = useMemo(() => items.filter((it) => {
    if (sid !== 'all' && it.sid !== sid) return false;
    if (plab !== 'all' && it.p !== plab) return false;
    if (ch !== 'all' && (String(it.sid) !== ch.split(':')[0] || String(it.ch) !== ch.split(':')[1])) return false;
    if (term && norm(it.t).indexOf(term) === -1) return false;
    return true;
  }), [items, sid, plab, ch, term]);

  const syncUrl = (next) => {
    const p = new URLSearchParams();
    const s = { q: next.q ?? q, sid: next.sid ?? sid, plab: next.plab ?? plab, ch: next.ch ?? ch };
    if (s.q) p.set('q', s.q);
    if (s.sid !== 'all') p.set('s', s.sid);
    if (s.plab !== 'all') p.set('pl', s.plab);
    if (s.ch !== 'all') p.set('ch', s.ch.split(':')[1]);
    const str = p.toString();
    history.replaceState(null, '', location.pathname + (str ? '?' + str : ''));
  };

  const offers = useMemo(() => {
    if (list.length) return [];
    const useSid = sid !== 'all' ? sid : 'physics';
    const chs = chapters.filter((c) => c.sid === useSid);
    const best = chs.map((c) => ({ c, n: items.filter((it) => it.sid === useSid && it.ch === c.id).length })).sort((a, b) => b.n - a.n)[0];
    const other = plab === 'all' ? (papers[1] || papers[0]) : (papers.filter((p) => p.label !== plab)[0] || papers[0]);
    if (!best || !other) return [];
    const words = {};
    items.filter((it) => it.sid === useSid).forEach((it) => norm(it.t).split(' ').forEach((w) => { if (w.length > 4) words[w] = (words[w] || 0) + 1; }));
    const word = Object.keys(words).sort((a, b) => words[b] - words[a])[0] || 'التيار';
    return [
      { l: 'أقرب باب', t: best.c.name, a: 'افتح الباب', u: best.c.url },
      { l: 'ورقة تانية', t: other.label, a: 'افتح الورقة', u: other.url },
      { l: 'كلمة تانية', t: '«' + word + '»', a: 'ابحث بالكلمة', u: '/بحث/?q=' + encodeURIComponent(word) + (sid !== 'all' ? '&s=' + sid : '') },
    ];
  }, [list.length, sid, plab, chapters, papers, items]);

  return (
    <div className="search-page">
      <form className="searchblock" id="sf" action="/بحث/" method="get" role="search" onSubmit={(e) => { e.preventDefault(); syncUrl({ q: q.trim() }); }}>
        <label className="field"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.6" /><path d="M15.6 15.6 20 20" /></svg>
          <input type="search" name="q" id="q" placeholder="اكتب كلمة من السؤال" aria-label="ابحث في نص الأسئلة" enterkeyhint="search" value={q} onChange={(e) => { setQ(e.target.value); syncUrl({ q: e.target.value }); }} />
        </label>
        <button className="sbtn" type="submit">ابحث</button>
      </form>
      <div className="chips" id="subjectChips"><span className="lbl">المادة</span>
        <a className={'chip' + (sid === 'all' ? ' on' : '')} href="/بحث/" onClick={(e) => { e.preventDefault(); setSid('all'); setCh('all'); syncUrl({ sid: 'all', ch: 'all' }); }}>الكل</a>
        {subjects.map((s) => (<a key={s.id} className={'chip' + (sid === s.id ? ' on' : '')} href={'/بحث/?s=' + s.id} onClick={(e) => { e.preventDefault(); setSid(s.id); setCh('all'); syncUrl({ sid: s.id, ch: 'all' }); }}>{s.name}</a>))}
      </div>
      <div className="chips" id="paperChips"><span className="lbl">الورقة</span>
        <a className={'chip' + (plab === 'all' ? ' on' : '')} href="/بحث/" onClick={(e) => { e.preventDefault(); setPlab('all'); syncUrl({ plab: 'all' }); }}>كل الأوراق</a>
        {papers.map((p) => (<a key={p.label} className={'chip' + (plab === p.label ? ' on' : '')} href={'/بحث/?pl=' + encodeURIComponent(p.label)} onClick={(e) => { e.preventDefault(); setPlab(p.label); syncUrl({ plab: p.label }); }}>{p.label}</a>))}
      </div>
      <label className="field" style={{ marginTop: 16 }}><span className="sm" style={{ whiteSpace: 'nowrap' }}>الباب</span>
        <select id="chSel" value={ch} onChange={(e) => { setCh(e.target.value); syncUrl({ ch: e.target.value }); }} style={{ border: 0, background: 'transparent', fontFamily: 'inherit', fontSize: 17, color: 'var(--ink)', width: '100%', outline: 'none' }}>
          <option value="all">كل الأبواب</option>
          {subjects.map((s) => (
            <optgroup key={s.id} label={s.name}>
              {chapters.filter((c) => c.sid === s.id).map((c) => (<option key={s.id + ':' + c.id} value={s.id + ':' + c.id}>{c.name}</option>))}
            </optgroup>
          ))}
        </select>
      </label>
      <div className="sect"><b id="count">{term ? ar(list.length) + ' نتيجة' : ar(list.length) + ' سؤالًا'}</b><span className="sm" id="hint">{term ? 'داخل نص الأسئلة' : 'كل الأسئلة المحمّلة'}</span></div>
      <div id="results">
        {list.map((it) => (<a className="res" key={it.id} href={it.u}><span className="qt" dangerouslySetInnerHTML={{ __html: mark(it.t, term) }} /><span className="rm">{it.c} · {it.p} · {it.y}</span></a>))}
      </div>
      {list.length === 0 && (
        <div className="empty" id="empty">
          <p id="emptyMsg">مفيش نتائج لـ «{q}».</p>
          <p className="sm">الكلمة مش مكتوبة في نص الأسئلة المحمّلة. عندك تلات طرق توصل للسؤال.</p>
          <div className="sect" style={{ marginTop: 24 }}><b>بدايل</b><span className="sm">كل واحدة تفتح نتيجة</span></div>
          <div id="offers">
            {offers.map((r) => (<a className="offer" key={r.l} href={r.u}><span><span className="ol">{r.l}</span><span className="ot">{r.t}</span></span><span className="act">{r.a}</span></a>))}
          </div>
        </div>
      )}
    </div>
  );
}
