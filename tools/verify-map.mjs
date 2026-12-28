// اختبار خريطة المواد: كل مادة على الموقع لازم تكون موصولة بشعبة في tracks.js،
// وكل شعبة لازم تودّي لمواد بلغتها هي بس (مفيش شعبة عربي بتودّي لنسخة إنجليزي).
// الاستخدام:
//   node tools/verify-map.mjs                  # بيقرا search-index.json من اللايف
//   node tools/verify-map.mjs /tmp/si.json     # من ملف محلي
// بيرجع 1 لو فيه مادة مش موصولة أو شعبة بتودّي لغة غلط.
import { readFileSync } from 'node:fs';
import { TRACKS, visibleTracks, subjectsOfTrack, pendingOfTrack, SYSTEMS } from '../src/lib/tracks.js';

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

// كل السلاجات اللي الخريطة بتوصلها (كل الشعب، الظاهرة والمخفية)
// الاختياري بيتحسب موصول: الطالب بيوصله لما يختار مادة تخصصه.
const allSlugsOf = (t) => [
  ...subjectsOfTrack(t.id),
  ...(t.elective || []).map((e) => (t.lang === 'en' ? e.en : e.ar)).filter(Boolean),
];
const mapped = new Map();
for (const t of TRACKS) {
  for (const slug of allSlugsOf(t)) {
    if (!mapped.has(slug)) mapped.set(slug, []);
    mapped.get(slug).push(t.id);
  }
}

const unmapped = live.filter((s) => !mapped.has(s));
const ghosts = [...mapped.keys()].filter((s) => !counts[s]);

// فحص اللغة: شعبة عربي مينفعش فيها سلاج إنجليزي، والعكس
const wrongLang = [];
for (const t of TRACKS) {
  for (const slug of allSlugsOf(t)) {
    const isEnSlug = /_en$/.test(slug) || slug === 'biology_en' || slug === 'chemistry_en';
    if (t.lang === 'en' && !isEnSlug) wrongLang.push(`${t.id}: ${slug} (شعبة لغات بمادة عربي)`);
    if (t.lang === 'ar' && isEnSlug) wrongLang.push(`${t.id}: ${slug} (شعبة عربي بمادة إنجليزي)`);
  }
}

const pending = new Set();
for (const t of visibleTracks()) for (const s of pendingOfTrack(t.id)) pending.add(s.labelAr);

const hiddenOnly = live.filter((s) => mapped.has(s) && mapped.get(s).every((id) => !visibleTracks().some((t) => t.id === id)));

console.log('=== اختبار خريطة المواد ٢٠٢٦/٢٠٢٧ ===');
console.log('مواد على الموقع فيها أسئلة:', live.length);
console.log('مواد موصولة بشعبة:', live.length - unmapped.length);
console.log('أنظمة ظاهرة:', SYSTEMS.filter((s) => s.visible).map((s) => s.label).join(' · '));
console.log('شعب ظاهرة:', visibleTracks().length, '/', TRACKS.length);

console.log('\n--- مواد مش موصولة بأي شعبة (لازم صفر) ---');
console.log(unmapped.length ? unmapped.map((s) => `✗ ${s} (${counts[s]} سؤال)`).join('\n') : '✓ صفر');

console.log('\n--- شعب بتودّي لنسخة لغة غلط (لازم صفر) ---');
console.log(wrongLang.length ? wrongLang.map((s) => `✗ ${s}`).join('\n') : '✓ صفر');

if (hiddenOnly.length) {
  console.log('\n--- مواد موصولة بشعب مخفية بس ---');
  console.log(hiddenOnly.map((s) => `• ${s}`).join('\n'));
}

if (ghosts.length) {
  console.log('\n--- سلاجات في الخريطة ومش على الموقع (متوقعة: مواد لسه محتواها مش مكتوب) ---');
  console.log(ghosts.map((s) => `• ${s}`).join('\n'));
}

console.log('\n--- مواد «قريبًا» في الشعب الظاهرة ---');
console.log(pending.size ? [...pending].map((s) => `• ${s}`).join('\n') : '(مفيش)');

console.log('\n--- مواد كل شعبة ظاهرة ---');
for (const t of visibleTracks()) {
  const subs = allSlugsOf(t);
  const p = pendingOfTrack(t.id).length;
  console.log(`[${t.id}] ${t.label} (${t.lang}) — ${subs.length} مادة${p ? ` + ${p} قريبًا` : ''}: ${subs.join(', ')}`);
}

process.exit(unmapped.length || wrongLang.length ? 1 : 0);
