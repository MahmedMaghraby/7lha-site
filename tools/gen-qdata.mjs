// ملفات الأسئلة الثابتة: صفحة السؤال SSR، ولحد ١ يناير ٢٠٢٧ كانت بتقرا
// الداتابيز (٤ استعلامات لكل زيارة). من دلوقتي بتقرا ملف لكل ورقة من
// /qdata/<paper>.json، بيتولّد هنا من السنابشوت وقت البناء — صفر سوبابيز.
//
// الشكل: {subject, chapter_name, rows[], numbers[]} — الصفوف بنفس أسماء
// أعمدة الداتابيز عشان live.js يبني منها نفس الكارت من غير أي تغيير.
import fs from 'node:fs';
import path from 'node:path';

const SNAPSHOT = path.join(process.cwd(), 'tools/content-snapshot.json');
const OUT = path.join(process.cwd(), 'public/qdata');
const FIELDS = [
  'external_id', 'question_no', 'printed_number', 'marks', 'passage_id', 'type',
  'question_text', 'choice_a', 'choice_b', 'choice_c', 'choice_d', 'choice_e',
  'correct_choice', 'solution_ar', 'solution_en', 'hint_ar', 'hint_en',
  'final_answer', 'key_terms', 'image', 'image_alt', 'has_dispute', 'answer_provenance',
];

const snap = JSON.parse(fs.readFileSync(SNAPSHOT, 'utf8'));
const byPaper = new Map();
for (const q of snap.questions) {
  if (q.flagged) continue; // المحجوب مالوش صفحة، فمالوش صف في الملف
  const slug = q.paper_slug || '';
  if (!slug) continue;
  let p = byPaper.get(slug);
  if (!p) { p = { subject: q.subject_slug || '', chapter_name: q.chapter_name || '', rows: [], numbers: [] }; byPaper.set(slug, p); }
  const row = {};
  for (const f of FIELDS) row[f] = q[f] === undefined ? null : q[f];
  p.rows.push(row);
  p.numbers.push({ id: q.external_id, qno: q.question_no, pn: q.printed_number });
}

// حذف المجلد بيقع بـENOTEMPTY على مجلدات كبيرة (٢٣٠٠+ ملف) لما rimraf بيلاقي
// ملف اتكتب في نص الحذف. بنكرّر بمحاولات، ولو لسه بيفشل بنفضّي محتواه ملف ملف.
const clearDir = (dir) => {
  if (!fs.existsSync(dir)) return;
  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 120 });
    return;
  } catch (e) {
    console.warn(`qdata: حذف ${dir} فشل (${e.code || e.message}) — بنفضّي المحتوى ملف ملف`);
  }
  for (const name of fs.readdirSync(dir)) {
    try {
      fs.rmSync(path.join(dir, name), { recursive: true, force: true, maxRetries: 10, retryDelay: 120 });
    } catch (e) {
      console.warn(`qdata: ${name} ما اتحذفش (${e.code || e.message})`);
    }
  }
};
clearDir(OUT);
fs.mkdirSync(OUT, { recursive: true });
let bytes = 0;
for (const [slug, p] of byPaper) {
  // نفس ترتيب live.js: برقم الورقة المطبوعة، ولو فاضي نرجع لرقم السؤال.
  p.numbers.sort((a, b) => (Number(a.pn) || Number(a.qno)) - (Number(b.pn) || Number(b.qno)));
  p.numbers = p.numbers.map((n) => ({ id: n.id, qno: n.qno }));
  p.rows.sort((a, b) => Number(a.question_no) - Number(b.question_no));
  const body = JSON.stringify(p);
  fs.writeFileSync(path.join(OUT, `${slug}.json`), body);
  bytes += body.length;
}
console.log(`qdata: ${byPaper.size} ملف · ${(bytes / 1048576).toFixed(1)} ميجا · ${[...byPaper.values()].reduce((n, p) => n + p.rows.length, 0)} سؤال`);
