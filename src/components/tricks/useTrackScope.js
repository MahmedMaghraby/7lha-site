// مواد الطالب على تريكات = مواد شعبتُه من tracks.js، نفس مصدر الحقيقة بتاع
// الموقع كله. مفيش خريطة شعبة→مواد مكتوبة هنا: بنحوّل سلاجات الشعبة لمفاتيح
// المواد اللي التريكات بتشتغل بيها (physics/chemistry/biology/math/statistics/arabic).
import { useEffect, useState } from 'react';
import { SUBJECTS as CATALOG, choiceOf, subjectsOfTrack, trackById } from '../../lib/tracks.js';

const KEY_OF_SLUG = (() => {
  const m = {};
  for (const [key, s] of Object.entries(CATALOG)) {
    if (s.ar) m[s.ar] = key;
    if (s.en) m[s.en] = key;
  }
  return m;
})();

export function readScope() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem('halha:track2') || 'null'); } catch (e) {}
  const c = saved ? choiceOf(saved) : null;
  // مفيش شعبة محفوظة: keys = null يعني «كل المواد».
  if (!c) return { track: null, keys: null };
  const slugs = subjectsOfTrack(c.track, null, c.elective);
  const keys = [...new Set(slugs.map((slug) => KEY_OF_SLUG[slug]).filter(Boolean))];
  return { track: trackById(c.track), keys };
}

export default function useTrackScope() {
  const [scope, setScope] = useState({ ready: false, track: null, keys: null });
  useEffect(() => {
    const sync = () => setScope({ ready: true, ...readScope() });
    sync();
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  return scope;
}
