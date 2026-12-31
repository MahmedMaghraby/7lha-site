import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import GraphSvg from './GraphSvg.jsx';
import { ROWS, SUBJECTS, matches, sourceLabel } from './data.js';

const ease = [0.22, 1, 0.36, 1];

export default function TricksTabA() {
  const [sub, setSub] = useState(null);
  const [picked, setPicked] = useState([]);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);

  const active = SUBJECTS.find((s) => s.id === sub) || null;
  const rows = useMemo(() => {
    if (!sub) return [];
    let list = ROWS[sub] || [];
    if (picked.length) list = list.filter((r) => picked.includes(r.lesson) || picked.includes(r.skill));
    return list.filter((r) => matches(r, q.trim()));
  }, [sub, picked, q]);

  const toggle = (l) => setPicked((p) => (p.includes(l) ? p.filter((x) => x !== l) : [...p, l]));

  return (
    <div className="trk trk-a">
      <section className="trk-step">
        <h2 className="trk-h">اختار المادة</h2>
        <div className="trk-subs">
          {SUBJECTS.map((s) => (
            <button key={s.id} type="button"
              className={'trk-sub' + (sub === s.id ? ' is-on' : '')}
              onClick={() => { setSub(s.id); setPicked([]); setQ(''); setOpen(false); }}>
              <b>{s.label}</b><small>{s.note}</small>
            </button>
          ))}
        </div>
      </section>

      <AnimatePresence initial={false}>
        {active && (
          <motion.section className="trk-step" key={active.id}
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.32, ease }}>
            <h2 className="trk-h">اختار الدروس <small>(تقدر تختار أكتر من واحد)</small></h2>
            <div className="trk-lessons">
              {active.lessons.map((l) => (
                <motion.button key={l} type="button" whileTap={{ scale: 0.97 }}
                  className={'trk-chip' + (picked.includes(l) ? ' is-on' : '')} onClick={() => toggle(l)}>
                  {l}
                </motion.button>
              ))}
            </div>
            <div className="trk-actions">
              <motion.button type="button" className="trk-go" whileTap={{ scale: 0.98 }}
                onClick={() => setOpen(true)}>تصفح الكل</motion.button>
              <button type="button" className="trk-reset"
                onClick={() => { setPicked([]); setOpen(false); }}>مسح الاختيار</button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {open && (
        <section className="trk-step">
          <div className="trk-bar">
            <input className="trk-search" type="search" value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="دوّر على متغير أو كلمة…" />
            <span className="trk-count">{rows.length} نتيجة</span>
          </div>
          <motion.div layout className="trk-cards">
            <AnimatePresence mode="popLayout">
              {rows.map((r, i) => (
                <motion.article layout key={(r.var_a || r.skill || '') + (r.var_b || '') + i}
                  className="trk-card"
                  initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.34, ease, delay: Math.min(i, 12) * 0.022 }}>
                  {r.problem_ar ? (
                    <>
                      <h3 className="trk-title">{r.skill || r.branch}</h3>
                      <p className="trk-p">{r.problem_ar}</p>
                      <p className="trk-p trk-fix">{r.fix_ar}</p>
                      {r.example_ar && <p className="trk-p trk-ex">{r.example_ar}</p>}
                    </>
                  ) : (
                    <>
                      {r.chapter && <p className="trk-kicker">{r.chapter}</p>}
                      <h3 className="trk-title">{r.var_a} × {r.var_b}</h3>
                      {r.formula_ar && <p className="trk-formula">{r.formula_ar}</p>}
                      <GraphSvg kind={r.spec?.kind} xLabel={r.var_a} yLabel={r.var_b} />
                      {r.spec?.needsBetter && <p className="trk-warn">الرسمة تقريبية — الوصف مش بيحدد الشكل بدقة.</p>}
                      {r.explanation_ar && <p className="trk-p">{r.explanation_ar}</p>}
                    </>
                  )}
                  {sourceLabel(r) && <p className="trk-src">{sourceLabel(r)}</p>}
                </motion.article>
              ))}
            </AnimatePresence>
          </motion.div>
          {rows.length === 0 && <p className="trk-empty">مفيش حاجة مطابقة للاختيار ده.</p>}
        </section>
      )}
    </div>
  );
}
