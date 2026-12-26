import { useEffect, useState } from 'react';

const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = (n) => String(n).replace(/[0-9]/g, (d) => AR[+d]);
const letters = ['أ', 'ب', 'ج', 'د', 'هـ'];
const clean = (t) => String(t).replace(/\s*—\s*/g, ' · ');

export default function PracticeApp({ questions, storageKey, chapterHref }) {
  const total = questions.length;
  const [state, setState] = useState({ pos: 0, a: {}, rev: {}, ts: {}, fin: false });
  const [hints, setHints] = useState({});
  const [saved, setSaved] = useState([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') setState({ pos: parsed.pos || 0, a: parsed.a || {}, rev: parsed.rev || {}, ts: parsed.ts || {}, fin: !!parsed.fin });
      }
    } catch (e) {}
    setReady(true);
  }, [storageKey]);

  useEffect(() => {
    try {
      const a = JSON.parse(localStorage.getItem('halha:saved') || '[]');
      if (Array.isArray(a)) setSaved(a);
    } catch (e) {}
  }, []);

  const toggleSave = (id) => setSaved((cur) => {
    const next = cur.indexOf(id) > -1 ? cur.filter((x) => x !== id) : [...cur, id];
    try { localStorage.setItem('halha:saved', JSON.stringify(next)); } catch (e) {}
    return next;
  });

  const persist = (next) => {
    const stamped = { ...next, t: Date.now() };
    setState(stamped);
    try { localStorage.setItem(storageKey, JSON.stringify(stamped)); } catch (e) {}
  };

  const score = questions.filter((q) => q.answer !== undefined && q.answer !== null && state.a[q.id] !== undefined && String(state.a[q.id]) === String(q.answer)).length;
  const done = Object.keys(state.a).length;
  const idx = Math.min(Math.max(state.pos || 0, 0), total - 1);

  const reveal = (i) => {
    const q = questions[i];
    persist({ ...state, rev: { ...state.rev, [q.id]: true }, ts: { ...(state.ts || {}), [q.id]: Date.now() } });
  };

  const pick = (i, c) => {
    const q = questions[i];
    if (state.rev[q.id]) return;
    setState((s) => ({ ...s, a: { ...s.a, [q.id]: c } }));
  };

  const next = (i) => {
    if (i === total - 1) persist({ ...state, fin: true });
    else { persist({ ...state, pos: i + 1 }); window.scrollTo(0, 0); }
  };

  const restart = () => {
    persist({ pos: 0, a: {}, rev: {}, fin: false });
    setHints({});
    window.scrollTo(0, 0);
  };

  const showHint = (id) => setHints((h) => ({ ...h, [id]: true }));

  const wrong = questions.filter((q) => q.answer !== undefined && q.answer !== null && state.a[q.id] !== undefined && String(state.a[q.id]) !== String(q.answer));

  return (
    <div className="prac" data-ready={ready ? '1' : '0'}>
      <div className="pbar"><span id="pcount">{state.fin ? 'خلصت الباب' : `سؤال ${ar(idx + 1)} من ${ar(total)}`}</span><span id="pscore">{ar(score)} صح</span></div>
      <div className="track"><i style={{ width: Math.round((done / total) * 100) + '%' }} /></div>

      {!state.fin && (
        <div>
          {questions.map((q, i) => {
            const picked = state.a[q.id] !== undefined && state.a[q.id] !== -1 ? state.a[q.id] : null;
            const open = !!state.rev[q.id];
            const mcq = q.choices && q.choices.length > 0;
            const right = picked !== null && String(picked) === String(q.answer);
            const hintOn = !!hints[q.id];
            const isSaved = saved.indexOf(q.id) > -1;
            return (
              <section className="pq" data-id={q.id} hidden={i !== idx} key={q.id}>
                <div className="qmeta">سؤال {ar(q.qno)} · {q.paperLabel} · {q.type === 'essay' ? 'سؤال مقالي' : 'اختيار من متعدد'}{q.source ? ` · ${q.source}` : ''}</div>
                <h2 className="qtext">{q.text}</h2>
                {q.figNote && <p className="fignote">السؤال ده فيه شكل. {q.paperUrl ? <a href={q.paperUrl} target="_blank" rel="noopener">شوفه في الورقة الأصلية (PDF)</a> : 'شوفه في ورقة الوزارة الأصلية.'}</p>}
                {q.fig && <div className="fig" dangerouslySetInnerHTML={{ __html: q.fig }} />}
                <div className="qactions">
                  <button className={'savebtn' + (isSaved ? ' on' : '')} type="button" aria-pressed={isSaved ? 'true' : 'false'} onClick={() => toggleSave(q.id)}>{isSaved ? 'محفوظ ✓' : 'حفظ السؤال'}</button>
                  {q.hint && !hintOn && <button className="hintbtn" type="button" onClick={() => showHint(q.id)}>تلميح قبل ما تجاوب</button>}
                </div>
                {q.hint && hintOn && <div className="hint open"><b>تلميح</b><p>{q.hint}</p></div>}
                {mcq ? (
                  <div className="opts" role="group" aria-label="الاختيارات">
                    {q.choices.map((c, ci) => {
                      const isSel = picked === ci;
                      const isOk = open && String(ci) === String(q.answer);
                      const isBad = open && isSel && String(ci) !== String(q.answer);
                      return (
                        <button key={ci} type="button" disabled={open}
                          className={'opt' + (isSel && !open ? ' sel' : '') + (isOk ? ' ok' : '') + (isBad ? ' bad' : '')}
                          onClick={() => pick(i, ci)}>
                          <span className="l">{letters[ci]}</span><span className="tx">{clean(c)}</span><span className="mk" aria-hidden="true" />
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="note">سؤال مقالي: اكتب إجابتك على ورقة قبل ما تفتح الحل.</p>
                )}
                {open && (
                  <div className="sol">
                    <p className={'verdict' + (right ? ' good' : picked === null ? '' : ' bad')}>
                      {q.answer === undefined || q.answer === null ? 'سؤال مقالي: قارن إجابتك بالشرح' : picked === null ? 'الإجابة الصح: ' + letters[q.answer] : right ? 'إجابتك صح' : 'إجابتك مش صح، شوف الشرح'}
                    </p>
                    <div className="solh"><b>{q.steps.length === 1 ? 'الشرح' : 'الحل خطوة بخطوة'}</b>{q.steps.length > 1 && <span className="sm">{ar(q.steps.length)} خطوات</span>}</div>
                    {q.steps.length === 1
                      ? <p className="soltext">{clean(q.steps[0])}</p>
                      : q.steps.map((s, si) => (<div className="step" key={si}><h3>الخطوة {ar(si + 1)}</h3><p>{s}</p></div>))}
                    <div className="ans"><b>الإجابة</b><span>{clean(q.final)}</span></div>
                  </div>
                )}
                <div className="pbtns">
                  {!open && <button className="btn" type="button" disabled={mcq && picked === null} onClick={() => reveal(i)}>شوف الحل والإجابة</button>}
                  {open && <button className="btn" type="button" onClick={() => next(i)}>{i === total - 1 ? 'شوف النتيجة' : 'السؤال التالي'}</button>}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {state.fin && (
        <section className="presult">
          <div className="kicker">نتيجة التدريب</div>
          <p className="big"><b>{ar(score)}</b> صح من <span>{ar(done || total)}</span></p>
          <p className="sm">{done < total ? `النتيجة على أسئلة الاختيار من متعدد. في الباب ${ar(total)} أسئلة، ${ar(total - done)} منها مقالي مش داخلين في النتيجة.` : score === total ? 'كله صح. الباب ده خلص.' : 'راجع الأسئلة اللي غلطت فيها تحت، كل واحد بيفتح صفحته.'}</p>
          {done < total && <p className="sm">{score === done ? 'كل اللي حليته صح.' : 'راجع الأسئلة اللي غلطت فيها تحت، كل واحد بيفتح صفحته.'}</p>}
          <div className="pbtns"><button className="btn" type="button" onClick={restart}>ابدأ من جديد</button><a className="btn ghost2" href={chapterHref}>رجوع للباب</a><a className="btn ghost2" href="/أخطائي/">أخطائي</a></div>
          {wrong.length > 0 && (
            <>
              <div className="sect"><b>الأسئلة اللي غلطت فيها</b><span className="sm">كل واحد بيفتح صفحته</span></div>
              {wrong.map((q) => (<a className="res" href={q.href} key={q.id}><span className="qt">{q.text}</span><span className="rm">سؤال {ar(q.qno)} · {q.paperLabel}</span></a>))}
            </>
          )}
        </section>
      )}
    </div>
  );
}
