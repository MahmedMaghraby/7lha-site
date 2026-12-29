// One door to the content. Every page and component imports from here.
// To move the questions into a database later, change these functions to query
// it — nothing else in src/ reads content.js directly.
import { QUESTIONS, CHAPTERS, PAPERS, SUBJECT_INFO, SUBJECTS, HELD, STATS } from './content.js';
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
// باب من غير ولا سؤال ظاهر مش بيتعرض في صفحة المادة: سطر بـ«٠» بيوهم الطالب
// إن الموقع ناقص. الباب بيفضل في الداتابيز، وأول ما ياخد سؤال بيظهر لوحده.
export const chaptersOf = (sid) => (CHAPTERS[sid] || []).filter((c) => chapterQuestions(sid, c.id).length > 0);
export const chapterById = (sid, id) => chaptersOf(sid).find((c) => c.id === id);
export const chapterBySlug = (sid, s) => chaptersOf(sid).find((c) => S.slug(c.name) === s);
// A paper whose every question is held has nothing to show, so it is not
// listed and its page is not built: an empty paper is worse than a missing one.
// ورقة ليها أسئلة، أو ورقة ليها لينك PDF أصلي: الاتنين ليهم صفحة.
// ورقة من غير ولا سؤال ظاهر مالهاش صفحة خالص — لا في القايمة ولا صفحة بتفتح
// وتقول «٠ سؤال». صفحة موجودة وبترجع 404 أو فاضية أوهم الطالب إن الموقع بايظ.
export const papersOf = (sid) => (SUBJECT_INFO[sid] ? SUBJECT_INFO[sid].papers.filter((pid) => paperQuestions(pid).length > 0) : []);
export const paperOf = (pid) => S.paperOf(pid);
export const paperYear = (pid) => (PAPERS[pid] && PAPERS[pid].year) || '٢٠٢٦';

// ── السنة الدراسية وسنة الامتحان ───────────────────────────────────────────
// الحقل year في القاعدة رقم، والأسماء الخام مش متسقة (بعضها بأرقام لاتينية،
// وواحد فيه اسم ملف). فالعرض مابيعتمدش على الاسم الخام: بيبني السنة الدراسية
// كـ«YYYY/YYYY» بأرقام عربية، وسنة الامتحان لوحدها، وينضّف الاسم من اسم الملف
// ومن الأقواس اللي جواه. الاتنين بيتطبعوا في مكانين مختلفين عشان ميتلخبطوش.
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const toArabicDigits = (v) => String(v == null ? '' : v)
  .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
  .replace(/[0-9]/g, (d) => AR_DIGITS[+d]);
const yearNumber = (pid) => {
  const raw = String((PAPERS[pid] && PAPERS[pid].year) || '')
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/[^0-9]/g, '');
  return raw ? parseInt(raw, 10) : null;
};
const enPaper = (pid) => S.isEnglishSubject((PAPERS[pid] || {}).subject);
export const paperExamYear = (pid) => {
  const y = yearNumber(pid);
  if (!y) return '';
  return enPaper(pid) ? String(y) : toArabicDigits(y);
};
export const paperAcademicYear = (pid) => {
  const y = yearNumber(pid);
  if (!y) return '';
  return enPaper(pid) ? `${y - 1}/${y}` : `${toArabicDigits(y - 1)}/${toArabicDigits(y)}`;
};
// الاسم اللي بيتعرض للطالب: من غير اسم ملف، ومن غير قوس جواه كلمة ملف/pdf،
// وبأرقام عربية. الاسم الخام بيفضل زي ما هو في القاعدة والفهرس.
export const paperIsOfficial = (pid) => S.paperIsOfficial(pid);
export const paperIsGuidanceModel = (pid) => S.paperIsGuidanceModel(pid);

export const paperCleanLabel = (pid) => {
  const raw = String((PAPERS[pid] && PAPERS[pid].label) || '');
  const cleaned = raw
    .replace(/[A-Za-z0-9_.-]+\.pdf/gi, '')
    .replace(/\([^)]*(?:ملف|pdf|PDF)[^)]*\)/g, '')
    .replace(/\s*[—–-]\s*$/, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([—–-])/g, ' $1')
    .trim();
  // الاسم الخام بيحمل اسم المادة جوّه أحيانًا («نموذج تدريبي (1) — الفيزياء —
  // ٢٠٢٥/٢٠٢٦»)، والعنوان بيضيفه بعد كده، فيطلع الاسم مرتين. نشيل الجزء
  // اللي هو اسم المادة بس، ونسيب باقي الاسم زي ما هو.
  const subj = PAPERS[pid] && PAPERS[pid].subject ? SUBJECT_INFO[PAPERS[pid].subject] : null;
  const subjName = subj ? String(subj.name || '').trim() : '';
  const parts = cleaned.split(/\s+[—–]\s+/).map((x) => x.trim()).filter(Boolean);
  const kept = subjName ? parts.filter((x) => x !== subjName && x !== (PAPERS[pid] || {}).subject) : parts;
  const rejoined = (kept.length ? kept : parts).join(' — ');
  // المسار الإنجليزي بأرقام لاتينية: «Model ١ ٢٠٢٦» مش إنجليزي.
  const en = S.isEnglishSubject((PAPERS[pid] || {}).subject);
  return en ? (rejoined || raw) : toArabicDigits(rejoined || raw);
};
// سطر فوق السؤال: رقم السؤال ونوع الورقة وبس. اسم المادة موجود في العنوان
// والـbreadcrumb، وجمل المصدر والتوثيق («نسخة من ورقة الوزارة…»، «تجميع معلم»)
// مكانها مش في وش الطالب.
const ORD_WORDS = {
  'الأول': 1, 'الاول': 1, 'الثاني': 2, 'الثانى': 2, 'الثالث': 3, 'الرابع': 4,
  'الخامس': 5, 'السادس': 6, 'السابع': 7, 'الثامن': 8, 'التاسع': 9, 'العاشر': 10,
};
const AR_DIGITS_S = '٠١٢٣٤٥٦٧٨٩';
const toArDigits = (v) => String(v).replace(/[0-9]/g, (d) => AR_DIGITS_S[+d]);

export const paperShortLabel = (pid) => {
  const p = PAPERS[pid] || {};
  const raw = String(p.label || '');
  const y = paperExamYear(pid) || '';
  const hasSession = /دور|session/i.test(raw);
  const isFirst = hasSession && /(?:^|[\s(—–-])(?:ال)?(?:أول|اول)|first session/i.test(raw);
  const isSecond = hasSession && /(?:^|[\s(—–-])(?:ال)?(?:ثاني|ثان|تاني|ثانى)(?=[\s)—–-]|$)|second session/i.test(raw);
  if (isFirst && !isSecond) return `الدور الأول ${y}`.trim();
  if (isSecond) return `الدور الثاني ${y}`.trim();
  if (/استرشادي/.test(raw)) {
    const paren = raw.match(/\((\d{1,2})\)/);
    let n = paren ? paren[1] : '';
    if (!n) {
      for (const w of Object.keys(ORD_WORDS)) {
        if (raw.indexOf(w) !== -1) { n = String(ORD_WORDS[w]); break; }
      }
    }
    return `استرشادي${n ? ' نموذج ' + toArDigits(n) : ''} ${y}`.trim();
  }
  if (/نموذج الوزارة/.test(raw)) return `نموذج الوزارة ${y}`.trim();
  if (/تدريب/.test(raw)) return `اختبار تدريبي ${y}`.trim();
  return paperCleanLabel(pid);
};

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
