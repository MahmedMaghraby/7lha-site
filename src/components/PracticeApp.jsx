import { dirProps } from '../lib/bidi.js';
import { useEffect, useState } from 'react';
import QuestionView from './qview/QuestionView.jsx';
import { postAttempt, statsEnabled, bumpDay } from '../lib/stats.js';
import { askConfirm } from './Confirm.jsx';

const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = (n) => String(n).replace(/[0-9]/g, (d) => AR[+d]);
const letters = ['أ', 'ب', 'ج', 'د', 'هـ'];
const clean = (t) => String(t).replace(/\s*—\s*/g, ' · ');

export default function PracticeApp({ questions, storageKey, chapterHref, chapterName = '', nextChapter = null, lang = 'ar', initialMode = null, showTimer = false }) {
  // اللوحة بتفتح مجموعة محددة: درس معيّن، وعدد أسئلة تحدده هي (?lesson=&n=).
  // التصفية بتحصل بعد التحميل، مش في الرسم الأول، عشان الصفحة تفضل زي ما
  // اتبنت على السيرفر ومايحصلش تعارض في الترطيب (hydration).
  const [items, setItems] = useState(questions);
  const total = items.length;
  const [state, setState] = useState({ pos: 0, a: {}, rev: {}, ts: {}, fin: false });
  const [ready, setReady] = useState(false);
  const [exitAsk, setExitAsk] = useState(false);
  // شريط أدوات السؤال: ★ حفظ · ⓘ معلومات · 💡 تلميح (نفس ترتيب شاشة الحل)
  const [savedQ, setSavedQ] = useState(() => {
    try { return typeof localStorage === 'undefined' ? [] : JSON.parse(localStorage.getItem('halha:bm') || '[]'); } catch (e) { return []; }
  });
  const [infoQ, setInfoQ] = useState(null);
  const [hintQ, setHintQ] = useState(null);

  // وضع التركيز: البارين يختفوا وانت بتحل/بتمتحن ويرجعوا لما تخرج.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('q-focus');
    return () => root.classList.remove('q-focus');
  }, []);
  // إعداد العرض: «تحت بعض» هو الافتراضي، والتبديل بقى من الإعدادات مش من هنا.
  // للجهاز، ومش بيغيّر أي حاجة في الحفظ: الإجابة بتتحفظ زي ما هي في الحالتين.
  const [layout, setLayout] = useState('stacked');

  // شريط الأرقام بيتسحب أفقيًا، وبيزحف لوحده لحد السؤال الحالي.
  // (بعد تعريف layout — استخدامه قبل كده بيكسر الـSSR بـTDZ.)
  useEffect(() => {
    const bar = document.querySelector('.q-dots');
    const now = bar && bar.querySelector('[aria-current="true"]');
    if (bar && now) bar.scrollTo({ left: now.offsetLeft - bar.clientWidth / 2 + now.clientWidth / 2, behavior: 'smooth' });
  }, [state.pos, layout]);
  // الوضع: تدريب (تصحيح فوري) أو امتحان (الإجابات بتتجمع وبتتبعت عند التسليم).
  const [mode, setMode] = useState('training');
  // عدّاد وقت بيعدّ لفوق في صفحة الامتحان: مفيش مدة رسمية في الداتا، فبنقول
  // الوقت اللي الطالب قعد فيه بدل ما نخترع مدة للورقة.
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') setState({ pos: parsed.pos || 0, a: parsed.a || {}, rev: parsed.rev || {}, ts: parsed.ts || {}, fin: !!parsed.fin });
      }
      const lay = localStorage.getItem('halha:layout');
      if (lay === 'stacked' || lay === 'one') setLayout(lay);
      const md = localStorage.getItem('halha:mode');
      if (md === 'exam' || md === 'training') setMode(md);
      // صفحة الامتحان الكامل بتفتح على وضع الامتحان مهما كان آخر وضع للطالب.
      if (initialMode === 'exam' || initialMode === 'training') setMode(initialMode);
      const params = new URLSearchParams(window.location.search);
      const wantLesson = params.get('lesson');
      // ?paper= من شجرة الإنجليزي: البارت بيفتح أسئلة ورقته بس
      const wantPaper = params.get('paper');
      // ?l= من اختيار أكتر من درس في صفحة المادة، و?lesson= من رابط درس واحد.
      const wantList = (params.get('l') || '').split(',').map((x) => x.trim()).filter(Boolean);
      const wantN = parseInt(params.get('n') || '', 10);
      if (wantLesson || wantList.length || wantN > 0 || wantPaper) {
        let picked = questions;
        if (wantLesson) picked = picked.filter((q) => q.lesson === wantLesson);
        else if (wantList.length) picked = picked.filter((q) => wantList.indexOf(q.lesson) !== -1);
        if (wantPaper) picked = picked.filter((q) => q.paper === wantPaper);
        if (wantN > 0) picked = picked.slice(0, wantN);
        if (picked.length) setItems(picked);
      }
    } catch (e) {}
    setReady(true);
  }, [storageKey]);

  // سطر العنوان بيتحسب من نفس الـarray اللي شريط الأرقام بيتبني منها — مش رقم
  // تاني متولّد على السيرفر. لو مفيش فلتر، items = كل أسئلة الباب، فالرقم
  // بيفضل زي ما هو (٥٦٣)؛ ولو فيه فلتر (?lesson · ?paper · ?l · ?n) بيتحدّث
  // لنفس عدد الشريط. مستحيل يختلفوا لأن المصدر واحد.
  useEffect(() => {
    try {
      const sub = document.querySelector('.prac .sub');
      if (!sub) return;
      const n = lang === 'ar' ? ar(items.length) : items.length;
      sub.textContent = `${n} أسئلة من امتحانات الوزارة واختبارات تدريبية. تقدمك بيتحفظ على جهازك.`;
    } catch (e) {}
  }, [items, lang]);

  useEffect(() => {
    if (!showTimer || state.fin) return undefined;
    const id = setInterval(() => setElapsed((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, [showTimer, state.fin]);

  const clock = (() => {
    const m = Math.floor(elapsed / 60);
    const sec = elapsed % 60;
    const two = (n) => String(n).padStart(2, '0');
    return lang === 'ar' ? `${ar(m)}:${ar(two(sec))}` : `${two(m)}:${two(sec)}`;
  })();

  const chooseMode = (next) => {
    setMode(next);
    try { localStorage.setItem('halha:mode', next); } catch (e) {}
    if (next === 'exam') restart();
    else window.scrollTo(0, 0);
  };

  const chooseLayout = (next) => {
    setLayout(next);
    try { localStorage.setItem('halha:layout', next); } catch (e) {}
    if (next === 'one') window.scrollTo(0, 0);
  };

  const persist = (next) => {
    const stamped = { ...next, t: Date.now() };
    setState(stamped);
    try { localStorage.setItem(storageKey, JSON.stringify(stamped)); } catch (e) {}
  };

  const score = items.filter((q) => q.answer !== undefined && q.answer !== null && state.a[q.id] !== undefined && String(state.a[q.id]) === String(q.answer)).length;
  // الأسئلة المقالية مش داخلة في النتيجة: النتيجة على أسئلة الاختيار بس.
  const essayCount = items.filter((q) => !q.choices || q.choices.length === 0).length;
  const graded = Math.max(0, total - essayCount);
  const done = Object.keys(state.a).length;
  const idx = Math.min(Math.max(state.pos || 0, 0), total - 1);

  const reveal = (i) => {
    const q = items[i];
    if (statsEnabled() && q.type === 'mcq') {
      const picked = state.a[q.id];
      postAttempt(q.id, picked, picked !== undefined && String(picked) === String(q.answer));
    }
    persist({ ...state, rev: { ...state.rev, [q.id]: true }, ts: { ...(state.ts || {}), [q.id]: Date.now() } });
  };

  // وضع التدريب: الاختيار بيفتح التصحيح فوراً. الطالب بيختار، بيعرف صح ولا غلط
  // في اللحظة، من غير زرار تسليم. ده اللي بيخلي التدريب تدريب.
  const pick = (i, c) => {
    const q = items[i];
    if (state.rev[q.id]) return;
    const nextState = { ...state, a: { ...state.a, [q.id]: c } };
    if (mode === 'training') {
      const right = String(c) === String(q.answer);
      bumpDay();
      if (statsEnabled() && q.type === 'mcq') postAttempt(q.id, c, right);
      persist({ ...nextState, rev: { ...state.rev, [q.id]: true }, ts: { ...(state.ts || {}), [q.id]: Date.now() } });
      return;
    }
    setState(nextState);
  };

  // كورة الرقم في آخر الصفحة بتوديك للسؤال: في «تحت بعض» بنمرر له، وفي «واحد»
  // بنغيّر المكان.
  const goTo = (i) => {
    if (layout === 'stacked') {
      const el = document.querySelector(`section.pq[data-id="${items[i].id}"]`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      persist({ ...state, pos: i });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const next = (i) => {
    if (i === total - 1) persist({ ...state, fin: true });
    else if (layout === 'stacked') {
      const el = document.querySelector(`section.pq[data-id="${items[i + 1].id}"]`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else { persist({ ...state, pos: i + 1 }); window.scrollTo(0, 0); }
  };

  // التسليم: الإجابات كلها بتتبعت مرة واحدة، وبعدها المحاولة مقفولة. اللي
  // اتسلّم مش بيتغير — عشان كده «درجتي» لها معنى.
  const submitExam = async () => {
    const answered = items.filter((q) => state.a[q.id] !== undefined && state.a[q.id] !== -1);
    if (statsEnabled()) {
      await Promise.all(answered.filter((q) => q.type === 'mcq').map((q) => {
        const c = state.a[q.id];
        return postAttempt(q.id, c, String(c) === String(q.answer));
      }));
    }
    persist({ ...state, fin: true });
    window.scrollTo(0, 0);
  };

  const restart = () => {
    persist({ pos: 0, a: {}, rev: {}, fin: false });
    window.scrollTo(0, 0);
  };

  const wrong = items.filter((q) => q.answer !== undefined && q.answer !== null && state.a[q.id] !== undefined && String(state.a[q.id]) !== String(q.answer));

  return (
    <div className="prac" data-ready={ready ? '1' : '0'}>
      <div className="pbar">
        {/* العدّاد مش هنا: مكانه في آخر الصفحة بعد كور الأرقام، زي صفحة السؤال.
            اللي فاضل فوق هو مبدّل الوضع بس. */}
        <span className="ptoggles">
        {/* صفحة الامتحان الكامل بتقفل الوضع، فمفيش مبدّل هنا — التدريب مكانه صفحة الورقة */}
        {!initialMode && (
          <span className="layouttoggle" role="group" aria-label="الوضع">
            <button type="button" className={mode === 'training' ? 'on' : ''} onClick={() => chooseMode('training')}>تدريب</button>
            <button type="button" className={mode === 'exam' ? 'on' : ''} onClick={() => chooseMode('exam')}>امتحان</button>
          </span>
        )}
        </span>
      </div>
      <div className="track"><i style={{ width: Math.round((done / total) * 100) + '%' }} /></div>
      {mode === 'exam' && !state.fin && (
        <div className="exambar">
          <span className="sm">{showTimer ? `الوقت ${clock} · ` : ''}جاوبت {ar(done)} من {ar(total)}. الإجابات مش بتتبعت غير لما تسلّم.</span>
          <button className="btn-sm" type="button" onClick={async () => { const left = total - done; if (left > 0 && !(await askConfirm(`فيه ${left} سؤال مش متجاوب. تسلّم برضه؟`, { ok: 'سلّم', cancel: 'رجّعني' }))) return; submitExam(); }}>سلّم الامتحان</button>
        </div>
      )}

      {!state.fin && (
        <div>
          {items.map((q, i) => {
            const picked = state.a[q.id] !== undefined && state.a[q.id] !== -1 ? state.a[q.id] : null;
            const open = !!state.rev[q.id];
            const mcq = q.choices && q.choices.length > 0;
            const right = picked !== null && String(picked) === String(q.answer);
            const steps = (q.steps || []).filter((x) => String(x || '').trim());
            const verdictText = q.answer === undefined || q.answer === null
              ? 'سؤال مقالي: قارن إجابتك بالخطوات'
              : picked === null ? '' : right ? 'إجابتك صح' : 'إجابتك مش صح، شوف الخطوات';
            return (
              <section className="pq" data-id={q.id} dir={lang === 'en' ? 'ltr' : 'rtl'} hidden={layout === 'one' ? i !== idx : false} key={q.id}>
                <QuestionView
                  chips={[]}
                  isEn={lang === 'en'}
                  questionHtml={clean(q.text)}
                  figure={q.img ? (
                    <figure className="fig">
                      <img src={q.img} alt={q.imgAlt || `شكل سؤال ${ar(q.qno)}`} loading="lazy" decoding="async" style={{ maxHeight: '60vh', objectFit: 'contain', width: '100%', height: 'auto' }} />
                    </figure>
                  ) : (!q.img && /الشكل|يوضح|الأشكال/.test(q.text) ? <p className="fig-note">السؤال ده بيتكلم عن شكل، ومفيش شكل متاح ليه هنا.</p> : null)}
                  tools={(
            <div className="q-tools-wrap"><div className="q-actions q-actions-bar">
                    <button type="button" className="q-act" aria-pressed={savedQ.indexOf(q.id) !== -1} aria-label="احفظ السؤال" title="احفظ"
                    onClick={() => { const on = savedQ.indexOf(q.id) !== -1; const next = on ? savedQ.filter((x) => x !== q.id) : savedQ.concat([q.id]); setSavedQ(next); try { localStorage.setItem('halha:bm', JSON.stringify(next)); } catch (e) {} }}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.8l5.9-.9z"></path></svg>
                  </button>
                    <button type="button" className="q-act" aria-label="معلومات عن السؤال" title="معلومات" aria-pressed={infoQ === q.id}
                    onClick={() => setInfoQ(infoQ === q.id ? null : q.id)}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"></circle><path d="M12 11v5M12 8h.01"></path></svg>
                  </button>
                    {q.hint && (
                      <button type="button" className={'q-act' + (hintQ === q.id ? ' is-on' : '')} aria-label="تلميح" title="تلميح" aria-expanded={hintQ === q.id}
                      onClick={() => setHintQ(hintQ === q.id ? null : q.id)}>
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V15h7v-1.1A6 6 0 0 0 12 3z"></path></svg>
                    </button>
                  )}
            </div>
            {hintQ === q.id && <div className="q-hintbox" {...dirProps(q.hint || 'الهينت لسه مش متاح للسؤال ده.')}>{q.hint || 'الهينت لسه مش متاح للسؤال ده.'}</div>}
            </div>
                  )}
                />
                {infoQ === q.id && <p className="q-info-line">سؤال {ar(q.qno)}{q.paperLabel ? ' · ' + q.paperLabel : ''}</p>}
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
                          <span className="l">{letters[ci]}</span><span className="tx" {...dirProps(c)}>{clean(c)}</span><span className="mk" aria-hidden="true" />
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="note">سؤال مقالي: اكتب إجابتك على ورقة قبل ما تفتح الحل.</p>
                )}
                <div className="qmeta qmeta-under">سؤال {ar(q.qno)}{q.paperLabel ? ' · ' + q.paperLabel : ''}</div>
                {open && (
                  <div className="sol">
                    {verdictText && (
                      <p className={'verdict' + (right ? ' good' : picked === null ? '' : ' bad')} {...dirProps(verdictText)}>{verdictText}</p>
                    )}
                    {/* مفيش وعد فاضي: العنوان والعدد بيظهروا بس لو فيه خطوات فعلية */}
                    <section className="sx">
                      {steps.length > 0 && (
                        <div className="sx-head">
                          <h2>الحل خطوة بخطوة</h2>
                          <span className="sx-n">{`${ar(steps.length)} خطوات`}</span>
                        </div>
                      )}
                      {steps.length > 0
                        ? steps.map((st, si) => (
                            <div className="sx-step" key={si}>
                              <span className="n" aria-hidden="true">{ar(si + 1)}</span>
                              <p {...dirProps(st)}>{st}</p>
                            </div>
                          ))
                        : <p className="sx-note">الخطوات مش متاحة للسؤال ده — الإجابة النهائية تحت.</p>}
                      {clean(q.final || '') && (
                        <div className="sx-final"><b>الإجابة النهائية</b><span {...dirProps(String(q.final || ''))}>{clean(q.final)}</span></div>
                      )}
                    </section>
                  </div>
                )}
                <div className="pbtns">
                  {mode === 'exam' && i !== total - 1 && <button className="btn ghost2" type="button" onClick={() => next(i)}>السؤال التالي</button>}
                  {mode === 'exam' && i === total - 1 && <button className="btn" type="button" onClick={async () => { const left = total - done; if (left > 0 && !(await askConfirm(`فيه ${left} سؤال مش متجاوب. تسلّم برضه؟`, { ok: 'سلّم', cancel: 'رجّعني' }))) return; submitExam(); }}>سلّم الامتحان</button>}
                  {mode === 'training' && !open && !mcq && <button className="btn" type="button" onClick={() => reveal(i)}>شوف الحل والإجابة</button>}
                  {mode === 'training' && open && <button className="btn" type="button" onClick={() => next(i)}>{i === total - 1 ? 'شوف النتيجة' : 'السؤال التالي'}</button>}
                  <button className="btn ghost2 q-finish" type="button" onClick={() => setExitAsk(true)}>إنهاء</button>
                  {/* الزرار التاني الكبير: رجوع لأسئلة الباب نفسه — نفس مكان «التالي» في صفحة السؤال */}
                  <a className="btn ghost2" href={chapterHref}>{chapterName ? `أسئلة ${chapterName}` : 'أسئلة الباب'}</a>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {exitAsk && (
        <div className="q-finish-dlg" role="dialog" aria-modal="true">
          <p>إحنا هنحفظ تقدمك، عايز تخرج ولا تكمّل حل؟</p>
          <div className="q-finish-row">
            <button type="button" className="btn ghost2" onClick={() => setExitAsk(false)}>أكمّل حل</button>
            <a className="btn" href={chapterHref || '/'}>أخرج</a>
          </div>
        </div>
      )}

      {!state.fin && (
        <div className="pfoot">
          {/* كور أرقام أسئلة التدريب: أخضر صح · أحمر غلط · رمادي لسه */}
          <div className="q-dots" dir="ltr" aria-label="أسئلة التدريب">
            {items.map((q, i) => {
              const p = state.a[q.id];
              const answered = p !== undefined && p !== -1;
              const ok = answered && String(p) === String(q.answer);
              return (
                <button key={q.id} type="button"
                  className={'q-dot' + (answered ? (ok ? ' is-right' : ' is-wrong') : '') + (i === idx ? ' is-now' : '')}
                  aria-label={`سؤال ${ar(i + 1)}`}
                  aria-current={i === idx ? 'true' : undefined}
                  onClick={() => goTo(i)}>{ar(i + 1)}</button>
              );
            })}
          </div>
          <p className="pcount2">{`سؤال ${ar(idx + 1)} من ${ar(total)}`}{mode !== 'exam' && <span className="sc">{`${ar(score)} صح`}</span>}</p>
          <button type="button" className="q-enough" onClick={() => { persist({ ...state, fin: true }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>خلّص واعرض النتيجة</button>
        </div>
      )}

      {state.fin && (
        <section className="presult">
          <div className="kicker">{mode === 'exam' ? 'نتيجة الامتحان' : 'نتيجة التدريب'}</div>
          <p className="big"><b>{ar(score)}</b> صح من <span>{ar(graded)}</span></p>
          <p className="sm">
            {`صح ${ar(score)} · غلط ${ar(wrong.length)} · مش متجاوب ${ar(Math.max(0, graded - done))}`}
          </p>
          {essayCount > 0 && (
            <p className="sm">{`النتيجة على أسئلة الاختيار من متعدد (${ar(graded)} سؤال). فيه ${ar(essayCount)} سؤال مقالي في الورقة مش داخل في النتيجة.`}</p>
          )}
          <p className="sm">{wrong.length > 0 ? 'راجع الأسئلة اللي غلطت فيها تحت، كل واحد بيفتح صفحته بالحل.' : done === 0 ? 'لسه ما جاوبتش أي سؤال.' : 'كل اللي جاوبته صح.'}</p>
          <div className="pbtns">
            <button className="btn" type="button" onClick={restart}>ابدأ من جديد</button>
            <a className="btn ghost2" href="/أخطائي/">أخطائي</a>
            {nextChapter
              ? <a className="btn ghost2" href={nextChapter.href}>الباب اللي بعده — {nextChapter.name}</a>
              : <a className="btn ghost2" href={chapterHref}>رجوع للباب</a>}
          </div>
          {wrong.length > 0 ? (
            <>
              <div className="sect"><b>الأسئلة اللي غلطت فيها</b><span className="sm">كل واحد بيفتح صفحته</span></div>
              {wrong.map((q) => (<a className="res" href={q.href} key={q.id}><span className="qt">{q.text}</span><span className="rm">سؤال {ar(q.qno)} · {q.paperLabel}</span></a>))}
            </>
          ) : done > 0 ? (
            <p className="sm" style="margin-top:14px">مفيش غلط — تمام!</p>
          ) : null}
        </section>
      )}
    </div>
  );
}
