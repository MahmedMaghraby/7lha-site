import { useEffect, useMemo, useState } from 'react';
import { ROWS, sourceLabel } from './data.js';
import GraphCard from './GraphCard.jsx';
import GrammarCard from './GrammarCard.jsx';

// صفحة عرض الجرافات: بتقرا ?s=<subject>&m=<mode>&l=<lesson|lesson> وتفلتر.
// فوق فيها «الفهرس»: درج بأسماء كل الجرافات + لينك يقفز لكل واحد.
const FILTER = {
  laws: (r) => r.kind === 'law',
  relations: (r) => r.kind !== 'law' && !!(r.var_a && r.var_b),
  tricks: (r) => r.kind !== 'law' && !(r.var_a && r.var_b),
};

const titleOf = (r) => r.var_a && r.var_b ? `${r.var_a} × ${r.var_b}` : (r.skill || r.law_ar || r.lesson || 'عنصر');

export default function GraphsPage() {
  const [q, setQ] = useState({ s: '', m: 'relations', l: [] });
  const [idxOpen, setIdxOpen] = useState(false);

  useEffect(() => {
    const sp = new URLSearchParams(location.search);
    setQ({ s: sp.get('s') || '', m: sp.get('m') || 'relations', l: (sp.get('l') || '').split('|').filter(Boolean) });
  }, []);

  const rows = useMemo(() => {
    const keep = FILTER[q.m] || FILTER.relations;
    return (ROWS[q.s] || []).filter(keep).filter((r) => !q.l.length || q.l.includes(r.lesson));
  }, [q]);

  return (
    <div className="gp">
      <div className="gp-bar">
        <button type="button" className="gp-idx" onClick={() => setIdxOpen(true)} aria-expanded={idxOpen}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"></path></svg>
          الفهرس
        </button>
        <span className="gp-count">{rows.length} جراف</span>
      </div>

      {idxOpen && (
        <div className="gp-drawer" role="dialog" aria-modal="true" onClick={() => setIdxOpen(false)}>
          <div className="gp-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="gp-sheet-head">
              <b>الفهرس</b>
              <button type="button" className="gp-x" onClick={() => setIdxOpen(false)} aria-label="اقفل">×</button>
            </div>
            <ol className="gp-list">
              {rows.map((r, i) => (
                <li key={i}>
                  <a href={`#g${i}`} onClick={() => setIdxOpen(false)}>{titleOf(r)}</a>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      <div className="gp-cards">
        {rows.map((r, i) => (
          <div id={`g${i}`} key={i} className="gp-item">
            {r.var_a && r.var_b
              ? <GraphCard r={r} />
              : Array.isArray(r.i3rab) && r.i3rab.length
                ? <GrammarCard r={r} />
                : (
                  <article className="trk-card">
                    <h3 className="trk-title">{titleOf(r)}</h3>
                    {(r.law_ar || r.formula_ar) && <p className="trk-formula">{r.law_ar || r.formula_ar}</p>}
                    {r.symbols && <p className="trk-p">{r.symbols}</p>}
                    {(r.when_to_use || r.fix_ar) && <p className="trk-p trk-fix">{r.when_to_use || r.fix_ar}</p>}
                    {sourceLabel(r) && <p className="trk-src">{sourceLabel(r)}</p>}
                  </article>
                )}
          </div>
        ))}
        {rows.length === 0 && <p className="trk-empty">مفيش حاجة مطابقة.</p>}
      </div>
    </div>
  );
}
