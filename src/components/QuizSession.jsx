import { useEffect, useMemo, useRef, useState } from 'react';
import { postAttempt, statsEnabled } from '../lib/stats.js';
import { mathHtml } from '../lib/math.js';
import { QUIZ_MAX } from '../lib/quiz.js';
import { askConfirm } from './Confirm.jsx';

const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = (n) => String(n).replace(/[0-9]/g, (d) => AR[+d]);
const AR_LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ'];
const EN_LETTERS = ['A', 'B', 'C', 'D', 'E'];
// «·» بين أرقام عربية بيتقري «٠» في بعض الخطوط، فالفاصل شرطة.
const clean = (t) => String(t == null ? '' : t).replace(/\s*—\s*/g, ' — ');
const SAVE_PREFIX = 'halha:qs:';

const shuffle = (list) => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
};

// إجابات الطالب من على الجهاز: أي سؤال اتجاوب في التدريب أو في صفحة السؤال.
// ده المصدر الوحيد لـ«غلطاته» و«الدروس اللي وصلها» — مفيش حساب ولا داتا تانية.
const readHistory = () => {
  const answers = {};
  const solved = new Set();
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (k.indexOf('solved:') === 0) {
        try {
          const arr = JSON.parse(localStorage.getItem(k) || '[]');
          if (Array.isArray(arr)) arr.forEach((id) => { if (typeof id === 'string') solved.add(id); });
        } catch (e) {}
      } else if (k.indexOf('halha:p:') === 0 || k.indexOf('halha:pr:') === 0 || k.indexOf('halha:ex:') === 0) {
        try {
          const st = JSON.parse(localStorage.getItem(k) || 'null');
          if (!st || !st.a || typeof st.a !== 'object') continue;
          for (const id of Object.keys(st.a)) {
            const v = st.a[id];
            if (v === undefined || v === null || v === '') continue;
            answers[id] = v;
          }
        } catch (e) {}
      }
    }
  } catch (e) {}
  return { answers, solved };
};

// الاختيار: غلطاته الأول، وبعدها اللي حلّه (صح)، وبعدها الباقي من نفس الدروس.
// عشوائي في كل مجموعة، وكل سؤال مرة واحدة، والعدد ١٠ بالكتير.
const pickQuiz = (pool, hist) => {
  const wrong = [];
  const done = [];
  const fresh = [];
  for (const c of pool) {
    const v = hist.answers[c.id];
    if (v !== undefined) (String(v) !== String(c.a) ? wrong : done).push(c);
    else if (hist.solved.has(c.id)) done.push(c);
    else fresh.push(c);
  }
  const out = [];
  const take = (list) => {
    for (const c of shuffle(list)) {
      if (out.length >= QUIZ_MAX) return;
      out.push(c);
    }
  };
  take(wrong); take(done); take(fresh);
  return shuffle(out);
};

const indexCache = new Map();
const getIndex = async (sid) => {
  if (indexCache.has(sid)) return indexCache.get(sid);
  const res = await fetch(`/quiz-index/${encodeURIComponent(sid)}.json`);
  if (!res.ok) throw new Error('index');
  const data = await res.json();
  indexCache.set(sid, data);
  return data;
};

const bankCache = new Map();
const getBank = async (sid, ch, lk) => {
  const key = `${sid}/${ch}/${lk}`;
  if (bankCache.has(key)) return bankCache.get(key);
  const res = await fetch(`/quiz-bank/${encodeURIComponent(sid)}/${encodeURIComponent(ch)}/${encodeURIComponent(lk)}.json`);
  const rows = res.ok ? await res.json() : [];
  bankCache.set(key, rows);
  return rows;
};

export default function QuizSession({ subjects = [], tracks = [] }) {
  // boot → pick | load → solve → done. «empty» لما ميكونش فيه أسئلة تتحل.
  const [phase, setPhase] = useState('boot');
  const [items, setItems] = useState([]);
  const [answers, setAnswers] = useState({});
  const [pos, setPos] = useState(0);
  const [fin, setFin] = useState(false);
  const [scope, setScope] = useState(null);
  const [err, setErr] = useState('');
  const [mySubjects, setMySubjects] = useState([]);
  // المختار في شاشة الاختيار
  const [pickSid, setPickSid] = useState('');
  const [pickCh, setPickCh] = useState(null);
  const [lessons, setLessons] = useState(null);
  const [chosen, setChosen] = useState([]);
  const topRef = useRef(null);
  const sigRef = useRef('');
  const startedRef = useRef(false);
  // حرس الوقت: التجهيز اللي بيعلّق (شبكة بطيئة أو ملف فهرس مش موجود) كان بيسيب
  // الطالب على «بنجهّز الكويز…» للأبد، من غير رسالة ولا سكة بديلة.
  const phaseRef = useRef('boot');

  useEffect(() => { phaseRef.current = phase; }, [phase]);

  const subjectOf = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);

  const save = (a, done, list) => {
    try {
      localStorage.setItem(SAVE_PREFIX + sigRef.current, JSON.stringify({
        ids: (list || items).map((x) => x.i), a, fin: done, scope,
      }));
    } catch (e) {}
  };

  // ── تحميل كويز لمدى معيّن (مواد / باب / دروس) ─────────────────────
  const start = async (nextScope, keep) => {
    setErr('');
    setPhase('load');
    try {
      const hist = readHistory();
      const index = new Map();
      const papers = {};
      for (const sid of nextScope.subjects) {
        const data = await getIndex(sid);
        for (const pid of Object.keys(data.papers || {})) papers[pid] = data.papers[pid];
        for (const row of data.q) {
          index.set(row[0], { id: row[0], sid, ch: row[1], lk: row[2], a: row[3], qno: row[4], pid: row[5] });
        }
      }
      let ids = keep && keep.ids && keep.ids.length ? keep.ids : null;
      if (!ids) {
        let pool = [];
        for (const rec of index.values()) {
          if (nextScope.ch != null && rec.ch !== nextScope.ch) continue;
          if (nextScope.lessons && nextScope.lessons.length && nextScope.lessons.indexOf(rec.lk) === -1) continue;
          pool.push(rec);
        }
        // كويز على مادة كاملة (من غير باب محدد): دروسه اللي وصلها بس.
        if (nextScope.ch == null && !(nextScope.lessons && nextScope.lessons.length)) {
          const reached = new Set();
          for (const rec of pool) if (hist.answers[rec.id] !== undefined || hist.solved.has(rec.id)) reached.add(rec.lk);
          pool = pool.filter((rec) => reached.has(rec.lk));
        }
        ids = pickQuiz(pool, hist).map((c) => c.id);
      }
      setScope(nextScope);
      if (!ids.length) { setPhase('empty'); return; }
      // نصوص الأسئلة: درس درس، وبس الدروس اللي فيها أسئلة مختارة.
      const groups = new Map();
      for (const id of ids) {
        const rec = index.get(id);
        if (!rec) continue;
        const k = `${rec.sid}/${rec.ch}/${rec.lk}`;
        if (!groups.has(k)) groups.set(k, rec);
      }
      const bodies = new Map();
      await Promise.all([...groups.values()].map(async (rec) => {
        const rows = await getBank(rec.sid, rec.ch, rec.lk);
        for (const row of rows) bodies.set(row.i, row);
      }));
      const list = ids.map((id) => {
        const body = bodies.get(id);
        const rec = index.get(id);
        if (!body || !rec) return null;
        const sub = subjectOf[rec.sid] || {};
        return { ...body, sid: rec.sid, en: sub.lang === 'en', pid: rec.pid };
      }).filter(Boolean);
      if (!list.length) { setPhase('empty'); return; }
      setItems(list);
      setAnswers(keep && keep.a ? keep.a : {});
      // رجوع من المتصفح أو تحديث الصفحة: نرجع لنفس السؤال (?q=) لو موجود.
      let startAt = 0;
      try {
        const qp = Number(new URL(window.location.href).searchParams.get('q'));
        if (Number.isFinite(qp) && qp > 1) startAt = Math.min(qp - 1, list.length - 1);
      } catch (e) {}
      setPos(startAt);
      setFin(!!(keep && keep.fin));
      setPhase('solve');
      save(keep && keep.a ? keep.a : {}, !!(keep && keep.fin), list);
      window.scrollTo(0, 0);
    } catch (e) {
      setErr('تعذّر تجهيز الكويز. جرّب تحديث الصفحة.');
      setPhase('empty');
    }
  };

  // ── أول تحميل: من اللينك، أو كويز محفوظ، أو شاشة اختيار ────────────
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    sigRef.current = String(window.location.search || '').replace(/^\?/, '');
    phaseRef.current = 'boot';
    window.setTimeout(() => {
      if (phaseRef.current === 'boot' || phaseRef.current === 'load') {
        setErr('الكويز أخد وقت أطول من المتوقع. جرّب تحدّث الصفحة، أو اختار مادة تانية.');
        setPhase('empty');
      }
    }, 15000);
    // مواد الطالب من شعبة محفوظة — نفس قاعدة الرئيسية: مفيش مواد من بره شعبيته.
    let slugs = [];
    try {
      const track = JSON.parse(localStorage.getItem('halha:track2') || 'null');
      const tid = track && (track.track || track.id);
      const t = tracks.find((x) => x.id === tid) || null;
      if (t) {
        const el = t.elect && track && track.elective ? t.elect[track.elective] : null;
        slugs = el && el.length ? el : t.subj;
      }
    } catch (e) {}
    if (!slugs || !slugs.length) slugs = subjects.map((s) => s.id);
    setMySubjects(slugs.filter((id) => subjectOf[id]));

    let params = null;
    try { params = new URLSearchParams(window.location.search); } catch (e) {}
    const sids = (params && params.get('s') || '').split(',').map((x) => x.trim()).filter((x) => subjectOf[x]);
    if (!sids.length) { setPhase('pick'); return; }
    const chRaw = params.get('ch');
    const ch = chRaw ? Number(chRaw) : null;
    const ls = params.get('l') ? params.get('l').split(',').map((x) => x.trim()).filter(Boolean) : null;
    const nextScope = { subjects: sids, ch: Number.isFinite(ch) ? ch : null, lessons: ls };
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(SAVE_PREFIX + sigRef.current) || 'null'); } catch (e) {}
    if (saved && Array.isArray(saved.ids) && saved.ids.length) start(nextScope, saved);
    else start(nextScope);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pickChoice = (id, choice) => {
    if (fin) return;
    const next = { ...answers, [id]: choice };
    setAnswers(next);
    save(next, false);
  };

  const doneCount = items.filter((x) => answers[x.i] !== undefined).length;
  const score = items.filter((x) => answers[x.i] !== undefined && String(answers[x.i]) === String(x.a)).length;

  const submit = async () => {
    if (fin || !doneCount) return;
    const left = items.length - doneCount;
    if (left > 0 && !(await askConfirm(`فيه ${ar(left)} سؤال مش متجاوب. تسلّم برضه؟`, { ok: 'سلّم', cancel: 'رجّعني' }))) return;
    setFin(true);
    save(answers, true);
    window.scrollTo(0, 0);
    // المحاولات بتتسجل في نفس جدول التدريب — كل إجابة لوحدها.
    if (statsEnabled()) {
      await Promise.all(items.filter((x) => answers[x.i] !== undefined).map((x) => (
        postAttempt(x.i, answers[x.i], String(answers[x.i]) === String(x.a))
      )));
    }
  };

  // زرار الرجوع في المتصفح لازم يرجع للسؤال اللي قبله في نفس الجلسة، مش يخرج
  // من التدريب. بنحط رقم السؤال في الـhistory مع كل تنقّل، وبنقراه لما يرجع.
  const pushPos = (i) => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('q', String(i + 1));
      window.history.pushState({ qsPos: i }, '', url.href);
    } catch (e) {}
  };
  const go = (i) => {
    if (fin) {
      const el = document.getElementById(`qsr-${i}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    pushPos(i);
    setPos(i);
    if (topRef.current) topRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // رجوع/تقدم في المتصفح: بنقرا الرقم من الحالة (أو من ?q) ونقف على السؤال.
  useEffect(() => {
    if (fin) return undefined;
    const onPop = (e) => {
      let i = e.state && typeof e.state.qsPos === 'number' ? e.state.qsPos : null;
      if (i == null) {
        try { i = Number(new URL(window.location.href).searchParams.get('q')) - 1; } catch (err) { i = null; }
      }
      if (i == null || Number.isNaN(i) || i < 0) i = 0;
      setPos(i);
      if (topRef.current) topRef.current.scrollIntoView({ block: 'start' });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [fin]);

  const openSubject = async (sid) => {
    setPickSid(sid);
    setPickCh(null);
    setChosen([]);
    setLessons(null);
    try {
      const data = await getIndex(sid);
      setLessons(data.lessons || {});
    } catch (e) {
      setLessons({});
    }
  };

  // ── شاشة الاختيار (الدخول من «مكتبتي» أو من غير باراميتر) ──────────
  if (phase === 'pick') {
    const sub = pickSid ? subjectOf[pickSid] : null;
    const lessonRows = pickCh != null && lessons
      ? Object.entries(lessons).filter(([, v]) => v.ch === pickCh).map(([k, v]) => ({ key: k, title: v.t }))
      : [];
    return (
      <div className="qs qs-pick" ref={topRef}>
        {!sub ? (
          <>
            <h1 className="qs-h1">كويز</h1>
            <p className="qs-sub">اختار المادة، وبعدها الباب. الكويز ١٠ أسئلة من اللي حلته، وغلطاتك الأول.</p>
            <div className="qs-list">
              {mySubjects.map((sid) => (
                <button key={sid} type="button" className="qs-row" onClick={() => openSubject(sid)}>
                  <b>{subjectOf[sid].name}</b>
                  <span>{ar(subjectOf[sid].count)} سؤال</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <button type="button" className="qs-back" onClick={() => { setPickSid(''); setPickCh(null); setChosen([]); }}>رجوع</button>
            <h1 className="qs-h1">{sub.name}</h1>
            <p className="qs-sub">اختار الباب، وتقدر تحدد دروس معيّنة جواه.</p>
            <div className="qs-list">
              <button
                type="button"
                className={'qs-row' + (pickCh === null ? ' on' : '')}
                onClick={() => { setPickCh(null); setChosen([]); }}
              >
                <b>كل المادة</b>
                <span>من الدروس اللي حلتها</span>
              </button>
              {sub.chapters.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={'qs-row' + (pickCh === c.id ? ' on' : '')}
                  onClick={() => { setPickCh(c.id); setChosen([]); }}
                >
                  <b>{c.name}</b>
                  <span>{ar(c.count)} سؤال</span>
                </button>
              ))}
            </div>
            {pickCh != null && lessonRows.length > 0 && (
              <div className="qs-lessons">
                <p className="qs-lh">دروس الباب <span>سيبها كلها لو مش عايز تحدد</span></p>
                {lessonRows.map((l) => {
                  const on = chosen.indexOf(l.key) !== -1;
                  return (
                    <label key={l.key} className={'qs-lesson' + (on ? ' on' : '')}>
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => setChosen(on ? chosen.filter((x) => x !== l.key) : chosen.concat([l.key]))}
                      />
                      <span>{l.title}</span>
                    </label>
                  );
                })}
              </div>
            )}
            <button
              type="button"
              className="qs-start"
              onClick={() => start({ subjects: [pickSid], ch: pickCh, lessons: chosen.length ? chosen : null })}
            >ابدأ الكويز</button>
          </>
        )}
      </div>
    );
  }

  if (phase === 'boot' || phase === 'load') return <p className="qs-loading">بنجهّز الكويز…</p>;

  if (phase === 'empty') {
    const sid = scope && scope.subjects && scope.subjects[0];
    const sub = sid ? subjectOf[sid] : null;
    return (
      <div className="qs qs-empty" ref={topRef}>
        <h1 className="qs-h1">مفيش أسئلة كفاية</h1>
        <p className="qs-sub">
          {err || (sub
            ? `لسه ما حلّتش دروس في ${sub.name}. الكويز بيجيب من الدروس اللي حلتها بس — ابدأ التدريب وبعدين ارجع.`
            : 'لسه ما حلّتش دروس. ابدأ التدريب وبعدين ارجع للكويز.')}
        </p>
        <div className="qs-actions">
          {sub && <a className="qs-btn" href={sub.path}>ابدأ في {sub.name}</a>}
          <button type="button" className="qs-btn ghost" onClick={() => { setPhase('pick'); setPickSid(''); setPickCh(null); }}>اختار مادة تانية</button>
        </div>
      </div>
    );
  }

  if (!fin) {
    const q = items[Math.min(pos, items.length - 1)];
    if (!q) return (
      <div className="qs qs-empty" ref={topRef}>
        <h1 className="qs-h1">تعذّر تجهيز الكويز</h1>
        <p className="qs-sub">مفيش سؤال ظاهر في المكان ده. جرّب تحدّث الصفحة أو اختار مادة تانية.</p>
        <div className="qs-actions">
          <button type="button" className="qs-btn" onClick={() => { setPhase('pick'); setPickSid(''); setPickCh(null); }}>اختار مادة تانية</button>
        </div>
      </div>
    );
    const letters = q.en ? EN_LETTERS : AR_LETTERS;
    const picked = answers[q.i];
    return (
      <div className="qs" ref={topRef}>
        <div className="qs-top">
          <span className="qs-count">سؤال {ar(pos + 1)} من {ar(items.length)}</span>
          <span className="qs-done">جاوبت {ar(doneCount)}</span>
        </div>
        <div className="qs-strip" role="tablist" aria-label="أسئلة الكويز">
          {items.map((x, i) => (
            <button
              key={x.i}
              type="button"
              role="tab"
              aria-selected={i === pos}
              className={'qs-n' + (i === pos ? ' is-now' : '') + (answers[x.i] !== undefined ? ' is-set' : '')}
              onClick={() => go(i)}
            >{ar(i + 1)}</button>
          ))}
        </div>
        <p className="qs-note">الإجابات بتظهر في الآخر</p>

        <h2 className="qs-qt" dangerouslySetInnerHTML={{ __html: mathHtml(clean(q.t)) }} />
        {q.img && <figure className="qs-fig"><img src={q.img} alt={q.alt || ''} loading="lazy" decoding="async" /></figure>}
        <div className="qs-opts" role="group" aria-label="الاختيارات">
          {q.c.map((c, i) => (
            <button
              key={i}
              type="button"
              className={'qs-opt' + (String(picked) === String(i) ? ' sel' : '')}
              aria-pressed={String(picked) === String(i)}
              onClick={() => pickChoice(q.i, i)}
            >
              <span className="qs-l">{letters[i]}</span>
              <span className="qs-c" dangerouslySetInnerHTML={{ __html: mathHtml(clean(c)) }} />
            </button>
          ))}
        </div>

        <div className="qs-nav">
          <button type="button" className="qs-btn ghost" onClick={() => go(Math.max(0, pos - 1))} disabled={pos === 0}>السابق</button>
          <button type="button" className="qs-btn ghost" onClick={() => go(Math.min(items.length - 1, pos + 1))} disabled={pos === items.length - 1}>التالي</button>
        </div>
        <button type="button" className="qs-submit" onClick={submit} disabled={doneCount === 0}>سلّم الكويز</button>
        <p className="qs-hintline">التسليم نهائي — بعده بيتصحّح الكويز كله.</p>
      </div>
    );
  }

  // ── بعد التسليم: الدرجة والمراجعة الكاملة ─────────────────────────
  return (
    <div className="qs" ref={topRef}>
      <section className="qs-score">
        <div className="qs-score-k">نتيجة الكويز</div>
        <p className="qs-score-big">جاوبت <b>{ar(score)}</b> صح من {ar(items.length)}</p>
        <p className="qs-score-line">
          {`صح ${ar(score)} · غلط ${ar(doneCount - score)} · مش متجاوب ${ar(items.length - doneCount)}`}
        </p>
        <div className="qs-strip is-done" role="tablist" aria-label="أسئلة الكويز">
          {items.map((x, i) => {
            const v = answers[x.i];
            const has = v !== undefined;
            const ok = has && String(v) === String(x.a);
            return (
              <button
                key={x.i}
                type="button"
                className={'qs-n ' + (ok ? 'is-ok' : has ? 'is-no' : 'is-skip')}
                onClick={() => go(i)}
                aria-label={`سؤال ${ar(i + 1)}`}
              >{ar(i + 1)}</button>
            );
          })}
        </div>
      </section>

      <div className="qs-review">
        <div className="qs-rev-title"><b>المراجعة</b><span>دوس على أي سؤال تشوف شرحه</span></div>
        {items.map((q, i) => {
          const v = answers[q.i];
          const has = v !== undefined;
          const ok = has && String(v) === String(q.a);
          const letters = q.en ? EN_LETTERS : AR_LETTERS;
          const sol = q.en ? (q.se || q.s) : q.s;
          return (
            <article className="qs-rev" id={`qsr-${i}`} key={q.i}>
              <div className="qs-rev-head">
                <span className={'qs-chip ' + (ok ? 'ok' : has ? 'no' : 'skip')}>{ok ? 'صح' : has ? 'غلط' : 'مش متجاوب'}</span>
                <span className="qs-rev-n">سؤال {ar(i + 1)}</span>
                {q.p && <span className="qs-rev-meta">{q.p}</span>}
              </div>
              <h3 className="qs-qt" dangerouslySetInnerHTML={{ __html: mathHtml(clean(q.t)) }} />
              {q.img && <figure className="qs-fig"><img src={q.img} alt={q.alt || ''} loading="lazy" decoding="async" /></figure>}
              <div className="qs-opts is-review">
                {q.c.map((c, ci) => {
                  const isRight = String(ci) === String(q.a);
                  const isPick = has && String(v) === String(ci);
                  return (
                    <div key={ci} className={'qs-opt' + (isRight ? ' ok' : '') + (isPick && !isRight ? ' no' : '')}>
                      <span className="qs-l">{letters[ci]}</span>
                      <span className="qs-c" dangerouslySetInnerHTML={{ __html: mathHtml(clean(c)) }} />
                    </div>
                  );
                })}
              </div>
              {sol ? (
                <details className="qs-sol">
                  <summary>الشرح</summary>
                  <p>{clean(sol)}</p>
                </details>
              ) : (
                <a className="qs-more" href={q.u}>افتح السؤال بالحل خطوة بخطوة</a>
              )}
            </article>
          );
        })}
      </div>

      <div className="qs-actions">
        <button type="button" className="qs-btn" onClick={() => start(scope)}>كويز جديد</button>
        <button type="button" className="qs-btn ghost" onClick={() => { setPhase('pick'); setPickSid(''); setPickCh(null); setFin(false); }}>اختار مادة تانية</button>
        <a className="qs-btn ghost" href="/أخطائي/">أخطائي</a>
      </div>
    </div>
  );
}
