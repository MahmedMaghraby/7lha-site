// فلترة مواد «امتحان كامل» على مسار الطالب.
//
// المشكلة اللي اتصادت في اللايف: الفلترة كانت بتقرا `halha:track2` من
// المتصفح بس. أي طالب مسجّل دخول وجهازه مفيهوش المفتاح ده (جهاز جديد،
// متصفح اتمسح، أو دخل من التليفون) كان بيشوف **كل** المواد — التاريخ
// والجغرافيا في علمي علوم. المسار الحقيقي بيتحفظ في بروفايله على السيرفر
// وقت التسجيل، فبنقراه من هناك لما المتصفح يبقى فاضي. قراءة بس، ومفيش
// كتابة على البروفايل.
import { loadProfile } from './auth.js';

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

// مسار الطالب: المتصفح الأول، وبعده بروفايل الحساب.
export const resolveTrackId = async () => {
  const local = localTrackId();
  if (local) return local;
  try {
    const prof = await loadProfile();
    const id = prof && prof.track;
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

// بينادي عليه سكربت الصفحة بعد ما الـDOM يبقى جاهز.
export const initExamFilter = async () => {
  const list = document.getElementById('subjList');
  if (!list) return;
  const mapEl = document.getElementById('trackMap');
  let map = {};
  try { map = JSON.parse(mapEl ? mapEl.textContent : '{}'); } catch (e) { map = {}; }
  const emptyNote = document.getElementById('noTrack');
  applyTrackFilter({ list, map, trackId: localTrackId(), emptyNote });
  // المتصفح فاضي؟ بنجيب المسار من البروفايل ونفلتر تاني.
  if (!localTrackId()) {
    const id = await resolveTrackId();
    if (id) applyTrackFilter({ list, map, trackId: id, emptyNote });
  }
};
