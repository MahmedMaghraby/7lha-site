import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import GraphSvg from './GraphSvg.jsx';
import { GROUPS, ROWS, SUBJECTS, matches, sourceLabel } from './data.js';
import useTrackScope from './useTrackScope.js';

const spring = { type: 'spring', stiffness: 260, damping: 26, mass: 0.9 };
const ease = [0.16, 1, 0.3, 1];

export default function TricksTabB() {
  const reduce = useReducedMotion();
  const [sub, setSub] = useState('physics');
  const [picked, setPicked] = useState([]);
  const [openCh, setOpenCh] = useState([]);
  const [q, setQ] = useState('');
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

  const active = subs.find((s) => s.id === sub) || null;
  // المادة المختارة مش من مواد الشعبة؟ ننقل لأول مادة فيها.
  useEffect(() => {
    if (!scope.ready) return;
    if (!subs.some((s) => s.id === sub)) setSub(subs[0] ? subs[0].id : null);
  }, [scope.ready, showAll, mine]);
  const groups = GROUPS[sub] || [];
  const rows = useMemo(() => {
    let list = ROWS[sub] || [];
    if (picked.length) list = list.filter((r) => picked.includes(r.lesson) || picked.includes(r.skill));
    return list.filter((r) => matches(r, q.trim()));
  }, [sub, picked, q]);

  const toggleCh = (c) => setOpenCh((o) => (o.includes(c) ? o.filter((x) => x !== c) : [...o, c]));
  const toggleLesson = (l) => {
    setPicked((p) => (p.includes(l) ? p.filter((x) => x !== l) : [...p, l]));
    setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };

  return (
    <div className="trk trk-b">
      <div className="trkb-hero">
        {subs.length > 0 && (
          <div className="trkb-seg">
            {subs.map((s) => (
              <button key={s.id} type="button" onClick={() => { setSub(s.id); setPicked([]); setOpenCh([]); setQ(''); }}
                className={'trkb-segbtn' + (sub === s.id ? ' is-on' : '')}>
                {sub === s.id && <motion.span layoutId="segpill" className="trkb-pill" transition={spring} />}
                <span className="trkb-seglabel">{s.label}</span>
              </button>
            ))}
          </div>
        )}
        {active && <p className="trkb-note">{rows.length} كارت · {active.note}</p>}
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
      </div>

      {scope.ready && subs.length === 0 && (
        <div className="trk-none">
          <p>مفيش تريكات لمواد {scope.track ? scope.track.label : 'شعبتك'} لسه.</p>
          <button type="button" className="trk-link" onClick={() => setShowAll(true)}>اعرض كل المواد</button>
        </div>
      )}

      {active && (<>
      <div className="trkb-controls">
        <input className="trk-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="دوّر على متغير أو كلمة…" />
        <div className="trk-acc trkb-acc">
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
                        <motion.button key={l} type="button" whileTap={{ scale: 0.96 }}
                          className={'trk-chip' + (picked.includes(l) ? ' is-on' : '')} onClick={() => toggleLesson(l)}>{l}</motion.button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>

      <motion.div layout className="trkb-grid" ref={resultsRef}>
        <AnimatePresence mode="popLayout">
          {rows.map((r, i) => {
            const key = (r.var_a || r.skill || '') + (r.var_b || '') + i;
            const isOpen = expanded === key;
            return (
              <motion.article layout key={key}
                className={'trkb-card trk-click' + (r.problem_ar ? ' is-text' : '') + (isOpen ? ' is-open' : '')}
                onClick={() => setExpanded(isOpen ? null : key)}
                initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }}
                transition={{ ...spring, delay: Math.min(i, 12) * 0.025 }}>
                {r.kind === 'law' ? (
                  <div className="trkb-text">
                    <span className="trkb-tag">قانون</span>
                    {r.law_ar && <p className="trk-law">{r.law_ar}</p>}
                    {r.symbols && <p className="trkb-p">{r.symbols}</p>}
                    {r.when_to_use && <p className="trkb-p trkb-fix">{r.when_to_use}</p>}
                    {isOpen && sourceLabel(r) && <p className="trk-src">{sourceLabel(r)}</p>}
                  </div>
                ) : r.problem_ar ? (
                  <div className="trkb-text">
                    <span className="trkb-tag">{r.branch || 'تريكة'}</span>
                    <h3 className="trkb-t">{r.skill}</h3>
                    <p className="trkb-p">{r.problem_ar}</p>
                    {r.fix_ar && <p className="trkb-p trkb-fix">{r.fix_ar}</p>}
                    {r.example_ar && <p className="trkb-p trkb-ex">{r.example_ar}</p>}
                    {isOpen && sourceLabel(r) && <p className="trk-src">{sourceLabel(r)}</p>}
                    {!isOpen && sourceLabel(r) && <p className="trk-more">اعرض المصدر</p>}
                  </div>
                ) : (
                  <>
                    <div className="trkb-graph">
                      <GraphSvg kind={r.spec?.kind} xLabel={r.var_a} yLabel={r.var_b} />
                      {r.formula_ar && <span className="trkb-formula">{r.formula_ar}</span>}
                    </div>
                    <div className="trkb-body">
                      <h3 className="trkb-t">{r.var_a} × {r.var_b}</h3>
                      {r.chapter && <p className="trk-kicker">{r.chapter}</p>}
                      {r.spec?.needsBetter && <p className="trk-warn">الرسمة تقريبية.</p>}
                      {r.explanation_ar && <p className="trkb-p">{r.explanation_ar}</p>}
                      {isOpen && sourceLabel(r) && <p className="trk-src">{sourceLabel(r)}</p>}
                      {!isOpen && sourceLabel(r) && <p className="trk-more">اعرض المصدر</p>}
                    </div>
                  </>
                )}
              </motion.article>
            );
          })}
        </AnimatePresence>
      </motion.div>
      {rows.length === 0 && <p className="trk-empty">مفيش حاجة مطابقة.</p>}
      </>)}
    </div>
  );
}
