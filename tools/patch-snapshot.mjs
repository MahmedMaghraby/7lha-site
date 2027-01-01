// تحديث سنابشوت البناء لصفوف محددة بس، من غير سحب كامل.
// السحب الكامل بيقرا ٥٤ ميجا وبيتعثر بـstatement timeout على جدول questions،
// وإحنا محتاجين بس الصفوف اللي اتغيّرت. الاستخدام:
//   node tools/patch-snapshot.mjs ids.txt
// ids.txt: external_id في كل سطر. الصف بيتحدّث أو يتضاف لو مش موجود،
// وبيتشال من السنابشوت لو بقى flagged=true في القاعدة.
import fs from 'node:fs';
import path from 'node:path';
import { qidOf } from './qid.mjs';

const SNAPSHOT = path.join(process.cwd(), 'tools/content-snapshot.json');
const K = fs.readFileSync('/home/sandbox/.vault/supabase-service-role-250ba7/password', 'utf8').trim();
const U = 'https://ylsxufyurxyfojgwywbg.supabase.co/rest/v1';
const HDR = { apikey: K, Authorization: `Bearer ${K}` };

const ids = fs.readFileSync(process.argv[2], 'utf8').split('\n').map((s) => s.trim()).filter(Boolean);
console.log('ids:', ids.length);

const snap = JSON.parse(fs.readFileSync(SNAPSHOT, 'utf8'));
const byId = new Map(snap.questions.map((q) => [q.external_id, q]));

const sb = async (url) => {
  const r = await fetch(url, { headers: HDR });
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 160)}`);
  return r.json();
};

let added = 0, updated = 0, removed = 0;
for (let i = 0; i < ids.length; i += 50) {
  const chunk = ids.slice(i, i + 50);
  const q = encodeURIComponent(chunk.join(','));
  const rows = await sb(`${U}/questions?select=*,papers!inner(slug,subject_id,subjects!inner(slug)),chapters(number,name_ar)&external_id=in.(${q})`);
  for (const r of rows) {
    const exists = byId.has(r.external_id);
    if (r.flagged) {
      if (exists) { byId.delete(r.external_id); removed += 1; }
      continue;
    }
    const paper = r.papers || {};
    const subj = paper.subjects || {};
    const ch = r.chapters || {};
    // الصف الموجود بيتدمج مع الجديد: الباتش بيلمس حقول محددة بس، وأي حقل مش
    // في البانية دي (زي solution_en وhint_en وlesson) كان بيتمسح من السنابشوت.
    const prev = byId.get(r.external_id) || {};
    const row = {
      ...prev,
      external_id: r.external_id,
      subject_slug: subj.slug || '',
      paper_slug: paper.slug || '',
      chapter_number: ch.number ?? 0,
      chapter_name: ch.name_ar || '',
      question_no: r.question_no,
      marks: r.marks,
      passage_id: r.passage_id || '',
      lesson: null,
      type: r.type,
      question_text: r.question_text || '',
      choice_a: r.choice_a || '',
      choice_b: r.choice_b || '',
      choice_c: r.choice_c || '',
      choice_d: r.choice_d || '',
      choice_e: r.choice_e || '',
      correct_choice: r.correct_choice,
      solution_ar: r.solution_ar || '',
      solution_en: r.solution_en || '',
      hint_en: r.hint_en || '',
      hint_ar: r.hint_ar || '',
      final_answer: r.final_answer || '',
      key_terms: r.key_terms || null,
      image: r.image || '',
      image_alt: r.image_alt || '',
      flagged: false,
      has_dispute: r.has_dispute || false,
      answer_provenance: r.answer_provenance || '',
      printed_number: r.printed_number,
      part: r.part,
      needs_figure: r.needs_figure,
    };
    row.qid = (exists && byId.get(r.external_id).qid) || qidOf(row.paper_slug, row.question_text + '\u0001' + [row.choice_a, row.choice_b, row.choice_c, row.choice_d, row.choice_e].join('|'));
    byId.set(r.external_id, row);
    if (exists) updated += 1; else added += 1;
  }
  console.log(`  batch ${i / 50 + 1}: done (${rows.length} rows)`);
}

snap.questions = [...byId.values()];
const tmp = `${SNAPSHOT}.tmp`;
// الطابع الزمني للباتش: من غيره الملف بيتغيّر و`built_at` بيفضل قديم، فأي حد
  // بيقرا السنابشوت بيثق في تاريخ مش صحيح. بنسيب `built_at` (تاريخ آخر سحب كامل)
  // وبنسجّل `patched_at` جنبه.
  snap.patched_at = new Date().toISOString();
fs.writeFileSync(tmp, JSON.stringify(snap), 'utf8');
fs.renameSync(tmp, SNAPSHOT);
console.log(`added ${added} · updated ${updated} · removed ${removed} · total ${snap.questions.length}`);
console.log(`built_at ${snap.built_at || '?'} · patched_at ${snap.patched_at}`);
