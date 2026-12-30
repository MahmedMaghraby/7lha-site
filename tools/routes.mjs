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
