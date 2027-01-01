// One door to the content. Every page and component imports from here.
// To move the questions into a database later, change these functions to query
// it — nothing else in src/ reads content.js directly.
import { QUESTIONS, CHAPTERS, PAPERS, SUBJECT_INFO, SUBJECTS, HELD, STATS } from './content.js';
import { isHiddenPaper } from '../lib/hidden-papers.js';
import * as S from '../lib/site.js';

export * from '../lib/site.js';

export const allQuestions = () => QUESTIONS;
export const heldCountOf = (sid) => HELD.bySubject[sid] || 0;
export const heldCountOfPaper = (pid) => HELD.byPaper[pid] || 0;
export const questionsOf = (sid) => QUESTIONS.filter((q) => q.subject === sid);
// نسبة الطلاب على السؤال: n محاولات، ok صح من أول مرة، ch عدّ كل اختيار.
export const statsOf = (qid) => STATS[qid] || null;
export const chapterQuestions = (sid, ch) => questionsOf(sid).filter((q) => q.ch === ch);
export const paperQuestions = (pid) => QUESTIONS.filter((q) => q.paper === pid).sort((a, b) => a.qno - b.qno);

// الدوال اللي محتاجة الأسئلة نفسها عايشة هنا مش في lib/site.js، عشان site.js
// يفضل خفيف ويتحمّل في الـWorker (صفحات الأسئلة بقت SSR).
export const neighbours = (q) => {
  const list = paperQuestions(q.paper);
  const i = list.findIndex((x) => x.id === q.id);
  return { prev: list[i - 1] || null, next: list[i + 1] || null, index: i + 1, total: list.length };
};
export const paperDescription = (pid) => {
  const p = paperOf(pid);
  const n = QUESTIONS.filter((q) => q.paper === pid).length;
  return `${p.full}: ${ar(n)} سؤالًا محلولًا، كل سؤال معلَّم ببابه ورقمه في الورقة، والحل خطوة بخطوة.`;
};
export const relatedInChapter = (q, limit = 4) =>
  chapterQuestions(q.subject, q.ch).filter((x) => x.id !== q.id).slice(0, limit);
// الباب بيتعرض حتى لو عدد أسئلته الظاهرة صفر: الصفر هنا ممكن يكون ربط ناقص
// (أسئلة موجودة في المادة ومش مربوطة بباب)، وإخفاء الباب بيوهم إن المحتوى مش
// موجود بدل ما يبان إنه ناقص ربط.
export const chaptersOf = (sid) => CHAPTERS[sid] || [];
export const chapterById = (sid, id) => chaptersOf(sid).find((c) => c.id === id);
export const chapterBySlug = (sid, s) => chaptersOf(sid).find((c) => S.slug(c.name) === s);
// A paper whose every question is held has nothing to show, so it is not
// listed and its page is not built: an empty paper is worse than a missing one.
// ورقة ليها أسئلة، أو ورقة ليها لينك PDF أصلي: الاتنين ليهم صفحة.
// ورقة من غير ولا سؤال ظاهر مالهاش صفحة خالص — لا في القايمة ولا صفحة بتفتح
// وتقول «٠ سؤال». صفحة موجودة وبترجع 404 أو فاضية أوهم الطالب إن الموقع بايظ.
// الأوراق المحجوبة بتتشال من كل القوايم من هنا — مكان واحد بيغطي صفحة المادة
// والبحث والـsitemap والـHomeDash وquiz.json. الحجب في القايمة مش كفاية لوحده:
// صفحة الورقة وصفحات أسئلتها لازم يبقوا ٤٠٤ كمان.
export const papersOf = (sid) => (SUBJECT_INFO[sid]
  ? SUBJECT_INFO[sid].papers.filter((pid) => paperQuestions(pid).length > 0 && !isHiddenPaper(pid))
  : []);
export const paperOf = (pid) => S.paperOf(pid);
export const paperYear = (pid) => (PAPERS[pid] && PAPERS[pid].year) || '٢٠٢٦';

// ── السنة الدراسية وسنة الامتحان ───────────────────────────────────────────
// الحقل year في القاعدة رقم، والأسماء الخام مش متسقة (بعضها بأرقام لاتينية،
// وواحد فيه اسم ملف). فالعرض مابيعتمدش على الاسم الخام: بيبني السنة الدراسية
// كـ«YYYY/YYYY» بأرقام عربية، وسنة الامتحان لوحدها، وينضّف الاسم من اسم الملف
// ومن الأقواس اللي جواه. الاتنين بيتطبعوا في مكانين مختلفين عشان ميتلخبطوش.
export const paperIsOfficial = (pid) => S.paperIsOfficial(pid);
export const paperIsGuidanceModel = (pid) => S.paperIsGuidanceModel(pid);

// سطر فوق السؤال: رقم السؤال ونوع الورقة وبس. اسم المادة موجود في العنوان
// والـbreadcrumb، وجمل المصدر والتوثيق («نسخة من ورقة الوزارة…»، «تجميع معلم»)
// مكانها مش في وش الطالب.

// نوع الورقة: الورق اللي إجابته من إعدادنا (marks_source = guidance) بيتعامل
// كاسترشادي مش وزاري — عشان مايتحسبش في عدّاد امتحانات الوزارة.
export const paperKind = (pid) => {
  const p = PAPERS[pid] || {};
  if (String(p.marks_source || '') === 'guidance') return 'guidance';
  return p.kind || 'model';
};
export const questionYear = (q) => paperYear(q.paper);
export const yearsIn = (list) => [...new Set(list.map(questionYear))];
export const paperBySlug = (sid, s) => papersOf(sid).map((p) => PAPERS[p]).find((p) => S.slug(p.label) === s);
export const subjectInfo = (sid) => S.subjectInfo(sid);
export const subjectBySlug = (name) => Object.values(SUBJECT_INFO).find((s) => s.name === name);
export const questionByNo = (sid, pid, qno) => QUESTIONS.find((q) => q.subject === sid && q.paper === pid && String(q.qno) === String(qno));

// أوراق المادة مجمّعة بالشكل اللي صفحة الامتحانات محتاجاه: سنة → نماذج
// ورقة من غير ولا سؤال مش بتظهر في القايمة: صف بـ«٠ سؤالًا» بيوهم الطالب إن
// الموقع ناقص. صفحة الورقة نفسها بتفضل موجودة لو ليها PDF، عشان اللينك القديم
// والملف الأصلي ما يضيعوش.
export const paperTree = (sid) =>
  papersOf(sid).filter((pid) => paperQuestions(pid).length > 0).reduce((years, pid) => {
    const y = paperYear(pid);
    const bucket = years.find((x) => x.year === y);
    const entry = { pid, label: paperOf(pid).label, unofficial: S.paperIsUnofficial(pid), official: S.paperIsOfficial(pid), guidance: S.paperIsGuidanceModel(pid), kind: paperKind(pid), count: paperQuestions(pid).length, url: S.paperUrl(sid, pid) };
    if (bucket) bucket.papers.push(entry);
    else years.push({ year: y, papers: [entry] });
    return years;
  }, []);

export { SUBJECTS };
