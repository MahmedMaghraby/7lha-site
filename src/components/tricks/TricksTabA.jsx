import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import GraphSvg from './GraphSvg.jsx';
import GrammarCard from './GrammarCard.jsx';
import { GROUPS, ROWS, SUBJECTS, matches, sourceLabel } from './data.js';
import useTrackScope from './useTrackScope.js';

const ease = [0.22, 1, 0.36, 1];

export default function TricksTabA() {
  const [sub, setSub] = useState(null);
  const [picked, setPicked] = useState([]);
  const [openCh, setOpenCh] = useState([]);
  const [q, setQ] = useState('');
  const [show, setShow] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const resultsRef = useRef(null);

  // الشعبة: موادها بس هي اللي تتعرض. مفيش شعبة محفوظة = كل المواد.
  const scope = useTrackScope();

  // السكيليتون اللي في الصفحة بيتشال أول ما الكومبوننت يشتغل.
  useEffect(() => {
    const s = document.getElementById('trk-skel');
    if (s) s.remove();
  }, []);

  const [showAll, setShowAll] = useState(false);
  const mine = scope.keys;
  const subs = mine && !showAll ? SUBJECTS.filter((s) => mine.includes(s.id)) : SUBJECTS;
  useEffect(() => {
    if (mine && sub && !mine.includes(sub)) setSub(null);
  }, [mine, sub]);

  const active = SUBJECTS.find((s) => s.id === sub) || null;
  const groups = sub ? GROUPS[sub] : [];

  const rows = useMemo(() => {
    if (!sub) return [];
    let list = ROWS[sub] || [];
    if (picked.length) list = list.filter((r) => picked.includes(r.lesson) || picked.includes(r.skill));
    return list.filter((r) => matches(r, q.trim()));
  }, [sub, picked, q]);

  const toggleCh = (c) => setOpenCh((o) => (o.includes(c) ? o.filter((x) => x !== c) : [...o, c]));
  const toggleLesson = (l) => {
    setPicked((p) => (p.includes(l) ? p.filter((x) => x !== l) : [...p, l]));
    setShow(true);
    setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };

  return (
    <div className="trk trk-a">
      <section className="trk-step">
        <h2 className="trk-h">اختار المادة</h2>
        {scope.ready && (
          <p className="trk-scope">
            {mine && !showAll ? (
              <>
                بتشوف مواد <b>{scope.track ? scope.track.label : 'شعبتك'}</b> بس. <a href="/إعدادات/">غيّر الشعبة</a>
                {mine.length > subs.length && (
                  <> · <button type="button" className="trk-link" onClick={() => setShowAll(true)}>اعرض كل المواد</button></>
                )}
              </>
            ) : mine && showAll ? (
              <>بتشوف كل المواد. <button type="button" className="trk-link" onClick={() => setShowAll(false)}>رجّع مواد شعبتي</button></>
            ) : (
              <>مفيش شعبة محفوظة، فبتشوف كل المواد. <a href="/إعدادات/">اختار شعبتك</a> عشان تشوف موادك بس.</>
            )}
          </p>
        )}
        {!scope.ready ? (
          <div className="trk-subs trk-subs-load" aria-hidden="true" />
        ) : subs.length ? (
          <div className="trk-subs">
            {subs.map((s) => (
              <button key={s.id} type="button" className={'trk-sub' + (sub === s.id ? ' is-on' : '')}
                onClick={() => { setSub(s.id); setPicked([]); setOpenCh([]); setQ(''); setShow(false); }}>
                <b>{s.label}</b><small>{s.note}</small>
              </button>
            ))}
          </div>
        ) : (
          <div className="trk-none">
            <p>مفيش تريكات لمواد {scope.track ? scope.track.label : 'شعبتك'} لسه.</p>
            <button type="button" className="trk-link" onClick={() => setShowAll(true)}>اعرض كل المواد</button>
          </div>
        )}
      </section>

      {active && (
        <motion.section className="trk-step" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease }}>
          <h2 className="trk-h">اختار الأبواب والدروس <small>(افتح الباب واختار اللي عايزه)</small></h2>
          <div className="trk-acc">
            {groups.map((g) => {
              const open = openCh.includes(g.chapter);
              return (
                <div className={'trk-ch' + (open ? ' is-open' : '')} key={g.chapter}>
                  <button type="button" className="trk-chh" onClick={() => toggleCh(g.chapter)} aria-expanded={open}>
                    <span className="trk-chev" aria-hidden="true" />
                    <span className="trk-cht">{g.chapter}</span>
                    <span className="trk-chn">{g.lessons.length} درس</span>
                  </button>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div className="trk-lessons trk-chb"
                        initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.26, ease }} style={{ overflow: 'hidden' }}>
                        {g.lessons.map((l) => (
                          <button key={l} type="button" className={'trk-chip' + (picked.includes(l) ? ' is-on' : '')}
                            onClick={() => toggleLesson(l)}>{l}</button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
          <div className="trk-actions">
            <button type="button" className="trk-go" onClick={() => { setShow(true); setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth' }), 60); }}>اعرض العلاقات</button>
            <button type="button" className="trk-reset" onClick={() => { setPicked([]); setShow(false); }}>مسح الاختيار</button>
          </div>
        </motion.section>
      )}

      {show && (
        <section className="trk-step" ref={resultsRef}>
          <div className="trk-bar">
            <input className="trk-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="دوّر على متغير أو كلمة…" />
            <span className="trk-count">{rows.length} نتيجة</span>
          </div>
          <div className="trk-cards">
            {rows.map((r, i) => {
              const key = (r.var_a || r.skill || '') + (r.var_b || '') + i;
              const isOpen = expanded === key;
              // تريكة نحوية بمثال وإعراب: ليها كارت لوحده (مثال + هايلايت + بوب أب).
              if (Array.isArray(r.i3rab) && r.i3rab.length) return <GrammarCard key={key} r={r} />;
              return (
                <article key={key} className={'trk-card trk-click' + (isOpen ? ' is-open' : '')}
                  onClick={() => setExpanded(isOpen ? null : key)}>
                  {r.kind === 'law' ? (
                    <>
                      <p className="trk-kicker">قانون{r.chapter ? ' · ' + r.chapter : ''}</p>
                      {r.law_ar && <p className="trk-law">{r.law_ar}</p>}
                      {r.symbols && <p className="trk-p">{r.symbols}</p>}
                      {r.when_to_use && <p className="trk-p trk-fix">{r.when_to_use}</p>}
                      {isOpen && sourceLabel(r) && <p className="trk-src">{sourceLabel(r)}</p>}
                    </>
                  ) : r.problem_ar ? (
                    <>
                      <h3 className="trk-title">{r.skill || r.branch}</h3>
                      <p className="trk-p">{r.problem_ar}</p>
                      {r.fix_ar && <p className="trk-p trk-fix">{r.fix_ar}</p>}
                      {r.example_ar && <p className="trk-p trk-ex">{r.example_ar}</p>}
                    </>
                  ) : (
                    <>
                      {r.chapter && <p className="trk-kicker">{r.chapter}</p>}
                      <h3 className="trk-title">{r.var_a} × {r.var_b}</h3>
                      {r.formula_ar && <p className="trk-formula">{r.formula_ar}</p>}
                      <GraphSvg kind={r.spec?.kind} xLabel={r.var_a} yLabel={r.var_b} />
                      {r.spec?.needsBetter && <p className="trk-warn">الرسمة تقريبية.</p>}
                      {r.explanation_ar && <p className="trk-p">{r.explanation_ar}</p>}
                    </>
                  )}
                  {isOpen && sourceLabel(r) && <p className="trk-src">{sourceLabel(r)}</p>}
                  {!isOpen && sourceLabel(r) && <p className="trk-more">اعرض المصدر</p>}
                </article>
              );
            })}
          </div>
          {rows.length === 0 && <p className="trk-empty">مفيش حاجة مطابقة.</p>}
        </section>
      )}
    </div>
  );
}
