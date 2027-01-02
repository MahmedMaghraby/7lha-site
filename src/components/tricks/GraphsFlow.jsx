import { useMemo, useState } from 'react';
import { GROUPS, ROWS, SUBJECTS } from './data.js';
import useTrackScope from './useTrackScope.js';

// تصنيف العناصر: علاقة = فيها متغيرين، قانون = kind==='law'، والباقي تريكات.
export const isLaw = (r) => r.kind === 'law';
export const isRelation = (r) => !isLaw(r) && !!(r.var_a && r.var_b);
export const isTrick = (r) => !isLaw(r) && !isRelation(r);

const FILTER = { laws: isLaw, relations: isRelation, tricks: isTrick };

export default function GraphsFlow({ mode = 'relations' }) {
  const scope = useTrackScope();
  const keep = FILTER[mode] || isRelation;
  const [sub, setSub] = useState(null);
  const [openCh, setOpenCh] = useState([]);
  const [picked, setPicked] = useState([]);

  const subs = useMemo(() => {
    const mine = scope.keys;
    return SUBJECTS.filter((s) => (!mine || mine.includes(s.id)))
      .map((s) => ({ ...s, rows: (ROWS[s.id] || []).filter(keep) }))
      .filter((s) => s.rows.length > 0);
  }, [scope.keys, keep]);

  const groups = useMemo(() => {
    if (!sub) return [];
    const rows = (ROWS[sub] || []).filter(keep);
    const byCh = new Map();
    for (const r of rows) {
      const ch = r.chapter || r.unit || 'عام';
      if (!byCh.has(ch)) byCh.set(ch, new Set());
      byCh.get(ch).add(r.lesson || ch);
    }
    return [...byCh.entries()].map(([chapter, lessons]) => ({ chapter, lessons: [...lessons] }));
  }, [sub, keep]);

  const toggleCh = (c) => setOpenCh((o) => (o.includes(c) ? o.filter((x) => x !== c) : [...o, c]));
  const toggleLesson = (l) => setPicked((p) => (p.includes(l) ? p.filter((x) => x !== l) : [...p, l]));

  const start = () => {
    const l = picked.length ? picked : groups.flatMap((g) => g.lessons);
    const qs = new URLSearchParams({ s: sub, m: mode, l: l.join('|') });
    location.href = '/جرافات/?' + qs.toString();
  };

  return (
    <div className="trk gf">
      <section className="trk-step">
        <h2 className="trk-h">اختار المادة</h2>
        <div className="trk-subs">
          {subs.map((s) => (
            <button key={s.id} type="button" className={'trk-sub' + (sub === s.id ? ' is-on' : '')}
              onClick={() => { setSub(s.id); setPicked([]); setOpenCh([]); }}>
              <b>{s.label}</b><small>{s.rows.length} عنصر</small>
            </button>
          ))}
          {subs.length === 0 && <p className="trk-empty">مفيش عناصر في القسم ده لموادك.</p>}
        </div>
      </section>

      {sub && (
        <section className="trk-step">
          <h2 className="trk-h">اختار الباب والدرس <small>(افتح الباب واختار درس أو أكتر)</small></h2>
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
                  {open && (
                    <div className="trk-lessons trk-chb">
                      {g.lessons.map((l) => (
                        <button key={l} type="button" className={'trk-chip' + (picked.includes(l) ? ' is-on' : '')}
                          onClick={() => toggleLesson(l)}>{l}</button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {sub && (
        <button type="button" className="gf-start" onClick={start}>
          ابدأ{picked.length ? ` (${picked.length})` : ''}
        </button>
      )}
    </div>
  );
}
