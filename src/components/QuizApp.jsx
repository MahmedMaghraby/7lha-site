import { useEffect, useMemo, useState } from 'react';
import CrowdStats from './CrowdStats.jsx';
import { gradeEssay as gradeWithKeywords } from '../lib/grader.js';
import { K, logAttempt, markRight, markWrong, isSaved, toggleSaved, dueIds, readJSON, writeJSON } from '../lib/store.js';

const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = (n) => String(n).replace(/[0-9]/g, (d) => AR[+d]);
const letters = ['أ', 'ب', 'ج', 'د', 'هـ'];
const clean = (t) => String(t || '').replace(/\s*—\s*/g, ' · ');
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const mmss = (sec) => {
  const m = Math.floor(Math.max(sec, 0) / 60);
  const s = Math.max(sec, 0) % 60;
  return `${ar(String(m).padStart(2, '0'))}:${ar(String(s).padStart(2, '0'))}`;
};

// One runner for every way a question can be answered:
//   practice — one question at a time, hint, reveal, progress saved
//   quiz     — same, but a random handful from a chapter
//   exam     — a whole paper, no feedback until the end, with a timer
//   review   — the questions that are due again
export default function QuizApp({
  mode = 'practice',
  questions = [],
  storageKey = '',
  timerMinutes = 0,
  pick = 0,
  dueOnly = false,
  backHref = '/',
  backLabel = 'رجوع',
  heading = '',
}) {
  const timed = mode === 'exam' && timerMinutes > 0;
  const [list, setList] = useState(mode === 'quiz' ? [] : questions);
  const [loading, setLoading] = useState(mode === 'quiz');
  const [pos, setPos] = useState(0);
  const [answers, setAnswers] = useState({});
  const [revealed, setRevealed] = useState({});
  const [essay, setEssay] = useState({});
  const [grades, setGrades] = useState({});
  const [graded, setGraded] = useState({});
  const [hints, setHints] = useState({});
  const [saved, setSaved] = useState([]);
  const [phase, setPhase] = useState('run');
  const [left, setLeft] = useState(timerMinutes * 60);
  const [ready, setReady] = useState(false);
  const [redoSet, setRedoSet] = useState(null);

  // restore a practice session, or pick the questions for a quiz / review run
  useEffect(() => {
    setSaved(readSafeSaved());
    if (mode === 'quiz') {
      const pool = pick > 0 ? shuffle(questions).slice(0, pick) : shuffle(questions);
      setList(pool);
      setLoading(false);
      setReady(true);
      return;
    }
    const fromUrl = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('due') === '1';
    if (dueOnly || fromUrl) {
      const due = dueIds();
      setList(questions.filter((q) => due.indexOf(q.id) > -1));
      setLoading(false);
      setReady(true);
      return;
    }
    if (mode === 'practice' && storageKey) {
      const st = readJSON(storageKey, null);
      if (st && typeof st === 'object') {
        setPos(st.pos || 0);
        setAnswers(st.a || {});
        setRevealed(st.rev || {});
        setGrades(st.g || {});
        if (st.fin) setPhase('done');
      }
    }
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const persist = (next) => {
    if (mode !== 'practice' || !storageKey) return;
    writeJSON(storageKey, { ...next, t: Date.now() });
  };

  const state = () => ({ pos, a: answers, rev: revealed, g: grades, fin: phase === 'done' });
  const commit = (patch) => {
    const next = { ...state(), ...patch };
    if (patch.pos !== undefined) setPos(patch.pos);
    if (patch.a !== undefined) setAnswers(patch.a);
    if (patch.rev !== undefined) setRevealed(patch.rev);
    if (patch.g !== undefined) setGrades(patch.g);
    if (patch.fin !== undefined) setPhase(patch.fin ? 'done' : 'run');
    persist(next);
  };

  // exam clock
  useEffect(() => {
    if (!timed || phase === 'done' || !ready) return undefined;
    if (left <= 0) { submitExam(); return undefined; }
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, timed, phase, ready]);

  const total = list.length;
  const idx = Math.min(Math.max(pos, 0), Math.max(total - 1, 0));
  const q = list[idx];

  const mcq = (x) => !!(x && x.choices && x.choices.length);
  const mcqTotal = list.filter(mcq).length;
  const essayTotal = total - mcqTotal;

  const rightOf = (x) => {
    if (!x) return 0;
    if (mcq(x)) return String(answers[x.id]) === String(x.answer) ? 1 : 0;
    return typeof grades[x.id] === 'number' ? grades[x.id] : 0;
  };
  const score = list.reduce((s, x) => s + rightOf(x), 0);
  const answeredCount = list.filter((x) => answers[x.id] !== undefined || typeof grades[x.id] === 'number').length;
  const wrongList = list.filter((x) => answeredCount && rightOf(x) < 1);

  const pickChoice = (i, c) => {
    if (revealed[q.id] || phase === 'done') return;
    commit({ a: { ...answers, [q.id]: c } });
  };

  const record = (x, value) => {
    logAttempt({ id: x.id, subject: x.sid, ch: x.ch }, value);
    if (value >= 1) markRight(x.id); else markWrong(x.id);
  };

  const reveal = (i) => {
    const x = list[i];
    const value = mcq(x) ? (String(answers[x.id]) === String(x.answer) ? 1 : 0) : undefined;
    commit({ rev: { ...revealed, [x.id]: true } });
    if (value !== undefined) record(x, value);
  };

  const runGrader = (x) => {
    const result = gradeWithKeywords(x, essay[x.id] || '');
    if (!result) return;
    setGraded((g) => ({ ...g, [x.id]: result }));
    commit({ g: { ...grades, [x.id]: result.score } });
    record(x, result.score);
  };

  const gradeEssay = (value) => {
    commit({ g: { ...grades, [q.id]: value } });
    record(q, value);
  };

  const go = (i) => {
    if (i < 0 || i >= total) return;
    commit({ pos: i });
    window.scrollTo(0, 0);
  };

  const finishPractice = () => {
    commit({ fin: true });
    window.scrollTo(0, 0);
  };

  const restart = () => {
    setAnswers({});
    setRevealed({});
    setGrades({});
    setHints({});
    setPos(0);
    setPhase('run');
    if (mode === 'practice' && storageKey) writeJSON(storageKey, { pos: 0, a: {}, rev: {}, g: {}, fin: false, t: Date.now() });
    window.scrollTo(0, 0);
  };

  const submitExam = () => {
    if (phase === 'done') return;
    for (const x of list) {
      const val = mcq(x) ? (String(answers[x.id]) === String(x.answer) ? 1 : 0) : (typeof grades[x.id] === 'number' ? grades[x.id] : 0);
      record(x, val);
    }
    setPhase('done');
    window.scrollTo(0, 0);
  };

  const redoWrong = () => {
    const set = wrongList.length ? wrongList : [];
    if (!set.length) return;
    const nextA = { ...answers };
    const nextR = { ...revealed };
    const nextG = { ...grades };
    for (const x of set) { delete nextA[x.id]; delete nextR[x.id]; delete nextG[x.id]; }
    setAnswers(nextA); setRevealed(nextR); setGrades(nextG);
    setList(set); setPos(0); setRedoSet(set); setPhase('run');
    if (timed) setLeft(timerMinutes * 60);
    window.scrollTo(0, 0);
  };

  if (!ready || loading) return <div className="prac"><p className="sm">بيتجهّز…</p></div>;
  if (!total) {
    return (
      <div className="prac">
        <div className="empty">
          <p>مفيش أسئلة هنا لسه.</p>
          <p className="sm">ارجع للباب وابدأ التدريب، والأسئلة اللي تغلط فيها هترجع لك تلقائي بعد أسبوع.</p>
          <p style={{ marginTop: 16 }}><a className="btn-sm" href={backHref}>{backLabel}</a></p>
        </div>
      </div>
    );
  }

  const done = phase === 'done';
  const pct = Math.round((answeredCount / total) * 100);

  return (
    <div className="prac hasbar">
      <div className="qbar">
        <span className="qcount">{done ? 'خلصت' : `سؤال ${ar(idx + 1)} من ${ar(total)}`}</span>
        <span className="qside">
          {timed && !done && <b className={'timer' + (left < 120 ? ' low' : '')}>{mmss(left)}</b>}
          {!timed && <b>{ar(Math.round(score * 10) / 10)} صح</b>}
        </span>
      </div>
      <div className="track"><i style={{ width: `${pct}%` }} /></div>

      {!done && q && (
        <section className="pq">
          <div className="qmeta">
            سؤال {ar(q.qno)} · {q.paperLabel}{q.type === 'essay' ? ' · مقالي' : ''}{q.source ? ` · ${q.source}` : ''}
          </div>
          <h2 className="qtext">{q.text}</h2>
          {q.figNote && (
            <p className="fignote">
              السؤال ده فيه شكل.{' '}
              {q.paperUrl
                ? <a href={q.paperUrl} target="_blank" rel="noopener">شوفه في الورقة الأصلية (PDF)</a>
                : 'شوفه في ورقة الوزارة الأصلية.'}
            </p>
          )}
          {q.fig && <div className="fig" dangerouslySetInnerHTML={{ __html: q.fig }} />}
          {q.img && (
            <figure className="qfig">
              <img src={q.img} alt={q.imgAlt || ''} loading="lazy" decoding="async" />
            </figure>
          )}

          <div className="qactions">
            <button
              className={'savebtn' + (saved.indexOf(q.id) > -1 ? ' on' : '')}
              type="button"
              aria-pressed={saved.indexOf(q.id) > -1 ? 'true' : 'false'}
              onClick={() => setSaved(toggleSaved(q.id))}
            >
              {saved.indexOf(q.id) > -1 ? 'محفوظ ✓' : 'حفظ السؤال'}
            </button>
            {q.hint && !hints[q.id] && (
              <button className="hintbtn" type="button" onClick={() => setHints({ ...hints, [q.id]: true })}>تلميح قبل ما تجاوب</button>
            )}
          </div>
          {q.hint && hints[q.id] && <div className="hint open"><b>تلميح</b><p>{clean(q.hint)}</p></div>}

          {mcq(q) ? (
            <div className="opts" role="group" aria-label="الاختيارات">
              {q.choices.map((c, ci) => {
                const isSel = String(answers[q.id]) === String(ci);
                const open = !!revealed[q.id];
                const isOk = open && String(ci) === String(q.answer);
                const isBad = open && isSel && String(ci) !== String(q.answer);
                return (
                  <button
                    key={ci}
                    type="button"
                    disabled={open}
                    className={'opt' + (isSel && !open ? ' sel' : '') + (isOk ? (open && String(answers[q.id]) !== String(q.answer) ? ' ok soft' : ' ok') : '') + (isBad ? ' bad' : '')}
                    onClick={() => pickChoice(idx, ci)}
                  >
                    <span className="l">{letters[ci]}</span>
                    <span className="tx">{clean(c)}</span>
                    <span className="mk" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="essay">
              <label className="lbl" htmlFor={'e' + q.id}>اكتب إجابتك هنا، وبعدها قارنها بالإجابة النموذجية.</label>
              <textarea
                id={'e' + q.id}
                rows={4}
                value={essay[q.id] || ''}
                onChange={(e) => setEssay({ ...essay, [q.id]: e.target.value })}
                disabled={!!revealed[q.id]}
              />
            </div>
          )}

          {revealed[q.id] && (
            <div className="sol">
              {mcq(q) && (
                <p className={'verdict' + (String(answers[q.id]) === String(q.answer) ? ' good' : answers[q.id] === undefined ? '' : ' bad')}>
                  {answers[q.id] === undefined
                    ? 'الإجابة الصح: ' + letters[q.answer]
                    : String(answers[q.id]) === String(q.answer) ? 'إجابتك صح ✓' : 'إجابتك مش صح ✗'}
                </p>
              )}
              {!mcq(q) && (
                <p className="verdict">الإجابة النموذجية</p>
              )}
              <div className="solh"><b>{q.steps.length === 1 ? 'الشرح' : 'الحل خطوة بخطوة'}</b>{q.steps.length > 1 && <span className="sm">{ar(q.steps.length)} خطوات</span>}</div>
              {q.steps.length === 1
                ? <p className="soltext">{clean(q.steps[0])}</p>
                : q.steps.map((s, si) => (<div className="step" key={si}><h3>الخطوة {ar(si + 1)}</h3><p>{clean(s)}</p></div>))}
              <div className="ans"><b>الإجابة</b><span>{clean(q.final)}</span></div>
              {!mcq(q) && q.keyTerms && q.keyTerms.length > 0 && (
                <div className="gradebox">
                  {!graded[q.id] ? (
                    <button className="btn" type="button" onClick={() => runGrader(q)}>صحّح إجابتي</button>
                  ) : (
                    <>
                      <p className="gscore"><b>{ar(Math.round(graded[q.id].score * 100))}٪</b> من النقاط الأساسية اللي لازم تكون في الإجابة</p>
                      <div className="gterms">
                        {graded[q.id].found.map((t) => <span className="gt ok" key={'f' + t}>✓ {t}</span>)}
                        {graded[q.id].missed.map((t) => <span className="gt no" key={'m' + t}>✗ {t}</span>)}
                      </div>
                    </>
                  )}
                </div>
              )}
              {!mcq(q) && !(q.keyTerms && q.keyTerms.length) && (
                <div className="grade">
                  <span className="lbl">قيّم إجابتك:</span>
                  <button type="button" className={'gbtn' + (grades[q.id] === 1 ? ' on' : '')} onClick={() => gradeEssay(1)}>صح</button>
                  <button type="button" className={'gbtn' + (grades[q.id] === 0.5 ? ' on' : '')} onClick={() => gradeEssay(0.5)}>قريبة</button>
                  <button type="button" className={'gbtn' + (grades[q.id] === 0 ? ' on' : '')} onClick={() => gradeEssay(0)}>غلط</button>
                </div>
              )}
              <CrowdStats qid={q.id} />
            </div>
          )}

          <div className="pbtns">
            {!revealed[q.id] && mode !== 'exam' && (
              <button className="btn" type="button" disabled={mcq(q) && answers[q.id] === undefined} onClick={() => reveal(idx)}>شوف الحل والإجابة</button>
            )}
            {!revealed[q.id] && mode === 'exam' && (
              <p className="sm">الإجابة بتتسجل أول ما تختار. الحل والإجابة بيظهروا بعد ما تسلّم الورقة.</p>
            )}
            {revealed[q.id] && idx < total - 1 && (
              <button className="btn" type="button" onClick={() => go(idx + 1)}>السؤال التالي</button>
            )}
            {revealed[q.id] && idx === total - 1 && (
              <button className="btn" type="button" onClick={finishPractice}>شوف النتيجة</button>
            )}
          </div>
        </section>
      )}

      {done && (
        <section className="presult">
          <div className="kicker">{mode === 'exam' ? 'نتيجة الورقة' : 'نتيجة التدريب'}</div>
          <p className="big"><b>{ar(Math.round(score * 10) / 10)}</b> من {ar(total)}</p>
          <p className="sm">
            {mcqTotal ? `${ar(Math.round((score / Math.max(mcqTotal + essayTotal, 1)) * 100))}٪ من الورقة.` : ''}
            {essayTotal ? ` منها ${ar(essayTotal)} سؤال مقالي بيتحسب بتقييمك لنفسك.` : ''}
          </p>
          <div className="pbtns">
            <button className="btn" type="button" onClick={restart}>{mode === 'exam' ? 'امتحن تاني' : 'ابدأ من جديد'}</button>
            {wrongList.length > 0 && <button className="btn ghost2" type="button" onClick={redoWrong}>أعد الأسئلة الغلط ({ar(wrongList.length)})</button>}
            <a className="btn ghost2" href={backHref}>{backLabel}</a>
            <a className="btn ghost2" href="/أخطائي/">أخطائي</a>
          </div>
          {wrongList.length > 0 ? (
            <>
              <div className="sect"><b>الأسئلة اللي غلطت فيها</b><span className="sm">{ar(wrongList.length)} سؤال</span></div>
              {wrongList.map((x) => (
                <div className="rev" key={x.id}>
                  <div className="qmeta">سؤال {ar(x.qno)} · {x.paperLabel}{x.chapterName ? ` · ${x.chapterName}` : ''}</div>
                  <a className="revq" href={x.href}>{x.text}</a>
                  <div className="solh"><b>الشرح</b></div>
                  <p className="soltext">{clean(x.steps.join(' ') || x.final)}</p>
                  <div className="ans"><b>الإجابة</b><span>{clean(x.final)}</span></div>
                  <CrowdStats qid={x.id} />
                </div>
              ))}
            </>
          ) : (
            <div className="empty"><p>مفيش غلط. الورقة كلها صح.</p></div>
          )}
        </section>
      )}

      {!done && (
        <nav className="sticknav" aria-label="التنقل بين الأسئلة">
          <button type="button" className="btn ghost2" disabled={idx === 0} onClick={() => go(idx - 1)}>السابق</button>
          <span className="snpos">{ar(idx + 1)} / {ar(total)}</span>
          {mode === 'exam'
            ? <button type="button" className="btn" onClick={submitExam}>سلّم الورقة</button>
            : <button type="button" className="btn" disabled={idx >= total - 1} onClick={() => go(idx + 1)}>التالي</button>}
        </nav>
      )}
    </div>
  );
}

function readSafeSaved() {
  try {
    const a = readJSON(K.saved, []);
    return Array.isArray(a) ? a : [];
  } catch (e) {
    return [];
  }
}
