// يكتب dist/_routes.json بعد البناء.
//
// الـadapter بيكتب include: ["/*"] ومعاه ٩٩ استثناء (الحد ١٠٠)، يعني كل صفحة
// ثابتة كانت هتعدّي على الـWorker. الأصول الثابتة مجانية وغير محدودة، والـWorker
// له حد ١٠٠ ألف طلب في اليوم — فالمفروض الـWorker يستقبل صفحات الأسئلة بس.
//
// بنكتب قاعدة لكل مادة على شكل /{مسار المادة}/الورقة/* — عدد المواد ٣٣، فداخل الحد.
import fs from 'node:fs';
import path from 'node:path';
import { SUBJECT_INFO, PAPERS } from '../src/data/meta.generated.js';
import { subjectPath } from '../src/lib/site.js';

const include = new Set(['/api/*']);
for (const sid of Object.keys(SUBJECT_INFO)) {
  const sp = subjectPath(sid);
  include.add(`/${sp}/الورقة/*`);
  // المسارات اللي فيها مسافة بتوصل مشفّرة في الـURL، فبنضيف الشكلين.
  if (/[\s%]/.test(sp) || /[^\x00-\x7F]/.test(sp)) {
    include.add(`/${encodeURIComponent(sp)}/الورقة/*`);
  }
}
const rules = {
  version: 1,
  include: [...include].sort(),
  exclude: ['/_astro/*', '/figures/*'],
};
const out = path.join(process.cwd(), 'dist', '_routes.json');
if (!fs.existsSync(path.join(process.cwd(), 'dist'))) {
  console.log('[routes] no dist, skipped');
  process.exit(0);
}
fs.writeFileSync(out, JSON.stringify(rules, null, 2) + '\n');
console.log(`[routes] wrote ${out} — ${rules.include.length} include rules (limit 100)`);

// wrangler بيرفض يرفع مجلد dist/_worker.js كأصل ثابت (حماية من تسريب كود
// السيرفر). الملف ده بيقول له يتجاهله — وهو فعلاً مش أصل، ده السكربت نفسه.
const ignore = path.join(process.cwd(), 'dist', '.assetsignore');
fs.writeFileSync(ignore, '_worker.js\n_routes.json\n');
console.log('[routes] wrote dist/.assetsignore (_worker.js, _routes.json)');

// ── حارس عدد الملفات ────────────────────────────────────────────────────
// حد Cloudflare المجاني ٢٠٬٠٠٠ ملف static asset لكل Worker version. آخر مرة
// وصلنا ٢٠٬٤٨٥ وكل بناء بقى يفشل في الرفع بعد ما التجميع ينجح، ومحدش عرف غير
// بعد ساعة. الرقم بيتطبع في كل بناء، والبناء بيقف عند ١٥٬٠٠٠ قبل الحد بـ٥٬٠٠٠.
const LIMIT = 20000;
const STOP_AT = 15000;
const countFiles = (dir) => {
  let n = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === '_worker.js' || e.name === '.assetsignore') continue; // مش أصول
    const p = path.join(dir, e.name);
    if (e.isDirectory()) n += countFiles(p);
    else n += 1;
  }
  return n;
};
const assets = countFiles(path.join(process.cwd(), 'dist'));
const pct = Math.round((assets / LIMIT) * 100);
console.log(`[files] ${assets} static assets — ${pct}% of the ${LIMIT} limit (stop at ${STOP_AT})`);
if (assets > STOP_AT) {
  console.error(`[files] BUILD STOPPED: ${assets} files is over the ${STOP_AT} tripwire. ` +
    `The Cloudflare free plan rejects anything over ${LIMIT}, and a build that fails at upload ` +
    `publishes nothing. Remove files (per-question pages, images) before deploying again.`);
  process.exit(1);
}
