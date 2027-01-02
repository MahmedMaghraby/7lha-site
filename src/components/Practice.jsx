import { useEffect, useMemo, useRef, useState } from 'react';
import QuestionView from './qview/QuestionView.jsx';
import { postAttempt, postReport, statsEnabled, bumpDay } from '../lib/stats.js';
import { loadProfile } from '../lib/auth.js';
import { dirProps } from '../lib/bidi.js';
import { mathHtml, mdHtml } from '../lib/math.js';

// أول سؤال لسه ما اتجاوبش — ده اللي «كمّل مكان ما كنت» بيفتح عليه
const firstOpenIndex = (answers, questions) => {
  for (let i = 0; i < questions.length; i += 1) {
    if (answers[questions[i].id] === undefined) return i;
  }
  return Math.max(questions.length - 1, 0);
};

const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = (n) => String(n).replace(/[0-9]/g, (d) => AR[+d]);
const AR_LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ'];
const EN_LETTERS = ['A', 'B', 'C', 'D', 'E'];
// نسب الطلاب: أقل من ٢٠ محاولة مفيش رقم خالص (١٠٠٪ من شخصين بتكدب).
// من ٢٠ لـ٥٠ الرقم من غير شريط، وفوق ٥٠ الرقم + الشريط.
const MIN_SAMPLE = 20;
const BAR_SAMPLE = 50;
const pctOf = (st, i) => {
  if (!st || st.n < MIN_SAMPLE) return null;
  const c = (st.ch && st.ch[i]) || 0;
  return Math.round((c / st.n) * 100);
};
// «·» بين أرقام عربية بيتقري «٠» في بعض الخطوط، فالفاصل بقى شرطة.
const clean = (t) => String(t == null ? '' : t).replace(/\s*—\s*/g, ' — ');
const BM = 'halha:bm';
const REASONS = ['السؤال ناقص', 'الإجابة غلط', 'غلطة مطبعية'];

const readBM = () => { try { return JSON.parse(localStorage.getItem(BM) || '[]'); } catch (e) { return []; } };
const writeBM = (list) => { try { localStorage.setItem(BM, JSON.stringify(list)); } catch (e) {} };

const IconCheck = () => (<svg className="q-mark ok" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"></path></svg>);
const IconX = () => (<svg className="q-mark bad" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>);

// سؤال واحد في الشاشة. الاختيار بيتقفل بعد أول ضغطة، والصح بينوّر هو كمان.
// مفيش صندوق إجابة تحت: الحالة في الخيار نفسه، والشرح زرار لوحده.
export default function Practice({ questions: all = [], storageKey = 'x', gate = '', backHref = '/', backLabel = 'رجوع', chapterHref = '', chapterName = '', lang = 'ar' }) {
  const [started, setStarted] = useState(!gate);
  // «كفاية كده»: الطالب بيقفل الجلسة قبل ما يخلص الورقة، فيشوف نتيجته زي ما خلّصها
  const [stopped, setStopped] = useState(false);
  // «الشرح» كلمة تحت الاختيارات — بتفتح الكارت، مش بيظهر لوحده
  const [solOpen, setSolOpen] = useState(false);
  // بوب أب «كمّل ولا ابدأ من جديد»: null = مفيش اختيار لسه
  const [resumeAsk, setResumeAsk] = useState(false);
  const [pos, setPos] = useState(0);
  // تكبير صورة السؤال: الـCSS كان بيقول cursor:zoom-in بس مفيش أي كود بيفتحها.
  const [zoom, setZoom] = useState('');
  useEffect(() => {
    if (!zoom) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setZoom(''); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoom]);
  const [answers, setAnswers] = useState({});
  const [saved, setSaved] = useState([]);
  const [hintOpen, setHintOpen] = useState(false);

  // وضع الحل: البارين (فوق وتحت) يختفوا وانت بتحل ويرجعوا أول ما تخرج.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('q-focus');
    return () => root.classList.remove('q-focus');
  }, []);
  // نوت السؤال (اتنين صح / تصحيح اختيارات): بيبان بس للسؤال اللي عنده نوت.
  const [noteOpen, setNoteOpen] = useState(false);
  const [reported, setReported] = useState('');
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [thanks, setThanks] = useState(false);
  const dlgRef = useRef(null);
  const stripRef = useRef(null);
  const [ready, setReady] = useState(false);
  // لغة الشرح = لغة المادة دايماً: مادة إنجليزي بتعرض solution_en، ومادة عربي
  // بتعرض solution_ar. مفيش سويتش ولا تفضيل — الطالب بيشوف نسخة لغته بس.
  const subjectLang = lang === 'en' ? 'en' : 'ar';
  // حرف الاختيار بيتبع لغة السؤال، مش لغة الواجهة ولا لغة الشرح.
  const LETTERS = subjectLang === 'en' ? EN_LETTERS : AR_LETTERS;
  const explain = subjectLang;

  const questions = useMemo(() => {
    let sp = null;
    try { sp = new URLSearchParams(window.location.search); } catch (e) { sp = null; }
    if (!sp) return all;
    const pick = (sp.get('l') || '').split(',').filter(Boolean);
    // شجرة الإنجليزي بتبعت ?paper=<slug>: البارت يفتح أسئلته هو بس مش الباب كله.
    const paper = sp.get('paper') || '';
    // شجرة الإنجليزي بتبعت ?lesson=<رقم الدرس> كمان (مش ?l= بس)، وكانت بتتجاهله
    // فالسطر فوق بيفضل رقم الباب كله. بنقبل الشكلين.
    const one = sp.get('lesson') || '';
    // الدرس بقى كائن {number,title}، والرابط بيشيل رقم الدرس. بنقبل الشكلين.
    const lkey = (l) => (l && typeof l === 'object' ? String(l.number ?? '') : String(l ?? ''));
    let chosen = all;
    if (pick.length) {
      const byLesson = chosen.filter((q) => q.lesson && pick.indexOf(lkey(q.lesson)) !== -1);
      if (byLesson.length) chosen = byLesson;
    }
    if (one) {
      const byOne = chosen.filter((q) => q.lesson && lkey(q.lesson) === String(one));
      if (byOne.length) chosen = byOne;
    }
    if (paper) {
      const byPaper = chosen.filter((q) => String(q.paper || '') === paper);
      if (byPaper.length) chosen = byPaper;
    }
    return chosen;
  }, [all]);

  // السطر فوق (prac .sub) متولّد على السيرفر برقم الباب كله، فلازم يتحدّث بعد
  // الفلترة — من غير الفلتر بيفضل زي ما هو (٥٦٣)، ومعه بيبقى عدد الجلسة.
  useEffect(() => {
    const sub = document.querySelector('.prac .sub');
    if (!sub) return;
    const n = questions.length;
    const shown = lang === 'en' ? String(n) : ar(n);
    sub.textContent = sub.textContent.replace(/^\S+/, shown);
  }, [questions, lang]);

  // مؤقت الجلسة: بيبدأ مع أول فتح للتدريب، وبيتكمل بعد الريفريش لأنه متخزن
  // مع الإجابات، وبيتقفل أول ما الطالب يخلص.
  const [startedAt, setStartedAt] = useState(null);
  // المقالي: «الشرح» بيفتح نموذج الإجابة على طول
  const [essayOpen, setEssayOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    try {
      const raw = localStorage.getItem('halha:p:' + storageKey);
      if (raw) {
        const prev = JSON.parse(raw);
        if (prev && prev.a && typeof prev.a === 'object') {
          setAnswers(prev.a);
          setPos(Math.min(Math.max(prev.pos || 0, 0), Math.max(questions.length - 1, 0)));
        }
        // التايمر بيبدأ من دلوقتي في كل مرة: الوقت اللي فات مش جزء من الجلسة الجديدة.
        // (بنحفظ s للتاريخ بس، مش للعدّاد)
      }
    } catch (e) {}
    setSaved(readBM());
    setReady(true);
  }, [storageKey, questions.length]);

  const save = (a, p, start) => {
    try { localStorage.setItem('halha:p:' + storageKey, JSON.stringify({ a, pos: p, t: Date.now(), s: start || startedAt || Date.now() })); } catch (e) {}
  };

  const total = questions.length;
  useEffect(() => {
    if (!ready || startedAt) return;
    const start = Date.now();
    setStartedAt(start);
    save(answers, pos, start);
  }, [ready, startedAt]);
  const q = questions[Math.min(pos, Math.max(total - 1, 0))];
  // النص المعروض: العمود اللي الطالب اختاره. لو الإنجليزي مش موجود بنعرض
  // العربي ونقول له إنه لسه ما اتترجمش — الفراغ أسوأ من لغة تانية.
  const wantEn = explain === 'en';
  const solEn = (q && q.solutionEn) || '';
  const hintEn = (q && q.hintEn) || '';
  const solTxt = wantEn ? (solEn || (q && q.solution) || '') : ((q && q.solution) || '');
  const hintTxt = wantEn ? (hintEn || (q && q.hint) || '') : ((q && q.hint) || '');
  const solFallback = wantEn && !solEn && !!(q && q.solution);
  // الشرح مخزّن كنص واحد؛ سطوره هي الخطوات. مفيش سطور = خطوة واحدة.
  const solSteps = String(solTxt || '').split(/\n{2,}|\n/).map((x) => x.trim()).filter(Boolean);
  const finalTxt = (q && (q.finalAnswer || q.final)) || '';
  // مادة إنجليزي ومفيش تلميح إنجليزي للسؤال: الزرار بيتخفي بدل ما يفتح تلميح
  // عربي مع اعتذار. الشرح لسه بيظهر بالعربي مع الملاحظة لو الإنجليزي ناقص.
  const hideHint = wantEn && !hintEn;
  const hintFallback = wantEn && !hintEn && !!(q && q.hint) && !hideHint;
  // سؤال مفيهوش مفتاح منشور (ورقة needs_key): ميتحسبش صح ولا غلط، وميتصححش.
  const hasKey = (x) => !!x && x.answer !== undefined && x.answer !== null && String(x.answer).trim() !== '';
  const score = questions.filter((x) => hasKey(x) && answers[x.id] !== undefined && String(answers[x.id]) === String(x.answer)).length;
  const answeredCount = questions.filter((x) => answers[x.id] !== undefined).length;
  const finished = total > 0 && (answeredCount === total || stopped);
  const elapsed = startedAt ? Math.max(0, Math.floor((now - startedAt) / 1000)) : 0;
  const clock = `${ar(String(Math.floor(elapsed / 60)).padStart(2, '0'))}:${ar(String(elapsed % 60).padStart(2, '0'))}`;
  const wrongOnes = questions.filter((x) => hasKey(x) && answers[x.id] !== undefined && String(answers[x.id]) !== String(x.answer));

  const pick = (i) => {
    if (!q || answers[q.id] !== undefined) return;
    const next = { ...answers, [q.id]: i };
    setAnswers(next);
    save(next, pos);
    bumpDay();
    if (statsEnabled() && q.type === 'mcq' && hasKey(q)) postAttempt(q.id, i, String(i) === String(q.answer));
  };

  // كورة السؤال الحالي تفضل ظاهرة في شريط الأرقام (الشريط بيتسحب أفقيًا)
  useEffect(() => {
    const box = stripRef.current;
    if (!box) return;
    const now = box.querySelector('.q-strip-n.is-now');
    if (!now) return;
    const target = now.offsetLeft - box.clientWidth / 2 + now.offsetWidth / 2;
    if (box.scrollTo) box.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
    else box.scrollLeft = Math.max(0, target);
  }, [pos]);

  const go = (p) => { setPos(p); setHintOpen(false); setNoteOpen(false); setReported(''); setSolOpen(false); window.scrollTo(0, 0); };

  if (!total) return <p className="q-sub">مفيش أسئلة هنا لسه.</p>;

  // فيه بروجريشن محفوظ على الورقة دي؟ (answeredCount فوق)
  if (gate && !started) {
    return (
      <div className="q-gate">
        <button
          type="button"
          className="q-btn"
          onClick={() => {
            // لو فيه شغل قديم، نسأله الأول: يكمّل ولا يبدأ من جديد
            if (answeredCount > 0) { setResumeAsk(true); return; }
            setStarted(true);
            window.scrollTo(0, 0);
          }}
        >
          {gate}
        </button>

        {resumeAsk && (
          <div className="q-resume" role="dialog" aria-modal="true" aria-labelledby="qResumeH">
            <div className="q-resume-panel">
              <h2 id="qResumeH" className="q-resume-h">كمّل من السؤال {ar(firstOpenIndex(answers, questions) + 1)} ولا ابدأ من جديد؟</h2>
              <p className="q-resume-p">عندك {ar(answeredCount)} سؤال متجاوب في الورقة دي.</p>
              <button
                type="button"
                className="q-btn"
                onClick={() => {
                  setPos(firstOpenIndex(answers, questions));
                  setResumeAsk(false);
                  setStarted(true);
                  window.scrollTo(0, 0);
                }}
              >
                كمّل مكان ما كنت
              </button>
              <button
                type="button"
                className="q-btn ghost"
                onClick={() => {
                  setAnswers({});
                  setPos(0);
                  save({}, 0, Date.now());
                  setResumeAsk(false);
                  setStarted(true);
                  window.scrollTo(0, 0);
                }}
              >
                ابدأ من جديد
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  const picked = answers[q.id];
  const has = picked !== undefined;
  // الإجابة القصيرة (short_answer) زي المقالي: مفيش اختيارات، الطالب بيشوف نموذج
  // الإجابة ويقيّم نفسه. قبل كده كانت بتدخل على مسار الاختيار من متعدد وتطلع كارت
  // من غير اختيارات — ٢٨٦ سؤال على الموقع كانوا مش بيتحلّوا بسب ده.
  const isEssay = q.type !== 'mcq';
  // الدرجة الكاملة للسؤال من ورقة الوزارة (لو مش متسجّلة، افترض ٥)
  const marksOf = (qq) => (Number(qq && qq.marks) > 0 ? Number(qq.marks) : 5);
  const last = pos >= total - 1;
  const isSaved = saved.indexOf(q.id) !== -1;

  const toggleSave = () => {
    const next = isSaved ? saved.filter((x) => x !== q.id) : saved.concat([q.id]);
    setSaved(next);
    writeBM(next);
  };

  const openReport = () => {
    setReason('');
    setNote('');
    setThanks(false);
    if (dlgRef.current && dlgRef.current.showModal) dlgRef.current.showModal();
  };
  const closeReport = () => { if (dlgRef.current) dlgRef.current.close(); };
  const sendReport = () => {
    if (!reason) return;
    if (statsEnabled()) postReport(q.id, reason, note).catch(() => {});
    setReported('تم');
    setThanks(true);
    setTimeout(() => { closeReport(); }, 1400);
  };

  // عنوان الدرس في سطر واحد + بوكسات المصدر (٣ بالكتير)
  const lessonTitle = (q && q.lesson && q.lesson.title) ? String(q.lesson.title) : '';
  const chips = Array.from(new Set([q && q.paperLabel, q && q.sourceLabel].filter(Boolean))).slice(0, 3);

  return (
    <div className="q-prac" data-ready={ready ? '1' : '0'} dir={lang === 'en' ? 'ltr' : 'rtl'}>
      {q.note ? (
        <>
          <button type="button" className="q-notebtn" aria-expanded={noteOpen} onClick={() => setNoteOpen(!noteOpen)}>نوت</button>
          {noteOpen && <div className="q-notebox"><p>{q.note}</p></div>}
        </>
      ) : null}
      {/* شريط أرقام الأسئلة بقى أول حاجة فوق السؤال (قرار محمد ٢ يناير) */}
      <div className="q-strip" role="tablist" aria-label="أسئلة السيشن" ref={stripRef}>
        {questions.map((qq, i) => {
          const a = answers[qq.id];
          const done = a !== undefined;
          const ok = done && (qq.type !== 'mcq' ? Number(a) > 0 : String(a) === String(qq.answer));
          const cls = 'q-strip-n' + (done ? (ok ? ' is-ok' : ' is-no') : '') + (i === pos ? ' is-now' : '');
          return (
            <button
              key={qq.id}
              type="button"
              className={cls}
              aria-current={i === pos ? 'true' : undefined}
              onClick={() => go(i)}
            >
              {ar(i + 1)}
            </button>
          );
        })}
      </div>

      <QuestionView
        chips={[]}
        isEn={lang === 'en'}
        questionHtml={mathHtml(clean(q.text))}
        figure={q.image ? (
          <figure className="q-fig">
            <img src={q.image} alt={q.imageAlt || ''} loading="lazy" decoding="async" role="button" tabIndex={0}
              onClick={() => setZoom(q.image)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setZoom(q.image); } }} />
          </figure>
        ) : null}
        tools={(
          <div className="q-tools-wrap">
          <div className="q-actions q-actions-bar">
            <button type="button" className="q-act" onClick={toggleSave} aria-pressed={isSaved} aria-label="احفظ السؤال" title="احفظ">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.8l5.9-.9z"></path></svg>
            </button>
            <button type="button" className="q-act" onClick={openReport} aria-haspopup="dialog" aria-label={reported ? 'تم التبليغ' : 'معلومات عن السؤال'} aria-pressed={reported ? 'true' : 'false'} title="معلومات">
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"></circle><path d="M12 11v5M12 8h.01"></path></svg>
            </button>
            {true && (
              <button type="button" className={'q-act' + (hintOpen ? ' is-on' : '')} onClick={() => setHintOpen(!hintOpen)} aria-expanded={hintOpen} aria-label="تلميح" title="تلميح">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V15h7v-1.1A6 6 0 0 0 12 3z"></path></svg>
              </button>
            )}
          </div>
          {hintOpen && <div className="q-hintbox">{hintTxt || 'الهينت لسه مش متاح للسؤال ده.'}</div>}
          </div>
        )}
      />
      {zoom ? (
        <div className="q-lb" role="dialog" aria-modal="true" aria-label="الصورة كاملة" onClick={() => setZoom('')}>
          <button type="button" className="q-lb-x" aria-label="اقفل الصورة" onClick={(e) => { e.stopPropagation(); setZoom(''); }}>×</button>
          <img className="q-lb-img" src={zoom} alt="" onClick={(e) => e.stopPropagation()} />
        </div>
      ) : null}

      {isEssay ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* المقالي مش بيتكتب على الموقع: الطالب بيشوف نموذج الإجابة ويقيّم نفسه */}
          {!has && (
            <button
              type="button"
              className="q-btn"
              onClick={() => { const next = { ...answers, [q.id]: '0' }; setAnswers(next); save(next, pos); setEssayOpen(true); }}
            >
              الشرح
            </button>
          )}
          {has && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                قيّم نفسك من {ar(marksOf(q))}
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {Array.from({ length: marksOf(q) + 1 }, (_, i) => {
                  const on = String(picked) === String(i);
                  return (
                    <button
                      key={i}
                      type="button"
                      aria-pressed={on}
                      onClick={() => { const next = { ...answers, [q.id]: String(i) }; setAnswers(next); save(next, pos); }}
                      style={{
                        minWidth: '40px', minHeight: '40px', borderRadius: '999px',
                        border: '1.5px solid ' + (on ? 'var(--primary)' : 'var(--border)'),
                        background: on ? 'var(--primary)' : 'var(--surface)',
                        color: on ? 'var(--primary-contrast)' : 'var(--text)',
                        font: 'inherit', fontWeight: 700, cursor: 'pointer',
                      }}
                    >
                      {ar(i)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className={'q-opts' + (has ? ' is-locked' : '')} role="group" aria-label="الاختيارات">
          {q.choices.map((c, i) => {
            const isPicked = has && String(picked) === String(i);
            const isRight = has && String(q.answer) === String(i);
            const cls = 'q-opt' + (isRight ? ' is-right' : '') + (isPicked && !isRight ? ' is-wrong' : '');
            return (
              <button key={i} type="button" className={cls} data-ok={String(i) === String(q.answer) ? '1' : '0'} onClick={() => pick(i)} disabled={has} aria-pressed={isPicked}>
                <span className="q-l">{LETTERS[i]}</span>
                <span className="q-c" {...dirProps(c)} dangerouslySetInnerHTML={{ __html: mathHtml(clean(c)) }} />
                {has && pctOf(q.stats, i) !== null && <span className="q-pct">{pctOf(q.stats, i)}٪</span>}
                {isRight && <IconCheck />}
                {isPicked && !isRight && <IconX />}
                {has && q.stats && q.stats.n > BAR_SAMPLE && pctOf(q.stats, i) !== null && (
                  <i className="q-optbar" style={{ width: pctOf(q.stats, i) + '%' }} aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {has && q.stats && q.stats.n >= MIN_SAMPLE && (
        <p className="q-firsttry">{`${Math.round((q.stats.ok / q.stats.n) * 100)}٪ حلّوه صح من أول مرة · ${q.stats.n} محاولة`}</p>
      )}
      <dialog className="q-modal" ref={dlgRef} aria-labelledby="reportTitle" onClick={(e) => { if (e.target === dlgRef.current) closeReport(); }}>
        <div className="q-card">
          <h2 id="reportTitle">فيه مشكلة في السؤال؟</h2>
          <p className="q-card-sub">اختار نوع المشكلة، وتقدر تكتب تفاصيل لو تحب.</p>
          <div className="q-reasons">
            {REASONS.map((r) => (
              <button key={r} type="button" data-reason={r} aria-pressed={reason === r} onClick={() => setReason(r)}>{r}</button>
            ))}
          </div>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="تفاصيل إضافية (اختياري)" aria-label="تفاصيل إضافية" />
          <div className="q-card-actions">
            <button type="button" className="q-btn ghost sm" onClick={closeReport}>إلغاء</button>
            <button type="button" className="q-btn sm" onClick={sendReport}>إرسال</button>
          </div>
          {thanks && <p className="q-thanks">شكرًا — وصلنا تبليغك.</p>}
        </div>
      </dialog>
      {has && (solTxt || hintTxt) && (
        <button type="button" className="q-solbtn" onClick={() => setSolOpen(!solOpen)} aria-expanded={solOpen}>الشرح</button>
      )}
      {solOpen && (solTxt || hintTxt) && has && (
        <section className="q-solcard" aria-label="الشرح">
          <div className="q-solhead"><h2>الشرح</h2></div>
          {solSteps.length > 0
            ? solSteps.map((st, si) => (
                <div className="q-step" key={si}>
                  <span className="n" aria-hidden="true">{ar(si + 1)}</span>
                  <p {...dirProps(st)} dangerouslySetInnerHTML={{ __html: mdHtml(clean(st)) }} />
                </div>
              ))
            : <p className="q-note">الخطوات مش متاحة للسؤال ده.</p>}
          {solFallback && <p className="q-note">الشرح الإنجليزي لسه مش متاح للسؤال ده — ده العربي.</p>}
          {!hasKey(q) && <p className="q-note">الإجابة النموذجية مش متاحة للسؤال ده.</p>}
          {finalTxt && (
            <div className="q-final"><b>الإجابة النهائية</b><span {...dirProps(finalTxt)} dangerouslySetInnerHTML={{ __html: mdHtml(clean(finalTxt)) }} /></div>
          )}
        </section>
      )}

      <div className="q-nav">
        {/* على أول سؤال مفيش زرار رجوع — محمد شال زرار «باب ٧» خالص. */}
        {pos > 0 && <button type="button" className="q-btn ghost" onClick={() => go(pos - 1)}>السابق</button>}
        {last
          ? <button type="button" className="q-btn" onClick={() => go(0)}>من الأول</button>
          : <button type="button" className="q-btn" onClick={() => go(pos + 1)}>التالي</button>}
      </div>
      {/* شريط أرقام الأسئلة: صف واحد بيتسحب، أخضر صح · أحمر غلط · رمادي لسه */}
      <div className="q-timerrow">
        <span className="q-timer" aria-live="off">الوقت <b>{clock}</b></span>
      </div>
      {chips.length > 0 && (
        <div className="q-chips q-chips-under">
          {chips.map((c) => <span className="q-chip" key={c}>{c}</span>)}
        </div>
      )}
      {!finished && (
        <button type="button" className="q-enough" onClick={() => setStopped(true)}>كفاية كده</button>
      )}
      {finished && (
        <div className="q-result" role="region" aria-label="نتيجة التدريب">
          <div className="q-result-top">
            <b>{ar(score)} من {ar(total)}</b>
            <span className="q-result-pct">{ar(Math.round((score / Math.max(total, 1)) * 100))}٪</span>
          </div>
          <p className="q-result-line">الوقت {clock} · صح {ar(score)} · غلط {ar(total - score)}</p>
          {wrongOnes.length > 0 && (
            <div className="q-result-list">
              <span>راجع اللي غلطت فيه:</span>
              {wrongOnes.slice(0, 12).map((x) => (
                <button
                  type="button"
                  key={x.id}
                  className="q-result-q"
                  onClick={() => go(questions.indexOf(x))}
                >سؤال {ar(questions.indexOf(x) + 1)}</button>
              ))}
            </div>
          )}
          <div className="q-result-actions">
            <button
              type="button"
              className="q-btn"
              onClick={() => {
                const start = Date.now();
                setAnswers({});
                setPos(0);
                setStartedAt(start);
                save({}, 0, start);
                window.scrollTo(0, 0);
              }}
            >ابدأ تاني</button>
            <a className="q-btn ghost" href={backHref}>{backLabel}</a>
          </div>
        </div>
      )}
    </div>
  );
}
