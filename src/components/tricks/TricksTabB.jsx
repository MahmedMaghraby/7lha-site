import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import GraphSvg from './GraphSvg.jsx';
import { ROWS, SUBJECTS, matches, sourceLabel } from './data.js';

const spring = { type: 'spring', stiffness: 260, damping: 26, mass: 0.9 };
const ease = [0.16, 1, 0.3, 1];

export default function TricksTabB() {
  const reduce = useReducedMotion();
  const [sub, setSub] = useState('physics');
  const [picked, setPicked] = useState([]);
  const [q, setQ] = useState('');
  const active = SUBJECTS.find((s) => s.id === sub);
  const rows = useMemo(() => {
    let list = ROWS[sub] || [];
    if (picked.length) list = list.filter((r) => picked.includes(r.lesson) || picked.includes(r.skill));
    return list.filter((r) => matches(r, q.trim()));
  }, [sub, picked, q]);
  const toggle = (l) => setPicked((p) => (p.includes(l) ? p.filter((x) => x !== l) : [...p, l]));

  return (
    <div className="trk trk-b">
      <div className="trkb-hero">
        <motion.div className="trkb-seg" layout>
          {SUBJECTS.map((s) => (
            <button key={s.id} type="button" onClick={() => { setSub(s.id); setPicked([]); setQ(''); }}
              className={'trkb-segbtn' + (sub === s.id ? ' is-on' : '')}>
              {sub === s.id && <motion.span layoutId="segpill" className="trkb-pill" transition={spring} />}
              <span className="trkb-seglabel">{s.label}</span>
            </button>
          ))}
        </motion.div>
        <motion.p key={active.note} className="trkb-note"
          initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease }}>
          {rows.length} كارت · {active.note}
        </motion.p>
      </div>

      <div className="trkb-controls">
        <input className="trk-search" type="search" value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="دوّر على متغير أو كلمة…" />
        <div className="trk-lessons trkb-chips">
          {active.lessons.map((l) => (
            <motion.button key={l} type="button" layout whileTap={{ scale: 0.95 }}
              className={'trk-chip' + (picked.includes(l) ? ' is-on' : '')} onClick={() => toggle(l)}>
              {l}
            </motion.button>
          ))}
        </div>
      </div>

      <motion.div layout className="trkb-grid">
        <AnimatePresence mode="popLayout">
          {rows.map((r, i) => (
            <motion.article layout key={(r.var_a || r.skill || '') + (r.var_b || '') + i}
              className={'trkb-card' + (r.problem_ar ? ' is-text' : '')}
              initial={reduce ? false : { opacity: 0, y: 22, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ ...spring, delay: Math.min(i, 14) * 0.03 }}
              whileHover={reduce ? {} : { y: -4 }}>
              {r.problem_ar ? (
                <div className="trkb-text">
                  <span className="trkb-tag">{r.branch || 'تريكة'}</span>
                  <h3 className="trkb-t">{r.skill}</h3>
                  <p className="trkb-p">{r.problem_ar}</p>
                  <p className="trkb-p trkb-fix">{r.fix_ar}</p>
                  {r.example_ar && <p className="trkb-p trkb-ex">{r.example_ar}</p>}
                  {sourceLabel(r) && <p className="trk-src">{sourceLabel(r)}</p>}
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
                    {sourceLabel(r) && <p className="trk-src">{sourceLabel(r)}</p>}
                  </div>
                </>
              )}
            </motion.article>
          ))}
        </AnimatePresence>
      </motion.div>
      {rows.length === 0 && <p className="trk-empty">مفيش حاجة مطابقة.</p>}
    </div>
  );
}
