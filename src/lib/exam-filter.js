// فلترة مواد «امتحان كامل» على مسار الطالب.
//
// المشكلة اللي اتصادت في اللايف: الفلترة كانت بتقرا `halha:track2` من
// المتصفح بس. أي طالب مسجّل دخول وجهازه مفيهوش المفتاح ده (جهاز جديد،
// متصفح اتمسح، أو دخل من التليفون) كان بيشوف **كل** المواد — التاريخ
// والجغرافيا في علمي علوم.
//
// فبنقرا المسار على تلات مراحل: المتصفح ← بروفايل الحساب ← المواد اللي
// الطالب حافظها. كلها قراءة، ومفيش أي كتابة على الحساب.
import { loadProfile, loadSubjects } from './auth.js';

const TRACK_KEY = 'halha:track2';

const localTrackId = () => {
  try {
    const t = JSON.parse(localStorage.getItem(TRACK_KEY) || 'null');
    const id = t && (t.track || t.id);
    return id || null;
  } catch (e) {
    return null;
  }
};

// خريطة المسار ← مواد. بنجرب الصيغة اللي جاية زي ما هي، وبعدها نسخة
// اللغة التانية، عشان اختيار قديم من غير لاحقة _en ما يقعدش من غير فلترة.
const subjectsFor = (map, id) => {
  if (!id) return null;
  if (map[id]) return map[id];
  const alt = /-en$/.test(id) ? id.replace(/-en$/, '') : id + '-en';
  return map[alt] || null;
};

// آخر حل: مواد الطالب المحفوظة. أقرب مسار بيغطيها هو مساره.
export const inferTrackId = (map, slugs) => {
  if (!slugs || !slugs.length) return null;
  const have = new Set(slugs.map((s) => String(s).replace(/_en$/, '')));
  let best = null;
  let bestScore = 0;
  Object.keys(map).forEach((id) => {
    const subs = map[id] || [];
    if (!subs.length) return;
    const hit = subs.filter((s) => have.has(String(s).replace(/_en$/, ''))).length;
    const score = hit / subs.length;
    if (hit >= 3 && score > bestScore) { best = id; bestScore = score; }
  });
  return bestScore >= 0.6 ? best : null;
};

export const applyTrackFilter = ({ list, map, trackId, emptyNote }) => {
  if (!list) return { applied: false, shown: 0 };
  const mine = subjectsFor(map, trackId);
  const rows = [].slice.call(list.children);
  if (!mine) {
    // مفيش مسار معروف: بنعرض الكل بدل ما نخفي حاجة عن الطالب.
    rows.forEach((r) => { r.hidden = false; });
    if (emptyNote) emptyNote.hidden = true;
    return { applied: false, shown: rows.length };
  }
  let shown = 0;
  rows.forEach((r) => {
    const sid = String(r.getAttribute('data-sid') || '').replace(/_en$/, '');
    const ok = mine.indexOf(sid) !== -1;
    r.hidden = !ok;
    if (ok) shown += 1;
  });
  if (emptyNote) emptyNote.hidden = shown > 0;
  return { applied: true, shown };
};

// علامة تشخيص صغيرة على <html>: المسار اللي اتقرا ومنين، عشان نتحقق من
// اللايف من غير ما نفتح الكونسول. مش بتغيّر أي حاجة في الصفحة.
const mark = (k, v) => { try { document.documentElement.dataset['exam' + k] = String(v); } catch (e) {} };

export const initExamFilter = async () => {
  const list = document.getElementById('subjList');
  if (!list) return;
  const mapEl = document.getElementById('trackMap');
  let map = {};
  try { map = JSON.parse(mapEl ? mapEl.textContent : '{}'); } catch (e) { map = {}; }
  const emptyNote = document.getElementById('noTrack');

  const local = localTrackId();
  if (local) {
    const res = applyTrackFilter({ list, map, trackId: local, emptyNote });
    mark('Source', 'local');
    mark('Applied', res.applied ? 'yes:' + res.shown : 'no');
    return;
  }

  // النداءين مع بعض بمهلة ٨ ثواني: ١٫٥ ثانية بتاعة الموقع بتفشل على نت
  // بطيء، وساعتها الفلترة بتقع ويرجع الطالب يشوف كل المواد.
  let profTrack = null;
  let slugs = null;
  const [prof, saved] = await Promise.all([
    loadProfile({ timeoutMs: 8000 }).catch(() => null),
    loadSubjects({ timeoutMs: 8000 }).catch(() => null),
  ]);
  profTrack = (prof && prof.track) || null;
  slugs = saved;
  if (profTrack) {
    const res = applyTrackFilter({ list, map, trackId: profTrack, emptyNote });
    mark('Source', 'profile:' + profTrack);
    mark('Applied', res.applied ? 'yes:' + res.shown : 'no');
    return;
  }

  const inferred = inferTrackId(map, slugs || []);
  if (inferred) {
    const res = applyTrackFilter({ list, map, trackId: inferred, emptyNote });
    mark('Source', 'subjects:' + inferred);
    mark('Applied', res.applied ? 'yes:' + res.shown : 'no');
    return;
  }

  applyTrackFilter({ list, map, trackId: null, emptyNote });
  mark('Source', 'none');
  mark('Applied', 'none');
};
