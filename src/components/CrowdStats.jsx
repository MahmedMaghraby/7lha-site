import { useEffect, useState } from 'react';
import { fetchStats, statsEnabled } from '../lib/stats.js';

export const MIN_ATTEMPTS = 20;
const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = (n) => String(n).replace(/[0-9]/g, (d) => AR[+d]);

export default function CrowdStats({ qid }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!statsEnabled() || !qid) return undefined;
    let live = true;
    fetchStats(qid).then((d) => { if (live) setData(d); });
    return () => { live = false; };
  }, [qid]);

  if (!statsEnabled() || !data) return null;
  if (data.attempts < MIN_ATTEMPTS) return null;

  const total = data.shares.reduce((s, x) => s + x.n, 0);
  return (
    <div className="crowd">
      <div className="crowdhead">
        <b>إجابات الطلبة</b>
        <span className="sm">{ar(data.attempts)} محاولة</span>
      </div>
      <p className="crowdline"><b>{ar(Math.round(data.right_pct))}٪</b> جاوبوه صح من أول مرة</p>
      {total > 0 && (
        <div className="crowdbars">
          {['a', 'b', 'c', 'd'].map((c, i) => {
            const row = data.shares.find((s) => s.choice === c);
            const pct = row ? Math.round((row.n / total) * 100) : 0;
            return (
              <div className="crowdbar" key={c}>
                <span className="l">{['أ', 'ب', 'ج', 'د', 'هـ'][i]}</span>
                <span className="t"><i style={{ width: `${pct}%` }} /></span>
                <span className="p">{ar(pct)}٪</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
