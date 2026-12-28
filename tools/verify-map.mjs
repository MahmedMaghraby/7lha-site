// اختبار خريطة المواد: كل مادة على الموقع لازم تكون موصولة بمسار في tracks.js.
// الاستخدام:
//   node tools/verify-map.mjs                      # بيقرا search-index.json من اللايف
//   node tools/verify-map.mjs /tmp/si.json         # من ملف محلي
// بيرجع 1 لو فيه مادة مش موصولة (ده اللي كان بيخفي ٨ مواد).
import { readFileSync } from 'node:fs';
import { TRACKS, visibleTracks, SUBJECTS, subjectsOfTrack, pendingOfTrack, SYSTEMS } from '../src/lib/tracks.js';

const LIVE = 'https://7lha-site.mahmedmostafa970-9ab.workers.dev/search-index.json';
const arg = process.argv[2];

async function loadIndex() {
  if (arg) return JSON.parse(readFileSync(arg, 'utf8'));
  const res = await fetch(LIVE);
  if (!res.ok) throw new Error('تعذّر تحميل search-index.json: ' + res.status);
  return res.json();
}

const index = await loadIndex();
const counts = {};
for (const q of index) counts[q.sid] = (counts[q.sid] || 0) + 1;
const live = Object.keys(counts).sort();

// كل السلاجات اللي الخريطة بتوصلها (من كل المسارات، المخفية كمان،
// لأن مادة موجودة في مسار مخفي لازم تتسجّل هنا).
const mapped = new Map();
for (const t of TRACKS) {
  for (const s of [...(t.core || []), ...(t.elective || [])]) {
    for (const slug of [s.ar, s.en]) if (slug) {
      if (!mapped.has(slug)) mapped.set(slug, []);
      mapped.get(slug).push(t.id);
    }
  }
}

const unmapped = live.filter((s) => !mapped.has(s));
const ghosts = [...mapped.keys()].filter((s) => !counts[s]);
const pending = new Set();
for (const t of TRACKS) for (const s of pendingOfTrack(t.id)) pending.add(s.labelAr);

const hiddenOnly = live.filter((s) => mapped.has(s) && mapped.get(s).every((id) => !visibleTracks().some((t) => t.id === id)));

console.log('=== اختبار خريطة المواد ٢٠٢٦/٢٠٢٧ ===');
console.log('مواد على الموقع فيها أسئلة:', live.length);
console.log('مواد موصولة بمسار:', live.length - unmapped.length);
console.log('أنظمة ظاهرة:', SYSTEMS.filter((s) => s.visible).map((s) => s.label).join(' · '));
console.log('مسارات ظاهرة:', visibleTracks().length, '/', TRACKS.length);

console.log('\n--- مواد مش موصولة بأي مسار (لازم صفر) ---');
console.log(unmapped.length ? unmapped.map((s) => `✗ ${s} (${counts[s]} سؤال)`).join('\n') : '✓ صفر');

if (hiddenOnly.length) {
  console.log('\n--- مواد موصولة بمسارات مخفية بس ---');
  console.log(hiddenOnly.map((s) => `• ${s}`).join('\n'));
}

if (ghosts.length) {
  console.log('\n--- سلاجات في الخريطة ومش على الموقع (متوقعة: مواد لسه محتواها مش مكتوب) ---');
  console.log(ghosts.map((s) => `• ${s}`).join('\n'));
}

console.log('\n--- مواد «قريبًا» (محتواها مش مكتوب) ---');
console.log(pending.size ? [...pending].map((s) => `• ${s}`).join('\n') : '(مفيش)');

console.log('\n--- مواد كل مسار ظاهر ---');
for (const t of visibleTracks()) {
  const ar = subjectsOfTrack(t.id, 'ar');
  const en = subjectsOfTrack(t.id, 'en').filter((s) => !ar.includes(s));
  const p = pendingOfTrack(t.id).length;
  console.log(`[${t.id}] ${t.label} — ${ar.length} عربي${en.length ? ` + ${en.length} إنجليزي` : ''}${p ? ` + ${p} قريبًا` : ''}`);
}

process.exit(unmapped.length ? 1 : 0);
