// أسئلة الكويز المجاني: ٥ أسئلة لكل شعبة، بتتبني وقت البناء من نفس داتا الموقع.
// الزائر بياخد أسئلة شعبة اختارها من غير تسجيل، والجيت بيسيبه يفتح /كويز/ بس.
import { TRACKS, subjectsOfTrack } from '../lib/tracks.js';
import { papersOf, paperQuestions } from '../data/index.js';
import { qForClient } from '../lib/qa.js';

const PER_TRACK = 5;

const out = {};
for (const t of TRACKS) {
  const slugs = [...subjectsOfTrack(t.id), ...(t.elective || []).map((e) => (t.lang === 'en' ? e.en : e.ar))]
    .filter(Boolean);
  const list = [];
  for (const slug of slugs) {
    if (list.length >= PER_TRACK) break;
    // الكويز المجاني بياخد من أوراق الامتحانات بس: أسئلة الكتاب المدرسي
    // (arabic_book_*) مقفولة كمنتج، وأول ورقة في العربي كانت بتخلي الكويز
    // يجيب ٥ أسئلة نحو من الكتاب بدل ورقة امتحان.
    const pid = papersOf(slug).find((p) => paperQuestions(p).length && !/^arabic_book_/.test(String(p)));
    if (!pid) continue;
    for (const q of paperQuestions(pid)) {
      if (list.length >= PER_TRACK) break;
      const c = qForClient(q);
      if (!c.choices || c.choices.length < 2) continue;
      // الكويز المجاني لازم يكون سريع: مفيش قطع قراءة طويلة ولا أسئلة مقالية.
      if (String(c.text || '').length > 200) continue;
      if (q.passage_id) continue;
      if (String(c.type || 'mcq') !== 'mcq') continue;
      list.push({ t: c.text, c: c.choices, k: c.answer, s: c.solution, i: c.image || '' });
    }
  }
  if (list.length) out[t.id] = list;
}

export const GET = () =>
  new Response(JSON.stringify(out), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
